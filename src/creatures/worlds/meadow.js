// Zone 1: the Meadow.
import { BU, Vox, eyes, pair, part } from '../kit.js'

function budling() {
  const G = ['#4fa83a', '#5cb845', '#47992f']
  const body = new Vox(16, 15, 15)
  body.ball(8, 6.6, 7.4, 7.6, 7.2, 7.3, (x, y) => G[y % 3], 2.5)
  // Cream face, wrapped by the leafy shell.
  body.dye((x, y, z) => (z > 8 && y < 9 && y > 0 && x > 1 && x < 14 ? '#f7ecce' : undefined))
  body.dye((x, y, z) => (z > 6 && y < 2 ? '#e9dab4' : undefined))
  for (const x of [2, 3, 12, 13]) body.face(x, 9, '#5cb845')
  for (const x of [4, 7, 8, 11]) body.face(x, 8, '#5cb845')
  eyes(body, 3, 4, 3, 4, '#2f8f4a')
  body.face(2, 3, '#ff9fb0').face(3, 3, '#ff9fb0').face(12, 3, '#ff9fb0').face(13, 3, '#ff9fb0')
  body.face(7, 3, '#5a3a2c').face(8, 3, '#5a3a2c')
  const sprout = new Vox(15, 9, 5)
  sprout.box(7, 0, 2, 7, 3, 2, '#3f8f2c')
  for (let i = 0; i < 6; i++) sprout.box(6 - i, 3 + (i >> 1), 1, 6 - i, 4 + (i >> 1), 3, i & 1 ? '#6cc850' : '#57b23f').box(8 + i, 3 + (i >> 1), 1, 8 + i, 4 + (i >> 1), 3, i & 1 ? '#6cc850' : '#57b23f')
  sprout.box(6, 4, 1, 8, 6, 3, '#ff8fc0').box(7, 7, 2, 7, 7, 2, '#ffc2dc')
  const foot = new Vox(5, 3, 6)
  foot.box(0, 0, 0, 4, 1, 5, '#7c4a2a').box(0, 2, 0, 4, 2, 3, '#94603a').box(1, 0, 5, 3, 0, 5, '#5f3820')
  const hand = new Vox(2, 5, 4)
  hand.ball(1, 2.5, 2, 1.2, 2.6, 2.1, '#5cb845')
  return {
    color: '#6cc850', rig: 'hop', height: 1.95, body: [0, 0.24, 0],
    parts: [
      part('body', body, [8, 0, 7.5], [0, 0.24, 0]),
      part('top', sprout, [7.5, 0, 2.5], [0, 1.54, -0.05]),
      ...pair('arm', hand, [0, 4.5, 2], [0.84, 0.72, 0.12]),
      ...pair('leg', foot, [2.5, 3, 2.5], [0.36, 0.1, 0.12]),
    ],
  }
}

function sparkfang() {
  const N = ['#262f4c', '#2e3a5e', '#222a44']
  const S = '#3fd0ff'
  const body = new Vox(10, 10, 16)
  body.ball(5, 4.6, 6.6, 4.3, 4, 7, (x, y) => N[y % 3], 3)
  body.ball(5, 5.2, 12, 4.9, 4.9, 3.6, (x, y) => (y < 4 ? '#8fa3c9' : N[(y + 1) % 3]), 2.6)
  for (let i = 0; i < 4; i++) body.box(4, 8 + (i === 2 ? 1 : 0), 2 + i * 3, 5, 9, 3 + i * 3, S)
  body.dye((x, y, z) => (y < 2 && z < 11 ? '#6c7fa8' : undefined))
  for (const x of [1, 8]) body.set(x, 5, 5, S).set(x, 4, 6, S).set(x, 5, 7, S)
  const head = new Vox(12, 11, 13)
  head.ball(6, 5, 5.5, 5.4, 4.8, 5, (x, y) => N[y % 3], 3)
  head.box(4, 2, 9, 7, 4, 12, '#8fa3c9').box(4, 4, 9, 7, 5, 11, '#2e3a5e').box(5, 4, 12, 6, 5, 12, '#11131c')
  head.box(4, 1, 9, 7, 1, 11, '#c9445a')
  head.dye((x, y, z) => (y < 3 && z > 4 && z < 9 ? '#8fa3c9' : undefined))
  eyes(head, 1, 5, 3, 3, S)
  head.box(5, 9, 6, 6, 10, 8, S).face(5, 8, S).face(6, 8, S)
  const ear = new Vox(4, 7, 3)
  for (let y = 0; y < 7; y++) ear.box(y > 3 ? 1 : 0, y, 0, y > 5 ? 1 : y > 2 ? 2 : 3, y, 1, y > 4 ? S : N[y % 3])
  ear.box(1, 1, 2, 2, 3, 2, '#5a78c9')
  const leg = new Vox(4, 7, 4)
  leg.box(0, 1, 0, 3, 6, 3, '#262f4c').box(0, 0, 0, 3, 1, 3, S).set(0, 3, 3, S)
  leg.box(0, 0, 3, 3, 0, 3, '#bdf0ff')
  const tail = new Vox(6, 14, 6)
  for (let y = 0; y < 14; y++) {
    const r = y < 3 ? 1 : y < 9 ? 2.6 : (14 - y) * 0.5
    const c = y > 8 ? (y % 2 ? '#bdf0ff' : S) : N[y % 3]
    tail.box(Math.round(3 - r), y, Math.round(3 - r), Math.round(2 + r), y, Math.round(2 + r), c)
  }
  return {
    color: '#3fd0ff', rig: 'quad', height: 1.95, sparks: S,
    parts: [
      part('body', body, [5, 4, 8], [0, 1.12, 0]),
      part('head', head, [6, 3, 3], [0, 0.42, 0.66]),
      ...pair('ear', ear, [1.5, 0, 1], [0.38, 0.72, 0.12], { parent: 'head' }),
      part('tail', tail, [3, 0.5, 3], [0, 0.22, -0.78]),
      ...pair('legF', leg, [2, 6.5, 2], [0.32, -0.32, 0.5]),
      ...pair('legB', leg, [2, 6.5, 2], [0.3, -0.32, -0.52]),
    ],
  }
}

function solwyrm() {
  const W = ['#ffffff', '#f3f1ea']
  const Y = '#ffc93c'
  const body = new Vox(10, 9, 15)
  body.ball(5, 4.4, 7.5, 4.7, 4.2, 7.3, (x, y) => W[y & 1], 3)
  body.ball(5, 4, 12, 4.4, 4.4, 2.9, (x, y) => (y < 5 ? '#ffe08a' : '#ffffff'), 2.6)
  body.dye((x, y, z) => (y === 7 && z % 4 < 2 ? Y : undefined))
  const head = new Vox(11, 15, 12)
  head.box(3, 0, 1, 7, 6, 5, '#ffffff').box(3, 0, 5, 7, 5, 5, '#ffe08a')
  head.ball(5.5, 8.2, 5, 5.2, 4.3, 4.8, (x, y) => W[y & 1], 3)
  head.box(3, 5, 9, 7, 8, 11, '#fff8e6').box(3, 7, 11, 4, 7, 11, '#d98a5a').box(6, 7, 11, 7, 7, 11, '#d98a5a').box(4, 5, 11, 6, 5, 11, '#d98a5a')
  eyes(head, 0, 8, 3, 3, '#ff8a1f', '#3a2010')
  head.box(4, 3, 9, 6, 4, 10, Y).box(5, 2, 9, 5, 2, 10, Y)
  head.box(4, 12, 6, 6, 13, 8, Y)
  const horn = new Vox(4, 9, 7)
  const H = [[0, 5], [1, 5], [2, 4], [3, 4], [4, 3], [5, 2], [6, 2], [7, 1], [8, 0]]
  for (const [y, z] of H) horn.box(y > 5 ? 1 : 0, y, z, y > 5 ? 1 : 1, y, z + (y < 6 ? 1 : 0), y & 1 ? '#ffb01f' : Y)
  const ear = new Vox(5, 2, 3)
  ear.box(0, 0, 0, 4, 0, 2, '#ffffff').box(1, 1, 1, 3, 1, 1, '#ffd3c2')
  const wing = new Vox(3, 12, 15)
  for (let i = 0; i < 5; i++) {
    const len = 13 - i * 2
    wing.box(1, 10 - i * 2, 14 - len, 1, 11 - i * 2, 14, i & 1 ? Y : '#fff3cf')
    wing.box(1, 10 - i * 2, 14 - len, 1, 10 - i * 2, 15 - len, '#ffa51f')
  }
  wing.box(0, 8, 11, 2, 11, 14, '#ffffff').box(2, 9, 4, 2, 9, 12, '#ffffff')
  const leg = new Vox(3, 8, 3)
  leg.box(0, 2, 0, 2, 7, 2, '#ffffff').box(0, 0, 0, 2, 1, 2, Y)
  const tail = new Vox(4, 7, 5)
  tail.ball(2, 3.5, 2, 1.9, 3.4, 2.2, (x, y) => (y > 3 ? Y : '#ffffff'))
  return {
    color: '#ffc93c', rig: 'quad', height: 2.5, sparks: '#ffe27a',
    parts: [
      part('body', body, [5, 4, 7.5], [0, 1.3, 0]),
      part('head', head, [5.5, 1, 3], [0, 0.22, 0.66]),
      ...pair('horn', horn, [0.5, 0, 5], [0.2, 1.24, 0.12], { parent: 'head' }),
      ...pair('ear', ear, [0, 0.5, 1.5], [0.52, 0.94, 0.06], { parent: 'head' }),
      ...pair('wing', wing, [1, 9, 13], [0.56, 0.44, 0.22]),
      part('tail', tail, [2, 1, 4], [0, 0.32, -0.82]),
      ...pair('legF', leg, [1.5, 7.6, 1.5], [0.34, -0.38, 0.5]),
      ...pair('legB', leg, [1.5, 7.6, 1.5], [0.34, -0.38, -0.56]),
    ],
  }
}

// A boar carrying a load of boulders with a little moss.
function bloomboar() {
  const B = ['#7d5334', '#8a5e3c', '#6f482c']
  const G = ['#7488a8', '#66799a', '#8598b6']
  const body = new Vox(17, 13, 22)
  body.ball(8.5, 6.2, 11, 8, 6.2, 10.8, (x, y) => B[y % 3], 3)
  body.dye((x, y) => (y < 2 ? '#c79a6c' : undefined))
  for (let z = 2; z < 20; z += 3) body.set(0, 6, z, '#5d3a22').set(16, 6, z, '#5d3a22').set(0, 5, z + 1, '#5d3a22').set(16, 5, z + 1, '#5d3a22')
  const head = new Vox(14, 12, 13)
  head.ball(7, 6, 5, 6.6, 5.6, 5, (x, y) => B[(y + 1) % 3], 3)
  head.box(3, 2, 9, 10, 6, 11, '#d9977f').box(3, 2, 12, 10, 6, 12, '#f0b49c').box(4, 4, 12, 5, 5, 12, '#6b3226').box(8, 4, 12, 9, 5, 12, '#6b3226')
  eyes(head, 1, 6, 2, 3, '#c98a3c')
  head.box(1, 9, 8, 4, 9, 9, '#4a2f1c').box(9, 9, 8, 12, 9, 9, '#4a2f1c')
  for (const x of [1, 12]) head.box(x, 2, 9, x, 3, 11, '#fff6e2').box(x, 4, 11, x, 6, 12, '#ffffff')
  const ear = new Vox(4, 5, 2)
  ear.box(0, 0, 0, 3, 2, 1, '#6f482c').box(1, 3, 0, 3, 4, 0, '#8a5e3c').box(1, 0, 1, 2, 1, 1, '#d9977f')
  const leg = new Vox(5, 6, 5)
  leg.box(0, 1, 0, 4, 5, 4, '#6f482c').box(0, 0, 0, 4, 1, 4, '#3a2416')
  // Slabs of rock like armour, one over the other, the front ones standing up.
  const rocks = new Vox(18, 12, 20)
  const slab = (x, y, z, w, h, d, k) => rocks.box(x, y, z, x + w - 1, y + h - 1, z + d - 1, G[k]).box(x, y, z, x + w - 1, y, z + d - 1, '#55678a')
  slab(1, 0, 2, 16, 3, 16, 1)
  slab(2, 3, 11, 7, 6, 5, 0)
  slab(9, 3, 12, 7, 8, 5, 2)
  slab(3, 3, 5, 6, 5, 6, 2)
  slab(9, 3, 6, 6, 6, 6, 0)
  slab(5, 3, 1, 8, 4, 4, 1)
  rocks.dye((x, y, z) => (rocks.at(x, y + 1, z) === 0 && (x * 5 + z * 3) % 7 < 3 ? '#5cb845' : undefined))
  const tail = new Vox(3, 6, 3)
  tail.box(1, 0, 1, 1, 4, 1, '#6f482c').box(0, 4, 0, 2, 5, 2, '#4a2f1c')
  return {
    rig: 'quad', heavy: true, color: '#8a9ab8',
    parts: [
      part('body', body, [8.5, 6, 11], [0, 1.24, 0]),
      part('head', head, [7, 5, 2], [0, 0.1, 1.14]),
      ...pair('ear', ear, [2, 0, 1], [0.6, 0.56, 0.16], { parent: 'head' }),
      part('top', rocks, [9, 0, 10], [0, 0.54, -0.1]),
      part('tail', tail, [1.5, 0, 1.5], [0, 0.32, -1.2]),
      ...pair('legF', leg, [2.5, 6, 2.5], [0.58, -0.55, 0.76]),
      ...pair('legB', leg, [2.5, 6, 2.5], [0.58, -0.55, -0.76]),
    ],
  }
}

// A tall mantis whose arms are folded leaves with a sharp edge.
function mantis() {
  const G = ['#2f9150', '#38a35b', '#287f45']
  const L = ['#8fe05c', '#6ccb46']
  const body = new Vox(7, 7, 19)
  body.ball(3.5, 3.2, 6, 3.3, 3.2, 6, (x, y) => G[y % 3], 2.6) // abdomen
  body.box(2, 3, 11, 4, 5, 18, G[1]).dye((x, y, z) => (y === 6 ? L[0] : z % 3 === 0 && y < 3 ? '#1f6a3a' : undefined))
  const chest = new Vox(5, 10, 5)
  for (let y = 0; y < 10; y++) chest.box(1, y, 1 + (y > 5 ? 1 : 0), 3, y, 3 + (y > 5 ? 1 : 0), G[y % 3])
  chest.box(0, 7, 1, 4, 8, 4, L[1])
  const head = new Vox(13, 8, 7)
  for (let y = 0; y < 6; y++) head.box(6 - y, y + 1, 1, 6 + y, y + 1, 4, G[y % 3]) // a triangle, point down
  head.box(5, 0, 2, 7, 1, 5, '#1f6a3a')
  for (const x of [0, 10]) head.box(x, 4, 2, x + 2, 7, 5, '#17171f').box(x, 4, 5, x + 2, 5, 5, '#ffd84a').set(x + 2, 7, 5, '#ffffff')
  head.box(4, 6, 1, 8, 7, 3, L[0])
  const feeler = new Vox(2, 9, 6)
  for (let y = 0; y < 9; y++) feeler.set(0, y, Math.floor((y * y) / 16), y > 6 ? L[0] : '#1f6a3a')
  const arm = new Vox(4, 20, 9)
  arm.box(1, 11, 1, 2, 19, 2, G[0]).box(1, 11, 1, 2, 12, 7, G[1])
  for (let y = 0; y < 12; y++) { // the blade
    const w = y < 3 ? y : y > 9 ? 12 - y : 3
    arm.box(1, y, 6 - w, 2, y, 7, L[y & 1]).set(1, y, 8, '#e9ffc4').set(2, y, 8, '#e9ffc4')
  }
  const leg = new Vox(13, 13, 2)
  for (let i = 0; i < 7; i++) leg.box(i, 7 + Math.floor(i * 0.7), 0, i, 8 + Math.floor(i * 0.7), 1, G[1])
  for (let y = 0; y < 12; y++) leg.box(7 + Math.floor((12 - y) * 0.35), y, 0, 8 + Math.floor((12 - y) * 0.35), y, 1, y < 2 ? '#1f6a3a' : G[0])
  const wing = new Vox(5, 2, 15)
  for (let z = 0; z < 15; z++) wing.box(z < 3 || z > 12 ? 1 : 0, 0, z, z < 2 ? 2 : 4, 0, z, z % 4 === 0 ? '#b6f08a' : L[1])
  return {
    rig: 'bug', size: 0.78, color: '#7ed957',
    parts: [
      part('body', body, [3.5, 3, 11], [0, 1.18, 0]),
      part('chest', chest, [2.5, 0, 2.5], [0, 0.1, 0.72]),
      part('head', head, [6.5, 1, 3], [0, 1.2, 0.86]),
      ...pair('horn', feeler, [1, 0, 1], [0.3, 0.78, 0.1], { parent: 'head' }),
      ...pair('arm', arm, [1.5, 19, 1.5], [0.36, 0.96, 0.9]),
      ...pair('legF', leg, [0, 8, 1], [0.24, 0.05, 0.5]),
      ...pair('legM', leg, [0, 8, 1], [0.26, 0, 0]),
      ...pair('legB', leg, [0, 8, 1], [0.24, 0, -0.5]),
      ...pair('wing', wing, [0, 0, 14], [0.02, 0.42, 0.2]),
    ],
  }
}

// Epic: a bear grown through with brambles, standing up, thorns along its back.
function bramblehide() {
  const F = ['#4a3f63', '#554970', '#403657']
  const V = ['#3f7d3a', '#4f9447']
  const body = new Vox(18, 18, 15)
  body.ball(9, 8.5, 7.5, 8.4, 8.6, 6.8, (x, y) => F[y % 3], 2.8)
  body.dye((x, y, z) => (z > 9 && y > 2 && y < 13 && x > 4 && x < 13 ? '#8d7fae' : undefined))
  for (const [x, y] of [[8, 9], [9, 9], [7, 8], [10, 8], [8, 7], [9, 7], [6, 10], [11, 10]]) body.face(x, y, '#c9b8ee')
  // Vines wound around the belly
  body.dye((x, y, z) => ((y + Math.floor(x / 3)) % 7 === 0 && z < 12 ? V[x & 1] : undefined))
  const head = new Vox(14, 11, 12)
  head.ball(7, 5, 5, 6.4, 4.9, 5, (x, y) => F[(y + 1) % 3], 2.8)
  head.box(4, 1, 9, 9, 4, 11, '#a698c8').box(5, 4, 11, 8, 4, 11, '#17171f').box(5, 1, 11, 8, 1, 11, '#6a3550')
  eyes(head, 1, 5, 3, 3, '#ffb13c')
  head.box(1, 8, 8, 4, 8, 9, '#2f2843').box(9, 8, 8, 12, 8, 9, '#2f2843')
  const ear = new Vox(4, 4, 3)
  ear.ball(2, 1.5, 1.5, 2, 2.2, 1.4, F[0]).box(1, 1, 2, 2, 2, 2, '#d98ab0')
  const thorns = new Vox(16, 18, 13)
  for (const [x, y, z, h] of [[3, 2, 5, 6], [12, 3, 5, 6], [7, 4, 4, 9], [5, 9, 3, 6], [10, 9, 3, 6], [7, 12, 5, 5], [2, 7, 6, 4], [13, 8, 6, 4]]) {
    for (let i = 0; i < h; i++) {
      const r = i < h / 3 ? 1 : 0
      thorns.box(x - r, y + Math.floor(i * 0.6), Math.max(0, z - i) - 0, x + 1, y + 1 + Math.floor(i * 0.6), Math.max(0, z - i) + 1, i > h - 2 ? '#ffe9c9' : i & 1 ? '#7b3f57' : '#8f4c68')
    }
    thorns.box(x - 1, y, z, x + 2, y + 1, z + 2, V[x & 1])
  }
  thorns.box(7, 14, 7, 9, 15, 9, '#ff6f9c').set(8, 16, 8, '#ffd84a')
  const arm = new Vox(7, 14, 7)
  arm.ball(3.5, 10, 3.5, 3.4, 4, 3.4, F[1], 3).box(1, 3, 1, 5, 9, 5, F[0]).box(0, 0, 1, 6, 3, 6, F[2])
  for (const x of [0, 2, 4, 6]) arm.box(x, 0, 6, x, 1, 6, '#ffe9c9')
  arm.dye((x, y) => (y === 6 || y === 9 ? V[x & 1] : undefined))
  const leg = new Vox(7, 7, 9)
  leg.box(0, 1, 0, 6, 6, 6, F[0]).box(0, 0, 0, 6, 2, 8, F[2]).box(1, 0, 8, 1, 0, 8, '#ffe9c9').box(3, 0, 8, 3, 0, 8, '#ffe9c9').box(5, 0, 8, 5, 0, 8, '#ffe9c9')
  return {
    rig: 'biped', heavy: true, color: '#9b6fd0',
    parts: [
      part('body', body, [9, 0, 7.5], [0, 0.6, 0]),
      part('head', head, [7, 2, 4], [0, 1.86, 0.34]),
      ...pair('ear', ear, [2, 0, 1.5], [0.52, 0.9, 0], { parent: 'head' }),
      part('top', thorns, [8, 0, 9], [0, 0.35, -0.55]),
      ...pair('arm', arm, [3, 12, 3.5], [0.98, 1.56, 0.2]),
      ...pair('leg', leg, [3.5, 6, 3.5], [0.52, 0.16, 0]),
    ],
  }
}

// Legendary: a slender lynx with a fan of petal tails.
function petalynx() {
  const C = ['#fff1dc', '#ffe6c6']
  const P = ['#ff8fc4', '#ff74b3', '#ffa9d3']
  const body = new Vox(9, 9, 16)
  body.ball(4.5, 4.4, 8, 4.2, 4, 7.8, (x, y) => (y > 5 ? '#ffcf86' : C[y & 1]), 2.8)
  body.ball(4.5, 5, 12.5, 4.6, 4.6, 3, (x, y) => (y < 6 ? '#ffffff' : '#ffcf86'), 2.5)
  for (const [x, z] of [[2, 4], [6, 6], [3, 9], [6, 2]]) body.dye((a, y, c) => (y > 6 && Math.abs(a - x) < 1.2 && Math.abs(c - z) < 1.2 ? P[0] : undefined))
  const head = new Vox(13, 11, 11)
  head.ball(6.5, 5, 5, 6.1, 4.8, 4.8, (x, y) => (y < 4 ? '#ffffff' : '#ffcf86'), 2.8)
  head.box(4, 2, 9, 8, 4, 9, '#ffffff').box(6, 4, 9, 6, 4, 10, '#ff6f9c').box(0, 1, 5, 1, 4, 8, '#fff1dc').box(11, 1, 5, 12, 4, 8, '#fff1dc')
  eyes(head, 1, 5, 3, 3, '#4fd07a')
  head.box(5, 8, 8, 7, 9, 9, P[1]).set(6, 10, 8, '#ffd84a').set(4, 9, 8, P[2]).set(8, 9, 8, P[2])
  const ear = new Vox(5, 10, 3)
  for (let y = 0; y < 10; y++) ear.box(y >> 2, y, 0, 4 - (y >> 2), y, 1, y > 7 ? P[1] : '#ffcf86')
  ear.box(1, 1, 2, 3, 4, 2, '#ffd3e6')
  const leg = new Vox(3, 9, 4)
  leg.box(0, 2, 0, 2, 8, 2, C[0]).box(0, 0, 0, 2, 2, 3, P[1])
  // One petal: a long leaf shape, cream inside, with a darker tip.
  const petal = new Vox(7, 18, 3)
  for (let y = 0; y < 18; y++) {
    const r = y < 4 ? 1 : y < 13 ? 3 : 3 - Math.floor((y - 12) / 2)
    petal.box(3 - r, y, 1, 3 + r, y, 1, y > 14 ? '#ff4f9a' : P[y % 3])
    if (r > 1) petal.box(3 - r + 1, y, 2, 3 + r - 1, y, 2, '#ffd9ec')
  }
  petal.box(3, 1, 2, 3, 14, 2, '#ffe27a')
  const tails = [-1.05, -0.53, 0, 0.53, 1.05].map((a, i) => {
    const p = part(`petal${i}`, petal, [3.5, 0, 1.5], [0, 0, 0], { parent: 'tail' })
    // Fanned out by turning the vertices themselves: the whole fan then moves as one tail.
    const turn = (list) => { for (let k = 0; k < list.length; k += 3) { const x = list[k], y = list[k + 1]; list[k] = x * Math.cos(a) + y * Math.sin(a); list[k + 1] = y * Math.cos(a) - x * Math.sin(a) } }
    p.data = { ...p.data, pos: [...p.data.pos], nor: [...p.data.nor] }
    turn(p.data.pos)
    turn(p.data.nor)
    p.at = [0, 0, -Math.abs(a) * 0.12]
    return p
  })
  const root = new Vox(3, 3, 3)
  root.box(0, 0, 0, 2, 2, 2, '#ffcf86')
  return {
    rig: 'quad', color: '#ff8fc4', sparks: '#ffb9dc',
    parts: [
      part('body', body, [4.5, 4, 8], [0, 1.24, 0]),
      part('head', head, [6.5, 3, 3], [0, 0.44, 0.74]),
      ...pair('ear', ear, [2.5, 0, 1], [0.46, 0.72, 0.02], { parent: 'head' }),
      part('tail', root, [1.5, 1, 1.5], [0, 0.26, -0.86]),
      ...tails,
      ...pair('legF', leg, [1.5, 8.6, 1.5], [0.32, -0.26, 0.56]),
      ...pair('legB', leg, [1.5, 8.6, 1.5], [0.32, -0.26, -0.56]),
    ],
  }
}

// The boss: a hulking bark golem on its knuckles, moss on its shoulders, two trees on its back.
function grovewarden() {
  const K = ['#5b3d2c', '#664734', '#4f3426']
  const D = '#33211a'
  const T = ['#a5714c', '#b67f58']
  const M = ['#3f8f37', '#4fa644', '#357a30']
  const LEAF = ['#5fbf55', '#74d066', '#4aa844']
  const o = { unit: BU }
  const body = new Vox(17, 15, 13)
  body.ball(8.5, 8.5, 6, 8.3, 6.4, 5.8, (x, y) => K[y % 3], 3.4) // the great chest
  body.box(4, 0, 3, 12, 5, 9, K[1]).dye((x, y, z) => ((x * 7 + y * 3 + z * 5) % 11 === 0 ? D : undefined))
  body.dye((x, y, z) => (y > 11 && (x * 3 + z * 5) % 7 < 5 ? M[(x + z) % 3] : undefined))
  for (const [x, y] of [[5, 6], [6, 5], [10, 5], [11, 6], [7, 4], [9, 4], [8, 3]]) body.face(x, y, M[(x + y) % 3])
  body.box(4, 0, 9, 5, 2, 9, M[0]).box(11, 0, 9, 12, 3, 9, M[1]).box(7, 0, 9, 9, 1, 9, M[2])
  const head = new Vox(12, 11, 9)
  head.box(1, 2, 0, 10, 9, 6, K[1]).box(2, 2, 7, 9, 7, 7, T[0]).box(3, 3, 8, 8, 6, 8, T[1])
  head.box(0, 8, 5, 11, 9, 8, D).box(1, 10, 1, 10, 10, 5, K[0]).box(0, 9, 6, 2, 10, 7, D).box(9, 9, 6, 11, 10, 7, D) // heavy brow
  for (const x of [2, 3, 8, 9]) head.set(x, 7, 8, '#bfffe6').set(x, 6, 8, '#7ff0c0')
  head.set(5, 5, 8, D).set(6, 5, 8, D)
  // The leafy beard hangs in uneven strands.
  for (let x = 1; x < 11; x++) head.box(x, x % 3 === 0 ? 0 : 1, 8, x, 3, 8, LEAF[x % 3])
  head.box(3, 3, 8, 8, 3, 8, '#2a1a14')
  const beard = new Vox(10, 8, 2)
  for (let x = 0; x < 10; x++) beard.box(x, [4, 2, 1, 3, 0, 1, 2, 0, 3, 4][x], x & 1, x, 7, x & 1, LEAF[x % 3])
  const grove = new Vox(26, 20, 14)
  const trunk = (x, z, lean, h) => {
    for (let y = 0; y < h; y++) {
      const dx = Math.round(lean * y * 0.45)
      grove.box(x + dx, y, z, x + dx + 1, y, z + 1, y & 1 ? K[2] : D)
    }
    const tx = x + Math.round(lean * h * 0.45)
    grove.box(tx, h - 4, z, tx + (lean > 0 ? 4 : 1), h - 4, z + 1, D).box(tx - (lean > 0 ? 0 : 3), h - 4, z, tx, h - 4, z + 1, D)
    const puff = (cx, cy, cz, r) => grove.ball(cx, cy, cz, r, r * 0.72, r, (a, y) => LEAF[y % 3], 3)
    puff(tx + 1, h + 2, z + 1, 3.6)
    puff(tx + lean * 4.5, h - 2, z + 2, 2.7)
    puff(tx - lean * 2.5, h - 1, z - 1, 2.5)
  }
  trunk(8, 6, -1, 13)
  trunk(16, 5, 1, 14)
  for (const [x, z] of [[4, 9], [12, 9], [20, 8], [13, 3]]) grove.box(x, 0, z, x + 1, 1, z + 1, '#d23a34').box(x, 2, z, x, 2, z, '#ff8a7a')
  const arm = new Vox(10, 23, 10)
  arm.ball(5, 18.5, 5, 4.9, 4.4, 4.9, (x, y) => (y > 18 ? M[(x + y) % 3] : K[y % 3]), 3.2)
  arm.box(2, 7, 2, 7, 17, 7, K[0]).box(1, 0, 0, 8, 7, 8, K[1]).box(1, 5, 0, 8, 7, 8, T[0])
  for (const x of [1, 3, 5, 7]) arm.box(x, 0, 9, x + (x === 7 ? 1 : 0), 3, 9, T[x % 2]) // knuckles
  arm.box(0, 2, 3, 0, 5, 6, T[1])
  for (const [x, z, h] of [[1, 7, 6], [3, 8, 8], [6, 8, 5], [8, 6, 7], [1, 3, 5], [8, 3, 8]]) arm.box(x, 16 - h, z, x, 16, z, M[(x + z) % 3]) // vines
  const leg = new Vox(7, 10, 8)
  leg.box(1, 2, 1, 5, 9, 6, K[0]).box(0, 0, 0, 6, 2, 7, K[1]).box(0, 6, 0, 6, 7, 7, M[0]).box(1, 0, 7, 1, 1, 7, T[1]).box(3, 0, 7, 3, 1, 7, T[1]).box(5, 0, 7, 5, 1, 7, T[1])
  return {
    rig: 'golem', color: '#8a6a4c', sparks: '#8dffd0',
    parts: [
      part('body', body, [8.5, 0, 6], [0, 2.75, 0], o),
      part('head', head, [6, 4, 2], [0, 2.7, 1.7], o),
      part('beard', beard, [5, 7, 0], [0, -0.75, 1.75], { ...o, parent: 'head' }),
      part('top', grove, [13, 0, 7], [0, 4.2, -0.9], o),
      ...pair('arm', arm, [5, 19, 5], [3.35, 3.1, 0.5], o),
      ...pair('leg', leg, [3.5, 9, 4], [1.25, 0.1, -0.5], o),
    ],
  }
}

export default { budling, sparkfang, bloomboar, mantis, solwyrm, grovewarden, bramblehide, petalynx }
