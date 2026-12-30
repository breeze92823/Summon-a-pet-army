// One camp: fence, gate, pen, drum platform and signs, in the look of its level. Local space:
// +Z is the front (toward the plaza). Also the drum models, one per drum level.
import { HUB, PLOT } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { solidBox, solidPole } from '../physics.js'

// One look per camp level (balance.js PLOTS), each borrowing from the world it opens in.
const LOOKS = [
  { post: '#8a5733', rail: '#a56d3f', cap: '#6b3f25', sand: '#dcc79c', base: '#7b4a2c', flag: '#d9534a' },
  { post: '#a4abb8', rail: '#8a93a3', cap: '#c9ced8', sand: '#e0d2ae', base: '#7d8696', flag: '#e0954a' },
  { post: '#3c4354', rail: '#555e73', cap: '#2b303d', sand: '#d6c8a4', base: '#434b5e', lamp: '#ffcf6a', flag: '#8a5fd0' },
  { post: '#d5efff', rail: '#a9d8f5', cap: '#ffffff', sand: '#e6ecf2', base: '#8fc4ea', gem: '#6fe0ff', flag: '#4a9be8' },
  { post: '#e9dcf6', rail: '#8a5ac0', cap: '#b04ae0', sand: '#cfc0de', base: '#5a3f86', lamp: '#9dffd8', shroom: true, flag: '#b04ae0' },
  { post: '#ff8f7a', rail: '#ffc2a0', cap: '#fff0e0', sand: '#f3e3bb', base: '#3f8fb0', gem: '#7ff0ff', flag: '#36a4ea' },
  { post: '#3a2f36', rail: '#5a4448', cap: '#241c22', sand: '#8a7068', base: '#40343a', lamp: '#ff7a2a', gem: '#ff9a3c', flag: '#e2604a' },
  { post: '#a89a70', rail: '#7f8f5a', cap: '#4f9447', sand: '#d2c290', base: '#6f7a4c', lamp: '#b6ff6a', flag: '#3f9f57' },
  { post: '#ffffff', rail: '#d8ecff', cap: '#ffe27a', sand: '#f4f8ff', base: '#a8cdf0', gem: '#ffd84a', flag: '#e6c23a' },
  { post: '#2a2f66', rail: '#e0a832', cap: '#ffd35a', sand: '#f0dfb4', base: '#343a7d', gem: '#c77bff', lamp: '#ffe08a', flag: '#c77bff' },
]
const P = PLOT.pen

export function buildPlot(level, own, open) {
  const L = LOOKS[Math.min(level, LOOKS.length - 1)]
  const b = new Builder(400)
  const W = HUB.plotHalfW
  const D = HUB.plotHalfD
  // Border and floor
  const edge = own ? '#62ffa0' : '#ffa468'
  for (const [x, z, w, d] of [[0, D, W * 2 + 0.8, 0.8], [0, -D, W * 2 + 0.8, 0.8], [W, 0, 0.8, D * 2], [-W, 0, 0.8, D * 2]]) b.box(x, 0, z, w, 0.32, d, edge, { stud: false, shade: 1 })
  b.poly(0.05, rect(P.x0, P.z0, P.x1, P.z1), L.sand, { stud: false })
  for (let i = 0; i < 7; i++) b.poly(0.07, rect(P.x0 + 2 + i * 3.2, P.z0 + 3 + ((i * 5) % 13), P.x0 + 3.2 + i * 3.2, P.z0 + 4 + ((i * 5) % 13)), '#c9b283', { stud: false })

  // Fence with a gate in the middle of the front
  const post = (x, z, big = false) => {
    const s = big ? 1.1 : 0.62
    const h = big ? 2.7 : 1.75
    b.box(x, 0, z, s, h, s, L.post, { shade: 0.72 })
    b.box(x, h, z, s + 0.2, 0.22, s + 0.2, L.cap, { stud: false, bottom: true })
    if (L.lamp && (big || (x + z) % 6 < 2)) {
      b.box(x, h + 0.2, z, 0.42, 0.55, 0.42, L.lamp, { glow: true, stud: false })
      b.box(x, h + 0.75, z, 0.62, 0.16, 0.62, L.cap, { stud: false })
    }
    if (L.shroom && big) b.box(x, h + 0.2, z, 1.9, 0.6, 1.9, L.cap, { stud: false, bottom: true })
    if (L.gem) b.cyl(x, h + (L.lamp ? 0.9 : 0.2), z, 0.26, 0.02, big ? 1 : 0.6, L.gem, { seg: 5, glow: true })
  }
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    for (const y of [0.42, 1.08]) b.box((x0 + x1) / 2, y, (z0 + z1) / 2, 0.22, 0.32, len, L.rail, { yaw, bottom: true })
  }
  const run = (x0, z0, x1, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.1)
    for (let i = 0; i <= n; i++) post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)
    rail(x0, z0, x1, z1)
  }
  run(P.x0, P.z0, P.x1, P.z0)
  run(P.x0, P.z0, P.x0, P.z1)
  run(P.x1, P.z0, P.x1, P.z1)
  run(P.x0, P.z1, -2.6, P.z1)
  run(2.6, P.z1, P.x1, P.z1)
  post(-2.4, P.z1, true)
  post(2.4, P.z1, true)
  // Gate leaves, standing open
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(s * 2.1, 0.25 + i * 0.5, P.z1 - 1.1, 0.16, 0.34, 1.9, L.rail, { yaw: s * 0.18, bottom: true })
  if (level >= 3) {
    b.box(0, 3.3, P.z1, 6, 0.6, 0.7, L.cap, { bottom: true })
    b.cyl(0, 3.9, P.z1, 0.5, 0.05, 1.1, L.gem ?? L.lamp, { seg: 6, glow: true })
  }

  // Hay, water trough, corner flags
  for (const [x, z, y, r] of [[P.x0 + 2, P.z0 + 2, 0, 0.1], [P.x0 + 4.2, P.z0 + 1.9, 0, -0.1], [P.x0 + 2.8, P.z0 + 2, 1, 0.3]]) {
    b.box(x, y, z, 2, 1, 1.4, '#f0dc7c', { yaw: r })
    b.box(x, y, z, 0.24, 1.04, 1.46, '#c98a4c', { yaw: r, stud: false })
  }
  b.box(P.x1 - 2, 0, P.z0 + 3.4, 2, 0.85, 4.4, L.base)
  b.box(P.x1 - 2, 0.6, P.z0 + 3.4, 1.5, 0.3, 3.9, '#7fd0ff', { stud: false })
  for (const s of [-1, 1]) {
    const c = own ? '#4a9be8' : L.flag
    b.box(s * (W - 1), 0, D - 1, 0.24, 4.6, 0.24, L.post, { stud: false })
    b.box(s * (W - 1), 2.7, D - 0.84, 1.2, 1.7, 0.1, c, { stud: false, bottom: true })
    b.box(s * (W - 1), 4.4, D - 0.9, 1.6, 0.2, 0.2, L.cap, { stud: false })
  }

  // Drum platform with torches
  const dz = PLOT.drum.z
  b.box(0, 0, dz, 7.4, 0.24, 6.2, L.base)
  for (let i = 0; i < 6; i++) b.box(-3 + i * 1.2, 0.2, dz, 1.12, 0.2, 5.6, i & 1 ? '#e0b87e' : '#d4a96c', { stud: false })
  for (const s of [-1, 1]) {
    b.box(s * 3.2, 0.2, dz - 2.4, 0.34, 2.5, 0.34, L.post, { stud: false })
    b.box(s * 3.2, 2.6, dz - 2.4, 0.6, 0.35, 0.6, '#2b2624', { stud: false, bottom: true })
    b.box(s * 3.2, 2.9, dz - 2.4, 0.34, 0.45, 0.34, '#ffb02e', { stud: false })
    b.cyl(s * 3.1, 0.3, dz + 2.4, 0.5, 0.5, 0.8, '#a56d3f', { seg: 8, top: '#e9d2a4' })
  }
  if (own || open === false) {
    // Signs for the owner's two upgrades
    for (const [spot, c] of [[PLOT.drumSign, '#d23a34'], [PLOT.plotSign, '#3f8be0']]) {
      const lean = spot.x > 0 ? -0.35 : 0.35
      b.box(spot.x, 0, spot.z, 0.5, 1.1, 0.5, '#7b4a2c', { stud: false })
      b.box(spot.x, 1, spot.z, 3.4, 2, 0.4, '#8a5733', { yaw: lean, bottom: true })
      b.box(spot.x + Math.sin(lean) * 0.22, 1.2, spot.z + Math.cos(lean) * 0.22, 2.9, 1.6, 0.1, '#1d1b22', { yaw: lean, stud: false })
      b.box(spot.x + Math.sin(lean) * 0.28, 1.32, spot.z + Math.cos(lean) * 0.28, 2.3, 0.6, 0.1, c, { yaw: lean })
    }
  }
  return still(b.finish())
}
// Nothing in a camp moves by itself.
function still(g) {
  g.matrixAutoUpdate = false
  return g
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]

// The same for every level, so upgrades never touch the physics.
export function plotColliders(toWorld, yaw) {
  const wall = (x, z, w, d) => {
    const p = toWorld(x, z)
    solidBox(p.x, 0, p.z, w, 3.2, d, yaw)
  }
  const cz = (P.z0 + P.z1) / 2
  wall(0, P.z0, P.x1 - P.x0, 0.6)
  wall(P.x0, cz, 0.6, P.z1 - P.z0)
  wall(P.x1, cz, 0.6, P.z1 - P.z0)
  const w = P.x1 - 2.2
  wall(P.x0 + w / 2, P.z1, w, 0.6)
  wall(P.x1 - w / 2, P.z1, w, 0.6)
  const d = toWorld(PLOT.drum.x, PLOT.drum.z)
  solidBox(d.x, 0, d.z, 7.4, 0.4, 6.2, yaw)
  solidPole(d.x, 0, d.z, 1.45, 2)
  for (const s of [PLOT.drumSign, PLOT.plotSign]) {
    const p = toWorld(s.x, s.z)
    solidPole(p.x, 0, p.z, 0.7, 3)
  }
}

// One look per drum (balance.js DRUMS): [side, band, skin, lace, gem].
const DRUM_LOOKS = [
  ['#8a5733', '#e9d2a4', '#fff3dc', '#f3e2b8'], ['#a3402f', '#5a2c20', '#e8b98a', '#ffd9a8'], ['#c98a3c', '#8a5a22', '#ffe9b8', '#ffd35a'], ['#6a7488', '#3c4354', '#dfe4ec', '#aeb8c8'],
  ['#9fd4f5', '#ffffff', '#f0faff', '#6fb8ea', '#bff0ff'], ['#8fdcff', '#ffffff', '#e2faff', '#6fe0ff', '#6fe0ff'], ['#7a3fb0', '#e9dcf6', '#d9ffe8', '#9dffd8', '#9dffd8'], ['#2c3470', '#c9d2ff', '#eef0ff', '#8f9cff', '#e8ecff'],
  ['#ff7a66', '#ffe0cc', '#fff3e6', '#ffb59a', '#ff9bb8'], ['#d8e6f0', '#8fb8d0', '#ffffff', '#ffd9f0', '#fff0fa'], ['#2a2430', '#6a4a8a', '#b8a8d0', '#8a5ac0', '#c08aff'], ['#4a2a26', '#ff7a2a', '#ffcf8a', '#ff9a3c', '#ffb03c'],
  ['#d8c8a0', '#8a7a54', '#fff6dc', '#b8a87a', '#e8dcb8'], ['#2f8a5a', '#ffd35a', '#d6ffe4', '#6be8a0', '#7bffb8'], ['#ffffff', '#a8d4ff', '#ffffff', '#ffe27a', '#ffe27a'], ['#26345e', '#58d6ff', '#bfeeff', '#58d6ff', '#fff07a'],
  ['#4a4a78', '#a08aff', '#dcd6ff', '#c8baff', '#b49aff'], ['#1b1e52', '#fff0b0', '#f6f2ff', '#dfe2ff', '#fff6c8'], ['#d89a1c', '#fff0b0', '#fffbe6', '#ffe27a', '#ffffff'], ['#6a1f2a', '#ffc53a', '#ffe9c4', '#ffd35a', '#ff5d6c'],
  ['#ff9a5c', '#fff3c4', '#fffbe0', '#ffd0e0', '#ffe27a'], ['#0f5f62', '#7ffff0', '#e0fffb', '#7ffff0', '#ffffff'],
]
export const drumColor = (level) => DRUM_LOOKS[level][4] ?? '#ffe27a'
// Origin at the drum's foot, so the whole drum can squash when it is struck.
export function buildDrum(level) {
  const [side, band, skin, lace, gem] = DRUM_LOOKS[Math.min(level, DRUM_LOOKS.length - 1)]
  const L = { side, band, skin, lace, gem }
  const b = new Builder(400)
  const r = 1.35 + Math.min(level, 12) * 0.02
  // From the middle of the game on it stands on a stepped base, later with horns, then a halo.
  if (level >= 6) b.cyl(0, 0, 0, r * 1.25, r * 1.2, 0.14, L.band, { seg: 8, top: L.side })
  if (level >= 10) for (const k of [-1, 1]) {
    b.box(k * r * 1.12, 1.3, 0, 0.26, 0.9, 0.34, L.band, { stud: false, rz: -k * 0.35 })
    b.box(k * r * 1.32, 2, 0, 0.18, 0.7, 0.24, L.lace, { stud: false, rz: k * 0.15 })
  }
  if (level >= 16) for (let i = 0; i < 12; i++) b.box(Math.sin(i * 0.524) * r * 1.5, 0.5, Math.cos(i * 0.524) * r * 1.5, 0.16, 0.16, 0.42, L.gem, { yaw: i * 0.524, stud: false, glow: true })
  b.cyl(0, 0, 0, r * 0.82, r, 0.55, L.side, { seg: 14, cap: false })
  b.cyl(0, 0.55, 0, r, r, 0.45, L.side, { seg: 14, cap: false })
  b.cyl(0, 1, 0, r, r * 0.94, 0.5, L.side, { seg: 14, cap: false })
  b.cyl(0, 1.42, 0, r * 1.06, r * 1.06, 0.2, L.band, { seg: 14, top: L.band })
  b.cyl(0, 1.62, 0, r * 0.94, r * 0.9, 0.05, L.skin, { seg: 14, top: L.skin })
  b.cyl(0, 0.04, 0, r * 0.9, r * 0.9, 0.16, L.band, { seg: 14 })
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283
    b.box(Math.sin(a) * r * 1.01, 0.25, Math.cos(a) * r * 1.01, 0.09, 1.25, 0.09, L.lace, { yaw: a, rz: i & 1 ? 0.28 : -0.28, stud: false })
  }
  if (L.gem) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283
    b.box(Math.sin(a) * r * 1.08, 1.44, Math.cos(a) * r * 1.08, 0.24, 0.24, 0.2, L.gem, { yaw: a, stud: false, glow: true })
  }
  return b.finish()
}
