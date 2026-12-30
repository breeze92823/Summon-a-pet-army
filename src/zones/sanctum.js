// Zone 9: a temple garden by moonlight, running north to the gate under a great moon.
import { Mesh } from 'three'
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { bush, freeSpot, ground, nextFrame, pad, rock, scatter, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#a19bca', '#aca6d6', '#958fc0', '#b7b1de'], cap: '#a5d0dc', rise: 5.2 },
  arena: { side: '#6f78ae', top: '#c9cfe9', ring: '#8d96c8', rim: '#bfe2ff' },
  gate: { wall: '#7a72ac', cap: '#a5d0dc', frame: '#dfe3f5', trim: '#8f9ace', slab: '#8d97c6' },
}
const STONE = ['#e4e7f6', '#d3d8ee', '#c2c8e4']
const SILVER = '#a9b2dc'
const NAVY = '#3d4687'
const MOON = '#fff4cc'
const GLOW = '#bfe2ff'
const LAMP = '#ffdf9a'
const TAU = Math.PI * 2

const bricks = (v, unit, shade = [0.8, 1.08]) => meshVox(v, { unit, uvScale: unit / STUD, shade })

// A crescent or full moon standing up, as a flat picture in blocks; `cut` moves the shadow over it.
function moonDisc(n, cut) {
  const v = new Vox(n, n, 2)
  const c = n / 2
  const seas = [[0.36, 0.62, 0.17], [0.62, 0.7, 0.1], [0.58, 0.38, 0.2], [0.3, 0.32, 0.08], [0.74, 0.52, 0.07]]
  return v.each((x, y, z) => {
    const a = x + 0.5 - c
    const b = y + 0.5 - c
    if (Math.hypot(a, b) > c - 0.2 || (cut && Math.hypot(a - cut * c, b - cut * c * 0.5) < c * 0.8)) return
    return z && seas.some(([sx, sy, r]) => Math.hypot(x / n - sx, y / n - sy) < r) ? '#e6d9b4' : MOON
  })
}
// A ring standing up, for the star dial and the gate.
function hoop(n, thick, css) {
  const v = new Vox(n, n, 1)
  return v.each((x, y) => {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2)
    return r <= n / 2 && r > n / 2 - thick ? css : undefined
  })
}

// --- Building blocks of the garden ---------------------------------------------------
function columnAt(b, x, z, h, broken = false) {
  b.box(x, 0, z, 2, 0.6, 2, STONE[1])
  b.cyl(x, 0.6, z, 0.78, 0.7, 0.5, SILVER, { seg: 10 })
  b.cyl(x, 1.1, z, 0.58, 0.48, h - 1.9, STONE[0], { seg: 10 })
  if (broken) b.box(x + 0.1, h - 0.9, z, 0.7, 0.6, 0.6, STONE[1], { rz: 0.4 })
  else {
    b.cyl(x, h - 0.8, z, 0.5, 0.85, 0.4, SILVER, { seg: 10 })
    b.box(x, h - 0.4, z, 1.8, 0.4, 1.8, STONE[1], { bottom: true })
  }
  solidPole(x, 0, z, 0.8, h)
}
// A row of slender columns joined by round arches, starting at x, z.
function arcade(b, x, z, yaw, n, h = 9, span = 5.6) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  for (let i = 0; i <= n; i++) columnAt(b, x + c * i * span, z - s * i * span, h)
  b.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * span
      const r = span / 2 - 0.35
      for (let k = 0; k < 7; k++) {
        const a = ((k + 0.5) / 7) * Math.PI
        b.box(cx + Math.cos(a) * r, h + Math.sin(a) * r - 0.4, 0, 0.8, 1.3, 1.1, k === 3 ? SILVER : STONE[k & 1], { rz: a, bottom: true, stud: false })
      }
      b.box(cx, h + r + 0.1, 0, span, 0.6, 1.4, STONE[1], { bottom: true })
      // A lantern hangs under every arch
      b.box(cx, h + r - 1.5, 0, 0.08, 1.4, 0.08, NAVY, { stud: false })
      lantern(b, cx, h + r - 2.5, 0, 0.9)
    }
  })
}
function lantern(b, x, y, z, s = 1, color = LAMP) {
  b.box(x, y, z, 0.62 * s, 0.75 * s, 0.62 * s, color, { glow: true, stud: false, bottom: true })
  b.box(x, y + 0.75 * s, z, 0.86 * s, 0.16 * s, 0.86 * s, NAVY, { stud: false, bottom: true })
  b.box(x, y - 0.12 * s, z, 0.7 * s, 0.14 * s, 0.7 * s, NAVY, { stud: false, bottom: true })
}
function stoneLantern(b, x, z, s = 1) {
  b.box(x, 0, z, 1.5 * s, 0.4 * s, 1.5 * s, STONE[2])
  b.cyl(x, 0.4 * s, z, 0.35 * s, 0.3 * s, 1.4 * s, STONE[1], { seg: 6 })
  b.box(x, 1.8 * s, z, 1.3 * s, 0.25 * s, 1.3 * s, STONE[2], { bottom: true })
  b.box(x, 2.05 * s, z, 0.8 * s, 0.8 * s, 0.8 * s, LAMP, { glow: true, stud: false })
  for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(x + i * 0.42 * s, 2.05 * s, z + k * 0.42 * s, 0.2 * s, 0.8 * s, 0.2 * s, STONE[2], { stud: false })
  b.cyl(x, 2.85 * s, z, 1.15 * s, 0.3 * s, 0.6 * s, STONE[1], { seg: 4, yaw: 0.785 })
  b.box(x, 3.4 * s, z, 0.3 * s, 0.4 * s, 0.3 * s, SILVER, { stud: false })
  solidPole(x, 0, z, 0.6 * s, 3.4 * s)
}
// Posts along the way with paper lanterns swinging on a line between them.
function lanternLine(b, x, z0, z1, step) {
  let last = null
  for (let z = z0; z >= z1; z -= step) {
    if (!freeSpot('sanctum', x + Math.sign(x), z, 0.4)) {
      last = null
      continue
    }
    b.box(x, 0, z, 0.7, 0.35, 0.7, STONE[2], { stud: false })
    b.box(x, 0, z, 0.26, 4.6, 0.26, NAVY, { stud: false })
    b.box(x, 4.4, z, 0.5, 0.3, 0.5, GLOW, { stud: false, glow: true })
    if (last !== null && last - z <= step * 1.1) {
      let py = 4.4
      for (let k = 1; k <= 6; k++) {
        const y = 4.4 - Math.sin((k / 6) * Math.PI) * 0.9
        b.box(x, (py + y) / 2, last - (k - 0.5) * (step / 6), 0.07, 0.07, step / 6 + 0.1, NAVY, { stud: false, rx: Math.atan2(y - py, step / 6), bottom: true })
        if (k < 6 && k & 1) lantern(b, x, y - 0.95, last - k * (step / 6), 0.85, k === 3 ? '#ffc9d8' : LAMP)
        py = y
      }
    }
    last = z
  }
}

// White blossom in flat clouds on a dark, crooked trunk.
const BLOOM = ['#ffffff', '#f3ecff', '#ffdcee']
function blossomCrown(seed) {
  const v = new Vox(20, 9, 18)
  const at = (k) => Math.sin(seed * 9.1 + k * 5.3)
  for (const [i, [x, y, z, r]] of [[6, 3, 6, 5], [13, 4, 10, 5.6], [8, 5.5, 12, 4.6], [14, 2.6, 5, 3.8], [9, 6.6, 8, 4]].entries()) {
    v.ball(x + at(i), y, z + at(i + 7), r, r * 0.42, r, (a, h) => (h > y ? BLOOM[0] : BLOOM[1]), 3.2)
  }
  for (let i = 0; i < 9; i++) { // sprays hanging from the rim
    const x = Math.floor((at(i) * 0.4 + 0.5) * 19)
    const z = Math.floor((at(i + 20) * 0.4 + 0.5) * 17)
    for (let y = 1; y < 6; y++) if (v.at(x, y, z) && !v.at(x, y - 1, z)) v.box(x, Math.max(0, y - 2), z, x, y - 1, z, BLOOM[2])
  }
  return bricks(v, 0.42, [0.86, 1.08])
}
function blossomTree(b, crowns, x, z, rand, s = 1) {
  const c = '#4c4270'
  b.at(x, 0, z, rand() * TAU, () => {
    b.box(0, 0, 0, 1.3 * s, 2.6 * s, 1.2 * s, c, { rz: 0.16, shade: 0.7 })
    b.box(-0.35 * s, 2.2 * s, 0, 1 * s, 2.8 * s, 1 * s, c, { rz: -0.32 })
    b.box(1.2 * s, 3.4 * s, 0.4 * s, 3.4 * s, 0.55 * s, 0.6 * s, c, { rz: 0.5, bottom: true })
    b.box(-1.1 * s, 3.2 * s, -0.5 * s, 2.6 * s, 0.5 * s, 0.5 * s, c, { rz: -0.6, bottom: true })
    b.box(0.6 * s, 0, 0.5 * s, 1.8 * s, 0.4 * s, 0.7 * s, c, { yaw: 0.6 })
    b.box(-0.7 * s, 0, -0.4 * s, 1.6 * s, 0.4 * s, 0.6 * s, c, { yaw: 0.4 })
    b.add(crowns[Math.floor(rand() * crowns.length)], 0.3 * s, 4.2 * s, 0, 0, s)
    for (let i = 0; i < 6; i++) { // petals on the grass
      const a = rand() * TAU
      const r = (1.4 + rand() * 3.4) * s
      b.box(Math.sin(a) * r, 0.02, Math.cos(a) * r, 0.3, 0.04, 0.22, BLOOM[i % 3], { yaw: a, stud: false })
    }
  })
  solidPole(x, 0, z, 0.9 * s, 5)
}
function bamboo(b, x, z, rand, n = 6) {
  for (let i = 0; i < n; i++) {
    const px = x + (rand() - 0.5) * 3
    const pz = z + (rand() - 0.5) * 3
    const h = 6 + rand() * 5
    const lean = (rand() - 0.5) * 0.14
    b.cyl(px, 0, pz, 0.17, 0.14, h, i & 1 ? '#6fb3b8' : '#83c4c2', { seg: 4, cap: false })
    for (let k = 1; k < 3; k++) b.box(px, (h * k) / 3, pz, 0.42, 0.1, 0.42, '#d6f2ee', { stud: false })
    for (let k = 0; k < 4; k++) b.box(px + Math.sin(k * 1.9 + i) * 0.7, h * (0.62 + k * 0.1), pz + Math.cos(k * 1.9 + i) * 0.7, 1.5, 0.08, 0.36, k & 1 ? '#8fd8cf' : '#a8e6dc', { yaw: k * 1.9 + i, rz: lean + 0.35, stud: false, bottom: true })
  }
  solidPole(x, 0, z, 1.2, 5)
}
function moonflowers(b, x, z, rand) {
  for (let i = 0; i < 5; i++) {
    const px = x + (rand() - 0.5) * 2.6
    const pz = z + (rand() - 0.5) * 2.6
    const h = 0.4 + rand() * 0.5
    b.box(px, 0, pz, 0.08, h, 0.08, '#6f9fb8', { stud: false })
    b.cyl(px, h, pz, 0.08, 0.3, 0.24, i % 3 ? '#cfe4ff' : '#e6ccff', { seg: 5, glow: true })
  }
}
// A small shrine with three curved roofs.
function pagoda(b, x, z, yaw, s = 1) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 9 * s, 0.7 * s, 9 * s, STONE[2])
    b.box(0, 0, 5 * s, 3.4 * s, 0.4 * s, 1.8 * s, STONE[1])
    let y = 0.7 * s
    for (let i = 0; i < 3; i++) {
      const w = (6 - i * 1.4) * s
      const h = (3 - i * 0.5) * s
      b.box(0, y, 0, w * 0.8, h, w * 0.8, i ? '#8f7fd0' : '#9c8cdc', { stud: false })
      for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.box(u * w * 0.44, y, v * w * 0.44, 0.45 * s, h, 0.45 * s, STONE[0], { stud: false })
      for (const u of [-1, 1]) {
        b.box(u * w * 0.2, y + h * 0.25, w * 0.4 + 0.04, w * 0.2, h * 0.5, 0.12, LAMP, { glow: true, stud: false })
        b.box(u * (w * 0.4 + 0.04), y + h * 0.25, 0, 0.12, h * 0.5, w * 0.4, LAMP, { glow: true, stud: false })
      }
      y += h
      b.cyl(0, y, 0, w * 0.98, w * 0.62, 0.7 * s, NAVY, { seg: 4, yaw: 0.785, stud: true })
      b.cyl(0, y + 0.7 * s, 0, w * 0.62, w * 0.42, 0.7 * s, '#4c569e', { seg: 4, yaw: 0.785 })
      for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { // corners turned up, a bell on each
        b.box(u * w * 0.68, y + 0.1 * s, v * w * 0.68, 0.7 * s, 0.4 * s, 0.7 * s, '#ffd98a', { stud: false, bottom: true })
      }
      y += 1.3 * s
    }
    b.cyl(0, y, 0, 0.35 * s, 0.05, 2.4 * s, '#ffd98a', { seg: 6 })
    b.box(0, y + 1 * s, 0, 0.8 * s, 0.8 * s, 0.8 * s, GLOW, { glow: true, stud: false, yaw: 0.785 })
  })
  solidBox(x, 0, z, 7 * s, 8 * s, 7 * s, yaw)
}
// Paving along a line of points: slabs of two tones, a little uneven at the edges.
function paving(b, rand, points, w, y = 0.05) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i]
    const [bx, bz] = points[i + 1]
    const len = Math.hypot(bx - ax, bz - az)
    const n = Math.round(len / 2.6)
    const yaw = Math.atan2(bx - ax, bz - az)
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      b.at(ax + (bx - ax) * t, 0, az + (bz - az) * t, yaw, () => {
        const cut = (k & 1 ? 0.22 : -0.22) * w
        const l = len / n / 2 - 0.09
        for (const [x0, x1] of [[-w / 2 - rand() * 0.5, cut - 0.09], [cut + 0.09, w / 2 + rand() * 0.5]]) b.poly(y, [[x0, -l], [x0, l], [x1, l], [x1, -l]], STONE[Math.floor(rand() * 3)], { stud: false })
      })
    }
  }
}

// --- The three landmarks ---------------------------------------------------------------
// Place 0: a round pool that holds the moon, a crescent of silver behind it.
function moonPool(b, water, x, z) {
  const oval = (r) => Array.from({ length: 24 }, (_, i) => [x + Math.sin((i / 24) * TAU) * r, z + Math.cos((i / 24) * TAU) * r])
  b.ring(x, 0.06, z, 6.4, 8.6, STONE[1], { seg: 32 })
  b.ring(x, 0.07, z, 7.6, 7.9, GLOW, { seg: 32, glow: true })
  b.poly(0.03, oval(6.6), '#2c3f8c', { stud: false })
  b.ring(x, 0.05, z, 0, 3.4, MOON, { seg: 28, glow: true })
  for (const [dx, dz, r] of [[-1, 0.8, 0.8], [1.2, -0.6, 0.6], [0.4, 1.7, 0.4]]) b.ring(x + dx, 0.07, z + dz, 0, r, '#e6d9b4', { seg: 12, glow: true })
  water.poly(0.2, oval(6.5), '#9fc4ff', { stud: true })
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    b.box(x + Math.sin(a) * 6.7, 0, z + Math.cos(a) * 6.7, 1.76, i % 4 ? 0.42 : 0.62, 0.8, STONE[i & 1], { yaw: a, stud: false })
  }
  for (const [dx, dz, s] of [[-4, 2.4, 1], [3.8, 3, 0.8], [4.4, -2.2, 1.1], [-3, -4, 0.9]]) { // lotus
    b.cyl(x + dx, 0.2, z + dz, 0.95 * s, 0.9 * s, 0.08, '#6fb0b8', { seg: 9 })
    for (let i = 0; i < 6; i++) b.box(x + dx + Math.sin(i * 1.05) * 0.3 * s, 0.26, z + dz + Math.cos(i * 1.05) * 0.3 * s, 0.32 * s, 0.5 * s, 0.14 * s, i & 1 ? '#ffffff' : '#ffd0ea', { yaw: i * 1.05, rx: 0.5, stud: false })
    b.box(x + dx, 0.3, z + dz, 0.24 * s, 0.3 * s, 0.24 * s, LAMP, { glow: true, stud: false })
  }
  // The silver crescent stands at the western rim and looks into the valley.
  b.at(x - 8.2, 0, z, Math.PI / 2, () => {
    b.box(0, 0, 0, 7, 1, 3, STONE[2])
    b.box(0, 1, 0, 4.6, 0.8, 2.2, STONE[1])
    b.add(bricks(moonDisc(26, 0.45), 0.42, [1, 1]), 0, 1.4, 0, 0, [1, 1, 1.3], null, true)
  })
  solidBox(x - 8.2, 0, z, 3, 12, 7)
  for (const a of [-0.55, 0.55, Math.PI - 0.55, Math.PI + 0.55]) stoneLantern(b, x + Math.sin(a) * 8.6, z + Math.cos(a) * 8.6, 1)
}
// Place 1: seven gates in a row, lanterns in every one.
function lanternWalk(b, rand, x, z) {
  paving(b, rand, [[x, z + 13], [x, z - 13]], 4.4, 0.07)
  for (let i = 0; i < 7; i++) {
    const gz = z + 11.4 - i * 3.8
    const h = 6.2 + Math.sin((i / 6) * Math.PI) * 1.8
    const red = i & 1 ? '#c8466a' : '#d9557a'
    for (const s of [-1, 1]) {
      b.cyl(x + s * 3.1, 0, gz, 0.55, 0.5, 0.7, NAVY, { seg: 8 })
      b.cyl(x + s * 3.1, 0.7, gz, 0.38, 0.34, h - 0.7, red, { seg: 8, cap: false })
      b.box(x + s * 4.4, h + 0.55, gz, 1.3, 0.55, 1, NAVY, { rz: s * 0.24, bottom: true })
      lantern(b, x + s * 2, h - 2.2, gz, 1.1, i & 1 ? '#ffc9d8' : LAMP)
      b.box(x + s * 2, h - 1.2, gz, 0.07, 0.5, 0.07, NAVY, { stud: false })
      solidPole(x + s * 3.1, 0, gz, 0.45, h)
    }
    b.box(x, h - 0.85, gz, 7.4, 0.5, 0.5, red, { bottom: true, stud: false })
    b.box(x, h, gz, 8, 0.5, 0.8, red, { bottom: true, stud: false })
    b.box(x, h + 0.45, gz, 8.2, 0.5, 1.1, NAVY, { bottom: true })
    b.box(x, h - 0.4, gz, 0.9, 0.5, 0.6, '#ffd98a', { stud: false })
  }
}
// Place 2: rings of silver turning around a star, on a floor that is a map of the sky.
function starDial(b, x, z) {
  b.cyl(x, 0, z, 7.4, 7, 0.24, SILVER, { seg: 32, top: NAVY })
  b.ring(x, 0.255, z, 6.2, 6.6, '#ffd98a', { seg: 32 })
  b.ring(x, 0.255, z, 3.2, 3.36, GLOW, { seg: 32, glow: true })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    const px = x + Math.sin(a) * 5
    const pz = z + Math.cos(a) * 5
    star4(b, px, 0.262, pz, i % 3 ? 0.42 : 0.85, i % 3 ? '#ffffff' : MOON)
    if (i % 3 === 0) b.at(x + Math.sin(a) * 4.2, 0, z + Math.cos(a) * 4.2, a, () => b.poly(0.258, [[-0.05, -1], [-0.05, 0.4], [0.05, 0.4], [0.05, -1]], GLOW, { glow: true, stud: false }))
    if (i % 2) b.box(x + Math.sin(a) * 6.8, 0.2, z + Math.cos(a) * 6.8, 0.9, 1.1 + (i % 4) * 0.35, 0.6, STONE[i % 3], { yaw: a, stud: false })
  }
  b.cyl(x, 0.2, z, 1.9, 1.5, 0.7, STONE[1], { seg: 8, stud: true })
  b.cyl(x, 0.9, z, 0.9, 0.6, 2, STONE[0], { seg: 8 })
  b.cyl(x, 2.9, z, 0.6, 1.2, 0.5, '#ffd98a', { seg: 8 })
  for (const [n, yaw, css] of [[25, 0.5, '#ffd98a'], [23, 1.55, '#e4e7f6'], [21, 2.6, '#c9d4ff']]) b.add(bricks(hoop(n, 1.6, css), 0.36, [0.9, 1.08]), x - 0, 7.4 - n * 0.18, z, yaw, 1)
  b.ring(x, 7.4, z, 3.2, 3.8, '#ffd98a', { seg: 28 })
  const star = new Vox(9, 9, 9)
  star.ball(4.5, 4.5, 4.5, 4.5, 4.5, 4.5, (px, py, pz) => ((px + py + pz) % 3 ? '#ffffff' : MOON), 0.8)
  b.add(bricks(star, 0.4, [1, 1]), x, 5.6, z, 0.785, 1, null, true)
  solidPole(x, 0, z, 1.7, 9)
}
function star4(b, x, y, z, r, css) {
  const k = r * 0.24
  b.poly(y, [[x, z - r], [x - k, z], [x, z + r], [x + k, z]], css, { stud: false, glow: true })
  b.poly(y, [[x - r, z], [x, z + k], [x + r, z], [x, z - k]], css, { stud: false, glow: true })
}

export async function build(detail) {
  const L = WILD.sanctum
  const rand = mulberry32(909)
  const b = new Builder()
  const water = new Builder(200)
  const { home, places, door: D } = L
  ground(b, -60, -120, 60, 72, '#93bccb', '#86afc1')

  valleyWalls(b, rand, LOOK.wall, [[-35, 66], [-48, 42], [-51, 8], [-51, -34], [-49, -62], [-33, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'sanctum', LOOK, moonPhases)
  gateway(b, 'sanctum', LOOK, moonPillar)
  const prev = backArch(b, 'sanctum', LOOK)
  // The great moon over the gate, in a ring of silver
  b.add(bricks(moonDisc(30), 0.7, [1, 1]), D.x, 24, D.z - 7, 0, 1, null, true)
  b.add(bricks(hoop(40, 1.6, '#cfd8f8'), 0.7, [0.9, 1.1]), D.x, 20.5, D.z - 8, 0, [1, 1, 1.6])
  for (const s of [-1, 1]) {
    b.box(D.x + s * 14, 25.5, D.z - 7, 3, 3, 3, STONE[2])
    b.cyl(D.x + s * 14, 28.5, D.z - 7, 0.9, 0.7, 6, STONE[0], { seg: 8 })
    lantern(b, D.x + s * 14, 34.6, D.z - 7, 2.6, GLOW)
  }
  await nextFrame()

  // --- The ways ---
  paving(b, rand, [[0, 52], [0, -55]], 6.4)
  paving(b, rand, [[-4, 15], [-27, 13]], 3)
  paving(b, rand, [[4, 6], [24, 9], [35.5, 9]], 3)
  paving(b, rand, [[-4, -43], [-31, -48]], 3)
  for (const z of [38, 20, 2, -24, -46]) { // moons set in the paving
    b.ring(0, 0.07, z, 1.5, 1.75, SILVER, { seg: 20 })
    b.ring(0, 0.075, z, 0, 1.15, GLOW, { seg: 18, glow: true })
    b.ring(0.42, 0.085, z - 0.25, 0, 0.95, '#8d96c8', { seg: 18 })
  }
  lanternLine(b, -6.4, 44, -52, 8)
  lanternLine(b, 6.4, 44, -52, 8)
  await nextFrame()

  moonPool(b, water, places[0].x, places[0].z)
  lanternWalk(b, rand, places[1].x, places[1].z)
  starDial(b, places[2].x, places[2].z)
  await nextFrame()

  // --- Temple walls and shrines along the sides ---
  arcade(b, -46, 38, 1.35, 3)
  arcade(b, 45, 20, 1.75, 2)
  arcade(b, -48, -6, 1.571, 3, 10)
  arcade(b, 34, -66, 0.9, 1, 10)
  pagoda(b, 40, 35, -2.1, 1.1)
  pagoda(b, -38, -73, 0.9, 1)
  pagoda(b, 42, -51, -1.2, 1.15)
  for (const [x, z, h, broken] of [[-13, 36, 8], [13, 36, 8], [-12, -2, 8, 1], [14, -26, 8], [-15, -40, 9], [17, -52, 9, 1], [24, 16, 7, 1], [-22, 40, 7, 1]]) if (freeSpot('sanctum', x, z, 1)) columnAt(b, x, z, h, !!broken)
  for (const [x, z] of [[-10, 50], [11, 49], [-20, 11], [20, 12], [-24, -46], [25, -8], [-12, -52], [12, -54]]) if (freeSpot('sanctum', x, z, 0.8)) stoneLantern(b, x, z, 1.15)
  await nextFrame()

  // --- Blossom, bamboo and stones ---
  const crowns = [1, 2, 3].map(blossomCrown)
  for (const [x, z, s] of [[-28, 46, 1.15], [30, 44, 1], [-37, 27, 1.25], [27, -3, 1.1], [-22, -14, 1], [21, -34, 1.05], [-43, -30, 1.3], [44, -26, 1.2], [24, 34, 1], [-34, -63, 1.1], [30, -56, 1.05], [-13, -30, 0.85], [14, 21, 0.85], [44, -66, 1.2]]) blossomTree(b, crowns, x, z, rand, s)
  await nextFrame()
  for (const [x, z] of [[-44, 47], [-46, 1], [48, 30], [47, -34], [-47, -40], [33, 57], [-27, 57], [46, 5], [-28, -82], [30, -80]]) bamboo(b, x, z, rand, 4 + Math.round(4 * detail))
  scatter('sanctum', rand, 12, 2.4, (x, z) => rock(b, x, z, rand, 0.4 + rand() * 0.5, ['#9aa4d2', '#aab4e0', '#8c96c6']))
  scatter('sanctum', rand, 24 * detail, 1, (x, z) => moonflowers(b, x, z, rand))
  scatter('sanctum', rand, 14 * detail, 1.2, (x, z) => bush(b, x, z, rand, 0.4 + rand() * 0.4, ['#7fb0c4', '#a9d6e0']))
  scatter('sanctum', rand, 90 * detail, 0.4, (x, z) => tuft(b, x, z, rand, rand() < 0.5 ? '#c4e6ee' : '#6fa0b4'))

  pad(b, home.x, home.z, Math.PI, 3.4, 'sanctum', true)
  const group = b.finish()
  for (const w of water.finish({ castShadow: false }).children) group.add(new Mesh(w.geometry, waterMat))
  const door = createDoor('sanctum', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    motes: '#e4ecff',
    air,
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('sanctum'),
  }
}

// Petals of light drift down; now and then a firefly rises.
function air(particles, x, z, SPRITE) {
  const R = (a) => (Math.random() * 2 - 1) * a
  particles.spawn(x + R(16), 5 + Math.random() * 6, z + R(16), 0.5 + R(0.3), -0.75, R(0.4), 7, 0.26, 0.2, Math.random() < 0.3 ? '#ffd0ea' : '#ffffff', SPRITE.leaf, 0.35, 0, 0, R(1.6))
  if (Math.random() < 0.4) particles.spawn(x + R(12), 0.4 + Math.random() * 2, z + R(12), R(0.3), 0.3, R(0.3), 4, 0.1, 0.16, '#bfe2ff', SPRITE.dot, 0.9)
}
// The arena: a great crescent, the phases of the moon around it, stars between.
function moonPhases(b, x, z, r) {
  b.ring(x, 0.255, z, 0, 9.4, NAVY, { seg: 40 })
  b.ring(x, 0.262, z, 0, 8.2, MOON, { seg: 40 })
  b.ring(x + 2.6, 0.27, z - 1.4, 0, 6.6, NAVY, { seg: 36 })
  for (const [dx, dz, s] of [[2.2, -1.6, 1.7], [5, 1.2, 0.8], [4.6, -4.4, 0.7], [0.6, 2.4, 0.6]]) star4(b, x + dx, 0.28, z + dz, s, s > 1 ? '#ffffff' : GLOW)
  b.ring(x, 0.255, z, 10.4, 10.8, SILVER, { seg: 40 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const px = x + Math.sin(a) * (r - 6.6)
    const pz = z + Math.cos(a) * (r - 6.6)
    b.ring(px, 0.258, pz, 0, 1.9, NAVY, { seg: 18 })
    b.ring(px, 0.264, pz, 0, 1.6, i === 4 ? '#6f78ae' : MOON, { seg: 18 })
    if (i && i !== 4) b.ring(px + (i < 4 ? 1 : -1) * (2 - Math.abs(4 - i) * 0.35 + 0.1) * -0.5, 0.27, pz, 0, 1.25, NAVY, { seg: 18 })
    const c = a + TAU / 16
    star4(b, x + Math.sin(c) * (r - 6.6), 0.262, z + Math.cos(c) * (r - 6.6), 0.9, GLOW)
  }
}
// Two tall columns before the arena, each lifting a crescent.
function moonPillar(b, x, z) {
  b.box(x, 0, z, 5, 1.2, 5, STONE[2])
  b.box(x, 1.2, z, 4, 0.8, 4, STONE[1])
  b.cyl(x, 2, z, 1.6, 1.25, 13, STONE[0], { seg: 12 })
  for (const y of [5, 9.5, 13.2]) b.cyl(x, y, z, 1.75, 1.75, 0.5, y === 9.5 ? '#ffd98a' : SILVER, { seg: 12 })
  for (let i = 0; i < 4; i++) lantern(b, x + Math.sin(i * 1.571) * 2.1, 7, z + Math.cos(i * 1.571) * 2.1, 1.1)
  for (let i = 0; i < 4; i++) b.box(x + Math.sin(i * 1.571) * 1.7, 8.3, z + Math.cos(i * 1.571) * 1.7, i & 1 ? 1.4 : 0.14, 0.16, i & 1 ? 0.14 : 1.4, NAVY, { stud: false })
  b.cyl(x, 15, z, 1.3, 2.3, 1, STONE[1], { seg: 12 })
  b.add(bricks(moonDisc(16, 0.45), 0.36, [1, 1]), x, 16.1, z, 0, [1, 1, 1.5], null, true)
}
