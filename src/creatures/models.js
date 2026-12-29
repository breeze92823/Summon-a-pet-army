// Every creature, built from voxels in code. A model is a list of parts; each part hangs on a joint
// (`at`, metres, in its parent's space) and is moved by the rig's animations (rigs.js). Creatures
// face +Z. `rig` picks the animation set.
import { Vox, meshVox } from '../gfx/voxel.js'

const U = 0.115 // m per voxel for normal creatures

const part = (name, v, pivot, at, opt = {}) => ({ name, at, parent: opt.parent ?? 'body', data: meshVox(v, { unit: opt.unit ?? U, pivot, flip: opt.flip, shade: opt.shade }), side: opt.side ?? 0 })
// The same part on both sides: at[0] is mirrored and the right one is a mirror image.
const pair = (name, v, pivot, at, opt = {}) => [
  part(`${name}L`, v, pivot, at, { ...opt, side: 1 }),
  part(`${name}R`, v, pivot, [-at[0], at[1], at[2]], { ...opt, side: -1, flip: true }),
]
// Big friendly eyes: dark block, coloured lower part, white glint. Mirrored.
function eyes(v, x, y, w, h, color, dark = '#17171f') {
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < h; j++) {
      const c = j === 0 && i > 0 && i < w - 1 + (w < 3 ? 1 : 0) ? color : dark
      v.face(x + i, y + j, c)
      v.face(v.w - 1 - x - i, y + j, c)
    }
  }
  v.face(x + w - 1, y + h - 1, '#ffffff')
  v.face(v.w - 1 - x, y + h - 1, '#ffffff')
}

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
    rig: 'hop', height: 1.95, body: [0, 0.24, 0],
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
    rig: 'quad', height: 1.95, sparks: S,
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

function shroomp() {
  const C = ['#8a4fd0', '#9a60de', '#7a42bd']
  const body = new Vox(16, 11, 14)
  body.ball(8, 5, 7, 7.6, 5.4, 6.8, (x, y) => (y < 4 ? '#fff0d2' : ['#6fd3bd', '#62c6b0'][y & 1]), 2.8)
  eyes(body, 2, 4, 3, 4, '#e0a030')
  body.box(4, 3, 13, 11, 3, 13, undefined)
  for (let x = 5; x < 11; x++) body.face(x, 3, '#3c2a4a')
    body.face(6, 2, '#ff7f96').face(7, 2, '#ff7f96').face(8, 2, '#ff7f96')
  for (const [x, y, z] of [[1, 6, 4], [14, 6, 5], [3, 8, 2]]) body.set(x, y, z, '#4fae9a')
  const cap = new Vox(22, 11, 22)
  cap.ball(11, 1, 11, 10.8, 9.5, 10.8, (x, y) => C[y % 3], 2.5)
  cap.dye((x, y) => (y === 0 ? '#f3dfff' : undefined))
  const spot = (cx, cy, cz, r) => cap.dye((x, y, z) => ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < r * r ? '#fff3dc' : undefined))
  spot(11, 10, 11, 3.2)
  spot(5, 6, 18, 2.8)
  spot(18, 6, 16, 2.6)
  spot(2, 4, 9, 2.4)
  spot(19, 5, 6, 2.8)
  spot(9, 6, 2, 2.8)
  spot(12, 3, 21, 2)
  const arm = new Vox(3, 6, 4)
  arm.box(0, 1, 0, 2, 5, 3, '#6fd3bd').box(0, 0, 0, 2, 0, 3, '#fff0d2')
  const foot = new Vox(6, 3, 7)
  foot.box(0, 0, 0, 5, 1, 5, '#62c6b0').box(0, 0, 6, 0, 0, 6, '#fff0d2').box(2, 0, 6, 3, 0, 6, '#fff0d2').box(5, 0, 6, 5, 0, 6, '#fff0d2').box(1, 2, 0, 4, 2, 3, '#6fd3bd')
  return {
    rig: 'hop', height: 2.1,
    parts: [
      part('body', body, [8, 0, 7], [0, 0.22, 0]),
      part('top', cap, [11, 0, 11], [0, 1.14, -0.16]),
      ...pair('arm', arm, [0.5, 5.5, 2], [0.86, 0.72, 0.1]),
      ...pair('leg', foot, [3, 3, 2.5], [0.5, 0.12, 0.1]),
    ],
  }
}

function bloomboar() {
  const B = ['#7d5334', '#8a5e3c', '#6f482c']
  const body = new Vox(16, 13, 21)
  body.ball(8, 6.2, 10.5, 7.6, 6.2, 10.2, (x, y) => B[y % 3], 3)
  body.dye((x, y) => (y < 2 ? '#c79a6c' : undefined))
  for (let z = 1; z < 20; z += 2) body.set(0, 6, z, '#5d3a22').set(15, 6, z, '#5d3a22')
  const head = new Vox(13, 12, 13)
  head.ball(6.5, 6, 5, 6.2, 5.6, 5, (x, y) => B[(y + 1) % 3], 3)
  head.box(3, 2, 9, 9, 6, 11, '#d9977f').box(3, 2, 12, 9, 6, 12, '#f0b49c').box(4, 4, 12, 4, 5, 12, '#6b3226').box(8, 4, 12, 8, 5, 12, '#6b3226')
  eyes(head, 1, 6, 2, 3, '#7ac943')
  head.box(1, 9, 8, 3, 9, 9, '#4a2f1c').box(9, 9, 8, 11, 9, 9, '#4a2f1c')
  for (const x of [1, 11]) head.box(x, 2, 9, x, 3, 11, '#fff6e2').box(x, 4, 11, x, 6, 11, '#ffffff')
  const ear = new Vox(4, 5, 2)
  ear.box(0, 0, 0, 3, 2, 1, '#6f482c').box(1, 3, 0, 3, 4, 0, '#8a5e3c').box(1, 0, 1, 2, 1, 1, '#d9977f')
  const leg = new Vox(5, 6, 5)
  leg.box(0, 1, 0, 4, 5, 4, '#6f482c').box(0, 0, 0, 4, 1, 4, '#3a2416')
  const bed = new Vox(18, 12, 18)
  bed.box(1, 0, 1, 16, 3, 16, '#a9703f').box(2, 1, 2, 15, 3, 15, '#4a2f1c')
  for (const [x, z] of [[1, 1], [16, 1], [1, 16], [16, 16]]) bed.box(x, 0, z, x, 5, z, '#c98a4c')
  bed.each((x, y, z) => ((y === 1 && (x === 1 || x === 16) && z > 1 && z < 16) || (y === 1 && (z === 1 || z === 16) && x > 1 && x < 16) ? '#8a5733' : undefined))
  const plant = (x, z, h, c, top) => {
    bed.box(x, 4, z, x, 3 + h, z, '#3f9437').box(x - 1, 4, z, x + 1, 4, z, '#57b23f').box(x, 4, z - 1, x, 4, z + 1, '#57b23f')
    bed.box(x - 1, 3 + h, z - 1, x + 1, 3 + h, z + 1, c).box(x, 4 + h, z, x, 4 + h, z, top)
  }
  plant(4, 4, 4, '#6f8df0', '#ffe27a')
  plant(9, 5, 5, '#ff8fc0', '#fff3dc')
  plant(13, 4, 3, '#8fd0ff', '#ffe27a')
  plant(4, 10, 3, '#ffd05c', '#ff8a3c')
  plant(9, 11, 6, '#6f8df0', '#ffffff')
  plant(13, 10, 4, '#ff8fc0', '#ffe27a')
  plant(6, 14, 3, '#8fd0ff', '#ffffff')
  plant(12, 14, 3, '#c9a2ff', '#ffe27a')
  const tail = new Vox(3, 5, 3)
  tail.box(1, 0, 1, 1, 3, 1, '#6f482c').box(0, 3, 0, 2, 4, 2, '#57b23f')
  return {
    rig: 'quad', height: 2.35, heavy: true,
    parts: [
      part('body', body, [8, 6, 10.5], [0, 1.24, 0]),
      part('head', head, [6.5, 5, 2], [0, 0.1, 1.1]),
      ...pair('ear', ear, [2, 0, 1], [0.56, 0.56, 0.16], { parent: 'head' }),
      part('top', bed, [9, 0, 9], [0, 0.64, -0.12]),
      part('tail', tail, [1.5, 0, 1.5], [0, 0.32, -1.16]),
      ...pair('legF', leg, [2.5, 6, 2.5], [0.55, -0.55, 0.74]),
      ...pair('legB', leg, [2.5, 6, 2.5], [0.55, -0.55, -0.74]),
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
    rig: 'quad', height: 2.5, sparks: '#ffe27a',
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

// --- Canyon -----------------------------------------------------------------------------
function prickle() {
  const G = ['#3f9c5a', '#4cb06a']
  const body = new Vox(14, 17, 13)
  body.ball(7, 8, 6.5, 6.4, 8.4, 6, (x, y, z) => ((x + z) % 4 === 0 ? '#2f8049' : G[y & 1]), 3)
  body.dye((x, y, z) => (z > 8 && y > 3 && y < 11 && x > 1 && x < 12 ? '#e9f5c6' : undefined))
  eyes(body, 2, 6, 3, 4, '#d9562e')
  for (let x = 5; x < 9; x++) body.face(x, 5, x === 5 || x === 8 ? '#2f3a2c' : '#ffffff')
  body.face(2, 5, '#ffb07a').face(11, 5, '#ffb07a')
  for (const [x, y, z] of [[0, 11, 6], [13, 9, 6], [4, 15, 2], [10, 13, 1], [1, 5, 2], [12, 4, 3], [7, 10, 0], [3, 7, 0], [10, 5, 0]]) body.set(x, y, z, '#fff6d8')
  const flower = new Vox(9, 6, 9)
  flower.box(4, 0, 4, 4, 1, 4, '#2f8049')
  for (const [x, z] of [[4, 1], [4, 7], [1, 4], [7, 4], [2, 2], [6, 6], [2, 6], [6, 2]]) flower.box(x - 1, 2, z - 1, x + 1, 3, z + 1, (x + z) % 4 ? '#ff5f8a' : '#ff86a8')
  flower.box(3, 2, 3, 5, 4, 5, '#ffd05c')
  const arm = new Vox(5, 8, 5)
  arm.box(0, 0, 1, 3, 2, 3, G[0]).box(2, 1, 1, 4, 7, 3, G[1]).set(4, 5, 2, '#fff6d8').set(3, 7, 2, '#fff6d8').box(2, 4, 3, 2, 4, 3, '#fff6d8')
  const foot = new Vox(5, 3, 6)
  foot.box(0, 0, 0, 4, 2, 5, '#c8743a').box(0, 0, 5, 4, 0, 5, '#a35a2a')
  return {
    rig: 'hop', height: 2.2,
    parts: [
      part('body', body, [7, 0, 6.5], [0, 0.22, 0]),
      part('top', flower, [4.5, 0, 4.5], [0.12, 1.84, 0]),
      ...pair('arm', arm, [0, 1, 2.5], [0.7, 0.8, 0]),
      ...pair('leg', foot, [2.5, 3, 2.5], [0.34, 0.1, 0.1]),
    ],
  }
}

function sandscoot() {
  const S = ['#f0b45a', '#e8a648']
  const body = new Vox(12, 7, 18)
  body.ball(6, 3.2, 9, 5.7, 3.3, 8.8, (x, y) => (y < 2 ? '#fff0cc' : S[y & 1]), 2.8)
  body.dye((x, y, z) => (y > 3 && (z + (x > 5 ? 11 - x : x)) % 5 === 0 ? '#2fb8b0' : undefined))
  const head = new Vox(13, 9, 11)
  head.ball(6.5, 4, 5.5, 6.2, 3.9, 5.3, (x, y) => (y < 3 ? '#fff0cc' : S[y & 1]), 2.8)
  head.box(0, 5, 5, 2, 8, 8, '#e8a648').box(10, 5, 5, 12, 8, 8, '#e8a648')
  for (const x of [0, 10]) head.box(x, 5, 9, x + 2, 7, 9, '#17171f').set(x + 1, 5, 9, '#2fb8b0').set(x + 2, 7, 9, '#ffffff')
  for (let x = 2; x < 11; x++) head.face(x, 2, '#7a3f22')
  const frill = new Vox(21, 13, 2)
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * 3.14
    for (let r = 4; r < 10; r++) frill.box(Math.round(10 - Math.cos(a) * r), Math.round(1 + Math.sin(a) * r), 0, Math.min(20, Math.round(10 - Math.cos(a) * r) + 1), Math.min(12, Math.round(1 + Math.sin(a) * r) + 1), 1, r > 8 ? '#fff0cc' : i & 1 ? '#ff7a4a' : '#2fb8b0')
  }
  const leg = new Vox(6, 4, 5)
  leg.box(0, 1, 1, 4, 3, 3, S[1]).box(2, 0, 0, 5, 0, 4, '#c98a34').set(5, 0, 1, '#fff0cc').set(5, 0, 3, '#fff0cc')
  const tail = new Vox(5, 5, 19)
  for (let z = 0; z < 19; z++) {
    const r = Math.max(0, Math.round((z / 18) * 2))
    tail.box(2 - r, 2 - r, z, 2 + r, 2 + r, z, z % 5 === 0 ? '#2fb8b0' : S[z & 1])
  }
  return {
    rig: 'quad', height: 1.7, low: true,
    parts: [
      part('body', body, [6, 3, 9], [0, 0.62, 0]),
      part('head', head, [6.5, 3, 1], [0, 0.2, 0.86]),
      part('top', frill, [10.5, 2, 1], [0, 0.42, 0.72]),
      part('tail', tail, [2.5, 2.5, 18], [0, 0.04, -0.86]),
      ...pair('legF', leg, [0, 3.5, 2.5], [0.52, -0.14, 0.56]),
      ...pair('legB', leg, [0, 3.5, 2.5], [0.52, -0.14, -0.6]),
    ],
  }
}

function geodillo() {
  const R = ['#8a6a5c', '#9a7868', '#7c5d50']
  const body = new Vox(17, 14, 20)
  body.ball(8.5, 5, 10, 8.2, 8.4, 9.6, (x, y, z) => (z % 5 === 0 ? '#5f463c' : R[y % 3]), 2.6)
  body.dye((x, y) => (y < 2 ? '#e8cdb2' : undefined))
  const top = new Vox(14, 10, 17)
  const gem = (x, z, h, c) => {
    for (let y = 0; y < h; y++) {
      const r = y > h - 3 ? 0 : 1
      top.box(x - r, y, z - r, x + r, y, z + r, y > h - 3 ? '#f0d0ff' : (y & 1 ? c : '#c08af5'))
    }
  }
  gem(6, 3, 7, '#9b4dea')
  gem(3, 7, 5, '#7a3bd0')
  gem(9, 7, 9, '#a85cf0')
  gem(5, 11, 8, '#9b4dea')
  gem(10, 12, 5, '#7a3bd0')
  gem(7, 15, 4, '#a85cf0')
  const head = new Vox(11, 10, 13)
  head.ball(5.5, 5, 5, 5.2, 4.6, 5, (x, y) => (y < 4 ? '#e8cdb2' : R[y % 3]), 3)
  head.box(3, 2, 9, 7, 4, 12, '#e8cdb2').box(4, 4, 12, 6, 5, 12, '#5a3a34')
  eyes(head, 0, 5, 3, 3, '#b06cf5')
  const ear = new Vox(3, 6, 2)
  ear.box(0, 0, 0, 2, 4, 0, '#9a7868').box(1, 5, 0, 1, 5, 0, '#9a7868').box(1, 1, 1, 1, 3, 1, '#ffb9c9')
  const leg = new Vox(5, 5, 6)
  leg.box(0, 1, 0, 4, 4, 4, '#c9a48c').box(0, 0, 0, 4, 1, 5, '#e8cdb2')
  const tail = new Vox(5, 5, 9)
  for (let z = 0; z < 9; z++) {
    const r = z > 5 ? 2 : z > 2 ? 1 : 0
    tail.box(2 - r, 2 - r, z, 2 + r, 2 + r, z, z & 1 ? R[0] : '#5f463c')
  }
  tail.box(2, 2, 0, 2, 3, 1, '#c08af5')
  return {
    rig: 'quad', height: 2.4, heavy: true, sparks: '#d9a2ff',
    parts: [
      part('body', body, [8.5, 5, 10], [0, 0.98, 0]),
      part('top', top, [7, 0, 8.5], [0, 0.86, -0.05]),
      part('head', head, [5.5, 4, 2], [0, -0.06, 1.04]),
      ...pair('ear', ear, [1.5, 0, 0.5], [0.34, 0.5, 0.02], { parent: 'head' }),
      part('tail', tail, [2.5, 2.5, 8], [0, -0.1, -1.06]),
      ...pair('legF', leg, [2.5, 5, 2.5], [0.62, -0.36, 0.68]),
      ...pair('legB', leg, [2.5, 5, 2.5], [0.62, -0.36, -0.68]),
    ],
  }
}

function emberkit() {
  const E = ['#f2642c', '#ff7638', '#e4541f']
  const F = ['#ffd23c', '#ff9a2a', '#ff5a24']
  const body = new Vox(9, 9, 14)
  body.ball(4.5, 4.4, 7, 4.2, 4, 6.8, (x, y) => (y < 3 ? '#fff0d8' : E[y % 3]), 2.8)
  body.ball(4.5, 4.4, 11, 4.4, 4.4, 2.9, (x, y) => (y < 6 ? '#fff0d8' : '#ff7638'), 2.4)
  const head = new Vox(13, 11, 12)
  head.ball(6.5, 5, 5, 6.2, 4.8, 4.8, (x, y) => (y < 4 ? '#fff0d8' : E[y % 3]), 2.8)
  head.box(4, 2, 9, 8, 4, 10, '#fff0d8').box(5, 3, 11, 7, 4, 11, '#2b1a18')
  eyes(head, 1, 5, 3, 3, '#ffc13c')
  head.face(6, 8, F[0]).face(6, 9, F[0]).face(5, 8, F[1]).face(7, 8, F[1])
  const ear = new Vox(5, 9, 3)
  for (let y = 0; y < 9; y++) ear.box(y >> 2, y, 0, 4 - (y >> 2), y, 1, y > 6 ? '#3a2220' : E[y % 3])
  ear.box(1, 1, 2, 3, 3, 2, '#ffd9b0').box(2, 4, 2, 2, 5, 2, '#ffd9b0')
  const leg = new Vox(3, 7, 3)
  leg.box(0, 3, 0, 2, 6, 2, E[0]).box(0, 0, 0, 2, 2, 2, '#3a2220')
  const tail = new Vox(9, 15, 9)
  for (let y = 0; y < 15; y++) {
    const r = y < 3 ? 1 : y < 10 ? 3.6 - Math.abs(y - 6) * 0.25 : (15 - y) * 0.6
    tail.ball(4.5, y + 0.5, 4.5, r + 0.4, 0.6, r + 0.4, y < 3 ? E[0] : F[y > 10 ? 0 : y > 6 ? 1 : 2])
  }
  tail.box(2, 11, 4, 2, 13, 4, F[0]).box(6, 10, 5, 6, 12, 5, F[0])
  return {
    rig: 'quad', height: 2, sparks: '#ffb13c',
    parts: [
      part('body', body, [4.5, 4, 7], [0, 1.02, 0]),
      part('head', head, [6.5, 3, 3], [0, 0.36, 0.58]),
      ...pair('ear', ear, [2.5, 0, 1], [0.44, 0.7, 0.08], { parent: 'head' }),
      part('tail', tail, [4.5, 0.5, 4.5], [0, 0.18, -0.66]),
      ...pair('legF', leg, [1.5, 6.6, 1.5], [0.28, -0.28, 0.44]),
      ...pair('legB', leg, [1.5, 6.6, 1.5], [0.28, -0.28, -0.46]),
    ],
  }
}

// --- Bosses: the same building blocks at a larger brick size -----------------------------------
const BU = 0.32
function mossgolem() {
  const K = ['#4a3a30', '#54443a', '#40322a']
  const M = ['#3f8f37', '#4fa644', '#357a30']
  const o = { unit: BU }
  const body = new Vox(15, 14, 12)
  body.ball(7.5, 7, 6, 7.3, 7, 5.6, (x, y) => K[y % 3], 3)
  body.dye((x, y, z) => (y > 9 && (x * 3 + z * 5) % 7 < 5 ? M[(x + z) % 3] : undefined))
  for (const [x, y] of [[3, 8], [4, 7], [5, 5], [10, 8], [9, 6], [11, 5]]) body.face(x, y, M[1])
  body.box(6, 4, 10, 8, 8, 11, '#2a201a')
  for (const [x, y] of [[7, 5], [7, 6], [7, 7], [6, 6], [8, 6]]) body.face(x, y, '#9dff6a')
  const head = new Vox(10, 9, 10)
  head.ball(5, 4, 5, 4.8, 4.3, 4.6, (x, y) => K[(y + 1) % 3], 3.2)
  head.box(1, 6, 8, 8, 7, 9, '#2f241d')
  for (const x of [2, 3, 6, 7]) head.face(x, 5, '#d6ff7a').face(x, 4, '#9dff6a')
  for (let x = 2; x < 8; x++) head.face(x, 1, x & 1 ? '#e8dcc0' : '#1d1612')
  const crown = new Vox(14, 13, 12)
  crown.box(6, 0, 5, 7, 7, 6, '#5f4434').box(3, 3, 5, 6, 4, 6, '#5f4434').box(7, 4, 5, 11, 5, 6, '#5f4434')
  crown.ball(7, 9.5, 6, 4.2, 3.2, 4, (x, y) => M[y % 3], 2.6).ball(3, 6.5, 5.5, 2.9, 2.4, 2.8, (x, y) => M[(y + 1) % 3], 2.6).ball(11, 7.4, 6, 2.8, 2.4, 2.7, (x, y) => M[(y + 2) % 3], 2.6)
  for (const [x, y, z] of [[5, 12, 6], [9, 11, 4], [2, 8, 7], [12, 9, 7], [7, 9, 10]]) crown.set(x, y, z, '#ffb9dc')
  const arm = new Vox(8, 18, 8)
  arm.ball(4, 14.5, 4, 3.8, 3.4, 3.8, (x, y) => M[y % 3], 3).box(2, 5, 2, 5, 13, 5, K[1])
  arm.ball(4, 3.4, 4, 3.9, 3.5, 3.9, (x, y) => K[y % 3], 3.4).box(0, 1, 6, 1, 2, 7, '#7a6a5c').box(3, 1, 7, 4, 2, 7, '#7a6a5c').box(6, 1, 6, 7, 2, 7, '#7a6a5c')
  arm.face(3, 9, M[1]).face(4, 7, M[0]).face(2, 6, M[2])
  const leg = new Vox(7, 9, 8)
  leg.box(1, 2, 1, 5, 8, 6, K[0]).box(0, 0, 0, 6, 2, 7, K[1]).box(0, 2, 0, 6, 2, 3, M[0]).face(2, 5, M[1]).face(4, 4, M[2])
  return {
    rig: 'golem', height: 9.6, sparks: '#b9ff8a',
    parts: [
      part('body', body, [7.5, 1, 6], [0, 2.7, 0], o),
      part('head', head, [5, 2, 3], [0, 3.5, 0.9], o),
      part('top', crown, [7, 0, 6], [0, 2.1, 0.2], { ...o, parent: 'head' }),
      ...pair('arm', arm, [4, 15, 4], [2.9, 2.9, 0.2], o),
      ...pair('leg', leg, [3.5, 9, 4], [1.25, 0.1, 0], o),
    ],
  }
}

function dunetyrant() {
  const D = ['#c8743a', '#d9874a', '#b5642e']
  const K = '#5a2c22'
  const o = { unit: BU }
  const body = new Vox(16, 8, 20)
  body.ball(8, 3.8, 10, 7.8, 3.9, 9.8, (x, y, z) => (z % 4 === 0 ? K : D[y % 3]), 2.8)
  for (const [x, z] of [[5, 5], [10, 5], [5, 9], [10, 9], [5, 13], [10, 13]]) body.box(x, 7, z, x + 1, 7, z + 1, '#ffb53a')
  const head = new Vox(12, 8, 9)
  head.ball(6, 3.8, 4, 5.8, 3.7, 4.2, (x, y) => D[(y + 1) % 3], 3)
  for (const x of [1, 2, 9, 10]) head.face(x, 5, '#fff2b0').face(x, 4, '#ff5a2a')
  head.face(4, 6, '#ff5a2a').face(7, 6, '#ff5a2a')
  head.box(3, 0, 7, 4, 2, 8, '#fff0d0').box(7, 0, 7, 8, 2, 8, '#fff0d0')
  const claw = new Vox(10, 8, 18)
  claw.box(3, 2, 0, 5, 4, 7, K).ball(5, 3.8, 10, 4.6, 3.6, 4.2, (x, y) => D[y % 3], 3)
  claw.box(1, 2, 12, 3, 5, 17, D[1]).box(6, 2, 12, 8, 5, 16, D[2]).box(3, 3, 16, 4, 4, 17, '#fff0d0').box(5, 3, 15, 6, 4, 16, '#fff0d0')
  const seg = new Vox(8, 8, 8)
  seg.ball(4, 4, 4, 3.7, 3.7, 3.7, (x, y) => D[y % 3], 3).box(3, 7, 3, 4, 7, 4, '#ffb53a')
  const sting = new Vox(8, 13, 8)
  sting.ball(4, 4, 4, 3.8, 3.8, 3.8, (x, y) => (y > 5 ? '#ffb53a' : D[y % 3]), 2.8)
  for (let y = 7; y < 13; y++) sting.box(3, y, 2 + (y > 9 ? y - 9 : 0), 4, y, 3 + (y > 9 ? y - 9 : 0), y > 9 ? '#fff0d0' : K)
  const leg = new Vox(11, 11, 4)
  for (let i = 0; i < 6; i++) leg.box(i, 6 + (i >> 1), 1, i + 1, 7 + (i >> 1), 2, D[1])
  leg.box(6, 0, 1, 7, 9, 2, K).box(7, 0, 1, 8, 2, 2, '#fff0d0')
  return {
    rig: 'scorpion', height: 7.6, sparks: '#ffcf5a',
    parts: [
      part('body', body, [8, 3, 10], [0, 2.7, 0], o),
      part('head', head, [6, 3, 1], [0, 0.1, 2.7], o),
      ...pair('arm', claw, [4, 3.5, 1], [2.3, 0, 2.2], o),
      part('tail', seg, [4, 1, 4], [0, 0.4, -2.7], o),
      part('tail2', seg, [4, 1, 4], [0, 2.2, -0.3], { ...o, parent: 'tail' }),
      part('tail3', sting, [4, 1, 4], [0, 2.2, 0.2], { ...o, parent: 'tail2' }),
      ...pair('legF', leg, [0, 7, 2], [1.9, -0.1, 1.4], o),
      ...pair('legM', leg, [0, 7, 2], [2.1, -0.1, 0], o),
      ...pair('legB', leg, [0, 7, 2], [1.9, -0.1, -1.4], o),
    ],
  }
}

const BUILDERS = { budling, sparkfang, shroomp, bloomboar, solwyrm, prickle, sandscoot, geodillo, emberkit, 'boss:meadow': mossgolem, 'boss:canyon': dunetyrant }
const built = new Map()
export function model(id) {
  let m = built.get(id)
  if (!m) {
    built.set(id, (m = BUILDERS[id]()))
    // The real height at rest, with everything on the head: nameplates and portraits use it.
    let top = 0
    for (const p of m.parts) {
      let y = p.at[1]
      for (let q = p; q.name !== 'body'; y += q.at[1]) q = m.parts.find((o) => o.name === q.parent)
      for (let i = 1; i < p.data.pos.length; i += 3) top = Math.max(top, y + p.data.pos[i])
    }
    m.height = top
  }
  return m
}
