// Zone 10: Godfall.
import { BU, U, Vox, eyes, pair, part } from '../kit.js'

const AU = ['#ffc53a', '#f2b12c', '#ffd35a'] // gold
const DAU = '#b87a1c' // gold in the shade
const MARBLE = ['#fbf6ea', '#efe7d6']

// Tilts a part around its joint (axis 0 = x, 1 = y, 2 = z); the right one of a pair is mirrored.
function tilt(p, axis, angle) {
  const a = axis && p.side < 0 ? -angle : angle
  const u = (axis + 1) % 3
  const w = (axis + 2) % 3
  for (const list of [p.data.pos, p.data.nor]) {
    for (let i = 0; i < list.length; i += 3) {
      const x = list[i + u]
      const y = list[i + w]
      list[i + u] = x * Math.cos(a) - y * Math.sin(a)
      list[i + w] = x * Math.sin(a) + y * Math.cos(a)
    }
  }
  return p
}
// Hangs each half of a pair on the matching half of another pair.
const onto = (name, list) => list.map((p) => ({ ...p, parent: name + (p.side > 0 ? 'L' : 'R') }))

// A greyhound, all legs and chest, in gold armour with a crimson crest.
function gildhound() {
  const F = ['#5c6c96', '#6677a4']
  const P = '#c9d3ea'
  const R = '#c8324a'
  const body = new Vox(10, 14, 24)
  body.ball(5, 6.6, 18, 4.6, 6.3, 5.4, (x, y) => (y < 5 ? P : F[y & 1]), 2.5) // deep chest
  body.ball(5, 9, 11, 3.2, 3, 7, (x, y) => (y < 7 ? P : F[y & 1]), 2.4) // narrow waist
  body.ball(5, 8.6, 4.6, 4.2, 4.3, 4.4, (x, y) => F[y & 1], 2.5)
  body.dye((x, y, z) => (z > 13 && z < 21 && y > 5 ? ((z - 13) % 3 === 0 ? DAU : AU[y & 1]) : z > 1 && z < 8 && y > 7 ? (z === 2 || z === 7 ? DAU : AU[y & 1]) : undefined))
  body.dye((x, y, z) => ((x === 4 || x === 5) && y > 9 && z > 3 && z < 21 ? R : undefined))
  for (const x of [0, 9]) for (let y = 6; y < 9; y++) for (let z = 16; z < 19; z++) if (body.at(x, y, z)) body.set(x, y, z, y === 7 && z === 17 ? '#ffffff' : R)
  const head = new Vox(9, 18, 21)
  for (let y = 0; y < 11; y++) head.box(2, y, y >> 1, 6, y, 4 + (y >> 1), y === 2 || y === 5 || y === 8 ? DAU : y < 9 ? AU[y & 1] : F[y & 1])
  head.ball(4.5, 12.6, 8.5, 4, 3.5, 4.4, (x, y) => (y < 11 ? P : F[y & 1]), 2.7)
  head.box(3, 10, 12, 5, 12, 18, F[0]).box(3, 10, 12, 5, 10, 18, P).box(4, 13, 12, 4, 13, 14, F[1]).box(3, 11, 19, 5, 12, 19, '#1c1c2c')
  eyes(head, 1, 12, 2, 3, '#ffb13c')
  head.box(2, 15, 6, 6, 16, 11, AU[0]).box(3, 14, 12, 5, 15, 12, AU[2]).set(4, 15, 13, R)
  const crest = new Vox(3, 9, 16)
  for (let z = 0; z < 16; z++) {
    const h = Math.round(Math.sin(((z + 2) / 18) * 3.0) * 6) + 1
    crest.box(0, z < 5 ? 4 - z : 0, z, 2, (z < 5 ? 2 : 0) + h - 1, z, z % 3 === 0 ? '#e8566a' : R)
  }
  const ear = new Vox(3, 7, 4)
  for (let y = 0; y < 7; y++) ear.box(0, y, 2 - (y >> 2), y > 4 ? 1 : 2, y, 3 - (y >> 2), F[y & 1])
  const leg = (back) => {
    const v = new Vox(5, 16, 7)
    v.ball(2.5, 12.6, 3, 2.4, 3.4, back ? 3 : 2.5, back ? AU[0] : F[1], 2.6)
    return v.box(1, 6, back ? 0 : 2, 3, 10, back ? 2 : 4, F[0]).box(1, 2, 2, 3, 6, 4, AU[1]).box(1, 4, 5, 3, 6, 5, AU[2]).box(1, 0, 2, 3, 1, 5, P)
  }
  const tail = new Vox(3, 7, 18)
  for (let z = 0; z < 18; z++) {
    const y = Math.round((1 - Math.sin((z / 17) * 1.57)) * 5)
    tail.box(1, y, z, 1, y + (z > 6 ? 1 : 0), z, F[z & 1])
  }
  tail.box(0, 1, 13, 2, 3, 14, AU[0])
  return {
    rig: 'quad', size: 0.66, color: '#ffc53a', sparks: '#ffe27a',
    parts: [
      part('body', body, [5, 7, 12], [0, 2.1, 0]),
      part('head', head, [4.5, 1, 2], [0, 0.24, 0.92]),
      part('top', crest, [1.5, 1, 12], [0, 1.72, 0.94], { parent: 'head' }),
      ...pair('ear', ear, [1.5, 0, 2.5], [0.34, 1.58, 0.42], { parent: 'head' }),
      part('tail', tail, [1.5, 1, 17], [0, 0.34, -1.2]),
      ...pair('legF', leg(false), [2.5, 14, 3], [0.38, -0.5, 0.72]),
      ...pair('legB', leg(true), [2.5, 14, 3], [0.36, -0.5, -0.9]),
    ],
  }
}

// A chubby lion cub with little wings, a halo and a bow made for something bigger.
function cherubyte() {
  const C = ['#ffd98a', '#ffcf74']
  const body = new Vox(13, 11, 12)
  body.ball(6.5, 5.4, 6, 6.1, 5.3, 5.7, (x, y) => C[y & 1], 2.5)
  body.dye((x, y, z) => (z > 7 && y < 8 && x > 2 && x < 10 ? '#fff6e0' : undefined))
  // A white sash from the shoulder, and a round belly button
  body.dye((x, y, z) => (Math.abs(x + y * 0.8 - 9) < 1.2 ? (z > 5 ? '#ffffff' : '#e9e2ff') : undefined)).face(6, 2, '#ffb088')
  const head = new Vox(19, 17, 13)
  for (let i = 0; i < 14; i++) { // the mane: curls of gold
    const a = (i / 14) * 6.283
    head.ball(9.5 + Math.sin(a) * 6.9, 8.5 + Math.cos(a) * 6.1, 4.4 + (i & 1), 2.4, 2.3, 2.6, i & 1 ? '#f29a2a' : '#ffb53a', 2.2)
  }
  head.ball(9.5, 8, 6.5, 6.6, 5.9, 5.8, (x, y) => C[y & 1], 2.7)
  head.box(7, 4, 11, 11, 6, 12, '#fff6e0').box(8, 7, 12, 10, 7, 12, '#e0704a').box(9, 6, 12, 9, 6, 12, '#e0704a').face(8, 4, '#c9486a').face(9, 4, '#c9486a').face(10, 4, '#c9486a')
  eyes(head, 4, 6, 3, 4, '#5a8cff')
  head.face(3, 5, '#ff9f9f').face(4, 5, '#ff9f9f').face(14, 5, '#ff9f9f').face(15, 5, '#ff9f9f').box(9, 13, 10, 9, 14, 11, '#ffb53a').box(8, 12, 11, 10, 12, 11, '#f29a2a')
  const ear = new Vox(5, 5, 3)
  ear.ball(2.5, 2, 1.5, 2.5, 2.6, 1.3, C[1]).box(1, 1, 2, 3, 2, 2, '#ffb7a8')
  const halo = new Vox(13, 2, 13)
  halo.each((x, y, z) => {
    const r = Math.hypot(x - 6, z - 6)
    return r > 4.4 && r < 6.4 ? (y ? '#fffbe0' : '#ffe27a') : undefined
  })
  const wing = new Vox(12, 12, 3)
  for (let i = 0; i < 4; i++) wing.box(1, 7 - i * 2, 1, 11 - i * 2, 9 - i * 2, 1, i & 1 ? '#dfe6ff' : '#ffffff').set(11 - i * 2, 7 - i * 2, 1, '#ffd35a')
  wing.box(0, 4, 0, 4, 10, 2, '#ffffff').box(3, 9, 0, 9, 10, 2, '#ffffff')
  const arm = new Vox(5, 6, 9)
  arm.box(0, 1, 0, 3, 4, 7, C[1]).box(0, 1, 7, 3, 4, 8, '#fff6e0')
  const bow = new Vox(3, 21, 8)
  for (let i = 0; i < 21; i++) {
    const z = Math.round(Math.sin((i / 20) * 3.1416) * 5)
    bow.box(0, i, z, 2, i, z + 1, i < 2 || i > 18 ? '#ffffff' : i > 8 && i < 12 ? '#c8324a' : AU[i % 3])
    bow.set(1, i, 0, '#fffbe0')
  }
  const arrow = new Vox(5, 5, 16)
  arrow.box(2, 2, 2, 2, 2, 13, '#ffffff').box(1, 2, 0, 3, 2, 3, '#ff7da0').box(2, 1, 0, 2, 3, 3, '#ff7da0').box(1, 1, 13, 3, 3, 14, '#ff7da0').set(2, 2, 15, '#ffc2d2')
  const leg = new Vox(5, 6, 6)
  leg.box(0, 1, 0, 4, 5, 4, C[1]).box(0, 0, 0, 4, 1, 5, '#fff6e0')
  const tail = new Vox(5, 11, 5)
  tail.box(2, 0, 2, 2, 7, 2, C[0]).ball(2.5, 8.5, 2.5, 2.4, 2.5, 2.4, '#f29a2a')
  return {
    rig: 'fly', hover: 0.75, size: 0.8, color: '#ffd35a', sparks: '#fffbe0',
    parts: [
      part('body', body, [6.5, 0, 6], [0, 0.35, 0]),
      part('head', head, [9.5, 3, 5], [0, 1, 0.12]),
      ...pair('ear', ear, [2.5, 0, 1.5], [0.66, 1.2, 0.1], { parent: 'head' }),
      part('top', halo, [6.5, 0, 6.5], [0, 2.1, -0.1], { parent: 'head', shade: [1, 1.1] }),
      ...pair('wing', wing, [0, 6, 1.5], [0.42, 0.85, -0.55]),
      { ...tilt(part('armL', arm, [1.5, 3, 1], [0.6, 0.8, 0.2]), 1, 0.12), side: 1 },
      { ...tilt(part('armR', arm, [2.5, 3, 1], [-0.6, 0.8, 0.2]), 1, 0.5), side: -1 },
      part('bow', bow, [1.5, 10.5, 5.5], [0.14, 0.02, 1], { parent: 'armL' }),
      part('arrow', arrow, [2.5, 2.5, 2], [0.02, 0.06, 0.3], { parent: 'armL' }),
      ...pair('leg', leg, [2.5, 5, 2.5], [0.36, 0.1, 0.12]),
      part('tail', tail, [2.5, 0, 2.5], [0, 0.4, -0.6]),
    ],
  }
}

// A crab of green bronze that carries a broken temple, a flame still burning inside.
function relicrab() {
  const B = ['#2f9c8c', '#38ab98', '#288a7c']
  const Bd = '#1d6a62'
  const body = new Vox(24, 9, 17)
  body.ball(12, 4.4, 8.5, 11.7, 4.4, 8.2, (x, y) => (y < 3 ? '#e8c98a' : B[y % 3]), 2.5)
  body.dye((x, y, z) => (y === 3 ? AU[1] : y > 3 && (x * 3 + z * 5) % 13 === 0 ? Bd : undefined))
  for (const x of [8, 9, 14, 15]) body.box(x, 2, 15, x, 3, 16, '#e8c98a')
  body.box(10, 3, 16, 13, 3, 16, '#5a2c22')
  const eyesV = new Vox(16, 9, 5)
  for (const x of [1, 11]) {
    eyesV.box(x + 1, 0, 1, x + 2, 4, 2, Bd).box(x, 4, 0, x + 3, 8, 3, '#17171f').box(x, 8, 0, x + 3, 8, 3, B[1])
    eyesV.box(x + 1, 4, 4, x + 2, 5, 4, '#ffb13c').box(x + (x > 5 ? 0 : 2), 6, 4, x + (x > 5 ? 1 : 3), 7, 4, '#ffffff').box(x, 4, 3, x + 3, 7, 3, '#17171f')
  }
  const claw = (big) => {
    const n = big ? 1 : 0
    const v = new Vox(9 + n * 2, 9 + n * 2, 17)
    const m = 4.5 + n
    v.box(3, 3, 0, 5 + n, 5 + n, 5, Bd).ball(m, m, 9, m - 0.2, m - 0.4, 4.6, (x, y) => B[y % 3], 2.6)
    v.box(1, 1, 12, 3, 3 + n, 16, AU[0]).box(1, m + 1, 12, 5 + n, 7 + n * 2, 15, B[1]).box(2, m + 1, 15, 4, 6 + n * 2, 16, AU[0]).box(1, 1, 11, 5 + n, 3, 14, B[2])
    for (const z of [12, 14]) v.set(2, 4 + n, z, '#ffffff').set(4, 4 + n, z, '#ffffff')
    return v
  }
  const leg = new Vox(11, 8, 3)
  for (let i = 0; i < 6; i++) leg.box(i, 5 - (i >> 2) + (i < 4 ? i >> 1 : 1), 0, i + 1, 6 - (i >> 2) + (i < 4 ? i >> 1 : 1), 2, B[2])
  leg.box(6, 2, 0, 8, 6, 2, B[0]).box(8, 0, 0, 9, 2, 1, AU[1])
  const temple = new Vox(20, 22, 17)
  temple.box(1, 0, 1, 18, 1, 15, MARBLE[1]).box(2, 2, 2, 17, 2, 14, MARBLE[0])
  const pillar = (x, z, h) => {
    temple.box(x, 3, z, x + 2, 3, z + 2, AU[0]).box(x, 4, z, x + 2, 3 + h, z + 2, MARBLE[0]).box(x + 1, 4, z, x + 1, 3 + h, z + 2, '#d9cfba')
    if (h > 8) temple.box(x, 12, z, x + 2, 12, z + 2, AU[0])
    else temple.set(x, 3 + h, z, null).set(x + 2, 3 + h, z + 1, null)
  }
  for (const [x, z, h] of [[3, 3, 9], [14, 3, 9], [3, 11, 9], [14, 11, 4], [9, 11, 6], [9, 3, 9]]) pillar(x, z, h)
  temple.box(6, 3, 6, 12, 3, 9, '#ffb13c').ball(9.5, 6, 8, 2.1, 3.6, 1.9, (x, y) => (y > 7 ? '#fffbe0' : '#ffe27a'))
  // The roof has lost its right front corner
  for (let y = 0; y < 8; y++) temple.box(2 + y, 13 + y, 2, 17 - y, 13 + y, 14, y === 0 ? AU[1] : y & 1 ? MARBLE[0] : MARBLE[1])
  temple.each((x, y, z, on) => (on && y > 12 && x * 0.9 + z * 0.7 + (y & 1) > 20.5 + ((x + y) % 3) ? null : undefined))
  temple.dye((x, y, z) => (y > 13 && z === 14 && Math.hypot(x - 7, y - 15.5) < 1.6 ? AU[0] : undefined))
  for (const [x, y, z] of [[1, 2, 15], [2, 2, 15], [1, 2, 14], [18, 1, 6], [18, 2, 7], [18, 2, 8]]) temple.set(x, y, z, '#6fbf5c')
  const claws = [part('armL', claw(true), [4.5, 5, 1], [1.2, 0.2, 0.62]), part('armR', claw(false), [4.5, 4, 1], [-1.2, 0.2, 0.62], { flip: true })]
  return {
    rig: 'bug', size: 0.86, color: '#46c8b0', sparks: '#ffe27a',
    parts: [
      part('body', body, [12, 4, 8.5], [0, 0.78, 0]),
      part('head', eyesV, [8, 0, 1.5], [0, 0.34, 0.72]),
      ...claws.map((p, i) => tilt(tilt({ ...p, side: i ? -1 : 1 }, 0, -0.38), 1, 0.4)),
      part('top', temple, [10, 0, 8.5], [0, 0.44, -0.2]),
      ...pair('legF', leg, [0, 6, 1.5], [1.12, -0.08, 0.4]),
      ...pair('legM', leg, [0, 6, 1.5], [1.22, -0.08, -0.05]),
      ...pair('legB', leg, [0, 6, 1.5], [1.1, -0.08, -0.5]),
    ],
  }
}

// An eagle whose wings are the rays of the sun, a laurel on its brow.
function aureagle() {
  const B = ['#7a4530', '#8a5038', '#6c3b29']
  const W = ['#ffffff', '#f3ede0']
  const body = new Vox(11, 11, 19)
  body.ball(5.5, 5.5, 10, 5.1, 4.9, 8.6, (x, y) => (y < 4 ? '#c98a4c' : B[y % 3]), 2.4)
  body.dye((x, y, z) => (z > 12 ? W[(y + z) & 1] : z === 12 ? AU[0] : y < 5 && (x + z) % 3 === 0 ? '#e0a868' : undefined))
  body.box(4, 3, 18, 6, 5, 18, AU[0]).set(5, 4, 18, '#ff6a3c')
  const head = new Vox(11, 13, 14)
  head.ball(5.5, 6.5, 5, 5, 5.2, 4.8, (x, y) => W[y & 1], 2.6).box(3, 0, 2, 7, 3, 7, W[1])
  head.box(4, 4, 9, 6, 7, 12, AU[0]).box(4, 2, 12, 6, 5, 13, AU[1]).box(4, 4, 9, 6, 4, 11, DAU).set(4, 2, 12, null).set(6, 2, 12, null).set(4, 2, 13, null).set(6, 2, 13, null)
  eyes(head, 1, 6, 2, 3, '#ff8a1f')
  head.box(1, 9, 7, 3, 9, 9, B[2]).box(7, 9, 7, 9, 9, 9, B[2])
  const laurel = new Vox(15, 7, 13)
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const a = 0.35 + i * 0.3
    const x = Math.round(7 + s * Math.sin(a) * 5.6)
    const z = Math.round(6 + Math.cos(a) * 5.4)
    laurel.box(x, 1, z, x, 2 + (i & 1), z, '#4fae5a').set(x + s, 3 + (i & 1), z, '#8ad86a').set(x, 4, z, i % 3 === 1 ? AU[0] : '#8ad86a')
  }
  // Rays: every feather a beam, long and short in turn
  const inner = new Vox(12, 3, 17)
  for (let x = 0; x < 12; x++) inner.box(x, 1, 4 - (x >> 2), x, 1, 15, x % 4 < 2 ? AU[2] : AU[1]).box(x, 1, 2 - (x >> 2) + (x & 1), x, 1, 4 - (x >> 2), '#fff3c4')
  inner.box(0, 0, 12, 11, 2, 16, '#ffffff').box(0, 2, 10, 11, 2, 12, W[1])
  const outer = new Vox(20, 3, 20)
  for (let i = 0; i < 7; i++) {
    const a = 0.12 + i * 0.27
    const l = i & 1 ? 13 : 18
    for (let r = 0; r < l; r += 0.5) {
      const x = Math.round(Math.cos(a) * r)
      const z = Math.round(17 - Math.sin(a) * r)
      const c = r > l - 4 ? '#fff3c4' : i & 1 ? '#ff9a2a' : AU[i % 3]
      outer.set(x, 1, z, c).set(x + (r < l - 3 ? 1 : 0), 1, z, c).set(x, 1, z - (r < l - 5 ? 1 : 0), c)
    }
  }
  outer.ball(1, 1.5, 17, 4, 1.5, 3, '#ffffff')
  const tail = new Vox(13, 2, 12)
  for (let i = 0; i < 5; i++) tail.box(i * 2 + 2 + (i > 2 ? 0 : 0), i & 1, Math.abs(i - 2) * 2, i * 2 + 3, i & 1, 11, i & 1 ? AU[1] : '#ffffff').box(i * 2 + 2, i & 1, Math.abs(i - 2) * 2, i * 2 + 3, i & 1, Math.abs(i - 2) * 2 + 1, '#ff9a2a')
  const leg = new Vox(5, 7, 6)
  leg.box(1, 3, 0, 4, 6, 3, W[1]).box(2, 1, 1, 3, 3, 2, AU[1]).box(1, 0, 1, 4, 1, 3, AU[1]).box(1, 0, 4, 1, 0, 5, '#2b1a18').box(4, 0, 4, 4, 0, 5, '#2b1a18')
  return {
    rig: 'fly', hover: 0.9, size: 0.82, color: '#ffc53a', sparks: '#fff3c4',
    parts: [
      tilt(part('body', body, [5.5, 4, 9.5], [0, 0.9, 0]), 0, -0.45),
      part('head', head, [5.5, 2, 5], [0, 0.62, 0.72]),
      part('top', laurel, [7.5, 1, 6.5], [0, 0.6, -0.04], { parent: 'head' }),
      ...pair('wing', inner, [0, 1.5, 12], [0.36, 0.34, 0.2]).map((p) => tilt(p, 0, -0.6)),
      ...onto('wing', pair('wing2', outer, [0, 1.5, 16], [1.34, 0, 0.12])).map((p) => tilt(p, 0, -0.6)),
      tilt(part('tail', tail, [7, 1, 11], [0, -0.42, -0.72]), 0, -0.5),
      ...pair('leg', leg, [2.5, 6, 2], [0.28, -0.3, 0.2]),
    ],
  }
}

// Secret: a great porcelain mask, blindfolded, with two hands that belong to nobody.
function blindoracle() {
  const P = ['#fffaf0', '#f4ecdf']
  const R = ['#b8283e', '#cc344a']
  const body = new Vox(18, 25, 9)
  // An egg-shaped face, hollow at the back
  body.each((x, y, z) => {
    const w = 8.8 * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - 14) / (y < 14 ? 14 : 11)) ** 2)) ** 0.8
    const a = Math.abs(x + 0.5 - 9)
    if (a > w) return
    const front = 7.5 - (a / 8.8) ** 2 * 4.4 - ((y - 13) / 13) ** 2 * 2
    return z <= front && z > front - 2.6 ? P[(x >> 3) & 1] : undefined
  })
  body.box(8, 8, 6, 9, 13, 8, P[0]).box(7, 8, 6, 10, 8, 7, P[1]) // nose
  for (let x = 6; x < 12; x++) body.face(x, 5, R[1])
  body.face(7, 4, R[0]).face(8, 4, R[0]).face(9, 4, R[0]).face(10, 4, R[0]).face(8, 6, R[0]).face(9, 6, R[0]).face(5, 6, '#d9b8a8').face(12, 6, '#d9b8a8')
  // The blindfold, an eye stitched on it in gold
  for (let y = 13; y < 18; y++) for (let x = 0; x < 18; x++) body.face(x, y, y === 13 || y === 17 ? AU[1] : R[(x + y) & 1 ? 0 : 0])
  for (const [x, y] of [[6, 15], [7, 16], [8, 16], [9, 16], [10, 16], [11, 15], [7, 14], [8, 14], [9, 14], [10, 14]]) body.face(x, y, AU[2])
  body.face(8, 15, '#ffffff').face(9, 15, '#ffffff')
  // Cracks mended with gold
  for (const [x, y] of [[13, 24], [13, 23], [12, 22], [13, 21], [14, 20], [13, 19], [12, 18], [3, 12], [4, 11], [3, 10], [4, 9], [5, 8], [4, 7], [14, 12], [14, 11], [13, 10]]) body.face(x, y, AU[0])
  body.face(5, 9, '#5fd0e8').face(5, 10, '#5fd0e8').face(5, 11, '#9fe8f5') // one tear of light
  const crown = new Vox(25, 15, 3)
  for (let i = 0; i < 9; i++) {
    const a = -1.3 + i * 0.325
    const l = i & 1 ? 10 : 13.5
    for (let r = 8; r < l; r += 0.5) crown.box(Math.round(12 + Math.sin(a) * r), Math.round(Math.cos(a) * r), 1, Math.round(12 + Math.sin(a) * r) + (r < l - 2 ? 1 : 0), Math.round(Math.cos(a) * r), 1, i & 1 ? '#ffffff' : AU[r > l - 2 ? 2 : 0])
  }
  for (let a = -1.45; a < 1.46; a += 0.05) crown.box(Math.round(12 + Math.sin(a) * 8.6), Math.round(Math.cos(a) * 8.6), 0, Math.round(12 + Math.sin(a) * 8.6), Math.round(Math.cos(a) * 8.6), 2, DAU)
  const ribbon = new Vox(4, 20, 3)
  for (let y = 0; y < 20; y++) ribbon.box(0, y, 1 + Math.round(Math.sin(y * 0.6)), 3, y, 1 + Math.round(Math.sin(y * 0.6)), y < 2 ? AU[0] : R[(y >> 1) & 1])
  const veil = new Vox(7, 22, 3)
  for (let y = 0; y < 22; y++) {
    const r = y > 14 ? 3 : y > 5 ? 2 : 1
    veil.box(3 - r, y, 1 + (y % 6 > 3 ? 1 : 0), 3 + r, y, 1 + (y % 6 > 3 ? 1 : 0), ['#6a4aa8', '#5a3d94', '#4a3180'][Math.min(2, (21 - y) >> 3)])
  }
  const hand = new Vox(10, 14, 6)
  hand.box(1, 3, 1, 7, 8, 4, P[0]).box(1, 0, 1, 7, 2, 4, AU[0]).box(1, 1, 0, 7, 1, 5, R[1])
  for (const [x, h] of [[1, 3], [3, 5], [5, 5], [7, 4]]) hand.box(x, 9, 2, x, 8 + h, 4, P[1]).set(x, 8 + h, 4, AU[2])
  hand.box(8, 4, 2, 9, 6, 4, P[1]).set(9, 7, 3, P[1]).box(3, 5, 5, 5, 6, 5, '#5fd0e8').set(4, 6, 5, '#ffffff')
  const star = new Vox(5, 5, 5)
  star.box(2, 0, 2, 2, 4, 2, '#fff3c4').box(0, 2, 2, 4, 2, 2, '#fff3c4').box(2, 2, 0, 2, 2, 4, '#fff3c4').box(1, 1, 1, 3, 3, 3, AU[2])
  const orb = (k, a) => part(`orb${k}`, star, [2.5, 2.5, 2.5], [Math.sin(a) * 1.9, 0.5, Math.cos(a) * 1.9], { shade: [1, 1.1] })
  return {
    rig: 'float', hover: 0.85, size: 0.78, orbit: 0.7, color: '#ff6a7c', sparks: '#fff3c4',
    parts: [
      part('body', body, [9, 12, 4], [0, 1.6, 0]),
      part('crown', crown, [12.5, 0, 1.5], [0, 0.36, -0.12]),
      ...[[-0.62, 0], [0.62, 1]].map(([x, k]) => part(`t${k}`, ribbon, [2, 19, 1.5], [x, 0.3, -0.3])),
      // The veil sways like tails do: tentacles would swing through the face in an attack
      ...[[-0.42, 'tail'], [0, 'tail2'], [0.42, 'tail3']].map(([x, name]) => part(name, veil, [3.5, 21, 1.5], [x, 0.5, -0.24])),
      ...pair('arm', hand, [4.5, 5, 3], [1.62, -0.45, 0.5]).map((p) => tilt(p, 2, -0.3)),
      orb(0, 0.4), orb(1, 2.5), orb(2, 4.6),
    ],
  }
}

// The boss: a fallen titan of cracked gold, half its halo gone, one arm nothing but light.
function aurelion() {
  const G = ['#e8ab2e', '#f2ba3c', '#d99c24']
  const D = '#8a5a1a'
  const L = ['#fffbe0', '#fff0a8']
  const P = ['#5a3a86', '#4c3076']
  const o = { unit: BU }
  // Light shines out of its cracks, which have a dark lower edge
  const crack = (v, list) => list.forEach(([x, y]) => v.face(x, y, D).face(x + 1, y, '#ffffff'))
  const body = new Vox(20, 21, 13)
  body.ball(10, 14, 6.4, 9.8, 6.8, 5.9, (x, y) => G[(y >> 1) % 3], 3.2)
  body.box(5, 6, 2, 14, 9, 10, '#fff3dc').box(4, 5, 1, 15, 6, 11, D).box(8, 4, 11, 11, 7, 12, '#fff3c4').box(9, 5, 12, 10, 6, 12, '#c8324a')
  for (let y = 0; y < 5; y++) for (let x = 3; x < 17; x++) if (y > [1, 0, 2, 0, 1, 3, 0][x % 7] - 1) body.box(x, y, 1, x, y, 11, P[(x >> 1) & 1]) // the torn skirt
  body.dye((x, y, z) => (y < 5 && z > 1 && z < 11 && x > 3 && x < 16 ? null : undefined)).box(5, 3, 3, 14, 5, 9, D)
  // Muscles as plates, and light in the cracks between them
  body.box(3, 13, 11, 8, 17, 12, G[1]).box(11, 13, 11, 16, 17, 12, G[1]).box(6, 9, 10, 8, 11, 11, G[1]).box(11, 9, 10, 13, 11, 11, G[1]).box(3, 12, 11, 8, 12, 11, D).box(11, 12, 11, 16, 12, 11, D)
  crack(body, [[13, 17], [13, 16], [12, 15], [13, 14], [14, 13], [13, 12], [12, 11], [12, 10], [11, 9], [15, 14], [16, 15], [14, 16], [15, 17], [9, 10], [10, 11], [10, 12], [9, 13]])
  body.box(1, 17, 1, 4, 19, 5, P[0]).box(1, 18, 0, 13, 20, 2, P[1]) // a cloak over the back
  for (let x = 2; x < 13; x++) body.box(x, 2 + ((x * 5) % 4), 0, x, 18, 0, P[(x >> 1) & 1])
  const head = new Vox(12, 15, 12)
  head.ball(6, 7, 5.5, 5, 5.8, 5, (x, y) => G[(y >> 1) % 3], 3)
  head.box(5, 5, 10, 6, 9, 11, G[1]).box(2, 9, 9, 9, 10, 10, D) // nose and brow
  for (const x of [2, 3, 8, 9]) head.box(x, 7, 10, x, 8, 10, x === 2 || x === 9 ? D : L[0])
  head.box(4, 3, 10, 7, 3, 10, '#6a3a14')
  for (let x = 1; x < 11; x++) head.box(x, [2, 1, 0, 0, 0, 0, 0, 0, 1, 2][x - 1], 8, x, x > 3 && x < 8 ? 2 : 5, 10, x & 1 ? '#fff3dc' : '#e8dcc0') // a beard of marble
  head.each((x, y, z, on) => (on && (z < 5 || y > 10) ? (x & 1 ? '#fff3dc' : '#e8dcc0') : undefined))
  for (const [x, h] of [[1, 3], [3, 4], [5, 5], [6, 5], [8, 2], [10, 1]]) head.box(x, 11, 9, x, 10 + h, 9, AU[0]) // what is left of its crown
  head.box(1, 11, 2, 10, 11, 9, AU[2])
  crack(head, [[8, 11], [8, 10], [9, 9], [9, 6], [8, 5], [9, 4]])
  const halo = new Vox(33, 33, 3)
  halo.each((x, y, z) => {
    const r = Math.hypot(x - 16, y - 16)
    const a = Math.atan2(y - 16, x - 16)
    if (a > 0.1 && a < 1.05) return // the missing piece
    if (r > 11.5 && r < 14) return z === 2 && (r < 12.3 || r > 13.2) ? D : AU[z]
    if (z === 1 && r >= 14 && r < 16.4 && Math.floor((a + 3.2) * 4.8) % 2) return L[1]
  })
  halo.box(24, 26, 1, 26, 27, 2, AU[0]).box(28, 21, 1, 29, 22, 2, AU[1]) // two splinters still in place
  const arm = new Vox(10, 24, 10)
  arm.ball(5, 19, 5, 4.9, 4.6, 4.8, (x, y) => (y === 17 ? D : G[(y >> 1) % 3]), 3).box(2, 9, 2, 7, 15, 7, G[2]).box(1, 5, 1, 8, 10, 8, '#fff3dc').box(1, 7, 1, 8, 7, 8, AU[0]).box(1, 0, 1, 8, 4, 8, G[1])
  for (const x of [1, 3, 5, 7]) arm.box(x, 0, 9, x + (x === 7 ? 1 : 0), 2, 9, G[2])
  crack(arm, [[3, 21], [4, 20], [4, 19], [5, 18], [3, 14], [4, 13], [4, 12], [6, 3], [5, 4]])
  // The arm of light: loose shards around a bright core
  const ray = new Vox(12, 27, 11)
  ray.ball(6, 22, 5.5, 4.4, 4, 4.4, (x, y) => L[y & 1], 2.4).box(4, 9, 4, 7, 19, 7, L[0]).box(3, 15, 3, 8, 16, 8, '#ffe27a').box(2, 7, 2, 9, 12, 9, L[1]).box(3, 3, 3, 8, 6, 8, L[0])
  for (const [x, l] of [[2, 3], [4, 0], [6, 0], [8, 2]]) ray.box(x, l, 5, x + 1, 5, 7, L[1])
  for (const [x, y, z] of [[0, 13, 3], [10, 15, 6], [1, 18, 8], [10, 9, 2], [0, 8, 7], [9, 20, 9], [1, 24, 2]]) ray.box(x, y, z, x + 1, y + 2, z + 1, AU[0])
  const leg = new Vox(8, 11, 9)
  leg.box(1, 2, 1, 6, 10, 6, G[0]).box(0, 0, 0, 7, 2, 8, G[1]).box(0, 4, 0, 7, 7, 7, '#fff3dc').box(0, 6, 0, 7, 6, 7, AU[0]).box(2, 8, 7, 5, 10, 7, D)
  const hang = new Vox(6, 12, 2)
  for (let x = 0; x < 6; x++) hang.box(x, [3, 1, 0, 2, 0, 4][x], 0, x, 11, 0, x === 0 || x === 5 ? AU[1] : P[x & 1])
  const chip = new Vox(5, 5, 5)
  chip.ball(2.5, 2.5, 2.5, 2.5, 2.3, 2.4, AU[0], 1.4).set(2, 2, 4, L[0])
  return {
    rig: 'golem', size: 0.86, color: '#ffc53a', sparks: '#fffbe0',
    parts: [
      part('body', body, [10, 0, 6], [0, 2.5, 0], o),
      part('head', head, [6, 3, 4], [0, 6.1, 0.9], o),
      part('top', halo, [16.5, 14, 1.5], [0, 6.1, -2.2], { ...o, shade: [0.95, 1.1] }),
      { ...part('armR', arm, [7, 19.5, 5], [-3.5, 5.3, 0.3], o), side: -1 },
      { ...part('armL', ray, [4, 22, 5.5], [3.5, 5.3, 0.3], { ...o, shade: [1.05, 1.15] }), side: 1 },
      part('cloth', hang, [3, 11, 0], [0, 1.5, 1.9], o),
      part('chip1', chip, [2.5, 2.5, 2.5], [4.6, 7.4, -1.4], o),
      part('chip2', chip, [2.5, 2.5, 2.5], [2.9, 9, -1.9], { unit: BU * 0.7 }),
      ...pair('leg', leg, [4, 9.6, 4], [1.45, 0.4, 0], o),
    ],
  }
}

// Eternal: a hydra of royal purple, a different crown on each of its three heads.
function hydraregis() {
  const S = ['#6c48c0', '#7a54d0', '#603eac']
  const Y = '#ffdf9a'
  const T = '#2fd0b8'
  const body = new Vox(18, 14, 22)
  body.ball(9, 6.6, 11, 8.6, 6.5, 10.6, (x, y) => (y < 3 ? Y : S[(y >> 2) % 3]), 2.6)
  body.dye((x, y, z) => (z > 17 && x > 5 && x < 12 ? ((y >> 1) & 1 ? Y : '#f2c878') : undefined))
  const spikes = new Vox(3, 7, 20)
  for (let i = 0; i < 5; i++) spikes.box(1, 0, i * 4, 1, 6 - Math.abs(i - 2), i * 4 + 1, T).box(1, 0, i * 4, 1, 3 - (Math.abs(i - 2) >> 1), i * 4 + 3, '#20a08c').box(0, 0, i * 4, 2, 0, i * 4 + 3, S[2])
  // Neck and head in one piece; the neck curves back, then forward
  const neck = (h, crown, eye) => {
    const v = new Vox(11, h + 15, 19)
    for (let y = 0; y < h; y++) {
      const z = 3 + Math.round(Math.sin((y / h) * 3.1) * -2 + (y / h) * 3)
      v.box(3, y, z, 7, y, z + 4, S[(y >> 2) % 3]).box(4, y, z + 5, 6, y, z + 5, (y >> 1) & 1 ? Y : '#f2c878')
      if (y % 5 === 0) v.box(5, y, Math.max(0, z - 1), 5, y + 1, z - 1, T)
    }
    v.ball(5.5, h + 3.4, 9, 5, 4.2, 5, S[0], 2.7).box(2, h + 1, 12, 8, h + 4, 17, S[1]).box(3, h + 5, 13, 7, h + 5, 15, S[0])
    v.set(3, h + 4, 17, '#241448').set(7, h + 4, 17, '#241448')
    for (const x of [2, 8]) v.box(x, h, 16, x, h, 16, '#ffffff').box(x, h, 13, x, h, 13, '#ffffff')
    for (const x of [0, 9]) v.box(x, h + 3, 9, x + 1, h + 5, 12, '#17171f').box(x, h + 3, 12, x + 1, h + 4, 12, eye).set(x + (x ? 0 : 1), h + 5, 12, '#ffffff').box(x, h + 6, 8, x + 1, h + 6, 12, S[2])
    v.box(0, h + 2, 5, 0, h + 5, 6, T).box(10, h + 2, 5, 10, h + 5, 6, T)
    crown(v, h + 7)
    return v
  }
  const spires = (v, y) => { // a king's crown
    v.box(2, y, 5, 8, y + 1, 11, AU[0]).box(3, y + 1, 6, 7, y + 1, 10, '#c8324a')
    for (const [x, z] of [[2, 5], [5, 5], [8, 5], [2, 8], [8, 8], [2, 11], [5, 11], [8, 11]]) v.box(x, y + 2, z, x, y + (x === 5 ? 5 : 3), z, AU[2])
    v.set(5, y + 1, 11, '#5fe8ff')
  }
  const rays = (v, y) => { // a tiara of light
    v.box(2, y, 9, 8, y, 10, '#e9e2ff')
    for (const [x, h] of [[2, 1], [3, 2], [5, 5], [7, 2], [8, 1]]) v.box(x, y + 1, 9, x, y + h, 9, '#ffffff')
    v.set(5, y + 1, 10, '#ff7da0').set(5, y + 2, 10, '#ff7da0')
  }
  const leaves = (v, y) => { // a wreath
    for (let i = 0; i < 12; i++) {
      const a = i * 0.524
      v.box(Math.round(5 + Math.sin(a) * 4), y - 1, Math.round(8 + Math.cos(a) * 4), Math.round(5 + Math.sin(a) * 4), y + (i & 1), Math.round(8 + Math.cos(a) * 4), i & 1 ? '#8ad86a' : AU[0])
    }
  }
  const jaw = new Vox(7, 3, 9)
  jaw.box(0, 0, 0, 6, 1, 7, S[2]).box(1, 0, 8, 5, 1, 8, S[2]).box(1, 2, 1, 5, 2, 7, '#e8556a').set(0, 2, 7, '#ffffff').set(6, 2, 7, '#ffffff')
  const leg = new Vox(7, 9, 8)
  leg.box(0, 2, 0, 6, 8, 6, S[0]).box(0, 0, 0, 6, 2, 7, S[1]).box(0, 5, 0, 6, 6, 6, AU[0])
  for (const x of [0, 3, 6]) leg.box(x, 0, 7, x, 1, 7, '#ffffff')
  const tail = new Vox(9, 9, 13)
  for (let z = 0; z < 13; z++) tail.ball(4.5, 4.5, z + 0.5, 2 + z * 0.17, 2 + z * 0.17, 0.7, z % 6 === 1 ? '#a488f0' : S[0]).set(4, Math.min(8, 7 + (z >> 2)), z, z % 3 ? null : T)
  const tail2 = new Vox(9, 9, 13)
  for (let z = 3; z < 13; z++) tail2.ball(4.5, 4.5, z + 0.5, 0.8 + z * 0.1, 0.8 + z * 0.1, 0.7, S[0])
  tail2.box(4, 1, 1, 4, 7, 4, T).box(1, 4, 1, 7, 4, 4, T).box(4, 4, 0, 4, 4, 2, '#ffffff')
  const heads = [['head', 14, spires, '#ffd35a', 0, 0.1, 0], ['head2', 10, rays, '#ff7da0', 0.5, -0.06, 0.42], ['head3', 10, leaves, '#8ad86a', -0.5, -0.06, -0.42]]
  return {
    rig: 'quad', heavy: true, size: 0.68, color: '#9a78f0', sparks: '#ffe27a',
    parts: [
      part('body', body, [9, 6, 11], [0, 1.6, 0]),
      ...heads.flatMap(([name, h, crown, eye, x, z, lean]) => [
        tilt(tilt(part(name, neck(h, crown, eye), [5.5, 1, 5], [x, 0.1, 0.9 + z]), 2, -lean), 1, lean),
        // The jaw turns with its leaning neck
        tilt(tilt(part('jaw', jaw, [3.5, 2, 0], [Math.sin(lean) * (h * U + 0.5), Math.cos(lean) * h * U, 0.62], { parent: name, unit: U * 0.96 }), 2, -lean), 1, lean),
      ]),
      part('top', spikes, [1.5, 0, 10], [0, 0.72, -0.3]),
      part('tail', tail, [4.5, 4.5, 12], [0, 0, -1.08]),
      part('tail2', tail2, [4.5, 4.5, 12], [0, 0, -1.32], { parent: 'tail' }),
      ...pair('legF', leg, [3.5, 8.6, 3.5], [0.74, -0.6, 0.72]),
      ...pair('legB', leg, [3.5, 8.6, 3.5], [0.74, -0.6, -0.72]),
    ],
  }
}

// Divine: the first light of all, a long dragon of dawn with a wing on every other segment.
function firstlight() {
  const W = ['#ffffff', '#fff8e8']
  const DAWN = ['#fff0b8', '#ffdca0', '#ffc6a8', '#ffb0c0', '#e0a8ec', '#b8b0ff', '#98d0ff']
  const seg = (k) => {
    const n = 11 - k
    const v = new Vox(11, 13, 11)
    const r = n / 2 - 0.3
    v.ball(5.5, 5.5, 5.5, r, r, 5.4, (x, y) => (y < 4 ? DAWN[k] : y > 7 && k < 5 ? DAWN[Math.max(0, k - 1)] : W[(y >> 2) & 1]), 3)
    v.dye((x, y, z) => (z === 9 ? AU[2] : undefined))
    const top = Math.round(5.5 + r)
    return v.box(5, top - 1, 2, 5, top + (k < 5 ? 1 : 0), 4, AU[0]).box(5, top - 1, 5, 5, top, 6, AU[2])
  }
  const body = new Vox(13, 14, 13)
  body.ball(6.5, 6, 6, 5.9, 5.7, 5.9, (x, y) => (y < 4 ? DAWN[0] : W[0]), 2.8)
  body.dye((x, y, z) => (z === 9 ? AU[2] : undefined)).box(5, 4, 11, 7, 7, 12, AU[0]).box(6, 5, 12, 6, 6, 12, '#5fd8ff').box(6, 11, 2, 6, 13, 4, AU[0])
  const head = new Vox(15, 15, 18)
  head.ball(7.5, 6.5, 6, 5.9, 5.2, 5.8, (x, y) => (y < 4 ? DAWN[0] : W[(y >> 2) & 1]), 2.8)
  head.box(5, 3, 10, 9, 5, 16, W[0]).box(6, 6, 10, 8, 6, 14, DAWN[0]).box(5, 6, 15, 5, 6, 16, AU[0]).box(9, 6, 15, 9, 6, 16, AU[0]).box(5, 2, 10, 9, 2, 15, DAWN[3])
  eyes(head, 2, 6, 3, 3, '#5fd8ff', '#3a2a5a')
  head.box(6, 9, 9, 8, 12, 10, AU[0]).box(7, 10, 11, 7, 11, 11, '#5fd8ff').box(0, 4, 3, 1, 8, 6, DAWN[1]).box(13, 4, 3, 14, 8, 6, DAWN[1]) // jewel and cheek plumes
  for (const x of [4, 10]) head.box(x, 2, 14, x, 4, 14, AU[2]).box(x + (x > 7 ? 1 : -1), 0, 13, x + (x > 7 ? 1 : -1), 2, 13, AU[2]) // whiskers
  const horn = new Vox(9, 15, 9)
  for (let i = 0; i < 14; i++) horn.box(1 + (i >> 2), i, 7 - (i >> 1), 1 + (i >> 2) + (i < 8 ? 1 : 0), i, 7 - (i >> 1) + 1, i > 10 ? '#ffffff' : AU[i % 3])
  horn.box(3, 7, 4, 6, 7, 4, AU[2]).box(6, 7, 4, 6, 10, 4, AU[2])
  const halo = new Vox(21, 21, 1)
  halo.each((x, y) => {
    const r = Math.hypot(x - 10, y - 10)
    const a = Math.floor(((Math.atan2(y - 10, x - 10) + 3.1416) / 6.2832) * 8) & 1
    return r > 6.4 && r < 8.2 ? AU[2] : r >= 8.2 && r < 10.6 && a ? '#fffbe0' : undefined
  })
  const wing = (k, tint) => { // small feathered wings: three rows of feathers
    const w = 17 - k * 2
    const v = new Vox(w, 3, 12)
    for (let x = 0; x < w; x++) {
      const z0 = Math.round((Math.floor(x / 3) * 3 / w) ** 1.6 * 5)
      v.box(x, 1, z0, x, 1, 10, W[0]).box(x, 1, z0, x, 1, z0 + 1, tint)
    }
    return v.box(0, 0, 8, w - 2, 2, 11, '#ffffff').box(0, 2, 10, w - 2, 2, 11, AU[2])
  }
  const wings = (name, k, tint, at, parent) => pair(name, wing(k, tint), [0, 1.5, 9], at, { parent, shade: [0.95, 1.08] }).map((p) => tilt(p, 0, -0.35))
  const tail = new Vox(17, 5, 17)
  for (let i = 0; i < 5; i++) { // the last segment ends in a fan of light
    const a = (i - 2) * 0.42
    for (let r = 0; r < 15 - Math.abs(i - 2) * 2; r += 0.5) tail.box(Math.round(8 + Math.sin(a) * r), 2, Math.round(16 - Math.cos(a) * r), Math.round(8 + Math.sin(a) * r) + 1, 2, Math.round(16 - Math.cos(a) * r), DAWN[Math.min(6, 2 + i)])
  }
  tail.box(7, 1, 12, 9, 3, 16, AU[2])
  const L = 1.05
  return {
    rig: 'serpent', hover: 0.75, wind: 0.32, size: 0.74, color: '#ffe9a8', sparks: '#ffffff',
    parts: [
      part('body', body, [6.5, 6, 6], [0, 1.5, 1.2]),
      part('head', head, [7.5, 4, 3], [0, 0.5, 0.62]),
      part('top', halo, [10.5, 6, 0.5], [0, 0.55, -0.12], { parent: 'head', shade: [1, 1.1] }),
      ...pair('horn', horn, [1.5, 0, 7.5], [0.3, 0.7, 0.3], { parent: 'head' }),
      ...wings('wing', 0, DAWN[1], [0.5, 0.35, 0], 'body'),
      part('seg1', seg(0), [5.5, 5.5, 10], [0, 0, -0.5]),
      part('seg2', seg(1), [5.5, 5.5, 10], [0, 0, -L]),
      ...wings('fin', 2, DAWN[3], [0.42, 0.25, -0.5], 'seg2'),
      part('seg3', seg(2), [5.5, 5.5, 10], [0, 0, -L]),
      part('seg4', seg(4), [5.5, 5.5, 10], [0, 0, -L]),
      ...wings('wing', 4, DAWN[5], [0.32, 0.18, -0.5], 'seg4'),
      part('seg5', seg(5), [5.5, 5.5, 10], [0, 0, -L]),
      part('seg6', tail, [8.5, 2.5, 16], [0, 0, -L]),
    ],
  }
}

export default { gildhound, cherubyte, relicrab, aureagle, blindoracle, aurelion, hydraregis, firstlight }
