// The shared zone boss: its entrance, its body, the red warnings on the ground and what happens when
// they land. Health, movement and attacks all come from the server.
import { BOSSES, bossSpecies } from '../shared/balance.js'
import { WILD } from '../shared/layout.js'
import { CAMERA, JUICE } from '../config.js'
import { CreatureView } from '../creatures/view.js'
import { hitColor } from '../creatures/models.js'
import { createWarnings } from '../gfx/warn.js'
import { audio } from '../audio.js'
import { filming, getMotion, playShot, shake, zoomTo } from '../camera.js'
import { player } from '../player.js'
import { SPRITE } from '../gfx/fx.js'
import { G, emit, me } from './ctx.js'

export let boss = null // { zone, hp, max, state, x, z, yaw, view, r, strong, share }

// How each kind of attack moves the body (rigs: 0 pound, 1 throw, 2 lunge, 3 call down).
const MOVES = { slam: 0, bloom: 0, avalanche: 0, eruption: 0, tide: 0, rocks: 1, stings: 1, line: 2, cone: 2, rampage: 2, spores: 3, thunder: 3, eclipse: 3, judgement: 3 }
const FALLING = { rocks: 1, thunder: 2 } // something comes down into the circle: stones, lightning
let warn = null
const shapes = [] // shapes of SHAPES with { kind, t, windup }
let wide = false
let titled = 0 // time the short title was last shown

export function setBoss(d) {
  if (!d) return clearBoss()
  const fresh = !boss || boss.zone !== d.zone
  if (fresh) {
    clearBoss()
    const id = bossSpecies(d.zone)
    boss = { zone: d.zone, id, view: new CreatureView(G.batch, id, 1, { arena: true }), def: BOSSES[d.zone], r: 3.4, x: d.x, z: d.z, sx: d.x, sz: d.z, gone: 0, share: 0, color: hitColor(id) }
  }
  const was = boss.state
  const wasStrong = boss.strong
  Object.assign(boss, { hp: d.hp, max: d.max, state: d.state, strong: d.strong, sx: d.x, sz: d.z, yaw: d.yaw, backAt: G.time + (d.left ?? 0) })
  const v = boss.view
  if (d.state === 'gone') {
    shapes.length = 0
    if (was === 'fight') fall()
    else v.setVisible(false)
  } else {
    v.mode = 'normal'
    v.pop = 1
    v.y = 0
    boss.gone = 0
    v.setVisible(true)
    if (was === 'gone' || fresh || d.state === 'idle') boss.share = 0
    if (was === 'gone' || fresh) {
      boss.x = d.x
      boss.z = d.z
      if (was === 'gone') {
        // Back again: it rises out of the ground with a rumble.
        v.pop = 0.01
        boss.rise = 0
        audio.play(`roar_${boss.zone}`, { x: d.x, z: d.z, volume: 0.6 })
        G.particles.ringDust(d.x, 0.2, d.z, 5)
      }
    }
    if (d.state === 'fight' && was !== 'fight') {
      roar(1)
      v.attack(0.9, 3)
    } else if (d.strong && !wasStrong && !fresh) {
      // Below half health: a second roar, sparks, and a warning on screen.
      roar(1.15)
      shapes.length = 0
      shake(JUICE.shake.slam)
      G.particles.burst(boss.x, 4, boss.z, ['#ff5a3c', '#ffb03c', boss.color], 44, 15)
      emit('bossStrong', boss)
    }
  }
  emit('boss', boss)
}
function roar(pitch) {
  boss.view.roar = 1
  audio.play(`roar_${boss.zone}`, { x: boss.x, z: boss.z, pitch, vary: 0.03 })
  audio.duck(1.2)
  shake(0.3)
  for (let i = 0; i < 3; i++) G.particles.ringDust(boss.x, 0.2, boss.z, 3 + i * 2)
}
export function clearBoss() {
  wide = false
  boss?.view.dispose()
  boss = null
  shapes.length = 0
  emit('boss', null)
}

function fall() {
  boss.view.mode = 'defeated'
  boss.view.attackT = -1
  boss.gone = 3
  audio.play(`roar_${boss.zone}`, { pitch: 0.7, x: boss.x, z: boss.z })
  audio.duck(3.4, 0.15)
  shake(JUICE.shake.slam)
  G.slow = 0.9 * getMotion() // a breath of slow motion, only for this player
}

// --- The entrance: once per boss a short film, later only the name -----------------------------------
export function checkEntrance() {
  if (!boss || boss.state === 'gone' || me.down || G.travelling || filming() || me.p.tut < 7) return
  const a = WILD[boss.zone].boss
  const p = player.renderPosition
  const d = Math.hypot(p.x - a.x, p.z - a.z)
  // Further back inside the arena, so the whole boss and the ground around it stay in view.
  if (d < a.r + 6 !== wide) {
    wide = !wide
    zoomTo(wide ? 21 : CAMERA.distance)
  }
  if (!wide) return
  if (me.p.met.includes(boss.zone) || !boss.view.model) {
    if (G.time - titled > 90) emit('bossTitle', { name: boss.def.name, short: true })
    titled = G.time
    return
  }
  titled = G.time
  me.p.met.push(boss.zone) // the server's answer follows
  G.link.send('met')
  const v = boss.view
  const h = v.height
  const toMe = Math.atan2(p.x - boss.x, p.z - boss.z)
  boss.yaw = v.yaw = toMe
  player.frozen = true
  setTimeout(() => boss && roar(1), 700)
  setTimeout(() => emit('bossTitle', { name: boss?.def.name ?? '', short: false }), 650)
  playShot(2.6, (k, eye, look) => {
    // From low at its feet, slowly out and around.
    const turn = toMe + 0.55 - k * 0.5
    const far = h * (0.75 + k * 0.55) + 4
    eye.x = boss ? boss.x + Math.sin(turn) * far : 0
    eye.z = boss ? boss.z + Math.cos(turn) * far : 0
    eye.y = 1.4 + k * h * 0.32
    look.x = boss?.x ?? 0
    look.z = boss?.z ?? 0
    look.y = h * (0.62 - k * 0.12)
  }, () => (player.frozen = me.down || G.travelling))
}

export function moveBoss(d) {
  if (!boss) return
  boss.sx = d.x
  boss.sz = d.z
  boss.yaw = d.yaw
  if (d.hp) boss.hp = d.hp
}

export function bossAttack(d) {
  if (!boss) return
  moveBoss(d)
  boss.view.attack(0.5 / d.windup, MOVES[d.kind] ?? 0)
  audio.play(d.unique && !d.i ? 'warn2' : 'warn', { x: d.x, z: d.z, pitch: 1 + (d.i ?? 0) * 0.06, gap: 0.12 })
  for (const s of d.shapes) shapes.push({ ...s, kind: d.kind, t0: 0, windup: d.windup })
}

const RUBBLE = { meadow: '#8d7a5c', canyon: '#e8b066', peaks: '#dff2ff', hollow: '#b58cf0', ocean: '#8fe4ff', volcano: '#ff8a3c', jungle: '#a08a5c', isles: '#ffffff', sanctum: '#cbbcff', godfall: '#ffe27a' }
function land(s) {
  const P = G.particles
  const p = player.renderPosition
  const c = RUBBLE[boss?.zone] ?? '#8d7a5c'
  const hot = boss?.color ?? c
  const near = Math.max(0, Math.hypot(p.x - s.x, p.z - s.z) - (s.t === 'disc' ? 0 : s.r ?? s.len ?? 0))
  const small = s.t === 'disc' && s.r < 5
  audio.play(s.kind === 'thunder' ? 'zapbig' : 'slam', { x: s.x, z: s.z, pitch: small ? 1.35 : 1, gap: 0.09 })
  shake(JUICE.shake.slam * Math.max(0.12, 1 - near / 40) * (small ? 0.5 : 1))
  const puff = (x, z, k) => {
    P.hit(x, 0.6, z, hot, k)
    P.dust(x, 0.1, z, 2, c)
  }
  if (s.t === 'line') {
    for (let i = 1; i < 9; i++) puff(s.x + Math.sin(s.yaw) * (i / 8) * s.len, s.z + Math.cos(s.yaw) * (i / 8) * s.len, 1.3)
  } else if (s.t === 'cone') {
    for (let i = 0; i < 9; i++) {
      const a = s.yaw + ((i % 3) - 1) * s.arc * 0.7
      const r = s.r * (0.3 + Math.floor(i / 3) * 0.3)
      puff(s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, 1.2)
    }
  } else if (s.t === 'ring') {
    const r = (s.r0 + Math.min(s.r, 21)) / 2
    for (let i = 0; i < 14; i++) puff(s.x + Math.sin(i * 0.449) * r, s.z + Math.cos(i * 0.449) * r, 1)
  } else {
    P.ringDust(s.x, 0.1, s.z, s.r * 0.8, c)
    P.hit(s.x, 0.8, s.z, hot, 1 + s.r * 0.12)
    if (s.kind === 'thunder') for (let i = 0; i < 5; i++) P.spawn(s.x, 2 + i * 3, s.z, 0, 0, 0, 0.22, 3.4, 2.6, '#fff6b0', SPRITE.streak, 0.9)
  }
}

// dt: the body's time, which stops for a moment on every hit; real: the warnings' time, which never does.
export function updateBoss(dt, real = dt) {
  warn ??= createWarnings(G.scene)
  warn.begin()
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i]
    s.t0 += real
    if (s.t0 >= s.windup) {
      land(s)
      shapes.splice(i, 1)
      continue
    }
    const k = s.t0 / s.windup
    if (FALLING[s.kind] === 1) G.particles.spawn(s.x, 16 * (1 - k * k) + 0.6, s.z, 0, 0, 0, 0.12, 2.1, 1.5, RUBBLE[boss?.zone] ?? '#6d6257', SPRITE.brick, 0, 0, 0, 7)
    if (s.kind === 'judgement') {
      // The one safe circle: a pillar of light that is seen from everywhere.
      G.particles.spawn(s.x + (Math.random() - 0.5) * 4, 3 + Math.random() * 8, s.z + (Math.random() - 0.5) * 4, 0, 2, 0, 0.35, 3.4, 2.2, '#d8ffb0', SPRITE.streak, 0.9)
      G.particles.sparkleUp(s.x, 0.3, s.z, s.r0 * 0.8, '#9dff8a')
    }
    warn.add(s, k)
  }
  warn.end()

  if (!boss) return
  const v = boss.view
  if (v.model && !boss.sized) {
    boss.sized = true
    boss.r = Math.max(3, Math.min(4.4, v.model.wide * 0.7))
    boss.color = hitColor(boss.id)
  }
  const k = 1 - Math.exp(-6 * dt)
  const ox = boss.x
  const oz = boss.z
  boss.x += (boss.sx - boss.x) * k
  boss.z += (boss.sz - boss.z) * k
  v.speed = boss.state === 'fight' && v.attackT < 0 ? Math.hypot(boss.x - ox, boss.z - oz) / Math.max(dt, 1e-3) : 0
  v.x = boss.x
  v.z = boss.z
  if (boss.rise !== undefined && boss.rise < 1) {
    boss.rise = Math.min(1, boss.rise + dt * 1.2)
    v.pop = 1 - (1 - boss.rise) ** 3
  }
  if (boss.state === 'idle' && !filming()) {
    // Asleep on its feet, it still follows you with its eyes when you come close.
    const p = player.renderPosition
    const d = Math.hypot(p.x - boss.x, p.z - boss.z)
    boss.yaw = d < 26 ? Math.atan2(p.x - boss.x, p.z - boss.z) : 0
  }
  const turn = Math.atan2(Math.sin(boss.yaw - v.yaw), Math.cos(boss.yaw - v.yaw))
  v.yaw += turn * (1 - Math.exp(-4 * dt))
  if (boss.gone > 0) {
    boss.gone -= dt
    // Staggers and glows, then shrinks into a shower of Coins.
    if (boss.gone < 0.8) v.pop = Math.max(0.01, boss.gone / 0.8)
    if (Math.random() < dt * 40) G.particles.sparkleUp(boss.x, 1, boss.z, 4)
    if (boss.gone <= 0) {
      G.particles.burst(boss.x, 3, boss.z, [boss.color, '#ffe27a', '#ffffff'], 46, 15)
      for (let i = 0; i < 3; i++) G.particles.coins(boss.x + (Math.random() - 0.5) * 4, 2, boss.z + (Math.random() - 0.5) * 4, 10)
      v.setVisible(false)
    }
  }
  // Nobody walks through it.
  if (boss.state !== 'gone' && !G.travelling) {
    const dx = player.position.x - boss.x
    const dz = player.position.z - boss.z
    const d = Math.hypot(dx, dz)
    if (d < boss.r && d > 0.01) {
      const out = Math.min(11, (boss.r - d) * 9)
      player.velocity.x = (dx / d) * out
      player.velocity.z = (dz / d) * out
    }
  }
  if (boss.state === 'fight' && Math.random() < dt * (boss.strong ? 16 : 7)) G.particles.sparkleUp(boss.x, 2, boss.z, 3, boss.strong ? '#ff8a4c' : v.model?.sparks ?? boss.color)
  v.update(dt)
}

export const bossTop = () => Math.min(11, boss.view.height)
export const inBossRange = (range) => {
  if (!boss || boss.state === 'gone' || me.down) return false
  return Math.hypot(player.renderPosition.x - boss.x, player.renderPosition.z - boss.z) - boss.r < range
}
