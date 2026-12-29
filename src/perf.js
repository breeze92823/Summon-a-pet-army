// Development overlay: frame rate, draw calls, triangles, memory. Also the automatic quality step.
import { AUTO_QUALITY } from './config.js'

export function createPerf(renderer, { setScale }) {
  let el = null
  let frames = 0
  let time = 0
  let worst = 0
  let js = 0 // smoothed ms of our own work per frame
  let fps = 60
  let lowFor = 0
  let step = 0
  let grace = 4 // s after a load during which nothing is judged
  const extra = {}
  return {
    extra,
    get fps() {
      return fps
    },
    get step() {
      return step
    },
    show(on) {
      if (on && !el) {
        el = document.createElement('pre')
        el.style.cssText = 'position:fixed;left:4px;top:45%;z-index:60;margin:0;padding:3px 6px;background:#000a;color:#9f9;font:11px/1.3 monospace;pointer-events:none;border-radius:4px'
        document.body.append(el)
      }
      if (el) el.style.display = on ? '' : 'none'
    },
    calm: (s = 4) => (grace = s),
    get js() {
      return js
    },
    frame(ms, work = 0) {
      js += (work - js) * 0.05
      frames++
      time += ms
      worst = Math.max(worst, ms)
      if (time < 500) return
      fps = (frames * 1000) / time
      const secs = time / 1000
      if (grace > 0) grace -= secs
      else if (!document.hidden) {
        lowFor = fps < AUTO_QUALITY.low ? lowFor + secs : Math.max(0, lowFor - secs)
        if (lowFor > AUTO_QUALITY.after && step < AUTO_QUALITY.scales.length - 1) {
          lowFor = 0
          grace = 3
          setScale(AUTO_QUALITY.scales[++step])
        }
      }
      if (el && el.style.display !== 'none') {
        const r = renderer.info.render
        const m = renderer.info.memory
        const heap = performance.memory ? ` heap ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)}MB` : ''
        el.textContent = `${fps.toFixed(0)} fps  worst ${worst.toFixed(0)}ms  js ${js.toFixed(1)}ms\n${r.calls} calls  ${(r.triangles / 1000).toFixed(0)}K tris\ngeo ${m.geometries} tex ${m.textures}${heap}${Object.entries(extra).map(([k, v]) => `\n${k} ${typeof v === 'function' ? v() : v}`).join('')}`
      }
      frames = 0
      time = 0
      worst = 0
    },
  }
}
