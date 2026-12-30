// Plays the whole game with the real rules, for several kinds of player, and compares the pace with
// the targets (targets.mjs). npm run simulate [-- --seeds=12] [--only=typical] [--events]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { play } from './player.mjs'
import { DAYS, HARD_LIMIT, TARGETS } from './targets.mjs'


if (!isMainThread) {
  parentPort.on('message', (job) => parentPort.postMessage({ job, r: play(job) }))
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d
  const seeds = +arg('seeds', 12)
  const only = arg('only', '')
  const PLAYERS = {
    typical: { type: 'typical', maxHours: 45 },
    fastest: { type: 'fastest', maxHours: 45 },
    regular: { type: 'typical', habit: 'regular', maxDays: 12 },
    light: { type: 'typical', habit: 'light', maxDays: 45 },
  }
  const jobs = []
  for (const [who, o] of Object.entries(PLAYERS)) if (!only || only === who) for (let seed = 1; seed <= seeds; seed++) jobs.push({ who, seed, ...o })
  if (process.argv.includes('--events')) for (const [who, knobs] of [['event: Coins x2', { coinsMultiplier: 2 }], ['event: Power x2', { powerMultiplier: 2 }], ['event: rare x3', { rareMultiplier: 3 }], ['event: all three', { coinsMultiplier: 2, powerMultiplier: 2, rareMultiplier: 3 }]]) for (const type of ['typical', 'fastest']) for (let seed = 1; seed <= 4; seed++) jobs.push({ who: `${who}, ${type}`, seed, type, maxHours: 45, knobs })
  const results = await run(jobs)
  let failed = 0
  const check = (ok, text) => {
    if (!ok) failed++
    return `${text} ${ok ? 'ok' : 'OFF'}`
  }
  const by = (who) => results.filter((x) => x.job.who === who).map((x) => x.r)
  for (const who of ['typical', 'fastest']) if (by(who).length) speed(who, by(who))
  for (const who of ['regular', 'light']) if (by(who).length) daily(who, by(who))
  const events = [...new Set(results.map((x) => x.job.who).filter((w) => w.startsWith('event')))]
  if (events.length) {
    console.log('\n=== Event multipliers running all the time (not part of the targets) ===')
    for (const e of events) console.log(e.padEnd(28), `Godfall after ${hm(med(by(e).map(total)))}`)
  }
  console.log(failed ? `\n${failed} target(s) OFF` : '\nAll targets met')
  process.exitCode = failed ? 1 : 0

  function run(list) {
    return new Promise((resolve) => {
      const out = []
      const todo = [...list]
      const n = Math.min(list.length, Math.max(1, availableParallelism() - 1))
      for (let i = 0; i < n; i++) {
        const w = new Worker(fileURLToPath(import.meta.url))
        const next = () => (todo.length ? w.postMessage(todo.shift()) : w.terminate())
        w.on('message', (m) => {
          out.push(m)
          if (out.length === list.length) resolve(out.sort((a, b) => a.job.seed - b.job.seed))
          next()
        })
        w.on('error', (e) => {
          console.error(e)
          process.exit(1)
        })
        next()
      }
    })
  }
  function speed(who, runs) {
    console.log(`\n=== ${who.toUpperCase()}: non-stop, ${runs.length} runs ===`)
    console.log('boss                 in world          total             target     range of totals')
    TARGETS.forEach((t, i) => {
      const took = runs.map((r) => (r.worlds[i]?.took ?? NaN) / 60)
      const tot = runs.map((r) => (r.worlds[i]?.at ?? NaN) / 60)
      const a = med(took)
      const b = med(tot)
      const judge = who === 'typical' ? `${check(Math.abs(a / t.took - 1) <= 0.15, '')} /${check(Math.abs(b / t.total - 1) <= 0.15, '')}` : ''
      console.log(`${t.id.padEnd(10)} ${hm(a * 60).padStart(8)} (${hm(t.took * 60)})  ${hm(b * 60).padStart(8)} (${hm(t.total * 60)})  ${judge.padEnd(12)}  ${hm(Math.min(...tot) * 60)} - ${hm(Math.max(...tot) * 60)}  drum ${med(runs.map((r) => r.worlds[i]?.drum))} plot ${med(runs.map((r) => r.worlds[i]?.plot))} slots ${med(runs.map((r) => r.worlds[i]?.slots))} found ${med(runs.map((r) => r.worlds[i]?.found))} best pet Lv ${med(runs.map((r) => r.worlds[i]?.best))}`)
    })
    if (who === 'fastest') console.log(check(Math.min(...runs.map(total)) >= HARD_LIMIT * 3600, `quickest run enters Godfall after ${hm(Math.min(...runs.map(total)))} (limit ${HARD_LIMIT} h)`))
    common(runs)
  }
  function daily(who, runs) {
    console.log(`\n=== ${who.toUpperCase()} player, ${runs.length} runs ===`)
    const last = Math.max(...runs.map((r) => r.worlds.at(-1)?.day ?? 0))
    if (who === 'regular') {
      DAYS.forEach((want, d) => {
        const at = runs.map((r) => (r.days[d]?.zone ?? 'godfall'))
        const n = at.filter((z) => z === want).length
        console.log(check(n >= runs.length * 0.75, `end of day ${d + 1}: ${count(at)}   want ${want}`))
      })
    } else {
      const days = runs.map((r) => (r.worlds.length >= 9 ? r.worlds[8].day : NaN))
      console.log(`Godfall opens on day ${med(days)} (${Math.min(...days)}-${Math.max(...days)}), after ${hm(med(runs.map(total)))} of play`)
      const longest = runs.map((r) => Math.max(...r.worlds.map((w, i) => w.day - (r.worlds[i - 1]?.day ?? 1))))
      console.log(`longest stay in one world: ${med(longest)} days (worst ${Math.max(...longest)})`)
    }
    console.log('boss beaten on day:', TARGETS.map((t, i) => `${t.id} ${med(runs.map((r) => r.worlds[i]?.day ?? NaN))}`).join(', '), last ? '' : '')
    common(runs)
  }
  function common(runs) {
    const share = (k) => {
      const keys = Object.keys(runs[0][k])
      const sum = runs.map((r) => keys.reduce((a, x) => a + r[k][x], 0))
      return keys.map((x) => `${x} ${((100 * runs.reduce((a, r, i) => a + r[k][x] / sum[i], 0)) / runs.length).toFixed(0)}%`).join(', ')
    }
    const gap = runs.map((r) => r.gaps[0])
    const worst = gap.reduce((a, b) => (b[0] > a[0] ? b : a))
    console.log(check(worst[0] <= 20 * 60, `longest gap without an upgrade, new creature or quest: ${hm(med(gap.map((g) => g[0])))}, worst ${hm(worst[0])} in ${worst[2]}`))
    console.log(`one every ${(med(runs.map((r) => r.active ?? r.hours * 60)) / med(runs.map((r) => r.bigs))).toFixed(1)} min on average`)
    console.log('time:  ', share('spent'))
    console.log('Coins: ', share('coins'))
    console.log('Power: ', share('power'))
    console.log(`fights: a creature takes ${(runs.reduce((a, r) => a + r.fights.secs / r.fights.kills, 0) / runs.length).toFixed(1)} s, a boss ${med(runs.map((r) => med(r.fights.bossSecs))).toFixed(0)} s in ${med(runs.map((r) => r.fights.bossTries))} tries for 9, knocked out ${med(runs.map((r) => r.fights.falls))} times`)
    console.log(`own pets: ${med(runs.map((r) => r.army.fell))} fell, ${med(runs.map((r) => r.army.lost))} lost, ${med(runs.map((r) => r.army.fainted))} fainted`)
    const e = runs[0].end
    console.log(`at the end (first run): ${e.power.toExponential(1)} Power, drum ${e.drum}, camp ${e.plot}, slots ${e.slots}, upgrades ${Object.values(e.up).join('/')}, ${e.found}/80 found, ${e.worlds} worlds complete`)
  }
  function total(r) {
    return r.worlds[8]?.at ?? Infinity
  }
  function med(list) {
    const l = list.filter((x) => x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b)
    return l[Math.floor(l.length / 2)] ?? NaN
  }
  function count(list) {
    return [...new Set(list)].map((z) => `${z} ${list.filter((x) => x === z).length}`).join(', ')
  }
  function hm(s) {
    if (!Number.isFinite(s)) return 'never'
    return s < 3600 ? `${(s / 60).toFixed(1)}m` : `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`
  }

}
