// Plays the economy with a simple but sensible player and prints when each milestone is reached.
// npm run simulate
import { GameWorld } from '../src/shared/world.js'
import * as R from '../src/shared/rules.js'
import { ARMY, BOSSES, COMBAT, DRUMS, PLOTS, SPECIES, UPGRADES } from '../src/shared/balance.js'
import { WILD, padOf, plotToWorld, PLOT } from '../src/shared/layout.js'
import { mulberry32 } from './rng.mjs'

const WANT = { 'tutorial done': [2, 4], '3rd army slot': [3, 9], 'Leather Drum': [10, 15], 'Meadow boss': [20, 30] }

export function simulate(seed = 1, { maxMinutes = 90, tapRate = 4.2, skill = 0.8 } = {}) {
  let now = 1.7e12
  const start = now
  const rand = mulberry32(seed)
  const log = []
  const seen = {}
  const w = new GameWorld((id, type, d) => {
    if (type === 'summoned') s2.got = d
  }, { now: () => now, rand })
  const s2 = {}
  const s = w.join('sim', 'Sim', R.loadProfile(null))
  const p = s.p
  const mark = (k) => {
    if (!seen[k]) log.push([k, (seen[k] = (now - start) / 60000)])
  }
  let acc = 0
  const wait = (sec) => {
    for (let t = acc + sec; ; ) {
      if (t < 0.1) {
        acc = t
        break
      }
      t -= 0.1
      now += 100
      w.tick()
    }
  }
  const put = (x, z) => {
    const d = Math.hypot(x - s.x, z - s.z)
    wait(d / (R.moveSpeed(p) * 0.85))
    s.x = x
    s.z = z
  }
  const dps = () => {
    const c = COMBAT.combo.reduce((a, b) => a + b) / 3
    return (R.punchDamage(p, now) * c * (1 + R.critChance(p))) / R.punchEvery(p) * skill + R.activePets(p).reduce((a, x) => a + R.petDamage(x), 0) / COMBAT.petEvery
  }
  const fight = (c) => {
    put(c.x, c.zz)
    wait(0.6)
    const until = now + 60000
    while (c.state === 'wild' && now < until && !s.down) {
      w.handle('sim', 'punch', { i: c.i })
      wait(R.punchEvery(p) / skill)
    }
    if (s.down) {
      wait(6)
      w.handle('sim', 'respawn')
      return
    }
    if (c.state === 'defeated') {
      wait(1.6)
      w.handle('sim', 'summon', { i: c.i })
      wait(2.2)
    }
  }
  const go = (to) => {
    if (to !== 'hub') {
      const pad = padOf(to)
      put(pad.x, pad.z)
    }
    w.handle('sim', 'travel', { to })
    wait(1.8)
  }
  const shop = () => {
    // Cheapest useful thing first; keep saving when the next big goal is close.
    for (let again = true; again; ) {
      again = false
      const rate = Math.max(1, R.income(p, true, now))
      const options = [
        ['buySlot', {}, R.slotCost(p), 1],
        ['upDrum', {}, DRUMS[p.drum + 1]?.cost ?? null, 1.4],
        ['upPlot', {}, R.storedPets(p).length > PLOTS[p.plot].pen ? PLOTS[p.plot + 1]?.cost ?? null : null, 1],
        ...Object.keys(UPGRADES).map((k) => ['upgrade', { k }, R.upgradeCost(p, k), k === 'speed' ? 0.4 : 0.7]),
      ].filter((o) => o[2] !== null)
      options.sort((a, b) => a[2] / a[3] - b[2] / b[3])
      const o = options.find((x) => x[2] <= p.coins && x[2] < Math.max(rate * 200, p.coins * 0.9))
      if (o) {
        w.handle('sim', o[0], o[1])
        wait(2.5)
        again = true
      }
    }
    if (p.slots > ARMY.startSlots) mark('3rd army slot')
    if (p.drum >= 1) mark('Leather Drum')
    if (p.drum >= 2) mark('Bronze Drum')
    if (p.plot >= 1) mark('Stone Camp')
  }
  const drum = (sec) => {
    const at = plotToWorld(s.plot, PLOT.drum.x, PLOT.drum.z + 3)
    put(at.x, at.z)
    for (let t = 0; t < sec; t += 1 / tapRate) {
      w.handle('sim', 'drum', { t: now })
      wait(1 / tapRate)
    }
  }

  // A new player reads, looks around and hesitates before every tutorial step.
  const think = (sec) => wait(sec * (0.7 + rand() * 0.6))
  think(10)
  while (p.tut <= 3) {
    think(8)
    fight([...s.wild.values()].filter((c) => c.state === 'wild')[p.pets.length ? 1 : 0] ?? [...s.wild.values()][0])
  }
  mark('2 pets')
  think(10)
  go('hub')
  think(18)
  while (p.tut === 5) drum(2)
  drum(14)
  think(25) // the first look at the hub
  go('meadow')
  mark('tutorial done')

  while ((now - start) / 60000 < maxMinutes) {
    const zone = p.zones.includes('canyon') && p.power > 90000 ? 'canyon' : 'meadow'
    if (s.zone !== zone) {
      if (s.zone !== 'hub') go('hub')
      go(zone)
    }
    if (zone === 'canyon') mark('Canyon open')
    const boss = w.bosses[zone]
    if (!p.wins[zone] && dps() * 75 > boss.max && p.power >= BOSSES[zone].power * 0.6) {
      put(boss.x, boss.z + 6)
      const t0 = now
      while (boss.state !== 'gone' && now - t0 < 200000) {
        if (s.down) {
          wait(6)
          w.handle('sim', 'respawn')
          put(boss.x, boss.z + 6)
        }
        s.x = boss.x
        s.z = boss.z + 5
        if (rand() < 0.02) s.safeUntil = now + 4000 // dodges most attacks
        w.handle('sim', 'punch', { i: 'boss' })
        wait(R.punchEvery(p) / 0.62)
      }
      if (p.wins[zone]) mark(zone === 'meadow' ? 'Meadow boss' : 'Canyon boss')
      if (zone === 'canyon') break
    }
    // A hunting trip: the best creatures it can beat in reasonable time, near first.
    for (let n = 0; n < 5; n++) {
      const worth = (c) => R.petIncome(c) / (c.max / dps() + 5 + Math.hypot(c.x - s.x, c.zz - s.z) / 9)
      const c = [...s.wild.values()].filter((x) => x.state === 'wild' && x.max / dps() < 16).sort((a, b) => worth(b) - worth(a))[0]
      if (!c) break
      fight(c)
    }
    w.handle('sim', 'equipBest')
    while (p.pets.length > PLOTS[p.plot].pen + p.slots + 1) w.handle('sim', 'sell', { id: R.storedPets(p).at(-1).id })
    go('hub')
    shop()
    drum(45)
    shop()
  }
  return { log, p }
}

if (process.argv[1]?.endsWith('simulate.mjs')) {
  const runs = Array.from({ length: 12 }, (_, i) => simulate(i + 1).log)
  const keys = [...new Set(runs.flat().map(([k]) => k))]
  console.log('milestone            median   min    max   (minutes, 12 runs)   target')
  for (const k of keys) {
    const t = runs.map((r) => r.find((x) => x[0] === k)?.[1]).filter((x) => x !== undefined).sort((a, b) => a - b)
    const target = WANT[k]
    const med = t[Math.floor(t.length / 2)]
    console.log(k.padEnd(18), med.toFixed(1).padStart(8), t[0].toFixed(1).padStart(6), t.at(-1).toFixed(1).padStart(6), `${t.length}/12`.padStart(8), '            ', target ? `${target.join('-')} ${med >= target[0] && med <= target[1] ? 'ok' : 'OFF'}` : '')
  }
}
