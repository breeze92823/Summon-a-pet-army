// Zone 10: the ruins of a golden realm at dusk. Behind its gate there is nothing yet.
import { STUD } from '../config.js'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { Vox, meshVox } from '../gfx/voxel.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { bush, freeSpot, ground, nextFrame, pad, rock, scatter, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#cdbfce', '#bfb0c4', '#dcd1da', '#b0a0b8'], cap: '#e8bb52', rise: 5.4 },
  arena: { side: '#a98a5a', top: '#eadfce', ring: '#c9973a', rim: '#ffe27a' },
  gate: { wall: '#b3a2ba', cap: '#e8bb52', frame: '#8f7aa6', trim: '#e8bb52', slab: '#75628c' },
}
const MARBLE = ['#f6efe2', '#eadfce', '#dccfbd']
const SHADE = '#b9a8a8'
const GOLD = ['#ffc53a', '#f0b02c', '#ffd668']
const DARK = '#a86f1a'
const LIGHT = '#fff3bc'
const WINE = '#a82c4a'
const TAU = Math.PI * 2

const bricks = (v, unit, shade = [0.76, 1.08]) => meshVox(v, { unit, uvScale: unit / STUD, shade })
// Where a point at local (lx, lz) of something at x, z turned by yaw really is.
const local = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)]

// --- Colossal columns -------------------------------------------------------------------
// One drum of a fluted column lying along x; a second kind has a broken end.
function drum(broken) {
  const v = new Vox(14, 9, 9)
  return bricks(v.each((x, y, z) => {
    const a = y - 4
    const c = z - 4
    if (Math.hypot(a, c) > 4.4 || (broken && x > 9 + ((y * 5 + z * 3) % 5))) return
    if (Math.hypot(a, c) < 1.2 && (x === 0 || x === 13)) return GOLD[1]
    return Math.floor(((Math.atan2(a, c) + TAU) / TAU) * 16) & 1 ? MARBLE[0] : MARBLE[2]
  }), 0.5)
}
function toppled(b, drums, x, z, yaw, n, s = 1) {
  b.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) b.add(drums[i === n - 1 ? 1 : 0], i * 7.6 * s, -0.5 * s + (i & 1) * 0.12, (i & 1 ? 0.35 : -0.2) * s, (i & 1 ? 0.07 : -0.05), s)
    b.box(-4.4 * s, -0.3, 0, 1.4 * s, 5.4 * s, 5.4 * s, GOLD[1]) // its capital
    b.box(-5.3 * s, -0.3, 0, 0.7 * s, 6 * s, 6 * s, MARBLE[1])
  })
  for (let i = 0; i < n; i++) solidBox(...at3(local(x, z, yaw, i * 7.6 * s, 0)), 7 * s, 4 * s, 4 * s, yaw)
  solidBox(...at3(local(x, z, yaw, -4.8 * s, 0)), 2 * s, 5.4 * s, 5.6 * s, yaw)
}
const at3 = ([x, z]) => [x, 0, z]
function colossus(b, x, z, h, whole = false, s = 1) {
  const r = 1.9 * s
  b.box(x, 0, z, 5.4 * s, 1 * s, 5.4 * s, MARBLE[2])
  b.cyl(x, 1 * s, z, r * 1.25, r * 1.1, 0.8 * s, GOLD[1], { seg: 14 })
  b.cyl(x, 1.8 * s, z, r, r * 0.86, h - 1.8 * s, MARBLE[0], { seg: 14 })
  for (let i = 0; i < 7; i++) b.box(x + Math.sin(i * 0.9) * r * 0.86, 1.8 * s, z + Math.cos(i * 0.9) * r * 0.86, 0.34 * s, h - 2.2 * s, 0.34 * s, MARBLE[2], { yaw: i * 0.9, stud: false })
  if (whole) {
    b.cyl(x, h, z, r * 0.9, r * 1.4, 0.9 * s, GOLD[0], { seg: 14 })
    b.box(x, h + 0.9 * s, z, 5.4 * s, 0.9 * s, 5.4 * s, MARBLE[1], { bottom: true })
  } else for (let i = 0; i < 5; i++) b.box(x + Math.sin(i * 1.3) * r * 0.5, h - 0.5, z + Math.cos(i * 1.3) * r * 0.5, r * 0.75, 0.8 + ((i * 7) % 5) * 0.45 * s, r * 0.75, MARBLE[i % 3], { yaw: i })
  solidPole(x, 0, z, r * 1.25, h)
}

// Pieces of the realm that never came down, light still running out of them.
function floater(b, x, y, z, yaw, s, kind) {
  b.at(x, y, z, yaw, () => {
    b.box(0, 0, 0, 7 * s, 1 * s, 5.4 * s, MARBLE[0], { rz: 0.1, bottom: true })
    b.box(0.2 * s, -1.4 * s, 0, 5.4 * s, 1.5 * s, 4 * s, SHADE, { rz: 0.1, bottom: true })
    b.box(-0.4 * s, -2.8 * s, 0.2 * s, 3 * s, 1.5 * s, 2.4 * s, LOOK.wall.colors[1], { rz: 0.1, bottom: true })
    b.cyl(-0.3 * s, -5.2 * s, 0, 0.05, 0.75 * s, 2.5 * s, LIGHT, { seg: 5, glow: true, cap: false })
    b.cyl(1.6 * s, -3.2 * s, 0.6 * s, 0.05, 0.45 * s, 1.9 * s, GOLD[2], { seg: 5, glow: true, cap: false })
    if (kind === 0) for (const [lx, h] of [[-2.2, 5], [0, 3.4], [2.2, 4.6]]) {
      b.cyl(lx * s, 1 * s, 0, 0.55 * s, 0.45 * s, h * s, MARBLE[0], { seg: 8 })
      if (h > 4) b.box(lx * s, (1 + h) * s, 0, 1.5 * s, 0.5 * s, 1.5 * s, GOLD[0], { bottom: true })
    }
    if (kind === 1) for (let i = 0; i < 4; i++) b.box((-2 + i * 1.3) * s, 1 * s, 0, 1.4 * s, (0.7 + i * 0.7) * s, 3.4 * s, MARBLE[i % 3])
    if (kind === 2) {
      b.box(-1.8 * s, 1 * s, 0, 1.3 * s, 4.4 * s, 1.6 * s, MARBLE[1])
      b.box(-0.9 * s, 5 * s, 0, 2.6 * s, 1.2 * s, 1.6 * s, GOLD[1], { rz: 0.35, bottom: true })
      b.box(1.4 * s, 1 * s, 0, 1.3 * s, 2 * s, 1.6 * s, MARBLE[1], { rz: -0.15 })
    }
  })
}
// A row of arches of which only the beginning still stands.
function ruinedArcade(b, x, z, yaw, n, h) {
  const span = 7
  b.at(x, 0, z, yaw, () => {
    for (let i = 0; i <= n; i++) {
      const top = i === n ? h * 0.55 : h
      b.box(i * span, 0, 0, 2.4, 0.9, 2.4, MARBLE[2])
      b.box(i * span, 0.9, 0, 1.6, top - 0.9, 1.6, MARBLE[i & 1])
      if (i < n) b.box(i * span, h - 0.7, 0, 2.2, 0.7, 2.2, GOLD[1], { bottom: true })
      for (let k = 0; k < 7 && i < n; k++) {
        const a = (k + 0.5) / 7 * Math.PI
        if (i === n - 1 && k < 4) continue // broken off
        b.box((i + 0.5) * span + Math.cos(a) * 2.9, h + Math.sin(a) * 2.9 - 0.4, 0, 1.1, 1.5, 1.4, k === 3 ? GOLD[0] : MARBLE[k & 1], { rz: a, bottom: true })
      }
      if (i < n - 1) b.box((i + 0.5) * span, h + 3.4, 0, span, 1, 1.8, MARBLE[1], { bottom: true })
    }
    for (let i = 0; i < 4; i++) b.box(n * span - 3 + i * 1.6, 0, 1.4 - (i & 1) * 2.6, 1.3, 0.8 + (i & 1) * 0.5, 1.2, MARBLE[i % 3], { yaw: i * 1.3 })
  })
  for (let i = 0; i <= n; i++) solidBox(...at3(local(x, z, yaw, i * span, 0)), 2, h, 2, yaw)
}

// --- The ground ---------------------------------------------------------------------------
// The old procession road: slabs of marble and gold, some gone, some heaved up.
function road(b, rand, points, w) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i]
    const [bx, bz] = points[i + 1]
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 3)
    const l = Math.hypot(bx - ax, bz - az) / n / 2 - 0.1
    const cols = Math.round(w / 2.3)
    for (let k = 0; k < n; k++) b.at(ax + ((bx - ax) * (k + 0.5)) / n, 0, az + ((bz - az) * (k + 0.5)) / n, Math.atan2(bx - ax, bz - az), () => {
      for (let c = 0; c < cols; c++) {
        const cx = (c - (cols - 1) / 2) * 2.3
        const q = rand()
        const edge = c === 0 || c === cols - 1
        if (q < (edge ? 0.3 : 0.1)) continue
        const css = edge && k % 2 === 0 ? '#e9bd5a' : MARBLE[Math.floor(rand() * 3)]
        if (edge && q > 0.88) b.box(cx, -0.25, 0, 2.05, 0.5, l * 1.8, css, { rz: 0.12, rx: 0.08, stud: false })
        else b.poly(0.05, [[cx - 1.05, -l], [cx - 1.05, l], [cx + 1.05, l], [cx + 1.05, -l]], css, { stud: false })
      }
    })
  }
}
// A jagged crack with light at the bottom.
function crack(b, rand, x, z, yaw, n, w = 0.9, y = 0.07) {
  for (let i = 0; i < n; i++) {
    const l = 1.6 + rand() * 1.8
    const k = w * (1 - Math.abs(i / (n - 1) - 0.45) * 1.2)
    const turn = yaw + (i & 1 ? 0.5 : -0.45) + (rand() - 0.5) * 0.3
    b.at(x, 0, z, turn, () => {
      b.poly(y, [[-k / 2, -0.2], [-k / 2, l + 0.2], [k / 2, l + 0.2], [k / 2, -0.2]], '#6a4a5c', { stud: false })
      b.poly(y + 0.012, [[-k / 5, -0.1], [-k / 5, l + 0.1], [k / 5, l + 0.1], [k / 5, -0.1]], LIGHT, { stud: false, glow: true })
    })
    x += Math.sin(turn) * l
    z += Math.cos(turn) * l
  }
}

// --- Plants: olive trees whose leaves have turned to gold --------------------------------------
function goldCrown(seed) {
  const v = new Vox(15, 11, 15)
  const w = (k) => Math.sin(seed * 7.7 + k * 4.1) * 1.4
  for (const [i, [x, y, z, r]] of [[5, 4, 6, 4], [10, 5, 8, 4.4], [7, 7.4, 9, 3.4], [8, 3.4, 4, 3.2], [6, 5.4, 11, 3]].entries()) v.ball(x + w(i), y, z + w(i + 5), r, r * 0.68, r, (a, h) => (h > y + 1 ? '#ffd668' : h > y - 1 ? '#f0b43c' : '#c98a2a'), 2.2)
  return bricks(v, 0.42)
}
function olive(b, crowns, x, z, rand, s) {
  const c = '#e6dccf'
  b.at(x, 0, z, rand() * TAU, () => {
    b.box(0, 0, 0, 1.2 * s, 2.4 * s, 1 * s, c, { rz: -0.2, shade: 0.7 })
    b.box(0.35 * s, 2 * s, 0, 0.9 * s, 2.4 * s, 0.9 * s, c, { rz: 0.3 })
    b.box(-0.9 * s, 2.9 * s, 0.2 * s, 2.2 * s, 0.5 * s, 0.5 * s, c, { rz: -0.6, bottom: true })
    b.box(0.7 * s, 0, 0.3 * s, 1.5 * s, 0.4 * s, 0.6 * s, c, { yaw: 0.5 })
    b.add(crowns[Math.floor(rand() * crowns.length)], 0, 3.6 * s, 0, 0, s)
    for (let i = 0; i < 6; i++) b.box(Math.sin(i * 1.1) * (1.5 + i * 0.35) * s, 0.02, Math.cos(i * 1.1) * (1.5 + i * 0.35) * s, 0.32, 0.04, 0.2, GOLD[i % 3], { yaw: i, stud: false })
  })
  solidPole(x, 0, z, 0.8 * s, 5)
}

// --- The three landmarks ------------------------------------------------------------------------
// Place 0: a crown as big as a house, half sunk, open where a piece broke out. Walk in.
function brokenCrown(b, x, z) {
  const n = 18
  const R = 7.2
  b.ring(x, 0.06, z, 0, 6.9, '#d9b46a', { seg: 32 })
  b.ring(x, 0.07, z, 5.4, 5.7, LIGHT, { seg: 32, glow: true })
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    if (Math.sin(a) < -0.86) continue // the gap looks west, to the road
    const y = Math.sin(a) * 1.7 - 0.5 // it lies at a slant
    const px = x + Math.sin(a) * R
    const pz = z + Math.cos(a) * R
    b.at(px, y, pz, a, () => {
      b.box(0, -1.6, 0, 2.7, 5.4, 1, GOLD[1], { shade: 0.7 })
      b.box(0, -1.6, -0.56, 2.6, 4.4, 0.2, WINE, { stud: false })
      b.box(0, 0.3, 0.1, 2.75, 0.55, 1.3, GOLD[2], { bottom: true })
      b.box(0, 3.4, 0.1, 2.75, 0.7, 1.4, GOLD[2], { bottom: true })
      if (i % 2) {
        b.box(0, 1.35, 0.55, 1.2, 1.4, 0.4, [WINE, '#3f7fe0', '#3fb07a'][(i >> 1) % 3], { stud: false, glow: true, rz: 0.785 })
        b.box(0, 1.2, 0.45, 1.9, 1.75, 0.3, DARK, { stud: false, rz: 0.785 })
      } else {
        for (const [w, h0, h] of [[2.3, 4.1, 1.2], [1.6, 5.3, 1.3], [0.9, 6.6, 1.5]]) b.box(0, h0, 0, w, h, 0.9, GOLD[h0 > 5 ? 2 : 0])
        b.box(0, 8.1, 0, 1.1, 1.1, 1.1, LIGHT, { glow: true, stud: false, yaw: 0.785 })
      }
    })
    solidBox(px, 0, pz, 2.7, 6, 1.4, a)
  }
  // The missing piece lies in front
  b.at(x - 10.6, 0, z + 5, 0.7, () => {
    b.box(0, -0.3, 0, 5.2, 1, 3.4, GOLD[1], { rz: 0.12 })
    b.box(3.4, 0, 0, 2, 0.9, 1.8, GOLD[2], { rz: 0.1 })
    b.box(5, 0, 0, 1.6, 0.8, 1, GOLD[0], { rz: 0.06 })
    b.box(-0.6, 0.65, 0, 1.3, 0.4, 1.3, '#3f7fe0', { glow: true, stud: false, yaw: 0.785 })
  })
  crack(b, () => 0.5, x - 4, z - 3, 1.1, 5, 0.8, 0.075)
}
// Place 1: a hand of marble and gold, reaching out of the ground for the light.
function handShape() {
  const v = new Vox(32, 34, 20)
  const tone = (x, y) => MARBLE[(x + (y >> 2)) % 9 === 0 ? 2 : y & 4 ? 0 : 1]
  v.ball(15, 2, 8, 5.4, 9, 4.6, tone, 3)
  v.box(9, 5, 3, 20, 7, 12, GOLD[1]).box(9, 6, 13, 20, 6, 13, GOLD[2]).box(14, 5, 13, 15, 7, 14, WINE)
  v.ball(15, 14, 8, 8.6, 6.8, 3.8, tone, 3.4)
  // Fingers: start x, sideways lean, length of the three bones, how far they bend
  const finger = (x0, y0, z0, dx, bones, r0) => {
    let [x, y, z] = [x0, y0, z0]
    bones.forEach(([len, bend], i) => {
      const r = r0 - i * 0.28
      for (let k = 0; k < len; k++) {
        v.ball(x, y, z, r, 1.1, r, k === len - 1 ? SHADE : tone, 2.6)
        x += dx * Math.cos(bend)
        y += Math.cos(bend)
        z += Math.sin(bend)
      }
      if (i === bones.length - 1) v.ball(x, y, z, r * 0.9, 1.2, r * 0.9, GOLD[0], 2.4)
    })
  }
  finger(8.4, 19, 8, -0.16, [[5, 0.1], [4, 0.6], [3, 1.1]], 2.2)
  finger(13, 20, 8, -0.04, [[6, 0.05], [5, 0.45], [4, 0.9]], 2.4)
  finger(17.6, 20, 8, 0.06, [[5, 0.1], [2, 0.5]], 2.4) // broken off
  finger(22, 18.6, 8, 0.2, [[4, 0.15], [4, 0.6], [3, 1.1]], 2.1)
  let tx = 23
  for (let i = 0; i < 9; i++) v.ball((tx += i < 4 ? 0.8 : 0.35), 11 + i * 1.1, 9 + i * 0.45, 2.3, 1.6, 2.2, i === 8 ? GOLD[0] : tone, 2.6)
  // Gold runs in its cracks
  for (const [x, y] of [[10, 18], [11, 17], [11, 16], [12, 15], [12, 14], [13, 13], [12, 12], [13, 11], [14, 10], [14, 15], [15, 16], [16, 16], [17, 17], [19, 12], [18, 11], [18, 10], [17, 9], [20, 13]]) v.face(x, y, GOLD[2]).face(x + 1, y, GOLD[0])
  return bricks(v, 0.5, [0.8, 1.08])
}
function titansHand(b, rand, x, z) {
  b.add(handShape(), x - 1.5, -0.6, z, 1.25)
  solidPole(x - 1.5, 0, z, 3.4, 12)
  for (let i = 0; i < 12; i++) { // the ground burst open around the wrist
    const a = (i / 12) * TAU
    const r = 4.6 + (i % 3) * 0.5
    b.box(x - 1.5 + Math.sin(a) * r, -0.4, z + Math.cos(a) * r, 2 + (i % 2), 1.1 + (i % 4) * 0.4, 1.4, i % 4 ? MARBLE[i % 3] : GOLD[1], { yaw: a, rx: -0.5 })
  }
  b.ring(x - 1.5, 0.06, z, 3, 5, LIGHT, { seg: 26, glow: true })
  for (let i = 0; i < 6; i++) crack(b, rand, x - 1.5 + Math.sin(i * 1.05) * 5, z + Math.cos(i * 1.05) * 5, i * 1.05, 3, 0.7)
  // The light it reaches for, and the broken fingertip on its way up
  b.box(x + 3.4, 14.5, z + 0.6, 1.8, 1.8, 1.8, LIGHT, { glow: true, stud: false, yaw: 0.785, rx: 0.6, bottom: true })
  for (let i = 0; i < 6; i++) b.box(x + 3.4 + Math.sin(i * 1.05) * 2.2, 15.2 + (i % 3) * 0.5 - 0.4, z + 0.6 + Math.cos(i * 1.05) * 2.2, 0.5, 0.5, 0.5, GOLD[i % 3], { glow: true, stud: false, yaw: i, bottom: true })
  b.box(x - 0.6, 14.2, z - 1.2, 2, 1.7, 2, MARBLE[0], { rz: 0.3, rx: 0.2, bottom: true })
  b.box(x - 0.4, 15.9, z - 1.4, 1.7, 0.8, 1.7, GOLD[0], { rz: 0.3, rx: 0.2, bottom: true })
}
// Place 2: robed singers of marble in a half circle, the pipes of a great organ behind them.
function singer(headless) {
  const v = new Vox(13, 27, 11)
  for (let y = 0; y < 17; y++) {
    const r = y < 11 ? 5 - y * 0.16 : 3.4 + (y > 13 ? 0.6 : 0)
    v.ball(6.5, y + 0.5, 5.5, r, 0.7, r * 0.82, y === 11 ? GOLD[1] : y === 0 ? GOLD[0] : MARBLE[1], 2.4)
  }
  v.dye((x, y) => (y > 0 && y < 11 && x % 3 === 0 ? MARBLE[2] : undefined)) // folds
  if (!headless) {
    v.ball(6.5, 20.5, 5, 3.2, 3.8, 3.2, MARBLE[0], 2.6).ball(6.5, 21.4, 4, 3.8, 3.9, 3.2, MARBLE[2], 2.6)
    v.box(5, 18, 8, 7, 22, 8, MARBLE[0]).box(5, 21, 8, 5, 21, 8, '#6a5a6a').box(7, 21, 8, 7, 21, 8, '#6a5a6a').box(6, 18, 8, 6, 19, 8, '#6a3a4a') // eyes closed, mouth open
  } else v.box(5, 17, 4, 8, 17, 6, MARBLE[2]).set(6, 18, 5, MARBLE[2])
  // Sleeves and the open book
  v.box(1, 12, 5, 3, 15, 8, MARBLE[2]).box(9, 12, 5, 11, 15, 8, MARBLE[2]).box(3, 12, 8, 9, 12, 10, GOLD[1]).box(3, 13, 9, 5, 13, 10, '#ffffff').box(7, 13, 9, 9, 13, 10, '#ffffff')
  return bricks(v, 0.3, [0.8, 1.08])
}
function hoop(n, thick, css) {
  const v = new Vox(n, n, 1)
  return v.each((x, y) => {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2)
    return r <= n / 2 && r > n / 2 - thick ? css : undefined
  })
}
function lastChoir(b, x, z) {
  b.cyl(x, 0, z, 8.2, 7.9, 0.2, MARBLE[2], { seg: 32, top: MARBLE[1] })
  b.ring(x, 0.215, z, 3.2, 3.6, GOLD[0], { seg: 28 })
  for (let i = 0; i < 8; i++) b.at(x, 0, z, (i / 8) * TAU, () => b.poly(0.22, [[-0.25, 0.8], [0, 3], [0.25, 0.8], [0, 0.4]], LIGHT, { stud: false, glow: true }))
  const whole = singer(false)
  const broken = singer(true)
  const halo = bricks(hoop(12, 1.3, LIGHT), 0.3, [1, 1])
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i - 2.5) * 0.56
    const px = x + Math.sin(a) * 5.8
    const pz = z + Math.cos(a) * 5.8
    const gone = i === 1
    b.at(px, 0.2, pz, a + Math.PI, () => {
      b.box(0, 0, 0, 3, 0.9, 2.6, MARBLE[2])
      b.box(0, 0.9, 0, 2.6, 0.25, 2.3, GOLD[1])
      b.add(gone ? broken : whole, 0, 1.15, 0, 0, i & 1 ? 0.95 : 1.06)
      if (!gone) b.add(halo, 0, 5.9, -0.9, 0, 1, null, true)
    })
    solidPole(px, 0, pz, 1.4, 7)
  }
  // The head of the silent one
  b.box(x + 1.4, 0.2, z + 3, 1.7, 1.6, 1.8, MARBLE[0], { rz: 0.5, yaw: 0.6 })
  for (let i = 0; i < 13; i++) { // organ pipes
    const a = Math.PI / 2 + (i - 6) * 0.17
    const h = 14 - Math.abs(i - 6) * 1.1 - (i === 4 ? 6 : i === 9 ? 3.5 : 0)
    const px = x + Math.sin(a) * 9.2
    const pz = z + Math.cos(a) * 9.2
    b.cyl(px, 0, pz, 0.35, 0.72, 1.6, DARK, { seg: 8 })
    b.cyl(px, 1.6, pz, 0.72, 0.72, h, GOLD[i % 3], { seg: 8, top: '#5a3a14' })
    b.box(px - Math.sin(a) * 0.62, 2.4, pz - Math.cos(a) * 0.62, 0.7, 0.8, 0.25, '#5a3a14', { yaw: a, stud: false })
  }
  solidBox(x + 9.2, 0, z, 1.6, 12, 14)
}

// --- Other remains -------------------------------------------------------------------------------
// The head of a fallen statue, sunk to the cheek.
function fallenHead() {
  const v = new Vox(18, 20, 18)
  v.ball(9, 9, 8.5, 7, 9, 7.4, (x, y) => MARBLE[y & 4 ? 0 : 1], 2.7)
  v.box(8, 7, 15, 9, 12, 16, MARBLE[0]).box(4, 12, 14, 7, 12, 15, MARBLE[2]).box(10, 12, 14, 13, 12, 15, MARBLE[2]) // nose, brows
  for (const x of [4, 10]) v.box(x, 10, 14, x + 3, 10, 15, SHADE).box(x, 11, 15, x + 3, 11, 15, '#cfc0b4')
  v.box(6, 4, 14, 11, 4, 15, '#b98f88').box(6, 5, 15, 11, 5, 15, '#d9b8ac')
  v.each((x, y, z, on) => (on && (y > 14 || z < 6) ? ((x + (y >> 1)) % 3 ? MARBLE[2] : SHADE) : undefined)) // curls
  v.box(1, 14, 3, 16, 15, 15, GOLD[1])
  for (let i = 0; i < 6; i++) v.box(2 + i * 2 + (i > 2 ? 2 : 0), 15, 15, 2 + i * 2 + (i > 2 ? 2 : 0), 17 + (i % 2), 16, '#d8b84a')
  for (const [x, y] of [[12, 14], [12, 13], [13, 12], [12, 9], [13, 8], [12, 7], [13, 6]]) v.face(x, y, GOLD[2])
  return bricks(v, 0.55)
}
function sword(b, x, z, yaw) {
  b.at(x, 0, z, yaw, () => {
    const lean = 0.16
    const up = (h, off = 0) => [-Math.sin(lean) * h + off, Math.cos(lean) * h]
    const piece = (h, w, l, d, css, opt = {}) => {
      const [px, py] = up(h + l / 2)
      b.box(px, py - l / 2, 0, w, l, d, css, { rz: lean, bottom: true, ...opt })
    }
    piece(-1.5, 2.4, 13, 0.8, '#e9e6f2')
    piece(-1.5, 0.5, 12.6, 1, LIGHT, { glow: true, stud: false })
    piece(11.4, 7.4, 1.2, 1.7, GOLD[1])
    piece(12.6, 1, 4, 1, WINE)
    piece(16.6, 2, 1.8, 2, GOLD[0])
    for (let i = 0; i < 7; i++) b.box(Math.sin(i * 0.9) * 2.4, -0.3, Math.cos(i * 0.9) * 2, 1.7, 0.9 + (i % 3) * 0.4, 1.4, MARBLE[i % 3], { yaw: i * 0.9, rx: -0.35 })
  })
  solidPole(x, 0, z, 1.8, 12)
}
function banner(b, x, z, yaw, s = 1) {
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 1.2, 0.6, 1.2, MARBLE[2])
    b.box(0, 0, 0, 0.3, 8.4 * s, 0.3, GOLD[1], { stud: false })
    b.box(0, 7.8 * s, 0, 3.4 * s, 0.28, 0.32, GOLD[1], { stud: false, bottom: true })
    for (let i = 0; i < 5; i++) {
      const l = [4.6, 3.6, 5, 3, 4.2][i] * s // torn at the bottom
      b.box((i - 2) * 0.6 * s, 7.8 * s - l, 0.2 + (i & 1) * 0.05, 0.6 * s, l, 0.1, i === 0 || i === 4 ? '#8a2240' : WINE, { stud: false, bottom: true })
    }
    b.box(0, 5.8 * s, 0.32, 1.1 * s, 1.1 * s, 0.1, GOLD[2], { stud: false, rz: 0.785 })
    b.box(0, 8.4 * s, 0, 0.5, 0.5, 0.5, LIGHT, { stud: false, glow: true, yaw: 0.785 })
  })
  solidPole(x, 0, z, 0.4, 6)
}

export async function build(detail) {
  const L = WILD.godfall
  const rand = mulberry32(1010)
  const b = new Builder()
  const { home, places, door: D } = L
  ground(b, -60, -120, 60, 72, '#e9dccb', '#dccbb8')

  valleyWalls(b, rand, LOOK.wall, [[-35, 66], [-48, 42], [-52, 8], [-52, -34], [-50, -62], [-34, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'godfall', LOOK, brokenSun)
  gateway(b, 'godfall', LOOK, titanPillar)
  const prev = backArch(b, 'godfall', LOOK)
  sunWheel(b, D.x, 19.5, D.z - 8)
  await nextFrame()

  road(b, rand, [[0, 52], [0, -55]], 9)
  road(b, rand, [[5, 8], [28, 11]], 4.6)
  road(b, rand, [[-5, -4], [-28, -4]], 4.6)
  road(b, rand, [[5, -46], [31, -51]], 4.6)
  for (const [x, z, yaw, n] of [[-12, 38, 2.2, 7], [16, 22, 0.8, 6], [-24, -14, 2, 7], [12, -28, 1.2, 7], [-16, -36, -2, 6], [30, -36, -0.6, 6], [-40, 18, 1.2, 6], [2, 14, 2.6, 5], [-2, -20, -2.4, 5]]) crack(b, rand, x, z, yaw, n)
  await nextFrame()

  brokenCrown(b, places[0].x, places[0].z)
  titansHand(b, rand, places[1].x, places[1].z)
  await nextFrame()
  lastChoir(b, places[2].x, places[2].z)
  await nextFrame()

  // --- What stood along the road, standing or not ---
  const drums = [drum(false), drum(true)]
  toppled(b, drums, -28, 17, 0.5, 2)
  toppled(b, drums, 25, -13, -0.35, 2, 0.95)
  toppled(b, drums, -34, -57, 1, 2, 1.1)
  for (const [x, z, h, whole, s] of [[-14, 44, 11, 1, 0.8], [14, 44, 6, 0, 0.8], [-44, 24, 15, 1, 1], [46, -6, 13, 0, 1], [-46, -26, 10, 0, 1.1], [46, -34, 17, 1, 1], [-15, -27, 7, 0, 0.8], [14, -38, 10, 1, 0.75], [-44, -48, 16, 1, 1], [28, -66, 9, 0, 0.9], [21, 40, 4, 0, 0.8]]) colossus(b, x, z, h, !!whole, s)
  ruinedArcade(b, 48, 32, 1.75, 2, 9)
  ruinedArcade(b, -50, -10, 1.571, 2, 10)
  b.add(fallenHead(), -37, -1.6, 37, 2.1, 1.05)
  solidBox(-37, 0, 37, 8.4, 9, 8.4, 2.1)
  sword(b, 40, 46, -2.4)
  for (const [x, z, yaw] of [[-10, 35, 0.3], [11, 35, -0.3], [-12, -56, 0.1], [12, -56, -0.1], [-23, -9, 0.8], [27, -57, -0.4]]) if (freeSpot('godfall', x, z, 0.5)) banner(b, x, z, yaw, 0.85)
  await nextFrame()
  for (const [x, y, z, yaw, s, kind] of [[-31, 17, 8, 0.4, 1.3, 0], [33, 20, -20, -0.7, 1.5, 2], [-36, 22, -40, 1, 1.6, 1], [27, 18, -74, 0.5, 1.3, 0], [-27, 19, -78, -0.4, 1.3, 2], [44, 24, 24, 0.8, 1.7, 1], [-46, 25, 48, 0.3, 1.6, 2], [-15, 32, -98, 0.2, 1.3, 1], [16, 34, -99, -0.5, 1.2, 0]]) floater(b, x, y, z, yaw, s, kind)
  for (let i = 0; i < 9; i++) b.box(-40 + i * 1.7, 3 + i * 1.5, -80 - i * 1.2, 3, 0.7, 2.2, i % 3 === 2 ? GOLD[0] : MARBLE[i % 3], { yaw: 0.9, rz: (i % 2 ? 0.1 : -0.08), bottom: true }) // stairs to a place that is gone
  await nextFrame()

  // --- Gold leaves, rubble and grass ---
  const crowns = [1, 2, 3].map(goldCrown)
  for (const [x, z, s] of [[-26, 47, 1.1], [30, 45, 1.05], [-43, 13, 1.2], [44, -18, 1.15], [22, 28, 0.9], [-21, 34, 0.95], [-33, -31, 1.1], [23, -20, 0.95], [-16, -45, 0.9], [36, -68, 1.2], [-32, -70, 1.15], [18, 11, 0.8]]) if (freeSpot('godfall', x, z, 0.6)) olive(b, crowns, x, z, rand, s)
  await nextFrame()
  scatter('godfall', rand, 11, 2.4, (x, z) => rock(b, x, z, rand, 0.4 + rand() * 0.5, MARBLE))
  scatter('godfall', rand, 16 * detail, 1.2, (x, z) => bush(b, x, z, rand, 0.35 + rand() * 0.35, ['#7d9458', '#9db36a']))
  scatter('godfall', rand, 60 * detail, 0.6, (x, z, i) => b.box(x, -0.1, z, 0.5 + rand() * 1, 0.3 + rand() * 0.6, 0.5 + rand() * 0.8, i % 4 ? MARBLE[i % 3] : GOLD[1], { yaw: rand() * 3, rx: (rand() - 0.5) * 0.5 }))
  scatter('godfall', rand, 20 * detail, 0.8, (x, z) => b.cyl(x, 0, z, 0.36, 0.04, 0.9 + rand() * 1.2, LIGHT, { seg: 5, glow: true }))
  scatter('godfall', rand, 120 * detail, 0.4, (x, z) => tuft(b, x, z, rand, rand() < 0.5 ? '#d9b04a' : '#9aa860'))

  pad(b, home.x, home.z, Math.PI, 3.4, 'godfall', true)
  const group = b.finish()
  const door = createDoor('godfall', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    motes: '#ffe9a0',
    air,
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('godfall'),
  }
}

// Golden dust rises from the ground; sometimes a leaf of gold comes down.
function air(particles, x, z, SPRITE) {
  const R = (a) => (Math.random() * 2 - 1) * a
  particles.spawn(x + R(15), 0.2 + Math.random() * 3, z + R(15), R(0.25), 0.5 + Math.random() * 0.4, R(0.25), 5, 0.08, 0.17, Math.random() < 0.5 ? '#ffe27a' : '#fff6d0', SPRITE.dot, 0.8)
  if (Math.random() < 0.3) particles.spawn(x + R(15), 7 + Math.random() * 4, z + R(15), 0.4, -0.7, R(0.3), 7, 0.26, 0.22, '#ffc53a', SPRITE.leaf, 0.2, 0, 0, R(1.8))
}
// The arena floor: the sun of the old realm, split from side to side.
function brokenSun(b, x, z, r) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const l = i & 1 ? 10.5 : 14.5
    b.poly(0.256, [[x + Math.sin(a - 0.16) * 5.6, z + Math.cos(a - 0.16) * 5.6], [x + Math.sin(a) * l, z + Math.cos(a) * l], [x + Math.sin(a + 0.16) * 5.6, z + Math.cos(a + 0.16) * 5.6]].reverse(), i & 1 ? '#c98f34' : '#f0b73a', { stud: false })
  }
  b.ring(x, 0.262, z, 0, 6, '#f0b73a', { seg: 32 })
  b.ring(x, 0.268, z, 4.4, 5, WINE, { seg: 32 })
  b.ring(x, 0.268, z, 0, 3, '#ffe08a', { seg: 28 })
  b.ring(x, 0.274, z, 1.7, 2.1, DARK, { seg: 24 })
  for (let i = 0; i < 24; i++) { // laurel around the edge
    const a = (i / 24) * TAU
    const k = r - 4.4
    b.at(x + Math.sin(a) * k, 0, z + Math.cos(a) * k, a + 1.1, () => b.poly(0.258, [[-0.5, 0], [0, 1.5], [0.5, 0], [0, -1.1]], i % 6 === 0 ? WINE : '#a98f3e', { stud: false }))
  }
  const fixed = mulberry32(4)
  crack(b, fixed, x - 13, z + 7, 1.95, 10, 1.1, 0.28)
  crack(b, fixed, x + 1, z - 2, 0.5, 6, 0.8, 0.28)
  crack(b, fixed, x + 3, z - 4, 2.9, 5, 0.8, 0.28)
}
// Two titanic columns: one whole with a fire on top, one snapped, its upper part hanging in the air.
function titanPillar(b, x, z, side) {
  b.box(x, 0, z, 6, 1.4, 6, MARBLE[2])
  b.box(x, 1.4, z, 5, 0.8, 5, GOLD[1])
  const shaft = (y, h) => {
    b.cyl(x, y, z, 1.9, 1.75, h, MARBLE[0], { seg: 14 })
    for (let i = 0; i < 9; i++) b.box(x + Math.sin(i * 0.698) * 1.72, y, z + Math.cos(i * 0.698) * 1.72, 0.4, h, 0.4, MARBLE[2], { yaw: i * 0.698, stud: false, bottom: true })
  }
  const head = (y) => {
    b.cyl(x, y, z, 1.8, 2.7, 1.1, GOLD[0], { seg: 14 })
    b.box(x, y + 1.1, z, 5.4, 1, 5.4, MARBLE[1], { bottom: true })
    b.cyl(x, y + 2.1, z, 1.2, 2.2, 1, GOLD[1], { seg: 10 })
    for (let i = 0; i < 5; i++) b.cyl(x + Math.sin(i * 1.26) * 0.9, y + 2.9, z + Math.cos(i * 1.26) * 0.9, 0.7, 0.05, 1.8 + (i % 3) * 0.8, i & 1 ? GOLD[2] : LIGHT, { seg: 5, glow: true })
  }
  if (side < 0) {
    shaft(2.2, 13)
    b.cyl(x, 8, z, 2.2, 2.2, 0.9, GOLD[1], { seg: 14 })
    head(15.2)
  } else {
    shaft(2.2, 7)
    for (let i = 0; i < 6; i++) b.box(x + Math.sin(i * 1.05) * 1.1, 8.8, z + Math.cos(i * 1.05) * 1.1, 1.1, 0.8 + (i % 3) * 0.6, 1.1, MARBLE[i % 3], { yaw: i })
    for (let i = 0; i < 6; i++) b.box(x + Math.sin(i * 2.1) * 1.8, 11 + i * 0.35, z + Math.cos(i * 2.1) * 1.8, 0.7, 0.7, 0.7, i & 1 ? GOLD[0] : MARBLE[0], { yaw: i, rx: 0.5, bottom: true })
    b.cyl(x, 11.4, z, 0.9, 1.3, 1.2, LIGHT, { seg: 8, glow: true })
    shaft(12.6, 5)
    head(17.6)
  }
}
// Over the gate: the wheel of the sun with a third of its rays gone.
function sunWheel(b, x, y, z) {
  const n = 44
  const v = new Vox(n, n, 2)
  v.each((px, py, pz) => {
    const a = px + 0.5 - n / 2
    const c = py + 0.5 - n / 2
    const r = Math.hypot(a, c)
    const t = Math.atan2(c, a)
    const ray = ((((t + Math.PI) / TAU) * 16) % 1) - 0.5
    const lost = t > 0.35 && t < 1.25
    if (r < 6.5) return pz ? LIGHT : undefined
    if (r > 10 && r < 12.6 && !(lost && r > 9)) return pz ? GOLD[2] : GOLD[1]
    if (r >= 6.5 && r <= 10 && Math.abs(Math.sin(t * 4)) < 0.24) return pz ? undefined : GOLD[1]
    if (r >= 12.6 && r < 21.5 && !lost && Math.abs(ray) < 0.42 * (1 - (r - 12.6) / 10)) return pz ? undefined : LIGHT
  })
  b.add(bricks(v, 0.7, [1, 1]), x, y, z, 0, [1, 1, 1.6], null, true)
  for (const [dx, dy, s] of [[9, 25, 2], [12.5, 21, 1.4], [6, 29.5, 1.5], [14.5, 25.5, 1]]) b.box(x + dx, y + dy, z, s, s * 1.6, 1.2, GOLD[2], { glow: true, stud: false, rz: dx * 0.2, bottom: true })
}
