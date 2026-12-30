// Zone 3: a snowed-in mountain valley running north to Old Rimefang's circle of ice.
import { Mesh } from 'three'
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, pick, rock, scatter, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#7ba4da', '#8bb3e4', '#6c95cd', '#9dc1ec'], cap: '#f7fbff', rise: 6.4, first: 6 },
  arena: { side: '#4f7fc0', top: '#a9d4f3', ring: '#3a74c2', rim: '#c8fbff' },
  gate: { wall: '#5f88c4', cap: '#f7fbff', frame: '#9cc6ee', trim: '#3f6fb4', slab: '#b4d3f0' },
}
const SNOW = '#f7fbff'
const SHADE = '#d5e5f6'
const ICE = ['#5fb8f5', '#8ed6ff', '#c4f0ff']
const ROCK = ['#7489ad', '#8499bc', '#66799c']
const WOOD = ['#7a4f38', '#8a5c42', '#6b4431']
const FLAGS = ['#3f8fe8', '#ffffff', '#e8433f', '#4cb86a', '#ffc93c']
const TAU = Math.PI * 2

// Three pines of different shape: green skirts, snow wherever it can lie.
function pineData(seed) {
  const v = new Vox(9, 15, 9)
  for (const [y0, h, r] of [[0, 4, 4.4], [3, 4, 3.6], [6, 4, 2.9], [9, 6, 2.1]]) v.each((x, y, z) => {
    if (y < y0 || y >= y0 + h) return undefined
    const k = r * (1 - (y - y0) / (h + 1)) + 0.3
    const dx = Math.abs(x - 4)
    const dz = Math.abs(z - 4)
    return Math.max(dx, dz) + Math.min(dx, dz) * 0.42 <= k ? (y & 1 ? '#2f7a6a' : '#28695c') : undefined
  })
  return meshVox(v.dye((x, y, z) => (!v.at(x, y + 1, z) && (x * 5 + z * 3 + y * 7 + seed) % 5 > 0 ? SNOW : undefined)), { unit: STUD * 1.42, uvScale: 1.42, shade: [0.72, 1.06] })
}
function pine(b, data, x, z, rand, s = 1) {
  const h = 1.6 * s
  b.box(x, 0, z, 1.1 * s, h + 1, 1.1 * s, WOOD[2], { shade: 0.7 })
  b.box(x, 0, z, 2.6 * s, 0.35 * s, 2.4 * s, SHADE, { yaw: rand() })
  b.add(pick(data, rand), x, h, z, Math.floor(rand() * 4) * 1.571 + rand() * 0.3, [s, s * (0.95 + rand() * 0.25), s])
  solidPole(x, 0, z, 0.9 * s, 6)
}
// A heap of soft snow, low enough to walk through.
function driftData() {
  const v = new Vox(13, 4, 9)
  v.ball(6.5, 0, 4.5, 6.4, 2, 4.4, SNOW, 2.4).ball(4.6, 0, 4, 3.4, 3.6, 3, SNOW, 2.4)
  return meshVox(v, { unit: STUD * 0.8, shade: [0.86, 1.04] })
}
// Crystals of clear ice fanning out of one root.
function crystals(b, x, z, rand, s = 1, solid = true) {
  const yaw = rand() * TAU
  b.at(x, 0, z, yaw, () => {
    b.cyl(0, 0, 0, 1.1 * s, 0.75 * s, 2.8 * s, ICE[0], { seg: 6 })
    b.cyl(0, 2.8 * s, 0, 0.75 * s, 0.02, 1.5 * s, ICE[2], { seg: 6, glow: true })
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4
      const h = (1.3 + rand() * 1.2) * s
      const px = Math.sin(a) * 1.1 * s
      const pz = Math.cos(a) * 1.1 * s
      b.box(px, 0, pz, 0.62 * s, h, 0.62 * s, ICE[i % 2], { rx: Math.cos(a) * 0.4, rz: -Math.sin(a) * 0.4, stud: false })
      b.box(px + Math.sin(a) * h * 0.42, h * 0.86, pz + Math.cos(a) * h * 0.42, 0.36 * s, 0.7 * s, 0.36 * s, ICE[2], { rx: Math.cos(a) * 0.4, rz: -Math.sin(a) * 0.4, stud: false })
    }
    b.box(0, 0, 0, 3.2 * s, 0.3 * s, 2.8 * s, SNOW, { yaw: 0.5 })
  })
  if (solid) solidPole(x, 0, z, 1.2 * s, 4)
}
function snowRock(b, x, z, rand, s) {
  rock(b, x, z, rand, s, ROCK)
  b.box(x, 2.3 * s, z, 2.6 * s, 0.6 * s, 2.2 * s, SNOW, { yaw: rand() * 3 })
  b.box(x + 1.2 * s, 0, z + 1.6 * s, 3 * s, 0.5 * s, 1.6 * s, SNOW, { yaw: rand() })
}
// Icicles under an edge: from [x0, z0] to [x1, z1] at height y.
function icicles(b, rand, x0, z0, x1, z1, y, n, long = 2) {
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    const h = long * (0.35 + rand() * 0.65)
    const x = x0 + (x1 - x0) * k
    const z = z0 + (z1 - z0) * k
    b.box(x, y - h * 0.6, z, 0.42, h * 0.6, 0.42, ICE[1], { stud: false })
    b.box(x, y - h, z, 0.2, h * 0.42, 0.2, ICE[2], { stud: false, bottom: true })
  }
}
// A rope of prayer flags sagging between two tops.
function flags(b, [x0, y0, z0], [x1, y1, z1], sag) {
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5)
  const yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2
  for (let i = 0; i <= n; i++) {
    const k = i / n
    const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * sag
    const x = x0 + (x1 - x0) * k
    const z = z0 + (z1 - z0) * k
    b.box(x, y, z, 1.6, 0.09, 0.09, '#5a4a4a', { yaw, stud: false, rz: Math.cos(k * Math.PI) * sag * 0.09 })
    if (i % 6 !== 5) b.box(x, y - 1.05, z, 0.95, 1.05, 0.07, FLAGS[i % 5], { yaw: yaw + Math.sin(i * 2.1) * 0.22, rx: Math.sin(i * 1.3) * 0.22, stud: false, bottom: true })
  }
}
function flagPole(b, x, z, h) {
  b.box(x, 0, z, 0.55, h, 0.55, WOOD[0], { stud: false })
  b.box(x, h, z, 0.9, 0.35, 0.9, '#ffc93c', { stud: false })
  for (let i = 0; i < 3; i++) b.box(x, i * 0.5, z, 2.4 - i * 0.7, 0.55, 2.2 - i * 0.6, ROCK[i], { yaw: i * 0.5 })
  solidPole(x, 0, z, 1, 6)
}

function lake(b, water, { x, z }, rand) {
  const shore = (k) => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * TAU
    const r = (10.4 + Math.sin(a * 2 + 0.6) * 1.2) * k
    return [x + Math.sin(a) * r, z + Math.cos(a) * r]
  })
  b.poly(0.02, shore(1.06), '#c3daf0')
  b.poly(0.035, shore(1), '#3f8fd8', { stud: false })
  b.poly(0.05, shore(0.72), '#2f78c8', { stud: false })
  water.poly(0.075, shore(1), '#b8ecff', { stud: false })
  // Cracks from a few old falls, and the curves somebody skated.
  for (const [cx, cz] of [[-4, 3], [5, -4], [3, 6]]) for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + cx
    const l = 1.2 + rand() * 2
    b.box(x + cx + Math.sin(a) * l * 0.5, 0.05, z + cz + Math.cos(a) * l * 0.5, 0.09, 0.045, l, '#ffffff', { yaw: a, stud: false })
  }
  for (const [cx, cz, r, from, to] of [[-1.5, -2, 4.4, 0.4, 4.6], [-1.5, -2, 4.7, 0.6, 4.2], [2.6, 1.4, 2.6, 3.4, 8.4], [-3.6, 5, 2.2, 1, 5]]) b.ring(x + cx, 0.09, z + cz, r, r + 0.13, '#ffffff', { seg: 26, from, to })
  // Snow and boulders round the shore, open toward the path.
  shore(1.08).forEach(([px, pz], i) => {
    if (i > 2 && i < 7) return
    b.box(px, -0.1, pz, 3.6, 0.7 + (i % 3) * 0.3, 2, i % 3 ? SNOW : SHADE, { yaw: (i / 18) * TAU })
    if (i % 4 === 1) b.box(px, 0, pz, 1.7, 1.7, 1.5, ROCK[i % 3], { yaw: i }).box(px, 1.6, pz, 1.9, 0.35, 1.7, SNOW, { yaw: i })
  })
  // The frozen waterfall that feeds it.
  for (let i = 0; i < 8; i++) {
    const h = 15 - Math.abs(i - 3.5) * 1.6 + rand() * 2
    const pz = z - 5.4 + i * 1.45
    b.box(x - 11.6 - (i % 2) * 0.4, 0, pz, 1.5, h, 1.6, ICE[i % 3], { stud: false, shade: 0.7 })
    b.box(x - 10.7, 0, pz + 0.3, 0.8, h * (0.3 + rand() * 0.35), 0.8, ICE[(i + 1) % 3], { stud: false })
    b.box(x - 10.6, h - 3 - rand() * 3, pz, 0.5, 2.6, 0.5, '#ffffff', { stud: false, glow: true })
    b.box(x - 11.8, h - 0.3, pz, 2.2, 0.7, 1.8, SNOW, { stud: false })
  }
  solidBox(x - 12, 0, z, 2.6, 14, 12)
  // Someone was fishing: a hole, a stool, a rod and the catch.
  b.ring(x + 4.4, 0.1, z - 3.6, 0, 0.95, '#123a6c', { seg: 12 })
  b.ring(x + 4.4, 0.11, z - 3.6, 0.85, 1.15, '#ffffff', { seg: 12 })
  b.box(x + 6.6, 0, z - 4, 0.9, 0.7, 0.9, WOOD[1], { stud: false })
  b.box(x + 5.6, 0.5, z - 3.8, 0.1, 2.4, 0.1, WOOD[0], { rz: 0.8, stud: false })
  b.box(x + 6.6, 0.06, z - 2.4, 1.1, 0.7, 0.8, '#e8433f', { stud: false }).box(x + 6.6, 0.7, z - 2.4, 0.8, 0.2, 0.3, '#8ed6ff', { stud: false })
}

// A dome of old ice, open toward the valley, with light in its walls.
function caveData(inner) {
  const n = 27
  const v = new Vox(n, 14, n)
  return meshVox(v.each((x, y, z) => {
    const d = Math.hypot(x - 13, (y + 0.5) * 1.08, z - 13) + Math.sin(x * 1.7 + z) * 0.35 + Math.sin(y * 2.3 + x * 0.8) * 0.3
    const mouth = z > 13 && Math.abs(x - 13) < 6.8 - Math.max(0, y - 5) * 0.75 && y < 11
    if (mouth || d < 10.2) return undefined
    if (inner) return d < 11.7 ? (y < 3 ? '#2f9be8' : y < 6 ? '#58c4ff' : y < 9 ? '#8fe4ff' : '#d8fbff') : undefined
    return d >= 11.7 && d < 13.4 ? ((x + y * 2 + z) % 7 === 0 ? '#9dd0f5' : y & 2 ? '#7bb8ec' : '#8ac4f2') : undefined
  }).dye((x, y, z) => (!inner && !v.at(x, y + 1, z) && y > 4 ? SNOW : undefined)), { unit: 0.8, uvScale: 1.6, shade: inner ? [1, 1] : [0.76, 1.05] })
}
function cave(b, { x, z }, rand) {
  const yaw = Math.atan2(-x, 20)
  b.add(caveData(false), x, -0.1, z, yaw)
  b.add(caveData(true), x, -0.1, z, yaw, 1, null, true)
  b.at(x, 0, z, yaw, () => {
    b.ring(0, 0.03, 0, 0, 8.6, '#a8dcf8', { seg: 26, stud: true })
    b.ring(0, 0.045, 0, 5.2, 5.6, '#8ff0ff', { seg: 26, glow: true })
    b.ring(0, 0.045, 0, 2.2, 2.45, '#d8fbff', { seg: 20, glow: true })
    // The hoard of crystals at the back.
    for (const [cx, cz, h, r, c] of [[0, -6.4, 5.6, 0.95, '#d8fbff'], [-1.9, -6.2, 3.8, 0.75, '#8fe4ff'], [2, -6, 4.2, 0.8, '#b48fff'], [-3.8, -5.4, 2.6, 0.6, '#b48fff'], [3.9, -5.1, 2.8, 0.65, '#8fe4ff'], [-5.4, -3.6, 1.9, 0.5, '#d8fbff'], [5.5, -3.2, 2.1, 0.5, '#ff9fe0']]) {
      b.cyl(cx, 0, cz, r, r * 0.8, h * 0.72, c, { seg: 6, glow: true })
      b.cyl(cx, h * 0.72, cz, r * 0.8, 0.02, h * 0.28, '#ffffff', { seg: 6, glow: true })
    }
    for (let i = 0; i < 26; i++) { // icicles from the ceiling and over the mouth
      const a = rand() * TAU
      const r = 2 + rand() * 5
      const h = 0.8 + rand() * 1.8
      const top = Math.sqrt(66 - r * r)
      b.box(Math.sin(a) * r, top - h * 0.5, Math.cos(a) * r - 1, 0.5, h * 0.5 + 0.8, 0.5, ICE[1], { stud: false, bottom: true })
      b.box(Math.sin(a) * r, top - h, Math.cos(a) * r - 1, 0.24, h * 0.5, 0.24, ICE[2], { stud: false, bottom: true })
    }
    for (let i = 0; i < 9; i++) {
      const px = -4 + i
      const h = 1 + ((i * 5) % 4) * 0.6
      b.box(px, 8.4 - Math.abs(i - 4) * 0.62 - h, 8.2 - Math.abs(i - 4) * 0.2, 0.55, h + 0.6, 0.55, ICE[1], { stud: false, bottom: true })
      b.box(px, 8 - Math.abs(i - 4) * 0.62 - h, 8.2 - Math.abs(i - 4) * 0.2, 0.26, 0.5, 0.26, '#ffffff', { stud: false, bottom: true })
    }
    for (const s of [-1, 1]) {
      b.box(s * 6.9, 0, 8, 2.4, 6.4, 2.6, '#8ac4f2', { rz: s * 0.1 }).box(s * 6.8, 6.2, 8, 2.8, 0.7, 3, SNOW)
      b.box(s * 8.8, 0, 7, 2.4, 3.4, 2.4, '#7bb8ec', { yaw: 0.4 }).box(s * 8.8, 3.3, 7, 2.7, 0.5, 2.7, SNOW, { yaw: 0.4 })
    }
  })
  // The walls stand, the mouth stays open.
  for (let i = 0; i < 13; i++) {
    const a = yaw + 0.86 + (i / 12) * (TAU - 1.72)
    solidBox(x + Math.sin(a) * 9.6, 0, z + Math.cos(a) * 9.6, 4.6, 9, 1.9, a)
  }
}

function cabin(b, x, z, yaw) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 8.4, 0.7, 7.2, ROCK[2])
    for (let i = 0; i < 7; i++) b.box(0, 0.6 + i * 0.62, 0, 7.6 - (i & 1) * 0.12, 0.62, 6.4 - (i & 1) * 0.12, WOOD[i % 3], { stud: false })
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 7; i++) b.box(s * 3.7, 0.6 + i * 0.62, t * 3.15, 0.8, 0.5, 0.8, WOOD[(i + 1) % 3], { stud: false })
    for (let i = 0; i < 6; i++) b.box(0, 4.9 + i * 0.62, 0, 7.2 - i * 1.2, 0.62, 6, WOOD[i % 2], { stud: false })
    for (const s of [-1, 1]) {
      b.box(s * 2.35, 5.9, 0, 6.2, 0.4, 7.8, WOOD[2], { rz: -s * 0.72, stud: false, bottom: true })
      b.box(s * 2.4, 6.2, 0, 6.5, 0.75, 8.3, SNOW, { rz: -s * 0.72 })
    }
    b.box(0, 8, 0, 1.6, 0.8, 8.3, SNOW)
    b.box(2.2, 6.6, -1.8, 1.4, 3.6, 1.4, ROCK[0]).box(2.2, 10.1, -1.8, 1.8, 0.5, 1.8, SNOW)
    // Door, porch and warm windows
    b.box(-1.5, 0.7, 3.25, 1.9, 3.1, 0.25, '#c8743a', { stud: false }).box(-0.9, 2.1, 3.42, 0.22, 0.22, 0.15, '#ffc93c', { stud: false })
    b.box(-1.5, 0, 4.4, 2.8, 0.45, 1.8, WOOD[1])
    b.box(1.7, 1.9, 3.2, 1.9, 1.7, 0.3, WOOD[2], { stud: false }).box(1.7, 2.1, 3.28, 1.5, 1.3, 0.3, '#ffd977', { stud: false, glow: true }).box(1.7, 2.1, 3.36, 0.14, 1.3, 0.3, WOOD[2], { stud: false }).box(1.7, 2.7, 3.36, 1.5, 0.14, 0.3, WOOD[2], { stud: false }).box(1.7, 1.6, 3.5, 2.1, 0.35, 0.6, SNOW, { stud: false })
    b.box(0, 6.1, 3.05, 1, 1, 0.2, '#ffd977', { stud: false, glow: true })
    for (const s of [-1, 1]) b.box(s * 3.75, 2.1, 0, 0.3, 1.4, 1.8, '#ffd977', { stud: false, glow: true })
    // Firewood, a sledge
    for (let i = 0; i < 9; i++) b.box(5, 0.05 + Math.floor(i / 3) * 0.55, -1.4 + (i % 3) * 0.7, 1.7, 0.5, 0.6, i & 1 ? WOOD[1] : '#c89a6a', { stud: false })
    b.box(5, 1.75, -0.7, 1.9, 0.35, 2.3, SNOW)
    b.box(-4.8, 0.35, 4.6, 1.3, 0.18, 2.8, '#e8433f', { stud: false })
    for (const s of [-1, 1]) b.box(-4.8 + s * 0.5, 0, 4.6, 0.14, 0.35, 3.3, WOOD[0], { stud: false })
  })
  solidBox(x, 0, z, 8.4, 8, 7.2, yaw)
}
function snowman(b, x, z, yaw) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 2.3, 1.7, 2.2, SNOW).box(0, 1.6, 0, 1.7, 1.3, 1.6, SNOW).box(0, 2.8, 0, 1.3, 1.15, 1.25, SNOW)
    b.box(0, 2.75, 0, 1.6, 0.35, 1.5, '#3f8fe8', { stud: false, bottom: true }).box(0.5, 1.8, 0.85, 0.4, 1.1, 0.16, '#3f8fe8', { stud: false })
    b.box(0, 3.9, 0, 1.7, 0.15, 1.6, '#2b3350', { stud: false }).box(0, 4, 0, 1.1, 0.9, 1.1, '#2b3350', { stud: false }).box(0, 4.05, 0, 1.16, 0.25, 1.16, '#e8433f', { stud: false })
    for (const s of [-1, 1]) b.box(s * 0.3, 3.45, 0.62, 0.2, 0.2, 0.1, '#1c2233', { stud: false }).box(s * 1.4, 2, 0, 1.5, 0.14, 0.14, WOOD[0], { rz: s * 0.5, stud: false })
    b.box(0, 3.2, 0.95, 0.2, 0.2, 0.75, '#ff8a2e', { stud: false })
    for (let i = 0; i < 2; i++) b.box(0, 1.9 + i * 0.45, 0.8, 0.2, 0.2, 0.1, '#1c2233', { stud: false })
  })
  solidPole(x, 0, z, 1.2, 4)
}
// Mountains beyond the cliffs: six-sided, their upper halves white.
function mountain(b, x, z, r, h, turn) {
  b.cyl(x, 0, z, r, r * 0.5, h * 0.5, '#86abde', { seg: 7, yaw: turn, shade: 0.9 })
  b.cyl(x, h * 0.5, z, r * 0.52, r * 0.16, h * 0.34, '#eef6ff', { seg: 7, yaw: turn, shade: 0.88 })
  b.cyl(x, h * 0.84, z, r * 0.16, 0.05, h * 0.18, '#ffffff', { seg: 7, yaw: turn })
  for (let i = 0; i < 7; i++) b.cyl(x + Math.sin(turn + i * 0.898) * r * 0.5, h * 0.34, z + Math.cos(turn + i * 0.898) * r * 0.5, r * 0.09, r * 0.2, h * 0.19, '#eef6ff', { seg: 5 })
}

export async function build(detail) {
  const L = WILD.peaks
  const rand = mulberry32(83)
  const b = new Builder()
  const { home } = L
  ground(b, -60, -120, 60, 72, '#e9f2fc', '#dae8f7')
  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-47, 42], [-50, 8], [-50, -30], [-48, -62], [-34, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'peaks', LOOK, snowflake)
  gateway(b, 'peaks', LOOK, icePillar)
  icicles(b, rand, -20, -104.7, -9.5, -104.7, 24, 12, 5)
  icicles(b, rand, 9.5, -104.7, 20, -104.7, 24, 12, 5)
  icicles(b, rand, -8.5, -102, 8.5, -102, 14.7, 16, 1.6)
  const prev = backArch(b, 'peaks', LOOK)
  for (const [x, z, r, h, t] of [[-88, -40, 30, 58, 0.3], [-94, 20, 32, 48, 1], [92, -20, 32, 62, 0.6], [86, 40, 28, 44, 0.1], [-52, -138, 30, 60, 0.8], [48, -142, 34, 70, 0.2], [0, -160, 30, 54, 0.5]]) mountain(b, x, z, r, h, t)
  await nextFrame()

  // --- Landmarks ---
  const water = new Builder(200)
  lake(b, water, L.places[0], rand)
  cave(b, L.places[1], rand)
  await nextFrame()
  cabin(b, 39, 34, -1.9)
  snowman(b, 29, 39, -1)
  for (const [x, z, h] of [[-19, 37, 12], [21, 34, 12], [-23, -46, 13], [24, -52, 13]]) flagPole(b, x, z, h)
  flags(b, [-19, 12, 37], [21, 12, 34], 2.4)
  flags(b, [-19, 12, 37], [-45, 15, 26], 2.4)
  flags(b, [21, 12, 34], [36, 8.6, 32], 1.5)
  flags(b, [-23, 13, -46], [24, 13, -52], 2.6)
  flags(b, [-23, 13, -46], [-47, 16, -56], 2.4)
  await nextFrame()

  // --- Woods and rocks on the sides ---
  const pines = [0, 1, 2].map(pineData)
  for (const [x, z, s] of [[-40, 36, 1.35], [-34, 42, 1], [-42, 24, 1.2], [-31, 22, 0.9], [-43, -10, 1.3], [-35, -12, 1], [-42, -26, 1.45], [-31, -38, 1], [-42, -42, 1.3], [-39, -62, 1.4], [-31, -68, 1.1], [43, 22, 1.4], [35, 19, 1], [43, 4, 1.3], [40, -6, 1], [44, -16, 1.4], [38, -28, 1.05], [44, -32, 1.3], [27, -62, 1.1], [35, -66, 1.45], [-27, 54, 1.1], [31, 55, 1.2], [-20, 27, 0.8], [27, 14, 0.85]]) pine(b, pines, x, z, rand, s)
  await nextFrame()
  for (const [x, z, s] of [[-33, 50, 1.3], [44, 44, 1.5], [-26, -20, 1.2], [29, -10, 1.3], [-44, -52, 1.5], [18, 14, 0.7]]) snowRock(b, x, z, rand, s)
  for (const [x, z, s] of [[44, -2, 1.5], [-46, 0 - 18, 1.6], [-24, 40, 0.9], [-28, -58, 1.4], [30, 26, 0.9], [46, -62, 1.6], [-13, -27, 0.7], [20, -26, 0.8]]) crystals(b, x, z, rand, s)

  // --- Snow, small things ---
  const drift = driftData()
  scatter('peaks', rand, 34 * detail, 2, (x, z) => b.add(drift, x, -0.1, z, rand() * TAU, 0.45 + rand() * 0.5))
  for (let i = 0; i < 40; i++) { // the foot of the cliffs is drifted over
    const side = i & 1 ? 1 : -1
    const z = 58 - i * 3
    if (Math.abs(z - (side < 0 ? 6 : -48)) > 13) b.add(drift, side * (46.5 - rand() * 2), -0.1, z, side * 1.571 + rand() * 0.4, [1.5, 1.6 + rand(), 1.4])
  }
  scatter('peaks', rand, 26 * detail, 1, (x, z) => { // winter berries
    for (let k = 0; k < 4; k++) b.box(x + (rand() - 0.5) * 0.7, 0, z + (rand() - 0.5) * 0.7, 0.12, 0.8 + rand() * 0.7, 0.12, WOOD[2], { stud: false, rx: (rand() - 0.5) * 0.7, rz: (rand() - 0.5) * 0.7 })
    for (let k = 0; k < 4; k++) b.box(x + (rand() - 0.5), 0.7 + rand() * 0.5, z + (rand() - 0.5), 0.26, 0.26, 0.26, '#f0413f', { stud: false })
  })
  scatter('peaks', rand, 22 * detail, 1, (x, z, i) => b.box(x, 0, z, 0.6 + rand(), 0.3 + rand() * 0.5, 0.6 + rand(), i % 3 ? ICE[i % 3] : ROCK[1], { yaw: rand() * 3 }))
  // A trodden path with footprints
  for (let i = 0; i < 11; i++) b.poly(0.012, blob(Math.sin(i * 0.8) * 3.4, 40 - i * 9.4, 4, 6.2), i & 1 ? '#c6daf0' : '#cfe1f4')
  for (let i = 0; i < 46 * detail; i++) b.box(Math.sin(i * 0.17) * 3.4 + (i & 1 ? 0.45 : -0.45), 0, 42 - i * 2, 0.5, 0.025, 0.85, '#a9c4e2', { stud: false })

  pad(b, home.x, home.z, Math.PI, 3.4, 'peaks', true)
  const group = b.finish()
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  const door = createDoor('peaks', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    motes: '#ffffff',
    // Snow falls everywhere, the odd glitter hangs in the air, and the cabin's chimney smokes.
    air(particles, x, z, SPRITE) {
      for (let i = 0; i < 4; i++) particles.spawn(x + (Math.random() - 0.5) * 18, 7 + Math.random() * 5, z + (Math.random() - 0.5) * 18, 0.7 + Math.random() * 0.5, -1.3 - Math.random() * 0.8, 0.3, 6, 0.14 + Math.random() * 0.14, 0.16, '#ffffff', i ? SPRITE.dot : SPRITE.flake, 0, 0, 0, 1.2)
      if (Math.random() < 0.3) particles.spawn(x, 0.5 + Math.random() * 3, z, 0, 0.05, 0, 1.4, 0.05, 0.24, '#c8f6ff', SPRITE.spark, 0.8, 0, 0, 1)
      if (Math.hypot(x - 39, z - 34) < 40 && Math.random() < 0.5) particles.spawn(39.8, 11, 36.7, 0.5, 1.3, 0.1, 3, 0.8, 2.2, '#e6edf6', SPRITE.puff, 0)
    },
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('peaks'),
  }
}

// One great snowflake frozen into the floor, and a crown of ice round the edge.
function snowflake(b, x, z, r) {
  const bar = (a, d, w, l, turn, c, y) => {
    const px = x + Math.sin(a) * d
    const pz = z + Math.cos(a) * d
    const s = Math.sin(a + turn)
    const k = Math.cos(a + turn)
    b.poly(y, [[-w, -l], [-w, l], [w, l], [w, -l]].map(([u, v]) => [px + u * k + v * s, pz - u * s + v * k]), c, { stud: false })
  }
  b.ring(x, 0.25, z, 0, r - 3.2, '#8cc2ec', { seg: 48 })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    bar(a, 8.6, 0.75, 8, 0, '#ffffff', 0.262)
    for (const s of [-1, 1]) for (const [d, l] of [[7, 2.6], [11, 2.2], [14.4, 1.3]]) bar(a + (s * l * 0.72) / d, d + l * 0.62, 0.5, l, s * 0.85, '#ffffff', 0.264)
    bar(a + TAU / 12, 7.4, 0.9, 3.2, 0, '#c8f0ff', 0.262)
  }
  b.ring(x, 0.27, z, 0, 3.6, '#3a74c2', { seg: 6 })
  b.ring(x, 0.28, z, 0, 2.7, '#c8fbff', { seg: 6, glow: true })
  for (let i = 1; i < 20; i++) {
    if (Math.abs(i - 10) < 3) continue // the way in
    const a = Math.PI + (i / 20) * TAU + Math.PI
    const h = 2.6 + ((i * 7) % 4) * 0.9
    const px = x + Math.sin(a) * (r + 2.7)
    const pz = z + Math.cos(a) * (r + 2.7)
    b.box(px, -0.3, pz, 1.5, h, 1.3, ICE[i % 2], { yaw: a, rx: -0.26, stud: false })
    b.box(px - Math.sin(a) * h * 0.24, h - 0.7, pz - Math.cos(a) * h * 0.24, 0.8, 1.5, 0.7, ICE[2], { yaw: a, rx: -0.26, stud: false })
    b.box(px, 0, pz, 2.6, 0.55, 2.2, SNOW, { yaw: a })
  }
}
// A leaning stack of ice blocks with a lit core.
function icePillar(b, x, z) {
  b.box(x, 0, z, 5.4, 1.2, 5.4, ROCK[1]).box(x, 1.1, z, 5, 0.5, 5, SNOW)
  for (let i = 0; i < 6; i++) b.box(x, 1.5 + i * 2.4, z, 4 - i * 0.42, 2.5, 4 - i * 0.42, i & 1 ? '#6cbcf2' : '#93d6fb', { yaw: i * 0.26 })
  for (let i = 0; i < 4; i++) b.box(x, 2.4 + i * 3.4, z + 2.06 - i * 0.28, 0.7, 1.8, 0.3, '#d8fbff', { stud: false, glow: true })
  b.box(x, 15.8, z, 2.8, 0.6, 2.8, SNOW, { yaw: 0.4 })
  b.cyl(x, 16.3, z, 0.9, 1.1, 1.2, '#8ff0ff', { seg: 6, glow: true })
  b.cyl(x, 17.5, z, 1.1, 0.02, 2.2, '#e8feff', { seg: 6, glow: true })
}
function blob(x, z, rx, rz) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU
    return [x + Math.sin(a) * rx, z + Math.cos(a) * rz]
  })
}
