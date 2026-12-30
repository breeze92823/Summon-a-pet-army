// Pets that walk with a player: formation, joining the fight, and settling into the pen at home.
import { PET, SIZES } from '../shared/balance.js'
import { PLOT, plotToWorld, worldToPlot } from '../shared/layout.js'
import { CreatureView } from '../creatures/view.js'
import { G, me } from './ctx.js'

// Share of a pet's health left, and the s it still has to rest after fainting.
export const petShare = (id) => {
  const v = me.army.get(id)
  return v ? Math.max(0, v.hp / v.max) : 1
}
export const petRest = (id) => {
  const v = me.army.get(id)
  return v?.rest > 0 ? Math.max(1, Math.ceil(v.rest - (G.time - v.at) * (me.home ? PET.homeRest : 1))) : 0
}
// s left to save a pet that fell, 0 for all others.
export const petFall = (id) => {
  const v = me.army.get(id)
  return v?.fall > 0 ? Math.max(0.1, v.fall) : 0
}
const LIE = 2.4 // s a fainted pet lies where it fell before it goes off to rest

const turn = (a, b, max) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + Math.max(-max, Math.min(max, d))
}

export class Pet {
  constructor(d, x, z) {
    this.key = d.id
    this.s = d.s
    this.z = d.z
    this.g = d.g
    this.d = d // the owner's record: experience grows in it
    this.size = SIZES[d.z]
    this.x = x
    this.zz = z
    this.view = new CreatureView(G.batch, d.s, this.size.scale, { golden: !!d.g })
    this.view.pop = 0
    this.age = 0
    this.vx = 0
    this.vz = 0
    this.lunge = 0
    this.faint = -1 // s since it fainted, -1 while it is up
    this.away = 0 // 0..1: gone to rest out of sight
    this.wait = 0
    this.gx = x
    this.gz = z
    this.payIn = 1 + Math.random() * 2
  }
  get top() {
    return this.view.y + this.view.height
  }
  // Walks toward gx, gz; `eager` = how fast it may go.
  walk(dt, gx, gz, eager, face = null) {
    const dx = gx - this.x
    const dz = gz - this.zz
    const d = Math.hypot(dx, dz)
    const want = d < 0.25 ? 0 : Math.min(eager, d * 3.2)
    const k = 1 - Math.exp(-9 * dt)
    this.vx += ((d > 0.01 ? (dx / d) * want : 0) - this.vx) * k
    this.vz += ((d > 0.01 ? (dz / d) * want : 0) - this.vz) * k
    this.x += this.vx * dt
    this.zz += this.vz * dt
    const v = this.view
    v.speed = Math.hypot(this.vx, this.vz)
    if (v.speed > 0.5) v.yaw = turn(v.yaw, Math.atan2(this.vx, this.vz), 10 * dt)
    else if (face !== null) v.yaw = turn(v.yaw, face, 6 * dt)
    return d
  }
  draw(dt) {
    const v = this.view
    this.age += dt
    const t = Math.min(1, this.age / 0.4)
    v.pop = (t < 1 ? 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 : 1) * (1 - this.away)
    v.setVisible(this.away < 1)
    v.tilt += ((this.faint >= 0 ? 1.45 : 0) - v.tilt) * (1 - Math.exp(-10 * dt))
    v.x = this.x
    v.z = this.zz
    v.update(dt)
  }
  dispose() {
    this.view.dispose()
  }
}

// Two lines that open like a V beside and behind the player, bigger pets further out, so the camera
// always sees the player between them.
const spot = { side: 0, back: 0 }
function seat(list, i) {
  const row = i >> 1
  const wide = list[i].size.scale
  spot.side = (i & 1 ? 1 : -1) * (1.5 + wide * 0.75 + row * 0.85)
  spot.back = 1.1 + row * 1.75
  return spot
}

export class Squad {
  constructor() {
    this.list = []
  }
  // pets: [{ id, s, z }]. Keeps the ones that stay; new ones appear at x, z.
  set(pets, x, z) {
    const next = []
    for (const d of pets) {
      const i = this.list.findIndex((p) => p.key === d.id && p.s === d.s && p.z === d.z)
      const pet = i >= 0 ? this.list.splice(i, 1)[0] : new Pet(d, x + Math.random() - 0.5, z + Math.random() - 0.5)
      pet.d = d
      next.push(pet)
    }
    for (const p of this.list) p.dispose()
    this.list = next
  }
  // Moves every pet next to x, z at once (after travelling).
  gather(x, z, yaw) {
    this.list.forEach((p, i) => {
      const s = seat(this.list, i)
      p.x = p.gx = x - Math.sin(yaw) * s.back + Math.cos(yaw) * s.side
      p.zz = p.gz = z - Math.cos(yaw) * s.back - Math.sin(yaw) * s.side
      p.vx = p.vz = 0
      p.view.yaw = yaw
    })
  }

  // A pet of the own army fainted or woke up.
  rest(p, on, x, z) {
    if (on === p.faint >= 0) return
    p.faint = on ? 0 : -1
    p.vx = p.vz = p.view.speed = 0
    if (on || p.away === 0) return
    p.away = 0
    p.age = 0
    p.x = x + Math.random() - 0.5
    p.zz = z + Math.random() - 0.5
  }

  // engaged: { x, z, r } a fight to join. pen: plot index to rest in.
  update(dt, x, z, yaw, speed, engaged, pen = -1) {
    const n = this.list.length
    for (let i = 0; i < n; i++) {
      const p = this.list[i]
      if (p.faint >= 0) {
        p.faint += dt
        p.view.speed = 0
        const v = me.army.get(p.key)
        if (v?.fall > 0) {
          // It waits where it fell for its player.
          const k = 1 - Math.exp(-9 * dt)
          p.x += (v.x - p.x) * k
          p.zz += (v.z - p.zz) * k
          p.faint = Math.min(p.faint, 1)
        } else if (pen >= 0) {
          // At home it sleeps in the pen.
          if (p.away > 0 || p.bed !== pen) {
            const g = plotToWorld(pen, (i % 4 - 1.5) * 2.2, PLOT.pen.z0 + 2.4 + (i >> 2) * 2.4)
            p.x = g.x
            p.zz = g.z
            p.bed = pen
          }
          p.away = 0
        } else {
          p.bed = -1
          if (p.faint > LIE) p.away = Math.min(1, p.away + dt * 2.5)
        }
        p.draw(dt)
        continue
      }
      p.bed = -1
      if (pen >= 0) penWalk(p, pen, dt)
      else if (engaged) {
        // Spread around the target, away from each other and from the player.
        const from = Math.atan2(x - engaged.x, z - engaged.z)
        const a = from + Math.PI + (i - (n - 1) / 2) * Math.min(1.1, 4 / Math.max(1, n))
        const r = engaged.r + 0.75 * p.size.scale + 0.5 - (p.lunge > 0 ? 0.5 : 0)
        p.walk(dt, engaged.x + Math.sin(a) * r, engaged.z + Math.cos(a) * r, 14, Math.atan2(engaged.x - p.x, engaged.z - p.zz))
      } else {
        const s = seat(this.list, i)
        const gx = x - Math.sin(yaw) * s.back + Math.cos(yaw) * s.side
        const gz = z - Math.cos(yaw) * s.back - Math.sin(yaw) * s.side
        const d = p.walk(dt, gx, gz, Math.max(7, speed * 1.35), yaw)
        if (d > 32) {
          p.x = gx
          p.zz = gz
        }
      }
      p.lunge -= dt
      // Gently apart, so two pets never share a place.
      for (let j = 0; j < i; j++) {
        const o = this.list[j]
        if (o.faint >= 0) continue
        const dx = p.x - o.x
        const dz = p.zz - o.zz
        const min = 0.75 * (p.size.scale + o.size.scale)
        const d = Math.hypot(dx, dz)
        if (d < min && d > 0.001) {
          const k = ((min - d) / d) * Math.min(1, 5 * dt)
          p.x += dx * k
          p.zz += dz * k
        }
      }
      p.draw(dt)
    }
  }
  dispose() {
    for (const p of this.list) p.dispose()
    this.list = []
  }
}

// Wandering inside a plot's pen; from outside, it goes through the gate first.
export function penWalk(p, plot, dt) {
  const l = worldToPlot(plot, p.x, p.zz)
  const b = PLOT.pen
  const inside = l.z < b.z1 - 0.4 && l.z > b.z0 && Math.abs(l.x) < b.x1
  if (!inside && l.z >= b.z1 - 0.4) {
    const lined = Math.abs(l.x) < 1.1
    const g = plotToWorld(plot, lined ? 0 : l.x * 0.2, lined ? b.z1 - 2.5 : b.z1 + 2)
    p.walk(dt, g.x, g.z, 7)
    p.wait = 0
    return
  }
  if ((p.wait -= dt) < 0) {
    p.wait = 2 + Math.random() * 5
    const g = plotToWorld(plot, b.x0 + 1.8 + Math.random() * (b.x1 - b.x0 - 3.6), b.z0 + 1.8 + Math.random() * (b.z1 - b.z0 - 4))
    p.gx = g.x
    p.gz = g.z
  }
  p.walk(dt, p.gx, p.gz, 1.9)
}
