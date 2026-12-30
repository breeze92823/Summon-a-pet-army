// Punching. Everything is felt at once: the hit is predicted with the server's own formulas and
// the same dice, then the server's answer settles the numbers.
import { COMBAT, PET, SPECIES } from '../shared/balance.js'
import { critChance, critRoll, fmt, grip, punchDamage, punchEvery } from '../shared/rules.js'
import { hitColor } from '../creatures/models.js'
import { JUICE } from '../config.js'
import { audio } from '../audio.js'
import { shake, getMotion } from '../camera.js'
import { inputState } from '../input.js'
import { player } from '../player.js'
import { G, emit, me } from './ctx.js'
import { petFall, petRest } from './pets.js'
import { drawRescue } from '../gfx/rescue.js'
import { nearestWild, wild } from './wildlife.js'
import { boss, bossTop, inBossRange } from './boss.js'
import { strikeFx } from './strike.js'

let cooldown = 0
let combo = 0
let comboAt = -9
let side = 1
let taps = 0
const queue = [] // hits whose moment of impact has not come yet
const pending = [] // times of punches the server has not answered
let hooks = { drum: null, avatar: null }
export const setCombatHooks = (h) => (hooks = { ...hooks, ...h })

// What the action button would do right now: 'drum', a wild creature, 'boss' or null.
export function currentTarget() {
  const w = nearestWild(COMBAT.range)
  if (w) return w
  return inBossRange(COMBAT.range) ? 'boss' : null
}

function throwPunch(target) {
  const every = punchEvery(me.p)
  cooldown = every
  side = -side
  combo = G.time - comboAt < COMBAT.comboWindow ? (combo + 1) % 3 : 0
  comboAt = G.time
  const heavy = combo === 2
  hooks.avatar()?.punch(side, heavy, every * (heavy ? 1.15 : 0.95))
  audio.play('whoosh', { pitch: heavy ? 0.85 : 1.1 })
  if (!target) {
    comboAt = -9
    if (engagedSpot()) G.engagedUntil = G.time + PET.stay
    if (G.link.others) G.link.send('punch', {}) // others see the swing
    return
  }
  const crit = critRoll(me.seed, me.punches++) < critChance(me.p)
  const dmg = (target === 'boss' ? grip(me.p, me.zone) : 1) * punchDamage(me.p, G.link.now()) * COMBAT.combo[combo] * (crit ? COMBAT.critMult : 1)
  const i = target === 'boss' ? 'boss' : target.i
  G.link.send('punch', { i })
  pending.push(G.time)
  queue.push({ at: G.time + every * 0.34, i, dmg, crit, heavy })
  // A small step toward the target makes the hit land.
  const tx = target === 'boss' ? boss.x : target.x
  const tz = target === 'boss' ? boss.z : target.zz
  const d = Math.hypot(tx - player.position.x, tz - player.position.z)
  const gap = d - (target === 'boss' ? boss.r : target.r) - 1
  if (gap > 0.3 && inputState.move.x === 0 && inputState.move.z === 0) {
    player.velocity.x += ((tx - player.position.x) / d) * Math.min(9, gap * 5)
    player.velocity.z += ((tz - player.position.z) / d) * Math.min(9, gap * 5)
  }
}

function impact(h) {
  const target = h.i === 'boss' ? boss : wild.get(h.i)
  if (!target || (h.i !== 'boss' && target.state !== 'wild') || target.state === 'gone') return
  const bossHit = h.i === 'boss'
  const p = player.renderPosition
  const tz = bossHit ? target.z : target.zz
  const dx = target.x - p.x
  const dz = tz - p.z
  const d = Math.hypot(dx, dz) || 1
  const hitR = Math.min(target.r, d) * 0.75
  const hx = target.x - (dx / d) * hitR
  const hz = tz - (dz / d) * hitR
  const hy = bossHit ? 2 : Math.max(0.6, target.view.height * 0.45)
  const power = h.crit ? 1.7 : h.heavy ? 1.3 : 1
  target.view.hurt(h.crit ? 1.5 : h.heavy ? 1.25 : 1)
  if (bossHit) {
    target.view.squashV = 1.4 * power
    target.view.glow = 0.16 // a body this big flashing white would hide the fight
  }
  G.particles.hit(hx, hy, hz, bossHit ? target.color : hitColor(target.s), power)
  const top = bossHit ? bossTop() * 0.62 : target.top
  G.numbers.show(`${fmt(Math.max(1, h.dmg))}${h.crit ? '!' : ''}`, target.x, top + 0.2, tz, h.crit ? '#ffb01f' : h.heavy ? '#ffe27a' : '#ffffff', (h.crit ? 1.45 : h.heavy ? 1.1 : 0.85) * (bossHit ? 1.3 : 1))
  if (h.crit) audio.play('crit')
  audio.play(h.heavy || h.crit ? 'punch3' : side > 0 ? 'punch1' : 'punch2', { vary: 0.1 })
  shake(h.crit ? JUICE.shake.crit : h.heavy ? JUICE.shake.heavy : JUICE.shake.hit)
  G.hitStop = Math.max(G.hitStop, (h.crit ? JUICE.hitStop.crit : h.heavy ? JUICE.hitStop.heavy : JUICE.hitStop.hit) * getMotion())
  if (!bossHit) {
    const kick = (h.heavy ? 9 : 4.5) * (h.crit ? 1.4 : 1) / Math.max(0.7, target.size.scale)
    target.kx += (dx / d) * kick
    target.kz += (dz / d) * kick
    target.angry = true
    // The last point of health waits for the server.
    target.hp = Math.max(target.hp > 0 ? 0.001 : 0, target.hp - h.dmg)
  } else target.hp = Math.max(0.001, target.hp - h.dmg)
  engage(target, bossHit)
}

// The pets join what their player punches, and come back soon after the last punch.
function engage(target, isBoss) {
  G.engaged = target
  G.engagedIsBoss = isBoss
  G.engagedUntil = G.time + PET.stay
}
// Where the pets should fight, or null.
const spot = { x: 0, z: 0, r: 0 }
export function engagedSpot() {
  const t = G.engaged
  if (!t || G.time > G.engagedUntil || (G.engagedIsBoss ? t !== boss || boss.state !== 'fight' : t.state !== 'wild' || wild.get(t.i) !== t)) {
    G.engaged = null
    return null
  }
  spot.x = t.x
  spot.z = G.engagedIsBoss ? t.z : t.zz
  spot.r = t.r
  return spot
}

export function updateCombat(dt) {
  cooldown -= dt
  while (queue.length && queue[0].at <= G.time) impact(queue.shift())
  // Lost answers: trust the server's count again.
  if (pending.length && G.time - pending[0] > 1.5) {
    pending.length = 0
    for (const w of wild.values()) if (w.state === 'wild') w.hp = w.real
  }

  const target = me.zone === 'hub' ? null : currentTarget()
  const tapped = inputState.tapped !== taps
  const busy = me.down || G.travelling || G.paused || !me.p
  // Turns gently toward what it would hit, while punching or standing next to it.
  player.aim = null
  if (!busy && target && (inputState.action || G.time - comboAt < 0.7)) {
    player.aim = Math.atan2(target.x - player.position.x, (target === 'boss' ? boss.z : target.zz) - player.position.z)
    if (target === 'boss') player.aim = Math.atan2(boss.x - player.position.x, boss.z - player.position.z)
  }
  if (busy) {
    taps = inputState.tapped
    return target
  }
  if (hooks.drum?.(dt, tapped)) {
    taps = inputState.tapped
    return 'drum'
  }
  if ((tapped || inputState.action) && cooldown <= 0) {
    taps = inputState.tapped
    throwPunch(target)
  }
  return target
}

// --- Answers from the server ---
export function onPunched(d) {
  pending.shift()
  if (!pending.length) me.punches = d.n
  const w = wild.get(d.i)
  if (w) w.real = Math.max(0.001, d.hp)
  if (w && !queue.some((h) => h.i === d.i)) {
    if (w.state === 'wild') w.hp = pending.length ? Math.min(w.hp, d.hp) : Math.max(0.001, d.hp)
  }
}

export function onPetHit(d, squad) {
  const pet = squad.list[d.k]
  const isBoss = d.i === 'boss'
  const t = isBoss ? boss : wild.get(d.i)
  if (!t) return
  if (!isBoss) {
    t.real = Math.max(0.001, d.hp)
    t.hp = Math.min(t.hp, t.real)
  }
  if (!pet) return
  pet.view.attack(3)
  pet.lunge = 0.3
  setTimeout(() => {
    if (t.view.ids === null) return
    const tz = isBoss ? t.z : t.zz
    if (!isBoss) t.view.squashV = Math.max(t.view.squashV, 3)
    t.view.glow = Math.max(t.view.glow, 0.35)
    const y = isBoss ? 2 : t.view.height * 0.5
    const x = pet.x + (t.x - pet.x) * 0.7
    const z = pet.zz + (tz - pet.zz) * 0.7
    G.particles.hit(x, y, z, hitColor(pet.s), 0.55)
    G.numbers.show(fmt(Math.max(1, d.dmg)), x, (isBoss ? bossTop() * 0.5 : t.top) + 0.1, z, '#8ff0ff', 0.62, 0.7)
    strikeFx(pet.view.atk, pet.x, pet.view.y + pet.view.height * 0.6, pet.zz, x, y, z, hitColor(pet.s), Math.min(1.4, pet.size.scale + 0.3), 0.8)
  }, 150)
}

// Health of the own pets: every hit, and the healing once a second.
export function onPetHp(d, squad) {
  const was = me.army.get(d.id)
  me.army.set(d.id, { hp: d.hp, max: d.max, rest: d.rest, fall: d.fall, x: d.x, z: d.z, at: G.time, save: 0 })
  const pet = squad.list.find((q) => q.key === d.id)
  emit('army')
  if (!pet) return
  const x = pet.x
  const z = pet.zz
  if (d.from === 'boss') G.particles.hit(x, pet.view.height * 0.5, z, '#ff6b5f', 0.6)
  pet.view.hurt(0.8)
  G.numbers.show(`-${Math.round(d.hit)}`, x, pet.top + 0.4, z, '#ff8a5f', 0.7, 0.8)
  audio.play('punch2', { x, z, volume: 0.35, pitch: 1.25, gap: 0.1 })
  if (d.fall > 0) {
    squad.rest(pet, true)
    G.particles.ringDust(d.x, 0.2, d.z, 1.4, '#ffb0a0')
    audio.play('down', { volume: 0.7, pitch: 1.3, gap: 0.3 })
    emit('toast', { text: `${SPECIES[pet.s].name} fell! Stand beside it to save it`, bad: true })
    return
  }
  if (!(d.rest > 0) || was?.rest > 0) return
  squad.rest(pet, true)
  G.numbers.show('FAINTED', x, pet.top + 0.9, z, '#ffffff', 0.95, 1.4)
  G.particles.ringDust(x, 0.2, z, 1.2, '#fff0cc')
  audio.play('down', { x, z, volume: 0.45, pitch: 1.5, gap: 0.4 })
  emit('toast', { text: `${SPECIES[pet.s].name} fainted and needs a rest. It rests faster at home` })
}
export function onArmy(list, squad) {
  const was = new Map(me.army)
  me.army.clear()
  for (const [id, hp, max, rest, fall, x, z] of list) me.army.set(id, { hp, max, rest, fall, x, z, at: G.time, save: was.get(id)?.save ?? 0 })
  const p = player.renderPosition
  for (const pet of squad.list) {
    const rest = petRest(pet.key) > 0 || petFall(pet.key) > 0
    if (!rest && pet.faint >= 0) {
      const saved = pet.saved
      pet.saved = false
      squad.rest(pet, false, p.x, p.z)
      if (saved) continue
      pet.view.happy = 0.8
      G.numbers.show('RESTED!', pet.x, pet.top + 0.9, pet.zz, '#8bf07c', 0.95, 1.3)
      G.particles.sparkleUp(pet.x, 0.4, pet.zz, 1, '#8bf07c')
      audio.play('levelup', { x: pet.x, z: pet.zz, volume: 0.6, gap: 0.3 })
    } else if (rest) squad.rest(pet, true)
  }
  emit('army')
}
export function onPetSaved(d, squad) {
  const pet = squad.list.find((q) => q.key === d.id)
  if (!pet) return
  pet.saved = true
  pet.view.happy = 1
  G.numbers.show('SAVED!', pet.x, pet.top + 0.8, pet.zz, '#8bf07c', 1.3, 1.4)
  G.particles.burst(pet.x, 1, pet.zz, ['#8bf07c', '#ffffff'], 16, 6)
  audio.play('levelup', { vary: 0 })
}
export function onPetLost(d, squad) {
  me.army.delete(d.id)
  const pet = squad.list.find((q) => q.key === d.id)
  if (pet) {
    G.particles.sparkleUp(pet.x, 0.5, pet.zz, 1.2, '#cfe3ff')
    G.particles.sparkleUp(pet.x, 1, pet.zz, 0.8, '#ffffff')
  }
  audio.play('down', { volume: 0.6, pitch: 0.8 })
  emit('toast', { text: `${SPECIES[d.pet.s].name} was lost. Your Index still remembers it`, bad: true })
  emit('army')
}
// Fallen pets: their timers and the ring that fills while the player stands beside them.
const rings = []
export function updateRescue(dt) {
  rings.length = 0
  const p = player.position
  for (const v of me.army.values()) {
    if (!(v.fall > 0)) continue
    if (!me.down && Math.hypot(p.x - v.x, p.z - v.z) <= PET.reach) v.save = Math.min(1, v.save + dt / PET.save)
    else {
      v.save = 0
      v.fall = Math.max(0.05, v.fall - dt)
    }
    rings.push({ x: v.x, z: v.z, save: v.save, left: v.fall })
  }
  drawRescue(G.scene, rings, G.time)
}
export const anyFallen = () => rings.length > 0
// The pets whose health bar should show: in a fight, hurt or resting.
export function petBars(squad, want) {
  const busy = !!engagedSpot()
  for (const p of squad.list) if (p.away < 1 && (busy || me.army.has(p.key))) want('ally', p, p.x, (p.faint >= 0 ? p.view.height * 0.6 : p.top) + 0.2, p.zz, 40)
}

export function onHp(d) {
  const before = me.hp
  me.hp = d.hp
  if (d.hit) {
    hooks.avatar()?.hurt()
    audio.play('hurt')
    shake(d.hit > 20 ? JUICE.shake.slam * 0.8 : JUICE.shake.hurt)
    const p = player.renderPosition
    G.numbers.show(`-${Math.round(d.hit)}`, p.x, p.y + 2.2, p.z, '#ff6b5f', 0.9)
  }
  emit('hp', { hp: me.hp, before })
}
