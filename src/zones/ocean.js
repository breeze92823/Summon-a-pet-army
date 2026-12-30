// Zone 5: the Ocean. A walk over the seabed, between coral reefs and kelp, to the Leviathan's basin.
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, pick, rock, scatter, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#2f7f93', '#3a8fa0', '#286f86', '#469cab'], cap: '#f2a0a6', rise: 5.4 },
  arena: { side: '#2c6f86', top: '#dfe6cf', ring: '#3a8fa0', rim: '#7dfbff' },
  gate: { wall: '#256a80', cap: '#f2a0a6', frame: '#e6d6b4', trim: '#c9a878', slab: '#4f8f98' },
}
const STONE = ['#4f97a6', '#62a9b4', '#3f8496']
const WOOD = ['#7a5236', '#8a6042', '#6a452c']
const SAND = '#fff0c4'
// [body, tips] of the corals
const CORAL = [['#ff6f8f', '#ffc2cc'], ['#ff8a4a', '#ffd9a8'], ['#b06cf0', '#e4c4ff'], ['#ffc23c', '#fff0b0'], ['#38c8b8', '#b8fff0'], ['#f05aa8', '#ffc4e4']]

const mesh = (v, unit = 0.3, pivot) => meshVox(v, { unit, pivot, uvScale: unit / STUD, shade: [0.76, 1.08] })
// Leans finished mesh data over: rx forward, rz to the side.
function tilt(data, rx, rz) {
  const turn = (list) => {
    const out = [...list]
    for (let i = 0; i < out.length; i += 3) {
      let [x, y, z] = [out[i], out[i + 1], out[i + 2]]
      ;[y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]
      ;[x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)]
      out[i] = x
      out[i + 1] = y
      out[i + 2] = z
    }
    return out
  }
  return { ...data, pos: turn(data.pos), nor: turn(data.nor) }
}

// --- Corals: a few shapes in every colour, built once per visit ---------------------
const SHAPES = {
  tree(c, tip) { // the tall one, for the giants
    const v = new Vox(15, 17, 15)
    const arm = (y, dx, dz, h) => {
      for (let i = 0; i < h; i++) v.box(6 + Math.round(dx * i), y + i, 6 + Math.round(dz * i), 7 + Math.round(dx * i), y + i, 7 + Math.round(dz * i), i > h - 3 ? tip : c)
    }
    for (const a of [[0, 0, 0, 15], [2, 0.7, 0.2, 9], [4, -0.7, 0.3, 9], [3, 0.1, 0.7, 8], [6, -0.2, -0.7, 8], [8, 0.6, -0.3, 7]]) arm(...a)
    return mesh(v)
  },
  branch(c, tip) {
    const v = new Vox(13, 13, 13) // each arm goes out, then up
    v.box(6, 0, 6, 7, 11, 7, c).box(6, 12, 6, 7, 12, 7, tip)
    for (const [y, dx, dz, h] of [[2, 4, 0, 6], [4, -4, 1, 6], [3, 1, 4, 5], [5, 0, -4, 5]]) {
      const [x, z] = [6 + dx, 6 + dz]
      v.box(Math.min(6, x), y, 6, Math.max(7, x + 1), y + 1, 7, c).box(x, y, Math.min(6, z), x + 1, y + 1, Math.max(7, z + 1), c)
      v.box(x, y, z, x + 1, y + h, z + 1, c).box(x, y + h + 1, z, x + 1, y + h + 1, z + 1, tip)
    }
    return mesh(v, 0.38)
  },
  tubes(c, tip) {
    const v = new Vox(11, 13, 9)
    for (const [x, z, h] of [[1, 1, 12], [5, 0, 8], [3, 5, 10], [8, 4, 6], [0, 6, 5]]) v.box(x, 0, z, x + 2, h, z + 2, c).box(x, h, z, x + 2, h, z + 2, tip).set(x + 1, h, z + 1, '#4a2440')
    return mesh(v, 0.38)
  },
  fan(c, tip) {
    const v = new Vox(17, 13, 1)
    for (let x = 0; x < 17; x++) for (let y = 0; y < 13; y++) { // a lattice inside a round outline
      const r = Math.hypot((x - 8) / 8.4, (y - 5) / 7.6)
      if (r < 1 && y > Math.abs(x - 8) * 0.55 && (x % 3 !== 1 || y === 3 || y === 7)) v.set(x, y, 0, r > 0.82 ? tip : c)
    }
    return mesh(v.box(7, 0, 0, 9, 4, 0, c), 0.4)
  },
  brain(c, tip) {
    const v = new Vox(9, 5, 9)
    v.ball(4.5, 0.5, 4.5, 4.4, 4.6, 4.4, (x, y, z) => ((z + (x > 2 && x < 6 ? 1 : 0)) % 3 === 0 ? tip : c), 2.3)
    return mesh(v, 0.5)
  },
  table(c, tip) {
    const v = new Vox(13, 8, 13)
    v.box(5, 0, 5, 7, 6, 7, c).ball(6.5, 4.5, 6.5, 4.4, 0.6, 4.4, c).ball(6.5, 7.5, 6.5, 6.4, 0.6, 6.4, c)
    for (const [x, z] of [[3, 4], [8, 2], [10, 7], [5, 9], [2, 7], [7, 6]]) v.box(x, 7, z, x + 1, 7, z, tip)
    return mesh(v, 0.45)
  },
  anemone(c, tip) {
    const v = new Vox(13, 9, 13)
    v.box(3, 0, 3, 9, 2, 9, c)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4
      const r = 1.2 + (i % 4) * 1.4
      const x = Math.round(6 + Math.sin(a) * r)
      const z = Math.round(6 + Math.cos(a) * r)
      const h = 8 - (i % 4)
      v.box(x, 2, z, x, h, z, c).set(x, h, z, tip)
    }
    return mesh(v)
  },
}
function corals() {
  const made = new Map()
  return (b, kind, x, z, tone, scale = 1, yaw = 0, y = 0) => {
    const key = kind + tone
    if (!made.has(key)) made.set(key, SHAPES[kind](...CORAL[tone]))
    b.add(made.get(key), x, y - 0.1, z, yaw, scale)
  }
}

// A strand of kelp: short pieces that wander from side to side as if in a slow current.
function kelp(b, x, z, rand, h = 12, solid = false) {
  const phase = rand() * 6.28
  const lean = 0.5 + rand() * 0.7
  const G = pick([['#3f9a58', '#7cc85a', '#2f8050'], ['#5a9a3c', '#a4d050', '#45802f'], ['#2f9478', '#62c890', '#247a66']], rand)
  const at = (y) => [x + Math.sin(y * 0.42 + phase) * lean, z + Math.cos(y * 0.31 + phase) * lean * 0.7]
  const step = 1.8
  for (let y = 0; y < h; y += step) {
    const [px, pz] = at(y)
    const [qx, qz] = at(y + step)
    const thick = 0.5 - (y / h) * 0.24
    b.box((px + qx) / 2, y - 0.1, (pz + qz) / 2, thick, step + 0.25, thick, G[(y / step) & 1 ? 0 : 2], { stud: false, rz: -(qx - px) / step, rx: (qz - pz) / step })
    if (y > 1) for (const s of (y / step) % 2 < 1 ? [-1, 1] : [1]) { // blades
      const l = 1.9 - (y / h) * 0.8
      const a = phase + y * 0.8
      b.box(px + Math.cos(a) * s * l * 0.5, y + 0.5, pz - Math.sin(a) * s * l * 0.5, l, 0.12, 0.62, G[1], { yaw: a, rz: s * 0.5, stud: false })
    }
  }
  if (solid) solidPole(x, 0, z, 0.5, 4)
}
const grass = (b, x, z, rand) => { for (let i = 0; i < 4; i++) b.box(x + (rand() - 0.5) * 1.3, 0, z + (rand() - 0.5) * 1.3, 0.14, 0.7 + rand() * 1.1, 0.14, i & 1 ? '#4fae7a' : '#7cc85a', { stud: false, rx: (rand() - 0.5) * 0.7, rz: (rand() - 0.5) * 0.7 }) }

function starfish(b, x, z, rand, c) {
  const a0 = rand() * 6.28
  for (let i = 0; i < 5; i++) {
    const a = a0 + (i / 5) * 6.283
    b.box(x + Math.sin(a) * 0.5, 0, z + Math.cos(a) * 0.5, 0.42, 0.2, 0.95, c, { yaw: a, stud: false })
  }
  b.box(x, 0.12, z, 0.5, 0.14, 0.5, '#ffe6b8', { yaw: a0, stud: false })
}
function seashell(b, x, z, rand, s = 1) {
  b.at(x, 0, z, rand() * 6.28, () => {
    for (let i = 0; i < 5; i++) b.box(0, i * 0.12 * s, i * 0.28 * s, (1.2 - i * 0.22) * s, (0.7 - i * 0.12) * s, 0.32 * s, i & 1 ? '#fff4e4' : '#ffb9a4', { stud: false, bottom: true })
  })
}
// A chimney in the sand that breathes bubbles (air() below finds them in `vents`).
function vent(b, x, z, rand) {
  b.cyl(x, 0, z, 1.5, 0.7, 1.1, STONE[2], { seg: 7, yaw: rand(), top: '#174a5c' })
  b.cyl(x + 1.2, 0, z + 0.5, 0.8, 0.35, 0.6, STONE[0], { seg: 6, top: '#174a5c' })

}

// --- The Sunken Ship: a galleon broken in two, its mast fallen against the cliff ---
function ship(b, x, z, coral) {
  const hull = (bow) => {
    const v = new Vox(15, 15, 22)
    for (let k = 0; k < 22; k++) {
      const taper = bow && k > 10 ? ((k - 10) / 11) ** 1.7 : 0
      const lift = bow ? Math.floor(((k > 12 ? k - 12 : 0) ** 2) / 26) : k < 8 ? -Math.floor((8 - k) / 5) : 0
      const top = 9 + (bow ? lift : k < 9 ? 4 : 0)
      for (let y = 0; y <= top; y++) {
        const w = Math.round((3.4 + Math.min(4, Math.sqrt(y) * 1.7)) * (1 - taper * 0.92))
        if (y < Math.max(0, lift)) continue
        const broken = (bow ? k : 21 - k) < 4 && (y * 5 + k * 3) % 7 < 3 + (4 - (bow ? k : 21 - k)) // splintered edge
        if (broken) continue
        const c = y === top || y === 6 ? '#c99a5a' : WOOD[((y >> 1) + (k >> 3)) % 3]
        for (const s of [-1, 1]) {
          if ((k * 7 + y * 11 + (s > 0 ? 5 : 0)) % 53 === 0) continue // holes
          v.set(7 + s * w, y, k, c)
          if (y < 2 || taper > 0.8) for (let q = 0; q < w; q++) v.set(7 + s * q, y, k, c)
        }
        if (y === 6 && taper < 0.8) for (let q = -w + 1; q < w; q++) v.set(7 + q, 6, k, '#a07a50') // deck
      }
      if (k % 5 === 2 && taper < 0.7) for (const s of [-1, 1]) v.set(7 + s * 7, 7, k, '#5a3a24')
    }
    if (bow) v.box(6, 12, 19, 8, 13, 21, '#c99a5a')
    else { // the captain's windows
      v.box(3, 7, 0, 11, 12, 0, WOOD[2])
      for (const q of [3, 6, 9]) v.box(q, 8, 0, q + 1, 10, 0, '#ffe27a')
      v.box(0, 13, 0, 14, 13, 8, '#a07a50').box(1, 14, 0, 13, 14, 0, '#c99a5a')
    }
    for (const k of [6, 10, 14]) for (const s of [0, 14]) v.box(s, 4, k, s, 5, k + 1, '#2c1c14') // gun ports
    return meshVox(v, { unit: 0.72, pivot: [7.5, 0, bow ? 0 : 22], uvScale: 1.2, shade: [0.66, 1.05] })
  }
  b.at(x, 0, z, 0.16, () => {
    b.add(tilt(hull(true), -0.13, -0.2), 0.3, -0.7, 1.6, 0.14)
    b.add(tilt(hull(false), 0.1, 0.17), -0.4, -0.5, -1.4, -0.12)
    // Masts, one standing with a torn sail, one broken off
    b.box(-0.8, 3, -7.4, 0.9, 17, 0.9, WOOD[2], { rz: 0.1, stud: false })
    b.box(-1.5, 15, -7.4, 9.6, 0.5, 0.5, WOOD[1], { rz: 0.1, stud: false, bottom: true })
    b.box(-1.2, 9.4, -7.4, 7.4, 0.45, 0.45, WOOD[1], { rz: 0.1, stud: false, bottom: true })
    for (let i = 0; i < 6; i++) b.box(-4.9 + i * 1.35, 9.6 + [1.6, 0.2, 0, 0.9, 2.6, 0.5][i] + i * 0.13, -7.1, 1.38, 5.4 - [1.6, 0.2, 0, 0.9, 2.6, 0.5][i], 0.16, i & 1 ? '#efe4c4' : '#d8574a', { stud: false, rz: 0.1, bottom: true })
    b.cyl(-1.9, 18, -7.4, 1.4, 1.6, 1.1, WOOD[0], { seg: 8 })
    b.box(-2.1, 19.6, -7.4, 0.3, 3, 0.3, WOOD[2], { stud: false })
    b.box(-3.2, 21.2, -7.4, 2, 1.2, 0.1, '#2c2f3a', { stud: false })
    b.box(1, 1.6, 7, 0.8, 5, 0.8, WOOD[2], { rz: -0.3, stud: false })
    b.box(7.4, 0.1, -9, 0.8, 0.8, 11, WOOD[1], { yaw: 0.6, rx: -0.09, stud: false }) // the fallen mast
    // The bowsprit and an anchor on its chain
    b.box(0.6, 9.4, 18.6, 0.5, 0.5, 6, WOOD[1], { rx: -0.5, stud: false, bottom: true })
    // Cargo on the sand
    for (const [dx, dz, s] of [[5.8, -4, 1.3], [6.9, -5.4, 1], [5.9, -4.4, 0.9]]) b.box(dx, s === 0.9 ? 1.3 : 0, dz, s, s, s, WOOD[1], { yaw: dz, top: '#c99a5a' })
    for (const [dx, dz] of [[6.4, 6.4], [7.4, 7.2]]) {
      b.cyl(dx, 0, dz, 0.55, 0.65, 0.7, WOOD[0], { seg: 9 })
      b.cyl(dx, 0.7, dz, 0.65, 0.55, 0.7, WOOD[0], { seg: 9, top: '#c99a5a' })
      b.cyl(dx, 0.6, dz, 0.7, 0.7, 0.2, '#3c4450', { seg: 9 })
    }
    b.box(6.2, 0, -1, 2, 0.9, 1.2, WOOD[0], { yaw: 0.4 }) // an open chest full of gold
    b.box(6.2, 0.85, -1, 1.6, 0.25, 0.85, '#ffd23c', { yaw: 0.4, glow: true, stud: false })
    b.box(5.95, 0.9, -1.55, 2, 1.1, 0.3, WOOD[2], { yaw: 0.4, rx: -0.35 })
    for (let i = 0; i < 9; i++) b.box(6 + Math.sin(i * 2.1) * 1.9, 0, -0.6 + Math.cos(i * 2.1) * 1.5, 0.3, 0.1, 0.3, '#ffd23c', { yaw: i, stud: false })
  })
  for (const [kind, dx, dz, tone, s, y] of [['branch', -3.6, 12, 0, 0.7, 0], ['tubes', 5, -12.5, 3, 0.8, 0], ['fan', 5.6, 13, 2, 0.8, 0], ['brain', 4.4, -8, 4, 0.6, 0], ['anemone', 1, 3.4, 5, 0.5, 4], ['branch', -2, -11, 1, 0.4, 7.6]]) coral(b, kind, x + dx, z + dz, tone, s, dx, y)
  solidBox(x + 0.8, 0, z + 8.2, 8, 8, 13, 0.25)
  solidBox(x - 1.2, 0, z - 8, 9, 9, 14, 0.05)
}

// --- The Giant Clam: two ribbed shells taller than a house, and a pearl -----------
function clam(b, x, z, yaw) {
  const shell = (upper) => {
    const v = new Vox(25, 9, 19)
    for (let i = 0; i < 25; i++) for (let k = 0; k < 19; k++) {
      const a = Math.atan2(i - 12, k + 1)
      const r = Math.hypot((i - 12) / 12.4, (k + 1) / 19) + Math.abs(Math.sin(a * 5.5)) * 0.07
      if (r > 1.02) continue
      const rib = Math.abs(Math.sin(a * 5.5)) < 0.5 ? 1 : 0
      const y = 2 * Math.round(3.3 * Math.sqrt(Math.max(0, 1 - r * r * 0.96)))
      v.box(i, Math.max(0, y - 1), k, i, y + rib, k, r > 0.9 ? '#fff4e4' : rib ? (upper ? '#f2a7c0' : '#e08fae') : Math.floor(r * 4) & 1 ? '#c86f98' : '#d98aac').set(i, Math.max(0, y - 1), k, '#ff9fc4')
    }
    return meshVox(v, { unit: 0.46, pivot: [12.5, 0, 0], uvScale: 0.77, shade: [0.85, 1.05] })
  }
  const flesh = new Vox(23, 4, 17)
  flesh.each((i, y, k) => {
    const a = Math.atan2(i - 11, k)
    const r = Math.hypot((i - 11) / 11, k / 16.4)
    return r < 0.94 + Math.sin(a * 13) * 0.06 && y < 1 + r * 2.8 ? (r > 0.8 ? '#5ff0e0' : r > 0.6 ? '#7a4ce0' : '#a45cf0') : undefined
  })
  const pearl = new Vox(11, 11, 11)
  pearl.ball(5.5, 5.5, 5.5, 5.4, 5.4, 5.4, (i, y) => (y > 7 ? '#ffffff' : y > 3 ? '#fff0fa' : '#e4d4ff'), 2)
  b.at(x, 0, z, yaw, () => {
    const lower = shell(false)
    b.add(tilt(lower, Math.PI, 0), 0, 3.1, -4, Math.PI) // upside down: the bowl
    b.add(tilt(shell(true), -1.02, 0), 0, 3.2, -4.4)
    b.add(meshVox(flesh, { unit: 0.46, pivot: [11.5, 0, 0], shade: [0.9, 1.1] }), 0, 2.3, -4)
    b.add(meshVox(pearl, { unit: 0.24, shade: [0.94, 1.05] }), 0, 3, -0.4, 0.3, 1, null, true)
    b.box(0, 2.2, -4.8, 6, 1.8, 1.4, '#c86f98')
  })
  solidPole(x, 0, z, 4.6, 5)
}

// --- The Kelp Temple: a ring of columns before a shrine, half fallen ---------------
function column(b, x, z, h, rand, top = true) {
  b.box(x, 0, z, 2.6, 0.7, 2.6, '#d8d2b8')
  b.cyl(x, 0.7, z, 0.95, 0.8, h, '#efe8d0', { seg: 10 })
  for (let i = 0; i < 5; i++) b.box(x + Math.sin(i * 1.26) * 0.88, 0.8, z + Math.cos(i * 1.26) * 0.88, 0.16, h * 0.96, 0.16, '#cfc8ac', { yaw: i * 1.26, stud: false })
  if (top) {
    b.box(x, h + 0.6, z, 2.1, 0.5, 2.1, '#d8d2b8', { bottom: true, stud: false })
    b.box(x, h + 1.05, z, 2.6, 0.6, 2.6, '#efe8d0', { bottom: true })
  } else b.box(x + 0.2, h + 0.4, z, 1.2, 0.8, 1, '#e0d9bf', { yaw: 0.6, rz: 0.3, stud: false })
  for (let i = 0; i < 6; i++) { // weed winding up
    const a = i * 1.1 + x
    b.box(x + Math.sin(a) * 0.95, 0.9 + (i / 6) * h * 0.9, z + Math.cos(a) * 0.95, 0.9, h / 7, 0.24, i & 1 ? '#4fae6a' : '#2f8a5a', { yaw: a, rz: 0.4, stud: false })
  }
  if (rand() < 0.6) b.box(x, 0, z + 1.6, 1.3, 0.5, 0.8, '#5fc08a', { yaw: rand() })
  solidPole(x, 0, z, 1.1, h)
}
function temple(b, x, z, rand) {
  b.at(x, 0, z, Math.PI / 2, () => { // the front looks east, to the path
    b.box(0, 0, 0, 17, 0.14, 14, '#c9d6c0')
    b.box(0, 0.12, -0.4, 14.6, 0.1, 11.6, '#e4e4cc')
    b.ring(0, 0.24, 0.5, 2.6, 3.2, '#38a8a0', { seg: 24 })
    b.ring(0, 0.24, 0.5, 1.2, 1.7, '#ffcf5a', { seg: 20 })
    for (let i = 0; i < 8; i++) b.poly(0.245, [[Math.sin(i * 0.785 + 0.16) * 1.8, 0.5 + Math.cos(i * 0.785 + 0.16) * 1.8], [Math.sin(i * 0.785 - 0.16) * 1.8, 0.5 + Math.cos(i * 0.785 - 0.16) * 1.8], [Math.sin(i * 0.785) * 2.5, 0.5 + Math.cos(i * 0.785) * 2.5]], '#38a8a0', { stud: false })
    // Roof over the back half, a gable with a glowing eye of glass
    b.box(0, 11.2, -4.6, 15.4, 1.3, 4.6, '#efe8d0', { bottom: true })
    b.box(0, 12.4, -4.6, 16.2, 0.6, 5.4, '#d8d2b8', { bottom: true })
    for (let i = 0; i < 5; i++) b.box(0, 13 + i * 0.85, -4.6, 14.6 - i * 3, 0.9, 4.4 - i * 0.2, i & 1 ? '#e4dcc0' : '#efe8d0')
    b.box(0, 13.6, -2.32, 1.9, 1.9, 0.2, '#38a8a0', { rz: 0.785, stud: false, bottom: true })
    b.box(0, 13.95, -2.24, 1.2, 1.2, 0.2, '#8dfff0', { rz: 0.785, glow: true, stud: false, bottom: true })
    for (let i = 0; i < 9; i++) b.box(-7 + i * 1.75, 11.3 - 1.4 - (i % 3) * 1.1, -2.2, 0.5, 1.6 + (i % 3) * 1.1, 0.14, i & 1 ? '#4fae6a' : '#7cc85a', { stud: false, bottom: true }) // weed hanging from the roof
    // The shrine: a stone shell holding a light
    b.box(0, 0, -4.8, 4.6, 1.2, 2.6, '#38808c')
    b.box(0, 1.2, -4.8, 3.6, 0.8, 2, '#4f97a6')
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; b.box(Math.sin(a) * 1.7, 1.9 + Math.cos(a) * 0.9, -5.4, 0.62, 2.4, 0.4, i & 1 ? '#ffd9c0' : '#f2a0a6', { rz: -a, stud: false }) }
    b.cyl(0, 2, -4.7, 0.75, 0.9, 0.7, '#8dfff0', { seg: 10, glow: true })
    b.cyl(0, 2.7, -4.7, 0.9, 0.3, 0.7, '#d8fff8', { seg: 10, glow: true })
    // A fallen column in drums
    for (let i = 0; i < 3; i++) b.box(4.4 + i * 1.7, 0.1, 6.6 + i * 0.7, 1.5, 1.6, 1.6, i & 1 ? '#d8d2b8' : '#efe8d0', { yaw: 0.4 + i * 0.2, stud: false })
  })
  const place = (dx, dz) => [x + dz, z - dx] // the same turn as above
  for (const [dx, dz, h, top] of [[-7, -5, 9.6, 1], [7, -5, 9.6, 1], [-3.6, -6.2, 9.6, 1], [3.6, -6.2, 9.6, 1], [-7, 0, 9.2, 1], [7, 0, 5, 0], [-7, 5, 7, 0], [7, 5, 2.6, 0]]) column(b, ...place(dx, dz), h, rand, top)
  solidBox(x - 4.8, 0, z, 2.6, 3, 4.6)
  for (const [dx, dz] of [[-9.6, -4], [-10.4, 1], [9.8, -3], [10.6, 2], [-9.6, 6]]) kelp(b, ...place(dx, dz), rand, 11 + rand() * 5)
}

// Fish in a ring, seen from below; the school turns as one mesh.
function school(rand, n, r, colors) {
  const b = new Builder(400)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rand() * 0.3
    const d = r * (0.75 + rand() * 0.5)
    const c = colors[i % colors.length]
    const s = 0.7 + rand() * 0.6
    b.at(Math.sin(a) * d, rand() * 3.4, Math.cos(a) * d, a + 1.571, () => {
      b.box(0, 0, 0, 0.3 * s, 0.75 * s, 1.3 * s, c, { stud: false, bottom: true })
      b.box(0, 0.1 * s, 0.1 * s, 0.34 * s, 0.55 * s, 0.24 * s, '#fff6e0', { stud: false })
      b.box(0, -0.05 * s, -0.95 * s, 0.12 * s, 0.85 * s, 0.4 * s, c, { stud: false, bottom: true })

    })
  }
  const group = new Group()
  group.add(...b.finish({ castShadow: false }).children)
  return group
}

// Slanting shafts of sunlight: bright at the surface, gone before they reach the sand.
function lightShafts(list) {
  const pos = []
  const col = []
  for (const [x, z, w, k] of list) for (const t of [0, 1.05, 2.1]) {
    const dx = Math.cos(t) * w
    const dz = Math.sin(t) * w
    const p = [[x - dx * 1.7, 0.3, z - dz * 1.7, 0], [x + dx * 1.7, 0.3, z + dz * 1.7, 0], [x + dx + 9, 34, z + dz - 5, k], [x - dx + 9, 34, z - dz - 5, k]]
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(p[i][0], p[i][1], p[i][2])
      col.push(p[i][3] * 0.2, p[i][3] * 0.3, p[i][3] * 0.32)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  const m = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
  m.userData.ownMaterial = true
  return m
}

export async function build(detail) {
  const L = WILD.ocean
  const rand = mulberry32(83)
  const b = new Builder()
  const small = new Builder(70) // kelp, grass and shells: they cast no shadow
  const coral = corals()
  const { home } = L
  const [wreck, shellAt, shrine] = L.places
  ground(b, -60, -120, 60, 72, '#f0dfae', '#e6d29c')
  // Light through the waves draws a net on the sand.
  for (let i = 0; i < 26; i++) {
    const x = (rand() - 0.5) * 92
    const z = 60 - rand() * 116
    const r = 1.6 + rand() * 2.6
    b.ring(x, 0.02 + (i % 5) * 0.004, z, r * 0.8, r, SAND, { seg: 7 })
    b.ring(x + r * 1.5, 0.02 + (i % 5) * 0.004, z + r * 0.5, r * 0.55, r * 0.72, SAND, { seg: 6 })
  }

  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-49, 42], [-51, 8], [-50, -32], [-49, -60], [-34, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'ocean', LOOK, nautilus)
  gateway(b, 'ocean', LOOK, coralPillar(coral))
  const prev = backArch(b, 'ocean', LOOK)
  await nextFrame()

  ship(b, wreck.x - 8.4, wreck.z - 1, coral)
  await nextFrame()
  clam(b, shellAt.x + 2.4, shellAt.z, -Math.PI / 2)
  for (const [kind, dx, dz, tone, s] of [['fan', 5.5, -6.6, 5, 1.2], ['branch', 6, 6.4, 4, 1.1], ['anemone', 0, 6.4, 1, 0.8], ['tubes', 0.6, -6.6, 2, 0.8]]) coral(b, kind, shellAt.x + dx, shellAt.z + dz, tone, s, dx)
  temple(b, shrine.x - 0.5, shrine.z, rand)
  await nextFrame()

  // --- Reefs: heaps of rock covered in every kind of coral, along both sides ---
  const kinds = Object.keys(SHAPES).slice(1)
  const reef = (x, z, s) => {
    rock(b, x, z, rand, s, STONE)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + rand() * 1.2
      const d = (2.6 + rand() * 1.4) * s
      coral(b, pick(kinds, rand), x + Math.sin(a) * d, z + Math.cos(a) * d, Math.floor(rand() * 6), (0.5 + rand() * 0.5) * s, a)
    }
    coral(b, pick(['branch', 'tubes', 'fan'], rand), x, z, Math.floor(rand() * 6), 0.6 * s, rand() * 6, 2 * s)
  }
  for (const [x, z, s] of [[-42, 38, 1.5], [41, 40, 1.7], [42, 14, 1.5], [24, 14, 0.8], [-22, 40, 0.8], [43, -28, 1.5], [-21, -14, 0.9], [18, -26, 0.8], [40, -54, 1.5], [-22, -60, 1]]) reef(x, z, s)
  await nextFrame()
  // Great table and fan corals that stand over the traveller's head
  for (const [kind, x, z, tone, s] of [['table', -40, 45, 1, 2], ['fan', 34, 24, 2, 2.1], ['tree', 46, 8, 0, 2], ['tubes', -41, -10, 3, 1.9], ['table', 44, -42, 4, 2.1], ['tree', 30, -34, 1, 1.7], ['fan', -45, -27, 5, 1.8], ['tree', 28, 48, 0, 1.7], ['table', -27, 50, 5, 1.6]]) {
    coral(b, kind, x, z, tone, s, rand() * 3)
    solidPole(x, 0, z, 0.8 * s, 5)
  }
  // Kelp forests
  for (const [cx, cz, n] of [[-44, 26, 5], [45, 28, 6], [44, 2, 5], [-45, -30, 5], [38, -62, 6], [-38, -64, 6], [-36, 47, 4], [36, 52, 4], [42, -20, 4]]) for (let i = 0; i < n; i++) {
    kelp(small, cx + (rand() - 0.5) * 9, cz + (rand() - 0.5) * 9, rand, 9 + rand() * 8, i === 0)
  }
  await nextFrame()

  // --- Small things on the sand ---
  scatter('ocean', rand, 13 * detail, 1.2, (x, z, i) => coral(b, kinds[i % 6], x, z, i % 5, 0.32 + rand() * 0.3, rand() * 6))
  scatter('ocean', rand, 16 * detail, 0.8, (x, z, i) => starfish(small, x, z, rand, ['#ff7a4a', '#f05a8a', '#ffb53a'][i % 3]))
  scatter('ocean', rand, 14 * detail, 0.8, (x, z) => seashell(small, x, z, rand, 0.7 + rand() * 0.6))
  scatter('ocean', rand, 54 * detail, 0.6, (x, z) => grass(small, x, z, rand))
  scatter('ocean', rand, 26 * detail, 0.4, (x, z) => tuft(small, x, z, rand, '#f58aa0'))
  scatter('ocean', rand, 24 * detail, 0.8, (x, z, i) => b.box(x, 0, z, 0.5 + rand(), 0.25 + rand() * 0.4, 0.5 + rand() * 0.8, STONE[i % 3], { yaw: rand() * 3 }))
  const vents = []
  scatter('ocean', rand, 9, 2, (x, z) => { vent(b, x, z, rand); vents.push([x, z]) })
  // A pool of blue light around the clam
  const water = new Builder(400)
  water.poly(0.07, blob(shellAt.x + 1, shellAt.z, 8.4), '#6fe0ec', { stud: true })

  pad(b, home.x, home.z, Math.PI, 3.4, 'ocean', true)
  const group = b.finish()
  group.add(...small.finish({ castShadow: false }).children)
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  group.add(lightShafts([[-24, 26, 3, 0.2], [20, 18, 2.4, 0.16], [-14, -4, 2.6, 0.17], [26, -14, 3.2, 0.2], [-30, -40, 3.4, 0.24], [12, -44, 2.6, 0.17], [shellAt.x - 4, shellAt.z + 4, 2.4, 0.26], [-8, -84, 4, 0.2], [14, -76, 3, 0.16]]))
  const schools = [[-20, 12, 10, 9, ['#ffb53a', '#ff8a3c']], [24, 11, -24, 11, ['#5ad0ff', '#ffe27a', '#ff7aa8']], [-6, 17, -62, 13, ['#c8e4f0', '#9fc8e0']]].map(([x, y, z, r, colors], i) => {
    const s = school(rand, Math.round(13 * Math.max(0.5, detail)), r, colors)
    s.position.set(x, y, z)
    s.userData.speed = [0.22, 0.17, 0.13][i]
    group.add(s)
    return s
  })
  const door = createDoor('ocean', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    motes: '#d8fbff',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('ocean'),
    // The fish face the way a positive turn carries them.
    update(dt) {
      for (const s of schools) s.rotation.y += s.userData.speed * dt
    },
    // Bubbles rise from the sand, streams of them from the chimneys; specks drift by.
    air(particles, x, z, SPRITE) {
      const r = Math.random()
      if (r < 0.6) particles.spawn(x, 0.2, z, (Math.random() - 0.5) * 0.4, 1.3 + Math.random(), (Math.random() - 0.5) * 0.4, 4.5, 0.12, 0.3 + Math.random() * 0.25, '#d8fbff', SPRITE.ring, 0.45)
      else particles.spawn(x, 0.6 + Math.random() * 5, z, 0.35, 0.05, 0.2, 5, 0.08, 0.12, '#fff8d8', SPRITE.dot, 0.6)
      const v = vents[Math.floor(Math.random() * vents.length)]
      if (v && Math.hypot(v[0] - x, v[1] - z) < 34) particles.spawn(v[0], 1.2, v[1], (Math.random() - 0.5) * 0.5, 2 + Math.random(), (Math.random() - 0.5) * 0.5, 4, 0.2, 0.55, '#e8fdff', SPRITE.ring, 0.5)
    },
  }
}

const blob = (x, z, r) => Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * 6.283
  const k = r * (1 + Math.sin(a * 3 + 1) * 0.1)
  return [x + Math.sin(a) * k, z + Math.cos(a) * k]
})

// The floor: a nautilus, its chambers in rose and pearl, inside a ring of waves.
function nautilus(b, x, z, r) {
  const R = (t) => 1.25 * Math.exp(t * 0.158)
  const N = 54
  const at = (t, k) => [x + Math.sin(t) * R(t) * k, z + Math.cos(t) * R(t) * k]
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * 15.6
    const t1 = ((i + 1) / N) * 15.6
    const inner = Math.exp(-0.158 * 6.283)
    b.poly(0.256, [at(t0, 1), at(t1, 1), at(t1, inner), at(t0, inner)], (i >> 1) & 1 ? '#f2a0a6' : '#ffd9cf', { stud: false })
    b.poly(0.266, [at(t0, 1), at(t1, 1), at(t1, 0.93), at(t0, 0.93)], '#c8607a', { stud: false })
    if (i % 2 === 0 && i > 8) b.poly(0.268, [at(t0, 0.95), at(t0 + 0.05, 0.95), at(t0 + 0.28, inner), at(t0 + 0.23, inner)], '#c8607a', { stud: false })
  }
  for (let i = 0; i < 26; i++) { // waves along the edge
    const a = (i / 26) * 6.283
    const p = (d, q) => [x + Math.sin(a + q) * d, z + Math.cos(a + q) * d]
    b.poly(0.258, [p(r - 3.1, 0.14), p(r - 5.4, 0.1), p(r - 5.4, -0.1)], i & 1 ? '#3a9fb0' : '#5fc0cc', { stud: false })
  }
}
// Pillars: a stone stem that the reef has claimed, a glowing pearl in the open shell on top.
const coralPillar = (coral) => (b, x, z, side) => {
  b.box(x, 0, z, 5, 1.4, 5, '#c9a878')
  b.cyl(x, 1.4, z, 2, 1.6, 13, '#e6d6b4', { seg: 10, stud: true })
  for (const y of [4.6, 9.4]) b.cyl(x, y, z, 2.2, 2.2, 0.7, '#3a8fa0', { seg: 10 })
  b.cyl(x, 14.4, z, 1.7, 3, 1.4, '#e6d6b4', { seg: 10 })
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283
    b.box(x + Math.sin(a) * 2.5, 15.5, z + Math.cos(a) * 2.5, 1.5, 2.2, 0.5, i & 1 ? '#f2a0a6' : '#ffd9cf', { yaw: a, rx: 0.35, stud: false })
  }
  b.cyl(x, 15.8, z, 1, 1.4, 0.9, '#bffcff', { seg: 10, glow: true })
  b.cyl(x, 16.7, z, 1.4, 0.4, 1.1, '#ffffff', { seg: 10, glow: true })
  coral(b, 'branch', x + 1.6, z + 2.2, side > 0 ? 0 : 5, 0.8, 0, 1.3)
  coral(b, 'tubes', x - 1.8, z + 2, 3, 0.7, 1, 1.3)
  coral(b, 'brain', x + 2.2, z - 1.6, 2, 0.6, 0, 1.3)
  coral(b, 'fan', x, z + 2, 4, 0.7, 0, 5)
}
