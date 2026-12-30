// Zone 3: the Peaks.
import { BU, Vox, eyes, pair, part } from '../kit.js'

// Drags a square brush through the grid: fn(t) gives [x, y, z, half width, colour] for t = 0..1.
function trace(v, n, fn) {
  for (let i = 0; i <= n; i++) {
    const [x, y, z, r, c] = fn(i / n)
    v.box(Math.round(x - r), Math.round(y - r), Math.round(z - r), Math.round(x + r), Math.round(y + r), Math.round(z + r), c)
  }
  return v
}
const ICE = ['#2f8fe0', '#4fb0f2', '#86d4ff', '#c8f0ff', '#ffffff']
const iceAt = (t) => ICE[Math.max(0, Math.min(4, Math.floor(t * 5)))]
// A pointed crystal standing on (x, z), leaning by (lx, lz) cells per layer; one edge catches light.
function shard(v, x, y, z, r, h, lx = 0, lz = 0) {
  for (let i = 0; i < h; i++) {
    const k = i < h * 0.45 ? r : Math.max(0, r * (1 - (i - h * 0.45) / (h * 0.55)))
    const cx = x + lx * i
    const cz = z + lz * i
    const x1 = Math.round(cx + k)
    const z1 = Math.round(cz + k)
    v.box(Math.round(cx - k), y + i, Math.round(cz - k), x1, y + i, z1, iceAt(i / h))
    v.set(x1, y + i, z1, i / h > 0.6 ? '#ffffff' : '#c8f0ff')
  }
  return v
}

// A fat penguin chick, dressed for the weather.
function snowpip() {
  const N = ['#3c5a92', '#456599', '#365288']
  const R = '#e8433f'
  const body = new Vox(20, 17, 20)
  body.ball(10, 7.6, 9, 8.8, 7.9, 7.9, (x, y) => N[y % 3], 2.4)
  body.dye((x, y, z) => {
    const belly = ((x - 9.5) / 6.6) ** 2 + ((y - 3) / 4.6) ** 2 < 1
    const mask = Math.hypot(Math.abs(x - 9.5) - 3.2, y - 10.6) < 3.7
    return z > 9 && (belly || mask) ? (belly && y < 2 ? '#dfeaf6' : '#ffffff') : undefined
  })
  eyes(body, 5, 9, 3, 4, '#3f9be0')
  for (const x of [3, 15]) body.face(x, 8, '#ffb3c0').face(x + 1, 8, '#ffb3c0')
  body.box(8, 8, 16, 11, 9, 18, '#ffa52e').box(8, 8, 17, 11, 8, 18, '#e8841c').box(9, 9, 19, 10, 9, 19, '#ffa52e')
  // The scarf goes all the way round, its end hangs in front.
  body.each((x, y, z) => {
    if (y < 5 || y > 7) return undefined
    const d = ((x - 9.5) / 9.3) ** 2 + ((z - 8.5) / 8.6) ** 2
    return d < 1 && d > 0.6 ? (Math.floor(Math.atan2(x - 9.5, z - 8.5) * 3.2 + 20) % 3 === 0 ? '#ffffff' : y === 6 ? '#f2605a' : R) : undefined
  })
  body.box(13, 1, 16, 15, 6, 17, R).box(13, 3, 16, 15, 3, 17, '#ffffff').box(13, 0, 17, 13, 0, 17, '#ffffff').box(15, 0, 17, 15, 0, 17, '#ffffff')
  const hat = new Vox(15, 13, 15)
  hat.ball(7.5, 2, 7.5, 6.4, 6.6, 6.4, (x, y) => (y === 4 ? '#ffffff' : y === 5 ? '#4fb0f2' : R), 2.3)
  hat.ball(7.5, 1.2, 7.5, 7.4, 1.5, 7.4, (x, y, z) => ((x + z) & 1 ? '#ffffff' : '#dfe9f4'), 2.6)
  hat.ball(7.5, 10, 7.5, 2.7, 2.7, 2.7, (x, y, z) => ((x + y + z) % 3 ? '#ffffff' : '#cfe2f5'), 2.4)
  const wing = new Vox(3, 9, 6)
  wing.ball(1.2, 4.5, 3, 1.5, 4.6, 2.9, (x, y) => N[y % 3], 2.4).dye((x, y) => (x === 0 ? '#ffffff' : y === 0 ? '#2c4474' : undefined))
  const foot = new Vox(6, 3, 8)
  foot.box(1, 1, 0, 4, 2, 4, '#ffa52e').box(0, 0, 1, 5, 0, 6, '#ffa52e').box(0, 0, 7, 0, 0, 7, '#e8841c').box(2, 0, 7, 3, 0, 7, '#e8841c').box(5, 0, 7, 5, 0, 7, '#e8841c')
  const tail = new Vox(5, 3, 4)
  tail.box(0, 0, 1, 4, 1, 3, N[2]).box(1, 1, 0, 3, 2, 2, N[0])
  return {
    rig: 'hop', size: 0.96, color: '#f2605a',
    parts: [
      part('body', body, [10, 0, 9], [0, 0.22, 0]),
      part('top', hat, [7.5, 0, 7.5], [0.05, 1.54, -0.04]),
      part('tail', tail, [2.5, 1, 4], [0, 0.3, -0.86]),
      ...pair('arm', wing, [0, 8, 3], [0.98, 1.02, 0]),
      ...pair('leg', foot, [3, 3, 3], [0.42, 0.12, 0.2]),
    ],
  }
}

// A hare, all legs, with ears of clear ice as long as itself.
function frosthare() {
  const W = ['#ffffff', '#eef6fd']
  const B = '#a9cdec'
  const body = new Vox(12, 12, 18)
  body.ball(6, 5.4, 8, 4.8, 4.6, 7.8, (x, y) => (y > 7 ? B : W[y & 1]), 2.5)
  body.ball(6, 6.6, 5, 5.5, 5.3, 4.9, (x, y) => (y > 9 ? B : W[y & 1]), 2.4) // high haunches
  body.ball(6, 5.6, 14.4, 3.8, 4.8, 3.2, '#ffffff', 2.4)
  for (const [x, z] of [[4, 3], [7, 5], [5, 8], [7, 1], [4, 11]]) body.dye((a, y, c) => (y > 7 && a >= x && a < x + 2 && c === z ? '#dff0ff' : undefined))
  const head = new Vox(13, 12, 13)
  head.ball(6.5, 6, 5.5, 5.8, 5.2, 5.3, (x, y) => (y > 8 ? B : W[y & 1]), 2.6)
  head.box(4, 2, 9, 8, 5, 11, '#ffffff').box(6, 5, 11, 6, 5, 12, '#4fb0f2').box(5, 5, 11, 7, 5, 11, '#4fb0f2').box(6, 1, 11, 6, 2, 11, '#c8f0ff').box(6, 3, 11, 6, 3, 11, '#5c7fa8')
  eyes(head, 1, 5, 3, 4, '#38c8ff')
  head.box(1, 9, 8, 3, 9, 10, '#6d95c0').box(9, 9, 8, 11, 9, 10, '#6d95c0')
  head.box(0, 3, 5, 1, 5, 7, '#ffffff').box(11, 3, 5, 12, 5, 7, '#ffffff')
  const ear = new Vox(9, 21, 5)
  shard(ear, 3, 0, 2, 1.6, 20, 0.06)
  shard(ear, 6, 5, 2, 1, 9, 0.12)
  shard(ear, 1, 3, 2, 0.6, 8, -0.05)
  const front = new Vox(3, 10, 4)
  front.box(0, 2, 0, 2, 9, 2, W[1]).box(0, 0, 0, 2, 1, 3, '#ffffff').box(0, 2, 0, 2, 2, 2, B)
  const back = new Vox(5, 10, 10)
  back.ball(2.5, 6.5, 4, 2.6, 3.6, 3.9, W[1], 2.5).box(1, 2, 0, 3, 4, 3, W[1]).box(0, 0, 1, 4, 1, 9, '#ffffff').box(0, 0, 9, 4, 0, 9, B)
  const tail = new Vox(6, 6, 6)
  tail.ball(3, 3, 3, 2.9, 2.9, 2.9, (x, y, z) => ((x + y + z) % 4 ? '#ffffff' : '#cfe6fa'))
  return {
    rig: 'quad', size: 0.67, color: '#86d4ff', sparks: '#c8f0ff',
    parts: [
      part('body', body, [6, 5, 9], [0, 1.24, 0]),
      part('head', head, [6.5, 4, 3], [0, 0.56, 0.74]),
      ...pair('ear', ear, [3, 0, 2], [0.3, 0.74, 0.12], { parent: 'head' }),
      part('tail', tail, [3, 1, 4], [0, 0.42, -0.98]),
      ...pair('legF', front, [1.5, 9.5, 1.5], [0.3, -0.24, 0.62]),
      ...pair('legB', back, [2, 8, 4], [0.52, -0.32, -0.42]),
    ],
  }
}

// A ram under a coat of ice-hung wool, with two great curls of blue ice.
function glacram() {
  const W = ['#e9e4f2', '#f7f4fb', '#d8d2e6']
  const F = ['#4a4560', '#554f6e']
  const body = new Vox(20, 17, 24)
  body.ball(10, 10, 12, 8.8, 6.8, 11.4, (x, y, z) => W[(Math.floor(x / 2) + Math.floor(y / 2) + Math.floor(z / 2)) % 3], 2.6)
  // Locks of wool hang to the knees, some end in ice.
  for (let z = 2; z < 22; z += 2) for (const s of [0, 1]) {
    const n = (z * 7 + s * 3) % 5
    const x = z < 4 || z > 19 ? 3 : 1
    const a = s ? 18 - x : x
    body.box(a, 1 + n, z, a + 1, 9, z + 1, W[(z >> 1) % 3])
    if (n < 2) body.box(a + s, n, z, a + s, n + 1, z, ICE[3])
  }
  for (let x = 4; x < 16; x += 2) body.box(x, 2 + (x % 5), 21, x + 1, 9, 22, W[(x >> 1) % 3])
  shard(body, 10, 13, 6, 1, 4)
  const head = new Vox(13, 14, 16)
  head.ball(6.5, 7, 5, 4.8, 5, 5, F[0], 2.6).box(3, 3, 8, 9, 7, 12, F[1]).box(4, 2, 12, 8, 6, 14, F[0]).box(4, 5, 14, 5, 5, 14, '#201d2e').box(7, 5, 14, 8, 5, 14, '#201d2e').box(4, 3, 14, 8, 3, 14, '#201d2e')
  head.ball(6.5, 11, 5, 4.6, 2.8, 4.6, (x, y, z) => W[(x + z) % 3], 2.4).box(5, 9, 9, 7, 10, 10, W[1])
  for (const x of [1, 9]) head.box(x, 6, 8, x + 2, 8, 9, '#17171f').box(x, 6, 9, x + 2, 7, 9, '#4fd0ff').set(x + 1, 6, 9, '#17171f').set(x + 1, 7, 9, '#17171f').set(x + 1, 8, 9, '#ffffff').box(x, 9, 8, x + 2, 9, 10, W[0])
  head.box(5, 0, 9, 7, 2, 11, W[0]).box(6, 0, 10, 6, 0, 10, ICE[3]) // beard
  const horn = new Vox(8, 21, 21)
  trace(horn, 110, (t) => {
    const a = t * 8.4 - 0.5
    const r = 8.4 - t * 6.2
    return [1.2 + t * 4.6, 10 + Math.cos(a) * r, 10 - Math.sin(a) * r, 1.2 - t * 0.5, Math.floor(t * 18) % 3 === 0 ? '#1f6fc4' : iceAt(0.15 + t * 0.85)]
  })
  const ear = new Vox(6, 3, 3)
  ear.box(0, 1, 0, 4, 2, 2, F[0]).box(5, 0, 1, 5, 1, 1, F[0]).box(1, 1, 2, 4, 1, 2, '#c98aa0')
  const leg = new Vox(5, 9, 5)
  leg.box(1, 2, 1, 3, 8, 3, F[0]).box(0, 5, 0, 4, 8, 4, W[0]).box(0, 0, 0, 4, 1, 4, ICE[1]).box(0, 2, 0, 4, 2, 4, ICE[3])
  const tail = new Vox(5, 6, 4)
  tail.ball(2.5, 3, 2, 2.4, 2.9, 1.9, W[1])
  return {
    rig: 'quad', size: 0.88, heavy: true, color: '#4fb0f2', sparks: '#c8f0ff',
    parts: [
      part('body', body, [10, 8, 12], [0, 1.42, 0]),
      part('head', head, [6.5, 6, 3], [0, 0.28, 1.28]),
      ...pair('curl', horn, [0, 17, 10], [0.46, 0.74, 0.1], { parent: 'head' }),
      ...pair('ear', ear, [0, 1.5, 1], [0.5, 0.1, 0.42], { parent: 'head' }),
      part('tail', tail, [2.5, 1, 3], [0, 0.4, -1.3]),
      ...pair('legF', leg, [2.5, 8.4, 2.5], [0.56, -0.46, 0.8]),
      ...pair('legB', leg, [2.5, 8.4, 2.5], [0.56, -0.46, -0.82]),
    ],
  }
}

// A snowball of an owl, with brows of icicles that make it look very stern.
function sleetowl() {
  const W = ['#ffffff', '#eef4fb']
  const G = '#8fa9c8'
  const body = new Vox(17, 15, 15)
  body.ball(8.5, 7.4, 7.5, 8, 7.4, 7, (x, y) => W[y & 1], 2.3)
  body.dye((x, y, z) => (z < 10 && (x * 3 + y * 5 + z * 2) % 9 === 0 ? G : z > 9 && y < 10 && y % 3 === 1 && (x + (y % 2) * 2) % 4 === 0 ? '#a9c2de' : undefined))
  const head = new Vox(18, 13, 15)
  head.ball(9, 6, 7, 8.4, 5.9, 6.6, (x, y) => W[y & 1], 2.4)
  head.dye((x, y, z) => (z < 9 && (x * 3 + y * 4 + z) % 8 === 0 ? G : undefined))
  // The facial disc: two rings around great amber eyes.
  for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) {
    const d = Math.hypot(x - 4.8, y - 5.6)
    const c = d < 1.5 ? '#17171f' : d < 2.9 ? '#ffb52e' : d < 4 ? '#ffffff' : d < 4.8 ? G : null
    if (c) head.face(x, y, c).face(17 - x, y, c)
  }
  head.face(5, 6, '#ffffff').face(12, 6, '#ffffff')
  head.box(8, 3, 13, 9, 5, 14, '#5a6a86').box(8, 2, 14, 9, 3, 14, '#3f4c66')
  const brow = new Vox(13, 9, 4)
  trace(brow, 24, (t) => [t * 10 + 1, 1 + t * t * 6, 1.5, t < 0.6 ? 1 : 0, iceAt(0.3 + t * 0.7)])
  for (const [x, y] of [[4, 1], [7, 3], [9, 4]]) brow.box(x, Math.max(0, y - 1), 1, x, y + 1, 2, ICE[1])
  const wing = new Vox(10, 3, 12)
  for (let x = 0; x < 10; x++) wing.box(x, 1, x < 2 ? 3 : 0, x, x < 8 ? 2 : 1, 11, x % 3 === 2 ? '#cfdff0' : W[0])
  wing.dye((x, y, z) => (z < 3 ? (x % 3 === 2 ? G : '#dce8f5') : z === 6 && x % 2 ? G : undefined))
  const tip = new Vox(11, 2, 12)
  for (let x = 0; x < 11; x++) tip.box(x, 0, Math.floor(x * 0.5) + (x % 3 === 2 ? 2 : 0), x, 0, 11 - Math.floor(x * 0.35), x % 3 === 2 ? G : x > 7 ? ICE[2] : W[0])
  tip.box(0, 1, 9, 7, 1, 10, W[1])
  const tail = new Vox(11, 2, 8)
  for (let x = 0; x < 11; x++) tail.box(x, 0, Math.abs(x - 5) >> 1, x, 1, 7, x & 1 ? '#dce8f5' : W[0])
  tail.dye((x, y, z) => (z === 2 ? G : undefined))
  const leg = new Vox(5, 5, 6)
  leg.box(1, 2, 0, 3, 4, 3, W[1]).box(0, 1, 1, 4, 1, 4, '#5a6a86').box(0, 0, 4, 0, 0, 5, '#2f3950').box(2, 0, 4, 2, 0, 5, '#2f3950').box(4, 0, 4, 4, 0, 5, '#2f3950').box(2, 0, 0, 2, 0, 1, '#2f3950')
  const outer = (name, side) => part(name, tip, [0, 0.5, 6], [side * 1.08, 0.08, 0], { parent: side > 0 ? 'wingL' : 'wingR', side, flip: side < 0 })
  return {
    rig: 'fly', hover: 0.75, size: 0.9, color: '#ffb52e', sparks: '#ffffff',
    parts: [
      part('body', body, [8.5, 6, 7.5], [0, 0.95, 0]),
      part('head', head, [9, 1, 7], [0, 0.72, 0.14]),
      ...pair('brow', brow, [0, 1, 1], [0.08, 0.8, 0.7], { parent: 'head' }),
      ...pair('wing', wing, [0, 1.5, 6], [0.82, 0.24, -0.05]),
      outer('wing2L', 1),
      outer('wing2R', -1),
      part('tail', tail, [5.5, 1, 7], [0, -0.32, -0.62]),
      ...pair('leg', leg, [2.5, 5, 2.5], [0.34, -0.6, 0.12]),
    ],
  }
}

// A small mammoth that has walked so long through the snow that an iceberg sits on it.
function tuskberg() {
  const F = ['#7a4a3a', '#87543f', '#6c4033']
  const body = new Vox(21, 17, 25)
  body.ball(10.5, 9.5, 12.5, 9.6, 7.2, 11.8, (x, y) => F[y % 3], 2.8)
  for (let i = 0; i < 24; i += 2) { // a shaggy hem
    const n = (i * 5) % 4
    body.box(1, 1 + n, i, 2, 8, i + 1, F[(i >> 1) % 3]).box(18, 1 + n, i, 19, 8, i + 1, F[(i >> 1) % 3])
    if (i > 3 && i < 18) body.box(i, 2 + n, 1, i + 1, 8, 1, F[(i >> 1) % 3])
  }
  body.each((x, y, z, on) => (on && y < 9 && (z < 1 || z > 23 || ((z < 3 || z > 21) && (x < 3 || x > 17))) ? null : undefined))
  // The iceberg: blue foot, white crown, one sheer side.
  const berg = new Vox(21, 17, 22)
  berg.ball(10.5, 0, 11, 9.8, 4.6, 10.4, (x, y) => (y < 2 ? '#3f9fe8' : '#63bcf5'), 3)
  const peak = (cx, cz, r, h) => {
    for (let y = 1; y < h; y++) {
      const k = r * (1 - y / h) + 0.6
      const s = (y >> 1) & 1 ? 0.5 : 0
      berg.box(Math.round(cx - k + s), y, Math.round(cz - k), Math.round(cx + k), y, Math.round(cz + k - s), y > h * 0.62 ? '#ffffff' : y > h * 0.42 ? '#c8f0ff' : y & 2 ? '#86d4ff' : '#6cc4fa')
    }
  }
  peak(8, 14, 6.4, 17)
  peak(14, 8, 5, 13)
  peak(5, 5, 4.4, 8)
  peak(15, 17, 4, 9)
  const head = new Vox(17, 17, 14)
  head.ball(8.5, 8, 6, 7.8, 6.6, 5.9, (x, y) => F[(y + 1) % 3], 2.7).ball(8.5, 13, 5, 5, 3.6, 4.4, (x, y) => F[y % 3], 2.4)
  eyes(head, 1, 7, 3, 3, '#6cc4fa')
  head.box(6, 13, 8, 10, 14, 9, F[2]).box(5, 11, 10, 7, 12, 11, F[2]).box(9, 11, 10, 11, 12, 11, F[0]).box(6, 15, 3, 10, 16, 7, '#ffffff').box(7, 3, 10, 9, 5, 12, F[1])
  head.box(1, 10, 9, 4, 10, 10, F[2]).box(12, 10, 9, 15, 10, 10, F[2])
  const trunk = new Vox(5, 10, 5)
  for (let y = 0; y < 10; y++) trunk.box(y < 4 ? 1 : 0, y, 0, y < 4 ? 3 : 4, y, y < 4 ? 3 : 4, y % 3 === 0 ? F[2] : F[1])
  const tip = new Vox(3, 7, 8)
  trace(tip, 16, (t) => [1, 5 - Math.sin(t * 2.6) * 4.4, 1 + t * 5, 1, Math.floor(t * 9) % 3 === 0 ? F[2] : F[1]]).box(0, 2, 7, 2, 4, 7, '#d99a86')
  const tusk = new Vox(6, 12, 15)
  trace(tusk, 40, (t) => [1 + Math.sin(t * 2.6) * 3.4, 9 - Math.sin(t * 2.5) * 7.4 + t * 5, 1 + t * 12, t < 0.84 ? 1 : 0.5, t > 0.8 ? '#ffffff' : t < 0.12 ? '#e0c9a4' : '#fff4dc'])
  const ear = new Vox(8, 11, 3)
  ear.ball(3.4, 6, 1.5, 3.6, 4.9, 1.4, F[0], 2.4).box(2, 3, 2, 4, 8, 2, '#c98a78').box(3, 0, 1, 4, 1, 1, F[2])
  const leg = new Vox(7, 9, 7)
  leg.box(0, 1, 0, 6, 8, 6, F[2]).box(0, 0, 0, 6, 1, 6, '#5a352b')
  for (const x of [0, 2, 4, 6]) leg.box(x, 0, 6, x, 1, 6, '#fff4dc')
  for (const [x, y] of [[0, 4], [3, 3], [6, 4]]) leg.box(x, y, 6, x, 6, 6, F[1])
  const tail = new Vox(3, 8, 3)
  tail.box(1, 0, 1, 1, 5, 1, F[2]).box(0, 5, 0, 2, 7, 2, '#4a2b24')
  return {
    rig: 'quad', size: 0.75, heavy: true, color: '#6cc4fa', sparks: '#ffffff',
    parts: [
      part('body', body, [10.5, 8, 12.5], [0, 1.55, 0]),
      part('top', berg, [10.5, 0, 11], [0, 0.78, -0.18]),
      part('head', head, [8.5, 7, 2], [0, 0.42, 1.28]),
      ...pair('ear', ear, [0, 9, 1.5], [0.78, 0.36, 0.3], { parent: 'head' }),
      ...pair('tusk', tusk, [1, 9, 1], [0.44, -0.3, 0.92], { parent: 'head' }),
      part('tail2', trunk, [2.5, 9, 2.5], [0, -0.16, 1.22], { parent: 'head' }),
      part('tail3', tip, [1.5, 5.5, 1.5], [0, -0.92, 0], { parent: 'tail2' }),
      part('tail', tail, [1.5, 0, 1.5], [0, 0.3, -1.34]),
      ...pair('legF', leg, [3.5, 8.4, 3.5], [0.66, -0.6, 0.86]),
      ...pair('legB', leg, [3.5, 8.4, 3.5], [0.66, -0.6, -0.86]),
    ],
  }
}

// Legendary: a tall midnight elk; the northern lights live in its antlers and mane.
function aurorelk() {
  const N = ['#2b3c78', '#334788', '#26356c']
  const P = '#dbe9ff'
  const A = ['#2fe8a0', '#43f0c4', '#4fd8ff', '#7a9bff', '#b57bff', '#ff8fe4']
  const glow = (t) => A[Math.max(0, Math.min(5, Math.floor(t * 6)))]
  const body = new Vox(12, 13, 20)
  body.ball(6, 6, 9.5, 5, 4.8, 9, (x, y) => N[y % 3], 2.7).ball(6, 6.4, 15, 5.6, 5.8, 4.6, (x, y) => N[y % 3], 2.5)
  body.dye((x, y, z) => (z < 3 && y > 3 ? P : y < 3 ? P : (x * 5 + y * 7 + z * 3) % 23 === 0 ? '#9fd8ff' : undefined))
  const neck = new Vox(9, 16, 12)
  for (let y = 0; y < 16; y++) {
    const z = Math.floor(y * 0.32)
    const w = y < 5 ? 0 : 1
    neck.box(1 + w, y, z + 1, 7 - w, y, z + 6, N[y % 3])
    if (y < 13) neck.box(2 + w - (y & 1), y, z + 6, 6 - w + (y & 1), y, z + 7, P) // the pale throat
    neck.box(3, y, Math.max(0, z - (y % 3 === 0 ? 1 : 0)), 5, y, z + 1, glow(1 - y / 16)) // a mane of light
  }
  const head = new Vox(10, 10, 15)
  head.ball(5, 5.4, 4.5, 4.7, 4.2, 4.4, (x, y) => N[y % 3], 2.7).box(2, 2, 7, 7, 5, 12, N[1]).box(2, 2, 11, 7, 4, 13, P).box(3, 4, 13, 6, 5, 14, '#17171f').box(3, 2, 13, 6, 2, 13, '#5c74ab')
  for (const x of [0, 8]) head.box(x, 5, 6, x + 1, 7, 8, '#17171f').box(x, 5, 8, x + 1, 5, 8, '#43f0c4').set(x + (x ? 0 : 1), 7, 8, '#ffffff')
  head.box(4, 6, 9, 5, 9, 9, '#43f0c4').box(3, 7, 9, 6, 7, 9, '#4fd8ff')
  const antler = new Vox(16, 21, 11)
  const beam = (n, r, fn) => trace(antler, n, (t) => {
    const [x, y, z] = fn(t)
    return [x, y, z, t < 0.75 ? r : 0, glow(y / 20)]
  })
  beam(40, 0.6, (t) => [1 + Math.sin(t * 2.1) * 10, t * 19, 5 - Math.sin(t * 3) * 3]) // the main beam: out, then up
  beam(12, 0.5, (t) => [4 + t * 2, 3 + t * 5, 4 + t * 6])
  beam(14, 0.5, (t) => [8 + t * 5, 6 + t * 7, 3 + t * 2])
  beam(14, 0.5, (t) => [10 + t * 5, 11 + t * 6, 3])
  beam(12, 0.5, (t) => [10 - t * 4, 12 + t * 7, 3 + t * 2])
  const ear = new Vox(6, 3, 3)
  ear.box(0, 0, 0, 3, 2, 2, N[0]).box(4, 1, 1, 5, 1, 1, N[0]).box(1, 1, 2, 3, 1, 2, '#ffb0dc')
  const leg = new Vox(4, 15, 4)
  leg.box(0, 9, 0, 3, 14, 3, N[0]).box(1, 2, 1, 2, 9, 2, N[1]).box(0, 3, 0, 3, 5, 3, P).box(0, 0, 0, 3, 1, 3, '#43f0c4')
  const tail = new Vox(5, 8, 4)
  tail.ball(2.5, 3.6, 2, 2.2, 3.8, 1.8, (x, y) => (y > 4 ? glow(y / 9) : P))
  return {
    rig: 'quad', size: 0.49, color: '#43f0c4', sparks: '#8ff8e0',
    parts: [
      part('body', body, [6, 5, 10], [0, 2.02, 0]),
      part('neck', neck, [4.5, 1, 4], [0, 0.18, 0.76]),
      part('head', head, [5, 4, 3], [0, 1.94, 1.28]),
      ...pair('horn', antler, [1, 0, 5], [0.16, 0.5, 0.06], { parent: 'head' }),
      ...pair('ear', ear, [0, 1.5, 1.5], [0.46, 0.34, -0.04], { parent: 'head' }),
      part('tail', tail, [2.5, 0.5, 2], [0, 0.42, -1.06]),
      ...pair('legF', leg, [2, 14.4, 2], [0.4, -0.38, 0.68]),
      ...pair('legB', leg, [2, 14.4, 2], [0.38, -0.38, -0.78]),
    ],
  }
}

// Mythic: a dragon made of ice plates that swims through the cold air behind its frill.
function cryowyrm() {
  const D = ['#2f6fd6', '#3b80e2', '#2862c4']
  const L = '#e6fbff'
  // One link of the chain: dark scales, pale belly, a plate of ice on top and a rim of frost.
  const link = (r, h) => {
    const n = Math.round(r * 2) + 3
    const v = new Vox(n, n + h, 10)
    v.ball(n / 2, n / 2, 5, r + 0.5, r + 0.5, 4.9, (x, y, z) => (y < n * 0.3 ? L : z === 4 ? '#86d4ff' : D[y > n * 0.6 ? 1 : 0]), 2.8)
    const mid = Math.floor(n / 2)
    for (let i = 0; i < h; i++) v.box(mid, n - 2 + i, 1, mid, n - 2 + i, Math.max(1, 7 - i), ICE[i < 2 ? 2 : 4])
    return v
  }
  const body = new Vox(11, 20, 15)
  trace(body, 40, (t) => [5, 4 + t * 12, 3 + Math.sin(t * 1.5) * 7, 3.4 - t * 0.6, D[Math.floor(t * 16) % 3]])
  body.dye((x, y, z) => (z > 5 + y * 0.42 ? (y & 1 ? L : '#bfe9ff') : undefined))
  for (let y = 7; y < 18; y += 3) body.box(5, y, Math.max(0, Math.round(y * 0.45) - 5), 5, y + 2, Math.round(y * 0.45) - 1, ICE[3])
  const head = new Vox(13, 13, 19)
  head.ball(6.5, 6, 6, 6, 5, 5.6, (x, y) => D[y % 3], 2.7).box(3, 4, 10, 9, 7, 16, D[1]).box(3, 4, 16, 9, 6, 17, D[0]).box(4, 7, 16, 4, 7, 17, '#17305c').box(8, 7, 16, 8, 7, 17, '#17305c').box(3, 3, 10, 9, 3, 16, L)
  for (const x of [3, 9]) for (const z of [12, 15]) head.box(x, 1, z, x, 3, z, '#ffffff')
  for (const x of [1, 9]) head.box(x, 6, 9, x + 2, 9, 11, '#17171f').box(x, 6, 11, x + 2, 7, 11, '#ffd84a').set(x + 1, 9, 11, '#ffffff').box(x, 10, 8, x + 2, 10, 12, '#86d4ff')
  head.box(6, 8, 11, 6, 9, 15, ICE[3]).box(6, 11, 4, 6, 12, 9, ICE[3])
  const jaw = new Vox(7, 3, 11)
  jaw.box(0, 0, 0, 6, 1, 9, L).box(1, 1, 3, 5, 1, 9, '#5f7fd8').box(0, 1, 9, 0, 2, 9, '#ffffff').box(6, 1, 9, 6, 2, 9, '#ffffff').box(2, 0, 10, 4, 0, 10, '#86d4ff')
  // The frill: spikes of ice with a thin sheet between them.
  const frill = new Vox(29, 21, 3)
  for (let i = 0; i <= 48; i++) {
    const a = -1.95 + (i / 48) * 3.9
    const spike = i % 8 === 0
    for (let r = 4; r < (spike ? 14 : 9.5); r += 0.5) {
      const x = Math.round(14 + Math.sin(a) * r)
      const y = Math.round(7 + Math.cos(a) * r)
      if (spike) frill.box(x, y, 1, x + (r < 9 ? 1 : 0), y, 2, iceAt(r < 9 ? 0.5 : 0.9))
      else if (!frill.at(x, y, 1)) frill.set(x, y, 1, r > 8 ? '#e6fbff' : i % 8 < 4 ? '#7a6cf0' : '#5a8cf5')
    }
  }
  const fin = new Vox(13, 2, 12)
  for (let x = 0; x < 13; x++) fin.box(x, 0, (x >> 2) * 3 - (x % 4 === 3 ? 2 : 0), x, 0, 11 - (x >> 2), x % 4 === 3 ? '#c8f0ff' : x < 7 ? '#5a8cf5' : '#7a6cf0')
  fin.box(0, 1, 9, 10, 1, 10, '#86d4ff')
  const links = [[3.4, 5], [3.4, 6], [3.2, 5], [3, 5], [2.6, 4], [2.2, 4], [1.7, 3]]
  let last = 'body'
  const segs = links.map(([r, h], i) => {
    const n = Math.round(r * 2) + 3
    const p = part(`seg${i + 1}`, link(r, h), [n / 2, n / 2, 8.4], i ? [0, 0, -0.82] : [0, 0, -0.18], { parent: last })
    last = p.name
    return p
  })
  const tip = new Vox(11, 11, 12)
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) trace(tip, 14, (t) => [5 + dx * t * 4.4, 5 + dy * t * 4.4, 11 - t * (dx || dy ? 8 : 11), t < 0.4 ? 1 : 0, iceAt(0.2 + t * 0.8)])
  return {
    rig: 'serpent', size: 0.76, hover: 0.7, wind: 0.34, color: '#4fb0f2', sparks: '#e6fbff',
    parts: [
      part('body', body, [5.5, 4, 3], [0, 0.8, 0.9]),
      part('head', head, [6.5, 5, 4], [0, 1.62, 0.96]),
      part('jaw', jaw, [3.5, 1.4, 0.5], [0, -0.26, 0.62], { parent: 'head' }),
      part('frill', frill, [14.5, 7, 1], [0, 0.04, -0.1], { parent: 'head' }),
      ...pair('fin', fin, [0, 0.5, 9], [0.34, 0.3, 0.2]),
      ...segs,
      part('seg8', tip, [5.5, 5.5, 11], [0, 0, -0.72], { parent: last }),
    ],
  }
}

// The boss: an old yeti bent under a back full of ice, one horn broken long ago.
function rimefang() {
  const W = ['#e8f0fa', '#f8fbff', '#d3e0f0']
  const K = ['#5c7fb4', '#6b8fc4', '#4f70a4']
  const D = '#23304c'
  const o = { unit: BU }
  const tuft = (x, y, z) => W[(Math.floor(x / 2) + Math.floor(y / 3) + Math.floor(z / 2)) % 3]
  const body = new Vox(23, 20, 17)
  body.ball(11.5, 11, 8, 11, 8.4, 7.4, tuft, 2.7).ball(11.5, 6, 8, 7.6, 6, 6.2, tuft, 2.8)
  body.dye((x, y, z) => (z > 10 && Math.abs(x - 11) < 6.5 - Math.abs(y - 9) * 0.55 ? K[y % 3] : undefined)) // the bare chest
  for (const [x0, x1, y] of [[7, 10, 8], [12, 15, 8], [8, 14, 4]]) for (let x = x0; x <= x1; x++) body.face(x, y, K[2])
  for (let x = 4; x < 19; x += 2) body.box(x, x % 3, 3, x + 1, 5, 4, W[x % 3]).box(x, 1 + (x % 4), 13, x + 1, 3 + (x % 4), 13, W[(x + 1) % 3]) // ragged hem
  const head = new Vox(18, 15, 13)
  head.ball(9, 7.4, 6, 8.4, 6.8, 5.8, tuft, 2.7)
  head.box(4, 3, 10, 13, 9, 12, K[1]).box(3, 5, 10, 14, 8, 11, K[0])
  head.box(2, 9, 10, 7, 11, 12, W[1]).box(10, 9, 10, 15, 11, 12, W[1]).box(8, 10, 10, 9, 11, 12, W[2]).box(6, 8, 12, 7, 8, 12, W[1]).box(10, 8, 12, 11, 8, 12, W[1]) // stern brows
  for (const x of [4, 11]) head.box(x, 6, 12, x + 2, 7, 12, D).box(x + (x < 9 ? 1 : 0), 6, 12, x + (x < 9 ? 2 : 1), 7, 12, '#7ff0ff').set(x + 1, 7, 12, '#ffffff')
  head.box(7, 4, 12, 10, 6, 12, K[2]).set(7, 4, 12, D).set(10, 4, 12, D)
  head.box(4, 1, 11, 5, 3, 12, '#ffffff').box(12, 1, 11, 13, 3, 12, '#ffffff')
  const jaw = new Vox(12, 5, 8)
  jaw.box(0, 0, 0, 11, 3, 5, W[0]).box(1, 1, 5, 10, 3, 7, K[2]).box(2, 3, 6, 9, 3, 6, '#7a2f48').box(2, 3, 7, 2, 4, 7, '#ffffff').box(9, 3, 7, 9, 4, 7, '#ffffff').box(5, 3, 7, 6, 3, 7, '#ffffff')
  const beard = new Vox(14, 17, 4)
  for (let x = 0; x < 14; x++) {
    const y0 = [9, 7, 8, 4, 5, 1, 0, 1, 2, 5, 4, 7, 8, 9][x]
    beard.box(x, y0, x & 1, x, 16, 2, W[x % 3])
    if (x % 3 === 1) beard.box(x, y0, 2, x, y0 + 2, 2, ICE[2])
  }
  for (const x of [3, 9]) beard.box(x, 3, 1, x + 1, 13, 3, W[1]).box(x, 6, 1, x + 1, 6, 3, '#3f9fe8').box(x, 2, 1, x + 1, 3, 3, ICE[1]) // two braids
  const horn = new Vox(16, 17, 8)
  trace(horn, 50, (t) => [1 + Math.sin(t * 2.3) * 11, 2 + t * t * 12.5, 2 + Math.sin(t * 3) * 3.6, 1.7 - t * 1.6, Math.floor(t * 13) % 3 === 0 ? '#3c4a6e' : t > 0.72 ? '#c9d6ea' : '#55668f'])
  const stump = new Vox(9, 8, 6)
  trace(stump, 14, (t) => [1 + t * 5, 2 + t * 2, 2.5, 2 - t * 0.5, Math.floor(t * 5) % 3 === 0 ? '#3c4a6e' : '#55668f']).box(7, 2, 1, 7, 5, 4, '#dfe8f6').set(8, 4, 2, '#dfe8f6').set(8, 2, 3, '#dfe8f6')
  const spikes = new Vox(29, 24, 20)
  for (const [x, y, z, r, h, lx, lz] of [[14, 5, 12, 2.6, 18, 0, -0.35], [7, 4, 12, 2.2, 14, -0.3, -0.3], [21, 4, 12, 2.2, 15, 0.3, -0.3], [11, 1, 9, 2, 13, -0.2, -0.55], [18, 1, 9, 2, 12, 0.2, -0.55], [3, 3, 14, 1.4, 9, -0.25, -0.1], [25, 3, 14, 1.4, 8, 0.25, -0.1]]) shard(spikes, x, y, z, r, h, lx, lz)
  const arm = new Vox(12, 25, 12)
  arm.ball(6, 19.5, 6, 5.8, 5.2, 5.6, tuft, 2.6).box(2, 8, 2, 9, 18, 9, tuft(0, 0, 0)).dye((x, y, z) => (y > 7 && y < 17 ? tuft(x, y, z) : undefined))
  for (let i = 0; i < 12; i += 2) arm.box(i < 2 ? 1 : i, 5 + (i % 4), i % 4 ? 1 : 0, i < 2 ? 2 : i + 1 > 10 ? 10 : i + 1, 9, i % 4 ? 10 : 11, W[(i >> 1) % 3]) // the cuff
  arm.box(1, 0, 1, 10, 6, 10, K[0]).box(2, 3, 11, 9, 5, 11, K[1])
  for (const x of [1, 4, 7, 9]) arm.box(x, 0, 11, x + 1, 2, 11, K[2]).set(x, 0, 11, ICE[3])
  arm.box(0, 2, 6, 0, 5, 8, K[1])
  for (const [x, z] of [[2, 3], [8, 4], [5, 8]]) shard(arm, x, 22, z, 1, 3)
  const leg = new Vox(9, 10, 11)
  leg.box(1, 3, 1, 7, 9, 7, W[0]).dye(tuft).box(0, 3, 0, 8, 4, 8, W[2]).box(0, 0, 0, 8, 2, 9, K[0])
  for (const x of [0, 3, 6]) leg.box(x, 0, 9, x + 1, 1, 10, K[1]).set(x, 0, 10, ICE[3])
  return {
    rig: 'golem', size: 0.96, color: '#86d4ff', sparks: '#e6fbff',
    parts: [
      part('body', body, [11.5, 0, 8], [0, 2.75, 0], o),
      part('top', spikes, [14.5, 4, 12], [0, 4.2, -1.2], o),
      part('head', head, [9, 6, 3], [0, 3.7, 2], o),
      part('jaw', jaw, [6, 3, 1], [0, -1.05, 1.4], { ...o, parent: 'head' }),
      part('beard', beard, [7, 15, 1], [0, -0.1, 1.5], { ...o, parent: 'jaw' }),
      part('hornL', horn, [1, 2, 2], [2.1, 1.2, 0.5], { ...o, parent: 'head' }),
      part('hornR', stump, [1, 2, 2], [-2.1, 1.2, 0.5], { ...o, parent: 'head', flip: true }),
      ...pair('arm', arm, [6, 19.5, 6], [4.05, 3.6, 0.5], o),
      ...pair('leg', leg, [4.5, 9, 4.5], [1.75, 0.1, -0.2], o),
    ],
  }
}

export default { snowpip, frosthare, glacram, sleetowl, tuskberg, rimefang, aurorelk, cryowyrm }
