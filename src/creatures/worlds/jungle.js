// Zone 7: the Jungle.
import { BU, Vox, column, eyes, pair, part } from '../kit.js'

const { sin, cos, round, floor, abs, min, max, hypot, atan2, PI } = Math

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

// Feathers or petals spread around (cx, cy) in the XY plane, 0 = up. paint(k, t, off): the colour of
// petal k at t along it (0..1) and off cells from its middle.
function fan(v, cx, cy, n, from, to, len, wide, paint, z0 = 0, z1 = v.d - 1) {
  const step = n > 1 ? (to - from) / (n - 1) : 1
  return v.each((x, y, z) => {
    if (z < z0 || z > z1) return
    const r = hypot(x - cx, y - cy)
    const a = atan2(x - cx, y - cy)
    const k = max(0, min(n - 1, round((a - from) / step)))
    const da = a - from - k * step
    const t = (r * cos(da)) / (typeof len === 'function' ? len(k) : len)
    const off = abs(r * sin(da))
    if (t < 0 || t > 1 || off > wide * sin(PI * min(1, t * 0.8 + 0.16)) + 0.3) return
    return paint(k, t, off)
  })
}

// Epic: a quick little raptor with a peacock's fan for a tail.
function raptail() {
  const T = ['#149a94', '#1bb0a6', '#22bfb2']
  const C = '#ffe7b8'
  const O = '#ff8a3c'
  const F = ['#ff5a3c', '#ff8a3c', '#ffc23c']
  const body = new Vox(11, 11, 17)
  body.ball(5.5, 5.4, 7.5, 4.7, 4.6, 7.4, (x, y) => T[y % 3], 2.6).ball(5.5, 6, 12.5, 4.9, 4.9, 4.2, (x, y) => T[y % 3], 2.6)
  body.dye((x, y, z) => (y < 3 || (z > 14 && y < 8) ? C : y > 7 && z % 4 === 1 ? O : undefined))
  const head = new Vox(13, 15, 16)
  head.box(4, 0, 1, 8, 7, 5, T[1]).box(4, 0, 6, 8, 7, 6, C)
  head.ball(6.5, 9.5, 6, 6, 4.4, 5, (x, y) => T[y % 3], 2.8).box(4, 8, 10, 8, 10, 14, T[2]).box(4, 8, 10, 8, 8, 14, C)
  head.box(5, 10, 14, 5, 10, 14, '#0c4f52').box(7, 10, 14, 7, 10, 14, '#0c4f52').box(4, 7, 14, 4, 7, 14, '#ffffff').box(8, 7, 14, 8, 7, 14, '#ffffff').box(4, 7, 12, 4, 7, 12, '#ffffff').box(8, 7, 12, 8, 7, 12, '#ffffff')
  eyes(head, 1, 9, 3, 3, '#ffc23c')
  head.dye((x, y, z) => (y > 11 && x > 4 && x < 8 && z > 3 ? O : undefined))
  const jaw = new Vox(5, 2, 7)
  jaw.box(0, 0, 0, 4, 1, 5, C).box(1, 0, 6, 3, 0, 6, C).box(1, 1, 1, 3, 1, 4, '#e2536a')
  const crest = new Vox(3, 12, 12)
  for (const [z, h, k] of [[8, 5, 2], [5, 8, 1], [2, 10, 0]]) for (let i = 0; i < h; i++) crest.box(i > h - 2 ? 1 : 0, i, max(0, z - (i >> 1)), i > h - 2 ? 1 : 2, i, max(0, z - (i >> 1)) + 2, i > h - 3 ? '#fff0a0' : F[k])
  const arm = new Vox(3, 9, 6)
  arm.box(0, 4, 2, 2, 8, 5, T[1]).box(0, 2, 3, 1, 4, 5, T[0]).box(0, 0, 4, 1, 1, 5, C).box(2, 1, 0, 2, 7, 2, F[1]).box(2, 0, 0, 2, 1, 1, F[2]).box(2, 3, 3, 2, 5, 3, F[0])
  const leg = new Vox(5, 10, 9)
  leg.box(0, 5, 0, 4, 9, 5, T[1]).box(1, 4, 0, 3, 5, 3, T[0]).box(1, 1, 1, 3, 4, 2, C).box(0, 0, 1, 4, 1, 6, C)
  for (const x of [0, 2, 4]) leg.set(x, 0, 7, '#3a2a30')
  leg.box(1, 1, 7, 1, 2, 7, '#3a2a30').set(1, 3, 6, '#3a2a30')
  const tail = new Vox(5, 5, 9)
  for (let z = 0; z < 9; z++) tail.box(z > 4 ? 0 : 1, z > 4 ? 0 : 1, z, z > 4 ? 4 : 3, 3, z, z % 4 === 1 ? O : T[z % 3])
  const plume = fan(new Vox(29, 20, 2), 14, 1, 7, -1.32, 1.32, (k) => 18 - abs(k - 3), 2.5, (k, t, off) => (t > 0.66 && t < 0.86 ? (off < 1.1 ? '#17305c' : '#ffd84a') : t > 0.85 ? '#22bfb2' : F[k % 2]))
  return {
    rig: 'biped', color: '#ff8a3c', sparks: '#ffd84a', size: 0.8,
    parts: [
      part('body', body, [5.5, 5, 8], [0, 1.4, 0]),
      part('head', head, [6.5, 2, 3], [0, 0.32, 0.62]),
      part('jaw', jaw, [2.5, 2, 0], [0, 0.66, 0.76], { parent: 'head' }),
      part('top', crest, [1.5, 0, 6], [0, 1.24, 0.1], { parent: 'head' }),
      ...pair('arm', arm, [1, 8, 4], [0.5, 0.1, 0.5]),
      ...pair('leg', leg, [2, 9, 2.5], [0.42, -0.32, -0.05]),
      part('tail', tail, [2.5, 2, 9], [0, 0.12, -0.72]),
      turn(part('tail2', plume, [14.5, 1, 1], [0, 0.02, -0.92], { parent: 'tail' }), -0.55),
    ],
  }
}

// Legendary: a triceratops whose frill is an open flower.
function tribloom() {
  const B = ['#6a7fd6', '#7489e0', '#5f73c8']
  const L = '#dfe2ff'
  const P = ['#ff7eb6', '#ff97c6']
  const body = new Vox(17, 14, 21)
  body.ball(8.5, 6.6, 10.5, 8.2, 6.6, 10.2, (x, y) => B[y % 3], 2.7)
  body.dye((x, y, z) => (y < 3 ? L : y > 8 && z % 5 === 2 ? '#4c5fb4' : undefined))
  // A garland down its back
  for (const [x, z, c] of [[8, 4, '#ff7eb6'], [5, 8, '#ffd84a'], [11, 10, '#ffffff'], [8, 14, '#ff7eb6']]) body.box(x - 1, 13, z, x + 1, 13, z, c).box(x, 13, z - 1, x, 13, z + 1, c).set(x, 13, z, '#ffb52e').box(x + 1, 12, z + 1, x + 2, 12, z + 2, '#4fae45')
  const head = new Vox(15, 13, 16)
  head.ball(7.5, 6, 5.5, 7, 5.6, 5.4, (x, y) => B[(y + 1) % 3], 2.8)
  head.box(4, 1, 10, 10, 6, 12, B[1]).box(4, 1, 10, 10, 2, 12, L).box(5, 2, 13, 9, 5, 14, '#ffcf6a').box(6, 1, 13, 8, 4, 15, '#f2b244')
  head.box(6, 7, 10, 8, 8, 12, '#fff6e2').box(7, 9, 11, 7, 10, 12, '#fff6e2').set(7, 11, 12, '#ffffff')
  head.set(5, 5, 14, '#5a3a20').set(9, 5, 14, '#5a3a20')
  eyes(head, 1, 5, 3, 3, '#ff7eb6')
  const horn = column(3, 11, 3, (y) => (y < 4 ? 1 : y < 8 ? 0.6 : 0), (y) => (y < 2 ? '#ffd9a0' : y > 7 ? '#ffffff' : '#fff0d0'))
  const frill = new Vox(29, 29, 4)
  fan(frill, 14, 14, 9, 0, (PI * 2 * 8) / 9, 14, 4.4, (k, t, off) => (t > 0.86 ? '#ffd3e6' : off < 0.8 ? '#ffc2dc' : P[k & 1]), 1, 2)
  fan(frill, 14, 14, 9, 0.35, 0.35 + (PI * 2 * 8) / 9, 10.4, 3, (k, t) => (t > 0.8 ? '#ffe27a' : '#e2478c'), 3, 3)
  // The green cup behind the petals
  frill.ball(14.5, 14.5, 0.5, 8, 8, 1, '#4fae45')
  // atan2 stops at PI: draw the petals of the other half by mirroring.
  frill.each((x, y, z, on) => (!on && x < 14 && frill.at(28 - x, y, z) ? frill.palette[frill.at(28 - x, y, z)] : undefined))
  const leg = new Vox(5, 9, 6)
  leg.box(0, 1, 0, 4, 8, 4, B[2]).box(0, 0, 0, 4, 1, 5, B[0]).box(0, 2, 0, 4, 2, 4, '#4fae45').set(4, 2, 2, '#ff7eb6').set(2, 2, 4, '#ff7eb6')
  for (const x of [0, 2, 4]) leg.set(x, 0, 5, '#fff0d0')
  const tail = new Vox(7, 7, 11)
  for (let z = 0; z < 11; z++) {
    const r = min(3, floor(z / 3))
    tail.box(3 - r, 3 - r, z, 3 + r, 3 + r, z, B[z % 3])
  }
  tail.box(2, 2, 0, 4, 4, 1, '#ff7eb6').box(1, 3, 1, 5, 3, 1, '#4fae45')
  return {
    rig: 'quad', heavy: true, color: '#ff7eb6', sparks: '#ffd3e6', size: 0.82,
    parts: [
      part('body', body, [8.5, 6, 10.5], [0, 1.43, 0]),
      part('head', head, [7.5, 5, 3], [0, 0.22, 1.12]),
      turn(part('frill', frill, [14.5, 12, 2], [0, 0.42, 0.24], { parent: 'head' }), -0.22),
      ...turned(pair('horn', horn, [1.5, 0, 1.5], [0.44, 0.58, 0.5], { parent: 'head' }), 0.95, 0.12, 0),
      part('tail2', tail, [3.5, 4, 11], [0, 0.06, -1.05]),
      ...pair('legF', leg, [2.5, 8.6, 2.5], [0.66, -0.44, 0.78]),
      ...pair('legB', leg, [2.5, 8.6, 2.5], [0.66, -0.44, -0.82]),
    ],
  }
}

// A leaf lying flat, growing along +X: shape(t) = half its width at t (0..1).
function leaf(len, wide, shape, colors, bend = 0) {
  const v = new Vox(len, 3, wide)
  for (let x = 0; x < len; x++) {
    const t = x / (len - 1)
    const w = shape(t)
    const mid = (wide - 1) / 2 - bend * t * t
    for (let z = 0; z < wide; z++) {
      const d = z - mid
      if (abs(d) > w) continue
      v.set(x, 1, z, abs(d) < 0.6 ? colors[2] : w - abs(d) < 1 ? colors[3] : (x + floor(abs(d))) % 5 === 0 ? colors[2] : colors[d > 0 ? 0 : 1])
    }
  }
  return v
}

// Legendary: a pterosaur that flies on leaves.
function vinewing() {
  const S = ['#e2864a', '#ee9656', '#d47a40']
  const C = '#ffe6bd'
  const G = ['#6fd047', '#57b93c', '#c8f58a', '#3c962f']
  const body = new Vox(9, 9, 15)
  body.ball(4.5, 4.5, 7.5, 4.2, 4.2, 7.3, (x, y) => S[y % 3], 2.5)
  body.dye((x, y, z) => (y < 3 ? C : y > 6 && z % 3 === 0 ? '#3c962f' : undefined))
  const head = new Vox(11, 14, 17)
  head.box(4, 0, 2, 6, 5, 5, S[0]).box(4, 0, 6, 6, 4, 6, C)
  head.ball(5.5, 8, 5, 5, 4, 4.8, (x, y) => S[y % 3], 2.7)
  for (let z = 9; z < 17; z++) { // the long beak
    const r = z < 12 ? 1 : 0
    head.box(5 - r, 6, z, 5 + r, z < 14 ? 8 : 7, z, z > 14 ? '#ffcf5a' : '#ffb83c')
  }
  eyes(head, 0, 7, 3, 3, '#6fd047')
  const jaw = new Vox(3, 2, 7)
  jaw.box(0, 0, 0, 2, 1, 3, '#f09a2c').box(1, 1, 4, 1, 1, 6, '#f09a2c')
  const crest = new Vox(3, 11, 17)
  for (let i = 0; i < 17; i++) { // sweeps back and up
    const y = floor(i * 0.42)
    crest.box(i > 13 ? 1 : 0, y, 16 - i, i > 13 ? 1 : 2, min(10, y + (i < 4 ? 3 : i < 11 ? 4 : 16 - i > 3 ? 3 : 1)), 16 - i, i % 5 === 4 ? '#ffd84a' : i > 11 ? '#ff4f7a' : '#e23b6a')
  }
  const inner = leaf(15, 17, (t) => 5.6 + sin(t * 3) * 2.2, G, 0)
  inner.box(0, 0, 13, 14, 2, 14, S[2]) // the arm along the front edge
  const outer = leaf(19, 17, (t) => 7.4 * cos(t * 1.5) + 0.4, G, -4)
  for (let x = 0; x < 9; x++) outer.box(x, 0, 13 + (x >> 2), x, 2, 14 + (x >> 2), S[2])
  outer.box(0, 0, 15, 1, 2, 16, C)
  const leg = new Vox(3, 6, 5)
  leg.box(0, 2, 0, 2, 5, 2, S[2]).box(0, 0, 0, 2, 1, 3, C).set(0, 0, 4, '#3a2a20').set(2, 0, 4, '#3a2a20')
  const tail = new Vox(7, 3, 17)
  tail.box(3, 1, 6, 3, 1, 16, '#3c962f').box(2, 1, 9, 2, 1, 10, G[0])
  for (let z = 0; z < 8; z++) tail.box(3 - min(3, z, 8 - z), 1, z, 3 + min(3, z, 8 - z), 1, z, z & 1 ? G[0] : G[1])
  return {
    rig: 'fly', hover: 0.75, color: '#6fd047', sparks: '#c8f58a', size: 0.86,
    parts: [
      turn(part('body', body, [4.5, 4, 7.5], [0, 0.95, 0]), -0.3),
      part('head', head, [5.5, 1, 4], [0, 0.36, 0.62]),
      part('jaw', jaw, [1.5, 2, 0], [0, 0.6, 0.56], { parent: 'head' }),
      part('top', crest, [1.5, 1, 15], [0, 0.98, 0.1], { parent: 'head' }),
      ...turned(pair('wing', inner, [0, 1, 12], [0.4, 0.24, 0.32]), -0.42, 0, 0.12),
      ...turned(pair('wing2', outer, [0, 1, 12], [1.7, 0.2, 0], { parent: 'wingL' }), -0.42, 0, 0.12),
      ...pair('leg', leg, [1.5, 5.5, 1.5], [0.26, -0.3, -0.3]),
      turn(part('tail', tail, [3.5, 1, 16], [0, -0.1, -0.7]), -0.25),
    ].map((p) => (p.name === 'wing2R' ? { ...p, parent: 'wingR' } : p)),
  }
}

// Mythic: a low, wide stegosaurus carrying plates of amber.
function stegothorn() {
  const K = ['#2f7468', '#37836f', '#29665d']
  const C = '#d6cf9a'
  const M = ['#6cc04a', '#57a83c']
  const body = new Vox(17, 15, 25)
  body.ball(8.5, 6.5, 12, 8.2, 7.8, 12, (x, y) => K[y % 3], 2.4)
  body.dye((x, y, z) => (y < 3 ? C : z % 6 === 3 && (x < 4 || x > 12) ? '#1f524c' : undefined))
  for (const [x, y, z] of [[0, 6, 9], [0, 7, 14], [16, 6, 9], [16, 7, 14]]) body.box(x, y, z, x, y + 1, z + 1, '#ffb52e')
  body.dye((x, y, z) => (y > 11 && (floor(x / 2) * 5 + floor(z / 2) * 3) % 7 < 4 ? M[0] : undefined))
  // Two rows of plates that follow the back; each is a pointed slab, brighter inside.
  const plates = new Vox(9, 22, 27)
  const plate = (x, z, s, base) => {
    for (let y = 0; y <= s * 2; y++) {
      const r = y < s * 0.8 ? 1 + y * 0.8 : (s * 2 - y) * 0.75
      for (let c = -round(r); c <= round(r); c++) plates.box(x, base + y, z + c, x + 1, base + y, z + c, abs(c) >= round(r) || y > s * 2 - 2 ? '#ff8a1c' : abs(c) < r * 0.4 && y > 1 ? '#fff0a0' : '#ffbe3a')
    }
  }
  ;[[1, 23, 2.4, 1], [6, 20, 3.4, 3], [1, 16, 4.6, 5], [6, 12, 5.4, 6], [1, 8, 4.6, 5], [6, 5, 3.4, 3], [1, 2, 2, 1]].forEach((p) => plate(...p))
  const head = new Vox(11, 9, 13)
  head.ball(5.5, 4.4, 5, 5.2, 4.2, 5, (x, y) => (y < 3 ? C : K[y % 3]), 2.7).box(3, 1, 9, 7, 3, 12, '#e0b45a').box(3, 1, 10, 7, 1, 12, '#8a6a34').box(3, 4, 9, 7, 4, 10, K[1])
  eyes(head, 0, 4, 3, 3, '#ffb52e')
  head.box(3, 8, 3, 7, 8, 6, M[0]).set(3, 3, 12, '#5a4420').set(7, 3, 12, '#5a4420')
  const leg = new Vox(5, 7, 6)
  leg.box(0, 1, 0, 4, 6, 4, K[2]).box(0, 0, 0, 4, 1, 5, K[0]).box(0, 4, 0, 4, 4, 4, '#1f524c')
  for (const x of [0, 2, 4]) leg.set(x, 0, 5, C)
  const tail = new Vox(9, 9, 13)
  for (let z = 0; z < 13; z++) {
    const r = 1 + z * 0.24
    tail.box(round(4 - r), round(4 - r), z, round(4 + r), round(4 + r), z, z % 4 === 0 ? '#1f524c' : K[z % 3])
  }
  tail.box(4, 6, 8, 4, 8, 10, '#ffbe3a').box(4, 6, 3, 4, 7, 5, '#ffbe3a')
  const club = new Vox(19, 11, 13)
  club.box(8, 4, 9, 10, 6, 12, K[1]).ball(9.5, 5.5, 5.5, 4.4, 3.9, 4.6, (x, y) => (y > 6 ? M[x & 1] : '#7a4a2c'), 2.6)
  for (const [z, y] of [[3, 5], [7, 5]]) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) club.box(9 + s * (4 + i), y + (i >> 1), z - (i >> 2), 9 + s * (4 + i), y + (i >> 1) + (i < 3 ? 1 : 0), z + (i < 4 ? 1 : 0), i > 3 ? '#fff0d0' : '#a86a3c')
  club.box(9, 9, 4, 9, 10, 5, '#fff0d0').box(9, 5, 0, 9, 6, 1, '#fff0d0')
  return {
    rig: 'quad', heavy: true, low: true, color: '#ffb52e', sparks: '#ffe08a', size: 0.86,
    parts: [
      part('body', body, [8.5, 5, 12.5], [0, 1.1, 0]),
      part('top', plates, [4, 0, 13], [0, 0.44, 0]),
      part('head', head, [5.5, 4, 2], [0, -0.12, 1.32]),
      part('tail', tail, [4.5, 4.5, 13], [0, 0.06, -1.2]),
      part('tail2', club, [9.5, 5.5, 12], [0, 0, -1.4], { parent: 'tail' }),
      ...pair('legF', leg, [2.5, 6.6, 2.5], [0.74, -0.36, 0.86]),
      ...pair('legB', leg, [2.5, 6.6, 2.5], [0.74, -0.36, -0.86]),
    ],
  }
}

// Mythic: a golden temple monkey behind a stone mask.
function idolape() {
  const G = ['#e9a52a', '#f3b53a', '#d9931e']
  const S = ['#98a59c', '#87948c', '#aab6ac']
  const J = '#35d6a0'
  const D = '#2c3a36'
  const body = new Vox(15, 15, 12)
  body.ball(7.5, 8, 6, 7.2, 7.2, 5.6, (x, y) => G[y % 3], 2.8)
  body.dye((x, y, z) => (z > 8 && y > 2 && y < 11 && x > 3 && x < 11 ? '#ffe2a0' : undefined))
  body.dye((x, y) => (y === 2 || y === 3 ? (x % 3 === 1 ? J : S[1]) : undefined)).box(6, 0, 11, 8, 3, 11, S[0]).box(7, 1, 11, 7, 2, 11, J)
  body.box(4, 12, 10, 10, 13, 11, S[2]).box(6, 10, 11, 8, 12, 11, S[0]).box(7, 11, 11, 7, 11, 11, J)
  const head = new Vox(17, 17, 13)
  head.ball(8.5, 7, 5, 6.8, 6.4, 5, (x, y) => G[y % 3], 2.7)
  // The mask: a long carved slab with sunken eyes, a nose ridge and square teeth.
  head.box(2, 1, 8, 14, 13, 10, S[0]).box(3, 0, 8, 13, 0, 10, S[1]).box(3, 14, 8, 13, 14, 10, S[2])
  head.box(2, 10, 11, 14, 11, 11, S[2]).box(7, 4, 11, 9, 11, 11, S[2]).box(7, 4, 12, 9, 5, 12, S[1])
  for (const x of [3, 10]) head.box(x, 6, 10, x + 3, 9, 10, D).box(x + 1, 7, 10, x + 2, 8, 10, '#6bffd2').set(x + 2, 8, 10, '#ffffff')
  head.box(4, 1, 10, 12, 3, 10, D).box(4, 3, 11, 12, 3, 11, S[1])
  for (const x of [4, 6, 8, 10, 12]) head.box(x, 2, 10, x, 2, 11, '#fff3d0')
  head.box(2, 4, 11, 3, 5, 11, J).box(13, 4, 11, 14, 5, 11, J).box(7, 12, 11, 9, 13, 11, J).set(8, 14, 11, '#ffffff')
  for (const [x, h] of [[4, 1], [6, 2], [8, 2], [10, 2], [12, 1]]) head.box(x, 15, 8, x, 14 + h, 9, x === 8 ? J : '#ff6a4a')
  const ear = new Vox(4, 6, 3)
  ear.ball(1.6, 3, 1.5, 2.4, 3, 1.5, G[0]).box(1, 2, 2, 2, 3, 2, '#ffd0a0').box(3, 0, 1, 3, 1, 1, J)
  const arm = new Vox(7, 16, 7)
  arm.ball(3.5, 12.5, 3.5, 3.4, 3.4, 3.4, G[1], 3).box(1, 4, 1, 5, 11, 5, G[0]).box(0, 5, 0, 6, 7, 6, S[0]).box(0, 6, 6, 6, 6, 6, J).box(0, 0, 0, 6, 3, 6, '#7a4a2a').box(0, 0, 6, 6, 1, 6, '#94603a')
  const leg = new Vox(6, 6, 8)
  leg.box(0, 2, 0, 5, 5, 5, G[2]).box(0, 0, 0, 5, 1, 7, '#7a4a2a').box(0, 3, 0, 5, 3, 5, S[1])
  // A tail curled into a spiral
  const tail = new Vox(3, 17, 15)
  for (let i = 0; i < 46; i++) {
    const a = i * 0.17
    const r = 6.6 - i * 0.115
    tail.box(0, round(9 - cos(a) * r), round(6 - sin(a) * r * 0.9), 2, round(9 - cos(a) * r) + 1, round(6 - sin(a) * r * 0.9) + 1, i % 9 < 2 ? '#7a4a2a' : G[0])
  }
  tail.box(0, 1, 7, 2, 3, 14, G[2])
  return {
    rig: 'biped', color: '#f3b53a', sparks: '#6bffd2', size: 0.86,
    parts: [
      part('body', body, [7.5, 0, 6], [0, 0.5, 0]),
      part('head', head, [8.5, 2, 4], [0, 1.44, 0.18]),
      ...pair('ear', ear, [0, 2.5, 1.5], [0.72, 0.74, 0.1], { parent: 'head' }),
      ...pair('arm', arm, [2.5, 13, 3.5], [0.88, 1.3, 0.1]),
      ...pair('leg', leg, [3, 5.6, 3], [0.46, 0.1, 0.02]),
      part('tail', tail, [1.5, 2, 14], [0, 0.42, -0.5]),
    ],
  }
}

// The boss: a tyrannosaur so old that the jungle grew over it. The crown was made for a smaller king.
function oldkingrex() {
  const R = ['#9a4f38', '#a85a40', '#8a4431']
  const D = '#55271f'
  const C = '#e6bd8a'
  const M = ['#4f9a3c', '#62b448', '#418433']
  const W = '#fff3d6'
  const o = { unit: BU }
  const moss = (v, from, k = 5) => v.dye((x, y, z) => (v.at(x, y + 1, z) === 0 && y > from && (floor(x / 2) * 5 + floor(z / 2) * 3) % 9 < k ? M[floor(z / 2) % 3] : undefined))
  const body = new Vox(16, 17, 21)
  body.ball(8, 8, 8, 7.6, 7.6, 7.8, (x, y) => R[y % 3], 2.6).ball(8, 10.5, 14, 6.8, 6.4, 6.4, (x, y) => R[y % 3], 2.6)
  body.dye((x, y, z) => (y < 4 || (z > 17 && y < 12 && x > 3 && x < 12) ? C : z % 5 === 0 && y > 6 ? D : undefined))
  moss(body, 10, 6)
  for (const [x, z, h] of [[0, 8, 6], [15, 6, 5], [1, 13, 7], [14, 13, 5], [15, 10, 7]]) for (let i = 0; i < h; i++) body.dye((a, y, c) => (abs(a - x) < 2 && c === z && y === 11 - i ? M[i % 3] : undefined))
  const head = new Vox(15, 14, 20)
  head.ball(7.5, 7, 6.5, 7.2, 6, 6.4, (x, y) => R[y % 3], 3.2).box(3, 3, 11, 11, 7, 18, R[1]).box(4, 3, 19, 10, 6, 19, R[0]).box(4, 8, 11, 10, 8, 16, R[2])
  head.box(4, 7, 17, 5, 8, 18, D).box(9, 7, 17, 10, 8, 18, D).box(3, 3, 12, 11, 3, 19, '#4a1d1a').box(6, 9, 12, 8, 9, 14, D)
  // Burning eyes under heavy brows
  for (const s of [0, 11]) head.box(s, 6, 11, s + 3, 9, 12, D).box(s, 10, 9, s + 3, 11, 14, R[0]).box(s, 10, 14, s + 3, 10, 14, D)
  for (const s of [1, 11]) head.box(s, 7, 13, s + 2, 9, 13, '#ffd23c').box(s + 1, 7, 13, s + 1, 9, 13, '#8a1c10').box(s, 9, 13, s + 2, 9, 13, '#fff3a0')
  for (const x of [0, 14]) head.box(x, 7, 11, x, 9, 12, '#ffd23c')
  for (let z = 12; z < 19; z += 2) for (const x of [3, 11]) head.box(x, z % 4 ? 1 : 2, z, x, 2, z, W)
  for (let x = 4; x < 11; x += 2) head.box(x, x === 4 || x === 10 ? 1 : 2, 19, x, 2, 19, W)
  moss(head, 9, 4)
  const jaw = new Vox(9, 6, 15)
  jaw.box(0, 0, 0, 8, 2, 12, R[2]).box(1, 0, 13, 7, 2, 14, C).box(1, 0, 0, 7, 0, 13, C).box(1, 3, 1, 7, 3, 11, '#d9485e')
  for (let z = 3; z < 13; z += 3) jaw.box(0, 3, z, 0, 4, z, W).box(8, 3, z, 8, 4, z, W)
  for (const x of [2, 4, 6]) jaw.box(x, 3, 14, x, 3, 14, W)
  for (const [x, z] of [[1, 12], [7, 11]]) jaw.box(x, 0, z, x, 1, z, M[1])
  const crown = new Vox(7, 6, 7)
  crown.box(0, 0, 0, 6, 2, 6, '#ffc93c').box(1, 1, 1, 5, 2, 5, null).box(1, 0, 1, 5, 0, 5, '#b3263e')
  for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6], [3, 0], [3, 6], [0, 3], [6, 3]]) crown.box(x, 3, z, x, (x + z) % 2 ? 4 : 3, z, '#ffc93c').set(x, (x + z) % 2 ? 5 : 4, z, '#fff0a0')
  crown.set(3, 1, 6, '#ff3f5e').set(0, 1, 3, '#35d6a0').set(6, 1, 3, '#35d6a0')
  // Its back: ferns, a flowering bush, a pillar nobody dared to fetch
  const wild = new Vox(19, 15, 20)
  wild.ball(9.5, 1.5, 9, 7.6, 2.4, 9, (x, y, z) => M[floor(z / 3) % 3], 2.4)
  wild.box(4, 2, 5, 7, 3, 8, '#8b978f').box(5, 4, 6, 6, 11, 7, '#aab6ac').box(4, 11, 5, 7, 12, 8, '#98a59c').set(4, 13, 5, '#98a59c').box(5, 6, 6, 6, 6, 8, M[1]).box(4, 9, 6, 4, 11, 6, M[0])
  wild.ball(13, 5, 12, 3.6, 3.2, 3.6, (x, y) => M[y % 3], 2.8)
  for (const [x, y, z] of [[13, 8, 12], [15, 6, 14], [11, 6, 14], [15, 6, 10]]) wild.set(x, y, z, '#ff7eb6')
  for (const [x, z] of [[9, 16], [12, 5], [4, 13]]) for (let i = 0; i < 5; i++) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) wild.set(x + a * i, 3 + [0, 2, 3, 3, 2][i], z + c * i, M[1]).set(x + a * i, 2 + [0, 2, 3, 3, 2][i], z + c * i, i < 2 ? M[2] : null)
  const arm = new Vox(4, 9, 5)
  arm.box(0, 4, 0, 3, 8, 3, R[0]).box(0, 2, 1, 2, 4, 4, R[2]).box(0, 0, 3, 0, 1, 4, W).box(2, 0, 3, 2, 1, 4, W)
  const leg = new Vox(8, 16, 13)
  leg.ball(4, 11, 5, 3.9, 4.8, 4.9, (x, y) => R[y % 3], 2.8).box(2, 3, 1, 6, 8, 5, R[0]).box(1, 2, 1, 6, 4, 6, R[2]).box(0, 0, 1, 7, 2, 9, R[1])
  for (const x of [0, 3, 6]) leg.box(x, 0, 10, x + 1, 1, 10, W).box(x, 0, 11, x + (x === 6 ? 1 : 0), 0, 11, W)
  leg.dye((x, y, z) => ((y === 8 || y === 9) && (x + z) % 4 ? M[1] : undefined))
  const tailPart = (d, a, b) => {
    const n = round(b) * 2 + 1
    const v = new Vox(n, n, d)
    for (let z = 0; z < d; z++) {
      const r = a + ((b - a) * z) / d
      const c = (n - 1) / 2
      v.box(round(c - r), round(c - r), z, round(c + r), round(c + r), z, z % 5 === 0 ? D : R[z % 3]).box(round(c - r) + 1, round(c - r), z, round(c + r) - 1, round(c - r), z, C)
    }
    return moss(v, 1, 5)
  }
  return {
    rig: 'biped', heavy: true, color: '#b5613f', sparks: '#8fe05c',
    parts: [
      part('body', body, [8, 8, 9], [0, 5.3, 0], o),
      part('head', head, [7.5, 6, 3], [0, 2.5, 3.1], o),
      part('jaw', jaw, [4.5, 3, 0], [0, -0.75, 1], { parent: 'head', unit: 0.312 }),
      turn(part('crown', crown, [3.5, 0, 3.5], [0.5, 2.1, 0.7], { ...o, parent: 'head', unit: 0.26 }), 0.08, 0.3, -0.2),
      part('top', wild, [9.5, 1, 9], [0, 2.1, -0.4], o),
      ...pair('arm', arm, [2, 8, 2], [1.9, 0.2, 3.1], o),
      ...pair('leg', leg, [4, 14, 5], [2, -0.85, -0.3], o),
      part('tail', tailPart(11, 3, 5), [5.5, 5.5, 11], [0, 0, -2.2], o),
      part('tail2', tailPart(10, 1.6, 3), [3.5, 3.5, 10], [0, -0.05, -3.3], { ...o, parent: 'tail' }),
      part('tail3', tailPart(9, 0.3, 1.6), [2.5, 2.5, 9], [0, 0, -3], { ...o, parent: 'tail2' }),
    ],
  }
}

// Secret: a serpent of jade with a ruff and wings of quetzal feathers.
function jadecoil() {
  const J = ['#1fae7e', '#2cc792', '#189a70']
  const C = '#d8ffe0'
  const Y = '#ffcf4a'
  const F = ['#e8344e', '#ff6a3c', '#1f7fd6']
  const neck = new Vox(9, 18, 14)
  for (let y = 0; y < 18; y++) { // rises in an S
    const z = round(4 + sin((y / 17) * PI * 1.1) * 4.5)
    const r = y < 6 ? 4 : 3
    neck.box(4 - r, y, z - r, 4 + r, y, z + r, y % 6 === 5 ? Y : J[y % 3]).box(4 - r + 1, y, z + r, 4 + r - 1, y, z + r, y % 2 ? C : '#b8f0c8')
  }
  const head = new Vox(13, 12, 17)
  head.ball(6.5, 5.5, 6, 6.2, 4.8, 5.8, (x, y) => J[y % 3], 2.8).box(3, 2, 11, 9, 5, 15, J[1]).box(3, 2, 11, 9, 2, 15, C).box(4, 3, 16, 8, 4, 16, J[0])
  head.set(4, 5, 15, '#0f5a44').set(8, 5, 15, '#0f5a44').box(3, 1, 15, 3, 1, 15, '#ffffff').box(9, 1, 15, 9, 1, 15, '#ffffff')
  eyes(head, 1, 5, 3, 3, '#ff6a3c')
  head.box(1, 9, 8, 4, 9, 11, Y).box(8, 9, 8, 11, 9, 11, Y).box(6, 9, 5, 6, 10, 9, Y).box(6, 6, 12, 6, 6, 14, Y)
  const jaw = new Vox(7, 2, 9)
  jaw.box(0, 0, 0, 6, 1, 5, C).box(1, 0, 6, 5, 1, 7, C).box(3, 1, 2, 3, 1, 8, '#ff3f5e')
  const ruff = fan(new Vox(29, 19, 2), 14, 3, 9, -1.75, 1.75, (k) => 15 - abs(k - 4) * 0.9, 2, (k, t) => (t > 0.84 ? '#ffffff' : t > 0.62 ? Y : F[k % 3]))
  const wing = fan(new Vox(18, 24, 2), 0, 10, 6, 0.35, 2.3, (k) => 17 - k * 1.7, 1.9, (k, t) => (t > 0.86 ? '#ffffff' : t > 0.68 ? Y : t < 0.42 ? J[k % 3] : F[k % 3]))
  const seg = (w, last) => {
    const v = new Vox(w, w, last ? 9 : 6)
    v.ball(w / 2, w / 2, v.d / 2, w / 2, w / 2, v.d / 2 + 2, (x, y, z) => (y < 2 ? C : z === 1 ? Y : J[y % 3]), 3.2)
    if (w > 4) v.box(w >> 1, w - 1, 2, w >> 1, w - 1, 4, F[w % 3])
    return v
  }
  const W = [9, 9, 8, 7, 6, 5, 4]
  const plume = fan(new Vox(17, 13, 2), 8, 0, 5, -0.95, 0.95, 12, 1.7, (k, t) => (t > 0.75 ? Y : F[k % 3]))
  return {
    rig: 'serpent', wind: 0.46, color: '#2cc792', sparks: '#ffcf4a', size: 0.8,
    parts: [
      part('body', neck, [4.5, 0, 4], [0, 0, 0.6]),
      part('head', head, [6.5, 2, 4], [0, 1.88, 0.24]),
      part('jaw', jaw, [3.5, 2, 0], [0, 0.02, 0.62], { parent: 'head' }),
      turn(part('ruff', ruff, [14.5, 3, 1], [0, 0.3, 0.02], { parent: 'head' }), -0.4),
      ...turned(pair('fin', wing, [0, 10, 1], [0.3, 1.1, 0.35]), 0, 0.5, 0.1),
      ...W.map((w, i) => part(`seg${i + 1}`, seg(w, i === 6), [w / 2, 0, i === 6 ? 9 : 6], [0, 0, i ? -0.6 : -0.3], { parent: i ? `seg${i}` : 'body' })),
      turn(part('plume', plume, [8.5, 0, 1], [0, 0.2, -0.95], { parent: 'seg7' }), -1.05),
    ],
  }
}

// Eternal: a gentle giant that has carried its sundial since before there were days.
function chronosaur() {
  const B = ['#7f9fc4', '#8badd0', '#7391b6']
  const L = '#efe6d2'
  const S = ['#c9bfa4', '#b8ad92', '#d9d0b8']
  const Y = '#ffc93c'
  const Q = '#7df3ff'
  const body = new Vox(17, 14, 23)
  body.ball(8.5, 6.8, 11.5, 8.2, 6.8, 11.2, (x, y) => B[y % 3], 2.6)
  body.dye((x, y, z) => (y < 4 ? L : (z === 5 || z === 17) ? '#c0443c' : z === 6 || z === 16 ? Y : undefined))
  const neck = new Vox(9, 25, 17)
  for (let y = 0; y < 25; y++) {
    const z = round(4 + sin((y / 24) * 1.5) * 8)
    const r = y < 6 ? 4 : y < 14 ? 3 : 2
    neck.box(4 - r, y, z - r, 4 + r, y, z + r, y % 8 === 7 ? Y : B[y % 3]).box(4 - r + 1, y, z + r, 4 + r - 1, y, z + r, y % 8 === 7 ? Q : L)
  }
  const head = new Vox(13, 11, 14)
  head.ball(6.5, 5.5, 5.5, 6, 5, 5.2, (x, y) => B[y % 3], 2.7).box(3, 1, 9, 9, 5, 12, L).box(4, 1, 13, 8, 4, 13, L).box(4, 5, 11, 4, 5, 12, '#5f7a9c').box(8, 5, 11, 8, 5, 12, '#5f7a9c').box(4, 2, 13, 8, 2, 13, '#a08a78')
  eyes(head, 1, 6, 3, 3, Q)
  head.box(6, 9, 7, 6, 9, 9, Y).box(5, 8, 9, 7, 8, 9, Y).set(6, 8, 10, Q)
  // Steps and broken columns; the dial stands on them.
  const ruin = new Vox(17, 13, 19)
  ruin.box(1, 0, 1, 15, 1, 17, S[1]).box(2, 2, 3, 14, 3, 15, S[0]).box(4, 4, 5, 12, 4, 12, S[2])
  for (const [x, z, h] of [[2, 3, 8], [13, 3, 5], [2, 15, 3], [13, 15, 6]]) ruin.box(x, 2, z, x + 1, 2 + h, z + 1, S[2]).box(x, 2 + h, z, x + 1, 2 + h, z + 1, h > 7 ? Y : S[1])
  ruin.box(1, 1, 17, 4, 1, 18, '#5fb84a').box(10, 0, 0, 15, 1, 1, '#5fb84a').box(12, 1, 16, 15, 2, 17, '#6cc850').box(0, 0, 6, 0, 1, 10, '#5fb84a').box(16, 0, 9, 16, 1, 14, '#6cc850')
  const dial = new Vox(19, 19, 8)
  dial.ball(9.5, 9.5, 1, 9.4, 9.4, 1.6, (x, y) => (hypot(x - 9, y - 9) > 7.6 ? Y : S[2]))
  for (let i = 0; i < 12; i++) dial.box(round(9 + sin(i * 0.5236) * 6.2), round(9 + cos(i * 0.5236) * 6.2), 2, round(9 + sin(i * 0.5236) * 6.2), round(9 + cos(i * 0.5236) * 6.2), 2, i % 3 ? '#8a7f68' : Q)
  for (let i = 0; i < 6; i++) dial.box(9, 9 + i, 2, 9, 9 + i, 7 - i, i === 0 ? '#e0a020' : Q) // the hand
  const leg = new Vox(6, 12, 6)
  leg.box(0, 2, 0, 5, 11, 5, B[2]).box(0, 0, 0, 5, 1, 5, B[0]).box(0, 6, 0, 5, 6, 5, Y)
  for (const x of [0, 2, 4]) leg.box(x, 0, 5, x, 1, 5, L)
  const tailPart = (d, a, b) => {
    const v = new Vox(9, 9, d)
    for (let z = 0; z < d; z++) {
      const r = a + ((b - a) * z) / d
      v.box(round(4 - r), round(4 - r), z, round(4 + r), round(4 + r), z, z % 6 === 0 ? Y : B[z % 3])
    }
    return v
  }
  return {
    rig: 'quad', heavy: true, color: '#7df3ff', sparks: '#ffe27a', size: 0.72,
    parts: [
      part('body', body, [8.5, 6, 11.5], [0, 1.8, 0]),
      part('neck', neck, [4.5, 2, 4], [0, 0.1, 0.9]),
      part('head', head, [6.5, 3, 4], [0, 2.5, 1.82]),
      part('top', ruin, [8.5, 0, 9.5], [0, 0.74, -0.18]),
      turn(part('dial', dial, [9.5, 1, 1], [0, 0.55, -0.15], { parent: 'top' }), -0.5),
      part('tail2', tailPart(14, 1.6, 3.6), [4.5, 4.5, 14], [0, -0.05, -1.15]),
      part('tail3', tailPart(15, 0, 1.6), [4.5, 4.5, 15], [0, 0, -1.5], { parent: 'tail2' }),
      ...pair('legF', leg, [3, 11, 3], [0.62, -0.46, 0.76]),
      ...pair('legB', leg, [3, 11, 3], [0.62, -0.46, -0.78]),
    ],
  }
}

export default { raptail, tribloom, vinewing, stegothorn, idolape, oldkingrex, jadecoil, chronosaur }
