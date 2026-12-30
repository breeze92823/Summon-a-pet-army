// Zone 8: a great island in the sky. Past its rim there are only clouds, and more islands.
import { Group, Mesh } from 'three'
import { STUD, TILE } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { flowers, ground, nextFrame, pad, pick, scatter, tuft } from './kit.js'

const { sin, cos, PI, abs, atan2, hypot, floor, round, ceil, max } = Math
const TAU = PI * 2

const LOOK = {
  arena: { side: '#d9b45a', top: '#f6f1e4', ring: '#8ecbf0', rim: '#ffd84a' },
  gate: { wall: '#efe6d2', cap: '#ffffff', frame: '#ffd05a', trim: '#6fb8ea', slab: '#dfe9f5' },
}
const ROCK = ['#f3e6c8', '#e8d5a8', '#fff5e0', '#dcc48e']
const GRASS = ['#8fd858', '#7cc94a', '#a4e56c']
const GOLD = '#ffc93c'
const WHITE = '#fffaf0'
const WATER = ['#c4f3ff', '#9fe4ff', '#b0ecff']
const RAINBOW = ['#ff6b6b', '#ff9b4a', '#ffd84a', '#6be88a', '#5ac8ff', '#9a7aff']
const PASTEL = { pink: ['#ff9ecb', '#ffb6d9', '#ff88bd'], gold: ['#ffcf5a', '#ffdd80', '#f5b83c'], mint: ['#7fe0b0', '#9becc4', '#66cf9c'] }

const cache = new Map()
const once = (key, make) => cache.get(key) ?? cache.set(key, make()).get(key)
const studded = (v, unit = STUD, shade = [0.72, 1.08]) => meshVox(v, { unit, uvScale: unit / STUD, shade })
const blob = (x, z, rx, rz, n = 14, wob = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU
  const k = 1 + (sin(a * 3 + x) * wob) / rx
  return [x + sin(a) * rx * k, z + cos(a) * rz * k]
})

// --- Clouds and islands ------------------------------------------------------------
const cloud = (seed) => once(`cloud${seed}`, () => {
  const v = new Vox(12, 5, 8)
  const puffs = [[6, 1.8, 4, 3.2], [2.8, 1.3, 4.2, 2.3], [9.2, 1.4, 3.7, 2.5], [4.6, 2.8, 3.4, 2.1], [7.6, 2.6, 4.6, 2.1]]
  puffs.forEach(([x, y, z, r], i) => v.ball(x + sin(seed * 3 + i) * 0.8, y, z + cos(seed * 2 + i) * 0.6, r, r * 0.7, r * 0.9, (a, b) => (b < 1 ? '#e2eefc' : '#ffffff'), 2.6))
  return studded(v, 1.78, [0.9, 1.1])
})
const puff = (b, x, y, z, s, rand) => b.add(cloud(floor(rand() * 4)), x, y, z, rand() * TAU, [s * (0.9 + rand() * 0.4), s, s])

// Flat green top, a root of pale rock tapering into nothing.
const islet = (seed) => once(`islet${seed}`, () => {
  const v = new Vox(13, 10, 13)
  for (let y = 0; y < 9; y++) {
    const k = y / 8
    const r = 1 + 5.2 * k ** 1.35
    const ox = sin(seed * 2 + 3) * (1 - k)
    const oz = cos(seed * 3 + 1) * (1 - k)
    v.each((x, yy, z) => {
      if (yy !== y) return
      const a = atan2(x - 6 - ox, z - 6 - oz)
      const d = hypot(x - 6 - ox, z - 6 - oz) + sin(a * 4 + seed + floor(y / 5)) * 0.4
      return d < r ? (y === 8 ? GRASS[1] : y === 7 ? '#c99a5e' : ROCK[(floor(y / 2) + seed) % 4]) : undefined
    })
  }
  v.each((x, y, z) => (y === 9 && v.at(x, 8, z) && hypot(x - 6, z - 6) < 4.8 ? GRASS[0] : undefined))
  return studded(v, 1.52)
})
// An island with something on it; y is its meadow. fall: yaw of a stream dropping off its edge.
function island(b, x, y, z, s, rand, { tree = 'pink', fall = null, len = 26, house = false } = {}) {
  b.add(islet(floor(rand() * 3)), x, y - 15.2 * s, z, rand() * TAU, s)
  if (tree) bonsai(b, x - 2.5 * s, y, z - 1.5 * s, rand, 1.1 * s, tree, false)
  if (house) {
    b.box(x + 3 * s, y, z, 3.6 * s, 3 * s, 3 * s, WHITE)
    for (let i = 0; i < 3; i++) b.box(x + 3 * s, y + (3 + i * 0.8) * s, z, (4.4 - i * 1.4) * s, 0.85 * s, 3.8 * s, '#ff8a5a', { bottom: true })
  }
  if (fall === null) return
  const ex = sin(fall)
  const ez = cos(fall)
  for (let k = 0; k < 4; k++) b.box(x + ex * (1.5 + k * 2) * s, y - 0.1, z + ez * (1.5 + k * 2) * s, 2 * s, 0.25, 2.1 * s, WATER[k % 3], { yaw: fall, stud: false, glow: true })
  waterfall(b, x + ex * 8.9 * s, y, z + ez * 8.9 * s, len, 2.4 * s, fall)
}
// Water that thins out and breaks up as it falls: it never lands.
function waterfall(b, x, y, z, len, w, yaw) {
  const c = cos(yaw)
  const s = -sin(yaw)
  for (let i = 0; i < 3; i++) {
    const o = (i - 1) * w * 0.34
    const l = len * [0.8, 1, 0.68][i]
    b.box(x + c * o, y - l, z + s * o, w * 0.36, l, w * 0.3, WATER[i], { yaw, stud: false, glow: true, bottom: true })
    for (let k = 0; k < 3; k++) b.box(x + c * o, y - l - 1.4 - k * 1.8, z + s * o, w * (0.26 - k * 0.06), 1, w * 0.2, '#e4faff', { yaw, stud: false, glow: true, bottom: true })
  }
}

// --- Plants and small things --------------------------------------------------------
const crownPad = (tones) => once(`pad${tones[0]}`, () => {
  const v = new Vox(9, 4, 9)
  v.ball(4.5, 1.2, 4.5, 4.4, 1.9, 4.4, tones[0], 2.4).box(2, 3, 3, 6, 3, 6, tones[1])
  return studded(v.dye((x, y) => (y === 0 ? tones[2] : undefined)), 0.87)
})
// A bent trunk with flat clouds of blossom, as old trees grow where the wind never stops.
function bonsai(b, x, y, z, rand, s = 1, kind = 'pink', solid = true) {
  const tones = PASTEL[kind]
  const yaw = rand() * TAU
  b.at(x, y, z, yaw, () => {
    b.box(0, 0, 0, 1.5 * s, 2.4 * s, 1.5 * s, '#a87a5c', { rz: -0.25, shade: 0.7 })
    b.box(0.75 * s, 2.1 * s, 0, 1.2 * s, 2.5 * s, 1.2 * s, '#b58868', { rz: 0.35 })
    b.box(0.1 * s, 4.2 * s, 0, 1 * s, 2.6 * s, 1 * s, '#a87a5c', { rz: -0.2 })
    b.box(1.9 * s, 3.4 * s, 0.2, 2.8 * s, 0.6 * s, 0.6 * s, '#b58868', { rz: 0.35, bottom: true })
    b.box(-1.3 * s, 4.6 * s, -0.2, 2.6 * s, 0.6 * s, 0.6 * s, '#a87a5c', { rz: -0.4, bottom: true })
    b.box(0, 0, 0.9 * s, 0.7 * s, 0.5 * s, 1.6 * s, '#96694c').box(-0.9 * s, 0, 0, 1.6 * s, 0.5 * s, 0.7 * s, '#96694c')
    const pads = crownPad(tones)
    if (solid) b.add(pads, 3.2 * s, 3.8 * s, 0.3 * s, 0.4, 0.68 * s).add(pads, -2.5 * s, 5 * s, -0.3 * s, 1.9, 0.74 * s)
    b.add(pads, 0.5 * s, 6.4 * s, 0, 0, solid ? s : s * 1.3)
  })
  if (solid) solidPole(x, y, z, 1 * s, 6)
}
// White-gold boulders.
function boulder(b, x, z, rand, s = 1, solid = true) {
  const w = (3.2 + rand() * 1.8) * s
  const d = (2.8 + rand() * 1.4) * s
  const h = (2 + rand() * 1.6) * s
  const yaw = rand() * TAU
  b.at(x, 0, z, yaw, () => {
    b.box(0, -0.2, 0, w, h * 0.6, d, ROCK[1], { shade: 0.72 })
    b.box(w * 0.08, h * 0.3, 0, w * 0.72, h * 0.6, d * 0.76, ROCK[0])
    b.box(-w * 0.04, h * 0.8, d * 0.05, w * 0.42, h * 0.45, d * 0.46, ROCK[2])
    b.box(w * 0.12, h * 0.88, -d * 0.1, w * 0.6, 0.3, d * 0.6, GRASS[1])
    b.box(w * 0.3, h * 0.35, d * 0.39, 0.5, 0.5, 0.2, GOLD, { stud: false })
  })
  if (solid) solidBox(x, 0, z, w * 0.95, h * 1.1, d * 0.95, yaw)
}
// A pole of streaming cloths, or of turning-wheel flowers.
function banner(b, x, z, yaw, color, h = 6) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 0.9, 0.4, 0.9, ROCK[1]).box(0, 0.3, 0, 0.24, h, 0.24, WHITE, { stud: false }).box(0, h + 0.2, 0, 0.5, 0.5, 0.5, GOLD, { stud: false, yaw: 0.78 })
    for (let i = 0; i < 6; i++) b.box(0.45 + i * 0.62, h - 1.35 + sin(i * 0.9) * 0.22 + i * 0.05, 0, 0.66, 1.3 - i * 0.14, 0.1, i === 1 || i === 4 ? '#ffffff' : color, { stud: false, bottom: true })
    for (let i = 0; i < 4; i++) b.box(0.4 + i * 0.5, h - 2.3 + sin(i * 0.9 + 1) * 0.18, 0, 0.54, 0.6 - i * 0.1, 0.1, GOLD, { stud: false, bottom: true })
  })
}
function pinwheel(b, x, z, rand, s = 1) {
  const c = pick([['#ff7aa8', '#ffd0e2'], ['#5ac8ff', '#d4f1ff'], ['#ffc93c', '#fff0b8']], rand)
  b.at(x, 0, z, (rand() - 0.5) * 1.6, () => {
    b.box(0, 0, 0, 0.12, 1.9 * s, 0.12, '#6fae4a', { stud: false })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      b.box(sin(a) * 0.52 * s, (1.9 + cos(a) * 0.52) * s - 0.4 * s, 0.1, 0.36 * s, 0.8 * s, 0.1, c[i & 1], { rz: -a, stud: false, bottom: true })
    }
    b.box(0, 1.72 * s, 0.14, 0.3 * s, 0.3 * s, 0.16, GOLD, { stud: false })
  })
}
// A stone that forgot to fall, with a crystal under it.
function floater(b, x, y, z, s, rand) {
  b.at(x, y, z, rand() * TAU, () => {
    b.box(0, 0, 0, 2.2 * s, 0.7 * s, 1.9 * s, GRASS[0], { bottom: true }).box(0, -0.7 * s, 0, 1.8 * s, 0.75 * s, 1.5 * s, ROCK[0], { bottom: true }).box(0.1 * s, -1.4 * s, 0, 1.1 * s, 0.75 * s, 0.9 * s, ROCK[1], { bottom: true })
    b.cyl(0.1 * s, -2.3 * s, 0, 0.05, 0.34 * s, 0.9 * s, '#7df3ff', { seg: 5, glow: true })
  })
}
function lantern(b, x, z) {
  b.box(x, 0, z, 0.9, 0.35, 0.9, ROCK[1]).box(x, 0.3, z, 0.26, 2.6, 0.26, WHITE, { stud: false })
  b.box(x, 2.85, z, 0.62, 0.95, 0.62, '#ffe680', { stud: false, glow: true }).box(x, 3.75, z, 0.9, 0.16, 0.9, '#6fb8ea', { stud: false, bottom: true }).box(x, 3.9, z, 0.4, 0.4, 0.4, WHITE, { stud: false, yaw: 0.78 })
}

// --- The rim -----------------------------------------------------------------------
// Where the island ends: a grassy lip with rocks along it, cliffs that drop away under it and
// clouds pressing against it. An unseen wall keeps everybody on it.
function rim(b, far, rand, line) {
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]
    const [bx, bz] = line[i + 1]
    const len = hypot(bx - ax, bz - az)
    let out = atan2(az - bz, bx - ax)
    if (sin(out) * (ax + bx) + cos(out) * (az + bz + 40) < 0) out += PI
    const ox = sin(out)
    const oz = cos(out)
    const n = max(1, round(len / 5))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      const x = ax + (bx - ax) * t
      const z = az + (bz - az) * t
      const d = 6.5 + rand() * 3
      const w = (len / n) * 1.25
      const yaw = out + (rand() - 0.5) * 0.3
      const deep = 9 + rand() * 4
      b.box(x + ox * (d / 2 - 3), -deep, z + oz * (d / 2 - 3), w, deep - 0.5, d, ROCK[floor(rand() * 4)], { yaw, shade: 0.6 })
      b.box(x + ox * (d / 2 - 3), -0.9, z + oz * (d / 2 - 3), w + 0.5, 0.95 + rand() * 0.12, d + 0.5, GRASS[k % 2], { yaw })
      const kind = rand()
      if (kind < 0.42) { // a cluster of tall white-gold rocks
        const h = 2.2 + rand() * 4.4
        b.box(x + ox * 2.6, -0.3, z + oz * 2.6, 3 + rand() * 1.4, h, 2.6, ROCK[floor(rand() * 3)], { yaw: yaw + 0.2 })
        b.box(x + ox * 2.6, h - 0.5, z + oz * 2.6, 3.6, 0.5, 2.9, rand() < 0.5 ? GRASS[0] : GOLD, { yaw: yaw + 0.2, bottom: true })
        b.box(x + ox * 1.6 + oz * 2, -0.3, z + oz * 1.6 - ox * 2, 1.9, h * 0.55, 1.8, ROCK[2], { yaw: yaw - 0.4 })
      } else if (kind < 0.8) b.box(x + ox * 1.8, -0.2, z + oz * 1.8, 2.4 + rand(), 0.9 + rand() * 0.8, 1.6, ROCK[k % 3], { yaw })
      if (k % 4 === 0) puff(far, x + ox * (13 + rand() * 7), -4.5 + rand() * 3.5, z + oz * (13 + rand() * 7), 0.9 + rand() * 0.6, rand)
    }
    solidBox((ax + bx) / 2 + ox * 3, 0, (az + bz) / 2 + oz * 3, len + 3, 30, 6, out)
  }
}

// --- Landmarks ---------------------------------------------------------------------
// Place 0: water from an island overhead, and the rainbow that lives in it.
function rainbowFalls(b, water, x, z, rand) {
  const px = x + 1.5
  const pz = z - 0.5
  water.poly(0.15, blob(px, pz, 8, 6.8, 16, 0.7), '#8fe4ff')
  b.poly(0.03, blob(px, pz, 8, 6.8, 16, 0.7), '#4fa8dc', { stud: false })
  blob(px, pz, 8.4, 7.2, 20, 0.7).forEach(([a, c], i) => i % 5 !== 4 && b.box(a, -0.1, c, 2 + (i % 3) * 0.4, 0.45 + (i % 3) * 0.2, 1.4, ROCK[i % 3], { yaw: (i / 20) * TAU }))
  // Its rock hangs just past the rim, high over the pool.
  island(b, x + 12, 15, z - 3.5, 1.05, rand, { tree: 'pink' })
  b.box(x + 5.8, 14.2, z - 2.2, 6, 0.9, 6.4, ROCK[0], { bottom: true }).box(x + 5.8, 15, z - 2.2, 6.2, 0.35, 6.6, GRASS[0]).box(x + 6.6, 12.6, z - 2.2, 3.6, 1.7, 5, ROCK[1], { bottom: true })
  for (let i = 0; i < 5; i++) b.box(x + 2.7 - (i % 2) * 0.25, 0, z - 4.4 + i * 1.12, 0.7, 15.4, 1.14, WATER[i % 3], { stud: false, glow: true })
  for (let i = 0; i < 9; i++) b.box(x + 1.4 + sin(i * 2.1) * 1.4, 0.05, z - 2.2 + cos(i * 2.1) * 3.4, 1.3, 0.5 + (i % 3) * 0.3, 1.3, '#ffffff', { stud: false, glow: true, yaw: i })
  // The bow, square to whoever comes up the path
  const yaw = atan2(-14.4, 9)
  b.at(x + 0.5, 0, z + 0.5, yaw, () => {
    const n = 18
    for (let k = 0; k < 6; k++) {
      const r = 12.6 - k * 0.72
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * PI
        b.box(sin(a) * r, cos(a) * r - 0.4, 0, (PI * r) / n + 0.12, 0.74, 0.8, RAINBOW[k], { rz: -a, stud: false, glow: true, bottom: true })
      }
    }
    for (const s of [-1, 1]) for (const [d, y, k] of [[10.6, -0.4, 0.3], [12.2, -0.3, 0.24], [9.2, -0.3, 0.2]]) b.add(cloud(s + 2), s * d, y, 0.4, s, k)
  })
}
// Place 1: the windmill. Its sails are a mesh of their own, turned in update().
function windmill(b, x, z, yaw, rand) {
  const P = '#ff8a5a'
  b.at(x, 0, z, yaw, () => {
    b.cyl(0, 0, 0, 5, 4.7, 0.5, ROCK[1], { seg: 10, stud: true, top: ROCK[0] })
    for (let i = 0; i < 6; i++) b.cyl(0, 0.5 + i * 1.75, 0, 3.5 - i * 0.24, 3.28 - i * 0.24, 1.76, i % 3 === 2 ? '#8ecbf0' : i & 1 ? '#fff3dc' : WHITE, { seg: 8, stud: true, yaw: 0.39 })
    b.cyl(0, 11, 0, 2.9, 2.7, 0.5, GOLD, { seg: 8, yaw: 0.39 })
    for (let i = 0; i < 4; i++) b.cyl(0, 11.4 + i * 0.85, 0, 2.7 - i * 0.62, 2.2 - i * 0.62, 0.87, i & 1 ? '#ffa070' : P, { seg: 8, yaw: 0.39 })
    b.box(0, 14.7, 0, 0.4, 1.2, 0.4, GOLD, { stud: false })
    b.box(0, 0.5, 3.1, 1.9, 3, 0.8, '#a8743e').box(0, 0.5, 3.4, 1.4, 2.6, 0.4, '#8a5a34', { stud: false }).box(0, 3.4, 3.2, 2.4, 0.4, 1.2, GOLD).box(0.45, 1.6, 3.65, 0.2, 0.2, 0.15, GOLD, { stud: false })
    for (const s of [-1, 1]) b.box(s * 2.4, 5.6, 1.7, 1.2, 1.4, 0.5, '#5a86b8', { yaw: s * 0.8, stud: false }).box(s * 2.4, 5.3, 1.8, 1.6, 0.3, 0.7, GOLD, { yaw: s * 0.8 })
    b.box(0, 9.6, 2.6, 0.8, 0.8, 2.6, '#8a5a34', { bottom: true })
    // Sacks, a cart wheel, a crate of apples
    for (const [a, c] of [[3, 4], [3.8, 3.3], [3.4, 3.8]]) b.box(a, a === 3.4 ? 0.9 : 0, c, 0.95, 0.95, 0.8, '#e8d0a0', { yaw: a })
    b.box(-3.4, 0, 3.8, 1.4, 0.9, 1.1, '#a8743e', { yaw: 0.4 })
    for (let i = 0; i < 4; i++) b.box(-3.7 + (i % 2) * 0.5, 0.9, 3.6 + (i >> 1) * 0.4, 0.38, 0.35, 0.38, '#e8483c', { stud: false })
  })
  solidPole(x, 0, z, 3.7, 12)
  // A field of golden wheat around the hill
  for (let i = 0; i < 44; i++) {
    const a = 2.4 + rand() * 3.4 + yaw - 1.2
    const r = 6.5 + rand() * 3.6
    const px = x + sin(a) * r
    const pz = z + cos(a) * r
    if (abs(px) > 47) continue
    b.box(px, 0, pz, 0.14, 1 + rand() * 0.5, 0.14, '#e8c04a', { stud: false, rz: (rand() - 0.5) * 0.3 }).box(px, 1 + rand() * 0.4, pz, 0.28, 0.55, 0.28, '#ffd86a', { stud: false })
  }
  const s = new Builder(400)
  s.box(0, -0.6, -0.1, 1.2, 1.2, 0.9, GOLD, { stud: false, bottom: true })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU
    const out = (d, side) => [sin(a) * d + cos(a) * side, cos(a) * d - sin(a) * side]
    const plank = (d, side, w, h, c, depth) => {
      const [px, py] = out(d, side)
      s.box(px, py - h / 2, depth, w, h, 0.18, c, { rz: -a, stud: false, bottom: true })
    }
    plank(3.8, 0, 0.36, 7.4, '#8a5a34', 0.1)
    plank(4.7, 0.95, 1.7, 5.4, i & 1 ? '#8ecbf0' : '#ffffff', 0)
    for (let k = 0; k < 4; k++) plank(2.5 + k * 1.5, 0.95, 1.8, 0.16, '#8a5a34', 0.08)
    plank(4.7, 1.85, 0.16, 5.5, GOLD, 0.08)
  }
  const sails = new Group()
  sails.add(s.finish())
  sails.position.set(x + sin(yaw) * 4, 10, z + cos(yaw) * 4)
  sails.rotation.y = yaw
  return sails
}
// A striped balloon with its basket; the origin is the basket's floor.
const balloonSkin = (tones) => once(`balloon${tones}`, () => {
  const v = new Vox(13, 14, 13)
  for (let y = 0; y < 14; y++) {
    const r = y < 7 ? 1.8 + 4.6 * sin((y / 7) * 1.571) : 6.4 * cos(((y - 7) / 7.6) * 1.571)
    v.each((x, yy, z) => {
      if (yy !== y || hypot(x - 6, z - 6) > r) return
      return y === 6 || y === 7 ? tones[2] : tones[floor(((atan2(x - 6, z - 6) + PI) / TAU) * 8 + 0.5) % 2]
    })
  }
  return studded(v, 1)
})
function balloon(tones) {
  const b = new Builder(400)
  b.box(0, 0, 0, 3, 1.5, 3, '#c98f4c', { bottom: true }).box(0, 1.35, 0, 3.4, 0.35, 3.4, '#8a5a34', { bottom: true }).box(0, 0.5, 0, 3.1, 0.3, 3.1, '#a8743e', { stud: false })
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 1.35, 1.5, z * 1.35, 0.12, 3.8, 0.12, '#fff3dc', { stud: false }).box(x * 1.85, 0.2, z * 0.9, 0.6, 0.9, 0.7, '#e8d0a0', { stud: false })
  b.cyl(0, 3, 0, 0.3, 0.5, 0.5, GOLD, { seg: 6 }).cyl(0, 3.5, 0, 0.42, 0.05, 1.3, '#ff9a2e', { seg: 6, glow: true })
  b.add(balloonSkin(tones), 0, 5, 0)
  b.box(0, 18.8, 0, 1.4, 0.7, 1.4, GOLD, { stud: false })
  const g = b.finish()
  const root = new Group()
  root.add(g)
  return root
}
// Place 2: a wooden pier over the edge of the world.
function dock(b, x, z, rand) {
  const W = ['#c98f4c', '#b87f40', '#d69c58']
  b.poly(0.02, blob(x - 1, z, 8.6, 7.6, 16, 0.4), '#efe2bd')
  for (let i = 0; i < 17; i++) b.box(x - 4 + i * 1.05, -0.3, z, 1, 0.42, 6.2, W[i % 3])
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const px = x - 4 + i * 3.3
    b.box(px, -0.4, z + s * 3.2, 0.5, i % 5 ? 2 : 2.8, 0.5, '#8a5a34').box(px, i % 5 ? 1.6 : 2.4, z + s * 3.2, 0.7, 0.3, 0.7, GOLD, { stud: false })
    if (i < 5) for (let k = 0; k < 3; k++) b.box(px + 0.55 + k * 1.1, 1.25 - (k === 1 ? 0.28 : 0.08), z + s * 3.2, 1.15, 0.14, 0.14, '#fff3dc', { stud: false, rz: (k - 1) * 0.2, bottom: true })
  }
  solidBox(x + 3.5, 0, z + 3.2, 15, 1.8, 0.5)
  solidBox(x + 3.5, 0, z - 3.2, 15, 1.8, 0.5)
  // The harbour master's arch with an anchor, crates, a bell
  for (const s of [-1, 1]) b.box(x - 5.4, 0, z + s * 4.2, 1.2, 6.4, 1.2, WHITE).box(x - 5.4, 0, z + s * 4.2, 1.8, 0.7, 1.8, GOLD)
  for (const s of [-1, 1]) solidPole(x - 5.4, 0, z + s * 4.2, 0.8, 6)
  b.box(x - 5.4, 6.2, z, 1.5, 1.1, 10.4, '#6fb8ea', { bottom: true }).box(x - 5.4, 7.2, z, 1.8, 0.4, 11, GOLD, { bottom: true })
  b.box(x - 6.3, 4.3, z, 0.25, 2.8, 0.5, GOLD, { stud: false, bottom: true }).box(x - 6.3, 6.6, z, 0.25, 0.4, 1.8, GOLD, { stud: false }).box(x - 6.3, 4.2, z, 0.25, 0.5, 2.4, GOLD, { stud: false, bottom: true })
  for (const s of [-1, 1]) b.box(x - 6.3, 4.5, z + s * 1.3, 0.25, 0.9, 0.45, GOLD, { stud: false, rx: s * 0.4 })
  for (const [dx, dz, s] of [[-1.5, 6.4, 1.6], [0.6, 6.2, 1.3], [-0.9, 6.3, 1.1], [2.6, -5.8, 1.6]]) b.box(x + dx, s === 1.1 ? 1.6 : 0, z + dz, s, s, s, W[round(s * 10) % 3], { yaw: dx }).box(x + dx, (s === 1.1 ? 1.6 : 0) + s * 0.4, z + dz, s + 0.08, s * 0.16, s + 0.08, '#8a5a34', { yaw: dx, stud: false })
  for (const [dx, dz] of [[4.6, -6], [5.8, -5.2]]) b.cyl(x + dx, 0, z + dz, 0.6, 0.6, 1.5, '#a8743e', { seg: 8 }).cyl(x + dx, 0.5, z + dz, 0.66, 0.66, 0.3, GOLD, { seg: 8 })
  solidBox(x - 0.5, 0, z + 6.3, 4, 2, 1.8)
  banner(b, x - 4.5, z + 7, 0.3, '#ff7aa8')
}

// --- Arena floor and pillars ---------------------------------------------------------
// A wind rose with eight golden points, a storm of curls between them.
function windRose(b, x, z, r) {
  const flat = { stud: false }
  const at = (d, a, s = 0) => [x + sin(a) * d + cos(a) * s, z + cos(a) * d - sin(a) * s]
  b.ring(x, 0.256, z, 12.6, 15.4, '#bfe2f7', { seg: 40 })
  for (let i = 0; i < 8; i++) { // curls of wind: an arc that ends in a hook
    const a = (i / 8) * TAU + 0.39
    b.ring(x, 0.268, z, 13.6, 14.3, '#ffffff', { seg: 8, from: a - 0.3, to: a + 0.18 })
    const [hx, hz] = at(13.1, a + 0.18)
    b.ring(hx, 0.27, hz, 0.45, 1.15, '#ffffff', { seg: 10, from: a - 0.4, to: a + 3.4 })
  }
  for (let i = 0; i < 16; i++) {
    const big = i % 4 === 0
    const mid = i % 4 === 2
    const a = (i / 16) * TAU
    const l = big ? 17 : mid ? 12 : 7.6
    const w = big ? 2.6 : mid ? 2.1 : 1.5
    const y = 0.274 + (big ? 0.012 : mid ? 0.006 : 0)
    b.poly(y, [at(0, a), at(w * 1.6, a, w), at(l, a)], big ? '#ffd05a' : mid ? '#6fb8ea' : '#e8d5a8', flat)
    b.poly(y, [at(0, a), at(l, a), at(w * 1.6, a, -w)], big ? '#e0a020' : mid ? '#4f9ad6' : '#d6be88', flat)
  }
  b.ring(x, 0.295, z, 0, 2.9, '#ffffff', { seg: 24 })
  b.ring(x, 0.3, z, 2.2, 2.6, GOLD, { seg: 24 })
  // A bolt in the middle
  for (const [p, c, y] of [[[[-0.5, 1.9], [0.9, 0.3], [0.1, 0.1]], '#ffb52e', 0.305], [[[0.5, -1.9], [-0.9, -0.1], [0.3, 0.3]], '#ffb52e', 0.306]]) b.poly(y, p.map(([a, d]) => [x + a, z + d]).sort((m, n) => atan2(m[0] - x, m[1] - z) - atan2(n[0] - x, n[1] - z)), c, flat)
  for (let i = 0; i < 12; i++) { // columns around it, some broken, joined by nothing
    const a = (i / 12) * TAU
    if (abs(cos(a)) > 0.8) continue
    const [px, pz] = at(r + 3, a)
    const h = [7, 4, 8.4, 3][i % 4]
    b.box(px, 0, pz, 2.2, 0.6, 2.2, ROCK[1]).cyl(px, 0.6, pz, 0.85, 0.8, h, WHITE, { seg: 8 })
    if (h > 5) b.box(px, h + 0.5, pz, 2.1, 0.7, 2.1, GOLD, { bottom: true }).box(px, h + 1.2, pz, 0.9, 1, 0.9, '#fff0b0', { stud: false, glow: true })
    solidPole(px, 0, pz, 1, h)
  }
}
// A white column with a golden wind-serpent wound round it, out of a heap of cloud.
function skyPillar(b, x, z, side) {
  b.box(x, 0, z, 5.6, 1.2, 5.6, ROCK[1]).box(x, 1.1, z, 4.8, 0.5, 4.8, GOLD)
  b.cyl(x, 1.5, z, 1.75, 1.55, 14, WHITE, { seg: 10, stud: true })
  for (const y of [5, 10]) b.cyl(x, y, z, 1.95, 1.95, 0.5, '#8ecbf0', { seg: 10 })
  for (let i = 0; i < 44; i += 1.25) {
    const a = i * 0.34 * side
    const w = 1.1 - max(0, 8 - i) * 0.1
    b.box(x + sin(a) * 2.1, 1.8 + i * 0.29, z + cos(a) * 2.1, w, w * 0.8, 1.2, i % 5 ? GOLD : '#fff0a0', { yaw: a, stud: false, bottom: true })
  }
  b.at(x + sin(44 * 0.34 * side) * 2.2, 14.4, z + cos(44 * 0.34 * side) * 2.2, side * 0.3, () => { // its head looks down the path
    b.box(0, 0, 0.4, 1.7, 1.4, 1.9, GOLD, { bottom: true }).box(0, 0.05, 1.7, 1.2, 0.8, 1.2, '#ffdd80', { bottom: true })
    for (const s of [-1, 1]) b.box(s * 0.55, 0.85, 1.32, 0.42, 0.42, 0.16, '#2a2148', { stud: false }).box(s * 0.6, 1.3, -0.2, 0.3, 1.5, 0.3, WHITE, { stud: false, rx: -0.5, rz: -s * 0.3 }).box(s * 0.9, 0.2, 2, 0.9, 0.14, 0.14, '#ffffff', { stud: false, yaw: s * 0.6 })
  })
  b.box(x, 15.5, z, 4.4, 0.9, 4.4, GOLD, { bottom: true }).box(x, 16.4, z, 3.4, 0.5, 3.4, WHITE)
  b.cyl(x, 16.9, z, 0.5, 1.1, 0.9, '#7df3ff', { seg: 6, glow: true }).cyl(x, 17.8, z, 1.1, 0.05, 1.8, '#c8fbff', { seg: 6, glow: true })
  for (const [dx, dz, s] of [[-2.2, 1.8, 0.28], [2.2, 1.6, 0.24], [0, 2.8, 0.2]]) b.add(cloud(1), x + dx, 0, z + dz, dx, s)
}

const WEST = [[-34, 66], [-47, 42], [-49, 10], [-50, -30], [-47, -62], [-34, -92], [-20, -105]]
const EAST = WEST.map(([x, z]) => [-x, z])
const inside = (x, z) => { // on the island: between the two edges at this z
  for (let i = 0; i < WEST.length - 1; i++) {
    const [ax, az] = WEST[i]
    const [bx, bz] = WEST[i + 1]
    if (z <= az && z >= bz) return abs(x) < -(ax + ((bx - ax) * (az - z)) / (az - bz)) + TILE * 0.4
  }
  return z > 0 ? z < 69 && abs(x) < 34 : abs(x) < 22
}

export async function build(detail) {
  const L = WILD.isles
  const rand = mulberry32(88)
  const b = new Builder(60)
  const far = new Builder(400) // what is out there: few, big chunks
  const small = new Builder(130) // things too small to need a shadow
  const water = new Builder(200)
  const { home, places } = L
  ground(b, -60, -114, 60, 72, '#b5ec80', '#a2e06c', inside)
  rim(b, far, rand, WEST)
  rim(b, far, rand, EAST)
  rim(b, far, rand, [[-36, 66], [36, 66]])
  await nextFrame()
  arena(b, 'isles', LOOK, windRose)
  gateway(b, 'isles', LOOK, skyPillar)
  // The gate hall gets a roof line of gold and wings of cloud
  for (const s of [-1, 1]) {
    b.box(s * 13.6, 25.6, -109, 8, 1.2, 8, GOLD).box(s * 13.6, 26.7, -109, 5, 2, 5, WHITE).box(s * 13.6, 28.6, -109, 6, 0.8, 6, GOLD, { bottom: true })
    b.box(s * 13.6, 8, -104.8, 5.4, 9, 0.4, '#8ecbf0', { stud: false }).box(s * 13.6, 10, -104.6, 1, 5, 0.4, GOLD, { stud: false }).box(s * 13.6, 12, -104.6, 3.4, 1, 0.4, GOLD, { stud: false })
    for (const [dx, y, k] of [[27, -3, 1.3], [33, 4, 1.1], [26, 14, 0.8]]) puff(far, s * dx, y, -112, k, rand)
  }
  b.box(0, 25.6, -109, 13, 1.6, 7, WHITE).box(0, 27.1, -109, 8, 1.6, 5, GOLD).cyl(0, 28.7, -109, 1.6, 0.1, 4, '#c8fbff', { seg: 6, glow: true })
  const prev = backArch(b, 'isles', LOOK)
  await nextFrame()

  // --- A paved way with golden edges ---
  for (let i = 0; i < 27; i++) {
    const z = 50 - i * 4
    const x = sin(i * 0.42) * 1.5
    b.poly(0.014 + (i % 2) * 0.004, blob(x, z, 3.1, 2.7, 9, 0.35), i & 1 ? '#f8eed4' : '#efe0ba')
    if (i % 3 === 0) for (const s of [-1, 1]) b.box(x + s * 3.3, -0.1, z, 0.9, 0.32, 0.9, GOLD, { yaw: i, stud: false })
  }

  // --- Landmarks ---
  const [falls, mill, pier] = places
  rainbowFalls(b, water, falls.x, falls.z, rand)
  const sails = windmill(b, mill.x - 5, mill.z - 3, 1, rand)
  dock(b, pier.x, pier.z, rand)
  const ship = balloon(['#ff6b6b', '#fff3dc', '#ffc93c'])
  ship.position.set(pier.x + 15.5, 1, pier.z)
  const second = balloon(['#5ac8ff', '#ffffff', '#ffc93c'])
  second.position.set(-72, 14, -34)
  const third = balloon(['#c78aff', '#ffe27a', '#ffffff'])
  third.position.set(58, 26, -120)
  await nextFrame()

  // --- Out there: islands at all heights, clouds between them, a white sea below ---
  for (const [x, y, z, s, o] of [
    [-78, 9, 24, 1.5, { fall: 1.2, len: 34, tree: 'gold', house: true }], [82, 4, 38, 1.4, { fall: -1.5, len: 30, tree: 'mint' }],
    [-84, 20, -52, 1.8, { fall: 0.9, len: 44, tree: 'pink' }], [86, 16, -22, 1.6, { fall: -1.2, len: 40, tree: 'gold', house: true }],
    [-56, 30, -128, 1.7, { fall: 0.5, len: 48, tree: 'mint', house: true }], [76, 33, -98, 1.5, { fall: -0.7, len: 46, tree: 'pink' }],
    [-104, 36, -4, 1.3, { tree: 'pink' }], [112, 32, 14, 1.4, { fall: -1.6, len: 40, tree: 'pink' }], [-30, 46, -170, 2, { fall: 0.2, len: 60, tree: 'gold' }], [36, 58, -190, 1.7, { fall: -0.2, len: 60, tree: 'pink' }],
    [-46, 12, 98, 1.5, { tree: 'mint', house: true }], [40, 20, 108, 1.6, { fall: 3.4, len: 40, tree: 'gold' }],
  ]) island(far, x, y, z, s, rand, o)
  await nextFrame()
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rand() * 0.1
    const r = 95 + rand() * 85
    puff(far, sin(a) * r, -12 + rand() * 8 + (i % 4 === 0 ? 24 + rand() * 24 : 0), cos(a) * r - 20, 1.8 + rand() * 1.6, rand)
  }
  far.ring(0, -13, -20, 0, 420, '#f2f8ff', { seg: 28 })
  await nextFrame()

  // --- On the island ---
  for (const [x, z, s, k] of [[-40, 40, 1.15, 'pink'], [-30, 52, 1, 'gold'], [28, 56, 1.05, 'pink'], [41, 33, 1.1, 'mint'], [-42, 22, 1.05, 'mint'], [36, -30, 0.95, 'gold'], [-31, 13, 0.85, 'pink'], [40, -12, 1.1, 'pink'], [-42, -24, 1.1, 'gold'], [27, -31, 0.95, 'mint'], [-41, -52, 1.2, 'pink'], [-27, -47, 0.9, 'mint'], [26, -62, 1, 'gold'], [-32, -70, 1.05, 'gold'], [34, -72, 1, 'pink']]) bonsai(b, x, 0, z, rand, s, k)
  await nextFrame()
  for (const [x, z, s] of [[-22, 42, 1], [21, 40, 0.9], [44, 0, 1.4], [-30, 26, 1], [25, -4, 1], [-44, 12, 1.3], [-25, -18, 1.1], [44, -32, 1.5], [-20, -30, 0.8], [18, -40, 0.9], [-44, -40, 1.3], [-18, -58, 1.1], [30, 44, 1.1]]) boulder(b, x, z, rand, s)
  for (const [x, z, a, c] of [[-12, 44, 0.4, '#ff7aa8'], [12.5, 36, 0.2, '#5ac8ff'], [-13, 4, 0.5, '#ffb03c'], [13, -8, 0.3, '#8a7aff'], [-12, -46, 0.4, '#5ac8ff'], [12, -56, 0.2, '#ff7aa8'], [30, 2, 0.4, '#6be88a']]) banner(b, x, z, a, c, 5.6 + rand())
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) lantern(small, s * 6.4, 38 - i * 18 - (s > 0 ? 9 : 0))
  for (const [x, y, z, s] of [[-19, 6, 22, 1.2], [22, 7, 14, 1.4], [-31, 9, -12, 1.6], [28, 8, -14, 1.3], [-16, 7, -40, 1.3], [17, 8, -30, 1.2], [-24, 10, -62, 1.5], [22, 11, -52, 1.4], [-34, 8, 32, 1.3]]) floater(b, x, y, z, s, rand)
  scatter('isles', rand, ceil(12 * detail), 0.8, (x, z) => pinwheel(small, x, z, rand, 0.8 + rand() * 0.5))
  scatter('isles', rand, ceil(12 * detail), 1.4, (x, z) => flowers(small, x, z, rand, 3))
  scatter('isles', rand, ceil(8 * detail), 1.6, (x, z) => small.add(cloud(floor(rand() * 4)), x, -0.5, z, rand() * TAU, 0.13 + rand() * 0.06))
  scatter('isles', rand, ceil(40 * detail), 0.3, (x, z) => tuft(small, x, z, rand, '#76c24a'))

  pad(b, home.x, home.z, PI, 3.4, 'isles', true)
  const group = b.finish()
  group.add(far.finish({ castShadow: false }), small.finish({ castShadow: false }))
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  group.add(sails, ship, second, third)
  const door = createDoor('isles', LOOK)
  group.add(door.group)
  let t = 0
  return {
    group,
    door,
    prev,
    motes: '#ffffff',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('isles'),
    update(dt) {
      t += dt
      sails.rotation.z = -t * 0.55
      ship.position.y = 1 + sin(t * 0.7) * 0.5
      ship.rotation.z = sin(t * 0.5) * 0.025
      second.position.y = 14 + sin(t * 0.4) * 2
      third.position.y = 26 + sin(t * 0.33 + 2) * 2.5
    },
    // Shreds of cloud, blossom on the wind, a glint now and then.
    air(particles, x, z, SPRITE) {
      const r = Math.random
      const k = r()
      if (k < 0.3) particles.spawn(x, 0.4 + r() * 1.2, z, 0.9 + r() * 0.6, 0.05, 0.3, 5, 0.7, 1.9, '#ffffff', SPRITE.puff, 0, 0, 0, 0.2)
      else if (k < 0.75) particles.spawn(x, 3 + r() * 5, z, 1.2 + r(), -0.5 - r() * 0.4, 0.4, 6, 0.2, 0.18, pick(['#ffb6d9', '#ffdd80', '#ffffff'], r), SPRITE.leaf, 0, 0, 0, 1.8)
      else particles.spawn(x, 1 + r() * 4, z, 0.4, 0.2, 0.1, 2.4, 0.05, 0.3, '#fff6c0', SPRITE.star, 0.7, 0, 0, 1)
    },
  }
}
