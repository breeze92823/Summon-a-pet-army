// Zone 8: the Isles.
import { BU, Vox, eyes, pair, part } from '../kit.js'

const { sin, cos, round, floor, abs, min, max, hypot, PI } = Math

// Turns a finished part for good (its vertices, not its joint): rigs only add to a straight rest pose.
function turn(p, rx = 0, ry = 0, rz = 0) {
  const k = p.side < 0 ? -1 : 1 // the right one stays a mirror image
  const spin = (list, i, j, a) => {
    if (a) for (let n = 0; n < list.length; n += 3) {
      const u = list[n + i]
      const w = list[n + j]
      list[n + i] = u * cos(a) - w * sin(a)
      list[n + j] = u * sin(a) + w * cos(a)
    }
  }
  for (const list of [p.data.pos, p.data.nor]) {
    spin(list, 0, 1, rz * k)
    spin(list, 1, 2, rx)
    spin(list, 2, 0, ry * k)
  }
  return p
}
const turned = (list, ...a) => list.map((p) => turn(p, ...a))

const RAINBOW = ['#ff6b6b', '#ff9b4a', '#ffd84a', '#6be88a', '#5ac8ff', '#8a7aff']
const CLOUD = ['#ffffff', '#f3f8ff', '#cfe2fb']
// A heap of puffs [x, y, z, r], white above and shaded below.
const puffs = (v, list, tones = CLOUD) => {
  for (const [x, y, z, r] of list) v.ball(x, y, z, r, r * 0.86, r, (a, b) => (b < y - r * 0.4 ? tones[2] : b < y + r * 0.2 ? tones[1] : tones[0]), 2.7)
  return v
}

// Legendary: a lamb whose wool is a piece of cloud.
function cumulamb() {
  const P = ['#ffcfae', '#ffc29c']
  const body = puffs(new Vox(22, 17, 19), [[11, 7.5, 9, 7.4], [4.6, 5.6, 7, 4.5], [17.4, 5.6, 7, 4.5], [5.5, 6.5, 13, 4.4], [16.5, 6.5, 13, 4.4], [7, 12, 6, 4.4], [14.5, 12.6, 8, 4.3], [11, 6.5, 3.4, 3.4]])
  const head = new Vox(13, 11, 9)
  head.ball(6.5, 5, 4, 6, 4.9, 4.4, (x, y) => P[y < 3 ? 1 : 0], 2.8)
  eyes(head, 1, 4, 3, 4, '#5a9cf0')
  head.box(5, 2, 7, 7, 3, 8, '#ffe3cf').box(5, 3, 8, 7, 3, 8, '#f0788c').face(6, 1, '#a0503c').face(1, 3, '#ff9aa2').face(2, 3, '#ff9aa2').face(10, 3, '#ff9aa2').face(11, 3, '#ff9aa2')
  const curl = puffs(new Vox(15, 9, 10), [[7.5, 4, 5, 4.2], [3.6, 3.4, 5, 3], [11.4, 3.4, 5, 3], [7.5, 4, 7, 3]])
  // Golden horns rolled up like a snail shell
  const horn = new Vox(3, 9, 9)
  for (let i = 0; i < 26; i++) {
    const a = i * 0.24
    const r = 3.6 - i * 0.12
    horn.box(0, round(4 + cos(a) * r), round(4 - sin(a) * r), i < 14 ? 2 : 1, round(4 + cos(a) * r), round(4 - sin(a) * r) + (i < 14 ? 1 : 0), floor(i / 3) & 1 ? '#ffc93c' : '#f0a92a')
  }
  const ear = new Vox(6, 3, 4)
  ear.box(0, 0, 0, 4, 2, 3, P[0]).box(5, 0, 1, 5, 1, 2, P[0]).box(1, 0, 3, 4, 1, 3, '#ff9aa2')
  const leg = new Vox(3, 6, 3)
  leg.box(0, 2, 0, 2, 5, 2, P[1]).box(0, 0, 0, 2, 1, 2, '#4f62b0')
  const bell = new Vox(9, 6, 4)
  bell.box(0, 4, 0, 8, 5, 2, '#5a9cf0').box(3, 1, 1, 5, 3, 3, '#ffd84a').box(3, 0, 1, 5, 0, 3, '#f0a92a').set(4, 0, 3, '#6b3f16')
  return {
    rig: 'hop', color: '#ffffff', sparks: '#bfe0ff', size: 0.98,
    parts: [
      part('body', body, [11, 0, 9.5], [0, 0.42, 0]),
      part('head', head, [6.5, 3, 0], [0, 0.72, 0.72]),
      part('top', curl, [7.5, 1, 5], [0, 0.72, 0.36], { parent: 'head' }),
      ...pair('horn', horn, [0, 4.5, 4.5], [0.68, 0.72, 0.42], { parent: 'head' }),
      ...turned(pair('ear', ear, [0, 1.5, 1.5], [0.6, 0.32, 0.36], { parent: 'head' }), 0, 0.25, -0.12),
      part('bell', bell, [4.5, 5, 0], [0, -0.22, 0.42], { parent: 'head' }),
      ...pair('leg', leg, [1.5, 5.4, 1.5], [0.44, 0.16, 0.4]),
      ...pair('hoof', leg, [1.5, 5.4, 1.5], [0.44, 0.16, -0.44]),
    ],
  }
}

// Legendary: a koi with paper kites for a tail and long ribbons.
function kitefin() {
  const W = ['#fff8ee', '#fff0dc']
  const R = '#f4522c'
  const Y = '#ffc93c'
  const body = new Vox(13, 14, 22)
  body.ball(6.5, 7, 12, 6.2, 6.6, 9.8, (x, y) => W[y & 1], 2.3)
  // Koi patches in big calm shapes, scales in between
  body.dye((x, y, z) => (y > 5 && (hypot(x - 3, z - 6) < 4.6 || hypot(x - 9, z - 13) < 4.2 || (z > 17 && y > 8)) ? (z % 4 === 0 ? '#ff7a4a' : R) : z % 4 === 0 && y > 3 && z < 16 ? '#ffd9b0' : undefined))
  eyes(body, 2, 6, 3, 4, '#38a8e8')
  body.box(4, 3, 19, 8, 5, 21, '#ffd9c0').box(5, 4, 21, 7, 4, 21, '#a8404a')
  const whisker = new Vox(6, 5, 3)
  for (let i = 0; i < 6; i++) whisker.set(i, 3 - [0, 1, 2, 2, 1, 0][i], 1, Y)
  const tri = (h, l, colors) => { // a stiff paper fin on a spar
    const v = new Vox(3, h, l)
    for (let y = 0; y < h; y++) for (let z = 0; z < round(l * (1 - y / h) + 1); z++) v.set(1, y, min(l - 1, z + floor(y * 0.35)), z < 1 ? '#8a4a2a' : colors[floor((y + z) / 4) % colors.length])
    return v
  }
  const dorsal = tri(10, 14, [R, '#ff8a4a'])
  const fin = new Vox(15, 3, 13)
  for (let x = 0; x < 15; x++) for (let z = 0; z < 13; z++) if (abs(z - 6) < 6.4 - abs(x - 6) * (x < 6 ? 0.8 : 0.72)) fin.set(x, 1, z, z === 6 || x === 6 ? '#8a4a2a' : z > 6 === x > 6 ? '#38b8e8' : Y)
  const stem = new Vox(7, 9, 8)
  for (let z = 0; z < 8; z++) stem.box(2, 4 - floor(z / 2.6) - 1, z, 4, 4 + floor(z / 2.6) + 1, z, z % 3 ? W[0] : R)
  // The kite: a tall diamond with spars, four fields and an edge
  const kite = new Vox(3, 25, 21)
  for (let y = 0; y < 25; y++) for (let z = 0; z < 21; z++) {
    const e = abs(y - 12) / 12.4 + (z > 13 ? (z - 13) / 7.4 : (13 - z) / 13.6)
    if (e <= 1) kite.set(1, y, z, y === 12 || z === 13 ? '#8a4a2a' : e > 0.84 ? '#fff8ee' : y > 12 === z > 13 ? R : y > 12 ? Y : '#38b8e8')
  }
  kite.box(0, 11, 12, 2, 13, 14, '#8a4a2a')
  const ribbon = new Vox(3, 9, 24)
  for (let z = 0; z < 24; z++) ribbon.box(1, round(4 + sin(z * 0.42) * 2.6), z, 1, round(4 + sin(z * 0.42) * 2.6) + 1, z, RAINBOW[floor((23 - z) / 4)])
  for (const z of [3, 11, 18]) { // bows
    const y = round(4 + sin(z * 0.42) * 2.6)
    ribbon.box(0, y, z, 2, y + 1, z, Y).box(1, max(0, y - 1), z - 1, 1, min(8, y + 2), z - 1, Y).box(1, max(0, y - 1), z + 1, 1, min(8, y + 2), z + 1, Y)
  }
  return {
    rig: 'swim', hover: 0.55, color: '#ff6a3c', sparks: '#ffe27a', size: 0.86,
    parts: [
      part('body', body, [6.5, 7, 11], [0, 1.15, 0]),
      ...pair('whisker', whisker, [0, 3, 1], [0.42, -0.42, 1.02]),
      part('top', dorsal, [1.5, 0, 9], [0, 0.66, -0.05]),
      ...turned(pair('fin', fin, [0, 1, 6.5], [0.62, -0.2, 0.25]), -0.5, -0.3, -0.25),
      part('tail', stem, [3.5, 4.5, 7.6], [0, 0, -0.95]),
      part('tail2', kite, [1.5, 12.5, 19], [0, 0, -0.75], { parent: 'tail' }),
      turn(part('tail3', ribbon, [1.5, 4, 24], [0, 1.0, -0.8], { parent: 'tail2' }), -0.2),
      turn(part('tail3', ribbon, [1.5, 4, 24], [0, -1.0, -0.8], { parent: 'tail2' }), 0.1),
    ],
  }
}

// Mythic: a horse the wind runs through.
function galehorse() {
  const B = ['#2f6fc0', '#377cd0', '#2a63ae']
  const G = ['#eafcff', '#a8f0f0', '#6adfe4']
  const Y = '#ffd35a'
  const body = new Vox(12, 12, 21)
  body.ball(6, 6, 6, 5.6, 5.6, 5.9, (x, y) => B[y % 3], 2.6).ball(6, 6.2, 14.5, 5.8, 5.8, 6, (x, y) => B[y % 3], 2.6).box(2, 2, 6, 9, 9, 14, B[1])
  body.dye((x, y, z) => (y < 2 ? '#9cc4f0' : undefined))
  // A gust drawn along its sides: two lines that curl
  for (const x of [0, 1, 10, 11]) for (let z = 3; z < 18; z++) for (const [q, l] of [[4, 0], [7, 3]]) if (z > 3 + l && body.at(x, q + round(sin(z * 0.45)), z)) body.set(x, q + round(sin(z * 0.45)), z, G[1])
  const neck = new Vox(7, 11, 14)
  for (let y = 0; y < 11; y++) neck.box(0, y, floor(y * 0.62), 6, y, 7 + floor(y * 0.5), B[y % 3])
  neck.dye((x, y) => (y === 2 || y === 3 ? Y : undefined)).box(2, 0, 7, 4, 2, 8, Y).set(3, 1, 8, '#6adfe4')
  const head = new Vox(11, 12, 17)
  head.ball(5.5, 6.5, 5, 5.1, 5, 4.9, (x, y) => B[y % 3], 2.8).box(3, 1, 8, 7, 6, 12, B[1]).box(2, 1, 13, 8, 5, 15, '#9cc4f0').box(3, 1, 16, 7, 4, 16, '#9cc4f0').set(3, 4, 16, '#1c3f78').set(7, 4, 16, '#1c3f78').box(4, 2, 16, 6, 2, 16, '#1c3f78')
  head.box(4, 6, 9, 6, 7, 13, G[0]).box(3, 8, 9, 7, 10, 9, G[0])
  eyes(head, 0, 6, 3, 4, '#6adfe4')
  head.box(2, 3, 11, 8, 3, 11, Y).box(2, 3, 11, 2, 6, 11, Y).box(8, 3, 11, 8, 6, 11, Y)
  const ear = new Vox(3, 5, 3)
  ear.box(0, 0, 0, 2, 2, 1, B[1]).box(0, 3, 0, 1, 4, 1, B[1]).box(1, 1, 2, 1, 2, 2, '#9cc4f0')
  // Wind: strands that run back and end in a curl
  const gust = (v, x, y, z, len, r, c) => {
    for (let i = 0; i < len; i++) v.box(x, y + round(sin(i * 0.5) * 0.8), z - i, x + 1, y + 1 + round(sin(i * 0.5) * 0.8), z - i, i < len * 0.4 ? G[2] : c)
    for (let a = 0; a < 5.2; a += 0.25) v.box(x, round(y + r + cos(PI + a) * (r - a * 0.22)), round(z - len - sin(a) * (r - a * 0.22)), x + 1, round(y + r + cos(PI + a) * (r - a * 0.22)), round(z - len - sin(a) * (r - a * 0.22)), G[0])
    return v
  }
  const mane = new Vox(4, 24, 21)
  gust(mane, 1, 16, 18, 9, 3, G[1])
  gust(mane, 0, 11, 17, 8, 3, G[0])
  gust(mane, 2, 6, 15, 8, 2.6, G[1])
  gust(mane, 1, 1, 14, 6, 2.4, G[0])
  mane.box(1, 2, 13, 2, 19, 17, G[2]).box(1, 19, 16, 2, 21, 20, G[0]).box(1, 17, 18, 2, 19, 20, G[1])
  const tail = new Vox(5, 26, 13)
  for (let i = 0; i < 20; i++) { // stands up as the rig leans it back
    const r = i < 3 ? 1 : i < 13 ? 2 : 1
    tail.box(2 - min(2, r), i, round(5 + sin(i * 0.32) * 2.4) - r, 2 + min(2, r), i, round(5 + sin(i * 0.32) * 2.4) + r, i < 4 ? G[2] : G[floor(i / 3) % 2])
  }
  for (let a = 0; a < 5; a += 0.2) tail.box(1, round(20 + sin(a) * (3.4 - a * 0.3)), round(7 - cos(a) * (3.4 - a * 0.3)), 3, round(20 + sin(a) * (3.4 - a * 0.3)), round(7 - cos(a) * (3.4 - a * 0.3)), G[0])
  const leg = new Vox(5, 13, 6)
  leg.box(1, 8, 1, 4, 12, 4, B[2]).box(1, 3, 1, 3, 8, 3, B[0]).box(1, 0, 1, 3, 1, 4, Y)
  leg.box(1, 2, 1, 3, 3, 3, G[1]).box(4, 3, 1, 4, 4, 2, G[0]).box(1, 3, 0, 3, 5, 0, G[0]).box(2, 6, 0, 2, 6, 0, G[0]) // wind at its heels
  return {
    rig: 'quad', color: '#6adfe4', sparks: '#eafcff', size: 0.78,
    parts: [
      part('body', body, [6, 6, 10.5], [0, 1.78, 0]),
      part('neck', neck, [3.5, 0, 3], [0, 0.18, 0.62]),
      part('head', head, [5.5, 4, 4], [0, 1.36, 1.36]),
      ...pair('ear', ear, [1, 0, 1], [0.34, 0.76, 0.02], { parent: 'head' }),
      turn(part('mane', mane, [2, 2, 16], [0, 0.3, 0.75]), 0.32),
      part('tail', tail, [2.5, 0.5, 5], [0, 0.32, -1.05]),
      ...pair('legF', leg, [2.5, 12.4, 2.5], [0.4, -0.36, 0.72]),
      ...pair('legB', leg, [2.5, 12.4, 2.5], [0.4, -0.36, -0.72]),
    ],
  }
}

// Mythic: a young sky whale. Something has begun to grow on it.
function skycalf() {
  const B = ['#4a8fe0', '#5a9eea', '#3f80d0']
  const L = ['#f4faff', '#cfe4fa']
  const body = new Vox(21, 17, 25)
  body.ball(10.5, 8.5, 13, 10.2, 8.3, 11.8, (x, y) => (y < 7 ? L[x % 4 === 0 && y < 4 ? 1 : 0] : B[y % 3]), 2.5)
  for (const [x, z] of [[4, 6], [15, 9], [6, 17], [13, 4]]) body.dye((a, y, c) => (y > 9 && hypot(a - x, c - z) < 1.6 ? '#a8d4ff' : undefined))
  for (let x = 4; x < 17; x++) body.face(x, 5, '#2f64aa')
  body.face(3, 6, '#2f64aa').face(17, 6, '#2f64aa')
  eyes(body, 2, 7, 3, 4, '#ffd84a')
  body.face(1, 6, '#ff9ab0').face(19, 6, '#ff9ab0')
  // The island: meadow, rock below, a round tree, a hut with a red roof
  const isle = new Vox(17, 19, 17)
  isle.ball(8.5, 1.6, 8.5, 7, 2, 7, '#a98a66', 2.6).ball(8.5, 3, 8.5, 8, 1.6, 8, '#6cc850', 2.6)
  isle.box(5, 4, 7, 6, 10, 8, '#8a5a34').ball(6, 13, 8, 4.8, 4, 4.6, (x, y) => ['#ff9ac8', '#ffb4d8', '#ff86bc'][y % 3], 2.5).box(6, 7, 9, 6, 8, 10, '#8a5a34')
  isle.box(10, 4, 5, 13, 6, 8, '#fff3dc').box(11, 4, 8, 12, 5, 8, '#8a5a34')
  for (let i = 0; i < 3; i++) isle.box(9 + i, 7 + i, 4, 14 - i, 7 + i, 9, '#e8503c')
  isle.set(12, 4, 12, '#ffd84a').set(4, 4, 12, '#ffffff').set(10, 4, 13, '#ff6b6b')
  const fin = new Vox(13, 3, 9)
  for (let x = 0; x < 13; x++) fin.box(x, 1, floor(x * 0.35), x, x < 6 ? 2 : 1, 8 - floor(max(0, x - 6) * 0.6), x > 10 ? '#a8d4ff' : B[floor(x / 3) % 3]).box(x, 0, floor(x * 0.35) + 1, x, 0, 7 - floor(max(0, x - 6) * 0.6), L[1])
  const tail = new Vox(11, 9, 10)
  for (let z = 0; z < 10; z++) {
    const r = 1.4 + z * 0.36
    tail.box(round(5 - r), round(4 - r * 0.8), z, round(5 + r), round(4 + r * 0.8), z, B[z % 3]).box(round(5 - r) + 1, round(4 - r * 0.8), z, round(5 + r) - 1, round(4 - r * 0.8), z, L[1])
  }
  const fluke = new Vox(23, 5, 11)
  for (let x = 0; x < 12; x++) {
    const y = 1 + floor((11 - x) / 5)
    const z = floor((11 - x) * 0.55)
    fluke.box(x, y, 6 - z + 1, x, y + 1, max(8 - z, min(9, 10 - floor((11 - x) * 0.3))), x < 3 ? '#a8d4ff' : B[1]).box(22 - x, y, 6 - z + 1, 22 - x, y + 1, max(8 - z, min(9, 10 - floor((11 - x) * 0.3))), x < 3 ? '#a8d4ff' : B[1])
  }
  // Its breath: a little fountain in front of the island
  const spout = new Vox(11, 11, 5)
  spout.box(5, 0, 2, 5, 7, 2, '#d8f6ff').box(4, 0, 1, 6, 1, 3, '#a8e8ff')
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) spout.box(5 + s * i, [8, 9, 9, 7, 5][i - 1], 2, 5 + s * i, [9, 10, 10, 9, 7][i - 1], 2, i > 3 ? '#ffffff' : '#a8e8ff')
  return {
    rig: 'swim', hover: 0.5, color: '#5a9eea', sparks: '#d8f6ff', size: 0.86,
    parts: [
      part('body', body, [10.5, 8, 12.5], [0, 1.15, 0]),
      part('isle', isle, [8.5, 1, 8.5], [0, 0.84, -0.4]),
      part('top', spout, [5.5, 0, 2.5], [0, 0.86, 0.75]),
      ...turned(pair('fin', fin, [0, 1, 5], [0.98, -0.42, 0.4]), 0, -0.2, -0.3),
      part('tail', tail, [5.5, 4, 9], [0, 0.12, -1.2]),
      turn(part('tail2', fluke, [11.5, 1.5, 9], [0, 0.02, -0.95], { parent: 'tail' }), -0.35),
    ],
  }
}

// Secret: a very small thunderstorm in a very bad mood, with a ring of drums.
function thunderpuff() {
  const K = ['#7a6fb0', '#655a9c', '#463c78']
  const Y = '#ffe03c'
  const body = puffs(new Vox(24, 18, 19), [[12, 8.6, 9.5, 8], [5, 7, 9, 4.8], [19, 7, 9, 4.8], [7.5, 13, 8, 4.6], [15.5, 13.6, 8.5, 4.2], [11.5, 5.4, 4.6, 4.4], [8, 5, 13, 4], [16, 5, 13, 4]], K)
  // A thick frown, burning eyes, a mouth full of teeth
  for (const s of [0, 1]) for (let i = 0; i < 6; i++) {
    const x = s ? 18 - i : 5 + i
    const y = 12 - (i >> 1)
    for (const q of [0, 1]) body.face(x, y + q, '#241c48', 2)
    if (i > 0 && i < 5) for (let q = 1; q < 4 + (i < 3 ? 1 : 0); q++) body.face(x, y - q, q < 3 ? '#fff6a0' : Y)
    if (i === 3 || i === 4) body.face(x, y - 2, '#241c48').face(x, y - 3, '#241c48')
  }
  for (let x = 7; x < 17; x++) body.face(x, 4, '#241c48', 2).face(x, 3, '#241c48', 2).face(x, 5, x % 3 === 1 ? '#ffffff' : '#241c48')
  const arm = puffs(new Vox(9, 9, 15), [[4.5, 4.5, 4.5, 4]], K)
  arm.box(4, 4, 6, 4, 4, 13, '#c98a4c').box(3, 3, 12, 5, 5, 14, '#ff5a4a') // a drumstick
  const drum = new Vox(9, 9, 5)
  drum.ball(4.5, 4.5, 3, 4.4, 4.4, 20, '#d9402e').dye((x, y, z) => (z === 0 || z === 4 ? (hypot(x - 4, y - 4) > 3.4 ? Y : (x === 4 && y > 1 && y < 7) || (x === 5 && y > 3 && y < 7) || (x === 3 && y > 1 && y < 5) ? '#ff9b2a' : '#fff6e2') : undefined))
  const bolt = (h) => {
    const v = new Vox(6, h, 2)
    for (let y = 0; y < h; y++) {
      const k = (h - 1 - y) % 6
      v.box(k < 3 ? 3 - k : k - 2, y, 0, min(5, (k < 3 ? 3 - k : k - 2) + (y > 3 ? 2 : 1)), y, 1, y < 3 ? '#fff8c0' : Y)
    }
    return v
  }
  const R = 1.5
  const ring = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * PI * 2 + 0.6
    return turn(part(`orb${i}`, drum, [4.5, 4.5, 2.5], [sin(a) * R, 1.62, cos(a) * R]), 0, a)
  })
  return {
    rig: 'float', hover: 0.75, orbit: 0.8, color: '#8a7ae0', sparks: '#ffe03c', size: 0.84,
    parts: [
      part('body', body, [12, 6, 9.5], [0, 1.15, 0]),
      ...turned(pair('arm', arm, [4.5, 4.5, 4], [1.28, -0.28, 0.55]), -0.5),
      ...[[-0.6, 0.1, 12], [0.1, 0.35, 15], [0.62, -0.1, 11]].map(([x, z, h], i) => part(`t${i}`, bolt(h), [3, h - 0.5, 1], [x, -0.42, z])),
      ...ring,
    ],
  }
}

// The boss: Tempest, a thunder bird with lightning for flight feathers.
function stormroc() {
  const N = ['#33408f', '#3d4ca3', '#2a357a']
  const S = ['#6f86e0', '#8aa2f2']
  const Y = '#ffd93c'
  const H = '#fff8c0'
  const o = { unit: BU }
  const body = new Vox(15, 16, 20)
  body.ball(7.5, 8, 9, 7.1, 7, 8.8, (x, y) => N[y % 3], 2.5).ball(7.5, 9.5, 14, 6.6, 6.2, 5.6, (x, y) => N[y % 3], 2.4)
  // A pale chest with a bolt on it, and scale-like feathers on the flanks
  body.dye((x, y, z) => (z > 12 && y < 12 && x > 2 && x < 12 ? (y % 3 === 0 && x % 2 ? S[1] : '#dfe8ff') : (y + z) % 5 === 0 && x % 3 === 0 ? S[0] : undefined))
  for (const [x, y] of [[8, 11], [7, 10], [8, 10], [6, 9], [7, 9], [6, 8], [7, 8], [8, 8], [9, 8], [8, 7], [9, 7], [7, 6], [8, 6], [7, 5]]) body.face(x, y, Y)
  const head = new Vox(15, 13, 17)
  head.ball(7.5, 6.5, 6, 7.2, 5.8, 5.8, (x, y) => (y > 8 ? S[0] : N[y % 3]), 2.9).box(5, 3, 11, 9, 7, 12, '#f2a92a').box(5, 3, 13, 9, 6, 14, Y).box(6, 1, 15, 8, 5, 15, Y).box(6, 0, 16, 8, 3, 16, H)
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) { // eyes that burn under a slanting brow
    const x = s ? 14 - i : i
    const y = 10 - (i >> 1)
    head.box(x, y, 8, x, y + 1, 12, Y).box(x, y - 3, 11, x, y - 1, 11, i < 4 ? '#1b1f4a' : N[0])
    if (i > 0 && i < 4) head.box(x, y - 2, 11, x, y - 1, 11, i === 3 ? '#ff5a2a' : '#ffffff')
  }
  const jaw = new Vox(5, 3, 7)
  jaw.box(0, 0, 0, 4, 1, 4, '#f2a92a').box(1, 0, 5, 3, 1, 5, '#d98a1c').box(1, 2, 0, 3, 2, 4, '#e2536a')
  const crest = new Vox(13, 17, 14)
  for (const [x, h, c] of [[6, 16, Y], [4, 13, H], [8, 13, H], [2, 9, Y], [10, 9, Y]]) for (let y = 0; y < h; y++) { // jagged gold, swept back
    const z = 12 - floor(y * 0.55) - (floor(y / 4) & 1 ? 2 : 0)
    crest.box(x, y, max(0, z - (y > h - 4 ? 0 : 2)), x + 1 - (y > h - 3 ? 1 : 0), y, max(0, z), y > h - 4 ? '#ffffff' : c)
  }
  // Wings: a dark arm, a row of short feathers, then long ones shaped like bolts.
  const inner = new Vox(15, 4, 22)
  inner.box(0, 0, 16, 14, 3, 20, N[1]).box(0, 0, 21, 14, 2, 21, S[0]).box(0, 1, 9, 14, 2, 15, N[0])
  for (let x = 0; x < 15; x += 3) inner.box(x, 1, 4, x + 1, 2, 9, S[0]).box(x + 2, 1, 6, x + 2, 1, 9, N[2]).box(x, 1, 0, x + 1, 1, 3, Y).box(x + 1, 1, 0, x + 1, 1, 0, H)
  const outer = new Vox(24, 4, 26)
  for (let x = 0; x < 12; x++) outer.box(x, 0, 19 - (x >> 2), x, 3 - (x >> 3), 23 - (x >> 1), N[1]).box(x, 1, 24 - (x >> 1), x, 2, 24 - (x >> 1), S[0])
  for (let i = 0; i < 6; i++) { // each zigzags on its way out
    const len = [12, 15, 17, 18, 17, 14][i]
    const a = 1.5 - i * 0.27
    for (let r = 0; r < len; r++) {
      const jag = (floor(r / 4) & 1 ? 1 : -1) * (r > 3 ? 1 : 0)
      const x = 2 + i * 1.9 + cos(a) * r + sin(a) * jag
      const z = 20 - i * 0.3 - sin(a) * r + cos(a) * jag
      const w = r > len - 4 ? 0 : 1
      outer.box(max(0, round(x)), 1, max(0, round(z)), min(23, max(0, round(x)) + w), 1, max(0, round(z)) + w, r > len - 4 ? H : r > len * 0.5 ? Y : i & 1 ? N[0] : S[0])
    }
  }
  const tail = new Vox(23, 4, 22)
  for (const [k, len] of [[-2, 14], [2, 14], [-1, 18], [1, 18], [0, 21]]) for (let r = 0; r < len; r++) {
    const x = round(11 + k * (r * 0.2 + 1.2) + (floor(r / 4) & 1 ? 0.8 : -0.4))
    tail.box(x - 1, k ? 1 : 2, 21 - r, x + (r > len - 3 ? -1 : 1), k ? 1 : 2, 21 - r, r > len - 4 ? H : r > len * 0.55 ? Y : k & 1 ? S[0] : N[0])
  }
  tail.box(8, 0, 17, 14, 3, 21, N[1])
  const leg = new Vox(9, 12, 11)
  leg.ball(4.5, 9, 4, 3.6, 3.2, 3.8, (x, y) => N[y % 3], 2.8).box(3, 2, 3, 5, 7, 5, '#f2a92a').box(3, 1, 2, 5, 2, 6, Y)
  for (const x of [1, 4, 7]) leg.box(x, 1, 6, x, 2, 8, Y).box(x, 0, 8, x, 1, 9, '#2a2440').set(x, 0, 10, '#2a2440')
  leg.box(2, 1, 6, 6, 2, 6, Y).box(4, 0, 0, 4, 1, 1, '#2a2440')
  const wing2 = pair('wing2', outer, [0, 1.5, 21], [4.6, 0.12, 0], { ...o, parent: 'wingL' })
  wing2[1].parent = 'wingR'
  return {
    rig: 'fly', hover: 1.6, color: '#ffd93c', sparks: '#fff8c0', size: 0.84,
    parts: [
      turn(part('body', body, [7.5, 8, 9], [0, 5.2, 0], o), -0.35),
      part('head', head, [7.5, 4, 4], [0, 2.9, 2.5], o),
      part('jaw', jaw, [2.5, 3, 0], [0, 0, 2.2], { ...o, parent: 'head' }),
      part('top', crest, [6.5, 0, 12], [0, 2.1, 0.5], { ...o, parent: 'head' }),
      ...turned(pair('wing', inner, [0, 1.5, 18], [1.7, 1.6, 0.9], o), -0.55, 0, 0.1),
      ...turned(wing2, -0.55, 0, 0.1),
      turn(part('tail', tail, [11.5, 1.5, 20], [0, -1.6, -2.2], o), 0.3),
      ...pair('leg', leg, [4.5, 10, 4], [1.25, -2.1, 0.3], o),
    ],
  }
}

// Eternal: a dragonfly whose wings are church windows.
function prismwing() {
  const T = ['#3a2f6b', '#46397f', '#30275a']
  const Y = '#ffcf4a'
  const LEAD = '#2a2148'
  const body = new Vox(9, 10, 14)
  body.ball(4.5, 5, 7.5, 4.2, 4.6, 6.6, (x, y) => T[y % 3], 2.5).dye((x, y, z) => (z % 4 === 1 && y > 3 ? Y : y < 3 ? '#7de8d8' : undefined))
  const head = new Vox(17, 11, 10)
  head.ball(8.5, 5, 4.5, 4.6, 4.4, 4.3, (x, y) => T[y % 3], 2.6)
  // Two great faceted eyes with a friendly look
  for (const s of [0, 1]) head.ball(s ? 13 : 4, 6, 5, 4, 4.6, 4.2, (x, y) => (y > 7 ? '#b8fff0' : y > 4 ? '#4fe0cf' : '#22a8b0'), 2.3)
  for (const x of [3, 4, 5, 11, 12, 13]) for (let y = 4; y < 8; y++) head.face(x, y, '#17171f')
  head.face(5, 7, '#ffffff').face(13, 7, '#ffffff').face(4, 4, '#ff7ad0').face(12, 4, '#ff7ad0')
  head.box(7, 1, 8, 9, 2, 8, Y).box(8, 9, 5, 8, 10, 7, Y).set(8, 10, 8, '#ff7ad0')
  const abdomen = (d, w, first) => {
    const v = new Vox(w, w, d)
    for (let z = 0; z < d; z++) v.box(0, 0, z, w - 1, w - 1, z, z % 5 === 0 ? Y : z % 5 === 3 ? '#4fe0cf' : T[z % 3])
    return first ? v : v.box(0, 0, 0, w - 1, w - 1, 0, '#ff7ad0')
  }
  // Stained glass: panes of colour in dark lead, a gold rim.
  const glass = (len, wide, hues) => {
    const v = new Vox(len, 1, wide)
    const mid = (wide - 1) / 2
    const half = (x) => mid * min(1, 0.34 + 0.9 * sin(PI * min(1, (x / len) * 0.86 + 0.06)))
    for (let x = 0; x < len; x++) for (let z = 0; z < wide; z++) {
      const w = half(x)
      const d = z - mid
      if (abs(d) > w) continue
      const rim = w - abs(d) < 1 || x === len - 1
      const lead = x % 6 === 5 || abs(d - sin(x * 0.45) * 0.8) < 0.6
      v.set(x, 0, z, rim ? Y : lead ? LEAD : hues[(floor(x / 6) * 2 + (d > 0 ? 1 : 0)) % hues.length])
    }
    return v
  }
  const front = glass(26, 11, ['#ff5a7a', '#ff9b4a', '#ffd84a', '#ff7ad0', '#b07aff', '#ff6b6b'])
  const back = glass(22, 11, ['#4fd0ff', '#6be88a', '#5a8aff', '#b8f06a', '#4fe0cf', '#8a7aff'])
  const legs = new Vox(9, 5, 7)
  for (const [x, z] of [[1, 1], [7, 1], [0, 3], [8, 3], [1, 5], [7, 5]]) legs.box(x, 0, z, x, 3, z, LEAD).set(x < 4 ? x + 1 : x - 1, 4, z, LEAD).set(x, 0, min(6, z + 1), Y)
  return {
    rig: 'fly', hover: 0.85, color: '#ff7ad0', sparks: '#b8fff0', size: 0.98,
    parts: [
      part('body', body, [4.5, 5, 7], [0, 1.2, 0]),
      part('head', head, [8.5, 4, 2], [0, 0.18, 0.72]),
      ...turned(pair('wing', front, [0, 0.5, 6], [0.26, 0.42, 0.34]), -0.85, 0.3, 0.42),
      ...turned(pair('wing2', back, [0, 0.5, 6], [0.26, 0.3, -0.18]), -0.7, -0.3, 0.05),
      part('tail', abdomen(12, 4, true), [2, 2, 12], [0, 0.06, -0.66]),
      part('tail2', abdomen(13, 3), [1.5, 1.5, 13], [0, 0, -1.34], { parent: 'tail' }),
      part('legs', legs, [4.5, 5, 3.5], [0, -0.42, 0.2]),
    ],
  }
}

// Divine: the white and gold dragon that keeps the sky's pearl.
function cloudlong() {
  const W = ['#ffffff', '#f4f1ff', '#e8e6fb']
  const Y = '#ffc93c'
  const O = '#f0a020'
  const M = ['#7ad8ff', '#4fb8f5', '#b8efff']
  const neck = new Vox(9, 13, 13)
  for (let y = 0; y < 13; y++) neck.box(1, y, round(y * 0.3), 7, y, 7 + round(y * 0.3), W[y % 3]).box(2, y, 8 + round(y * 0.3), 6, y, 8 + round(y * 0.3), y & 1 ? Y : '#ffe08a')
  neck.box(4, 2, 0, 4, 12, 2, M[0])
  const head = new Vox(21, 23, 21)
  const hx = 4
  head.ball(hx + 6.5, 6, 8, 6, 4.9, 5.4, W[0], 3.4).box(hx + 3, 2, 13, hx + 9, 4, 17, W[0]).box(hx + 2, 2, 17, hx + 10, 4, 19, W[1]).box(hx + 2, 5, 18, hx + 4, 5, 19, Y).box(hx + 8, 5, 18, hx + 10, 5, 19, Y).box(hx + 6, 5, 13, hx + 6, 5, 16, Y).set(hx + 3, 4, 19, '#a86a2c').set(hx + 9, 4, 19, '#a86a2c')
  head.box(hx + 3, 1, 18, hx + 3, 1, 18, '#fff0a0').box(hx + 9, 1, 18, hx + 9, 1, 18, '#fff0a0')
  const face = new Vox(13, 5, 2) // the eyes, set in front of the brow
  eyes(face.box(0, 0, 0, 3, 4, 1, W[0]).box(9, 0, 0, 12, 4, 1, W[0]), 0, 0, 4, 4, '#ff9b2a', '#2a2148')
  face.box(0, 4, 0, 3, 4, 1, Y).box(9, 4, 0, 12, 4, 1, Y)
  for (let z = 0; z < 2; z++) for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) if (face.at(x, y, z)) head.set(hx + x, 6 + y, 12 + z, face.palette[face.at(x, y, z)])
  // Antlers of gold with two points each
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const x = hx + 6 + s * (2 + (i >> 1))
    head.box(x, 10 + i, 7 - (i >> 1), x + (i < 8 ? 1 : 0), 10 + i, 8 - (i >> 1), i > 9 ? '#fff0a0' : Y)
    if (i === 3) head.box(min(x, x + s * 3), 13, 7, max(x, x + s * 3), 13, 7, Y).box(x + s * 3, 14, 7, x + s * 3, 15, 7, '#fff0a0')
    if (i === 5) head.box(x, 10 + i, 7, x, 12 + i, 9, Y)
  }
  // A mane like blue flames round the back of the head
  for (const [x, y, l] of [[1, 9, 5], [0, 6, 6], [1, 3, 5], [3, 1, 4], [19, 9, 5], [20, 6, 6], [19, 3, 5], [17, 1, 4], [7, 11, 6], [10, 12, 7], [13, 11, 6]]) for (let i = 0; i < l + 1; i++) head.box(max(0, x - (i < 4 ? 1 : 0)), min(22, y + (i >> 2)), max(0, 6 - i), min(20, x + 1), min(22, y + 1 + (i >> 2)), max(0, 7 - i), i > l - 2 ? M[2] : M[x & 1])
  const jaw = new Vox(7, 7, 8)
  jaw.box(0, 5, 0, 6, 6, 7, W[1]).box(1, 6, 1, 5, 6, 6, '#ff7a8a').box(2, 1, 1, 4, 4, 3, M[0]).box(3, 0, 1, 3, 0, 2, M[2])
  const whisker = new Vox(20, 9, 3)
  for (let i = 0; i < 20; i++) whisker.box(i, round(4 + sin(i * 0.42) * 2.6), 1, i, round(4 + sin(i * 0.42) * 2.6) + (i < 10 ? 1 : 0), 1, i > 15 ? '#fff0a0' : Y)
  const seg = (w, k) => {
    const v = new Vox(w + 2, w + 5, 9)
    v.ball(w / 2 + 1, w / 2, 4.5, w / 2, w / 2, 6.6, (x, y, z) => (y < 2 ? Y : z === 4 ? '#ffe08a' : W[0]), 4.5)
    for (let z = 0; z < 9; z++) v.box((w >> 1) + 1, w - 1, z, (w >> 1) + 1, w + [0, 1, 2, 2, 1, 0, 1, 2, 1][z], z, M[0]) // the crest
    if (k % 2) v.box(0, (w >> 1) - 1, 3, 0, (w >> 1) + 1, 5, Y).box(w + 1, (w >> 1) - 1, 3, w + 1, (w >> 1) + 1, 5, Y)
    return v
  }
  const end = new Vox(13, 15, 16)
  end.box(5, 5, 11, 7, 7, 15, W[0])
  for (const [dx, dy, l] of [[0, 0, 15], [-1, 1, 12], [1, 1, 12], [-1, -1, 10], [1, -1, 10], [0, 1.6, 11]]) for (let i = 0; i < l; i++) {
    const s = sin((i / l) * PI * 0.8) * 3.4
    end.box(round(6 + dx * s), round(6 + dy * s), 14 - i, round(6 + dx * s) + (i < l - 3 ? 1 : 0), round(6 + dy * s) + (i < l - 3 ? 1 : 0), 14 - i, i > l - 4 ? '#ffffff' : M[abs(round(dx + dy)) % 3])
  }
  const claw = new Vox(6, 8, 8)
  claw.box(1, 3, 0, 4, 7, 3, W[1]).box(1, 1, 1, 4, 3, 5, Y).box(0, 0, 4, 0, 1, 7, O).box(2, 0, 5, 3, 1, 7, O).box(5, 0, 4, 5, 1, 7, O).box(0, 6, 0, 0, 7, 2, M[0])
  const pearl = new Vox(9, 9, 9)
  pearl.ball(4.5, 4.5, 4.5, 4.4, 4.4, 4.4, (x, y) => (y > 6 ? '#ffffff' : y > 3 ? '#ffe3f4' : '#d8c8ff')).face(3, 6, '#ffffff').face(4, 6, '#ffffff')
  const SEG = [9, 9, 8, 7, 6, 5]
  return {
    rig: 'serpent', hover: 0.7, wind: 0.42, color: '#ffc93c', sparks: '#fff0a0', size: 0.74,
    parts: [
      part('body', neck, [4.5, 3, 4], [0, 1.1, 0.7]),
      part('head', head, [10.5, 3, 7], [0, 1.02, 0.3]),
      part('jaw', jaw, [3.5, 6.5, 0], [0, -0.12, 0.68], { parent: 'head' }),
      ...turned(pair('whisker', whisker, [0, 4, 1.5], [0.38, 0.12, 1.28], { parent: 'head' }), 0, -0.45, 0),
      part('pearl', pearl, [4.5, 4.5, 4.5], [0, -0.1, 1.55]),
      ...SEG.map((w, i) => part(`seg${i + 1}`, seg(w, i), [w / 2 + 1, w / 2, 8.6], [0, 0.05, i ? -0.92 : -0.1], { parent: i ? `seg${i}` : 'body' })),
      part('seg7', end, [6.5, 6.5, 15], [0, 0.05, -0.92], { parent: 'seg6' }),
      ...pair('legF', claw, [2.5, 7, 1.5], [0.4, -0.2, -0.1]),
    ],
  }
}

export default { cumulamb, kitefin, galehorse, skycalf, thunderpuff, stormroc, prismwing, cloudlong }
