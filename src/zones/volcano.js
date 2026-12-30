// Zone 6: the Volcano. Black rock and rivers of lava, up to the foot of a burning mountain.
import { Mesh, MeshBasicMaterial } from 'three'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { FLAT_UV } from '../gfx/materials.js'
import { rgb } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, rock, scatter, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#5a5c6c', '#4e505f', '#666878', '#454756'], cap: '#30313c', rise: 6 },
  arena: { side: '#33343f', top: '#6c6c78', ring: '#26262f', rim: '#ff8a2a' },
  gate: { wall: '#40414e', cap: '#292a33', frame: '#7a7a88', trim: '#d0602e', slab: '#565766' },
}
const STONE = ['#565865', '#666876', '#454753']
const LAVA = '#ff6a1c'
const HOT = '#ffb52e'
const WHITE = '#fff0a0'
const IRON = ['#4a4d5a', '#5b5f6e', '#3a3d48']
const SMOKE = ['#a8705a', '#b87e62', '#965f50']

// A splinter of volcanic glass: a leaning spire with flat facets and a pale edge.
function shard(b, x, z, r, h, lx, lz, tones, seg = 5, y = -0.3) {
  const out = { pos: [], nor: [], uv: [], col: [], idx: [] }
  const ring = (i, k) => { // k = 0 foot, 1 shoulder
    const a = (i / seg) * 6.283 + r
    const w = r * (k ? 0.72 : 1) * (i % 2 ? 0.8 : 1)
    const q = k ? 0.68 : 0
    return [Math.sin(a) * w + lx * q, h * q, Math.cos(a) * w + lz * q]
  }
  const face = (points, css) => {
    const [p, q, s] = points
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const l = Math.hypot(...n)
    const base = out.pos.length / 3
    const c = rgb(css)
    for (const t of points) {
      const k = 0.72 + 0.34 * (t[1] / h)
      out.pos.push(...t)
      out.nor.push(n[0] / l, n[1] / l, n[2] / l)
      out.uv.push(FLAT_UV, FLAT_UV)
      out.col.push(c[0] * k, c[1] * k, c[2] * k)
    }
    for (let i = 1; i < points.length - 1; i++) out.idx.push(base, base + i, base + i + 1)
  }
  for (let i = 0; i < seg; i++) {
    face([ring(i, 0), ring(i + 1, 0), ring(i + 1, 1), ring(i, 1)], tones[i % tones.length])
    face([ring(i, 1), ring(i + 1, 1), [lx, h, lz]], tones[(i + 1) % tones.length])
  }
  b.add(out, x, y, z)
}
const GLASS = ['#3a2f58', '#554482', '#2a2142', '#8f7ad0']
const EMBER = ['#ff8a2a', '#ffb52e', '#ff6a1c']

// Six-sided columns of basalt, packed like organ pipes.
function columns(b, x, z, rand, n, high, solid = true) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const d = 0.98 * Math.sqrt(i) * 1.25
    const h = high * (1 - (i / n) * 0.6) * (0.8 + rand() * 0.35)
    b.cyl(x + Math.sin(a) * d, -0.2, z + Math.cos(a) * d, 1.12, 1.06, h, STONE[i % 3], { seg: 6, top: '#8d7a80', yaw: 0.26 })
  }
  if (solid) solidPole(x, 0, z, 1.1 * Math.sqrt(n) + 0.2, high * 0.7)
}

// A glowing crack that branches over the ground.
function crack(b, x, z, rand, len = 6) {
  let a = rand() * 6.28
  let w = 0.34
  for (let i = 0; i < len; i++) {
    const l = 1.1 + rand() * 1.5
    const nx = x + Math.sin(a) * l
    const nz = z + Math.cos(a) * l
    strip(b, x, z, nx, nz, w * 2.1, w * 1.7, 0.012, '#2b1f25', false)
    strip(b, x, z, nx, nz, w, w * 0.8, 0.02, i % 3 === 1 ? HOT : LAVA, true)
    if (rand() < 0.4) {
      const s = a + (rand() < 0.5 ? 1 : -1)
      strip(b, nx, nz, nx + Math.sin(s) * 1.3, nz + Math.cos(s) * 1.3, w * 0.7, 0.04, 0.02, LAVA, true)
    }
    x = nx
    z = nz
    a += (rand() - 0.5) * 1.5
    w *= 0.84
  }
}
// A flat band from one point to another, w0 and w1 wide (half widths).
function strip(b, x0, z0, x1, z1, w0, w1, y, color, glow) {
  const l = Math.hypot(x1 - x0, z1 - z0) || 1
  const nx = (z1 - z0) / l
  const nz = -(x1 - x0) / l
  b.poly(y, [[x0 - nx * w0, z0 - nz * w0], [x0 + nx * w0, z0 + nz * w0], [x1 + nx * w1, z1 + nz * w1], [x1 - nx * w1, z1 - nz * w1]].reverse(), color, { stud: false, glow })
}

// A river of lava through the points [x, z, half width], with banks of rock and rafts of crust.
function river(b, rand, points) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))]
  const edge = (i, k, side) => {
    const [x0, z0] = at(i - 1)
    const [x1, z1] = at(i + 1)
    const [x, z, w] = at(i)
    const l = Math.hypot(x1 - x0, z1 - z0) || 1
    return [x + ((z1 - z0) / l) * w * k * side, z - ((x1 - x0) / l) * w * k * side]
  }
  for (let i = 0; i < points.length - 1; i++) {
    for (const [k, y, c, glow] of [[1.25, 0.03, '#241a20', false], [1, 0.05, '#e8481a', true], [0.72, 0.06, LAVA, true], [0.34, 0.07, HOT, true]]) {
      b.poly(y, [edge(i, k, -1), edge(i, k, 1), edge(i + 1, k, 1), edge(i + 1, k, -1)].reverse(), c, { stud: false, glow })
    }
    const [x0, z0, w] = points[i]
    const [x1, z1] = points[i + 1]
    const l = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    for (let d = 0.8; d < l; d += 2.1) for (const s of [-1, 1]) {
      const x = x0 + ((x1 - x0) * d) / l + Math.cos(yaw) * s * (w + 0.7)
      const z = z0 + ((z1 - z0) * d) / l - Math.sin(yaw) * s * (w + 0.7)
      b.box(x, -0.2, z, 1 + rand() * 0.6, 0.4 + rand() * 0.42, 1.7 + rand() * 0.9, STONE[Math.floor(rand() * 3)], { yaw: yaw + rand() - 0.5 })
    }
    for (let q = 0; q < 2; q++) {
      const t = rand()
      const o = (rand() - 0.5) * w
      b.cyl(x0 + (x1 - x0) * t + Math.cos(yaw) * o, 0.06, z0 + (z1 - z0) * t - Math.sin(yaw) * o, 0.5 + rand() * 0.6, 0.4, 0.14, '#3a2a30', { seg: 6, yaw: rand() * 3 })
    }
    solidBox((x0 + x1) / 2, 0, (z0 + z1) / 2, w * 2 + 1.6, 3, l + 0.6, yaw)
  }
}

// A pit where the lava stands and bubbles.
const POOLS = [[-30, 22, 3.6], [33, -14, 3.2], [-15, 37, 2.8], [26, 18, 3], [-28, -53, 3.2], [-14, -28, 2.4]]
function pool(b, x, z, r, rand) {
  const k = rand() * 6
  const rim = (q, s) => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * 6.283
    const d = r * q * (1 + Math.sin(a * 3 + k) * 0.12 * s)
    return [x + Math.sin(a) * d, z + Math.cos(a) * d]
  })
  b.poly(0.03, rim(1.25, 1), '#26262f', { stud: false })
  b.poly(0.05, rim(1, 1), '#e8481a', { stud: false, glow: true })
  b.poly(0.06, rim(0.78, 1), LAVA, { stud: false, glow: true })
  b.poly(0.07, rim(0.42, 1.4), HOT, { stud: false, glow: true })
  rim(1.14, 1).forEach(([px, pz], i) => b.box(px, -0.2, pz, 1 + rand() * 0.7, 0.4 + rand() * 0.5, 1 + rand() * 0.6, STONE[i % 3], { yaw: rand() * 3 }))
  for (let i = 0; i < 3; i++) b.cyl(x + Math.sin(i * 2.1 + k) * r * 0.55, 0.06, z + Math.cos(i * 2.1 + k) * r * 0.55, 0.55, 0.42, 0.16, '#33343f', { seg: 6 })
  solidPole(x, 0, z, r * 1.05, 2)
}

function charredTree(b, x, z, rand, s = 1) {
  const c = '#352a30'
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, -0.1, 0, 1.2 * s, 4.4 * s, 1.2 * s, c, { rz: 0.09, shade: 0.7 })
    b.box(0.5 * s, 3.9 * s, 0, 0.8 * s, 2.6 * s, 0.8 * s, '#43363d', { rz: -0.35 })
    b.box(-1.2 * s, 3.1 * s, 0.1, 2.4 * s, 0.5 * s, 0.5 * s, c, { rz: -0.6, bottom: true })
    b.box(1.7 * s, 5.2 * s, 0, 1.7 * s, 0.4 * s, 0.4 * s, c, { rz: 0.7, bottom: true })
    b.box(-2.2 * s, 4 * s, 0.1, 0.4 * s, 1.5 * s, 0.4 * s, c)
    b.box(0, 0, 0.8 * s, 0.6 * s, 0.5 * s, 1.6 * s, c)
    for (const [dx, y, dz] of [[-2.2, 5.4, 0.1], [2.4, 5.9, 0], [1, 6.3, 0]]) b.box(dx * s, y * s, dz * s, 0.36 * s, 0.36 * s, 0.36 * s, LAVA, { glow: true, stud: false, yaw: 0.6 })
    b.box(0.1, 1.2 * s, 0.62 * s, 0.3 * s, 1.5 * s, 0.1, LAVA, { glow: true, stud: false, rz: 0.09 })
  })
  solidPole(x, 0, z, 0.8 * s, 5)
}
// Fire lilies: the only thing that blooms here.
function lily(b, x, z, rand) {
  for (let i = 0; i < 3; i++) {
    const px = x + (rand() - 0.5) * 1.6
    const pz = z + (rand() - 0.5) * 1.6
    const h = 0.6 + rand() * 0.7
    b.box(px, 0, pz, 0.12, h, 0.12, '#6a3038', { stud: false })
    for (let k = 0; k < 4; k++) b.box(px + Math.sin(k * 1.571) * 0.22, h, pz + Math.cos(k * 1.571) * 0.22, 0.24, 0.36, 0.14, k & 1 ? '#ff5a3a' : '#ff8a3c', { yaw: k * 1.571, rx: 0.6, stud: false })
    b.box(px, h, pz, 0.16, 0.24, 0.16, WHITE, { stud: false, glow: true })
  }
}
// A small cone that puffs steam (air() below finds it in `vents`).
function fumarole(b, x, z, rand, s = 1) {
  b.cyl(x, -0.1, z, 2 * s, 0.9 * s, 1.5 * s, STONE[0], { seg: 8, yaw: rand(), stud: true, cap: false })
  b.cyl(x, 0.9 * s, z, 0.92 * s, 0.92 * s, 0.12, LAVA, { seg: 8, glow: true })
  b.cyl(x + 1.8 * s, -0.1, z + 0.6, 0.9 * s, 0.4 * s, 0.7 * s, STONE[2], { seg: 7 })
}

// --- The Lava Falls: three steps of fire out of the cliff into a round basin -------
function falls(b, x, z, rand) {
  // The cliff around it: columns that rise to the back
  for (const [dx, dz, n, h] of [[3, -9, 7, 11], [3.4, 9, 7, 12], [7, -7, 7, 19], [7, 7.4, 7, 18], [9, 0, 8, 24]]) columns(b, x + dx, z + dz, rand, n, h, false)
  b.box(x + 8, -0.5, z, 5, 19, 11, STONE[2], { shade: 0.7 })
  b.box(x + 5.2, -0.5, z, 4, 11, 10, STONE[0], { shade: 0.7 })
  b.box(x + 2.8, -0.5, z, 3, 4.6, 9, STONE[1], { shade: 0.7 })
  // [front x, top, bottom, half width] of each sheet
  for (const [fx, top, low, w] of [[5.4, 19, 10.8, 2.6], [3.1, 11, 4.4, 3.2], [1.2, 4.6, 0, 3.9]]) {
    for (let i = 0; i < 9; i++) { // strands, hotter toward the middle, each broken into tongues
      const k = (i - 4) / 4.5
      const l = top - low + 0.4
      const x1 = x + fx - (i & 1 ? 0.12 : 0)
      b.box(x1, low - 0.2, z + k * w, 0.7, l, (w * 2) / 8.6, Math.abs(k) > 0.8 ? '#d83a16' : Math.abs(k) > 0.4 ? '#f0561a' : LAVA, { glow: true, stud: false })
      for (let j = 0; j < 3; j++) if (Math.abs(k) < 0.8 - j * 0.2) {
        const h = l * (0.18 + rand() * 0.3)
        b.box(x1 - 0.1 - j * 0.04, low + rand() * (l - h - 0.3), z + k * w + (rand() - 0.5) * 0.4, 0.7, h, (w * 2) / 8.6 * (0.9 - j * 0.25), [LAVA, HOT, WHITE][j], { glow: true, stud: false })
      }
    }
    b.box(x + fx + 1.4, top - 0.05, z, 3, 0.2, w * 1.9, HOT, { glow: true, stud: false })
    for (const s of [-1, 1]) b.box(x + fx - 0.1, low - 0.3, z + s * (w + 0.8), 1.5, (top - low) * 0.8, 1.3, STONE[1], { yaw: 0.2 * s })
    for (let i = 0; i < 5; i++) b.box(x + fx - 0.6, low, z + (i - 2) * w * 0.42, 0.7, 0.5 + (i % 2) * 0.4, 0.8, WHITE, { glow: true, stud: false, yaw: i })
  }
  // The basin
  b.cyl(x - 1.4, 0, z, 5.8, 5.6, 0.1, '#241a20', { seg: 20 })
  b.ring(x - 1.4, 0.12, z, 0, 5, '#e8481a', { seg: 20, glow: true })
  b.ring(x - 1, 0.13, z, 0, 3.8, LAVA, { seg: 18, glow: true })
  b.ring(x - 0.4, 0.14, z, 0, 2.3, HOT, { seg: 16, glow: true })
  for (let i = 0; i < 15; i++) {
    const a = Math.PI + 0.35 + (i / 14) * (Math.PI - 0.7)
    b.box(x - 1.4 + Math.sin(a) * 5.6, -0.2, z + Math.cos(a) * 5.6, 1.7, 0.9 + rand() * 0.9, 1.5, STONE[i % 3], { yaw: a })
  }
  for (const [dx, dz, r] of [[-3.4, 2, 0.9], [-4, -1.4, 0.7], [-1.6, -3.2, 0.8]]) b.cyl(x + dx, 0.1, z + dz, r, r * 0.8, 0.2, '#3a2a30', { seg: 6, top: '#5c4650' })
  solidPole(x - 1.4, 0, z, 5.7, 3)
  solidBox(x + 5, 0, z, 8, 20, 24)
}

// --- The Obsidian Spires: a crown of black glass around a stone with a burning rune --
function spires(b, x, z) {
  for (const [dx, dz, r, h, lx, lz] of [[-6.4, 1.5, 2.3, 20, -1.6, 0.6], [-5.6, -4.2, 1.9, 15, -1.8, -1.4], [-4.8, 6.4, 1.8, 14, -1.4, 1.8], [-9, -1.6, 2, 17, -2, -0.6], [-1.2, -7.4, 1.5, 11, 0.6, -2], [1, 8, 1.4, 9.4, 1, 1.8], [4.4, -6.6, 1.1, 6.6, 1.4, -1.2], [6.2, 6, 1, 5.6, 1.4, 1]]) {
    shard(b, x + dx, z + dz, r, h, lx, lz, GLASS, 5)
    shard(b, x + dx + r * 0.9, z + dz + r * 0.5, r * 0.55, h * 0.42, r * 0.7, 0.4, GLASS, 5)
    shard(b, x + dx - r * 0.3, z + dz + r * 1.1, r * 0.42, h * 0.27, -0.2, r * 0.6, ['#a996ff', '#8f7ad0', '#c9bcff'], 4)
    solidPole(x + dx, 0, z + dz, r * 1.05, h * 0.7)
    b.ring(x + dx, 0.03, z + dz, r * 0.9, r * 1.5, LAVA, { seg: 9, glow: true })
    b.ring(x + dx, 0.025, z + dz, r * 1.4, r * 1.9, '#2b1f25', { seg: 9 })
  }
  b.cyl(x, 0, z, 3.6, 3.4, 0.2, '#2e2433', { seg: 8, top: '#40344c' })
  b.ring(x, 0.22, z, 2.6, 2.9, '#c9a6ff', { seg: 8, glow: true })
  for (let i = 0; i < 4; i++) b.box(x + Math.sin(i * 1.571) * 1.4, 0.18, z + Math.cos(i * 1.571) * 1.4, 0.34, 0.07, 1.8, '#c9a6ff', { yaw: i * 1.571 + 0.4, glow: true, stud: false })
  b.box(x, 0.18, z, 0.9, 0.07, 0.9, '#ffffff', { yaw: 0.785, glow: true, stud: false })
}

// --- The Forge Ruins: a furnace with a mouth, giant anvils and chains ------------
function chain(b, x, y, z, n, dir = 0) {
  for (let i = 0; i < n; i++) {
    const px = x + dir * i * 0.62
    const py = y - i * 0.86 + (dir ? Math.abs(dir) * ((i - n / 2) ** 2) * 0.05 + i * 0.86 - n * 0.05 : 0)
    b.box(px, py - 0.5, z, i & 1 ? 0.22 : 0.7, 1.05, i & 1 ? 0.7 : 0.22, IRON[i & 1], { stud: false, bottom: true, rz: dir ? 1.2 : 0 })
  }
}
function anvil(b, x, z, yaw, s, hot) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 2.6 * s, 0.6 * s, 1.9 * s, IRON[2])
    b.box(0, 0.6 * s, 0, 1.5 * s, 0.8 * s, 1.1 * s, IRON[0])
    b.box(0, 1.35 * s, 0, 3 * s, 0.8 * s, 1.5 * s, IRON[1], { bottom: true, top: '#8a8fa0' })
    b.box(1.95 * s, 1.55 * s, 0, 1.1 * s, 0.55 * s, 1 * s, IRON[1], { bottom: true, top: '#8a8fa0' })
    b.box(2.75 * s, 1.75 * s, 0, 0.7 * s, 0.32 * s, 0.5 * s, IRON[1], { bottom: true, top: '#8a8fa0' })
    if (hot) { // a blade left on it, still glowing
      b.box(-0.3 * s, 2.15 * s, 0, 3.4 * s, 0.14 * s, 0.4 * s, HOT, { glow: true, stud: false, yaw: 0.2 })
      b.box(-2.1 * s, 2.15 * s, 0.36 * s, 0.3 * s, 0.2 * s, 1.2 * s, IRON[2], { stud: false, yaw: 0.2 })
    }
  })
  solidBox(x, 0, z, 3.6 * s, 2.1 * s, 1.8 * s, yaw)
}
function forge(b, x, z, rand) {
  const BRICK = ['#8a4a3c', '#7a4036', '#985646']
  b.at(x, 0, z, -Math.PI / 2, () => { // the front looks west, to the path
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) if ((i * 3 + k * 5) % 7) b.box(-6.4 + i * 3.2, 0, -4 + k * 3.2, 3, 0.14 + ((i + k) % 3) * 0.03, 3, STONE[(i + k * 2) % 3], { yaw: ((i * k) % 3) * 0.03 })
    // The furnace: a stone head with a burning throat, and its chimney
    b.box(0, 0, -7.4, 9, 7, 4.4, BRICK[0], { shade: 0.7 })
    b.box(0, 6.8, -7.4, 10, 1, 5.2, STONE[0], { bottom: true })
    b.box(0, 7.8, -7.6, 6.4, 3, 3.6, BRICK[1])
    b.box(0, 10.8, -7.7, 4.2, 6.4, 2.9, BRICK[2])
    b.box(0, 17, -7.7, 5, 0.9, 3.6, STONE[0], { bottom: true })
    b.box(0, 17.7, -7.7, 3, 0.3, 1.9, LAVA, { glow: true, stud: false })
    b.box(0, 0.7, -5.16, 4.6, 3.4, 0.2, LAVA, { glow: true, stud: false })
    b.box(0, 0.7, -5.06, 3.2, 2.3, 0.2, HOT, { glow: true, stud: false })
    b.box(0, 0.7, -4.98, 1.8, 1.2, 0.2, WHITE, { glow: true, stud: false })
    for (let i = 0; i < 5; i++) b.box(-2 + i, 4.1 - 0.9 - (i & 1) * 0.3, -4.9, 0.55, 1 + (i & 1) * 0.3, 0.4, IRON[2], { stud: false, bottom: true }) // teeth
    for (let i = 0; i < 4; i++) b.box(-1.5 + i, 0, -4.9, 0.5, 1.2, 0.4, IRON[2], { stud: false })
    for (const s of [-1, 1]) {
      b.box(s * 2.9, 0, -4.9, 1.1, 4.6, 1, STONE[1])
      b.box(s * 1.9, 5, -5.1, 1.5, 0.8, 0.2, HOT, { glow: true, stud: false, rz: s * 0.35 }) // its eyes
      b.box(s * 1.9, 5.7, -5, 2.1, 0.5, 0.5, STONE[0], { rz: s * 0.35, stud: false, bottom: true })
    }
    b.box(0, 4.3, -4.9, 7, 0.7, 1.1, STONE[1], { bottom: true })
    for (let i = 0; i < 16; i++) b.box(-4 + (i % 8) * 1.15, 0.5 + (i >> 3) * 5.6, -5.14, 0.9, 0.5, 0.1, BRICK[i % 3], { stud: false })
    // Broken walls and the crane with its chains
    for (const [dx, dz, w, h, d] of [[-8, -5, 1.4, 7.6, 5], [-8, -0.6, 1.4, 4.4, 3.6], [-8, 2.6, 1.4, 2, 2.6], [8, -5.4, 1.4, 6, 4.2], [8, -2, 1.4, 3, 2.6]]) b.box(dx, 0, dz, w, h, d, STONE[Math.round(h) % 3], { shade: 0.74 })
    for (const s of [-1, 1]) b.box(s * 5.8, 0, 3.4, 1, 9.4, 1, IRON[2])
    b.box(0, 9, 3.4, 13.4, 1, 1.1, IRON[0], { bottom: true })
    for (const s of [-1, 1]) b.box(s * 4.8, 7.6, 3.4, 2.6, 0.5, 0.5, IRON[2], { rz: s * -0.8, bottom: true, stud: false })
    chain(b, -3.2, 9, 3.4, 4)
    chain(b, 3.4, 9, 3.4, 6)
    chain(b, 1.2, 9, 3.4, 3)
    b.cyl(-3.2, 3.6, 3.4, 0.9, 1.25, 1.7, IRON[1], { seg: 9, cap: false }) // a ladle of melted gold
    b.cyl(-3.2, 5, 3.4, 1.12, 1.12, 0.1, HOT, { seg: 9, glow: true })
    b.box(3.4, 3.2, 3.4, 0.9, 0.9, 0.3, IRON[0], { stud: false, bottom: true })
    // The hammer of whoever worked here
    b.box(-4.2, 0, -1.6, 0.6, 6, 0.6, '#6a4a38', { rz: 0.5, rx: -0.12 })
    b.box(-5.7, 4.9, -1.9, 2.2, 2, 3.4, IRON[1], { rz: 0.5, bottom: true })
    // A trough of water long dry, ingots
    b.box(5, 0, 0.4, 1.8, 1.1, 3, IRON[2])
    for (let i = 0; i < 5; i++) b.box(4.7 + (i % 2) * 0.8 - (i > 3 ? 0.4 : 0), 1.1 + (i >> 1) * 0.4, -0.5 + (i >> 1) * 0.8, 0.6, 0.4, 1.3, i & 1 ? HOT : LAVA, { glow: true, stud: false })
  })
  // place(): local spots of the turned building in the world
  const at = (dx, dz) => [x - dz, z + dx]
  anvil(b, ...at(1.4, 0.6), 0.5, 1.1, true)
  anvil(b, ...at(5.4, 7), 2.2, 0.8, false)
  anvil(b, ...at(-6, 7.6), -0.5, 0.7, false)
  solidBox(...swap(at(0, -7.4)), 4.8, 9.4)
  for (const [dx, dz, w, d] of [[-8, -2, 1.4, 9.6], [8, -4.2, 1.4, 7], [5, 0.4, 1.8, 3], [-5.8, 3.4, 1, 1], [5.8, 3.4, 1, 1]]) {
    const [px, pz] = at(dx, dz)
    solidBox(px, 0, pz, d, 8, w)
  }
  for (let i = 0; i < 6; i++) {
    const [px, pz] = at(-9 + rand() * 18, 5 + rand() * 4)
    b.box(px, 0, pz, 0.8, 0.5, 0.6, BRICK[i % 3], { yaw: rand() * 3 })
  }
}
// solidBox takes (x, y, z, ...): puts the ground level and the height between.
const swap = ([x, z]) => [x, 0, z]

// --- The mountain behind the gate: seen from everywhere, never reached ------------
function mountain() {
  const b = new Builder(1000)
  const C = ['#94513f', '#8a4a3c', '#9e5943'] // already hazy: it is drawn without fog
  const seg = 14
  const H = 58
  // Rough rings, each a little narrower; every side has its own shade.
  const R = [[0, 52], [13, 40], [26, 29], [41, 19], [H, 11]]
  const at = (i, k) => {
    const a = (i / seg) * 6.283
    const [y, r] = R[k]
    const j = 1 + Math.sin(i * 5.3 + k * 2.1) * (k === 4 ? 0.12 : 0.06)
    return [Math.sin(a) * r * j, y + (k === 4 ? Math.sin(i * 2.9) * 3 : 0), Math.cos(a) * r * j]
  }
  const data = { pos: [], nor: [], uv: [], col: [], idx: [] }
  const quad = (p, css, lift = 0) => {
    const base = data.pos.length / 3
    const c = rgb(css)
    for (const [x, y, z] of p) {
      const k = 0.86 + 0.3 * (y / H)
      data.pos.push(x * (1 + lift), y, z * (1 + lift))
      data.nor.push(0, 1, 0)
      data.uv.push(FLAT_UV, FLAT_UV)
      data.col.push(c[0] * k, c[1] * k, c[2] * k)
    }
    data.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  for (let k = 0; k < 4; k++) for (let i = 0; i < seg; i++) quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], C[(i * 5 + k) % 3])
  // Lava runs down the side that faces the valley.
  for (const [i0, from, wide] of [[0, 0, 0.5], [1, 2, 0.3], [-1, 1, 0.36], [2, 3, 0.3], [-2, 3, 0.4]]) for (let k = 3; k >= from; k--) {
    const mid = (t, q) => { const p = at((i0 + seg) % seg, q); const n = at((i0 + 1 + seg) % seg, q); const u = 0.35 + (q % 2) * 0.2 + t; return [p[0] + (n[0] - p[0]) * u, p[1] + (n[1] - p[1]) * u, p[2] + (n[2] - p[2]) * u] }
    const w = wide * 0.5
    quad([mid(-w * 0.6, k), mid(w * 0.6, k), mid(w, k + 1), mid(-w, k + 1)], LAVA, 0.012)
    quad([mid(-w * 0.2, k), mid(w * 0.2, k), mid(w * 0.4, k + 1), mid(-w * 0.4, k + 1)], HOT, 0.02)
  }
  b.add(data, 0, 0, 0, 0, 1, null, true)
  b.cyl(0, H - 5, 0, 10.4, 10.4, 3, WHITE, { seg: 14, glow: true })
  // Smoke rolls up out of the crater.
  for (const [x, y, z, s] of [[0, 60, 0, 12], [6, 67, -2, 15], [-5, 74, 2, 17], [8, 82, 0, 21], [20, 91, -3, 20], [-6, 89, 3, 16], [33, 100, 0, 24]]) {
    b.box(x, y, z, s, s * 0.7, s, y < 64 ? '#e07a4a' : SMOKE[Math.round(y) % 3], { glow: true, stud: false, bottom: true, yaw: y * 0.3 })
    b.box(x + s * 0.3, y + s * 0.2, z + s * 0.3, s * 0.7, s * 0.6, s * 0.7, y < 64 ? '#c86a4a' : SMOKE[Math.round(y + 1) % 3], { glow: true, stud: false, bottom: true, yaw: y * 0.7 })
  }
  // Drawn without fog, or it would vanish from the far end of the valley.
  const m = new Mesh(b.finish().children[0].geometry, new MeshBasicMaterial({ vertexColors: true, fog: false }))
  m.position.set(0, -2, -172)
  m.userData.ownMaterial = true
  return m
}

export async function build(detail) {
  const L = WILD.volcano
  const rand = mulberry32(97)
  const b = new Builder()
  const { home } = L
  const [fire, glass, smithy] = L.places
  ground(b, -60, -120, 60, 72, '#63646f', '#575863')

  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-49, 42], [-51, 6], [-51, -32], [-49, -62], [-33, -96], [-20, -105]])
  // Lava seeps out of the cliffs
  for (const [x, z, h, yaw] of [[-50, 30, 9, 1.5], [-51, -24, 12, 1.57], [51, -26, 10, -1.57], [48, 44, 8, -2], [-47, -70, 9, 1.2], [44, -76, 11, -1.1]]) {
    b.box(x, 0, z, 1.6, h, 1, LAVA, { yaw, glow: true, stud: false })
    b.box(x, 0, z, 0.6, h * 0.94, 1.2, HOT, { yaw, glow: true, stud: false })
    b.cyl(x - Math.sign(x) * 1.4, 0, z, 2.2, 2, 0.1, LAVA, { seg: 9, glow: true })
  }
  await nextFrame()
  arena(b, 'volcano', LOOK, seal)
  gateway(b, 'volcano', LOOK, brazier)
  const prev = backArch(b, 'volcano', LOOK)
  await nextFrame()

  falls(b, fire.x + 5, fire.z, rand)
  spires(b, glass.x, glass.z)
  forge(b, smithy.x + 1.4, smithy.z, rand)
  await nextFrame()

  // --- Rivers: on both sides, from cliff to cliff; the path stays dry ---
  river(b, rand, [[43, 2.6, 2.2], [41.5, -3, 2.7], [43, -9, 3.1], [41, -15, 2.8], [43, -21, 3], [50, -28, 3.4]])
  river(b, rand, [[-50, 31, 3.4], [-42, 30, 3.1], [-40, 24, 2.8], [-42.5, 18, 2.8], [-51, 14, 3.4]])
  river(b, rand, [[-51, -22, 3.2], [-45.5, -25, 2.9], [-43, -32, 2.5], [-44.5, -44, 2.8], [-42, -52, 3], [-43, -60, 3], [-50, -66, 3.4]])
  for (const [x, z, r] of POOLS) pool(b, x, z, r, rand)
  await nextFrame()

  // --- Rock: basalt pipes, boulders, glass ---
  for (const [x, z, n, h] of [[-27, 44, 7, 6], [28, 40, 8, 7], [44, 28, 10, 10], [-33, 52, 8, 8], [38, 52, 9, 9], [-20, -20, 5, 4], [15, -36, 6, 5], [-30, -62, 9, 8], [29, -66, 8, 8], [-36, 38, 6, 7], [46, -36, 7, 9], [17, 31, 4, 3.4]]) columns(b, x, z, rand, n, h)
  for (const [x, z, s] of [[40, 18, 1.3], [-24, 24, 0.9], [-29, -30, 1], [34, 30, 1], [16, 40, 0.7], [-18, 50, 0.9]]) rock(b, x, z, rand, s, STONE)
  for (const [x, z, s] of [[-22, 34, 1.1], [35, 40, 1.3], [-33, 12, 1], [33, 22, 1.1], [-17, 0, 0.8], [24, -20, 1], [-33, -46, 1.2], [18, -60, 1], [-40, 46, 1.3], [-26, -14, 0.9], [34, -32, 1.1], [-16, -58, 0.9]]) charredTree(b, x, z, rand, s)
  await nextFrame()

  const vents = []
  const strew = (n, r, place) => scatter('volcano', rand, n, r, (x, z, i) => { if (!POOLS.some(([px, pz, d]) => Math.hypot(px - x, pz - z) < d * 1.3 + r)) place(x, z, i) })
  strew(9, 2.6, (x, z) => { fumarole(b, x, z, rand, 0.7 + rand() * 0.5); vents.push([x, z]) })
  strew(16 * detail, 1.4, (x, z, i) => {
    for (let k = 0; k < 3; k++) shard(b, x + Math.sin(k * 2.1) * 0.7, z + Math.cos(k * 2.1) * 0.7, 0.45 + rand() * 0.2, 1.4 + rand() * 1.8, Math.sin(k * 2.1) * 0.7, Math.cos(k * 2.1) * 0.7, i % 3 ? GLASS : EMBER, 4)
  })
  strew(30 * detail, 0.8, (x, z) => lily(b, x, z, rand))
  strew(44 * detail, 0.6, (x, z, i) => b.box(x, 0, z, 0.5 + rand() * 0.8, 0.25 + rand() * 0.5, 0.5 + rand() * 0.7, STONE[i % 3], { yaw: rand() * 3 }))
  strew(64 * detail, 0.4, (x, z) => tuft(b, x, z, rand, '#8a4a44'))
  // Cracks run everywhere, flat enough to walk on, also over the path.
  for (let i = 0; i < 34; i++) crack(b, (rand() - 0.5) * 84, 54 - rand() * 108, rand, 4 + Math.floor(rand() * 4))
  for (let i = 0; i < 34; i++) { // drifts of ash
    const x = (rand() - 0.5) * 88
    const z = 58 - rand() * 114
    const r = 0.7 + rand() * 1.1
    b.poly(0.006 + (i % 5) * 0.001, Array.from({ length: 9 }, (_, k) => [x + Math.sin(k * 0.698) * r * (1 + (k % 3) * 0.12), z + Math.cos(k * 0.698) * r * 0.8]), i & 1 ? '#73747f' : '#4d4e59', { stud: false })
  }

  pad(b, home.x, home.z, Math.PI, 3.4, 'volcano', true)
  const group = b.finish()
  group.add(mountain())
  const door = createDoor('volcano', LOOK)
  group.add(door.group)
  const bz = L.boss.z + L.boss.r + 4
  return {
    group,
    door,
    prev,
    motes: '#ffb06a',
    torches: [-19, 19].map((x) => ({ x, y: 15.6, z: bz })),
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('volcano'),
    // Embers climb, ash sinks, the vents puff steam.
    air(particles, x, z, SPRITE) {
      const w = () => (Math.random() - 0.5) * 0.9
      if (Math.random() < 0.55) particles.spawn(x, 0.2, z, w(), 1.1 + Math.random() * 1.6, w(), 3.4, 0.2, 0.05, Math.random() < 0.5 ? '#ff8a2a' : '#ffc24a', SPRITE.dot, 0.9)
      else particles.spawn(x, 7 + Math.random() * 4, z, 0.5 + w(), -0.9 - Math.random() * 0.6, w(), 7, 0.16, 0.14, '#b8a6a8', SPRITE.flake, 0, 0, 0, 1)
      const v = vents[Math.floor(Math.random() * vents.length)]
      if (v && Math.hypot(v[0] - x, v[1] - z) < 36) particles.spawn(v[0], 1.4, v[1], w() * 0.6, 1.7, w() * 0.6, 2.6, 0.7, 2.4, '#d8c8c8', SPRITE.puff, 0, 0, 0.3, 0.5)
    },
  }
}

// The floor: plates of basalt that fit together, a burning star between them.
function seal(b, x, z, r) {
  const p = (a, d) => [x + Math.sin(a) * d, z + Math.cos(a) * d]
  b.ring(x, 0.254, z, 0, r - 3.2, '#ff7a1e', { seg: 36, glow: true })
  const T = ['#4c4d59', '#585965', '#42434e']
  for (const [n, d0, d1, turn, gap] of [[6, 3.6, 8.2, 0.52, 0.035], [12, 8.7, 13, 0.26, 0.022], [18, 13.5, r - 3.4, 0.17, 0.018]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + turn
    const w = 3.1416 / n
    const g = (d) => w - gap * (r / d) * 0.55
    b.poly(0.262, [p(a - g(d0), d0), p(a - g(d1), d1), p(a, d1 * 1.012), p(a + g(d1), d1), p(a + g(d0), d0)], T[(i + n) % 3], { stud: true })
    if (n === 6) b.poly(0.27, [p(a, d1 - 0.7), p(a + 0.13, d0 + 1.8), p(a, d0 + 0.6), p(a - 0.13, d0 + 1.8)], HOT, { stud: false, glow: true })
  }
  b.ring(x, 0.262, z, 0, 3, '#3a2c33', { seg: 6 })
  b.ring(x, 0.27, z, 1.5, 2.1, HOT, { seg: 6, glow: true })
  b.ring(x, 0.27, z, 0, 0.9, WHITE, { seg: 6, glow: true })
}
// Pillars: basalt pipes bound with iron, a bowl of fire on top.
function brazier(b, x, z) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * 6.283
    const d = i === 6 ? 0 : 1.75
    b.cyl(x + Math.sin(a) * d, 0, z + Math.cos(a) * d, 1.05, 1, i === 6 ? 13 : 10 + ((i * 5) % 4), STONE[i % 3], { seg: 6, top: '#8d7a80' })
  }
  for (const y of [2.6, 7.4]) {
    b.cyl(x, y, z, 2.95, 2.95, 0.8, IRON[2], { seg: 12 })
    for (let i = 0; i < 6; i++) b.box(x + Math.sin(i * 1.047 + 0.52) * 2.9, y + 0.15, z + Math.cos(i * 1.047 + 0.52) * 2.9, 0.4, 0.5, 0.2, HOT, { yaw: i * 1.047 + 0.52, glow: true, stud: false })
  }
  b.cyl(x, 12.6, z, 1.2, 3, 1.8, IRON[0], { seg: 10 })
  b.cyl(x, 14.4, z, 2.6, 2.6, 0.2, LAVA, { seg: 10, glow: true })
  for (const [dx, dz, h, w, c] of [[0, 0, 3.6, 1.5, HOT], [0.8, 0.5, 2.3, 1, LAVA], [-0.9, 0.2, 2.6, 1, LAVA], [0.1, -0.9, 2, 1, LAVA], [0, 0.4, 2, 0.9, WHITE]]) b.cyl(x + dx, 14.5, z + dz, w, 0.05, h, c, { seg: 5, glow: true })
}
