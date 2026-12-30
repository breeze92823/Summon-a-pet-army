// Life in the six camps: who owns which, the pets in the pens and the Coins they make, and
// beating the drum.
import { DRUM, TUTORIAL } from '../shared/balance.js'
import { HUB, PLOT, PLOT_COUNT, insidePlot, plotToWorld } from '../shared/layout.js'
import { activeRaw, capped, drumPower, fmt, income, learnShare, penRaw, pennedPets, petIncome } from '../shared/rules.js'
import { audio } from '../audio.js'
import { shake } from '../camera.js'
import { inputState } from '../input.js'
import { player } from '../player.js'
import { G, emit, me } from './ctx.js'
import { Squad, penWalk } from './pets.js'
import { zone } from '../zones/index.js'

const pens = Array.from({ length: PLOT_COUNT }, () => new Squad())
let owners = [] // plot -> { name, plotLv, drumLv, pen } | null
let sig = []
let side = 1
let taps = 0

// Called when entering the hub and whenever anyone's camp changes.
export function refreshCamps(others) {
  if (zone?.id !== 'hub') return
  const next = Array(PLOT_COUNT).fill(null)
  next[me.plot] = { name: me.name, plotLv: me.p.plot, drumLv: me.p.drum, pen: pennedPets(me.p), mine: true }
  for (const o of others.values()) if (o.plot >= 0 && o.plot !== me.plot) next[o.plot] = { name: o.name, plotLv: o.plotLv, drumLv: o.drumLv, pen: o.penPets.slice(0, G.preset.remotePets * 3) }
  owners = next
  for (let i = 0; i < PLOT_COUNT; i++) {
    const o = next[i]
    const s = o ? `${o.name}|${o.plotLv}|${o.drumLv}` : '-'
    if (sig[i] !== s) {
      sig[i] = s
      zone.setPlot(i, o)
    }
    const c = plotToWorld(i, 0, -6)
    pens[i].set(o?.pen ?? [], c.x, c.z)
  }
}
export function leaveCamps() {
  for (const p of pens) p.dispose()
  sig = []
  owners = []
}

const P = { x: 0, z: 0 }
// In a full camp every pet pays less often but more at once, so the air never fills with numbers.
function pay(p, dt, crew) {
  if ((p.payIn -= dt) > 0) return
  const secs = 3 * Math.max(1, crew / 6)
  p.payIn = secs * (0.9 + Math.random() * 0.2)
  const boost = income(me.p, true, G.link.now()) / Math.max(1, rawIncome())
  const n = petIncome(p.d) * secs * boost * (me.knobs.coinsMultiplier ?? 1)
  G.numbers.show(`+$${fmt(n)}`, p.x, p.top + 0.5, p.zz, '#ffd84a', 0.95, 1.1)
  G.particles.coins(p.x, p.top, p.zz, 3)
  p.view.squashV = 5
  audio.play('coin', { x: p.x, z: p.zz, volume: 0.8, gap: 0.12 })
}
const rawIncome = () => penRaw(me.p) + activeRaw(me.p)

// `mine`: the player's own squad, which rests in the pen while they are home.
export function updateCamps(dt, mine, wantPlate) {
  if (zone?.id !== 'hub') return
  zone.setRing(drumReady())
  const cam = G.camera.position
  const crew = pens[me.plot].list.length + (me.home ? mine.list.length : 0)
  for (let i = 0; i < PLOT_COUNT; i++) {
    if (!pens[i].list.length) continue
    const c = plotToWorld(i, 0, 0)
    const far = Math.hypot(cam.x - c.x, cam.z - c.z)
    const slow = far > 70
    for (const p of pens[i].list) {
      if (slow && ++p.view.skip % 4) continue
      const t = slow ? dt * 4 : dt
      penWalk(p, i, t)
      p.draw(t)
      if (i === me.plot) {
        pay(p, t, crew)
        wantPlate('pet', p, p.x, p.top + 0.25, p.zz, crew > 10 ? 15 : 24)
      }
    }
  }
  if (me.home) {
    for (const p of mine.list) {
      pay(p, dt, crew)
      if (!me.army.has(p.key)) wantPlate('pet', p, p.x, p.top + 0.25, p.zz, crew > 10 ? 15 : 24)
    }
  }
}

export const atHome = () => me.zone === 'hub' && insidePlot(me.plot, player.renderPosition.x, player.renderPosition.z)
export function nearDrum() {
  if (me.zone !== 'hub') return false
  const d = plotToWorld(me.plot, PLOT.drum.x, PLOT.drum.z)
  P.x = d.x
  P.z = d.z
  return Math.hypot(player.renderPosition.x - d.x, player.renderPosition.z - d.z) < PLOT.drumReach
}

// Combat asks first: near the own drum the action button beats it. Returns true while it does.
export function drumAction(avatar) {
  return (dt, tapped) => {
    const wait = lastBeat + DRUM.cooldown - G.time // s until the drum can be beaten again
    if (!nearDrum()) {
      taps = inputState.tapped
      return false
    }
    player.aim = inputState.action || avatar().animator?.drumming > 0 ? Math.atan2(P.x - player.position.x, P.z - player.position.z) : null
    const tap = tapped && taps !== inputState.tapped
    taps = inputState.tapped
    // A tap while the drum still rings does nothing; holding beats it by itself, a little later.
    if (wait <= 0 && (tap || (inputState.action && wait <= -DRUM.holdLate))) beat(avatar())
    return true
  }
}

let lastBeat = -99
// 0 right after a beat .. 1 when the drum can be beaten again.
export const drumReady = () => Math.min(1, (G.time - lastBeat) / DRUM.cooldown)
function beat(avatar) {
  lastBeat = G.time
  G.link.send('drum', { t: G.link.now() })
  side = -side
  avatar.animator?.beat(side)
  strikeAt(me.plot, me.p.drum, 1)
  shake(0.035)
}
// Sound, wobble and dust of any drum, also other players' ones.
export function strikeAt(plot, level, volume) {
  if (zone?.id !== 'hub') return
  zone.strike(plot)
  const d = plotToWorld(plot, PLOT.drum.x, PLOT.drum.z)
  audio.play(`drum${Math.min(level, 11) % 12}`, { x: d.x, z: d.z, volume, vary: 0.07, gap: 0.05 })
  // Better drums throw more light.
  if (level > 4) for (let i = 0; i < Math.min(4, level / 5); i++) G.particles.sparkleUp(d.x, 1.6, d.z, 1.4, zone.drumColor?.(level) ?? '#ffe27a')
  G.particles.ringDust(d.x, 0.5, d.z, 1.7, '#fff0cc')
}
let coldAt = 0
export function onBeat(d) {
  G.numbers.show(`+${fmt(d.got)}`, P.x, 3.1, P.z, d.cold ? '#b9c4d8' : d.onBeat ? '#ffe27a' : '#ffb19a', d.onBeat ? 1.45 : 1.1, 0.8)
  G.particles.swords(P.x, 2.5, P.z, d.onBeat ? 3 : 1)
  // A cold drum gives little: the player hears why, once in a while.
  if (d.cold && G.time > coldAt) {
    coldAt = G.time + 45
    emit('toast', { text: 'The drum has cooled down. Fight for a while and it warms up again' })
  } else if (learnShare(me.p) < 0.35 && G.time > coldAt) {
    coldAt = G.time + 90
    emit('toast', { text: capped(me.p, 'drum') ? 'You learned nearly all this drum can teach' : 'This drum has little left to teach: get the next one' })
  }
  if (d.onBeat) {
    audio.play('coin', { pitch: 0.8, volume: 0.6 })
    G.particles.hit(P.x, 2.1, P.z, '#ffe27a', 0.8)
  }
}
export const drumGain = () => drumPower(me.p, G.link.now())
export const canUpgradeHere = (spot) => {
  const p = plotToWorld(me.plot, spot.x, spot.z)
  return Math.hypot(player.renderPosition.x - p.x, player.renderPosition.z - p.z) < 3.6
}
export const tutorialDone = () => (me.p?.tut ?? 0) >= TUTORIAL.done
export const hubRadius = HUB.radius
