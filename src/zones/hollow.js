// Zone 4: a violet cavern valley lit by its own mushrooms, running north to the Sporemother's court.
import { Mesh } from 'three'
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, rock, scatter, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#7866b4', '#8472c0', '#6c5aa8', '#907ecb'], cap: '#4fc49a', rise: 6, first: 6.5 },
  arena: { side: '#4a3a80', top: '#8a72c4', ring: '#4a3a80', rim: '#8ff5e0' },
  gate: { wall: '#4f3f86', cap: '#4fc49a', frame: '#8a62b8', trim: '#5a3f86', slab: '#b79ad6' },
}
const ROCK = ['#7a6ab4', '#8c7cc4', '#6a5aa4']
const STEM = ['#f2e2f0', '#e2cde6']
const BARK = ['#8a5a4e', '#7a4d44', '#9a685a']
const MOSS = ['#4fc49a', '#63d8a8', '#3fae8a']
// Caps: main colours, spots, light under the gills.
const KINDS = [
  [['#c23fc8', '#d455d6'], '#ffd9fb', '#ff9df0'],
  [['#2f9fc0', '#3fb4d2'], '#d8fbff', '#7ff5ff'],
  [['#f0803a', '#ff9450'], '#fff0c4', '#ffd76a'],
  [['#7a52e0', '#8c66f0'], '#e4d6ff', '#b9a0ff'],
]
const TAU = Math.PI * 2

// A cap (seen from above) and its glowing gills (seen from below), in two shapes: wide and bell.
function capData([tones, spot, glow], bell) {
  const n = 13
  const h = bell ? 10 : 6
  const cap = new Vox(n, h, n)
  const spots = bell ? [[6, 11, 1.7], [11, 5, 1.5], [2, 3, 1.6], [2, 10, 1.3]] : [[3, 10, 1.7], [10, 9, 1.5], [6, 5, 1.7], [2, 4, 1.3], [10, 3, 1.5]]
  cap.each((x, y, z) => {
    const r = bell ? 6.4 * (1 - y / (h + 0.6)) ** 0.62 : 6.5 * Math.sqrt(1 - (y / (h + 0.4)) ** 2)
    if (Math.hypot(x - 6, z - 6) > r) return undefined
    return y > 0 && spots.some(([a, c, q]) => Math.hypot(x - a, z - c) < q) ? spot : tones[(y >> 1) & 1]
  })
  const gills = new Vox(n, 1, n)
  gills.each((x, y, z) => {
    const d = Math.hypot(x - 6, z - 6)
    return d < 5.8 ? (d > 4.8 ? '#ffffff' : Math.floor(d / 1.6) & 1 ? glow : spot) : undefined
  })
  const unit = STUD * 1.15
  return [meshVox(cap, { unit, uvScale: 1.15, shade: [0.84, 1.06] }), meshVox(gills, { unit, shade: [1, 1] })]
}
// A small one in five bricks: stem height h, size k.
function small(b, x, z, h, k, kind, yaw = 0) {
  const [tones, spot, glow] = KINDS[kind]
  b.box(x, 0, z, 0.36 * k, h, 0.36 * k, STEM[kind & 1], { stud: false })
  b.box(x, h - 0.06 * k, z, 1.2 * k, 0.1 * k, 1.2 * k, glow, { yaw, stud: false, glow: true, bottom: true })
  b.box(x, h + 0.04 * k, z, 1.4 * k, 0.36 * k, 1.4 * k, tones[0], { yaw, stud: false })
  b.box(x, h + 0.38 * k, z, 0.9 * k, 0.28 * k, 0.9 * k, tones[1], { yaw, stud: false })
  b.box(x, h + 0.65 * k, z, 0.4 * k, 0.09 * k, 0.4 * k, spot, { yaw, stud: false, glow: true })
}
// A mushroom as tall as a tree: bent stem with a ring, one cap or a family of three.
function giant(b, data, x, z, rand, s = 1, kind = Math.floor(rand() * 4)) {
  const h = (7 + rand() * 3.4) * s
  const yaw = rand() * TAU
  const [cap, gills] = data[kind * 2 + (rand() < 0.4 ? 1 : 0)]
  const glow = KINDS[kind][2]
  const lean = (rand() - 0.5) * 1.6 * s
  for (let i = 0; i < 4; i++) {
    const w = (1.9 - i * 0.22) * s
    b.box(x + lean * (i / 4) ** 1.6, h * i * 0.25, z, w, h * 0.27, w, STEM[i & 1], { yaw: yaw + i * 0.16, shade: 0.8 })
  }
  b.box(x + lean * 0.5, h * 0.66, z, 2.8 * s, 0.4 * s, 2.8 * s, STEM[0], { yaw, bottom: true })
  for (let i = 0; i < 4; i++) b.box(x + Math.sin(yaw + i * 1.6) * s, 0, z + Math.cos(yaw + i * 1.6) * s, 1.3 * s, (0.6 + (i % 2) * 0.5) * s, 1.3 * s, STEM[1], { yaw: i })
  for (let i = 0; i < 3; i++) b.box(x + Math.sin(yaw + i * 2) * 0.98 * s, h * (0.16 + i * 0.12), z + Math.cos(yaw + i * 2) * 0.98 * s, 0.34 * s, 0.5 * s, 0.34 * s, glow, { yaw: yaw + i * 2, stud: false, glow: true })
  b.add(gills, x + lean, h - 0.28 * s, z, yaw, s, null, true)
  b.add(cap, x + lean, h, z, yaw, s)
  // A young one beside it
  const a = yaw + 1
  small(b, x + Math.sin(a) * 2.5 * s, z + Math.cos(a) * 2.5 * s, h * 0.3, 2.1 * s, kind, a)
  solidPole(x, 0, z, 1.2 * s, 7)
}
// A handful of knee-high ones that shine.
function cluster(b, x, z, rand, s = 1, kind = Math.floor(rand() * 4)) {
  for (let i = 0; i < 3; i++) {
    const k = s * (1 - i * 0.24)
    small(b, x + Math.sin(i * 2.2 + kind) * i * 0.75 * s, z + Math.cos(i * 2.2 + kind) * i * 0.75 * s, (0.8 + rand() * 0.7) * k, k, kind, rand())
  }
}
function crystals(b, x, z, rand, s, colors = ['#8fe9ff', '#b9a0ff', '#ff9df0'], solid = true) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 5) * TAU + rand()
    const d = i ? 1.1 * s : 0
    const h = (i ? 1.4 + rand() * 1.6 : 4) * s
    const r = (i ? 0.36 : 0.66) * s
    const c = colors[i % colors.length]
    b.cyl(x + Math.sin(a) * d, 0, z + Math.cos(a) * d, r, r * 0.8, h * 0.72, c, { seg: 6, glow: true })
    b.cyl(x + Math.sin(a) * d, h * 0.72, z + Math.cos(a) * d, r * 0.8, 0.02, h * 0.28, '#ffffff', { seg: 6, glow: true })
  }
  b.box(x, 0, z, 3 * s, 0.5 * s, 2.7 * s, ROCK[0], { yaw: rand() * 3 })
  if (solid) solidPole(x, 0, z, 1.2 * s, 4)
}
// A fern: fronds that rise, bend over and end in a curl of light.
const FROND = [[0.2, 1, 0.34], [0.65, 0.85, 0.44], [1.3, 0.7, 0.34], [2.3, 0.4, 0.2]] // lean, length, width
function fern(b, x, z, rand, s = 1) {
  const turn = rand() * TAU
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.571 + rand() * 0.5
    let d = 0.12 * s
    let y = 0
    FROND.forEach(([rx, len, w], k) => {
      const l = len * s
      const up = Math.cos(rx) * l
      const out = Math.sin(rx) * l
      const tip = k === 3
      b.box(x + Math.sin(a) * (d + out / 2), y + up / 2 - l / 2, z + Math.cos(a) * (d + out / 2), w * s, l, 0.13 * s, tip ? '#b8ffe0' : MOSS[(i + k) % 3], { yaw: a, rx, stud: false, glow: tip })
      d += out * 0.94
      y += up * 0.94
    })
  }
}
// A root as thick as a horse that comes out of the ground and goes back in.
function root(b, x, z, yaw, s) {
  b.at(x, 0, z, yaw, () => {
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI
      b.box(-Math.cos(a) * 5 * s, Math.sin(a) * 4.4 * s - 0.9 * s, Math.sin(i * 1.3) * 0.3, 1.9 * s, 1.5 * s, 1.5 * s, BARK[i % 3], { rz: Math.PI / 2 - a, bottom: true })
      if (i > 1 && i < 9 && i % 2) b.box(-Math.cos(a) * 5 * s, Math.sin(a) * 4.4 * s + 0.6 * s, 0, 1.6 * s, 0.4 * s, 1.7 * s, MOSS[i % 3], { rz: Math.PI / 2 - a })
      if (i > 2 && i < 8) b.box(-Math.cos(a) * 5 * s, Math.sin(a) * 4.4 * s - (1.8 + (i % 3) * 0.7) * s, 0, 0.12, (1 + (i % 3) * 0.7) * s, 0.12, i & 1 ? MOSS[1] : '#b8ffe0', { stud: false, glow: !(i & 1) })
    }
  })
  for (const k of [-5, 5]) solidPole(x + Math.cos(yaw) * k * s, 0, z - Math.sin(yaw) * k * s, 1.1 * s, 4)
}
function lantern(b, x, z, glow = '#ffd76a') {
  b.box(x, 0, z, 0.9, 0.3, 0.9, ROCK[2], { stud: false }).box(x, 0.3, z, 0.24, 2.6, 0.24, BARK[1], { stud: false })
  b.box(x, 2.8, z, 0.95, 0.16, 0.95, BARK[1], { stud: false, bottom: true }).box(x, 2.95, z, 0.66, 0.75, 0.66, glow, { stud: false, glow: true }).box(x, 3.7, z, 1.1, 0.3, 1.1, '#c23fc8', { stud: false, bottom: true }).box(x, 4, z, 0.6, 0.25, 0.6, '#d455d6', { stud: false })
}

// Twelve mushrooms in a circle, a star of light between them, two old giants for a gate.
function fairyRing(b, data, { x, z }, rand) {
  b.ring(x, 0.03, z, 0, 8.4, '#4a9a8a', { seg: 32, stud: true })
  b.ring(x, 0.045, z, 7, 7.3, '#8ff5e0', { seg: 40, glow: true })
  b.ring(x, 0.045, z, 3.2, 3.42, '#ffb8f0', { seg: 30, glow: true })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    b.poly(0.05, [[x + Math.sin(a + 0.24) * 3.5, z + Math.cos(a + 0.24) * 3.5], [x + Math.sin(a - 0.24) * 3.5, z + Math.cos(a - 0.24) * 3.5], [x + Math.sin(a) * 6.6, z + Math.cos(a) * 6.6]], i & 1 ? '#ffb8f0' : '#b9a0ff', { stud: false, glow: true })
  }
  b.ring(x, 0.055, z, 0, 1.1, '#fff6c8', { seg: 5, glow: true })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.26
    const s = 1.3 + (i % 3) * 0.45
    small(b, x + Math.sin(a) * 7.2, z + Math.cos(a) * 7.2, 1.1 * s, 1.25 * s, i % 4, a)
    if (i % 2) b.box(x + Math.sin(a) * 5, 3.4 + Math.sin(i * 2) * 1.2, z + Math.cos(a) * 5, 0.26, 0.26, 0.26, KINDS[i % 4][2], { yaw: a, stud: false, glow: true, bottom: true }) // lights that hang in the air
  }
  giant(b, data, x + 7.6, z - 6.4, rand, 1.25, 0)
  giant(b, data, x + 7.2, z + 8.4, rand, 1.1, 1)
}

// Water out of the rock into a basin of light.
function spring(b, water, { x, z }, rand) {
  const shore = (k) => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU
    const r = (8.6 + Math.sin(a * 3) * 0.9) * k
    return [x + Math.sin(a) * r, z + Math.cos(a) * r]
  })
  b.poly(0.02, shore(1.12), '#4a9a8a')
  b.poly(0.03, shore(1), '#2f7fc8', { stud: false })
  b.poly(0.05, shore(0.62), '#4fe0e8', { stud: false, glow: true })
  water.poly(0.13, shore(1), '#8ff0ff', { stud: false })
  for (const [cx, cz, r] of [[-3.4, 0.6, 1.5], [-3.4, 0.6, 2.4], [3, 3, 1], [1.6, -4, 1.3]]) b.ring(x + cx, 0.14, z + cz, r, r + 0.14, '#e8ffff', { seg: 24 })
  shore(1.04).forEach(([px, pz], i) => {
    if (i > 2 && i < 6) return // open toward the path
    b.box(px, -0.1, pz, 3.2, 0.7 + (i % 3) * 0.35, 1.8, ROCK[i % 3], { yaw: (i / 16) * TAU })
    if (i % 3 === 0) b.box(px, 0.5, pz, 2.4, 0.4, 1.4, MOSS[i % 2], { yaw: (i / 16) * TAU })
  })
  // The great crystal over the source, water falling from between its feet
  b.box(x - 9.6, 0, z, 4.4, 6.4, 9.6, ROCK[0]).box(x - 9.4, 6.2, z, 4.8, 0.8, 10, MOSS[0]).box(x - 10, 6.8, z - 2.6, 3.6, 2, 3.4, ROCK[1]).box(x - 10, 6.8, z + 2.8, 3.6, 1.4, 3, ROCK[2])
  for (const [dx, dz, h, r, c] of [[-9.6, 0, 9, 1.25, '#8fe9ff'], [-9, -2.6, 6, 0.85, '#b9a0ff'], [-9, 2.6, 6.6, 0.9, '#ff9df0'], [-8.2, -4.2, 3.6, 0.6, '#8fe9ff'], [-8.2, 4.4, 3.8, 0.6, '#b9a0ff']]) {
    b.cyl(x + dx, 6.6, z + dz, r, r * 0.82, h * 0.74, c, { seg: 6, glow: true })
    b.cyl(x + dx, 6.6 + h * 0.74, z + dz, r * 0.82, 0.02, h * 0.26, '#ffffff', { seg: 6, glow: true })
  }
  for (let i = 0; i < 4; i++) b.box(x - 7.2 + (i % 2) * 0.2, 0, z - 1.5 + i, 0.5, 6.7, 1.02, i & 1 ? '#c8fbff' : '#8fe9ff', { stud: false, glow: true })
  b.box(x - 7, 0.1, z, 1.4, 0.5, 4.6, '#f2ffff', { stud: false, glow: true })
  solidBox(x - 9.8, 0, z, 4.4, 12, 10)
  crystals(b, x + 1.5, z - 9.4, rand, 0.9)
  crystals(b, x + 2, z + 9.6, rand, 0.8, ['#ff9df0', '#8fe9ff', '#b9a0ff'])
  // Pads of leaf with a light in the middle
  for (const [dx, dz] of [[3.4, -2.2], [-1, 4.8], [4.6, 1.4], [-2.6, -4.6]]) b.cyl(x + dx, 0.12, z + dz, 0.95, 0.9, 0.1, MOSS[1], { seg: 9 }).box(x + dx, 0.22, z + dz, 0.45, 0.35, 0.45, '#ffd9fb', { yaw: 0.6, stud: false, glow: true })
}

// The stump of a tree nobody remembers, now a house with a mushroom for a roof.
function stumpHouse(b, data, { x, z }, rand) {
  const hx = x + 1.6
  const hz = z - 1.4
  const yaw = Math.atan2(-x, 26)
  b.at(hx, 0, hz, yaw, () => {
    b.cyl(0, 0, 0, 6.2, 5, 1.6, BARK[1], { seg: 12, cap: false, stud: true })
    b.cyl(0, 1.6, 0, 5, 4.6, 6.6, BARK[0], { seg: 12, stud: true, shade: 0.8 })
    b.cyl(0, 8.2, 0, 5, 5, 0.6, BARK[2], { seg: 12 })
    for (let i = 0; i < 12; i++) { // ribs of bark and roots
      const a = (i / 12) * TAU + 0.26
      if (Math.cos(a) < 0.85) b.box(Math.sin(a) * 4.85, 0.6, Math.cos(a) * 4.85, 0.7, 7 - (i % 3), 0.5, BARK[i & 1 ? 1 : 2], { yaw: a, stud: false })
      if (i % 2 && Math.cos(a) < 0.8) b.box(Math.sin(a) * 6.4, 0, Math.cos(a) * 6.4, 1.4, 1.3, 3.6, BARK[1], { yaw: a, rx: 0.24 }).box(Math.sin(a) * 6.2, 1.2, Math.cos(a) * 6.2, 1.2, 0.3, 2, MOSS[i % 3], { yaw: a, rx: 0.24 })
    }
    // The door, its steps, a round lamp above
    b.box(0, 0.6, 4.75, 3.2, 4.4, 0.7, BARK[2], { stud: false }).box(0, 4.8, 4.75, 2.2, 0.7, 0.7, BARK[2], { stud: false })
    b.box(0, 0.6, 4.95, 2.4, 3.9, 0.6, '#3f9f86', { stud: false }).box(0, 4.4, 4.95, 1.5, 0.5, 0.6, '#3f9f86', { stud: false }).box(0.8, 2.3, 5.3, 0.26, 0.26, 0.2, '#ffd76a', { stud: false, glow: true }).box(0, 3.2, 5.24, 0.9, 0.9, 0.1, '#ffe7a0', { stud: false, glow: true })
    b.box(0, 0, 6, 3.4, 0.6, 2.2, ROCK[1]).box(0, 0, 7.4, 2.8, 0.3, 1.6, ROCK[0])
    // Windows all round, lit
    for (const [a, y, w] of [[0.85, 2.6, 1.5], [-0.85, 2.6, 1.5], [0.62, 5.9, 1.2], [-0.62, 5.9, 1.2], [1.75, 4.2, 1.6], [-1.75, 4.2, 1.6], [3.14, 4, 1.6]]) b.at(Math.sin(a) * 4.72, y, Math.cos(a) * 4.72, a, () => {
      b.box(0, -0.25, 0, w + 0.6, w + 0.6, 0.6, BARK[2], { stud: false, bottom: true }).box(0, 0, 0.12, w, w, 0.5, '#ffd76a', { stud: false, glow: true }).box(0, 0, 0.2, 0.16, w, 0.5, BARK[1], { stud: false }).box(0, w / 2 - 0.08, 0.2, w, 0.16, 0.5, BARK[1], { stud: false }).box(0, -0.45, 0.4, w + 0.8, 0.28, 0.8, MOSS[1], { stud: false })
    })
    // The roof
    const [cap, gills] = data[4]
    b.add(gills, 0, 8.1, 0, 0.4, [1.5, 1, 1.5], null, true)
    b.add(cap, 0, 8.6, 0, 0.4, [1.62, 1.5, 1.62])
    b.box(2.6, 11.6, -1.6, 1.3, 4, 1.3, ROCK[1]).box(2.6, 15.5, -1.6, 1.8, 0.5, 1.8, ROCK[2], { bottom: true })
    // Garden: a fence and a letter box
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(s * (3.4 + i * 1.3), 0, 8 - i * 0.7, 0.3, 1.3, 0.3, STEM[1], { stud: false }).box(s * (4 + i * 1.3), 0.75, 7.7 - i * 0.7, 1.4, 0.18, 0.14, STEM[0], { yaw: s * 0.5, stud: false })
    b.box(-2.6, 0, 8.6, 0.2, 1.4, 0.2, BARK[1], { stud: false }).box(-2.6, 1.4, 8.6, 0.7, 0.6, 1, '#c23fc8', { stud: false })
  })
  solidPole(hx, 0, hz, 5.3, 12)
  const side = (d, t) => [hx + Math.sin(yaw + t) * d, hz + Math.cos(yaw + t) * d]
  lantern(b, ...side(10, 0.36))
  lantern(b, ...side(10, -0.36))
  cluster(b, ...side(8, 1.2), rand, 1.5, 2)
  cluster(b, ...side(8, -1.2), rand, 1.5, 0)
}

export async function build(detail) {
  const L = WILD.hollow
  const rand = mulberry32(47)
  const b = new Builder()
  const { home } = L
  ground(b, -60, -120, 60, 72, '#a596d8', '#9788cb')
  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-47, 42], [-50, 10], [-50, -30], [-48, -62], [-34, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'hollow', LOOK, sporeFlower)
  gateway(b, 'hollow', LOOK, mushroomPillar)
  // Vines over the gate, some with a light at the end
  for (let i = 0; i < 26; i++) {
    const x = -19.5 + i * 1.56
    if (Math.abs(x) < 9.6) continue
    const h = 3 + ((i * 7) % 5) * 1.7
    b.box(x, 24.4 - h, -104.8, 0.5, h, 0.4, MOSS[i % 3], { stud: false })
    if (i % 2) b.box(x, 23.9 - h, -104.7, 0.7, 0.7, 0.6, KINDS[i % 4][2], { stud: false, glow: true, bottom: true })
  }
  const prev = backArch(b, 'hollow', LOOK)
  await nextFrame()

  const caps = KINDS.flatMap((k) => [capData(k, false), capData(k, true)])
  await nextFrame()
  const [ring, source, house] = L.places
  fairyRing(b, caps, ring, rand)
  const water = new Builder(200)
  spring(b, water, source, rand)
  stumpHouse(b, caps, house, rand)
  await nextFrame()

  // Behind the cliffs stand the really old ones.
  for (const [x, z, s, k] of [[-74, 16, 4.6, 0], [-80, -44, 5.4, 3], [76, -14, 5, 1], [72, 38, 4, 2], [-40, -128, 4.4, 1], [42, -130, 5, 0], [0, -140, 4.2, 3]]) {
    const h = 26 + s * 3
    b.box(x, 0, z, 2.6 * s, h, 2.6 * s, '#a890cc', { stud: false })
    b.add(caps[k * 2][1], x, h - 1.5, z, k, s, null, true)
    b.add(caps[k * 2][0], x, h, z, k, s)
  }
  // The forest on both sides
  for (const [x, z, s, k] of [[-40, 38, 1.2, 0], [-32, 46, 0.95, 1], [-43, 24, 1.3, 2], [-33, 20, 0.95, 3], [-42, 4, 1.15, 1], [-41, -34, 1.3, 0], [-31, -40, 1, 2], [-43, -50, 1.3, 3], [-34, -62, 1.2, 1], [40, 36, 1.2, 3], [30, 44, 0.95, 2], [43, -4, 1.25, 2], [41, -22, 1.2, 3], [33, -31, 0.95, 0], [30, -64, 1.15, 1], [25, 9, 0.8, 1], [-20, 19, 0.8, 0], [23, 25, 0.75, 0]]) giant(b, caps, x, z, rand, s, k)
  await nextFrame()
  for (const [x, z, y, s] of [[-28, 27, 0.7, 1], [29, -13, 1.9, 1.15], [-32, -53, -0.5, 1.1], [44, 26, 1.4, 1.1]]) root(b, x, z, y, s)
  for (const [x, z, s] of [[-45, 46, 1.4], [45, 46, 1.4], [-24, -16, 0.9], [30, -26, 0.9], [-45, -22, 1.2], [45, -34, 1.4], [-24, 8, 0.8]]) {
    rock(b, x, z, rand, s, ROCK)
    b.box(x, 2.25 * s, z, 2.8 * s, 0.5 * s, 2.3 * s, MOSS[0], { yaw: rand() * 3 })
  }
  for (const [x, z, s] of [[-24, 40, 0.8], [22, 38, 0.8], [46, 4, 1.3], [-47, 14, 1.3], [18, -20, 0.7], [-20, -26, 0.8], [-46, -64, 1.6], [45, -66, 1.5], [-14, 6, 0.6]]) crystals(b, x, z, rand, s)

  // --- Undergrowth ---
  scatter('hollow', rand, 26 * detail, 1.2, (x, z) => cluster(b, x, z, rand, 0.8 + rand() * 0.9))
  scatter('hollow', rand, 20 * detail, 1.2, (x, z) => fern(b, x, z, rand, 0.7 + rand() * 0.6))
  for (let i = 0; i < 34; i++) { // moss in soft patches, brighter toward the middle
    const x = (rand() * 2 - 1) * 44
    const z = 56 - rand() * 114
    const r = 1.6 + rand() * 2.4
    b.poly(0.01 + i * 0.0006, blob(x, z, r * 1.3, r, i), '#7fb0b4')
    b.poly(0.012 + i * 0.0006, blob(x, z, r, r * 0.74, i + 2), '#66bd9e')
  }
  scatter('hollow', rand, 44 * detail, 0.6, (x, z, i) => {
    for (let k = 0; k < 3; k++) b.box(x + (rand() - 0.5) * 1.2, 0, z + (rand() - 0.5) * 1.2, 0.12, 0.3 + rand() * 0.5, 0.12, i % 3 ? MOSS[k] : '#b8ffe0', { stud: false, glow: i % 3 === 0 })
  })
  // The path: flat stones with glowing seams, lanterns along it
  for (let i = 0; i < 34; i++) {
    const z = 42 - i * 2.85
    const x = Math.sin(i * 0.33) * 2.6
    b.box(x, -0.2, z, 2.6 + (i % 3) * 0.4, 0.23, 1.9, i & 1 ? '#d9cdf0' : '#cabce6', { yaw: Math.sin(i * 1.7) * 0.3 })
    if (i % 4 === 1) b.box(x + 2.3, 0, z + 0.6, 0.35, 0.2, 0.35, '#8ff5e0', { yaw: i, stud: false, glow: true })
  }
  for (const [x, z] of [[-7, 38], [8, 20], [-7, 2], [7.5, -24], [-8, -44], [8, -54]]) {
    lantern(b, x, z)
    solidPole(x, 0, z, 0.4, 3)
  }

  pad(b, home.x, home.z, Math.PI, 3.4, 'hollow', true)
  const group = b.finish()
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  const door = createDoor('hollow', LOOK)
  group.add(door.group)
  const spores = KINDS.map((k) => k[2])
  return {
    group,
    door,
    prev,
    motes: '#b8ffe0',
    // Spores: slow lights that rise and sway, now and then a big soft one.
    air(particles, x, z, SPRITE) {
      for (let i = 0; i < 2; i++) particles.spawn(x + (Math.random() - 0.5) * 14, 0.3 + Math.random() * 3.5, z + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 0.6, 0.25 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6, 5, 0.1, 0.22, spores[Math.floor(Math.random() * 4)], SPRITE.dot, 0.8)
      if (Math.random() < 0.2) particles.spawn(x, 1 + Math.random() * 4, z, 0.2, 0.2, 0, 6, 0.3, 0.7, '#b8ffe0', SPRITE.dot, 0.5)
      if (Math.hypot(x - source.x, z - source.z) < 24) particles.spawn(source.x - 6.6, 0.4, source.z + (Math.random() - 0.5) * 4, 0.8 + Math.random(), 1.6, (Math.random() - 0.5) * 1.4, 0.9, 0.3, 0.7, '#e8ffff', SPRITE.puff, 0.2, -3)
    },
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('hollow'),
  }
}

// A spiral of spore prints around her seat, and a wreath of mushrooms round the edge.
function sporeFlower(b, x, z, r) {
  for (let i = 0; i < 16; i++) { // gills, like a print on paper
    const a = (i / 16) * TAU
    const p = (d, t) => [x + Math.sin(a + t) * d, z + Math.cos(a + t) * d]
    b.poly(0.256, [p(5.4, 0.1), p(5.4, -0.1), p(r - 3.4, 0.02), p(r - 3.4, 0.2)], i & 1 ? '#b184dc' : '#6a54a8', { stud: false })
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) {
    const a = k * 2.094 + i * 0.24
    const d = 6.4 + i * 0.95
    b.ring(x + Math.sin(a) * d, 0.266, z + Math.cos(a) * d, 0, 0.9 - i * 0.045, ['#8ff5e0', '#ffb8f0', '#fff0c4'][k], { seg: 10, glow: true })
  }
  b.ring(x, 0.262, z, 0, 5, '#4a3a80', { seg: 28 })
  b.ring(x, 0.27, z, 3.9, 4.3, '#ffb8f0', { seg: 28, glow: true })
  b.ring(x, 0.27, z, 0, 2.6, '#c23fc8', { seg: 20 })
  for (const [dx, dz, q] of [[0.9, 0.7, 0.6], [-1, 0.5, 0.5], [0, -1.1, 0.65]]) b.ring(x + dx, 0.278, z + dz, 0, q, '#ffd9fb', { seg: 12 })
  for (let i = 1; i < 18; i++) {
    if (Math.abs(i - 9) < 9 && Math.cos((i / 18) * TAU) > 0.82) continue // the way in
    const a = (i / 18) * TAU
    const s = 1.6 + ((i * 5) % 4) * 0.5
    small(b, x + Math.sin(a) * (r + 2.9), z + Math.cos(a) * (r + 2.9), 1.4 * s, 1.3 * s, i % 4, a)
  }
}
// A stone post overgrown by shelf mushrooms, a lit cap on top.
function mushroomPillar(b, x, z) {
  b.box(x, 0, z, 5.2, 1.4, 5.2, ROCK[2]).box(x, 1.3, z, 4.8, 0.4, 4.8, MOSS[0])
  for (let i = 0; i < 5; i++) b.box(x, 1.6 + i * 2.7, z, 3.4 - i * 0.2, 2.8, 3.4 - i * 0.2, i & 1 ? '#f2e2f0' : '#dcc6e4', { yaw: i * 0.12 })
  for (let i = 0; i < 6; i++) {
    const a = i * 1.35
    const [tones, , glow] = KINDS[i % 4]
    b.box(x + Math.sin(a) * 1.9, 2.8 + i * 1.8, z + Math.cos(a) * 1.9, 2, 0.4, 1.6, tones[0], { yaw: a, stud: false })
    b.box(x + Math.sin(a) * 1.9, 2.65 + i * 1.8, z + Math.cos(a) * 1.9, 1.7, 0.16, 1.4, glow, { yaw: a, stud: false, glow: true, bottom: true })
  }
  b.cyl(x, 14.4, z, 3.6, 3.9, 0.4, '#ff9df0', { seg: 12, glow: true })
  b.cyl(x, 14.8, z, 4.4, 3.8, 1.2, '#c23fc8', { seg: 12 }).cyl(x, 16, z, 3.8, 2.4, 1.2, '#d455d6', { seg: 12 }).cyl(x, 17.2, z, 2.4, 0.6, 0.8, '#c23fc8', { seg: 12 })
  for (let i = 0; i < 5; i++) b.box(x + Math.sin(i * 1.257) * 3.2, 16, z + Math.cos(i * 1.257) * 3.2, 1, 0.5, 1, '#ffd9fb', { yaw: i * 1.257, rx: 0.5, stud: false, glow: true })
}
function blob(x, z, rx, rz, seed) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU
    const k = 1 + Math.sin(i * 2.4 + seed) * 0.12
    return [x + Math.sin(a) * rx * k, z + Math.cos(a) * rz * k]
  })
}
