// The six tutorial steps. The server owns the step; this only shows it and points the way, and it
// always knows a goal, wherever the player has wandered.
import { TUTORIAL } from '../shared/balance.js'
import { PLOT, WILD, padOf, plotToWorld } from '../shared/layout.js'
import { setBossBar, setTutorial } from '../ui/hud.js'
import { player } from '../player.js'
import { G, me } from './ctx.js'
import { boss } from './boss.js'
import { updateGuide } from './guide.js'
import { wild } from './wildlife.js'

const goal = { x: 0, z: 0, top: 0 }
const to = (x, z, top) => {
  goal.x = x
  goal.z = z
  goal.top = top
  return goal
}

function nearestAlive() {
  // The first spawn places hold the easy ones; prefer them, then whatever is close.
  let best = null
  let score = Infinity
  for (const w of wild.values()) {
    if (w.state !== 'wild') continue
    const d = Math.hypot(w.x - player.renderPosition.x, w.zz - player.renderPosition.z) + w.max * 0.12
    if (d < score) {
      score = d
      best = w
    }
  }
  return best
}

export function updateTutorial() {
  const step = me.p?.tut ?? TUTORIAL.done
  const fighting = boss?.state === 'fight' && Math.hypot(player.renderPosition.x - boss.x, player.renderPosition.z - boss.z) < 45
  setBossBar(fighting ? boss : null)
  if (step >= TUTORIAL.done || me.down) {
    setTutorial('')
    updateGuide(null)
    return
  }
  let s = TUTORIAL.steps[step]
  let progress = null
  let at = null
  const wildZone = me.zone !== 'hub'
  if (step <= 3 && !wildZone) {
    // Went home early: the way back is the goal.
    s = TUTORIAL.steps[6]
    const p = padOf('meadow')
    at = to(p.x, p.z, 3)
  } else if (step === 1 || step === 3) {
    const waiting = [...wild.values()].find((w) => w.state === 'defeated' && w.leaving <= 0 && !w.asked)
    if (waiting) {
      s = TUTORIAL.steps[2]
      at = to(waiting.x, waiting.zz, waiting.top)
    } else {
      const w = nearestAlive()
      if (w) at = to(w.x, w.zz, w.top + 0.6)
    }
  } else if (step === 2) {
    const w = [...wild.values()].find((x) => x.state === 'defeated')
    if (w) at = to(w.x, w.zz, w.top)
  } else if (step === 4) {
    if (wildZone) {
      const h = WILD[me.zone].home
      at = to(h.x, h.z, 3.4)
    }
  } else if (step === 5) {
    if (wildZone) s = TUTORIAL.steps[4]
    else {
      progress = me.p.tutPower / TUTORIAL.drumPower
      const d = plotToWorld(me.plot, PLOT.drum.x, PLOT.drum.z)
      at = to(d.x, d.z, 2.6)
    }
  } else if (step === 6) {
    const p = padOf('meadow')
    if (!wildZone) at = to(p.x, p.z, 3)
  }
  setTutorial(s.text, s.icon, s.color, progress)
  updateGuide(G.travelling ? null : at)
}
