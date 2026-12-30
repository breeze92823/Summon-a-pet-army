// From defeated to pet: the dark card beside the glowing creature, then the summoning itself.
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three'
import { RARITIES, SPECIES } from '../shared/balance.js'
import { JUICE } from '../config.js'
import { audio } from '../audio.js'
import { pushIn, shake } from '../camera.js'
import { player } from '../player.js'
import { holdCursor } from '../input.js'
import { button, esc, h } from '../ui/dom.js'
import { layout, reservedAreas } from '../ui/layout.js'
import { pic } from '../ui/portraits.js'
import { fmt, fullName } from '../shared/rules.js'
import { BOSS_CARD } from '../shared/layout.js'
import { showNew, toast, ui } from '../ui/hud.js'
import { G, me } from './ctx.js'
import { addWild, removeWild, wild } from './wildlife.js'
import { hitColor } from '../creatures/models.js'
import { Pet } from './pets.js'

const REACH = 13
const BOSS_REACH = 40 // a beaten boss offers its card from anywhere in the arena
let card = null // { el, w, until, bar }
let asked = 0 // time of the last request, so a double tap sends one
const v = new Vector3()

function makeCard(w) {
  const sp = SPECIES[w.s]
  const r = RARITIES[sp.rarity]
  const el = h('div', 'card in', `<div class="pic">${pic(w.s, w.g)}</div><div class="info"><h3 class="out">${esc(fullName(w))}</h3><span class="rar out r-${sp.rarity}">${r.name}</span><div class="row"></div></div><div class="left"><u></u></div>`)
  el.style.setProperty('--r', r.color)
  const row = el.querySelector('.row')
  row.append(button('btn', 'SUMMON', () => ask('summon')), button('btn grey', 'RELEASE', () => ask('release')))
  ui.append(el)
  holdCursor('card', true)
  audio.ui('open')
  return { el, w, bar: el.querySelector('.left u') }
}
function ask(type) {
  if (!card || G.time - asked < 0.6) return
  asked = G.time
  audio.ui('click')
  G.link.send(type, { i: card.w.i })
}

function closeCard() {
  card?.el.remove()
  card = null
  holdCursor('card', false)
}
// The E key: summons while a card is open. False when there is none.
export function pressCard() {
  if (!card) return false
  ask('summon')
  return true
}

export function onDefeated(d) {
  const w = wild.get(d.i)
  if (!w) return
  w.state = 'defeated'
  w.hp = 0
  w.until = G.time + d.secs
  w.secs = d.secs
  w.angry = false
  w.view.mode = 'defeated'
  w.view.hurt(1.3)
  if (d.power) G.numbers.show(`+${fmt(d.power)}`, w.x, w.top + 0.9, w.zz, '#ffb19a', 1.05, 1.1)
  audio.play('defeat')
  audio.duck(0.8, 0.5)
  G.particles.burst(w.x, w.view.height * 0.5, w.zz, ['#f3ffc4', '#ffffff', hitColor(w.s)], 16, 6)
}

// The card belongs to the closest defeated creature in reach.
function pickCreature() {
  let best = null
  let d = REACH
  for (const w of wild.values()) {
    if (w.state !== 'defeated' || w.leaving > 0) continue
    const k = Math.hypot(w.x - player.renderPosition.x, w.zz - player.renderPosition.z)
    if (k < d || (w.i === BOSS_CARD && k < BOSS_REACH && !best)) {
      d = k
      best = w
    }
  }
  return best
}

export function updateCard() {
  const w = me.down ? null : pickCreature()
  if (card && card.w !== w) closeCard()
  if (!w || w.asked) return
  card ??= makeCard(w)
  card.bar.style.transform = `scaleX(${Math.max(0, (w.until - G.time) / w.secs)})`
  const el = card.el
  const cw = el.offsetWidth
  const ch = el.offsetHeight
  let x
  let y
  if (layout.compact) {
    // Near the thumbs: above them on tall screens, between them on wide ones.
    x = layout.w / 2 - cw / 2
    y = layout.h - ch - 14
    if (layout.portrait) y -= Math.max(100, Math.min(140, layout.w * 0.27)) + 24
  } else {
    // Beside the creature, on the side with more room, never over it.
    v.set(w.x, w.view.height * 0.5, w.zz).project(G.camera)
    const sx = (v.x * 0.5 + 0.5) * layout.w
    const sy = (-v.y * 0.5 + 0.5) * layout.h
    const gap = 70
    x = sx + gap + cw < layout.w - 170 ? sx + gap : sx - gap - cw
    y = sy - ch * 0.5
    x = Math.max(250, Math.min(layout.w - cw - 160, x))
    y = Math.max(130, Math.min(layout.h - ch - 90, y))
    for (const a of reservedAreas()) if (x < a.left + a.width && y < a.top + a.height) y = a.top + a.height + 8
  }
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
}

// --- The summoning ------------------------------------------------------------------------------
let stage = null // beam and circles, made once
function makeStage() {
  const g = new Group()
  const mat = (color, opacity) => new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false })
  const beam = new Mesh(new CylinderGeometry(1, 1.25, 40, 20, 1, true).translate(0, 20, 0), mat('#f6ffd0', 0.5))
  const ring = new Mesh(new RingGeometry(1.9, 2.15, 6).rotateX(-Math.PI / 2), mat('#a8f0ff', 0.9))
  const ring2 = new Mesh(new RingGeometry(1.45, 1.6, 3).rotateX(-Math.PI / 2), mat('#d8ffb0', 0.9))
  const ring3 = new Mesh(new RingGeometry(2.4, 2.55, 40).rotateX(-Math.PI / 2), mat('#f6ffd0', 0.9))
  g.add(beam, ring, ring2, ring3)
  g.visible = false
  G.scene.add(g)
  return { g, beam, ring, ring2, ring3 }
}
let show = null // { t, x, z, h, w, d, squad }

// A beaten boss, small enough to come along now, waits where it fell.
export function onCard(d, zone) {
  setTimeout(() => {
    if (me.zone !== zone || G.travelling) return
    addWild(zone, { ...d, secs: d.secs - 2.6 })
    audio.play('defeat', { pitch: 0.8 })
    G.particles.burst(d.x, 1, d.zz, ['#f3ffc4', '#ffffff', '#ffe27a'], 24, 7)
  }, 2600)
}

export function onSummoned(d, squad) {
  const w = wild.get(d.i)
  closeCard()
  const x = w?.x ?? player.renderPosition.x + 2
  const z = w?.zz ?? player.renderPosition.z
  if (w) w.asked = true
  finishShow() // a second summoning at once: the first one completes now
  show = { t: 0, x, z, h: w ? w.view.height : 2, w, d, squad, flashed: false }
  audio.play('charge')
  audio.duck(2.2, 0.3)
  pushIn(true)
}

function flash() {
  const s = show
  s.flashed = true
  if (s.w) removeWild(s.w.i, true)
  const c = hitColor(s.d.pet.s)
  G.particles.burst(s.x, 1, s.z, [c, '#ffffff', '#ffe27a'], 34, 10)
  G.particles.ringDust(s.x, 0.1, s.z, 1.2, '#fffbe0')
  audio.play('summon', { vary: 0 })
  shake(JUICE.shake.summon * 2)
  if (s.d.active) {
    // The new pet pops out right here and joins the others.
    const p = new Pet(s.d.pet, s.x, s.z)
    p.view.happy = 1
    p.view.squashV = 9
    p.view.glow = 1
    p.view.yaw = Math.atan2(player.renderPosition.x - s.x, player.renderPosition.z - s.z)
    s.squad.list.push(p)
  } else toast('Army is full: sent to Storage')
  if (s.d.isNew || s.d.newSize) {
    showNew(s.d.pet, s.d.isNew)
    audio.play('isnew', { vary: 0 })
  }
}
function finishShow() {
  if (!show) return
  if (!show.flashed) flash()
  show = null
  pushIn(false)
  if (stage) stage.g.visible = false
}
export const summoning = () => !!show && !show.flashed
export const cancelSummonShow = finishShow

export function updateSummon(dt) {
  if (!show) return
  stage ??= makeStage()
  const s = show
  s.t += dt
  const t = s.t
  stage.g.visible = true
  stage.g.position.set(s.x, 0.08, s.z)
  const build = Math.min(1, t / 0.75)
  stage.ring.rotation.y = t * 2.4
  stage.ring2.rotation.y = -t * 3.4
  const open = build * (2 - build)
  stage.ring.scale.setScalar(open)
  stage.ring2.scale.setScalar(open)
  stage.ring3.scale.setScalar(s.flashed ? 1 + (t - 0.75) * 3 : open)
  const fade = s.flashed ? Math.max(0, 1 - (t - 0.75) / 0.6) : 1
  stage.ring.material.opacity = stage.ring2.material.opacity = 0.9 * fade
  stage.ring3.material.opacity = 0.9 * fade
  const wide = s.flashed ? 1.5 * fade : build * build * 0.7
  stage.beam.scale.set(wide, 1, wide)
  stage.beam.material.opacity = 0.55 * fade
  if (!s.flashed) {
    if (s.w) {
      s.w.view.glow = 1
      s.w.view.pop = 1 - build * 0.35
      s.w.view.y = build * 0.5
    }
    for (let i = 0; i < 2; i++) G.particles.gather(s.x, s.h * 0.5 + build * 0.5, s.z, i ? '#f6ffd0' : hitColor(s.d.pet.s))
    if (t >= 0.75) flash()
  } else if (t > 1.4) finishShow()
}

export function onReleased(d) {
  const w = wild.get(d.i)
  closeCard()
  if (w) {
    w.asked = true
    removeWild(d.i)
    G.particles.coins(w.x, 1.4, w.zz, 5)
    G.numbers.show(`+$${fmt(d.coins)}`, w.x, 2, w.zz, '#ffd84a', 1)
  }
  audio.play('release')
  audio.play('coin', { gap: 0 })
}
export function onGone(d) {
  const w = wild.get(d.i)
  if (w && !w.asked) removeWild(d.i)
}
