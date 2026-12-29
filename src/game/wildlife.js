// The local player's own wild creatures. The server decides what lives where, its health and when
// it strikes; how it wanders, notices, chases and goes home is played here.
import { COMBAT, SIZES, SPECIES } from '../shared/balance.js'
import { wildRadius } from '../shared/rules.js'
import { WILD } from '../shared/layout.js'
import { CreatureView } from '../creatures/view.js'
import { audio } from '../audio.js'
import { player } from '../player.js'
import { segmentClear } from '../physics.js'
import { G, emit, me } from './ctx.js'

export const wild = new Map() // spawn index -> creature

const turn = (a, b, max) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + Math.max(-max, Math.min(max, d))
}

class Wild {
  constructor(zone, d) {
    const [hx, hz] = WILD[zone].spawns[d.i]
    this.i = d.i
    this.s = d.s
    this.z = d.z
    this.def = SPECIES[d.s]
    this.size = SIZES[d.z]
    this.hp = this.real = d.hp // shown, and last confirmed by the server
    this.max = d.max
    this.state = d.st // 'wild' | 'defeated'
    this.hx = this.x = this.tx = hx
    this.hz = this.zz = this.tz = hz
    this.r = wildRadius(d.z)
    this.kx = this.kz = 0 // knockback
    this.wait = Math.random() * 3
    this.angry = false
    this.noticed = 0
    this.view = new CreatureView(G.batch, d.s, this.size.scale)
    this.view.yaw = Math.random() * 6.28
    this.view.pop = 0
    if (this.state === 'defeated') this.view.mode = 'defeated'
    this.age = 0
    this.sparkle = 0
    this.leaving = 0
  }
  get top() {
    return this.view.y + this.view.height
  }

  update(dt) {
    const v = this.view
    this.age += dt
    if (this.leaving > 0) {
      // Fades out: shrinks into the glow.
      this.leaving -= dt
      v.glow = 1
      v.mode = 'defeated'
      v.pop = Math.max(0, this.leaving / 0.6)
      v.y += dt * 1.2
      v.update(dt)
      return this.leaving > 0
    }
    if (v.pop < 1) {
      const t = Math.min(1, this.age / 0.45)
      v.pop = t < 1 ? 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2 : 1
    }
    const px = player.renderPosition.x
    const pz = player.renderPosition.z
    const dx = px - this.x
    const dz = pz - this.zz
    const dist = Math.hypot(dx, dz)
    let speed = 0
    if (this.state === 'wild') {
      const reach = this.r + 1.35
      if (this.angry) {
        // Fights back: keeps up with the player, but never leaves its patch.
        const fromHome = Math.hypot(px - this.hx, pz - this.hz)
        const k = fromHome > COMBAT.leash ? COMBAT.leash / fromHome : 1
        let gx = this.hx + (px - this.hx) * k
        let gz = this.hz + (pz - this.hz) * k
        const gd = Math.hypot(gx - this.x, gz - this.zz)
        const stop = k < 1 ? 0.4 : reach
        if (gd > stop + 0.35) {
          speed = this.def.shy ? 5.4 : 4.6
          gx = (gx - this.x) / gd
          gz = (gz - this.zz) / gd
          this.x += gx * speed * dt
          this.zz += gz * speed * dt
        }
        v.yaw = turn(v.yaw, Math.atan2(dx, dz), 9 * dt)
      } else if (dist < 7.5 && !me.down) {
        // Notices the player: turns to look, and shy ones back away.
        if (this.noticed <= 0 && dist < 6) {
          audio.play('squeak', { pitch: 1.35 - this.size.scale * 0.35, x: this.x, z: this.zz, volume: 0.7 })
          v.squashV = 4
        }
        this.noticed = 3
        const away = this.def.shy && dist < 6 && Math.hypot(this.x - this.hx - dx * 0.2, this.zz - this.hz - dz * 0.2) < 7
        if (away) {
          speed = 3.4
          this.x -= (dx / dist) * speed * dt
          this.zz -= (dz / dist) * speed * dt
          v.yaw = turn(v.yaw, Math.atan2(-dx, -dz), 7 * dt)
        } else v.yaw = turn(v.yaw, Math.atan2(dx, dz), 5 * dt)
        this.tx = this.x
        this.tz = this.zz
      } else {
        // Wanders around its home.
        const gx = this.tx - this.x
        const gz = this.tz - this.zz
        const gd = Math.hypot(gx, gz)
        if (gd > 0.3) {
          speed = Math.hypot(this.x - this.hx, this.zz - this.hz) > 6 ? 3.4 : 1.7
          this.x += (gx / gd) * speed * dt
          this.zz += (gz / gd) * speed * dt
          v.yaw = turn(v.yaw, Math.atan2(gx, gz), 5 * dt)
        } else if ((this.wait -= dt) < 0) {
          this.wait = 1.5 + Math.random() * 4
          const a = Math.random() * 6.28
          const r = Math.random() * 4.2
          const nx = this.hx + Math.sin(a) * r
          const nz = this.hz + Math.cos(a) * r
          if (segmentClear(this.x, 0.8, this.zz, nx, 0.8, nz) === 1) {
            this.tx = nx
            this.tz = nz
          }
        }
      }
      this.noticed -= dt
      // Never inside the player.
      const min = this.r + 0.55
      if (dist < min && dist > 0.01) {
        const push = (min - dist) * Math.min(1, 10 * dt)
        this.x -= (dx / dist) * push
        this.zz -= (dz / dist) * push
      }
    } else if ((this.sparkle -= dt) < 0) {
      this.sparkle = 0.07
      G.particles.sparkleUp(this.x, 0.3, this.zz, this.r * 1.1)
    }
    this.x += this.kx * dt
    this.zz += this.kz * dt
    const damp = Math.exp(-9 * dt)
    this.kx *= damp
    this.kz *= damp

    v.x = this.x
    v.z = this.zz
    v.speed = speed
    // Far ones think in slower steps.
    const far = dist > 55
    if (far && ++v.skip % 3) return true
    v.update(far ? dt * 3 : dt)
    return true
  }
}

export function setWild(zone, list) {
  clearWild()
  for (const d of list) addWild(zone, d)
}
export function addWild(zone, d) {
  removeWild(d.i, true)
  const w = new Wild(zone, d)
  wild.set(d.i, w)
  emit('wildSpawn', w)
  return w
}
export function removeWild(i, now = false) {
  const w = wild.get(i)
  if (!w) return
  if (!now) {
    if (w.leaving <= 0) w.leaving = 0.6
    return
  }
  w.view.dispose()
  wild.delete(i)
}
export function clearWild() {
  for (const w of wild.values()) w.view.dispose()
  wild.clear()
}
export function updateWild(dt) {
  for (const w of wild.values()) if (!w.update(dt)) removeWild(w.i, true)
}

// The creature a punch would hit: the closest in reach, a little biased to where the player faces.
export function nearestWild(range) {
  const p = player.renderPosition
  let best = null
  let score = Infinity
  for (const w of wild.values()) {
    if (w.state !== 'wild' || w.leaving > 0) continue
    const dx = w.x - p.x
    const dz = w.zz - p.z
    const d = Math.hypot(dx, dz) - w.r
    if (d > range) continue
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - player.facing), Math.cos(Math.atan2(dx, dz) - player.facing)))
    const s = d + off * 0.5
    if (s < score) {
      score = s
      best = w
    }
  }
  return best
}
