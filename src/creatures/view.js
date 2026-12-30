// One creature on screen: its place, its animation state and the matrices of its parts.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { BOSS_PET_SCALE, SPECIES } from '../shared/balance.js'
import { hasModel, model } from './models.js'
import { RIGS, attackPose } from './rigs.js'

const e = new Euler()
const q = new Quaternion()
const pos = new Vector3()
const scl = new Vector3()
const root = new Matrix4()
const STRIDE = 9 // rx ry rz px py pz sx sy sz

export class CreatureView {
  // arena: a boss at its full size; as a pet or picture it is as small as the others.
  constructor(batch, id, scale = 1, { golden = false, arena = false } = {}) {
    this.batch = batch
    this.id = id
    this.scale = scale * (SPECIES[id].boss && !arena ? BOSS_PET_SCALE : 1)
    this.golden = golden
    this.atk = SPECIES[id].atk ?? null
    this.model = null // arrives with the creature's world file
    this.ids = null
    this.x = this.y = this.z = this.yaw = 0
    this.phase = Math.random() * 10
    this.time = Math.random() * 10
    this.speed = 0 // m/s, picks idle or walk
    this.attackT = -1 // 0..1 while striking
    this.attackRate = 2.2
    this.move = 0 // which boss attack is playing
    this.roar = 0 // 1 -> 0
    this.hurtT = 0 // 1 -> 0 after a hit
    this.squash = 0
    this.squashV = 0
    this.glow = 0
    this.glowSent = 0
    this.pop = 1 // whole-body scale, for spawning and leaving
    this.mode = 'normal' // 'defeated'
    this.tilt = 0 // rad it lies on its side, for a pet that fainted
    this.happy = 0 // 1 -> 0 after being summoned
    this.visible = true
    this.skip = 0
    this.gone = false
    this.load()
  }
  load() {
    if (this.model || this.gone || !hasModel(this.id)) return !!this.model
    this.model = model(this.id)
    const parts = this.model.parts
    this.ids = this.batch.take(this.id, this.golden)
    this.pose = new Float32Array(parts.length * STRIDE)
    this.mats = parts.map(() => new Matrix4())
    this.parents = parts.map((p) => (p.name === 'body' ? -1 : parts.findIndex((o) => o.name === p.parent)))
    this.bodyAt = parts.findIndex((p) => p.name === 'body') * STRIDE
    this.rig = RIGS[this.model.rig]
    if (this.ids && !this.visible) for (const i of this.ids) this.batch.setVisible(i, false)
    return true
  }
  get height() {
    return (this.model?.height ?? 2) * this.scale
  }
  attack(rate = 2.2, move = 0) {
    this.attackT = 0
    this.attackRate = rate
    this.move = move
  }
  hurt(power = 1) {
    this.hurtT = 1
    this.squashV = 7 * power
    this.glow = Math.max(this.glow, 0.85)
  }
  setVisible(on) {
    if (on === this.visible) return
    this.visible = on
    if (!this.ids) return
    for (const i of this.ids) this.batch.setVisible(i, on)
  }

  update(dt) {
    if (!this.model && !this.load()) return
    if (!this.ids || !this.visible) return
    this.time += dt
    this.roar = Math.max(0, this.roar - dt * 0.55)
    if (this.attackT >= 0 && (this.attackT += dt * this.attackRate) >= 1) this.attackT = -1
    this.hurtT = Math.max(0, this.hurtT - dt * 4)
    this.happy = Math.max(0, this.happy - dt * 0.8)
    // Squash is a damped spring, so hits wobble a little.
    this.squashV += (-this.squash * 260 - this.squashV * 16) * dt
    this.squash += this.squashV * dt
    const wantGlow = this.mode === 'defeated' ? 0.92 : 0
    this.glow += (wantGlow - this.glow) * (1 - Math.exp(-(this.mode === 'defeated' ? 4 : 11) * dt))
    if (Math.abs(this.glow - this.glowSent) > 0.01) {
      this.glowSent = this.glow
      this.batch.setGlow(this.ids, this.glow)
    }

    const P = this.pose
    P.fill(0)
    const parts = this.model.parts
    for (let i = 0; i < parts.length; i++) P[i * STRIDE + 6] = P[i * STRIDE + 7] = P[i * STRIDE + 8] = 1
    this.rig(this, P, dt)
    attackPose(this, P, this.bodyAt)

    const s = this.scale * this.pop
    const sq = Math.max(-0.35, Math.min(0.4, this.squash))
    q.setFromEuler(e.set(0, this.yaw, this.tilt))
    root.compose(pos.set(this.x, this.y + Math.sin(this.tilt) * 0.5 * s, this.z), q, scl.set(s * (1 + sq * 0.6), s * (1 - sq), s * (1 + sq * 0.6)))
    for (let i = 0; i < parts.length; i++) {
      const o = i * STRIDE
      const at = parts[i].at
      // Parts on the right side hold mirrored rest places already; the pose mirrors by `side`.
      q.setFromEuler(e.set(P[o], P[o + 1], P[o + 2], 'YXZ'))
      const m = this.mats[i]
      m.compose(pos.set(at[0] + P[o + 3], at[1] + P[o + 4], at[2] + P[o + 5]), q, scl.set(P[o + 6], P[o + 7], P[o + 8]))
      m.premultiply(this.parents[i] < 0 ? root : this.mats[this.parents[i]])
      this.batch.setMatrix(this.ids[i], m)
    }
  }
  dispose() {
    this.gone = true
    if (this.ids) {
      this.batch.setGlow(this.ids, 0)
      this.batch.give(this.ids)
    }
    this.ids = null
  }
}
