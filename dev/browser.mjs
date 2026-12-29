// Dev only: a minimal Chrome DevTools driver (no dependencies) for screenshots at real sizes,
// touch emulation, CPU throttling and several players at once.
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const EXE = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
export const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000))

export async function launch({ gpu = true } = {}) {
  const port = 9300 + Math.floor(Math.random() * 500)
  const proc = spawn(EXE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pets-'))}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : []), 'about:blank'], { stdio: 'ignore' })
  process.on('exit', () => proc.kill()) // also after a failed script
  let info
  for (let i = 0; i < 60 && !info; i++) {
    await sleep(0.2)
    info = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).catch(() => null)
  }
  return {
    close: () => proc.kill(),
    async page({ w = 1920, h = 1080, touch = false, dpr = 1, url, cpu = 1, context = false }) {
      const ws0 = await open(info.webSocketDebuggerUrl)
      const browserContextId = context ? (await ws0.send('Target.createBrowserContext')).browserContextId : undefined
      const { targetId } = await ws0.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: context })
      const p = await open(`ws://127.0.0.1:${port}/devtools/page/${targetId}`)
      const errors = []
      p.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text))
      p.on('Runtime.consoleAPICalled', (e) => ['error', 'warning'].includes(e.type) && errors.push(`${e.type}: ${e.args.map((a) => a.value ?? a.description).join(' ')}`))
      await p.send('Runtime.enable')
      await p.send('Page.enable')
      const size = async (w, h, d = dpr, t = touch) => {
        await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: d, mobile: t })
        await p.send('Emulation.setTouchEmulationEnabled', { enabled: t, maxTouchPoints: t ? 5 : 1 })
        if (t) await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }] })
      }
      await size(w, h)
      if (cpu > 1) await p.send('Emulation.setCPUThrottlingRate', { rate: cpu })
      const go = (u) => p.send('Page.navigate', { url: u })
      if (url) await go(url)
      const run = async (code) => {
        const r = await p.send('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true, userGesture: true })
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
        return r.result.value
      }
      return {
        errors, run, go, size, send: p.send,
        async ready(max = 40) {
          for (let i = 0; i < max * 4; i++) {
            if (await run('return !!(window.__game && __game.zone && !document.querySelector("#boot:not(.gone)"))').catch(() => false)) return run("await import('/dev/driver.js'); return true")
            await sleep(0.25)
          }
          throw new Error(`not ready: ${errors.join('\n')}`)
        },
        async shot(file) {
          const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })
          writeFileSync(file, Buffer.from(data, 'base64'))
        },
        touch: (type, points) => p.send('Input.dispatchTouchEvent', { type, touchPoints: points }),
      }
    },
  }
}

function open(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let n = 0
    const waiting = new Map()
    const subs = new Map()
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data)
      if (d.id) {
        const w = waiting.get(d.id)
        waiting.delete(d.id)
        d.error ? w.reject(new Error(d.error.message)) : w.resolve(d.result)
      } else subs.get(d.method)?.(d.params)
    }
    ws.onerror = reject
    ws.onopen = () => resolve({
      on: (m, f) => subs.set(m, f),
      send: (method, params = {}) => new Promise((resolve, reject) => {
        waiting.set(++n, { resolve, reject })
        ws.send(JSON.stringify({ id: n, method, params }))
      }),
    })
  })
}
