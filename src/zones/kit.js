// Scenery shared by the zones: checkered ground, stepped cliffs, trees, bushes, rocks, flowers,
// portal pads. Everything goes into a Builder (merged), with colliders registered alongside.
import { STUD, TILE } from '../config.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { solidBox, solidPole } from '../physics.js'

const cache = new Map()
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}
const studded = (v, unit = STUD, shade = [0.72, 1.08]) => meshVox(v, { unit, uvScale: unit / STUD, shade })

export const pick = (list, rand) => list[Math.floor(rand() * list.length)]

// --- Ground ---------------------------------------------------------------------
// Checkered squares over a rectangle; inside(x, z) can leave some out.
export function ground(b, x0, z0, x1, z1, light, dark, inside = () => true, y = 0) {
  for (let z = z0; z < z1; z += TILE) {
    for (let x = x0; x < x1; x += TILE) {
      if (!inside(x + TILE / 2, z + TILE / 2)) continue
      const odd = (Math.round(x / TILE) + Math.round(z / TILE)) & 1
      b.poly(y, [[x, z], [x, z + TILE], [x + TILE, z + TILE], [x + TILE, z]], odd ? light : dark)
    }
  }
}

// --- Cliffs ---------------------------------------------------------------------
// Terraced brick blocks along a line from [x0, z0] to [x1, z1]; `out` is the yaw pointing away from
// the playable side. One collider wall runs along the foot.
export function cliffLine(b, rand, x0, z0, x1, z1, out, { colors, cap, terraces = 3, step = 10, rise = 5, first = 5.5, solid = true, depth = 6.5 }) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(1, Math.round(len / step))
  const ox = Math.sin(out)
  const oz = Math.cos(out)
  for (let t = 0; t < terraces; t++) {
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5 + (t % 2) * 0.35 + (rand() - 0.5) * 0.3) / n
      const off = t * depth + depth * 0.5 + rand() * 1.8
      const x = x0 + (x1 - x0) * k + ox * off
      const z = z0 + (z1 - z0) * k + oz * off
      const h = first + t * rise + rand() * 4.2
      const w = (len / n) * (1.12 + rand() * 0.45)
      const d = depth + 3 + rand() * 2
      const yaw = out + (rand() - 0.5) * 0.24
      b.box(x, -0.5, z, w, h, d, pick(colors, rand), { yaw, shade: 0.78 })
      b.box(x, h - 0.6, z, w + 0.9, 0.95, d + 0.9, cap, { yaw, shade: 0.7, bottom: true })
      // A grassy ledge sticking out halfway up, as in the reference.
      if (rand() < 0.55 && h > 8) {
        const lh = h * (0.35 + rand() * 0.3)
        const lw = w * (0.45 + rand() * 0.4)
        const lx = x - ox * (d / 2 - 0.4) + oz * (rand() - 0.5) * w * 0.5
        const lz = z - oz * (d / 2 - 0.4) - ox * (rand() - 0.5) * w * 0.5
        b.box(lx, 0, lz, lw, lh, 2.6, pick(colors, rand), { yaw, shade: 0.8 })
        b.box(lx, lh - 0.3, lz, lw + 0.5, 0.7, 3.2, cap, { yaw, shade: 0.75, bottom: true })
      }
    }
  }
  if (solid) solidBox((x0 + x1) / 2 + ox * 3, 0, (z0 + z1) / 2 + oz * 3, len + 2, 30, 6, out)
}

// --- Plants ---------------------------------------------------------------------
const crown = (seed, w, h, tones) =>
  once(`crown${seed}${w}${h}${tones}`, () => {
    const v = new Vox(w, h, w)
    const c = w / 2
    v.ball(c, h * 0.42, c, c, h * 0.55, c, tones[0], 2.8)
    // A few lumps make every crown different and stair-stepped.
    const lumps = [[0.3, 0.62, 0.35, 0.34], [0.68, 0.7, 0.6, 0.36], [0.45, 0.35, 0.8, 0.3], [0.75, 0.4, 0.28, 0.3], [0.5, 0.85, 0.5, 0.28]]
    lumps.forEach(([x, y, z, r], i) => {
      const j = Math.sin(seed * 7 + i * 3) * 0.06
      v.ball((x + j) * w, y * h, (z - j) * w, r * w, r * h * 0.8, r * w, tones[i % tones.length], 3)
    })
    return studded(v)
  })

const GREENS = ['#48ad3e', '#55bd46', '#3f9f38']
const LIMES = ['#9bd94f', '#aee45f', '#8bcb46']

export function tree(b, x, z, rand, scale = 1, tones = GREENS) {
  const h = 5.2 + rand() * 1.4
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, 0, 0, 1.5 * scale, h * scale, 1.5 * scale, '#7b4a2c', { shade: 0.7 })
    b.box(0, 0, 0, 2.3 * scale, 0.7 * scale, 1.6 * scale, '#6b3f25')
    b.box(0, 0, 0, 1.6 * scale, 0.6 * scale, 2.4 * scale, '#6b3f25')
    b.box(1.2 * scale, h * 0.62 * scale, 0, 2 * scale, 0.6 * scale, 0.6 * scale, '#7b4a2c', { rz: 0.5 })
  })
  const seed = Math.floor(rand() * 3)
  b.add(crown(seed, 13, 8, tones), x, (h - 1.2) * scale, z, Math.floor(rand() * 4) * 1.571, scale)
  b.add(crown(seed + 1, 8, 6, tones), x + (rand() - 0.5) * 2 * scale, (h + 2.4) * scale, z + (rand() - 0.5) * 2 * scale, 0, scale)
  solidPole(x, 0, z, 0.9 * scale, 6)
}

export function birch(b, x, z, rand, scale = 1) {
  const h = 6.4 + rand() * 1.6
  const lean = (rand() - 0.5) * 0.14
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, 0, 0, 0.85 * scale, h * scale, 0.85 * scale, '#f0ede4', { rz: lean, stud: false, shade: 0.8 })
    for (let i = 0; i < 6; i++) b.box(-lean * h * (i / 6) * 0.5 + (i % 2 ? 0.3 : -0.3) * scale, (0.8 + i * 0.95) * scale, (i % 3 ? 0.05 : -0.05) * scale, 0.42 * scale, 0.26 * scale, 0.92 * scale, '#2e2b2b', { stud: false })
    b.box(0, 0, 0, 1.5 * scale, 0.4 * scale, 1.5 * scale, '#e2ddd0')
  })
  b.add(crown(4, 10, 7, LIMES), x, (h - 1.6) * scale, z, Math.floor(rand() * 4) * 1.571, scale)
  b.add(crown(5, 6, 5, LIMES), x + (rand() - 0.5) * 1.6, (h + 1.5) * scale, z, 0, scale)
  solidPole(x, 0, z, 0.6 * scale, 6)
}

export function bush(b, x, z, rand, scale = 1, tones = ['#3da23c', '#48b046'], berries = false) {
  const data = once(`bush${tones}${berries}`, () => {
    const v = new Vox(9, 5, 7)
    v.ball(3.5, 0.5, 3.5, 3.6, 3.6, 3.4, tones[0], 3)
    v.ball(6, 0.4, 3.6, 3, 4.6, 3, tones[1], 3)
    if (berries) for (const [px, py, pz] of [[2, 3, 3], [6, 4, 3], [4, 2, 6], [7, 3, 5]]) v.set(px, py, pz, '#e23a3a')
    return studded(v)
  })
  b.add(data, x, -0.05, z, rand() * 6.28, scale)
}

export function rock(b, x, z, rand, scale = 1, colors = ['#7088dc', '#839be8', '#6078cc'], solid = true) {
  const w = (4.2 + rand() * 2) * scale
  const d = (3.4 + rand() * 1.6) * scale
  const h = (2 + rand() * 1.3) * scale
  const yaw = rand() * 6.28
  b.at(x, 0, z, yaw, () => {
    b.box(0, -0.2, 0, w, h * 0.62, d, colors[0], { shade: 0.72 })
    b.box(w * 0.06, h * 0.35, -d * 0.04, w * 0.8, h * 0.5, d * 0.8, colors[1], { shade: 0.8 })
    b.box(-w * 0.05, h * 0.75, 0, w * 0.5, h * 0.35, d * 0.55, colors[2], { shade: 0.85 })
    b.box(w * 0.42, -0.1, d * 0.3, w * 0.4, h * 0.36, d * 0.5, colors[2], { yaw: 0.5 })
  })
  if (solid) solidBox(x, 0, z, w, h * 0.85, d, yaw)
}

export function mushroom(b, x, z, rand, scale = 1) {
  const s = (0.7 + rand() * 0.7) * scale
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, 0, 0, 0.6 * s, 0.9 * s, 0.6 * s, '#f6ead2', { stud: false })
    b.box(0, 0.8 * s, 0, 2 * s, 0.6 * s, 2 * s, '#d9302e', { bottom: true, stud: false })
    b.box(0, 1.3 * s, 0, 1.3 * s, 0.35 * s, 1.3 * s, '#e64541', { stud: false })
    for (const [dx, dz] of [[0.45, 0.3], [-0.4, 0.45], [-0.2, -0.45], [0.75, -0.55]]) b.box(dx * s, 1.38 * s, dz * s, 0.3 * s, 0.3 * s, 0.3 * s, '#fff6ec', { stud: false })
  })
}

export function stump(b, x, z, rand) {
  b.at(x, 0, z, rand() * 6.28, () => {
    b.cyl(0, 0, 0, 0.95, 0.8, 0.9, '#8a5733', { seg: 8, top: '#d8a86c' })
    b.box(0.9, 0, 0.3, 1, 0.35, 0.5, '#7b4a2c')
  })
}

const PETALS = ['#ffffff', '#ffd1e6', '#ffe27a', '#c9b2ff']
export function flowers(b, x, z, rand, n = 5) {
  for (let i = 0; i < n; i++) {
    const px = x + (rand() - 0.5) * 3
    const pz = z + (rand() - 0.5) * 3
    const h = 0.35 + rand() * 0.3
    const c = pick(PETALS, rand)
    b.box(px, 0, pz, 0.08, h, 0.08, '#4f9c35', { stud: false })
    b.box(px, h, pz, 0.36, 0.1, 0.14, c, { stud: false, yaw: 0.4 })
    b.box(px, h, pz, 0.14, 0.1, 0.36, c, { stud: false, yaw: 0.4 })
    b.box(px, h + 0.05, pz, 0.13, 0.1, 0.13, '#f5b52e', { stud: false })
  }
}
export function tuft(b, x, z, rand, color = '#5fb63e') {
  for (let i = 0; i < 3; i++) b.box(x + (rand() - 0.5) * 0.5, 0, z + (rand() - 0.5) * 0.5, 0.1, 0.35 + rand() * 0.35, 0.1, color, { stud: false, rx: (rand() - 0.5) * 0.6, rz: (rand() - 0.5) * 0.6 })
}
export function reed(b, x, z, rand) {
  const h = 1.8 + rand() * 1.1
  b.box(x, 0, z, 0.1, h, 0.1, '#6d9c3a', { stud: false, rz: (rand() - 0.5) * 0.16 })
  b.box(x, h, z, 0.26, 0.75, 0.26, '#7a4526', { stud: false })
}

// --- Portal pads -----------------------------------------------------------------
// The stone disc every zone pad stands on, with its own symbol and two pillars. `tone` colours it;
// locked pads pass a grey.
export function pad(b, x, z, yaw, r, zone, open) {
  const stone = open ? '#dfe9df' : '#8f9dbf'
  const dark = open ? '#a9b8ad' : '#7987ab'
  const rim = open ? { meadow: '#4fae45', canyon: '#e0a13a' }[zone] ?? '#8fa0c8' : '#7c8aae'
  b.at(x, 0, z, yaw, () => {
    b.cyl(0, 0, 0, r, r * 0.97, 0.28, rim, { seg: 28, top: rim })
    b.ring(0, 0.29, 0, 0, r * 0.86, stone, { seg: 28 })
    b.ring(0, 0.3, 0, r * 0.52, r * 0.57, open ? '#8dffb0' : dark, { seg: 28, glow: open })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283
      b.box(Math.sin(a) * r * 0.74, 0.28, Math.cos(a) * r * 0.74, 0.28, 0.06, 0.6, open ? rim : dark, { yaw: a, stud: false })
    }
    symbol(b, zone, r * 0.46, open)
    for (const side of [-1, 1]) pillar(b, zone, side * r * 0.86, r * 0.3 * side, open)
  })
}

function symbol(b, zone, r, open) {
  const c = (css) => (open ? css : '#6f7da3')
  if (zone === 'meadow') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283
      b.box(Math.sin(a) * r * 0.6, 0.29, Math.cos(a) * r * 0.6, r * 0.42, 0.08, r * 0.8, c('#ffffff'), { yaw: a, stud: false })
      b.box(Math.sin(a + 0.52) * r * 0.5, 0.28, Math.cos(a + 0.52) * r * 0.5, r * 0.24, 0.06, r * 0.5, c('#ffd3e8'), { yaw: a + 0.52, stud: false })
    }
    b.cyl(0, 0.3, 0, r * 0.28, r * 0.22, 0.16, c('#f7d02e'), { seg: 12 })
  } else if (zone === 'canyon') {
    b.cyl(0, 0.28, 0, r * 0.42, r * 0.38, 0.1, c('#ffb53a'), { seg: 16 })
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283
      b.box(Math.sin(a) * r * 0.75, 0.28, Math.cos(a) * r * 0.75, 0.16, 0.07, r * 0.42, c('#e8862e'), { yaw: a, stud: false })
    }
  } else if (zone === 'peaks') {
    for (const [dx, s] of [[-0.35, 0.7], [0.3, 1]]) for (let i = 0; i < 4; i++) b.box(dx * r, 0.28, (0.5 - i * 0.28 * s) * r, (0.9 - i * 0.22) * r * s, 0.07, 0.24 * r, '#6f7da3', { stud: false })
  } else if (zone === 'hollow') {
    for (let i = 0; i < 9; i++) b.box(Math.sin(i * 0.5) * r * 0.62, 0.28, Math.cos(i * 0.5) * r * 0.62, 0.3 * r, 0.07, 0.3 * r, '#6f7da3', { yaw: i * 0.5, stud: false })
  } else if (zone === 'ocean') {
    for (let k = -1; k < 2; k++) for (let i = -2; i < 3; i++) b.box(i * r * 0.3, 0.28, k * r * 0.42 + (i & 1 ? 0.12 : -0.12) * r, r * 0.3, 0.07, r * 0.14, '#6f7da3', { stud: false })
  } else if (zone === 'sanctum' || zone === 'godfall') {
    for (let i = 0; i < 5; i++) b.box(Math.sin(i * 1.257) * r * 0.45, 0.28, Math.cos(i * 1.257) * r * 0.45, r * 0.2, 0.07, r * 0.85, '#6f7da3', { yaw: i * 1.257 + (zone === 'godfall' ? 0.5 : 0), stud: false })
  } else {
    b.ring(0, 0.31, 0, r * 0.35, r * 0.5, '#6f7da3', { seg: 14, from: -0.6, to: 3.6 })
    b.box(0, 0.28, r * 0.45, r * 0.2, 0.07, r * 0.2, '#6f7da3', { stud: false })
  }
}

function pillar(b, zone, x, z, open) {
  const stone = open ? '#aab6ae' : '#7f8cb0'
  if (zone === 'canyon') {
    for (let i = 0; i < 4; i++) b.box(x, i * 0.9, z, 1 - i * 0.2, 0.95, 1 - i * 0.2, open ? (i & 1 ? '#c8743a' : '#dc9450') : stone, { stud: false })
    b.box(x, 3.6, z, 0.25, 0.6, 0.25, open ? '#ffcf5a' : stone, { stud: false, glow: open })
    return
  }
  b.cyl(x, 0.2, z, 0.62, 0.5, 0.4, stone, { seg: 8 })
  b.cyl(x, 0.5, z, 0.42, 0.42, 2.4, stone, { seg: 8 })
  if (zone === 'meadow') {
    if (open) for (let i = 0; i < 6; i++) b.box(x + Math.sin(i * 1.9) * 0.38, 0.6 + i * 0.38, z + Math.cos(i * 1.9) * 0.38, 0.4, 0.3, 0.3, '#4fae45', { yaw: i, stud: false })
    b.box(x, 2.8, z, 1.1, 0.5, 1.1, open ? '#4fae45' : stone, { stud: false })
    b.box(x, 3.2, z, 0.7, 0.35, 0.7, open ? '#63c453' : stone, { stud: false })
    if (open) for (const [dx, dz, c] of [[0.4, 0.35, '#ffb9dc'], [-0.4, 0.2, '#ffffff'], [0.1, -0.45, '#ffb9dc']]) b.box(x + dx, 3.2, z + dz, 0.25, 0.25, 0.25, c, { stud: false })
  } else if (zone === 'sanctum' || zone === 'godfall') {
    b.box(x, 2.8, z, 0.9, 0.3, 0.9, stone, { stud: false })
    b.box(x, 3.1, z, 0.35, 1, 0.35, stone, { stud: false, rz: 0.3 })
  } else {
    b.box(x, 2.8, z, 1, 0.35, 1, stone, { stud: false })
    b.cyl(x, 3.1, z, 0.35, 0.05, 0.8, stone, { seg: 5 })
  }
}

export const nextFrame = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => r())))
