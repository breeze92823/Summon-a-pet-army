// Zone 7: a steaming jungle valley, grown over what an old people left behind.
import { Mesh } from 'three'
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, pick, rock, scatter, tuft, valleyWalls } from './kit.js'

const { sin, cos, PI, abs, hypot, floor, ceil } = Math
const TAU = PI * 2

// A point given beside something that stands at x, z and is turned by yaw, as Builder.at does.
const turnAt = (x, z, yaw, lx, lz) => [x + lx * cos(yaw) + lz * sin(yaw), z - lx * sin(yaw) + lz * cos(yaw)]

const LOOK = {
  wall: { colors: ['#8d8068', '#9c8e73', '#7d715c', '#a89a7c'], cap: '#4f9c36', rise: 6, first: 6.5 },
  arena: { side: '#5f6e58', top: '#b9bf9c', ring: '#6d8a5a', rim: '#6bffd2' },
  gate: { wall: '#85795f', cap: '#4f9c36', frame: '#c4bd98', trim: '#5d8a4c', slab: '#8f8a6a' },
}
const STONE = ['#b9b492', '#a7a382', '#cbc5a2']
const MOSS = ['#5aa53c', '#6dbb48', '#4a8f34']
const LEAF = ['#2f8f3e', '#3da548', '#277a36']
const LIGHT = ['#6cc84a', '#82d95a', '#58b440']
const BARK = ['#7a5a40', '#8a684a', '#694c36']
const BONE = '#fff1d6'
const JADE = '#35d6a0'

const cache = new Map()
const once = (key, make) => cache.get(key) ?? cache.set(key, make()).get(key)
const studded = (v, unit = STUD) => meshVox(v, { unit, uvScale: unit / STUD, shade: [0.66, 1.08] })

// --- Plants ---------------------------------------------------------------------
// A wide flat roof of leaves in several storeys.
const canopy = (seed, tones) => once(`c${seed}${tones[0]}`, () => {
  const v = new Vox(16, 6, 16)
  const lumps = [[8, 2.6, 8, 5.6], [4, 2, 5.6, 3.8], [11.7, 2.2, 4.8, 4], [10.4, 1.8, 12, 3.8], [4.3, 2.4, 11.7, 3.8], [8, 3.9, 7.2, 3.7]]
  lumps.forEach(([x, y, z, r], i) => {
    const j = sin(seed * 5 + i * 2.3) 
    v.ball(x + j, y, z - j, r, r * 0.42, r, tones[(i + seed) % 3], 3.2)
  })
  return studded(v, 1.18)
})
// A giant with buttress roots, lianas and a collar of ferns high up.
function giant(b, x, z, rand, s = 1, solid = true) {
  const h = (15 + rand() * 5) * s
  const w = 2.5 * s
  b.at(x, 0, z, rand() * TAU, () => {
    b.box(0, 0, 0, w, h * 0.55, w, BARK[0], { shade: 0.62 })
    b.box(0.2 * s, h * 0.5, 0, w * 0.8, h * 0.55, w * 0.8, BARK[1], { rz: 0.03 })
    if (solid) for (let i = 0; i < 6; i++) { // roots, where someone can see them
      const a = (i / 6) * TAU + rand() * 0.4
      const l = (2 + rand() * 1.3) * s
      for (const [d, hh] of [[0.5, 4.2], [1, 2.4], [1.55, 1.1]]) b.box(sin(a) * (w * 0.4 + d * l * 0.5), 0, cos(a) * (w * 0.4 + d * l * 0.5), 0.75 * s, hh * s, l * 0.62, BARK[i % 3], { yaw: a, shade: 0.65 })
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + rand()
      b.box(sin(a) * 2.6 * s, h * 0.9, cos(a) * 2.6 * s, 0.8 * s, 0.8 * s, 5.4 * s, BARK[2], { yaw: a, rx: -0.45, bottom: true })
      b.box(sin(a) * w * 0.55, h * (0.3 + i * 0.12), cos(a) * w * 0.55, 1.5 * s, 0.35, 1.4 * s, MOSS[i % 3], { yaw: a, bottom: true })
    }
    if (solid) for (let i = 0; i < 6; i++) liana(b, sin(i * 2.4) * (3 + rand() * 5) * s, h * 1.02, cos(i * 2.4) * (3 + rand() * 5) * s, h * (0.25 + rand() * 0.4), rand)
  })
  const seed = floor(rand() * 3)
  const tones = seed === 1 ? LIGHT : LEAF
  b.add(canopy(seed, tones), x, h * 0.95, z, floor(rand() * 4) * 1.571, s)
  if (solid) b.add(canopy((seed + 1) % 3, tones), x + rand() * 2 - 1, h * 0.95 + 4.2 * s, z + rand() * 2 - 1, 1.571, s * 0.6)
  if (solid) solidPole(x, 0, z, 2.3 * s, 9)
}
function liana(b, x, y, z, len, rand) {
  b.box(x, y - len, z, 0.16, len, 0.16, '#4d7d33', { stud: false })
  for (let k = 0.8, n = 0; k < len; k += 2.2) b.box(x + (n++ & 1 ? 0.2 : -0.2), y - k, z, 0.7, 0.55, 0.36, pick(LIGHT, rand), { stud: false, yaw: k })
  if (rand() < 0.4) b.box(x, y - len - 0.3, z, 0.6, 0.5, 0.6, pick(['#ff7eb6', '#ffb33c', '#c78aff'], rand), { stud: false, yaw: 0.6, bottom: true })
}
// One bent blade from the origin along +Z: up, over and down.
function blade(b, yaw, len, wide, y, color, lift = 0.75, tip = color, n = 3) {
  let py = y
  let d = 0
  for (let i = 0; i < n; i++) {
    const a = lift - i * (n > 2 ? 0.62 : 0.9)
    const l = len * (n > 2 ? [0.38, 0.36, 0.26][i] : 0.5)
    const w = wide * [0.75, 1, 0.55][i]
    b.box(sin(yaw) * (d + cos(a) * l * 0.5), py + sin(a) * l * 0.5, cos(yaw) * (d + cos(a) * l * 0.5), w, 0.12, l * 1.08, i === n - 1 ? tip : color, { yaw, rx: -a, stud: false, bottom: lift > 0.8 })
    d += cos(a) * l
    py += sin(a) * l
  }
}
function palm(b, x, z, rand, s = 1) {
  const n = 7
  const lean = 0.5 + rand() * 0.5
  const h = 1.25 * s
  b.at(x, 0, z, rand() * TAU, () => {
    let px = 0
    for (let i = 0; i < n; i++) {
      b.box(px, i * h, 0, (1.15 - i * 0.07) * s, h * 1.06, (1.15 - i * 0.07) * s, i & 1 ? '#b08a58' : '#9c7848', { rz: -lean * 0.24 })
      px += lean * 0.24 * h * (0.5 + i * 0.3)
    }
    b.at(px, n * h, 0, 0, () => {
      for (let i = 0; i < 9; i++) blade(b, (i / 9) * TAU, (4.6 + (i % 3) * 0.6) * s, 1.15 * s, -0.1, i & 1 ? LIGHT[0] : LIGHT[2], i % 3 ? 0.5 : 0.9, LIGHT[1])
      for (let i = 0; i < 4; i++) b.box(sin(i * 1.6) * 0.6 * s, -0.75 * s, cos(i * 1.6) * 0.6 * s, 0.6 * s, 0.6 * s, 0.6 * s, i & 1 ? '#8a5a34' : '#a06c3e', { stud: false, bottom: true })
    })
  })
  solidPole(x, 0, z, 0.7 * s, 5)
}
function fern(b, x, z, rand, s = 1, tones = LIGHT) {
  b.at(x, 0, z, rand() * TAU, () => {
    for (let i = 0; i < 7; i++) blade(b, (i / 7) * TAU, (1.7 + rand() * 0.7) * s, 0.5 * s, 0.05, tones[i % 3], i & 1 ? 0.95 : 0.7, tones[(i + 1) % 3], 2)
  })
}
// Broad leaves on stalks, sometimes with a tall flower.
function broadleaf(b, x, z, rand, s = 1, flower = null) {
  b.at(x, 0, z, rand() * TAU, () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rand() * 0.4
      const h = (1.1 + rand() * 1.2) * s
      const r = 0.95 * s
      b.box(sin(a) * r * 0.5, 0, cos(a) * r * 0.5, 0.14, h, 0.14, '#4d8f38', { stud: false, yaw: a, rx: 0.35 })
      b.box(sin(a) * r * 1.35, h - 0.1, cos(a) * r * 1.35, 1.15 * s, 0.14, 1.7 * s, LEAF[i % 3], { yaw: a, rx: 0.3, stud: false, bottom: true })
      b.box(sin(a) * r * 1.35, h - 0.02, cos(a) * r * 1.35, 0.14 * s, 0.14, 1.75 * s, '#8fe06a', { yaw: a, rx: 0.3, stud: false })
    }
    if (!flower) return
    b.box(0, 0, 0, 0.18, 2.5 * s, 0.18, '#4d8f38', { stud: false })
    for (let i = 0; i < 6; i++) blade(b, i * 1.047, 1.15 * s, 0.5 * s, 2.4 * s, flower, 0.9, '#fff0a0')
    b.box(0, 2.45 * s, 0, 0.4 * s, 0.7 * s, 0.4 * s, '#ffd84a', { stud: false })
  })
}

// --- Ruins ----------------------------------------------------------------------
function column(b, x, z, h, rand, fallen = false) {
  b.at(x, 0, z, rand() * TAU, () => {
    b.box(0, 0, 0, 2.2, 0.6, 2.2, STONE[1])
    if (fallen) {
      b.box(0, 0.5, 0, 1.4, 1.5, 1.4, STONE[0])
      for (let i = 0; i < 3; i++) b.box(2.4 + i * 1.6, 0, 0.5 + i * 0.4, 1.45, 1.35, 1.35, STONE[i % 3], { yaw: 0.15 * i, rz: 0.05 * i })
      b.box(3.8, 1.3, 0.8, 1.6, 0.25, 1.2, MOSS[0])
    } else {
      for (let y = 0.6, i = 0; y < h; y += 1.5, i++) b.box((i % 2) * 0.06, y, 0, 1.4, 1.52, 1.4, STONE[i % 3])
      b.box(0, h, 0, 2, 0.7, 2, STONE[2], { bottom: true })
      b.box(0.3, h + 0.65, 0.1, 1.5, 0.25, 1.7, MOSS[1])
      b.box(0.72, h * 0.4, 0.2, 0.2, h * 0.6, 0.5, MOSS[2], { stud: false })
      b.box(0, h * 0.5, 0.72, 0.6, 0.6, 0.1, JADE, { stud: false })
    }
  })
  solidPole(x, 0, z, 1, fallen ? 2 : h)
}
// A block with a face on it: the small cousin of the great idol.
function stele(b, x, z, yaw, h = 4) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 2.6, 0.5, 1.8, STONE[1])
    b.box(0, 0.4, 0, 2.1, h, 1.2, STONE[0], { rz: 0.04 })
    b.box(0, h + 0.2, 0, 2.5, 0.6, 1.5, STONE[2], { rz: 0.04, bottom: true })
    b.box(0, h + 0.75, 0, 1.9, 0.25, 1.3, MOSS[0])
    for (const s of [-1, 1]) b.box(s * 0.5, h * 0.62, 0.62, 0.55, 0.4, 0.1, '#2c3a30', { stud: false }).box(s * 0.5, h * 0.64, 0.64, 0.25, 0.22, 0.12, JADE, { stud: false, glow: true })
    b.box(0, h * 0.42, 0.7, 0.4, 0.9, 0.3, STONE[2], { stud: false })
    b.box(0, h * 0.26, 0.62, 1.3, 0.35, 0.1, '#2c3a30', { stud: false })
    for (let i = 0; i < 3; i++) b.box((i - 1) * 0.4, h * 0.28, 0.66, 0.24, 0.2, 0.1, '#e9e4c8', { stud: false })
  })
  solidBox(x, 0, z, 2.4, h, 1.5, yaw)
}
// Place 0: a face as big as a house, sunk to the chin, with a pool at its lips.
const idolFace = () => once('idol', () => {
  const D = '#26322b'
  const v = new Vox(21, 21, 12)
  v.box(2, 0, 0, 18, 17, 8, STONE[0]).box(1, 2, 1, 19, 14, 6, STONE[1]).box(3, 1, 9, 17, 15, 9, STONE[0])
  v.box(0, 4, 2, 1, 11, 5, STONE[2]).box(19, 4, 2, 20, 11, 5, STONE[2]).box(0, 4, 3, 1, 6, 6, JADE).box(19, 4, 3, 20, 6, 6, JADE) // ears with plugs
  v.box(2, 13, 9, 18, 14, 10, STONE[2]).box(8, 6, 10, 12, 13, 10, STONE[2]).box(8, 6, 11, 12, 7, 11, STONE[0]) // brow and nose
  for (const x of [4, 13]) v.box(x, 9, 9, x + 3, 12, 9, D).box(x, 9, 8, x + 3, 12, 8, D).box(x + 1, 10, 9, x + 2, 11, 9, null)
  v.box(5, 1, 9, 15, 4, 9, D).box(4, 5, 9, 16, 5, 10, STONE[2]).box(5, 1, 8, 15, 4, 8, D)
  for (const x of [5, 7, 9, 11, 13, 15]) v.box(x, 3, 9, x, 4, 9, '#efe9cd')
  for (const x of [3, 16]) v.box(x, 6, 10, x + 1, 7, 10, JADE) // cheek stones
  v.box(1, 16, 0, 19, 17, 10, STONE[1]).box(3, 18, 1, 17, 19, 9, STONE[0]).box(6, 20, 2, 14, 20, 8, STONE[2])
  for (let x = 2; x < 19; x += 4) v.box(x, 16, 11, x + 1, 17, 11, JADE)
  v.box(9, 18, 10, 11, 20, 10, '#e0b040')
  // Moss on every ledge, a crack across one cheek
  v.dye((x, y, z) => (v.at(x, y + 1, z) === 0 && y > 4 && (floor(x / 2) * 5 + z * 7) % 9 < 5 ? MOSS[floor(x / 2) % 3] : undefined))
  for (const [x, y] of [[17, 13], [16, 12], [17, 8], [16, 8], [15, 7], [15, 6]]) v.face(x, y, '#5d6a52')
  return studded(v, 0.62)
})
function idol(b, x, z, yaw, rand) {
  b.add(idolFace(), x, -0.7, z, yaw)
  b.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      b.box(s * 2.5, 5.6, 1.9, 1.3, 1.3, 0.2, '#6bffd2', { glow: true, stud: false })
      b.box(s * 7.4, 0, 0.5, 2.4, 2.2, 2.6, STONE[1], { yaw: s * 0.3 }).box(s * 7.3, 2.1, 0.5, 2.2, 0.35, 2.4, MOSS[1], { yaw: s * 0.3 })
      b.box(s * 9.4, 0, 2.4, 1.8, 1.1, 1.8, STONE[0], { yaw: s * 0.7 })
    }
    for (let i = 0; i < 11; i++) liana(b, -6 + i * 1.2, 11.6 - (i % 3) * 0.5, 2.9 + (i % 2) * 0.7, 2.5 + (abs(i - 5) / 5) * 6 * (0.6 + rand() * 0.4), rand)
    for (let i = 0; i < 5; i++) fern(b, -4 + i * 2, 0.4 - (i % 2), rand, 0.9)
  })
  solidBox(x, 0, z, 12.6, 12, 7, yaw)
}

// Place 1: the skeleton of something the size of a street, half dug out.
function fossil(b, x, z, yaw) {
  const bone = (px, py, pz, w, h, d, o = {}) => b.box(px, py, pz, w, h, d, o.c ?? BONE, { stud: false, bottom: true, shade: 0.78, ...o })
  b.at(x, 0, z, yaw, () => {
    // The spine arches from the pelvis to the skull; the ribs stand in the sand.
    const spine = (t) => [0, 3.6 + sin(t * PI) * 2.2 + t * 1.3, -4 + t * 9]
    for (let i = 0; i <= 10; i++) {
      const [px, py, pz] = spine(i / 10)
      bone(px, py, pz, 1.05, 0.9, 0.72)
      bone(px, py + 0.75, pz, 0.32, 0.9 + sin((i / 10) * PI) * 0.7, 0.45)
    }
    for (let i = 1; i < 8; i++) {
      const [, py, pz] = spine(i / 10)
      const w = 2.1 + sin(((i + 1) / 9) * PI) * 1.1
      for (const s of [-1, 1]) {
        bone(s * w * 0.5, py - 0.1, pz, w * 0.95, 0.42, 0.5, { rz: -s * 0.28 })
        bone(s * w, py * 0.42, pz, 0.44, py * 0.6, 0.5, { rz: s * 0.1 })
        bone(s * (w - 0.35), 0, pz, 0.42, py * 0.5, 0.48, { rz: -s * 0.22, c: '#f0dfbc' })
      }
    }
    for (const s of [-1, 1]) { // hips, legs and three-toed feet
      bone(s * 0.9, 3.2, -4.3, 0.7, 2.4, 2.6)
      bone(s * 1.9, 2, -3.4, 0.85, 2.6, 0.95, { rx: 0.5 })
      bone(s * 1.9, 0.3, -3.5, 0.65, 2.2, 0.7, { rx: -0.35 })
      for (const k of [-1, 0, 1]) bone(s * 1.9 + k * 0.55, 0, -2.5 + (k ? 0 : 0.3), 0.36, 0.36, 1.5, { yaw: k * 0.3 })
      bone(s * 1.3, 3.2, 4.2, 0.35, 1.6, 0.35, { rx: -0.5 })
      bone(s * 1.3, 2.7, 4.9, 0.28, 0.3, 1.2, { rx: 0.2 })
    }
    for (let i = 0; i < 11; i++) { // tail, sinking into the ground
      const t = i / 10
      bone(sin(t * 2.4) * 1.8, 3.9 * (1 - t) ** 1.3, -5 - t * 7, 0.95 - t * 0.6, 0.85 - t * 0.5, 0.62, { yaw: -t * 0.4 })
    }
    for (let i = 0; i < 4; i++) bone(0, 5 + i * 0.75, 5.2 + i * 0.55, 0.95, 0.85, 0.7, { rx: -0.6 })
    // The skull
    b.at(0, 7.6, 7.4, 0, () => {
      bone(0, 0, 0, 3, 2.5, 2.4)
      bone(0, 0.25, 2.5, 2.4, 1.6, 3.4)
      bone(0, 1.75, 2.1, 1.5, 0.5, 3.4, { c: '#f0dfbc' })
      for (const s of [-1, 1]) {
        bone(s * 1.48, 1, 0.45, 0.16, 1, 1, { c: '#3a2a22' })
        bone(s * 1.18, 0.95, 2, 0.16, 0.6, 1.1, { c: '#3a2a22' })
        bone(s * 0.55, 1.3, 4.18, 0.4, 0.35, 0.1, { c: '#3a2a22' })
        bone(s * 1.1, 2.3, 0.7, 0.9, 0.5, 1.4)
        for (let i = 0; i < 5; i++) bone(s * 1.05, -0.3 - (i % 2) * 0.2, 1.4 + i * 0.62, 0.28, 0.65 + (i % 2) * 0.2, 0.34, { c: '#ffffff' })
        bone(s * 1.05, -1.95, 1.9, 0.5, 0.7, 4, { rx: 0.22 })
        bone(s * 1.2, -1.2, 0, 0.5, 1.6, 0.8)
        for (let i = 0; i < 4; i++) bone(s * 1.05, -1.4 - i * 0.16, 1.5 + i * 0.65, 0.26, 0.5, 0.3, { c: '#ffffff' })
      }
      bone(0, -2.45, 3.7, 2.2, 0.7, 0.7)
      for (const k of [-0.6, 0, 0.6]) bone(k, -0.25, 4.05, 0.3, 0.55, 0.3, { c: '#ffffff' })
    })
  })
  for (const s of [-1, 1]) {
    const [px, pz] = turnAt(x, z, yaw, s * 1.9, -3.2)
    solidPole(px, 0, pz, 0.6, 4)
  }
}
// The dig around it: sand, a low bank of earth, planks, a ladder tower and tools.
function dig(b, x, z, rand) {
  b.poly(0.03, blob(x, z, 11.5, 10.5, 18, 0.7), '#c99a5e')
  b.poly(0.05, blob(x, z, 9.8, 8.8, 16, 0.6), '#e2bd80')
  b.poly(0.07, blob(x + 1, z + 0.5, 6.4, 6, 12, 0.5), '#eccf98')
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    if (a > 3.5 && a < 5.3) continue // open toward the path
    b.box(x + sin(a) * 11.2, -0.1, z + cos(a) * 10.4, 3, 0.6 + (i % 3) * 0.35, 1.7, i & 1 ? '#a87a48' : '#96693c', { yaw: a })
  }
  for (const [dx, dz, w] of [[-7.5, 5.5, 0.4], [-8, -4, -0.3]]) { // finds on crates
    b.at(x + dx, 0, z + dz, w, () => {
      b.box(0, 0, 0, 1.6, 1.2, 1.6, '#a8743e').box(0, 0.35, 0, 1.7, 0.2, 1.7, '#7a5230', { stud: false })
      b.box(0, 1.2, 0, 0.9, 0.6, 0.8, BONE, { stud: false, yaw: 0.5 }).box(0.1, 1.35, 0.42, 0.22, 0.22, 0.1, '#3a2a22', { stud: false })
      b.box(1.5, 0, 0.5, 0.9, 0.7, 0.9, '#96683a', { yaw: 0.4 })
    })
    solidBox(x + dx, 0, z + dz, 1.8, 1.3, 1.8, w)
  }
  b.at(x + 5.4, 0, z - 6.4, 0.5, () => { // the lookout
    for (const [px, pz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) b.box(px, 0, pz, 0.35, 6.6, 0.35, '#8a5e38', { stud: false })
    b.box(0, 4, 0, 3.4, 0.35, 3.4, '#a8743e', { bottom: true }).box(0, 6.6, 0, 4, 0.4, 4, '#d9503c', { bottom: true }).box(0, 7, 0, 2.6, 0.4, 2.6, '#f0e2c0')
    for (let i = 0; i < 7; i++) b.box(0, 0.4 + i * 0.55, 1.5, 1, 0.14, 0.16, '#7a5230', { stud: false, bottom: true })
  })
  solidBox(x + 5.4, 0, z - 6.4, 3, 7, 3, 0.5)
  for (let i = 0; i < 9; i++) b.box(x - 3 + rand() * 9, 0, z - 6 + rand() * 12, 0.7, 0.3, 0.3, BONE, { stud: false, yaw: rand() * 3 })
}

// Place 2: a stepped pyramid with a stair to its temple. Returns where its fires burn.
function pyramid(b, x, z, yaw, rand) {
  const H = 2.05
  const W = [18, 15.2, 12.4, 9.6, 7]
  const at = (lx, lz) => turnAt(x, z, yaw, lx, lz)
  b.at(x, 0, z, yaw, () => {
    W.forEach((w, i) => {
      b.box(0, i * H, 0, w, H, w, STONE[i % 3], { shade: 0.7 })
      b.box(0, i * H + H - 0.42, 0, w + 0.5, 0.45, w + 0.5, STONE[(i + 2) % 3], { bottom: true })
      for (let k = 0; k < 4; k++) { // moss spilling over the edges, carved squares
        const s = (rand() - 0.5) * (w - 3)
        const [mx, mz] = k & 1 ? [k > 1 ? w / 2 : -w / 2, s] : [s, k > 1 ? w / 2 : -w / 2]
        b.box(mx, i * H + H - 0.2, mz, 2.4, 0.4, 2.4, MOSS[(i + k) % 3])
        b.box(mx * 1.02, i * H + 0.2, mz * 1.02, k & 1 ? 0.3 : 1.1, H - 0.5, k & 1 ? 1.1 : 0.3, MOSS[k % 3], { stud: false })
      }
      if (i < 4) for (let q = -1; q < 2; q += 2) for (const e of [0.62, 0.86]) b.box(q * w * 0.5 * e, i * H + 0.55, w / 2 + 0.02, 0.9, 0.8, 0.16, i & 1 ? '#c95a3c' : JADE, { stud: false })
    })
    // The stair and its two stone serpents
    const top = 5 * H
    const n = 22
    for (let i = 0; i < n; i++) b.box(0, 0, 12.6 - i * 0.44, 4, (top / n) * (i + 1), 0.46, i & 1 ? STONE[2] : STONE[0], { shade: 0.9 })
    for (const s of [-1, 1]) {
      for (let i = 0; i < 11; i++) b.box(s * 2.5, 0, 12.4 - i * 0.88, 0.95, (top / 11) * (i + 1) + 0.35, 0.92, i & 1 ? '#7d8a68' : STONE[1])
      b.box(s * 2.5, 0, 13.6, 1.5, 1.7, 2, '#5fae7c').box(s * 2.5, 0.1, 14.7, 1.3, 0.6, 0.8, '#5fae7c').box(s * 2.5, 0.75, 14.5, 1.1, 0.25, 0.8, '#d9485e', { stud: false })
      for (const e of [-1, 1]) b.box(s * 2.5 + e * 0.6, 1.2, 14.3, 0.35, 0.4, 0.4, '#ffd84a', { stud: false, glow: true })
      b.box(s * 2.5, 1.7, 13.4, 1.9, 0.5, 0.7, '#e0b040')
    }
    // The temple
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * 2, top, sz * 1.7, 1, 3.2, 1, STONE[1])
    b.box(0, top, -1.9, 4.4, 3.2, 0.7, STONE[0])
    b.box(0, top + 3.2, 0, 6.2, 0.8, 5.4, '#c95a3c', { bottom: true }).box(0, top + 4, 0, 5, 1.2, 4.2, STONE[2]).box(0, top + 5.2, 0, 3.4, 1, 1.4, STONE[0]).box(0, top + 6.2, 0, 2, 0.9, 1, '#e0b040')
    b.box(0, top, -0.2, 1.5, 0.9, 1.5, STONE[2])
    b.cyl(0, top + 1.1, -0.2, 0.15, 0.7, 0.8, JADE, { seg: 6, glow: true }).cyl(0, top + 1.9, -0.2, 0.7, 0.05, 0.8, '#6bffd2', { seg: 6, glow: true })
  })
  for (const [i, w] of W.entries()) solidBox(x, 0, z, w, (i + 1) * H, w, yaw)
  const block = (lx, lz, w, h, d) => {
    const [px, pz] = at(lx, lz)
    solidBox(px, 0, pz, w, h, d, yaw)
  }
  for (let i = 0; i < 22; i++) block(0, 12.6 - i * 0.44, 4, ((5 * H) / 22) * (i + 1), 0.46)
  block(0, -1.9, 4.4, 5 * H + 3, 0.7)
  for (const s of [-1, 1]) {
    block(s * 2.5, 13.8, 1.5, 2, 2.4)
    for (const k of [-1, 1]) block(s * 2, k * 1.7, 1, 5 * H + 3, 1)
  }
  return [-1, 1].map((s) => at(s * 5, 11.4))
}
function brazier(b, x, z, y = 0) {
  b.cyl(x, y, z, 0.7, 0.4, 0.5, STONE[1], { seg: 6 }).cyl(x, y + 0.5, z, 0.3, 0.3, 1.2, STONE[0], { seg: 6 }).cyl(x, y + 1.7, z, 0.4, 0.95, 0.6, STONE[2], { seg: 8, top: '#ff9a2e' })
  if (!y) solidPole(x, 0, z, 0.6, 2)
  return { x, y: y + 2.4, z }
}

// --- Water ----------------------------------------------------------------------
const blob = (x, z, rx, rz, n = 12, wob = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU
  const k = 1 + (sin(a * 3 + x) * wob) / rx
  return [x + sin(a) * rx * k, z + cos(a) * rz * k]
})
// The stream comes in by a fall on one side, keeps to the path for a while and leaves again.
const STREAM = [[-49, 24], [-40, 24.5], [-31, 24.5], [-21, 23], [-12.5, 19.5], [-7.4, 13.5], [-6.4, 6], [-6, -2], [-6.4, -10], [-6, -19], [-7.4, -28], [-13, -36], [-23, -37], [-35, -36], [-50, -38]]
function stream(b, water, rand, detail) {
  const side = STREAM.map(([x, z], i) => { // banks: a little across the flow at each bend
    const [ax, az] = STREAM[Math.max(0, i - 1)]
    const [bx, bz] = STREAM[Math.min(STREAM.length - 1, i + 1)]
    const l = hypot(bx - ax, bz - az)
    return [x, z, (bz - az) / l, -(bx - ax) / l]
  })
  const strip = (into, y, w, color, o) => {
    for (let i = 0; i < side.length - 1; i++) {
      const [ax, az, ux, uz] = side[i]
      const [bx, bz, vx, vz] = side[i + 1]
      const quad = [[ax - ux * w, az - uz * w], [bx - vx * w, bz - vz * w], [bx + vx * w, bz + vz * w], [ax + ux * w, az + uz * w]]
      into.poly(y, quad, color, o)
    }
  }
  strip(b, 0.025, 2.9, '#a98a58', {})
  strip(b, 0.04, 2.2, '#3f8f9c', { stud: false })
  strip(water, 0.12, 2.15, '#7fe6e0', {})
  for (let i = 0; i < side.length - 1; i++) for (let k = 0; k < 4; k++) {
    const t = (k + rand() * 0.6) / 4
    const x = side[i][0] + (side[i + 1][0] - side[i][0]) * t
    const z = side[i][1] + (side[i + 1][1] - side[i][1]) * t
    const s = k & 1 ? 1 : -1
    const px = x + side[i][2] * 2.6 * s
    const pz = z + side[i][3] * 2.6 * s
    b.box(px, -0.1, pz, 1 + rand() * 0.8, 0.35 + rand() * 0.3, 0.8 + rand() * 0.5, STONE[(i + k) % 3], { yaw: rand() * 3 })
    if (rand() < 0.3 * detail) fern(b, px + side[i][2] * s * 0.8, pz + side[i][3] * s * 0.8, rand, 0.7)
    if (rand() < 0.22) b.cyl(x, 0.12, z, 0.6, 0.55, 0.08, '#4fae45', { seg: 8 }).box(x + 0.1, 0.2, z, 0.35, 0.25, 0.35, '#ff9ad0', { stud: false, yaw: 0.6 })
  }
  // Flat stones to cross on
  for (const [x, z] of [[-6.2, 1.6], [-10, 17.4], [-10.4, -32.3]]) for (let k = -1; k < 2; k++) b.cyl(x + k * 1.5, 0.02, z + (k ? 0.3 : -0.2), 0.62, 0.55, 0.2, STONE[k + 1], { seg: 7 })
}
function falls(b, x, z, h, w) {
  b.box(x - 2.4, 0, z, 4, h + 1.4, w * 1.1 + 5, LOOK.wall.colors[2]).box(x - 2.2, h + 1.2, z, 4.6, 0.8, w * 1.1 + 6, LOOK.wall.cap)
  for (const s of [-1, 1]) b.box(x, 0, z + s * (w * 0.55 + 1.3), 2.4, h * (s > 0 ? 0.8 : 0.62), 2.4, LOOK.wall.colors[1]).box(x, h * (s > 0 ? 0.8 : 0.62), z + s * (w * 0.55 + 1.3), 2.8, 0.6, 2.8, MOSS[0])
  for (let i = 0; i < w; i++) b.box(x + (i % 2) * 0.16, 0, z + (i - (w - 1) / 2) * 1.1, 0.9, h + 0.8, 1.12, ['#b9f5ee', '#9cece6', '#aaf1ea'][i % 3], { stud: false, glow: true })
  for (let i = 0; i < 6; i++) b.box(x + 1.1 + (i % 2) * 0.7, 0, z - w / 2 + i * (w / 5), 1.2, 0.5 + (i % 2) * 0.35, 1.2, '#ffffff', { stud: false, glow: true, yaw: i })
}

// --- The arena floor and pillars --------------------------------------------------
// A calendar stone: a ring of signs, and in the middle the footprint of its king.
function kingsMark(b, x, z, r) {
  const flat = { stud: false }
  b.ring(x, 0.256, z, 11.4, 15.8, '#8fa37c', { seg: 40 })
  b.ring(x, 0.26, z, 11.4, 11.9, '#e0b040', { seg: 40 })
  b.ring(x, 0.26, z, 15.3, 15.8, '#e0b040', { seg: 40 })
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU
    const at = (d, s) => [x + sin(a) * d + cos(a) * s, z + cos(a) * d - sin(a) * s]
    const tile = (d, s, w, l, c) => b.poly(0.268, [at(d - l, s - w), at(d, s - w), at(d, s + w), at(d - l, s + w)].reverse(), c, flat)
    tile(15, 0, 1.25, 2.9, i % 5 === 0 ? '#3fae82' : i & 1 ? '#b9bf9c' : '#a7b08c')
    b.poly(0.275, [at(14.4, -0.7), at(12.7, 0), at(14.4, 0.7)].reverse(), i & 1 ? '#c95a3c' : '#5d7a52', flat)
    const [cx, cz] = at(13.9, 0)
    if (i & 1) b.ring(cx, 0.28, cz, 0, 0.35, '#efe9cd', { seg: 8 })
  }
  // Three toes with claws, and a heel
  const pad3 = (px, pz, w, l, yaw, c, y) => b.poly(y, Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * TAU
    const u = sin(t) * w
    const v = cos(t) * l
    return [x + px + u * cos(yaw) + v * sin(yaw), z + pz - u * sin(yaw) + v * cos(yaw)]
  }), c, flat)
  for (const [grow, c, y] of [[0.5, '#e0b040', 0.262], [0, '#5d7a52', 0.27]]) {
    pad3(0, 3.2, 3 + grow, 3.4 + grow, 0, c, y)
    pad3(0, -3.4, 1.55 + grow, 4.4 + grow, 0, c, y + 0.002)
    for (const s of [-1, 1]) pad3(s * 4, -1.6, 1.4 + grow, 4 + grow, s * -0.62, c, y + 0.003)
  }
  for (const [px, pz, a] of [[0, -8.6, 0], [-7, -5.8, 0.62], [7, -5.8, -0.62]]) pad3(px, pz, 0.6, 1.3, a, '#efe9cd', 0.28)
  for (let i = 0; i < 12; i++) { // the ring of broken stones around it
    const a = (i / 12) * TAU
    if (cos(a) > 0.7 || cos(a) < -0.7) continue
    b.box(x + sin(a) * (r + 3), 0, z + cos(a) * (r + 3), 2.4, 2 + (i % 3) * 1.4, 1.8, STONE[i % 3], { yaw: a, rx: (i % 3) * 0.05 }).box(x + sin(a) * (r + 3), 1.9 + (i % 3) * 1.4, z + cos(a) * (r + 3), 2.6, 0.35, 2, MOSS[i % 3], { yaw: a })
  }
}
// A totem of three heads: ape, serpent, king.
function totem(b, x, z, side) {
  b.box(x, 0, z, 5.4, 1.6, 5.4, STONE[1])
  b.box(x, 1.5, z, 4.8, 0.4, 4.8, MOSS[0])
  const head = (y, w, h, c, eye) => {
    b.box(x, y, z, w, h, w, c, { shade: 0.7 })
    b.box(x, y + h - 0.9, z + 0.25, w + 0.5, 0.9, w, STONE[2], { bottom: true })
    for (const s of [-1, 1]) {
      b.box(x + s * w * 0.24, y + h * 0.48, z + w / 2, 0.95, 0.95, 0.2, '#26322b', { stud: false }).box(x + s * w * 0.24, y + h * 0.52, z + w / 2 + 0.06, 0.5, 0.5, 0.2, eye, { stud: false, glow: true })
      b.box(x + s * (w / 2 + 0.3), y + h * 0.4, z, 0.7, h * 0.4, 1.6, STONE[0])
    }
    b.box(x, y + h * 0.3, z + w / 2 + 0.2, w * 0.28, h * 0.32, 0.7, STONE[2])
    b.box(x, y + 0.35, z + w / 2, w * 0.7, 0.8, 0.2, '#26322b', { stud: false })
    for (let i = -2; i < 3; i++) b.box(x + i * w * 0.13, y + 0.7, z + w / 2 + 0.08, w * 0.08, 0.45, 0.2, '#efe9cd', { stud: false })
  }
  head(1.9, 4.2, 4.8, STONE[0], '#ffd84a')
  head(6.7, 3.8, 4.6, '#6fae84', '#6bffd2')
  head(11.3, 3.4, 4.4, '#c9774c', '#ff8a3c')
  b.box(x, 15.7, z, 4.6, 0.7, 4.6, STONE[1], { bottom: true })
  for (let i = 0; i < 5; i++) b.box(x + (i - 2) * 0.85, 16.3, z, 0.6, 1.6 + (2 - abs(i - 2)) * 0.8, 0.5, ['#e23b4a', '#ff8a3c', JADE][i % 3], { stud: false, rz: -(i - 2) * 0.16 })
  for (let i = 0; i < 6; i++) b.box(x - side * 2.2, 2 + i * 2.2, z + (i & 1 ? 0.8 : -0.7), 0.4, 2.3, 0.9, MOSS[i % 3], { stud: false })
}

const EAST = [[34, 66], [48, 40], [49.5, 14], [52, -4], [51, -30], [53.5, -48], [52, -70], [34, -96], [20, -105]]
export async function build(detail) {
  const L = WILD.jungle
  const rand = mulberry32(77)
  const b = new Builder()
  const small = new Builder(88) // undergrowth: too small to need a shadow
  const water = new Builder(200)
  const { home, places } = L
  ground(b, -60, -120, 60, 72, '#86cc58', '#74bd4a')
  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-48, 40], [-50, 6], [-50, -32], [-43, -66], [-32, -96], [-20, -105]], EAST)
  await nextFrame()
  arena(b, 'jungle', LOOK, kingsMark)
  gateway(b, 'jungle', LOOK, totem)
  const prev = backArch(b, 'jungle', LOOK)
  await nextFrame()

  // --- Trodden earth down the middle, the stream beside it ---
  for (let i = 0; i < 15; i++) b.poly(0.012 + (i % 2) * 0.004, blob(sin(i * 0.8) * 1.6 + 0.8, 52 - i * 7.6, 3.9, 5.4, 12, 0.5), i & 1 ? '#c9a468' : '#c39c60')
  stream(b, water, rand, detail)
  falls(b, -46.2, 24, 11, 6)
  await nextFrame()

  // --- Landmarks ---
  const [face, pit, tower] = places
  water.poly(0.1, blob(face.x + 0.5, face.z + 0.5, 6.8, 6, 14, 0.6), '#7fe6e0')
  b.poly(0.03, blob(face.x + 0.5, face.z + 0.5, 7.4, 6.6, 14, 0.6), '#4a9a94', { stud: false })
  idol(b, face.x - 5.4, face.z - 1.8, 1.25, rand)
  stele(b, face.x + 5.5, face.z - 7.6, 0.7, 3.6)
  for (const [dx, dz, h] of [[10.5, 1.5, 5], [-5, 8.6, 6.4]]) column(b, face.x + dx, face.z + dz, h, rand)
  await nextFrame()
  dig(b, pit.x + 1, pit.z, rand)
  fossil(b, pit.x + 1.6, pit.z - 1.8, 0.62)
  await nextFrame()
  const fires = pyramid(b, tower.x + 6.5, tower.z - 6, -0.62, rand)
  const torches = [...fires.map(([x, z]) => brazier(b, x, z)), ...[[-11, -51.5], [11, -51.5]].map(([x, z]) => brazier(b, x, z)), ...[[-14.5, -101.5], [14.5, -101.5]].map(([x, z]) => brazier(b, x, z))]
  await nextFrame()

  // --- Giants along the sides, more of them up on the cliffs ---
  for (const [x, z, s] of [[-42, 46, 1], [-44, -9, 1.1], [-41, -26, 0.95], [-41, -60, 1], [42, 28, 1.05], [44, -27, 0.85], [27, 58, 0.8], [-28, 60, 0.85]]) giant(b, x, z, rand, s)
  await nextFrame()
  for (const [x, z, s] of [[-60, 34, 1.5], [-62, -4, 1.6], [-60, -48, 1.5], [62, 20, 1.5], [66, -18, 1.6], [66, -76, 1.5], [-46, -92, 1.4], [44, -98, 1.4]]) giant(b, x, z, rand, s, false)
  await nextFrame()
  for (const [x, z, s] of [[-33, 41, 1], [-22, 36, 0.9], [27, 35, 1.05], [38, 44, 1], [-33, -14, 1], [26, 9, 0.9], [-24, -14, 0.85], [27, -28, 1], [-30, -43, 1], [20, -56, 0.95], [-21, -58, 0.9], [31, 14, 0.95]]) palm(b, x, z, rand, s)
  await nextFrame()

  // --- Ruins ---
  for (const [x, z, h, f] of [[-13, 40, 4.5], [13, 41, 5.6], [13.5, 34, 4, true], [-23, 9.5, 5], [27, -13, 4, true], [-28, -23, 6], [15, -28, 5], [-15, -43, 5.5], [15.5, -40, 4, true], [31, 21, 6.2]]) column(b, x, z, h, rand, f)
  for (const [x, z, a, h] of [[-12, -57, 0.35, 4.4], [12.5, -57, -0.35, 4.4], [18, 17, -0.8, 3.6], [-21, -9, 0.9, 3.8]]) stele(b, x, z, a, h)
  for (const [x, z, s] of [[34, 34, 1.3], [-44, 33, 1.4], [44, 8, 1.3], [-45, -46, 1.6], [25, -64, 1.2], [-30, -70, 1.4]]) rock(b, x, z, rand, s, [LOOK.wall.colors[0], LOOK.wall.colors[1], '#4f9c36'])

  // --- Curtains of lianas down the cliffs ---
  for (let i = 0; i < 30 * detail; i++) {
    const s = i & 1 ? 1 : -1
    const z = 50 - rand() * 108
    const x = s * (z > 40 ? 45.5 : 48.6)
    if (abs(z - 24) < 7 && s < 0) continue
    liana(small, x + rand() * s, 7 + rand() * 6, z, 3 + rand() * 5, rand)
  }
  await nextFrame()

  // --- Undergrowth ---
  scatter('jungle', rand, ceil(36 * detail), 1, (x, z) => fern(small, x, z, rand, 0.8 + rand() * 0.8, rand() < 0.5 ? LIGHT : LEAF))
  scatter('jungle', rand, ceil(28 * detail), 1.2, (x, z, i) => broadleaf(small, x, z, rand, 0.8 + rand() * 0.6, i % 3 ? null : pick(['#ff5f7a', '#ff9a3c', '#c078ff'], rand)))
  await nextFrame()
  scatter('jungle', rand, ceil(60 * detail), 0.3, (x, z) => tuft(small, x, z, rand, '#4f9f38'))
  scatter('jungle', rand, ceil(22 * detail), 0.6, (x, z) => b.box(x, 0, z, 0.8 + rand() * 0.8, 0.3 + rand() * 0.4, 0.8 + rand() * 0.6, pick(STONE, rand), { yaw: rand() * 3 }))

  pad(b, home.x, home.z, PI, 3.4, 'jungle', true)
  const group = b.finish()
  group.add(small.finish({ castShadow: false }))
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  const door = createDoor('jungle', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    torches,
    motes: '#f4ffb0',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('jungle'),
    // Leaves let go of the canopy; motes of light float where the sun comes through.
    air(particles, x, z, SPRITE) {
      const r = Math.random
      if (r() < 0.55) particles.spawn(x, 5 + r() * 6, z, 0.5 + r() * 0.5, -0.9 - r() * 0.5, r() - 0.5, 6, 0.26, 0.22, r() < 0.5 ? '#7ed957' : r() < 0.6 ? '#c9e05a' : '#ffb84a', SPRITE.leaf, 0, 0, 0, 1.6)
      else particles.spawn(x, 0.5 + r() * 4, z, 0.2, 0.15, 0.15, 4.5, 0.08, 0.15, '#f4ffb0', SPRITE.dot, 0.8)
    },
  }
}
