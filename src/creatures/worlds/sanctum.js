// Zone 9: the Sanctum.
import { BU, Vox, eyes, pair, part } from '../kit.js'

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
// A flat crescent in the x/y plane: a disc with a smaller one cut out, moved by (dx, dy).
function crescent(v, cx, cy, r, cut, dx, dy, z0, z1, css) {
  return v.each((x, y, z) => {
    if (z < z0 || z > z1) return
    const a = x + 0.5 - cx
    const b = y + 0.5 - cy
    return Math.hypot(a, b) <= r && Math.hypot(a - dx, b - dy) > cut ? (typeof css === 'function' ? css(x, y) : css) : undefined
  })
}

// Two heads on one slender body, its coat the colours of dusk from the back to the belly.
function duskjackal() {
  const dusk = (y, h) => ['#ffb08a', '#e0808c', '#a85a98', '#6b4796', '#453a80', '#363070'][Math.min(5, Math.floor((y / h) * 6))]
  const Ag = '#dfe6f5'
  const body = new Vox(10, 11, 20)
  body.ball(5, 5.6, 7.5, 3.7, 3.4, 7.4, (x, y) => dusk(y - 1, 9), 2.6)
  body.ball(5, 5.4, 15, 4.9, 5, 4.4, (x, y) => dusk(y, 11), 2.5)
  for (const [x, y, z] of [[2, 8, 5], [7, 8, 9], [3, 8, 11], [6, 9, 14], [2, 9, 16]]) body.dye((a, b, c) => (a === x && c === z && b >= y ? '#ffffff' : undefined))
  // A crescent on each flank
  for (const [y, z] of [[3, 14], [3, 15], [4, 16], [5, 17], [6, 16], [7, 15], [7, 14]]) for (const s of [0, 1]) {
    let x = 0
    while (x < 5 && !body.at(s ? 9 - x : x, y, z)) x++
    body.set(s ? 9 - x : x, y, z, Ag)
  }
  const head = (eye, brow) => {
    const v = new Vox(9, 16, 16)
    for (let y = 0; y < 8; y++) v.box(2, y, y >> 1, 6, y, 4 + (y >> 1), dusk(y + 3, 12))
    v.box(1, 3, 0, 7, 4, 7, Ag).box(3, 2, 6, 5, 4, 7, '#7fd6ff').box(1, 4, 0, 7, 4, 7, '#aab4d0')
    v.ball(4.5, 10.6, 7, 4.4, 3.9, 4, (x, y) => dusk(y - 5, 9), 2.7)
    v.box(3, 8, 10, 5, 9, 14, '#e0808c').box(3, 10, 10, 5, 10, 13, '#6b4796').box(3, 7, 10, 5, 7, 13, '#ffd0b4').box(4, 9, 15, 4, 10, 15, '#1b1630').box(4, 10, 14, 4, 10, 14, '#1b1630')
    eyes(v, 1, 10, 2, 3, eye)
    return v.box(4, 13, 7, 4, 14, 10, brow).face(4, 12, brow)
  }
  const ear = new Vox(4, 11, 3)
  for (let y = 0; y < 11; y++) ear.box(y > 7 ? 1 : 0, y, 0, y > 9 ? 1 : y > 5 ? 2 : 3, y, 1, y > 7 ? Ag : '#453a80')
  ear.box(1, 1, 2, 2, 6, 2, '#e0808c')
  const leg = new Vox(3, 11, 4)
  leg.box(0, 0, 0, 2, 10, 2, '#453a80').box(0, 0, 0, 2, 2, 3, '#2a2458').box(0, 4, 0, 2, 5, 2, Ag)
  const tail = new Vox(7, 7, 18)
  for (let z = 0; z < 18; z++) {
    const r = z > 13 ? 1 : 1.2 + Math.sin(((13 - z) / 13) * 3.14) * 2.2
    tail.ball(3.5, 3.5, z + 0.5, r + 0.2, r + 0.2, 0.7, z < 5 ? Ag : z < 8 ? '#e0808c' : z & 1 ? '#6b4796' : '#453a80')
  }
  const ears = (parent) => pair('ear', ear, [2, 0, 1], [0.32, 1.36, 0.5], { parent })
  return {
    rig: 'quad', size: 0.72, color: '#b06ad0', sparks: '#dfe6f5',
    parts: [
      part('body', body, [5, 5, 10], [0, 1.52, 0]),
      tilt(part('head', head('#ffd35a', Ag), [4.5, 1, 2], [0.46, 0.18, 0.72]), 1, 0.3),
      tilt(part('head2', head('#7fe6ff', '#ffb08a'), [4.5, 1, 2], [-0.46, 0.04, 0.72]), 1, -0.3),
      ...ears('head').map((p) => ({ ...p, at: [p.at[0] + 0.14, p.at[1], p.at[2]] })),
      ...ears('head2').map((p) => ({ ...p, at: [p.at[0] - 0.14, p.at[1], p.at[2]] })),
      part('tail', tail, [3.5, 3.5, 17], [0, 0.16, -1.06]),
      ...pair('legF', leg, [1.5, 10.6, 1.5], [0.34, -0.36, 0.66]),
      ...pair('legB', leg, [1.5, 10.6, 1.5], [0.3, -0.36, -0.78]),
    ],
  }
}

// A minotaur monk: a saffron robe over one shoulder, great beads, runes burning in its horns.
function runehorn() {
  const F = ['#5a4450', '#654d5a', '#503c47']
  const R = ['#e08a2c', '#d67d22']
  const C = '#6ff0ff'
  const body = new Vox(20, 22, 15)
  body.ball(10, 14.5, 7.2, 9.7, 7.3, 6.8, (x, y) => F[y % 3], 2.8)
  body.dye((x, y, z) => (x + (y - 10) * 0.9 < 14 ? (x + (y - 10) * 0.9 > 12.4 ? '#ffd35a' : R[(x >> 1) & 1]) : undefined))
  for (let y = 0; y < 9; y++) {
    const k = y > 6 ? 0 : (6 - y) >> 1
    body.box(4 - k, y, 3 - (k >> 1), 15 + k, y, 11 + k, y === 0 ? '#ffd35a' : R[y & 1])
  }
  body.dye((x, y) => (y < 7 && y > 0 && x % 4 === 0 ? '#b9651a' : undefined))
  body.box(3, 7, 2, 16, 9, 12, '#7a3352').box(8, 6, 13, 11, 10, 13, '#ffd35a').box(9, 7, 14, 10, 9, 14, C)
  // Beads around the neck, down the chest
  for (const [x, y] of [[2, 18], [3, 16], [4, 14], [6, 13], [8, 12], [11, 12], [13, 13], [15, 14], [16, 16], [17, 18]]) body.face(x, y, '#7a2c34').face(x + (x < 10 ? 1 : -1), y, '#a8434a')
  body.face(9, 11, C).face(10, 11, C)
  const head = new Vox(13, 13, 15)
  head.ball(6.5, 7, 5, 6, 5.4, 5, (x, y) => F[(y + 1) % 3], 2.8)
  head.box(3, 1, 8, 9, 6, 12, '#c9a69a').box(3, 1, 13, 9, 5, 13, '#dcbcb0').box(4, 3, 13, 4, 4, 13, '#3a2430').box(8, 3, 13, 8, 4, 13, '#3a2430')
  head.box(5, 2, 14, 7, 2, 14, '#ffd35a').box(5, 0, 14, 5, 1, 14, '#ffd35a').box(7, 0, 14, 7, 1, 14, '#ffd35a').box(5, 0, 14, 7, 0, 14, '#ffd35a')
  eyes(head, 1, 7, 3, 3, C)
  head.box(1, 10, 9, 4, 10, 9, '#33242c').box(8, 10, 9, 11, 10, 9, '#33242c').box(4, 10, 7, 8, 12, 9, '#33242c').box(5, 8, 10, 7, 11, 10, '#46323d').set(6, 9, 11, C)
  const horn = new Vox(14, 14, 5)
  for (let i = 0; i < 20; i++) { // out, then up, thinner and thinner
    const a = (i / 19) * 1.75
    const x = Math.sin(a) * 9.5
    const y = (1 - Math.cos(a)) * 9.5
    const r = 2.1 - i * 0.085
    horn.ball(1.6 + x, 2 + y, 2.5, r, r, r, i > 16 ? '#ffffff' : i % 5 === 3 || i % 5 === 4 ? C : '#efe3cf')
  }
  const ear = new Vox(6, 3, 3)
  ear.box(0, 1, 0, 5, 2, 1, F[2]).box(1, 0, 0, 4, 0, 1, F[2]).box(1, 1, 2, 4, 1, 2, '#c9a69a')
  const arm = new Vox(8, 17, 8)
  arm.ball(4, 13, 4, 3.9, 3.8, 3.9, F[1], 3).box(1, 6, 1, 6, 12, 6, F[0]).box(0, 0, 0, 7, 4, 7, F[2]).box(1, 4, 1, 6, 8, 6, '#f1e6d2')
  arm.dye((x, y) => (y === 5 || y === 7 ? '#d9c7a8' : undefined)).box(1, 0, 7, 2, 2, 7, '#8a6a70').box(5, 0, 7, 6, 2, 7, '#8a6a70')
  const leg = new Vox(6, 7, 7)
  leg.box(0, 2, 0, 5, 6, 5, F[0]).box(0, 0, 0, 5, 2, 6, '#2b2028').box(2, 0, 6, 3, 1, 6, '#5a4450')
  const tail = new Vox(3, 4, 12)
  tail.box(1, 2, 3, 1, 2, 11, F[1]).box(0, 1, 0, 2, 3, 3, '#33242c')
  return {
    rig: 'biped', heavy: true, size: 0.65, color: '#6ff0ff', sparks: '#6ff0ff',
    parts: [
      part('body', body, [10, 0, 7.5], [0, 0.55, 0]),
      part('head', head, [6.5, 3, 3], [0, 2.2, 0.42]),
      ...pair('horn', horn, [1, 2, 2.5], [0.5, 0.86, 0.1], { parent: 'head' }),
      ...pair('ear', ear, [0, 1.5, 1], [0.62, 0.5, 0], { parent: 'head' }),
      ...pair('arm', arm, [3, 14, 4], [1.14, 1.95, 0.1]),
      ...pair('leg', leg, [3, 6.5, 3], [0.5, 0.1, 0]),
      part('tail', tail, [1.5, 2.5, 11], [0, 1, -0.65]),
    ],
  }
}

// A temple's guardian lion of blue-grey stone; its left paw rests on a ball.
function templion() {
  const S = ['#8f9cc4', '#9dabd0', '#8491ba']
  const L = '#c6d2f0'
  const D = '#5d6a96'
  const curl = (v, x, y, z, r = 2.3) => v.ball(x, y, z, r, r, r, L, 2.2).ball(x, y, z + r * 0.8, 0.8, 0.8, 1, D)
  const body = new Vox(16, 14, 19)
  body.ball(8, 6.5, 9, 7.2, 6.2, 8.8, (x, y) => S[(y >> 1) % 3], 2.8)
  body.ball(8, 7, 14.5, 7.9, 6.9, 4.4, (x, y) => (y < 5 ? L : S[((y >> 1) + 1) % 3]), 2.7)
  for (const z of [3, 7, 11]) curl(body, 8, 12.4, z, 1.9)
  body.dye((x, y, z) => (z > 12 && z < 15 && y > 2 ? '#c23b52' : undefined))
  body.box(6, 3, 18, 9, 6, 18, '#ffc93c').box(7, 3, 18, 8, 3, 18, '#7a4a1c')
  const head = new Vox(23, 22, 16)
  for (let i = 0; i < 11; i++) { // the mane, curl by curl
    const a = -2.5 + (i / 10) * 5
    curl(head, 11.5 + Math.sin(a) * 8.6, 10.5 + Math.cos(a) * 8, 6 + (i & 1) * 1.6, 2.6)
  }
  head.ball(11.5, 10, 7, 6.6, 6.4, 6.6, (x, y) => S[(y >> 1) % 3], 3)
  head.box(7, 5, 13, 15, 9, 14, L).box(10, 8, 15, 12, 10, 15, D).box(9, 8, 14, 13, 10, 14, D) // muzzle and nose
  head.box(7, 4, 12, 15, 5, 13, '#a83a4a').box(7, 5, 14, 15, 5, 14, '#a83a4a').box(7, 2, 11, 15, 3, 13, S[0])
  for (const x of [7, 15]) head.box(x, 3, 14, x, 6, 14, '#ffffff')
  for (const x of [10, 12]) head.set(x, 5, 14, '#ffffff')
  eyes(head, 5, 10, 3, 3, '#5fe8ff')
  head.box(6, 13, 10, 9, 14, 13, L).box(13, 13, 10, 16, 14, 13, L) // brows
  const leg = new Vox(6, 9, 8)
  leg.box(0, 2, 0, 5, 8, 5, S[0]).box(0, 0, 0, 5, 2, 7, S[1]).box(0, 4, 5, 1, 5, 6, L).box(4, 4, 5, 5, 5, 6, L).box(1, 6, 0, 4, 6, 6, L)
  for (const x of [0, 2, 3, 5]) leg.set(x, 0, 7, '#ffffff')
  const paw = new Vox(6, 5, 11)
  paw.box(0, 1, 0, 5, 4, 5, S[0]).box(0, 0, 5, 5, 2, 10, S[1]).box(0, 3, 5, 5, 3, 7, L).box(0, 0, 10, 0, 0, 10, '#ffffff').box(2, 0, 10, 3, 0, 10, '#ffffff').box(5, 0, 10, 5, 0, 10, '#ffffff')
  const ball = new Vox(9, 9, 9)
  ball.ball(4.5, 4.5, 4.5, 4.5, 4.5, 4.5, (x, y, z) => (x === 4 || z === 4 || y === 4 ? '#ffc93c' : (x > 4) === (z > 4) ? '#c23b52' : '#d95068'))
  const tail = new Vox(13, 15, 5)
  for (const [x, h, r] of [[6, 13, 2.4], [3, 9, 1.9], [9, 9, 1.9]]) for (let y = 0; y < h; y++) tail.ball(x + 0.5 + Math.sin(y * 0.7) * 0.8, y + 1, 2.5, r * (1 - (y / h) ** 2) + 0.5, 0.9, r * 0.8 * (1 - (y / h) ** 2) + 0.4, y > h - 4 ? '#ffffff' : y & 1 ? L : S[1])
  return {
    rig: 'quad', heavy: true, size: 0.84, color: '#9db4f0',
    parts: [
      part('body', body, [8, 6, 9.5], [0, 1.5, 0]),
      part('head', head, [11.5, 7, 3], [0, 0.42, 0.82]),
      part('tail', tail, [6.5, 0, 2.5], [0, 0.4, -0.98]),
      { ...part('legFL', paw, [3, 4.6, 2.5], [0.62, 0.06, 0.72]), side: 1 },
      { ...part('legFR', leg, [3, 8.6, 3], [-0.6, -0.5, 0.7]), side: -1 },
      part('ball', ball, [4.5, 9, 4.5], [0, -0.53, 0.62], { parent: 'legFL' }),
      ...pair('legB', leg, [3, 8.6, 3], [0.58, -0.5, -0.66]),
    ],
  }
}

// The rabbit from the moon, a vest over its fur and a wooden mallet nearly as big as itself.
function moonhare() {
  const W = ['#ffffff', '#f2f2fb']
  const N = ['#2c3a86', '#34449a']
  const body = new Vox(16, 20, 14)
  body.ball(8, 5.5, 6.5, 6.6, 5.6, 6.2, (x, y) => N[y & 1], 2.6)
  body.dye((x, y, z) => (z > 8 && Math.abs(x - 7.5) < 1.6 + y * 0.35 ? '#ffffff' : y === 9 || y === 1 ? '#ffd76a' : undefined))
  body.dye((x, y, z) => (y === 3 ? '#e8556a' : undefined)).box(6, 2, 12, 9, 4, 12, '#ffd76a')
  body.ball(8, 13.6, 6.8, 7.4, 5.9, 6.4, (x, y) => W[y & 1], 2.7)
  eyes(body, 2, 12, 3, 4, '#e8556a')
  body.box(3, 9, 11, 12, 11, 12, '#ffffff').face(7, 12, '#ff8fa8').face(8, 12, '#ff8fa8').face(7, 11, '#c9486a').face(8, 11, '#c9486a').face(7, 10, '#ffffff').face(8, 10, '#ffffff')
  body.box(7, 9, 12, 8, 9, 13, '#ffffff').face(2, 11, '#ffc2d2').face(13, 11, '#ffc2d2')
  crescent(body, 8, 17.5, 2, 1.7, 1, 0.6, 9, 11, '#ffd76a')
  const ear = new Vox(5, 14, 3)
  for (let y = 0; y < 14; y++) ear.box(y < 1 || y > 12 ? 1 : 0, y, 0, y > 12 ? 3 : 4, y, 1, W[y & 1])
  ear.box(1, 1, 2, 3, 11, 2, '#ffb3c8').box(0, 12, 0, 4, 13, 1, '#c9d2f5')
  const arm = new Vox(4, 7, 5)
  arm.box(0, 3, 0, 3, 6, 4, N[1]).box(0, 2, 0, 3, 2, 4, '#ffd76a').box(0, 0, 0, 3, 1, 4, '#ffffff')
  const foot = new Vox(6, 3, 9)
  foot.box(0, 0, 0, 5, 1, 8, '#ffffff').box(0, 2, 0, 5, 2, 5, '#f2f2fb').box(1, 0, 8, 1, 0, 8, '#ffb3c8').box(3, 0, 8, 3, 0, 8, '#ffb3c8').box(5, 0, 8, 5, 0, 8, '#ffb3c8')
  const mallet = new Vox(10, 24, 15)
  mallet.box(4, 0, 6, 5, 16, 7, '#8a5630').box(4, 0, 6, 5, 1, 7, '#e8556a').box(4, 4, 6, 5, 4, 7, '#e8556a').box(4, 6, 6, 5, 6, 7, '#e8556a')
  for (let z = 0; z < 15; z++) mallet.ball(5, 18, z + 0.5, 4.9, 4.9, 0.7, z === 2 || z === 12 ? '#ffd76a' : z < 2 || z > 12 ? '#e0a868' : z % 4 === 1 ? '#a86c3c' : '#ba7b46', 3)
  crescent(mallet, 5, 18, 3.4, 2.7, 1.4, 0.8, 14, 14, '#fff6d0')
  crescent(mallet, 5, 18, 3.4, 2.7, 1.4, 0.8, 0, 0, '#fff6d0')
  const tail = new Vox(5, 5, 5)
  tail.ball(2.5, 2.5, 2.5, 2.5, 2.5, 2.5, '#ffffff')
  return {
    rig: 'hop', size: 0.8, color: '#dfe6ff', sparks: '#ffd76a',
    parts: [
      part('body', body, [8, 0, 7], [0, 0.24, 0]),
      ...pair('ear', ear, [2.5, 0, 1], [0.36, 2.1, -0.1]),
      ...pair('arm', arm, [0.5, 6, 2.5], [0.66, 0.95, 0.2]),
      ...pair('leg', foot, [3, 3, 3], [0.42, 0.12, 0.1]),
      // Named after a second head because that part swings back and then forward in an attack.
      tilt(part('head2', mallet, [5, 5, 7], [-1.16, 0.72, 0.3]), 0, -0.12),
      part('tail', tail, [2.5, 2.5, 4], [0, 0.45, -0.66]),
    ],
  }
}

// A panther of shadow, long and low, with crescents of light in its coat.
function umbrakin() {
  const K = ['#342a66', '#3c3174', '#2d2459']
  const M = '#d6c8ff'
  const body = new Vox(12, 11, 26)
  body.ball(6, 5, 13, 4.6, 4, 12.6, (x, y) => K[y % 3], 2.8)
  body.ball(6, 6, 20, 5.7, 4.9, 5, (x, y) => K[(y + 1) % 3], 2.5).ball(6, 5.6, 5, 5.3, 4.6, 4.8, (x, y) => K[(y + 1) % 3], 2.5)
  body.dye((x, y) => (y < 2 ? '#55469a' : undefined))
  // Three crescents a side, painted on whatever cell is outermost
  for (const z0 of [2, 10, 18]) for (const [y, dz] of [[2, 3], [2, 2], [3, 1], [3, 2], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0], [6, 1], [7, 1], [7, 2], [8, 2], [8, 3]]) for (const s of [0, 1]) {
    let x = 0
    while (x < 6 && !body.at(s ? 11 - x : x, y, z0 + dz)) x++
    if (x < 6) body.set(s ? 11 - x : x, y, z0 + dz, M)
  }
  const head = new Vox(13, 11, 13)
  head.ball(6.5, 5, 5.5, 6, 4.7, 5.2, (x, y) => K[y % 3], 2.8)
  head.box(4, 1, 9, 8, 4, 11, '#55469a').box(5, 4, 11, 7, 4, 11, '#ff8fd0').box(4, 1, 11, 4, 1, 11, '#ffffff').box(8, 1, 11, 8, 1, 11, '#ffffff')
  // Narrow glowing eyes, slanting up
  for (const [x, y] of [[1, 6], [2, 6], [3, 5], [1, 7], [2, 5], [3, 6]]) for (const X of [x, 12 - x]) head.face(X, y, x === 2 ? '#2a0f3a' : '#f6ff8a')
  for (const [x, y] of [[4, 9], [5, 8], [6, 8], [7, 8], [8, 9]]) head.face(x, y, M)
  head.box(0, 2, 5, 0, 3, 7, K[2]).box(12, 2, 5, 12, 3, 7, K[2])
  const ear = new Vox(5, 6, 3)
  for (let y = 0; y < 6; y++) ear.box(y >> 1, y, 0, 4 - (y >> 2), y, 1, y > 4 ? M : K[y % 3])
  ear.box(2, 0, 2, 3, 2, 2, '#7a5fd0')
  const leg = new Vox(5, 8, 7)
  leg.box(0, 2, 0, 4, 7, 4, K[0]).box(0, 0, 0, 4, 2, 6, K[1]).box(0, 4, 0, 4, 4, 4, M).box(0, 0, 6, 0, 0, 6, '#e9e2ff').box(2, 0, 6, 2, 0, 6, '#e9e2ff').box(4, 0, 6, 4, 0, 6, '#e9e2ff')
  // Shadow that rises from its back like smoke
  const smoke = new Vox(7, 12, 24)
  for (const [x, z, h] of [[3, 3, 5], [2, 7, 8], [4, 10, 6], [3, 14, 10], [2, 18, 7], [4, 21, 9]]) for (let y = 0; y < h; y++) {
    const r = y < h - 4 ? 1 : 0
    smoke.box(x - r, y, Math.max(0, z - (y >> 1) - r), x + r, y, Math.max(0, z - (y >> 1) + r), y > h - 3 ? M : y > h - 5 ? '#7a62cc' : '#483a86')
  }
  const tail = new Vox(9, 15, 22)
  for (let z = 4; z < 22; z++) {
    const y = z > 12 ? 2 : 2 + ((12 - z) * (12 - z)) * 0.1
    tail.ball(4.5, y + 0.5, z + 0.5, 1.5, 1.5, 1, K[z % 3])
  }
  crescent(tail, 4.5, 10, 4.4, 3.4, 0, 2.2, 3, 5, M)
  return {
    rig: 'quad', low: true, size: 0.86, color: '#9a7dff', sparks: M,
    parts: [
      part('body', body, [6, 5, 13], [0, 1.06, 0]),
      part('head', head, [6.5, 4, 2], [0, 0.22, 1.3]),
      ...pair('ear', ear, [2.5, 0, 1], [0.46, 0.52, 0.2], { parent: 'head' }),
      part('top', smoke, [3.5, 0, 12], [0, 0.42, -0.1]),
      part('tail', tail, [4.5, 2.5, 21], [0, 0.12, -1.36]),
      ...pair('legF', leg, [2.5, 7.4, 2.5], [0.52, -0.22, 0.82]),
      ...pair('legB', leg, [2.5, 7.4, 2.5], [0.5, -0.22, -0.95]),
    ],
  }
}

// The boss: a winged gargoyle of moonlit stone before a great crescent, a staff in each hand.
function seraphex() {
  const S = ['#a9a6cc', '#9a97c0', '#b6b3d8']
  const D = '#5b5788'
  const M = ['#fff6d0', '#ffe9a0']
  const C = '#8fe6ff'
  const o = { unit: BU }
  const body = new Vox(16, 19, 12)
  body.ball(8, 13, 6, 7.7, 5.7, 5.2, (x, y) => S[y % 3], 3)
  body.ball(8, 7, 6, 4.9, 4, 4, S[1], 3)
  for (let y = 0; y < 7; y++) body.box(3 - (y < 3 ? 1 : 0), y, 2, 12 + (y < 3 ? 1 : 0), y, 9 + (y < 4 ? 1 : 0), y & 1 ? '#3b3f86' : '#444a98')
  body.box(6, 0, 11, 9, 7, 11, '#e9e2ff').box(7, 1, 11, 8, 5, 11, '#3b3f86').box(3, 6, 1, 12, 7, 10, '#ffd76a')
  // Folded stone over the chest, and the moon in it
  body.dye((x, y, z) => (y > 8 && (x * 5 + y * 3 + z * 7) % 17 === 0 ? D : undefined))
  body.dye((x, y, z) => (z > 8 && y > 9 && Math.abs(x - 7.5) + (17 - y) * 0.35 < 4.6 ? '#444a98' : undefined))
  for (let y = 10; y < 16; y++) for (let x = 5; x < 11; x++) {
    const d = Math.hypot(x - 7.5, y - 12.5)
    if (d < 3) body.face(x, y, d < 1.6 ? '#ffffff' : C)
  }
  const head = new Vox(11, 13, 11)
  head.ball(5.5, 6, 5, 4.9, 5.2, 4.6, (x, y) => S[(y + 1) % 3], 3)
  head.box(2, 1, 8, 8, 4, 9, S[2]).box(4, 4, 9, 6, 6, 10, S[0]).box(3, 2, 10, 7, 2, 10, D) // a heavy jaw and hooked nose
  for (const x of [3, 7]) head.box(x, 2, 10, x, 4, 10, '#ffffff')
  head.box(1, 8, 8, 9, 9, 10, S[1]).box(4, 8, 10, 6, 8, 10, D)
  for (const x of [1, 2, 3, 7, 8, 9]) head.box(x, 6, 9, x, 7, 9, x === 1 || x === 9 ? D : C)
  head.box(4, 10, 3, 6, 12, 9, '#ffd76a').set(5, 11, 10, C)
  const horn = new Vox(8, 12, 7)
  for (let i = 0; i < 12; i++) horn.box(Math.round(Math.sin(i / 4) * 4), i, Math.round(4 - i * 0.3), Math.round(Math.sin(i / 4) * 4) + (i < 8 ? 2 : 1), i, Math.round(4 - i * 0.3) + (i < 8 ? 2 : 1), i % 3 ? D : '#ffd76a')
  // The halo: a ring thickest at the top right, like the moon after an eclipse, with rays
  const halo = new Vox(35, 35, 3)
  crescent(halo, 17.5, 17.5, 15, 11.8, -1.5, -1.3, 0, 2, (x, y) => M[(x + y) % 5 ? 0 : 1])
  halo.each((x, y, z) => {
    const r = Math.hypot(x - 17, y - 17)
    if (z === 1 && r > 14 && r < 17.4) return Math.floor((Math.atan2(y - 17, x - 17) + 3.15) * 5) % 2 ? '#e9e2ff' : undefined
  })
  // Wings: a stone arm along the top, long feathers below
  const feathers = (w, n, len, tip) => {
    const v = new Vox(w, 24, 3)
    for (let i = 0; i < n; i++) {
      const x = Math.floor((i / n) * w)
      const l = len(i)
      v.box(x, 21 - l, i & 1, x + Math.ceil(w / n) - 1, 20, i & 1, i & 1 ? S[1] : S[2])
      v.box(x, 21 - l, i & 1, x + Math.ceil(w / n) - 1, 23 - l, i & 1, tip).box(x, 14, 2, x + Math.ceil(w / n) - 1, 20, 2, i & 1 ? '#e9e2ff' : S[2])
    }
    return v.box(0, 20, 0, w - 1, 22, 2, D)
  }
  const wing = feathers(12, 4, (i) => 12 + i * 2, '#e9e2ff')
  const wing2 = feathers(15, 5, (i) => 20 - i * 3, '#ffe9a0').box(13, 20, 0, 14, 23, 2, '#ffd76a')
  const arm = new Vox(8, 20, 9)
  arm.ball(4, 16, 4.5, 3.9, 3.7, 4.2, '#444a98', 3).box(0, 14, 0, 7, 14, 8, '#ffd76a').box(2, 7, 2, 5, 13, 6, S[0]).box(1, 3, 1, 6, 7, 7, D).box(1, 0, 1, 6, 3, 7, S[2])
  for (const x of [1, 3, 5]) arm.box(x, 0, 8, x + 1, 2, 8, S[1])
  const staff = new Vox(11, 32, 3)
  staff.box(5, 0, 1, 5, 21, 1, '#6a5a9a').box(4, 0, 0, 6, 1, 2, '#ffd76a').box(4, 18, 0, 6, 20, 2, '#ffd76a')
  crescent(staff, 5.5, 26, 5.4, 4.1, 0, 2.4, 0, 2, '#e9e2ff')
  staff.ball(5.5, 26.6, 1.5, 1.9, 1.9, 1.6, C)
  const leg = new Vox(6, 9, 8)
  leg.box(1, 2, 1, 4, 8, 5, S[0]).box(0, 0, 0, 5, 2, 6, S[1]).box(0, 0, 7, 0, 1, 7, '#ffffff').box(2, 0, 7, 3, 1, 7, '#ffffff').box(5, 0, 7, 5, 1, 7, '#ffffff').box(1, 5, 0, 4, 5, 6, '#ffd76a')
  return {
    rig: 'golem', size: 0.92, color: '#cfc4ff', sparks: '#fff0b0',
    parts: [
      part('body', body, [8, 0, 6], [0, 2.3, 0], o),
      part('head', head, [5.5, 2, 4], [0, 5.5, 1.1], o),
      ...pair('horn', horn, [1, 0, 5], [0.7, 2.4, 0.4], { ...o, parent: 'head' }),
      part('top', halo, [17.5, 14, 1.5], [0, 4.7, -1.7], { ...o, shade: [0.95, 1.1] }),
      ...pair('wing', wing, [0, 21, 1.5], [0.9, 4.7, -1.9], o).map((p) => tilt(p, 2, 0.75)),
      ...pair('wing2', wing2, [0, 21, 1.5], [2.7, 2.5, -0.05], o).map((p) => ({ ...tilt(p, 2, 0.35), parent: p.side > 0 ? 'wingL' : 'wingR' })),
      ...pair('arm', arm, [2, 16.5, 4.5], [2.35, 4.7, 0.2], o),
      ...pair('staff', staff, [5.5, 6.5, 1.5], [0.95, -4.7, 1.3], { ...o, shade: [0.85, 1.1] }).map((p) => ({ ...p, parent: p.side > 0 ? 'armL' : 'armR' })),
      ...pair('leg', leg, [3, 8, 4], [0.95, 0.1, 0], o),
    ],
  }
}

// An old silver gorilla on its knuckles, beads around its neck, a lantern in its hand.
function silversage() {
  const F = ['#4c5272', '#555c7e', '#444a68']
  const A = ['#d9e0f2', '#c8d0e8', '#e8edfb']
  const body = new Vox(21, 20, 19)
  body.ball(10.5, 12, 8.5, 10.2, 7.8, 7.6, (x, y) => F[(y >> 1) % 3], 2.8).ball(10.5, 5, 9, 7.4, 5, 6.6, (x, y) => F[(y >> 1) % 3], 2.8)
  body.dye((x, y, z) => (z < 8 && y > 4 ? A[((x >> 2) + (y >> 1)) % 3] : z > 13 && y > 8 && y < 17 && x > 4 && x < 16 ? '#8c90a8' : undefined))
  body.dye((x, y, z) => (z > 14 && x === 10 && y > 8 && y < 15 ? '#6f7490' : undefined))
  body.dye((x, y) => (y > 1 && y < 5 ? (y === 4 ? '#ffd76a' : '#7a3f92') : undefined))
  for (const [x, y] of [[2, 15], [3, 13], [5, 11], [7, 10], [9, 9], [11, 9], [13, 10], [15, 11], [17, 13], [18, 15]]) body.face(x, y, '#ffb13c').face(x, y - 1, '#d97f1e').face(x + (x < 10 ? 1 : -1), y, '#ffcf7a')
  body.box(9, 6, 15, 11, 8, 16, '#8fe6ff')
  const head = new Vox(15, 16, 14)
  head.ball(7.5, 8.5, 6, 6.6, 6.2, 5.6, (x, y) => (y > 11 ? A[(y >> 1) % 3] : F[(y >> 1) % 3]), 2.8)
  head.ball(7.5, 13, 5, 3.6, 2.9, 4, (x, y) => A[(y >> 1) % 3], 2.6) // the high crest of the skull
  head.box(3, 4, 10, 11, 9, 11, '#8c90a8').box(4, 3, 11, 10, 6, 12, '#a2a6bc').box(6, 6, 12, 8, 7, 13, '#5a5f7a').box(5, 4, 13, 9, 4, 13, '#4a3a52')
  eyes(head, 3, 8, 2, 2, '#8fe6ff')
  head.box(1, 10, 10, 5, 11, 12, '#ffffff').box(9, 10, 10, 13, 11, 12, '#ffffff').box(0, 7, 11, 1, 10, 12, '#ffffff').box(13, 7, 11, 14, 10, 12, '#ffffff') // long brows
  head.box(0, 7, 5, 0, 9, 7, '#8c90a8').box(14, 7, 5, 14, 9, 7, '#8c90a8')
  const beard = new Vox(11, 11, 4)
  for (let x = 0; x < 11; x++) beard.box(x, [7, 5, 3, 2, 1, 0, 1, 2, 3, 5, 7][x], x & 1, x, 10, 2 + (x & 1), A[x % 3])
  const arm = new Vox(10, 20, 10)
  arm.ball(5, 15, 5, 4.9, 4.8, 4.8, (x, y) => F[(y >> 1) % 3], 2.8).ball(5, 7, 5, 4.6, 6, 4.6, (x, y) => (y > 9 ? F[0] : A[(y >> 1) % 3]), 3).box(1, 0, 1, 8, 3, 8, '#6f7490')
  for (const x of [1, 3, 5, 7]) arm.box(x, 0, 9, x + (x === 7 ? 1 : 0), 2, 9, '#8c90a8')
  const leg = new Vox(8, 7, 10)
  leg.box(0, 2, 0, 7, 6, 7, F[0]).box(0, 0, 0, 7, 2, 9, '#6f7490').box(0, 0, 9, 1, 0, 9, '#8c90a8').box(3, 0, 9, 4, 0, 9, '#8c90a8').box(6, 0, 9, 7, 0, 9, '#8c90a8')
  const lamp = new Vox(9, 16, 9)
  lamp.box(4, 13, 4, 4, 15, 4, '#8a5630').box(2, 11, 2, 6, 12, 6, '#7a3f92').box(0, 10, 0, 8, 10, 8, '#7a3f92')
  lamp.box(1, 3, 1, 7, 9, 7, '#fff0b0').dye((x, y, z) => (y < 10 && y > 2 && (x === 1 || x === 7) && (z === 1 || z === 7) ? '#7a3f92' : y === 6 ? '#ffd35a' : undefined))
  lamp.box(1, 2, 1, 7, 2, 7, '#7a3f92').box(4, 0, 4, 4, 1, 4, '#ffd76a')
  return {
    rig: 'biped', heavy: true, size: 0.86, color: '#d9e0f2', sparks: '#fff0b0',
    parts: [
      part('body', body, [10.5, 0, 9], [0, 0.55, 0]),
      part('head', head, [7.5, 4, 3], [0, 1.72, 0.72]),
      part('beard', beard, [5.5, 10, 1], [0, 0.02, 0.98], { parent: 'head' }),
      ...pair('arm', arm, [4, 17, 5], [1.24, 1.9, 0.35]),
      ...pair('leg', leg, [4, 6.5, 4], [0.62, 0.12, -0.2]),
      part('lamp', lamp, [4.5, 15, 4.5], [-0.3, -0.6, 0.85], { parent: 'armR', shade: [0.95, 1.1] }),
    ],
  }
}

// Divine: a winged unicorn made of moonlight, mane and tail flowing from blue to rose.
function lunacorn() {
  const W = ['#ffffff', '#f0f1ff']
  const H = ['#6f8cff', '#8f9dff', '#b49aff', '#dba0ff', '#ffb0e6']
  const Y = '#ffe08a'
  const body = new Vox(10, 11, 20)
  body.ball(5, 5.4, 9, 4.3, 4.2, 8.8, (x, y) => (y < 3 ? '#d5d9ff' : W[y & 1]), 2.8)
  body.ball(5, 5.8, 15, 4.8, 4.9, 4.6, (x, y) => (y < 3 ? '#d5d9ff' : W[y & 1]), 2.6).ball(5, 6, 4.4, 4.8, 4.8, 4.2, (x, y) => (y < 3 ? '#d5d9ff' : W[y & 1]), 2.6)
  for (const [y, z] of [[4, 5], [5, 6], [6, 6], [7, 5], [8, 4], [4, 4], [8, 3]]) for (const s of [0, 1]) {
    let x = 0
    while (x < 5 && !body.at(s ? 9 - x : x, y, z)) x++
    body.set(s ? 9 - x : x, y, z, '#8f9dff')
  }
  body.dye((x, y, z) => (z > 17 && y > 3 && y < 8 && x > 2 && x < 7 ? Y : undefined))
  const head = new Vox(9, 21, 18)
  for (let y = 0; y < 14; y++) head.box(2, y, y >> 1, 6, y, 5 + (y >> 2), W[y & 1])
  head.ball(4.5, 15.4, 8, 4.3, 4.2, 4.2, (x, y) => W[y & 1], 2.8).box(2, 12, 11, 6, 15, 15, '#ffffff').box(2, 11, 12, 6, 12, 16, '#e6e2ff').box(2, 13, 16, 6, 14, 16, '#e6e2ff').set(2, 13, 16, '#a89ad8').set(6, 13, 16, '#a89ad8')
  eyes(head, 1, 14, 2, 4, '#8f6bff', '#2a2050')
  head.face(1, 13, '#ffc2e6').face(7, 13, '#ffc2e6')
  const spire = new Vox(3, 15, 3)
  for (let y = 0; y < 15; y++) {
    if (y < 9) spire.box(0, y, 0, 2, y, 2, y % 3 ? '#fff3c4' : Y).set(y % 2 * 2, y, (y >> 1) % 2 * 2, null)
    else spire.box(1, y, 1, 1, y, 1, y % 3 ? '#ffffff' : Y)
  }
  const mane = new Vox(5, 24, 14)
  for (let i = 0; i < 11; i++) { // locks blown back, one under the other
    const y = 21 - i * 1.9
    const l = 5 + (i % 3) * 2 + (i > 6 ? 1 : 0)
    for (let k = 0; k < l; k++) mane.box(k > l - 3 ? 2 : 1, Math.round(y - k * 0.6), Math.max(0, 12 - (i >> 1) - k), k > l - 3 ? 2 : 3, Math.round(y - k * 0.6) + 1, Math.max(0, 12 - (i >> 1) - k), H[Math.min(4, Math.floor(k * 0.55 + (i & 1)))])
  }
  const ear = new Vox(3, 5, 2)
  ear.box(0, 0, 0, 2, 2, 0, '#ffffff').box(1, 3, 0, 1, 4, 0, '#ffffff').box(1, 0, 1, 1, 2, 1, '#ffc2e6')
  const wing = new Vox(3, 20, 20)
  for (let i = 0; i < 6; i++) wing.box(1, 15 - i * 2 - (i > 3 ? 1 : 0), i * 2, 1, 18 - i * 2, 19 - i, [Y, '#ffffff', '#d5d9ff', '#ffffff', '#b9c2ff', '#8f9dff'][i])
  wing.box(0, 10, 12, 2, 18, 19, '#ffffff').box(2, 16, 4, 2, 18, 16, W[1]).box(0, 17, 6, 0, 18, 14, Y)
  const leg = new Vox(4, 13, 4)
  leg.box(0, 7, 0, 3, 12, 3, W[1]).box(1, 2, 0, 3, 7, 2, '#ffffff').box(0, 0, 0, 3, 2, 3, '#a9b4f0').box(0, 3, 0, 3, 3, 3, Y)
  const tail = new Vox(7, 17, 16)
  for (let i = 0; i < 5; i++) for (let k = 0; k < 15; k++) {
    const y = 14 - Math.round(k * k * 0.055) - (i >> 1)
    tail.box(1 + i, Math.max(0, y - (k > 3 && k < 12 ? 2 : 0)), 15 - k, 1 + i, y, 15 - k, H[Math.min(4, Math.floor((k + (i % 3)) / 3.4))])
  }
  return {
    rig: 'quad', size: 0.6, color: '#c3b6ff', sparks: '#e8e2ff',
    parts: [
      part('body', body, [5, 5, 10], [0, 1.78, 0]),
      part('head', head, [4.5, 1, 3], [0, 0.26, 0.66]),
      tilt(part('spire', spire, [1.5, 0, 1.5], [0, 2, 0.88], { parent: 'head', shade: [0.95, 1.1] }), 0, 0.45),
      part('top', mane, [2.5, 11, 12], [0, 1.3, 0.35], { parent: 'head', shade: [0.92, 1.08] }),
      ...pair('ear', ear, [1.5, 0, 0.5], [0.34, 2.02, 0.45], { parent: 'head' }),
      ...pair('wing', wing, [1, 12, 17], [0.52, 0.42, 0.45]),
      part('tail', tail, [3.5, 14, 15], [0, 0.36, -1.02], { shade: [0.92, 1.08] }),
      ...pair('legF', leg, [2, 12.6, 2], [0.32, -0.36, 0.66]),
      ...pair('legB', leg, [2, 12.6, 2], [0.32, -0.36, -0.7]),
    ],
  }
}

export default { duskjackal, runehorn, templion, moonhare, umbrakin, seraphex, silversage, lunacorn }
