// The shared zone boss: its body, the red warnings on the ground and what happens when they land.
// Health, movement and attacks all come from the server.
import { CircleGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry, Vector3 } from 'three'
import { BOSSES } from '../shared/balance.js'
import { JUICE } from '../config.js'
import { CreatureView } from '../creatures/view.js'
import { model } from '../creatures/models.js'
import { audio } from '../audio.js'
import { shake } from '../camera.js'
import { player } from '../player.js'
import { G, emit, me } from './ctx.js'

export let boss = null // { zone, hp, max, state, x, z, yaw, view, r }

// --- Ground warnings: all shapes in four instanced draws -----------------------------------------
const flat = (g) => g.rotateX(-Math.PI / 2)
const MAX = 12
let warn = null
const shapes = [] // { kind, x, z, yaw, r, len, w, t, windup, attack }
const m = new Matrix4()
const q = new Quaternion()
const v3 = new Vector3()
const s3 = new Vector3()
const UP = new Vector3(0, 1, 0)

function makeWarnings() {
  const red = (opacity) => new MeshBasicMaterial({ color: new Color('#ff2d1f'), transparent: true, opacity, depthWrite: false })
  const make = (geo, mat) => {
    const mesh = new InstancedMesh(geo, mat, MAX)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.visible = false
    mesh.renderOrder = 2
    G.scene.add(mesh)
    return mesh
  }
  const plane = flat(new PlaneGeometry(1, 1)).translate(0, 0, 0.5) // grows forward from its start
  return {
    disc: make(flat(new CircleGeometry(1, 40)), red(0.28)),
    fill: make(flat(new CircleGeometry(1, 40)), red(0.42)),
    edge: make(flat(new RingGeometry(0.94, 1, 40)), red(0.95)),
    bar: make(plane, red(0.28)),
    barFill: make(plane, red(0.42)),
  }
}

export function setBoss(d) {
  if (!d) return clearBoss()
  const fresh = !boss || boss.zone !== d.zone
  if (fresh) {
    clearBoss()
    const view = new CreatureView(G.batch, `boss:${d.zone}`, 1)
    boss = { zone: d.zone, view, def: BOSSES[d.zone], r: 3.2, x: d.x, z: d.z, sx: d.x, sz: d.z, gone: 0 }
  }
  const was = boss.state
  Object.assign(boss, { hp: d.hp, max: d.max, state: d.state, sx: d.x, sz: d.z, yaw: d.yaw, backAt: G.time + (d.left ?? 0) })
  if (d.state === 'gone') {
    shapes.length = 0
    if (was === 'fight') fall()
    else boss.view.setVisible(false)
  } else {
    boss.view.mode = 'normal'
    boss.view.pop = 1
    boss.view.y = 0
    boss.gone = 0
    boss.view.setVisible(true)
    if (was === 'gone' || fresh) {
      boss.x = d.x
      boss.z = d.z
    }
    if (d.state === 'fight' && was !== 'fight') {
      audio.play('roar', { x: d.x, z: d.z })
      audio.duck(1)
      boss.view.attack(0.9, 1)
    }
  }
  emit('boss', boss)
}
export function clearBoss() {
  boss?.view.dispose()
  boss = null
  shapes.length = 0
  emit('boss', null)
}

function fall() {
  boss.view.mode = 'defeated'
  boss.gone = 2.6
  audio.play('roar', { pitch: 0.7, x: boss.x, z: boss.z })
  audio.duck(3, 0.15)
  shake(JUICE.shake.slam)
}

export function moveBoss(d) {
  if (!boss) return
  boss.sx = d.x
  boss.sz = d.z
  boss.yaw = d.yaw
}

export function bossAttack(d) {
  if (!boss) return
  moveBoss(d)
  const move = { slam: 0, rocks: 1, line: 2 }[d.kind]
  boss.view.attack(0.5 / d.windup, move)
  audio.play('warn', { x: d.x, z: d.z, pitch: d.kind === 'slam' ? 1 : 1.15 })
  for (const s of d.shapes) if (shapes.length < MAX) shapes.push({ ...s, kind: d.kind, t: 0, windup: d.windup })
}

function land(s) {
  const P = G.particles
  const near = Math.hypot(player.renderPosition.x - s.x, player.renderPosition.z - s.z)
  audio.play('slam', { x: s.x, z: s.z, pitch: s.kind === 'rocks' ? 1.4 : 1, gap: 0.09 })
  shake(JUICE.shake.slam * Math.max(0.15, 1 - near / 40) * (s.kind === 'rocks' ? 0.6 : 1))
  const c = boss?.zone === 'canyon' ? '#e8b066' : '#8d7a5c'
  if (s.kind === 'line') {
    for (let i = 1; i < 9; i++) {
      const x = s.x + Math.sin(s.yaw) * (i / 8) * s.len
      const z = s.z + Math.cos(s.yaw) * (i / 8) * s.len
      P.hit(x, 0.6, z, boss?.zone === 'canyon' ? '#c8743a' : '#4aa53f', 1.5)
      P.dust(x, 0.1, z, 3, c)
    }
  } else {
    P.ringDust(s.x, 0.1, s.z, s.r * 0.8, c)
    P.hit(s.x, 0.8, s.z, c, 2.2)
  }
}

export function updateBoss(dt) {
  warn ??= makeWarnings()
  let discs = 0
  let bars = 0
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i]
    s.t += dt
    if (s.t >= s.windup) {
      land(s)
      shapes.splice(i, 1)
      continue
    }
    const k = Math.min(1, s.t / s.windup)
    if (s.kind === 'rocks') {
      // Something falls from the sky into the circle.
      const y = 16 * (1 - k * k)
      G.particles.spawn(s.x, y + 0.6, s.z, 0, 0, 0, 0.12, 2.1, 1.5, boss?.zone === 'canyon' ? '#b5642e' : '#6d6257', 3, 0, 0, 0, 7)
    }
    if (s.kind === 'line') {
      q.setFromAxisAngle(UP, s.yaw)
      warn.bar.setMatrixAt(bars, m.compose(v3.set(s.x, 0.3, s.z), q, s3.set(s.w, 1, s.len)))
      warn.barFill.setMatrixAt(bars, m.compose(v3.set(s.x, 0.32, s.z), q, s3.set(s.w, 1, s.len * k)))
      bars++
    } else {
      q.identity()
      warn.disc.setMatrixAt(discs, m.compose(v3.set(s.x, 0.3, s.z), q, s3.set(s.r, 1, s.r)))
      warn.edge.setMatrixAt(discs, m.compose(v3.set(s.x, 0.33, s.z), q, s3.set(s.r, 1, s.r)))
      warn.fill.setMatrixAt(discs, m.compose(v3.set(s.x, 0.32, s.z), q, s3.set(s.r * k, 1, s.r * k)))
      discs++
    }
  }
  for (const [name, n] of [['disc', discs], ['fill', discs], ['edge', discs], ['bar', bars], ['barFill', bars]]) {
    const w = warn[name]
    w.count = n
    w.visible = n > 0
    if (n) w.instanceMatrix.needsUpdate = true
  }

  if (!boss) return
  const v = boss.view
  const k = 1 - Math.exp(-6 * dt)
  const ox = boss.x
  const oz = boss.z
  boss.x += (boss.sx - boss.x) * k
  boss.z += (boss.sz - boss.z) * k
  v.speed = boss.state === 'fight' && v.attackT < 0 ? Math.hypot(boss.x - ox, boss.z - oz) / Math.max(dt, 1e-3) : 0
  v.x = boss.x
  v.z = boss.z
  if (boss.state === 'idle') {
    // Asleep on its feet, it still follows you with its eyes when you come close.
    const p = player.renderPosition
    const d = Math.hypot(p.x - boss.x, p.z - boss.z)
    if (d < 24) boss.yaw = Math.atan2(p.x - boss.x, p.z - boss.z)
    else boss.yaw = 0
  }
  const turn = Math.atan2(Math.sin(boss.yaw - v.yaw), Math.cos(boss.yaw - v.yaw))
  v.yaw += turn * (1 - Math.exp(-4 * dt))
  if (boss.gone > 0) {
    boss.gone -= dt
    v.pop = Math.min(1, boss.gone / 1)
    if (Math.random() < dt * 30) G.particles.sparkleUp(boss.x, 1, boss.z, 3)
    if (boss.gone <= 0) {
      G.particles.burst(boss.x, 3, boss.z, ['#9dff6a', '#ffe27a', '#ffffff'], 40, 14)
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
  if (boss.state === 'fight' && v.model.sparks && Math.random() < dt * 8) G.particles.sparkleUp(boss.x, 2, boss.z, 3, v.model.sparks)
  v.update(dt)
}

export const bossTop = () => model(`boss:${boss.zone}`).height
export const inBossRange = (range) => {
  if (!boss || boss.state === 'gone' || me.down) return false
  return Math.hypot(player.renderPosition.x - boss.x, player.renderPosition.z - boss.z) - boss.r < range
}
