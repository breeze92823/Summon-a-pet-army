// Finds the numbers that depend on how strong players really are when they should meet each boss:
// boss health, recommended Power and army, boss Coins and the next world's creature health. The
// typical player plays every world for its target time (TARGETS); what they can do then sets them.
//   node tools/calibrate.mjs          prints the numbers
//   node tools/calibrate.mjs --write  also writes them into src/shared/balance.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { BOSSES, CAPS, DRUMS, SPECIES, SLOTS, ZONES, speciesOf } from '../src/shared/balance.js'
import * as R from '../src/shared/rules.js'
import { play } from './player.mjs'
import { AIM } from './targets.mjs'

const LAST = 7.5 * 60 // min in the last world, which has no target
const SEEDS = +(process.argv.find((a) => a.startsWith('--seeds='))?.slice(8) ?? 5)
const BUY = 0.84 // share of the time after which the last drum of a world is bought
const FIGHT = 135 // s the fight would take the typical player if no pet dropped out
const rows = ZONES.map(() => [])
const geo = (list) => Math.exp(list.reduce((a, b) => a + Math.log(b), 0) / list.length)
const setHp = (zone, hp) => speciesOf(zone).forEach((id, i) => (SPECIES[id].hp = Math.round(hp * SLOTS[i].hp)))
const start = ZONES.map((z) => z.scale.hp)
function run(seed) {
  ZONES.forEach((z, i) => setHp(z.id, start[i]))
  const mine = []
  const bought = []
  play({
    seed: seed + 100, until: 'nowhere', maxHours: 45,
    force({ zone, p, s, w, active, enteredAt, dps }) {
      const i = ZONES.findIndex((z) => z.id === zone)
      const mins = AIM[i] ?? LAST
      if (bought[i] === undefined && p.drum >= CAPS.drum(i + 1)) bought[i] = (active - enteredAt) / (mins * 60)
      if (active - enteredAt < mins * 60 - 150 || mine[i]) return
      const hp = dps * 1.04 * FIGHT
      const next = dps * 1.25 * 5
      const d = R.damageRate(p)
      mine[i] = { buy: bought[i] ?? 1.25, pets: d.pets / (d.pets + d.punch), drum: p.drum, plot: p.plot, slots: p.slots, up: Object.values(p.up).join('/'), found: R.worldFound(p, zone), hp, power: p.power, army: R.armyPower(p), coins: R.fullIncome(p) * 150, next }
      if (!ZONES[i + 1]) return
      setHp(ZONES[i + 1].id, next)
      BOSSES[zone].hp = hp
      const b = (w.bosses[zone] = w.freshBoss(zone, BOSSES[zone]))
      b.state = 'fight'
      b.since = w.clock() - 150000
      b.fighters.set(s.id, { dmg: hp, hits: 1, downs: 0, at: w.clock() })
      w.beatBoss(b, w.clock())
    },
  })
  return mine
}
if (!isMainThread) {
  parentPort.postMessage(run(workerData))
  process.exit()
}
const all = await Promise.all(Array.from({ length: SEEDS }, (_, i) => new Promise((ok, bad) => new Worker(fileURLToPath(import.meta.url), { workerData: i + 1 }).on('message', ok).on('error', bad))))
for (const mine of all) mine.forEach((r, i) => rows[i].push(r))
const two = (v) => +v.toPrecision(2)
const costs = DRUMS.map((d) => d.cost)
let out = readFileSync(new URL('../src/shared/balance.js', import.meta.url), 'utf8')
ZONES.forEach((z, i) => {
  const g = (k) => two(geo(rows[i].map((r) => r[k])))
  const n = { hp: g('hp'), army: g('army'), coins: g('coins'), wild: i ? two(geo(rows[i - 1].map((r) => r.next))) : z.scale.hp }
  console.log(z.id.padEnd(9), JSON.stringify(n), `spread ${Math.max(...rows[i].map((r) => r.hp / n.hp)).toFixed(2)}/${Math.min(...rows[i].map((r) => r.hp / n.hp)).toFixed(2)}`)
  const r0 = rows[i][0]
  console.log(`          pets ${(geo(rows[i].map((r) => r.pets)) * 100).toFixed(0)}% of damage, drum ${r0.drum} plot ${r0.plot} slots ${r0.slots} up ${r0.up} found ${rows[i].map((r) => r.found).join(' ')}`)
  out = out.replace(new RegExp(`(id: '${z.id}'.*?army: )[\d.e+]+(.*?hp: )[\d.e+]+`), `$1${n.army}$2${n.wild}`)
  // Both drums of the world get the same correction.
  const buy = geo(rows[i].map((r) => r.buy))
  console.log(`          last drum after ${(buy * 100).toFixed(0)}% of the time, Power ${(geo(rows[i].map((r) => r.power)) / z.power).toFixed(2)} of recommended`)
  for (const d of [2 * i + 2, 2 * i + 3]) if (costs[d]) costs[d] = Math.min(7e15, two(costs[d] * (BUY / buy) ** 0.8)) // prices stay exact numbers
  out = out.replace(new RegExp(`(  ${z.id}: B_\\()[\\d.e+]+, [\\d.e+]+`), `$1${n.hp}, ${n.coins}`)
})
out = out.replace(/const DRUM_COSTS = .*/, `const DRUM_COSTS = [${costs.join(', ')}]`)
if (process.argv.includes('--write')) writeFileSync(new URL('../src/shared/balance.js', import.meta.url), out)
