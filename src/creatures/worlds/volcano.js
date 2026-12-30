// Zone 6: the Volcano.
import { BU, U, Vox, column, eyes, pair, part } from '../kit.js'

const { abs, atan2, cos, floor, hypot, max, min, round, sin } = Math
const FIRE = ['#ff4a1c', '#ff7a1e', '#ffa52a', '#ffd23c', '#fff3a0']

// Cooled crust over lava: true for the cells that lie in a crack between two plates.
function cracks(w, h, d, n, seed, wide = 1) {
  const r = (i) => { const s = sin(i * 127.1 + seed * 311.7) * 43758.5; return s - floor(s) }
  const pts = Array.from({ length: n }, (_, i) => [r(i * 3) * w, r(i * 3 + 1) * h, r(i * 3 + 2) * d])
  return (x, y, z) => {
    let a = 99
    let b = 99
    for (const p of pts) {
      const q = hypot(x - p[0], y - p[1], z - p[2])
      if (q < a) [a, b] = [q, a]
      else if (q < b) b = q
    }
    return b - a < wide
  }
}
// Tongues of fire on a grid: [x, z, height, lean x, lean z, half width], yellow inside, red at the tips.
function flames(w, h, d, list) {
  const v = new Vox(w, h, d)
  for (const [x, z, high, lx, lz, r] of list) for (let y = 0; y < high; y++) {
    const k = y / high
    const s = max(0, round(r * (k < 0.3 ? 0.7 + k : 1.15 - k)))
    const cx = round(x + lx * k * k)
    const cz = round(z + lz * k * k)
    v.box(cx - s, y, cz - s, cx + s, y, cz + s, FIRE[max(0, 3 - floor(k * 4))])
  }
  return v
}

// A sooty imp whose hair is on fire.
function ashling() {
  const K = ['#4a424e', '#544b59', '#403944']
  const body = new Vox(12, 11, 10)
  body.ball(6, 5, 5, 5.8, 5.4, 4.8, (x, y) => K[y % 3], 2.5)
  body.dye((x, y, z) => (z > 6 && y > 0 && y < 8 && x > 2 && x < 9 ? '#8b7d86' : undefined))
  for (const [x, y] of [[5, 6], [6, 5], [5, 4], [6, 3], [7, 4], [4, 3]]) body.face(x, y, FIRE[(x + y) % 2 + 1]) // an ember glows in its belly
  const head = new Vox(17, 12, 13)
  head.ball(8.5, 5.6, 6, 8.2, 5.6, 5.8, (x, y) => K[(y + 1) % 3], 2.7)
  eyes(head, 2, 4, 4, 4, '#ff8a1e', '#2a0f10')
  for (const x of [2, 3, 4, 5]) head.face(x, 8, FIRE[3]).face(16 - x, 8, FIRE[3])
  head.face(2, 7, '#fff3a0').face(14, 7, '#fff3a0')
  for (let x = 5; x < 12; x++) head.face(x, x === 5 || x === 11 ? 3 : 2, x & 1 ? '#fff6e0' : '#ff7a1e') // a glowing grin
  head.face(8, 4, '#2a242c')
  for (const x of [2, 13]) head.box(x, 10, 6, x + 1, 11, 7, '#d8c8b8')
  const horn = new Vox(4, 5, 3)
  horn.box(0, 0, 0, 2, 1, 2, '#d8c8b8').box(1, 2, 0, 3, 3, 1, '#f0e4d4').box(2, 4, 0, 3, 4, 0, '#ff8a1e')
  const ear = new Vox(10, 7, 2)
  for (let x = 0; x < 10; x++) ear.box(x, 1 + floor(x * 0.5), 0, x, 5 + floor(x * 0.12), 0, K[x % 3 === 0 ? 0 : 1])
  ear.box(1, 2, 1, 5, 4, 1, '#d0503a').box(0, 1, 0, 1, 4, 1, K[2])
  const hair = flames(19, 17, 13, [[9, 6, 16, 2, -4, 2.6], [5, 6, 11, -4, -2, 2.2], [13, 6, 12, 4, -2, 2.2], [9, 9, 9, -2, 2, 2], [6, 3, 9, -1, -3, 1.6], [12, 3, 10, 2, -3, 1.6]])
  const arm = new Vox(5, 11, 5)
  arm.box(1, 4, 1, 3, 10, 3, K[0]).box(0, 1, 0, 4, 4, 4, K[2]).box(1, 0, 1, 3, 2, 3, FIRE[1]).set(0, 1, 2, FIRE[2]).set(4, 1, 2, FIRE[2]).box(1, 1, 4, 3, 3, 4, FIRE[3])
  const leg = new Vox(5, 5, 7)
  leg.box(1, 2, 1, 3, 4, 3, K[0]).box(0, 0, 0, 4, 1, 5, '#2f2832').box(0, 0, 6, 0, 0, 6, FIRE[2]).box(2, 0, 6, 2, 0, 6, FIRE[2]).box(4, 0, 6, 4, 0, 6, FIRE[2])
  const tail = new Vox(5, 6, 12)
  for (let z = 3; z < 12; z++) tail.box(2, floor((11 - z) * 0.3), z, 2, floor((11 - z) * 0.3) + 1, z, K[z % 3])
  tail.box(1, 2, 1, 3, 4, 3, FIRE[1]).box(2, 3, 0, 2, 5, 1, FIRE[3])
  return {
    rig: 'hop', size: 0.76, color: '#ff8a1e', sparks: '#ffd23c',
    parts: [
      part('body', body, [6, 0, 5], [0, 0.4, 0]),
      part('head', head, [8.5, 1, 6], [0, 1.04, 0.06]),
      ...pair('horn', horn, [1, 0, 1.5], [0.6, 1.06, 0.06], { parent: 'head' }),
      ...pair('ear', ear, [0, 3, 1], [0.88, 0.44, -0.02], { parent: 'head' }),
      part('top', hair, [9.5, 1, 6.5], [0, 1.1, -0.1], { parent: 'head', shade: [1.05, 1] }),
      ...pair('arm', arm, [2.5, 10, 2.5], [0.66, 0.9, 0.05]),
      ...pair('leg', leg, [2.5, 5, 2.5], [0.36, 0.17, 0.05]),
      part('tail', tail, [2.5, 1, 11], [0, 0.3, -0.5]),
    ],
  }
}

// A blob of lava that carries the rock it cooled into; the rock smokes from three vents.
function magmite() {
  const K = ['#6a5c66', '#776874', '#5c4f59']
  const melt = (y) => FIRE[y < 1 ? 3 : y < 3 ? 2 : y < 6 ? 1 : 0]
  const body = new Vox(25, 9, 29)
  body.ball(12.5, 1, 14, 11.6, 8, 14, (x, y) => melt(y), 2.5)
  body.each((x, y, z) => { // a wavy puddle under it
    if (y > 0) return undefined
    const a = atan2(x - 12, z - 14)
    return hypot((x - 12) / 12, (z - 14) / 14.4) < 0.93 + sin(a * 7) * 0.07 ? '#ffb52e' : undefined
  })
  for (const [x, z] of [[4, 9], [19, 16], [8, 22], [17, 24]]) body.dye((a, y, c) => (y > 2 && abs(a - x) < 1.5 && abs(c - z) < 1.5 ? FIRE[3] : undefined)) // hot spots
  const head = new Vox(17, 14, 13)
  head.ball(8.5, 6, 6, 8, 6, 6, (x, y) => melt(y >> 1), 2.6)
  eyes(head, 2, 5, 4, 4, '#ff6a1c', '#3a0f10')
  for (let x = 5; x < 12; x++) head.face(x, 3, '#3a0f10').face(x, 2, x === 5 || x === 11 ? '#3a0f10' : '#fff3a0')
  head.box(1, 10, 3, 7, 11, 11, K[0]).box(9, 10, 4, 15, 12, 10, K[1]).box(3, 12, 4, 6, 12, 8, K[1]).box(1, 9, 9, 5, 10, 11, K[2]).box(11, 9, 9, 15, 10, 11, K[2])
  // The shell: broken plates of rock with light between them.
  const rock = new Vox(25, 21, 23)
  const gap = cracks(25, 14, 23, 13, 4, 1.1)
  rock.ball(12.5, 1, 11.5, 10, 11.5, 10, (x, y, z) => (gap(x, y, z) ? (y > 7 ? '#ff7a1e' : '#ffa52a') : K[(floor(x / 5) + floor(z / 4) + (y >> 2)) % 3]), 2.4)
  for (const [x, z, r, h] of [[13, 11, 4, 20], [6, 14, 3, 14], [19, 8, 3, 16]]) { // vents
    for (let y = 6; y < h; y++) { const q = r - (y > h - 4 ? 1 : 0); rock.box(x - q, y, z - q, x + q, y, z + q, K[y % 3]) }
    rock.box(x - r + 2, h - 2, z - r + 2, x + r - 2, h - 1, z + r - 2, null).box(x - r + 2, h - 3, z - r + 2, x + r - 2, h - 3, z + r - 2, FIRE[3])
    rock.box(x, h - 6, z + r, x, h - 3, z + r, FIRE[1]).box(x + 1, h - 8, z + r, x + 1, h - 5, z + r, FIRE[2]) // it runs over
  }
  const drip = new Vox(5, 5, 8)
  drip.ball(2.5, 1, 4, 2.6, 3.4, 4, (x, y) => melt(y + 1), 2.3)
  return {
    rig: 'slug', size: 0.9, color: '#ff7a1e', sparks: '#ffd23c',
    parts: [
      part('body', body, [12.5, 0, 14], [0, 0, 0], { shade: [1.05, 1] }),
      part('head', head, [8.5, 3, 3], [0, 0.66, 1.02], { shade: [0.95, 1.05] }),
      part('top', rock, [12.5, 0, 11.5], [0, 0.38, -0.36]),
      part('tail', drip, [2.5, 0, 7], [0, 0, -1.55], { shade: [1.05, 1] }),
    ],
  }
}

// Legendary: a drake of black glass. Light runs along its edges, lava in its throat.
function obsidrake() {
  const K = ['#2a2440', '#342c50', '#211c34']
  const V = ['#7a64c8', '#a996ff']
  const glass = (x, y, z) => ((x + y * 2 + z) % 13 === 0 ? V[0] : K[floor((x - y + z + 40) / 4) % 3])
  const body = new Vox(13, 13, 21)
  body.ball(6.5, 6, 10, 5.6, 4.9, 10, glass, 2.8).ball(6.5, 7, 15.5, 6.4, 6, 5, glass, 2.6)
  body.dye((x, y, z) => (y < 3 && x > 3 && x < 9 ? (z % 3 ? '#ff7a1e' : '#c23a1c') : undefined))
  const neck = new Vox(7, 13, 12)
  for (let y = 0; y < 13; y++) neck.box(y > 8 ? 1 : 0, y, floor(y * 0.4), y > 8 ? 5 : 6, y, 6 + floor(y * 0.4), glass(1, y, y)).box(2, y, 6 + floor(y * 0.4), 4, y, 7 + floor(y * 0.4), y % 3 ? '#ff7a1e' : '#c23a1c')
  const head = new Vox(13, 10, 18)
  for (let z = 0; z < 18; z++) { // a long wedge
    const r = z < 7 ? 5.2 : z < 10 ? 4 : 4 - (z - 9) * 0.22
    const top = z < 7 ? 7 - (z < 2 ? 2 - z : 0) : 6 - floor((z - 6) * 0.3)
    head.box(round(6 - r), 1, z, round(6 + r), top - 1, z, glass(0, 0, z * 2)).box(round(7 - r), top, z, round(5 + r), top, z, z > 6 ? V[0] : K[1])
  }
  head.set(5, 2, 17, '#ff7a1e').set(7, 2, 17, '#ff7a1e')
  for (const x of [0, 9]) { // slit eyes under slanted brows
    head.box(x, 3, 5, x + 3, 6, 7, '#ffd23c').box(x ? 10 : 2, 3, 7, x ? 10 : 2, 6, 7, '#17101f').box(x ? 12 : 0, 3, 6, x ? 12 : 0, 6, 6, '#17101f').set(x ? 9 : 1, 6, 7, '#ffffff')
    for (let i = 0; i < 4; i++) head.box(x ? 9 + i : 3 - i, 6 + (i >> 1), 4, x ? 9 + i : 3 - i, 7 + (i >> 1), 8, V[1])
  }
  for (const z of [9, 11, 13, 15]) { const r = round(4 - (z - 9) * 0.22); head.box(6 - r, 0, z, 6 - r, 0, z, '#ffffff').box(6 + r, 0, z, 6 + r, 0, z, '#ffffff') }
  const jaw = new Vox(11, 3, 14)
  for (let z = 0; z < 14; z++) { const r = z < 6 ? 3.6 : 3.6 - (z - 5) * 0.2; jaw.box(round(5 - r), 0, z, round(5 + r), 1, z, K[(z >> 2) % 3]).box(round(6 - r), 2, z, round(4 + r), 2, z, '#ff7a1e') }
  jaw.set(3, 2, 13, '#ffffff').set(7, 2, 13, '#ffffff')
  const horn = new Vox(4, 9, 12)
  for (let i = 0; i < 12; i++) horn.box(i > 8 ? 1 : 0, floor(i * 0.65), 11 - i, i > 5 ? 1 : 2, floor(i * 0.65) + (i < 7 ? 2 : 1), 11 - i, i > 8 ? '#ffffff' : i % 3 === 2 ? V[1] : K[1])
  const shard = (v, x, y, z, h, lean) => { for (let i = 0; i < h; i++) { const r = i < h * 0.4 ? 1 : 0; v.box(x - r, y + i, z - round(i * lean) - r, x + r, y + i, z - round(i * lean) + r, i > h - 3 ? V[1] : i & 1 ? K[1] : V[0]) } }
  const spikes = new Vox(13, 13, 22)
  for (const [x, z, h] of [[6, 19, 9], [6, 14, 11], [6, 9, 8], [6, 5, 6], [2, 16, 7], [10, 16, 7], [3, 11, 5], [9, 11, 5]]) shard(spikes, x, 0, z, h, 0.45)
  const wing = new Vox(12, 15, 3)
  for (const [a, l] of [[1.35, 14], [0.95, 14], [0.55, 12], [0.15, 9]]) for (let r = 0; r < l; r += 0.5) { // splinters of glass
    const x = round(cos(a) * r)
    const y = round(sin(a) * r)
    wing.box(x, y, 1, min(11, x + (r < l * 0.75 ? 1 : 0)), y, 1, r > l - 2.5 ? '#e4dcff' : V[r > l * 0.5 ? 1 : 0])
  }
  wing.box(0, 0, 0, 2, 3, 2, K[1])
  const leg = new Vox(6, 10, 7)
  leg.box(0, 4, 0, 4, 9, 5, K[1]).box(1, 1, 1, 4, 4, 4, K[2]).box(0, 0, 1, 5, 1, 5, K[0]).box(0, 7, 5, 4, 7, 5, V[0]).box(1, 5, 5, 3, 6, 5, V[0])
  for (const x of [0, 2, 5]) leg.set(x, 0, 6, '#e4dcff')
  const tail = new Vox(9, 13, 21)
  for (let z = 0; z < 21; z++) {
    const r = min(3, z >> 2) * 0.8
    const y = 1 + floor((20 - z) * 0.42)
    tail.box(round(4 - r * 0.7), y, z, round(4 + r * 0.7), y + round(r), z, glass(0, 0, z * 2))
    if (z % 5 === 2 && z > 5) tail.box(4, y + round(r) + 1, z, 4, y + round(r) + 2, z, V[1])
  }
  for (let z = 0; z < 7; z++) { const r = z < 4 ? z : 6 - z; tail.box(4 - r, 9, z, 4 + r, 9, z, r > 1 ? '#e4dcff' : V[1]) } // a blade at the end
  return {
    rig: 'quad', size: 0.77, color: '#a996ff', sparks: '#ffa52a',
    parts: [
      part('body', body, [6.5, 5, 10.5], [0, 1.38, 0]),
      part('neck', neck, [3.5, 1, 4], [0, 0.3, 0.78]),
      part('head', head, [6.5, 3, 3], [0, 1.42, 1.24]),
      part('jaw', jaw, [5.5, 2, 1], [0, -0.22, 0.42], { parent: 'head' }),
      ...pair('horn', horn, [1, 1, 11], [0.38, 0.44, 0.06], { parent: 'head' }),
      part('spikes', spikes, [6.5, 0, 11], [0, 0.48, -0.06]),
      ...pair('wing', wing, [0.5, 1, 1.5], [0.6, 0.62, 0.3]),
      part('tail', tail, [4.5, 1, 20], [0, 0.1, -1.1]),
      ...pair('legF', leg, [2.5, 9.4, 2.5], [0.58, -0.3, 0.62]),
      ...pair('legB', leg, [2.5, 9.4, 2.5], [0.52, -0.3, -0.7]),
    ],
  }
}

// Legendary: a rhino built like a cliff of basalt columns, its horn still molten.
function basaltusk() {
  const K = ['#6b6572', '#5e5865', '#787180']
  const body = new Vox(19, 15, 25)
  body.ball(9.5, 7, 12.5, 9.2, 7, 12.3, (x, y) => K[y % 3], 2.8)
  body.dye((x, y, z) => (y < 2 ? '#8f8794' : z % 6 === 1 && y < 11 ? '#48434f' : undefined))
  const cols = new Vox(21, 17, 25)
  // Hexagons in staggered rows, each with a pale flat top.
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
    const x = 2 + c * 5 + (r & 1 ? 2 : 0)
    const z = 2 + r * 4
    if (x > 18) continue
    const h = 5 + ((r * 5 + c * 7) % 5) + round(sin((r / 5) * 3.14) * 4) - round(abs(x - 10) * 0.35)
    const col = ['#4c4753', '#57515f', '#423d49'][(r + c) % 3]
    cols.box(x - 2, 0, z - 1, x + 2, h, z + 1, col).box(x - 1, 0, z - 2, x + 1, h, z + 2, col)
    cols.box(x - 2, h, z - 1, x + 2, h, z + 1, '#a49cac').box(x - 1, h, z - 2, x + 1, h, z + 2, '#a49cac')
  }
  for (const [x, z] of [[5, 8], [12, 4], [14, 12], [7, 16], [12, 20]]) cols.dye((a, y, c) => (abs(a - x) < 1.2 && abs(c - z) < 1.6 && y < 8 ? FIRE[(y >> 1) % 3 + 1] : undefined)) // heat between them
  const head = new Vox(15, 15, 20)
  head.ball(7.5, 6.5, 6, 7, 6.4, 6, (x, y) => K[(y + 1) % 3], 2.8)
  head.box(3, 1, 9, 11, 7, 17, K[0]).box(2, 1, 14, 12, 5, 18, K[2]).box(4, 1, 19, 10, 3, 19, '#48434f').box(4, 4, 18, 5, 4, 18, '#2c2830').box(9, 4, 18, 10, 4, 18, '#2c2830')
  head.box(3, 8, 9, 11, 9, 11, '#48434f')
  for (const x of [0, 12]) head.box(x, 6, 8, x + 2, 8, 11, '#17131c').box(x + (x ? 0 : 1), 6, 11, x + (x ? 1 : 2), 6, 11, '#ffa52a').set(x + (x ? 1 : 1), 8, 11, '#ffffff').box(x, 9, 7, x + 2, 9, 12, '#48434f')
  const horn = new Vox(7, 16, 8)
  for (let y = 0; y < 16; y++) { // curves forward and up, white hot at the tip
    const r = y < 4 ? 3 : y < 9 ? 2 : y < 13 ? 1 : 0
    const z = 3 + floor(sin(y * 0.16) * 3.4 - y * 0.05)
    horn.box(3 - r, y, max(0, z - r), 3 + r, y, min(7, z + r), y < 3 ? '#5a2a22' : FIRE[min(4, floor((y - 2) / 3))])
  }
  const small = column(5, 7, 5, (y) => (y < 2 ? 2 : y < 5 ? 1 : 0), (y) => FIRE[min(3, y >> 1)])
  const ear = new Vox(4, 6, 2)
  ear.box(0, 0, 0, 3, 3, 1, K[1]).box(1, 4, 0, 2, 5, 0, K[0]).box(1, 0, 1, 2, 3, 1, '#c8705a')
  const leg = new Vox(7, 8, 7)
  leg.box(0, 1, 1, 6, 7, 5, K[1]).box(1, 1, 0, 5, 7, 6, K[1]).box(0, 0, 1, 6, 1, 5, '#48434f').box(1, 0, 0, 5, 1, 6, '#48434f').box(1, 4, 0, 5, 4, 6, FIRE[1]).box(0, 4, 1, 6, 4, 5, FIRE[1])
  for (const x of [1, 3, 5]) leg.set(x, 0, 6, '#d8ccc4')
  const tail = new Vox(3, 3, 10)
  tail.box(1, 1, 3, 1, 1, 9, K[1]).box(0, 0, 0, 2, 2, 3, FIRE[1]).box(1, 1, 0, 1, 1, 0, FIRE[3])
  return {
    rig: 'quad', heavy: true, size: 0.96, color: '#ff8a2a', sparks: '#ffd23c',
    parts: [
      part('body', body, [9.5, 6, 12.5], [0, 1.4, 0]),
      part('top', cols, [10.5, 0, 12.5], [0, 0.42, -0.08]),
      part('head', head, [7.5, 7, 3], [0, -0.02, 1.32]),
      part('horn1', horn, [3.5, 0.5, 3], [0, -0.06, 1.52], { parent: 'head', shade: [1, 1.05] }),
      part('horn2', small, [2.5, 0.5, 2.5], [0, 0.28, 0.82], { parent: 'head', shade: [1, 1.05] }),
      ...pair('ear', ear, [2, 0, 1], [0.56, 0.64, 0.04], { parent: 'head' }),
      part('tail', tail, [1.5, 1.5, 9], [0, 0.3, -1.36]),
      ...pair('legF', leg, [3.5, 7.6, 3.5], [0.62, -0.54, 0.86]),
      ...pair('legB', leg, [3.5, 7.6, 3.5], [0.62, -0.54, -0.86]),
    ],
  }
}

// Mythic: a phoenix with a train of long feathers.
function pyrrhawk() {
  const R = ['#d92f1c', '#ea4322', '#c72618']
  const Y = '#ffd23c'
  const body = new Vox(12, 15, 15)
  body.ball(6, 8, 7.5, 5.8, 6.8, 6.8, (x, y) => R[y % 3], 2.4)
  body.dye((x, y, z) => (z > 8 && y > 2 ? (y < 6 ? '#ffd23c' : y < 9 ? '#ffb02e' : '#ff8a1e') : undefined))
  for (let y = 3; y < 11; y += 2) for (let x = 2 + (y % 4 === 1 ? 1 : 0); x < 10; x += 2) body.face(x, y, '#fff3a0') // breast feathers
  const head = new Vox(13, 12, 15)
  head.ball(6.5, 5.4, 6, 6.2, 5.3, 5.8, (x, y) => (y < 3 ? '#ffb02e' : R[y % 3]), 2.5)
  for (const x of [1, 9]) for (let i = 0; i < 3; i++) for (let y = 3; y < 9; y++) head.face(x + i, y, '#ffb02e')
  eyes(head, 1, 4, 3, 4, '#48e0ff')
  head.box(4, 3, 10, 8, 5, 12, '#ffe27a').box(5, 3, 13, 7, 4, 13, '#ffc13c').box(5, 2, 13, 7, 2, 14, '#e09a20').box(5, 1, 12, 7, 2, 12, '#e09a20')
  const crest = flames(9, 14, 15, [[4, 11, 8, 0, -4, 1.4], [4, 9, 13, 0, -7, 1.6], [2, 8, 9, -2, -6, 1.2], [6, 8, 9, 2, -6, 1.2]])
  // Feathers hang from the arm of the wing, longer toward the tip.
  const feathers = (v, x, top, len, i) => {
    for (let y = 0; y < len; y++) v.box(x, top - y, 1 - (y > len / 2 ? 1 : 0), x + (y < len - 2 ? 1 : 0), top - y, 1, y > len - 3 ? '#fff3a0' : y > len * 0.55 ? '#ffa52a' : i & 1 ? '#ff7a1e' : '#f55a1e')
  }
  const wing = new Vox(12, 17, 4)
  for (let i = 0; i < 6; i++) feathers(wing, i * 2, 14 + (i >> 2), 9 + i, i)
  for (let x = 0; x < 12; x++) wing.box(x, 12 + (x >> 2), 1, x, 14 + (x >> 2), 3, R[x % 3])
  wing.dye((x, y, z) => (z === 3 && y === 12 + (x >> 2) ? Y : undefined))
  const outer = new Vox(15, 22, 4)
  for (let i = 0; i < 7; i++) feathers(outer, i * 2, 16 + round(i * 0.7), 14 - (i > 3 ? (i - 3) * 2 : 0), i)
  for (let x = 0; x < 14; x++) outer.box(x, 15 + floor(x * 0.38), 1, x, 17 + floor(x * 0.32), x > 9 ? 2 : 3, x > 11 ? Y : R[x % 3])
  const fan = new Vox(11, 5, 11)
  for (let z = 0; z < 11; z++) { const r = 5 - (z >> 1) * 0.8; fan.box(round(5 - r), 2, z, round(5 + r), 3, z, z < 2 ? Y : R[z % 3]) }
  const train = new Vox(19, 5, 24)
  for (const [x, dx, l] of [[9, 0, 24], [7, -0.24, 20], [11, 0.24, 20]]) for (let i = 0; i < l; i++) { // three streamers with an eye at the end
    const z = 23 - i
    const cx = round(x + dx * i)
    const eye = i > l - 7
    const r = eye ? [1, 2, 3, 3, 2, 1][min(5, l - 1 - i)] : i % 5 === 4 ? 1 : 0
    train.box(cx - r, 2, z, cx + r, 2, z, eye ? '#ffa52a' : FIRE[min(2, floor(i / 7))])
    if (eye && r > 1) train.box(cx - 1, 3, z, cx + 1, 3, z, '#48e0ff').set(cx, 3, z, r > 2 ? '#173a78' : '#48e0ff')
  }
  const leg = new Vox(5, 7, 7)
  leg.box(1, 3, 1, 3, 6, 3, R[0]).box(2, 1, 2, 2, 3, 2, '#e09a20').box(1, 0, 1, 3, 0, 4, '#e09a20').set(1, 0, 5, '#3a2220').set(3, 0, 5, '#3a2220').set(2, 0, 0, '#3a2220')
  return {
    rig: 'fly', hover: 0.7, size: 0.75, color: '#ff7a1e', sparks: '#ffd23c',
    parts: [
      part('body', body, [6, 7, 7.5], [0, 1.3, 0]),
      part('head', head, [6.5, 2, 5], [0, 0.72, 0.34]),
      part('crest', crest, [4.5, 0.5, 9], [0, 0.88, 0.02], { parent: 'head', shade: [1, 1.05] }),
      ...pair('wing', wing, [0, 13, 2], [0.54, 0.42, 0]),
      part('wing2L', outer, [0, 16, 2], [1.36, 0.22, 0], { parent: 'wingL', side: 1 }),
      part('wing2R', outer, [0, 16, 2], [-1.36, 0.22, 0], { parent: 'wingR', side: -1, flip: true }),
      part('tail', fan, [5.5, 2.5, 10], [0, -0.3, -0.62]),
      part('tail2', train, [9.5, 2.5, 23], [0, 0, -0.98], { parent: 'tail', shade: [1, 1.05] }),
      ...pair('leg', leg, [2.5, 6, 2.5], [0.3, -0.66, 0.1]),
    ],
  }
}

// The boss: a giant of lava in a coat of rock. Its head is a crater, the rim is its crown.
function calderaking() {
  const K = ['#51424a', '#5d4c55', '#463840']
  const D = '#2f2429'
  const o = { unit: BU }
  const crust = (gap, cut) => (x, y, z) => (gap(x, y, z) ? FIRE[(x + y + z) % 5 === 0 ? 3 : 1] : K[(floor(x / cut) + floor(y / cut) + floor(z / cut)) % 3])
  const body = new Vox(23, 18, 15)
  body.ball(11.5, 11, 7, 11.2, 7, 6.6, crust(cracks(23, 18, 15, 17, 2), 4), 3).ball(11.5, 4, 7, 7.6, 5, 5.4, crust(cracks(23, 18, 15, 17, 2), 4), 3)
  body.dye((x, y, z) => { // the furnace in its chest
    const r = hypot(x - 11, (y - 6.5) * 1.1)
    return z > 9 && r < 4.6 ? (r < 1.8 ? '#fff3a0' : r < 3 ? '#ffd23c' : r < 3.9 ? '#ff7a1e' : D) : undefined
  })
  for (const y of [4, 6, 8]) for (let x = 7; x < 16; x++) if (x !== 11) body.face(x, y, D) // a grate of ribs
  body.box(6, 0, 11, 8, 1, 12, D).box(14, 0, 11, 16, 1, 12, D)
  const head = new Vox(19, 18, 17)
  for (let y = 0; y < 13; y++) { // a cone standing on its point
    const r = y < 3 ? 5.4 : 5.6 + (y - 3) * 0.26
    head.ball(9.5, y + 0.5, 8, r, 0.7, r * 0.86, K[(y >> 1) % 3], 3)
  }
  head.ball(9.5, 12.5, 8, 5.8, 2.2, 4.9, null, 2.6).ball(9.5, 10.5, 8, 5.8, 0.9, 4.9, '#ffa52a', 2.6).dye((x, y, z) => (y === 10 && hypot(x - 9, z - 7.5) < 3 ? '#fff3a0' : undefined))
  for (let i = 0; i < 9; i++) { // the crown
    const a = (i / 9) * 6.283
    const x = round(9 + sin(a) * 7.4)
    const z = round(7.5 + cos(a) * 6.2)
    const h = i % 3 === 0 ? 17 : 15
    head.box(x - 1, 11, max(0, z - 1), x + 1, h - 2, z + 1, K[i % 3]).box(x, h - 1, z, x, h, z, i % 3 === 0 ? '#ffd23c' : '#8a7680')
  }
  for (const [x, l] of [[4, 5], [14, 4], [9, 3]]) for (let y = 0; y < l; y++) head.face(x, 12 - y, FIRE[1]).face(x + 1, 12 - y - (y > 1 ? 1 : 0), FIRE[2]) // lava runs down its brow
  for (const s of [0, 1]) for (let i = 0; i < 4; i++) { // slanted eyes
    const x = s ? 14 - i : 4 + i
    head.face(x, 8 - (i >> 1), D, 2).face(x, 7 - (i >> 1), i ? '#fff3a0' : '#ffd23c').face(x, 6 - (i >> 1), i > 1 ? '#ffd23c' : D)
  }
  for (let x = 5; x < 14; x++) head.face(x, 2, FIRE[2]).face(x, x & 1 ? 1 : 3, x & 1 ? FIRE[3] : FIRE[1])
  const jaw = new Vox(13, 4, 9)
  jaw.box(1, 0, 0, 11, 2, 7, K[1]).box(2, 0, 8, 10, 1, 8, K[0]).box(2, 2, 1, 10, 2, 7, FIRE[1])
  for (const x of [1, 4, 8, 11]) jaw.box(x, 2, 7, x, 3, 8, '#b8a6ac')
  const smoke = new Vox(17, 16, 15)
  for (const [x, y, z, r, c] of [[8, 2, 7, 3, '#ffb060'], [9, 5, 7, 3.8, '#a08890'], [6, 8, 6, 3.6, '#8a7680'], [11, 10, 8, 4.4, '#b8a6ac'], [7, 13, 7, 3, '#cfc0c4']]) smoke.ball(x + 0.5, y + 0.5, z + 0.5, r, r * 0.8, r, c, 2.4)
  const back = new Vox(23, 14, 9) // two vents on the shoulders and rock down the spine
  for (const x of [4, 18]) {
    for (let y = 0; y < 11; y++) { const r = y < 4 ? 4 : y < 8 ? 3 : 2; back.box(max(0, x - r), y, 4 - min(4, r), min(22, x + r), y, 4 + r, K[(y >> 1) % 3]) }
    back.box(x - 1, 10, 3, x + 1, 10, 5, '#ffd23c').box(x, 5, 8, x, 9, 8, null).box(x, 5, 6, x, 9, 6, FIRE[1]).box(x + 1, 3, 7, x + 1, 6, 7, FIRE[2])
  }
  const arm = new Vox(13, 27, 13)
  arm.ball(6.5, 21.5, 6.5, 6.3, 5.4, 6.2, crust(cracks(13, 27, 13, 12, 7), 4), 3)
  for (let y = 9; y < 18; y++) arm.box(3, y, 3, 9, y, 9, FIRE[(y >> 1) % 3 ? 1 : 2])
  arm.box(2, 13, 2, 10, 15, 10, K[1])
  arm.ball(6.5, 5.5, 6.5, 6.4, 5.8, 6.4, crust(cracks(13, 12, 13, 9, 5), 4), 3.4)
  for (const x of [1, 4, 7, 10]) arm.box(x, 0, 11, x + 1, 3, 12, K[0]).box(x, 4, 11, x + 1, 4, 12, FIRE[2]) // knuckles
  const leg = new Vox(9, 10, 10)
  leg.box(1, 3, 1, 7, 9, 7, K[0]).box(0, 0, 0, 8, 3, 8, K[1]).box(1, 4, 0, 7, 5, 8, FIRE[1]).box(0, 4, 1, 8, 4, 7, FIRE[1]).box(1, 7, 7, 7, 9, 8, K[2])
  for (const x of [0, 3, 7]) leg.box(x, 0, 9, x + 1, 1, 9, '#8a7680')
  return {
    rig: 'golem', size: 0.81, color: '#ff7a1e', sparks: '#ffd23c',
    parts: [
      part('body', body, [11.5, 0, 7], [0, 2.7, 0], o),
      part('head', head, [9.5, 1, 7], [0, 4.7, 1], o),
      part('jaw', jaw, [6.5, 3, 1], [0, 0.12, 0.62], { ...o, parent: 'head' }),
      part('top', smoke, [8.5, 0, 7.5], [0, 3.5, 0.2], { ...o, parent: 'head', shade: [0.9, 1.05] }),
      part('back', back, [11.5, 0, 5], [0, 4.7, -1.2], o),
      ...pair('arm', arm, [5, 22, 6.5], [3.9, 3.9, 0.3], o),
      ...pair('leg', leg, [4.5, 9, 4.5], [1.5, 0.15, -0.2], o),
    ],
  }
}

// Secret: a centipede in armour, burning between its plates. It carries its head high.
function smouldercoil() {
  const K = ['#3b3038', '#483a44', '#30272e']
  const E = '#c9a27a'
  // One link: fire inside, a plate over it with a pale rim and a spine.
  const link = (r, d) => {
    const v = new Vox(r * 2 + 1, r + 7, d)
    v.ball(r + 0.5, 3.4, d / 2, r - 0.4, 3.4, d / 2, (x, y) => FIRE[y < 2 ? 2 : 1], 2.8)
    v.ball(r + 0.5, 2.6, d / 2 - 0.5, r + 0.5, 4.8, d / 2 - 0.4, (x, y, z) => (y < 3 ? undefined : z < 1.5 ? E : K[z >> 2]), 3)
    return v.box(r, 7, d / 2 - 2, r, 8, d / 2, K[2]).box(r, 8, max(0, d / 2 - 3), r, 9, d / 2 - 2, FIRE[2])
  }
  const neck = new Vox(13, 18, 13)
  for (let y = 0; y < 17; y++) { // rears up, plates at the back, glowing belly in front
    const z = floor(sin(y * 0.13) * 4)
    neck.box(2, y, z + 1, 10, y, z + 6, y % 4 === 3 ? FIRE[2] : K[(y >> 2) % 3]).box(3, y, z + 7, 9, y, z + 7, y % 4 === 3 ? FIRE[3] : FIRE[1])
    if (y % 4 === 1) neck.box(1, y, z + 1, 11, y + 1, z + 5, E).box(6, y + 1, max(0, z), 6, y + 2, max(0, z), FIRE[2])
  }
  const head = new Vox(17, 12, 14)
  head.ball(8.5, 5.4, 6, 8, 5.2, 6, (x, y) => K[y % 3], 2.8)
  head.box(2, 9, 1, 14, 10, 9, K[1]).box(4, 10, 2, 12, 11, 7, K[2]).box(8, 11, 2, 8, 11, 8, FIRE[2])
  eyes(head, 2, 5, 4, 3, '#ff4a1c', '#ffd23c')
  for (const x of [4, 11]) head.face(x, 6, '#2a0f10').face(x + 1, 6, '#2a0f10').face(x, 5, '#2a0f10').face(x + 1, 5, '#2a0f10')
  head.face(3, 3, FIRE[2]).face(13, 3, FIRE[2]).box(6, 1, 11, 10, 3, 11, FIRE[1])
  for (let x = 2; x < 7; x++) head.face(x, 8 - ((x - 2) >> 1), '#241c22').face(16 - x, 8 - ((x - 2) >> 1), '#241c22')
  const horn = new Vox(10, 14, 4) // feelers with an ember at the tip
  for (let i = 0; i < 14; i++) horn.box(floor((i * i) / 24), i, 1, floor((i * i) / 24) + 1, i, 2, i > 11 ? FIRE[3] : i % 3 ? K[1] : E)
  const jaw = new Vox(15, 4, 10) // pincers
  for (let z = 0; z < 10; z++) { const x = round(sin((z / 9) * 3.14 * 0.85 + 0.5) * 3.4); jaw.box(4 - x, 1, z, 5 - x + (z < 4 ? 1 : 0), 2, z, z > 7 ? '#fff3a0' : z > 5 ? FIRE[2] : E).box(9 + x - (z < 4 ? 1 : 0), 1, z, 10 + x, 2, z, z > 7 ? '#fff3a0' : z > 5 ? FIRE[2] : E) }
  const legs = new Vox(12, 9, 8) // two on each side of a link
  for (const z of [0, 5]) {
    for (let x = 0; x < 6; x++) legs.box(x, 5 + (x >> 1), z, x + 1, 6 + (x >> 1), z + 1, K[1])
    legs.box(6, 3, z, 7, 8, z + 1, E).box(7, 0, z, 8, 3, z + 1, FIRE[1]).set(8, 0, z, '#fff3a0')
  }
  const end = link(4, 8)
  const last = new Vox(11, 10, 17)
  end.each((x, y, z, on) => { if (on) last.set(x + 1, y, z + 9, end.palette[end.at(x, y, z)]) })
  for (let z = 0; z < 10; z++) { const s = round(sin((z / 10) * 2.6) * 3); last.box(4 - s, 3 + ((9 - z) >> 2), z, 4 - s, 4 + ((9 - z) >> 2), z, z < 3 ? FIRE[3] : E).box(6 + s, 3 + ((9 - z) >> 2), z, 6 + s, 4 + ((9 - z) >> 2), z, z < 3 ? FIRE[3] : E) }
  const seg = (i, r) => { const v = link(r, 8); return part(`seg${i}`, v, [r + 0.5, 3, 7], [0, i === 1 ? -0.5 : 0, i === 1 ? -0.42 : -0.76], { parent: i === 1 ? 'body' : `seg${i - 1}` }) }
  return {
    rig: 'serpent', wind: 0.36, size: 0.72, color: '#ff7a1e', sparks: '#ffd23c',
    parts: [
      part('body', neck, [6.5, 8, 4], [0, 1.2, 0.7]),
      part('head', head, [8.5, 4, 4], [0, 1.14, 0.42]),
      ...pair('horn', horn, [0.5, 0, 2], [0.36, 0.72, 0.1], { parent: 'head' }),
      part('jaw', jaw, [7.5, 1.5, 1], [0, -0.3, 0.62], { parent: 'head' }),
      seg(1, 6), seg(2, 6), seg(3, 5),
      part('seg4', last, [5.5, 3, 16], [0, 0, -0.76], { parent: 'seg3' }),
      ...['A', 'B', 'C'].flatMap((k, i) => pair(`leg${k}`, legs, [0, 6, 4], [0.52 - (i > 1 ? 0.1 : 0), -0.02, -0.4], { parent: `seg${i + 1}` })),
    ],
  }
}

// Eternal: a crystal heart that never goes out, held by broken rock, with stones circling it.
function emberheart() {
  const K = ['#4a3c44', '#574751', '#3d3138']
  const heart = new Vox(23, 21, 13)
  heart.each((x, y, z) => {
    const px = ((x - 11) / 11) * 1.22
    const py = ((y - 9.4) / 10.4) * 1.18
    const pz = (z - 6) / 6.2
    const f = (px * px + py * py - 1) ** 3 - px * px * py ** 3
    if (f > -0.9 * pz * pz * (0.5 + 0.5 * abs(pz))) return undefined
    // Cut like a gem: flat tones around a bright middle.
    const facet = floor(((atan2(px, py) + 3.142) / 6.284) * 9.99)
    return abs(px) + abs(py) < 0.6 ? '#ffa52a' : ['#ff4a2a', '#ff6f2a', '#e02a40', '#ff8f3a', '#f23a34'][facet % 5]
  })
  heart.dye((x, y, z) => (abs(x - 5 - (y - 14) * 0.4) < 1 && y > 12 && y < 18 && z > 6 ? '#ffe9c0' : undefined)) // a gleam
  eyes(heart, 6, 7, 4, 5, '#ff8a2e', '#3a0f1c')
  heart.face(10, 6, '#3a0f1c').face(11, 5, '#3a0f1c').face(12, 6, '#3a0f1c').face(5, 6, '#ff9fa0').face(17, 6, '#ff9fa0')
  const fire = flames(17, 17, 11, [[8, 4, 17, 2, -1, 1.9], [6, 4, 10, -4, 0, 1.3], [10, 4, 11, 4, 0, 1.3], [8, 6, 9, -1, 1, 1.4]])
  // Rock that broke open like a shell: jagged below and behind.
  const cradle = new Vox(27, 20, 17)
  cradle.each((x, y, z) => {
    const a = atan2(x - 13, z - 8)
    const r = hypot((x - 13) / 12.6, (z - 8) / 8)
    const low = 0.25 + y * 0.062
    const edge = abs(a) > 1.5 ? 11 : 3
    return y < edge && r < min(1, low + 0.1) && (r > low - 0.16 || y < 2) ? (y > edge - 2 ? FIRE[2] : K[y >> 2]) : undefined
  })
  const shards = new Vox(27, 24, 5) // crystals fanned out behind
  for (const [a, l] of [[-1.15, 12], [-0.7, 15], [0.7, 15], [1.15, 12], [-0.25, 12], [0.25, 12]]) for (let r = 5; r < l; r += 0.5) {
    const w = r > l - 3 ? 0 : 1
    shards.box(round(13 + sin(a) * r) - w, round(6 + cos(a) * r), 2 - w, round(13 + sin(a) * r) + w, round(6 + cos(a) * r), 2 + w, r > l - 3 ? '#fff3a0' : a < 0 ? '#ff8a2e' : '#ffa52a')
  }
  const stone = (s) => {
    const v = new Vox(6, 6, 6)
    v.ball(3, 3, 3, 2.9, s ? 2.9 : 2.2, 2.6, K[s], 2.6)
    return v.dye((x, y, z) => ((x + y * 2 + z + s) % 17 === 0 ? FIRE[2] : undefined))
  }
  const orbs = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * 6.283
    return part(`orb${i}`, stone(i & 1), [3, 3, 3], [sin(a) * 1.7, i & 1 ? -0.62 : -0.88, cos(a) * 1.7], { unit: U * (i % 3 ? 0.85 : 1.1) })
  })
  return {
    rig: 'float', hover: 0.5, pulse: true, orbit: 0.9, size: 0.79, color: '#ff5a2a', sparks: '#ffd23c',
    parts: [
      part('body', heart, [11.5, 8, 6.5], [0, 1.25, 0], { shade: [0.92, 1.08] }),
      part('top', fire, [8.5, 1, 5.5], [0, 1.02, -0.1], { shade: [1.05, 1] }),
      part('cradle', cradle, [13.5, 8, 8.5], [0, -0.26, -0.12]),
      part('shards', shards, [13.5, 8, 2.5], [0, 0.1, -0.62], { shade: [1, 1.05] }),
      ...orbs,
    ],
  }
}

export default { ashling, magmite, obsidrake, basaltusk, pyrrhawk, calderaking, smouldercoil, emberheart }
