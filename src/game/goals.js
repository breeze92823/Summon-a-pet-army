// The goal tracker's client side: which goal is best now, and arrows that lead there when the player
// asks for them. The goal itself comes from shared/rules.js nextGoal.
import { SPECIES, TUTORIAL, speciesOf } from '../shared/balance.js'
import { PLOT, WILD, padOf, plotToWorld } from '../shared/layout.js'
import { nextGoal, topZone } from '../shared/rules.js'
import { player } from '../player.js'
import { setGoal } from '../ui/hud.js'
import { zone } from '../zones/index.js'
import { G, me } from './ctx.js'
import { boss } from './boss.js'
import { chest } from './treasure.js'
import { wild } from './wildlife.js'

let guided = null // the goal the arrows show the way to
let until = 0
const spot = { x: 0, z: 0, top: 0 }
const to = (x, z, top = 3) => {
  spot.x = x
  spot.z = z
  spot.top = top
  return spot
}

export function guideTo(goal) {
  guided = goal
  until = G.time + 40
}
export function resetGoals() {
  // A trip is part of the way: keep showing it on the other side.
  if (guided) until = Math.max(until, G.time + 25)
}

export function updateGoals(gift) {
  if (!me.p || me.p.tut < TUTORIAL.done || me.down) return setGoal(null)
  setGoal(nextGoal(me.p, me.zone), gift)
}

const pad = (id) => to(padOf(id).x, padOf(id).z)
const home = () => to(WILD[me.zone].home.x, WILD[me.zone].home.z, 3.4)
const camp = (p, top) => {
  const q = plotToWorld(me.plot, p.x, p.z)
  return to(q.x, q.z, top)
}
// Where the arrows point now, or null. Asked a few times a second.
export function goalSpot() {
  if (!guided || G.time > until || G.travelling) return null
  const g = guided
  const p = player.renderPosition
  const done = (r) => {
    if (Math.hypot(spot.x - p.x, spot.z - p.z) < r) guided = null
    return guided ? spot : null
  }
  const wildZone = me.zone !== 'hub'
  // Things at home.
  if (['drum', 'plot', 'slot', 'buy', 'level', 'index'].includes(g.where)) {
    if (g.where === 'slot' || g.where === 'index') return null
    if (wildZone) return home()
    camp(g.where === 'plot' ? PLOT.plotSign : g.where === 'drum' && !g.quest ? PLOT.drumSign : PLOT.drum, 4)
    return done(4)
  }
  const goalZone = g.zone ?? topZone(me.p).id
  if (!wildZone) return pad(goalZone)
  if (me.zone !== goalZone) {
    // The next world is behind this door, everything else is reached from home.
    return zone.door?.open && zone.door.next.id === goalZone ? to(zone.door.at.x, zone.door.at.z, 6) : home()
  }
  if (g.where === 'boss') {
    if (!boss || boss.state === 'gone') return null
    to(boss.x, boss.z, Math.min(11, boss.view.height))
    return done(14)
  }
  if (g.where === 'place') {
    const q = WILD[me.zone].places[g.arg]
    to(q.x, q.z, 4)
    return done(q.r)
  }
  if (g.where === 'chest') return chest ? to(chest.x, chest.z, 2.6) : null
  // A creature: the wanted one if it is out there, else the nearest.
  const want = g.where === 'catch' && g.arg !== undefined ? speciesOf(goalZone)[g.arg] : null
  let best = null
  let score = Infinity
  for (const w of wild.values()) {
    if (w.state !== 'wild' || (want && w.s !== want) || (g.where === 'size' && w.z < g.arg)) continue
    const d = Math.hypot(w.x - p.x, w.zz - p.z)
    if (d < score) {
      score = d
      best = w
    }
  }
  if (!best) return null
  to(best.x, best.zz, best.top + 0.5)
  if (score < 4) guided = null
  return SPECIES[best.s] && spot
}
