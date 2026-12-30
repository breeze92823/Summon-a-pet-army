// Zone 5: the Ocean.
import { BU, U, Vox, column, eyes, pair, part } from '../kit.js'

const { cos, floor, hypot, max, min, round, sin } = Math

// A crab with one claw far too big for it and a tiny shell for a crown.
function clawdius() {
  const R = ['#ee4f3a', '#f8614a', '#df4231']
  const C = '#ffe3c2'
  const body = new Vox(21, 10, 14)
  body.ball(10.5, 4.8, 7, 10.3, 4.7, 6.8, (x, y) => (y < 3 ? C : R[(y >> 1) % 3]), 2.5)
  body.dye((x, y, z) => (y > 6 && (x * 5 + z * 3) % 17 === 0 ? '#ffab7a' : undefined))
  for (const x of [0, 2, 18, 20]) body.box(x, 5, 9 - (x % 20 ? 0 : 3), x, 6, 10 - (x % 20 ? 0 : 3), C) // spikes on the rim
  for (let x = 8; x < 13; x++) body.face(x, 3, '#6d1c22')
  body.face(7, 4, '#6d1c22').face(13, 4, '#6d1c22').face(9, 2, '#fff8ee').face(11, 2, '#fff8ee')
  body.face(4, 4, '#ff9d8a').face(5, 4, '#ff9d8a').face(15, 4, '#ff9d8a').face(16, 4, '#ff9d8a')
  const head = new Vox(17, 10, 5) // eyes on stalks
  for (const x of [1, 13]) {
    head.box(x + 1, 0, 1, x + 1, 4, 2, R[2]).box(x - 1, 4, 0, x + 3, 8, 4, '#ffffff').box(x - 1, 8, 0, x + 3, 9, 4, R[1])
    head.box(x + (x > 5 ? -1 : 1), 4, 4, x + (x > 5 ? 1 : 3), 7, 4, '#17171f').box(x + (x > 5 ? 0 : 1), 4, 4, x + (x > 5 ? 1 : 2), 4, 4, '#2fc4c8')
    head.set(x + (x > 5 ? 1 : 3), 7, 4, '#ffffff')
  }
  const crown = new Vox(9, 12, 9)
  for (let y = 0; y < 9; y++) crown.ball(4.5, y + 2.5, 4.5, 3.6 - y * 0.4, 0.7, 3.6 - y * 0.4, y % 3 === 2 ? '#8a5fd0' : y & 1 ? '#f6ecff' : '#d9c0ff')
  crown.box(1, 0, 1, 7, 2, 7, '#ffc93c').box(2, 1, 0, 6, 1, 0, '#ffc93c').set(4, 1, 8, '#2fc4c8')
  for (const [x, z] of [[1, 1], [4, 1], [7, 1], [1, 4], [7, 4], [1, 7], [4, 7], [7, 7]]) crown.set(x, 3, z, '#ffe27a').set(x, 4, z, '#ffe27a')
  const big = new Vox(16, 23, 10)
  big.box(1, 0, 3, 5, 4, 7, R[2]).box(2, 4, 3, 7, 7, 7, R[0])
  big.ball(8, 10, 5, 7.6, 4.6, 4.8, (x, y) => R[(y >> 1) % 3], 2.7)
  for (let y = 12; y < 23; y++) { // two fingers that close at the tips
    const k = (y - 12) / 10
    big.box(round(k * k * 4), y, 3, round(4 - k * 0.6 + k * k * 3), y, 6, y > 19 ? C : R[(y >> 1) % 3])
    if (y < 21) big.box(round(12 - k * 0.5 - k * k * 2.5), y, 3, round(15 - k * k * 4), y, 6, y > 18 ? C : R[(y >> 1) % 3])
  }
  big.box(6, 13, 0, 10, 22, 9, null)
  for (const y of [15, 17]) big.set(5, y, 4, C).set(5, y, 5, C).set(11, y, 4, C).set(11, y, 5, C)
  big.dye((x, y, z) => (z > 8 && y > 7 && y < 13 && (x + y) % 4 === 0 ? '#ffab7a' : undefined))
  const small = new Vox(7, 11, 5)
  small.box(0, 0, 1, 3, 3, 3, R[2]).ball(3.5, 5, 2.5, 3.4, 2.8, 2.4, (x, y) => R[y % 3], 2.6).box(0, 6, 1, 1, 9, 3, R[1]).box(4, 6, 1, 6, 8, 3, R[0]).box(1, 9, 2, 1, 10, 2, C).box(4, 9, 2, 5, 9, 2, C)
  const leg = new Vox(11, 11, 3)
  for (let i = 0; i < 6; i++) leg.box(i, 6 + (i >> 1), 0, i + 1, 8 + (i >> 1), 2, R[i % 3])
  leg.box(6, 3, 0, 8, 9, 2, R[0]).box(7, 0, 1, 8, 3, 1, C).box(6, 6, 0, 8, 6, 2, '#ffab7a')
  return {
    rig: 'bug', size: 0.9, color: '#f8614a', sparks: '#ffd0a8',
    parts: [
      part('body', body, [10.5, 4, 7], [0, 1.02, 0]),
      part('head', head, [8.5, 0, 2.5], [0, 0.4, 0.42], { unit: U * 0.9 }),
      part('top', crown, [4.5, 0, 4.5], [0, 0.5, -0.12]),
      part('armL', big, [3, 1, 5], [0.92, -0.02, 0.62], { side: 1 }),
      part('armR', small, [1.5, 1, 2.5], [-0.9, -0.12, 0.62], { side: -1, flip: true }),
      ...pair('legF', leg, [0, 8, 1.5], [0.82, -0.1, 0.36]),
      ...pair('legM', leg, [0, 8, 1.5], [0.94, -0.1, -0.08]),
      ...pair('legB', leg, [0, 8, 1.5], [0.82, -0.1, -0.52]),
    ],
  }
}

// A glowing jellyfish: a bell with a frilled skirt, long lace arms and thin threads.
function jellume() {
  const B = ['#8a6bff', '#a07cff', '#bd8bff', '#d994ff', '#f29ff2', '#ffaee2']
  const bell = new Vox(21, 13, 21)
  bell.ball(10.5, 1, 10.5, 10.2, 11.6, 10.2, (x, y) => B[max(0, 5 - (y >> 1))], 2.5)
  bell.dye((x, y, z) => {
    if (y === 0) return hypot(x - 10, z - 10) < 8 ? '#fff2b8' : undefined
    return y > 5 && (x * 7 + z * 11 + y * 5) % 37 === 0 ? '#d8fff6' : undefined
  })
  eyes(bell, 4, 2, 4, 5, '#4be8ff', '#2a1c5c')
  bell.face(3, 2, '#ff7fc0').face(17, 2, '#ff7fc0').face(9, 2, '#5a2c80').face(10, 1, '#5a2c80').face(11, 2, '#5a2c80')
  const frill = new Vox(25, 5, 25)
  frill.each((x, y, z) => {
    const r = hypot(x - 12, z - 12)
    const wave = round(sin(Math.atan2(x - 12, z - 12) * 8) * 1.3) / 1.3
    if (r < 8.6 || r > 11.4 + wave * 0.9 || y < 2 - wave * 1.8 || (r > 10.4 && y > 3)) return undefined
    return y < 3 - wave * 1.8 ? '#b9fff2' : '#ffc4ec'
  })
  const lace = new Vox(5, 15, 5)
  for (let y = 0; y < 15; y++) {
    const r = y < 3 ? 0 : 1 + (y % 4 < 2 ? 1 : 0)
    const c = y < 3 ? '#b9fff2' : y % 4 < 2 ? '#ffc4ec' : '#f8a5e4'
    lace.box(2 - r, y, 2, 2 + r, y, 2, c).box(2, y, 2 - r, 2, y, 2 + r, c)
  }
  const thread = (n) => column(3, n, 3, (y) => (y < 2 ? 1 : 0), (y) => (y < 2 ? '#fff2b8' : y % 4 < 2 ? '#8a6bff' : '#b9a0ff'))
  const heart = new Vox(9, 6, 9)
  heart.ball(4.5, 3, 4.5, 4.4, 3, 4.4, (x, y) => (y < 2 ? '#fff2b8' : '#ffd98a'))
  const threads = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * 6.283 + 0.52
    const v = thread(13 - (i % 3) * 2)
    return part(`t${i + 4}`, v, [1.5, v.h, 1.5], [sin(a) * 0.92, -0.02, cos(a) * 0.92])
  })
  return {
    rig: 'float', hover: 0.35, pulse: true, color: '#d994ff', sparks: '#b9fff2',
    parts: [
      part('body', bell, [10.5, 0, 10.5], [0, 1.6, 0], { shade: [0.95, 1.08] }),
      part('frill', frill, [12.5, 4, 12.5], [0, 0.1, 0], { shade: [1, 1] }),
      part('heart', heart, [4.5, 6, 4.5], [0, 0.1, 0], { shade: [1, 1.05] }),
      ...[[0.32, 0.32], [-0.32, 0.32], [0.32, -0.32], [-0.32, -0.32]].map(([x, z], i) => part(`t${i}`, lace, [2.5, 15, 2.5], [x, -0.15, z], { shade: [1, 0.95] })),
      ...threads,
    ],
  }
}

// An old turtle; a whole coral garden grows on its shell.
function reefback() {
  const S = ['#3fae90', '#4cc0a0', '#36997f']
  const K = '#7fd0a0'
  const shell = new Vox(23, 11, 25)
  const dome = (x, z) => 1 + 8.6 * max(0, 1 - Math.abs((x - 11) / 11.3) ** 2.4 - Math.abs((z - 12) / 12.2) ** 2.4) ** (1 / 2.4)
  shell.ball(11.5, 1, 12.5, 11.4, 8.8, 12.3, (x, y, z) => {
    if (y < 2) return y ? '#f0d99a' : '#fff0cc'
    const row = floor(z / 6)
    const q = x + 1 + (row & 1) * 3
    return z % 6 === 0 || q % 6 === 0 ? '#1c5a50' : z % 6 === 3 && q % 6 === 3 ? '#8fd070' : S[(floor(q / 6) + row) % 3]
  }, 2.4)
  shell.dye((x, y, z) => (y === 1 && (x + z) % 5 === 0 ? '#c9a45c' : undefined))
  // The garden shares the shell's cells, so every coral starts on its surface.
  const g = new Vox(23, 26, 25)
  const branch = (x, z, h, c, tip) => {
    const y = floor(dome(x, z)) - 1
    g.box(x, y, z, x + 1, y + h, z + 1, c)
    for (const [dx, dz, k, l] of [[-1, 0, 0.35, 4], [1, 0, 0.55, 3], [0, 1, 0.45, 3], [0, -1, 0.7, 2]]) {
      const s = y + round(h * k)
      g.box(x + dx * 2, s, z + dz * 2, x + dx * 2 + 1, s + 1, z + dz * 2 + 1, c).box(x + dx * 3, s + 1, z + dz * 3, x + dx * 3, s + l, z + dz * 3, c).set(x + dx * 3, s + l + 1, z + dz * 3, tip)
    }
    g.box(x, y + h, z, x + 1, y + h + 1, z + 1, tip)
  }
  const tube = (x, z, h, c) => {
    const y = floor(dome(x, z)) - 1
    g.box(x, y, z, x + 2, y + h, z + 2, c).box(x + 1, y + h, z + 1, x + 1, y + h, z + 1, '#5a2a14').box(x, y + h - 1, z, x + 2, y + h - 1, z + 2, '#ffe08a').set(x + 1, y + h - 1, z + 1, '#5a2a14')
  }
  branch(10, 7, 12, '#ff6f9c', '#ffd0dc')
  branch(5, 16, 7, '#ff8a4a', '#ffe0b0')
  tube(14, 12, 10, '#ffb53a')
  tube(17, 11, 7, '#ff9a2a')
  tube(15, 15, 6, '#ffc95a')
  g.ball(6, 9, 9, 3.4, 3, 3.2, (x, y, z) => ((x + z + y) % 3 ? '#c56bf0' : '#8a3cc0')) // brain coral
  for (let i = 0; i < 9; i++) { // a sea fan, flat across
    const h = 4 + round(sin((i / 8) * 3.14) * 5)
    g.box(12 + i, 6, 20, 12 + i, 6 + h, 20, i & 1 ? '#5fe0d0' : undefined)
    for (let y = 7; y < 6 + h; y += 2) g.set(12 + i, y, 20, '#35bfb4')
  }
  for (const [x, z] of [[9, 20], [8, 21], [10, 21], [9, 22]]) g.box(x, 6, z, x, 10 - (x & 1), z, '#a8f07a').set(x, 11 - (x & 1), z, '#ff8fc4')
  for (const [x, z] of [[11, 17], [10, 17], [12, 17], [11, 16], [11, 18]]) g.set(x, 10, z, '#ff5a4a') // a starfish
  const head = new Vox(13, 11, 16)
  const N = ['#6cc48a', '#7ad398']
  head.box(4, 1, 0, 8, 6, 5, N[0]).ball(6.5, 5.4, 9.5, 6.2, 5.2, 5.4, (x, y) => (y < 4 ? '#e8f5c0' : N[y & 1]), 2.7)
  head.box(4, 2, 14, 8, 4, 15, '#e0c878').box(5, 1, 15, 7, 2, 15, '#c9a45c').dye((x, y, z) => (y > 7 && (x + z) % 4 === 0 ? '#3fa070' : undefined))
  eyes(head, 1, 5, 3, 3, '#ffb03c')
  for (const x of [0, 1, 2, 3, 9, 10, 11, 12]) head.face(x, 8, '#3fa070') // sleepy lids
  const flip = new Vox(17, 4, 11)
  for (let x = 0; x < 17; x++) {
    const back = floor(x * 0.28)
    const w = x < 3 ? 5 : x < 11 ? 7 : 7 - floor((x - 10) * 0.9)
    const y = x < 6 ? 2 : x < 11 ? 1 : 0
    flip.box(x, y, max(0, 9 - back - w), x, y + 1, 9 - back, (x * 3 + y) % 5 === 0 ? K : N[x % 3 ? 0 : 1])
    flip.set(x, y + 1, 9 - back, '#e8f5c0')
  }
  const hind = new Vox(9, 4, 8)
  for (let x = 0; x < 9; x++) hind.box(x, x < 4 ? 2 : x < 7 ? 1 : 0, 1, x, x < 4 ? 3 : x < 7 ? 2 : 1, 7 - (x >> 2), x % 3 ? N[0] : K)
  const tail = new Vox(3, 3, 7)
  for (let z = 0; z < 7; z++) tail.box(z < 3 ? 1 : 0, 1, z, z < 3 ? 1 : 2, z < 3 ? 1 : 2, z, N[z & 1])
  return {
    rig: 'quad', low: true, heavy: true, size: 0.94, color: '#38b090', sparks: '#ff8fb4',
    parts: [
      part('body', shell, [11.5, 0, 12.5], [0, 0.5, 0]),
      part('garden', g, [11.5, 0, 12.5], [0, 0, 0]),
      part('head', head, [6.5, 3, 2], [0, 0.28, 1.2]),
      part('tail', tail, [1.5, 1.5, 6], [0, 0.24, -1.3]),
      ...pair('legF', flip, [1, 3, 7], [0.98, 0.1, 0.78]),
      ...pair('legB', hind, [1, 3, 4], [0.9, 0.06, -0.92]),
    ],
  }
}

// An anglerfish: mostly mouth, with a lamp hanging in front of it.
function lurelight() {
  const D = ['#4a45a0', '#5650b4', '#403b8e']
  const T = '#fdf6dc'
  const body = new Vox(21, 19, 21)
  body.ball(10.5, 9.5, 10, 10, 9, 9.8, (x, y) => (y < 5 ? '#9aa0e8' : D[y % 3]), 2.4)
  body.dye((x, y, z) => ((x * 7 + y * 5 + z * 11) % 29 === 0 && y > 5 ? '#43e0d0' : undefined))
  body.box(0, 0, 10, 20, 8, 20, null).box(2, 2, 9, 18, 8, 9, '#8a1f4c').box(6, 3, 9, 14, 7, 9, '#4a0f30') // the gullet
  body.dye((x, y, z) => (y === 9 && z > 9 ? '#6a4fb0' : undefined))
  const frontAt = (v, x, y) => { let z = v.d - 1; while (z > 0 && !v.at(x, y, z)) z--; return z }
  for (let x = 2; x < 19; x += 2) {
    const z = frontAt(body, x, 9) - 1
    body.box(x, x % 4 ? 5 : 6, z, x, 8, z, T)
  }
  for (const s of [0, 1]) { // round yellow eyes with a heavy frown
    const at = (i, y, c) => body.face(s ? 18 - i : 2 + i, y, c)
    for (let i = 0; i < 5; i++) for (let y = 11; y < 15; y++) at(i, y, i > 1 && i < 4 && y < 14 ? '#17171f' : '#ffe14a')
    at(3, 13, '#ffffff')
    for (let i = 0; i < 6; i++) at(i, 16 - (i >> 1), '#29265f').face(s ? 18 - i : 2 + i, 15 - (i >> 1), '#29265f')
  }
  const jaw = new Vox(19, 9, 14)
  jaw.ball(9.5, 6, 3, 9.4, 5.9, 10.6, (x, y) => (y < 2 ? '#7c8ad0' : D[(y + 1) % 3]), 2.5)
  jaw.box(0, 6, 0, 18, 8, 13, null).ball(9.5, 6, 2.5, 7.4, 3.4, 8.4, '#b02c5e', 2.5)
  jaw.each((x, y, z, on) => (on && y === 5 && jaw.at(x, y, z) && hypot((x - 9) / 7.4, (z - 2.5) / 8.4) < 0.9 ? '#e0557f' : undefined))
  for (let x = 1; x < 18; x += 2) {
    const z = frontAt(jaw, x, 5)
    jaw.box(x, 6, z, x, x % 4 === 1 ? 8 : 7, z, T)
  }
  // The rod bends forward over the face.
  const lure = new Vox(7, 16, 19)
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * 2.5
    lure.box(3, round(2 + sin(a) * 11), round(1 + (1 - cos(a)) * 7.2), 3, round(3 + sin(a) * 11), round(1 + (1 - cos(a)) * 7.2), i & 2 ? '#5a4fa8' : '#6f63c8')
  }
  lure.ball(3.5, 5.5, 14.5, 3.4, 3.6, 3.4, (x, y) => (y > 6 ? '#ffffff' : (x + y) & 1 ? '#a8fff0' : '#d8fff6')).box(2, 9, 13, 4, 9, 15, '#ffd35a')
  const fin = new Vox(10, 11, 2)
  for (let x = 0; x < 10; x++) fin.box(x, max(0, 5 - x), 0, x, min(10, 6 + (x >> 1)), 0, x % 3 === 2 ? '#43e0d0' : '#5b52b0')
  fin.box(0, 4, 0, 2, 7, 1, D[1])
  const tail = new Vox(3, 17, 13)
  tail.box(0, 5, 9, 2, 11, 12, D[0])
  for (let z = 0; z < 10; z++) tail.box(1, max(0, z - 1), z, 1, min(16, 17 - z), z, z % 3 === 1 ? '#43e0d0' : '#5b52b0')
  tail.box(1, 7, 0, 1, 9, 2, null)
  const spines = new Vox(1, 9, 13)
  for (let z = 0; z < 13; z++) spines.box(0, 0, z, 0, z % 3 === 1 ? 8 - floor(Math.abs(z - 7) * 0.5) : 4 - floor(Math.abs(z - 6) * 0.3), z, z % 3 === 1 ? '#43e0d0' : '#5b52b0')
  return {
    rig: 'swim', hover: 0.35, size: 0.88, color: '#5b52b0', sparks: '#a8fff0',
    parts: [
      part('body', body, [10.5, 9.5, 10], [0, 1.3, 0]),
      part('jaw', jaw, [9.5, 6, 1.5], [0, -0.2, 0]),
      part('top', lure, [3.5, 2, 1], [0, 0.86, 0.1], { shade: [1, 1] }),
      part('dorsal', spines, [0.5, 0, 6.5], [0, 0.92, -0.42]),
      ...pair('fin', fin, [0, 5.5, 1], [1.04, -0.12, -0.2]),
      part('tail', tail, [1.5, 8.5, 12], [0, 0.05, -0.98]),
    ],
  }
}

// A manta wearing the marks of a king: gold rings, a crown and a long banner of a tail.
function mantaregent() {
  const N = ['#273a9c', '#2f45b0']
  const Y = '#ffd04a'
  const body = new Vox(15, 8, 23)
  body.ball(7.5, 3.8, 11.5, 7.3, 3.9, 11.3, (x, y) => (y < 3 ? '#f4f8ff' : N[y & 1]), 2.3)
  body.dye((x, y, z) => (y < 3 ? (y === 1 && z > 13 && z < 19 && z & 1 ? '#a9bce8' : undefined) : Math.abs(x - 7) + (22 - z) === 9 || Math.abs(x - 7) + (22 - z) === 13 || Math.abs(x - 7) + (22 - z) === 17 ? Y : undefined))
  body.box(3, 1, 21, 11, 3, 22, null).box(4, 2, 20, 10, 3, 20, '#1a2050') // wide mouth
  const head = new Vox(17, 7, 7)
  head.ball(8.5, 3.2, 3, 8.3, 3.2, 3.4, (x, y) => (y < 2 ? '#f4f8ff' : N[y & 1]), 2.8)
  for (const x of [1, 11]) for (let i = 0; i < 5; i++) for (let y = 1; y < 6; y++) head.face(x + i, y, '#f4f8ff') // a white mask
  eyes(head, 2, 2, 3, 4, '#59e6ff')
  head.face(6, 2, '#1a2050').face(7, 1, '#1a2050').face(8, 1, '#1a2050').face(9, 1, '#1a2050').face(10, 2, '#1a2050')
  const lobe = new Vox(4, 5, 10) // the paddles beside the mouth
  for (let z = 0; z < 10; z++) lobe.box(z > 7 ? 0 : 1, z < 6 ? 1 : 0, z, z > 5 ? 2 : 3, z < 7 ? 4 : 3, z, z > 7 ? Y : N[z & 1])
  const crown = new Vox(9, 7, 7)
  crown.box(0, 0, 0, 8, 2, 6, Y).box(1, 0, 1, 7, 6, 5, null)
  for (const [x, z, h] of [[0, 0, 5], [4, 0, 6], [8, 0, 5], [0, 3, 4], [8, 3, 4], [0, 6, 5], [4, 6, 6], [8, 6, 5]]) crown.box(x, 3, z, x, h - 1, z, '#ffe27a').set(x, h, z, '#ff5f9a')
  crown.set(4, 1, 6, '#59e6ff').set(2, 1, 6, '#ff5f9a').set(6, 1, 6, '#ff5f9a')
  const wing = new Vox(12, 6, 20)
  for (let x = 0; x < 12; x++) {
    const y = floor(x * 0.17)
    const a = floor(x * 0.42)
    wing.box(x, y, 1 + floor(x * 0.5), x, y, 19 - a, '#f4f8ff').box(x, y + 1, 1 + floor(x * 0.5), x, y + 1, 19 - a, N[(x >> 2) & 1]).set(x, y + 1, 1 + floor(x * 0.5), Y)
  }
  wing.dye((x, y, z) => {
    if (y < 1 + floor(x * 0.17)) return undefined
    const r = hypot(x - 6.5, z - 10)
    return r < 1.6 ? '#59e6ff' : r > 2.8 && r < 4.1 ? Y : undefined
  })
  const outer = new Vox(13, 8, 15)
  for (let x = 0; x < 13; x++) {
    const y = floor(x * 0.17)
    const z0 = floor(x * 0.55)
    const z1 = max(z0, 14 - floor(x * 0.62))
    outer.box(x, y, z0, x, y, z1, '#dfe8ff').box(x, y + 1, z0, x, y + 1, z1, N[(x >> 2) & 1]).set(x, y + 1, z0, Y)
    if (x % 4 === 2) outer.box(x, y + 1, z0, x, y + 1, z1 - 2, '#59a0ff')
  }
  outer.dye((x) => (x > 10 ? Y : undefined))
  const tail = new Vox(3, 3, 15)
  for (let z = 0; z < 15; z++) tail.box(z > 8 ? 0 : 1, 1, z, z > 8 ? 2 : 1, z > 8 ? 2 : 1, z, z % 4 === 0 ? Y : N[z & 1])
  const banner = new Vox(9, 3, 18)
  for (let z = 6; z < 18; z++) banner.set(4, 1, z, z % 4 === 0 ? Y : N[z & 1])
  for (let z = 0; z < 9; z++) { const r = z < 5 ? z : 8 - z; banner.box(4 - r, 1, z, 4 + r, 1, z, r > 2 ? Y : '#59e6ff') }
  const sail = new Vox(1, 6, 8)
  for (let z = 0; z < 8; z++) sail.box(0, 0, z, 0, max(0, 5 - floor(z * 0.7)), z, z < 2 ? Y : N[z & 1])
  return {
    rig: 'fly', hover: 0.5, size: 0.86, color: '#4a6bf0', sparks: '#ffe27a',
    parts: [
      part('body', body, [7.5, 3.5, 11.5], [0, 1.4, 0]),
      part('head', head, [8.5, 2.5, 2], [0, 0.12, 0.95]),
      ...pair('horn', lobe, [1.5, 2, 0], [0.92, -0.16, 0.12], { parent: 'head' }),
      part('crown', crown, [4.5, 0, 3.5], [0, 0.4, -0.02], { parent: 'head' }),
      part('sail', sail, [0.5, 0, 4], [0, 0.38, -0.7]),
      ...pair('wing', wing, [0, 0.5, 10], [0.62, 0, -0.05]),
      ...pair('wing2', outer, [0, 0.5, 7], [1.36, 0.23, -0.1], { parent: 'wing' }).map((p) => ({ ...p, parent: p.side > 0 ? 'wingL' : 'wingR' })),
      part('tail', tail, [1.5, 1.5, 15], [0, 0.06, -1.2]),
      part('tail2', banner, [4.5, 1.5, 18], [0, 0, -1.68], { parent: 'tail' }),
    ],
  }
}

// The boss: a sea serpent as big as the ship whose mast still stands in its back.
function leviathan() {
  const N = ['#1f5468', '#27647a', '#194658']
  const P = ['#8fa39a', '#7c9189', '#a3b5aa'] // armour
  const W = ['#cfe3cf', '#b4d0bf']
  const BARNACLE = '#f3ead2'
  const o = { unit: BU }
  const scar = (x, y, z) => (x * 7 + y * 5 + z * 13) % 211 === 0
  const barnacles = (v, list) => { for (const [x, y, z] of list) v.box(x, y, z, x + 1, y + 1, z + 1, BARNACLE).set(x, y + 1, z + 1, '#6b5a4a') }
  const body = new Vox(20, 27, 32)
  body.ball(10, 8, 13, 9.6, 7.8, 13, (x, y) => N[(y >> 1) % 3], 2.5)
  for (let i = 0; i < 5; i++) body.ball(10, 10 + i * 3.5, 18 + i * 1.8, 7.8 - i * 0.4, 5, 6.6 - i * 0.3, (x, y) => N[(y >> 1) % 3], 3.4)
  // A ribbed pale throat and belly; plates like roof tiles down the back.
  body.each((x, y, z, on) => {
    if (!on) return undefined
    if (Math.abs(x - 9.5) < 5 && (!body.at(x, y, z + 2) || y < 3) && z > 8) return y % 4 === 0 ? '#86ab9f' : W[0]
    if (Math.abs(x - 9.5) < 6 && !body.at(x, y + 2, z - 1) && z < 25) return z % 5 === 0 ? '#4d625e' : P[floor(z / 5) % 3]
    return scar(x, y, z) ? '#3fd6c4' : undefined
  })
  barnacles(body, [[0, 8, 10], [1, 11, 8], [0, 6, 15], [18, 9, 14], [18, 7, 9], [17, 12, 11], [2, 13, 17], [16, 16, 20]])
  const head = new Vox(20, 14, 27)
  head.ball(10, 6, 9, 9.6, 6.6, 9, (x, y) => N[(y >> 1) % 3], 3.2)
  for (let z = 14; z < 27; z++) {
    const k = (z - 14) / 13
    head.box(round(1 + k * 3), 2, z, round(18 - k * 3), round(9 - k * 4), z, N[(z >> 1) % 3])
  }
  head.dye((x, y, z) => (Math.abs(x - 9.5) < 4 && !head.at(x, y + 1, z) ? (z % 5 === 0 ? '#4d625e' : P[floor(z / 5) % 3]) : undefined))
  for (let z = 10; z < 27; z += 2) { // long teeth along the lip
    const e = z < 14 ? 1 : round(1 + ((z - 14) / 13) * 3)
    const h = z % 4 ? 1 : 0
    head.box(e, h, z, e, 2, z, '#fff6dc').box(19 - e, h, z, 19 - e, 2, z, '#fff6dc')
  }
  for (const x of [5, 8, 11, 14]) head.box(x, 0, 26, x, 2, 26, '#fff6dc')
  for (const x of [6, 12]) head.box(x, 5, 25, x + 1, 5, 26, '#0e2a36') // nostrils
  for (const [x, s] of [[1, 1], [16, -1]]) { // sunken burning eyes under heavy brows
    head.box(x, 6, 14, x + 2, 8, 17, '#0e2a36').box(x + (s > 0 ? 0 : 1), 6, 15, x + (s > 0 ? 1 : 2), 7, 17, '#8dfff0').box(x + (s > 0 ? 1 : 1), 6, 17, x + 1, 7, 17, '#ffffff')
    head.box(x - (s > 0 ? 1 : 0), 9, 12, x + (s > 0 ? 2 : 3), 10, 18, P[1])
  }
  barnacles(head, [[3, 10, 6], [15, 10, 8], [14, 11, 5], [4, 6, 20], [14, 5, 22]])
  const jaw = new Vox(18, 7, 24)
  for (let z = 0; z < 24; z++) {
    const e = z < 9 ? 0 : round(((z - 9) / 14) * 4)
    jaw.box(e, z < 4 ? 2 : 1, z, 17 - e, 4, z, N[(z >> 1) % 3]).box(e + 1, 0, z, 16 - e, 1, z, W[0]).box(e + 2, 4, z, 15 - e, 4, z, z > 18 ? '#7a2440' : '#a83358')
    if (z > 7 && z % 3 === 0) jaw.box(e, 5, z, e, 6, z, '#fff6dc').box(17 - e, 5, z, 17 - e, 6, z, '#fff6dc')
  }
  jaw.box(6, 5, 23, 6, 6, 23, '#fff6dc').box(11, 5, 23, 11, 6, 23, '#fff6dc').box(7, 5, 6, 10, 5, 19, '#e0607f')
  const ear = new Vox(12, 14, 2) // a webbed fin behind the jaw
  for (let i = 0; i < 4; i++) {
    const a = -0.5 + i * 0.5
    for (let r = 0; r < 12; r += 0.5) ear.box(round(cos(a) * r), round(5 + sin(a) * r * 0.9), 0, round(cos(a) * r), round(5 + sin(a) * r * 0.9), 1, r > 10 ? '#8dfff0' : P[i % 3])
  }
  ear.each((x, y, z, on) => (!on && z === 0 && hypot(x, y - 5) < 8.6 - ((x + y) % 3) && y - 5 > -x * 0.5 && y - 5 < x * 1.7 ? '#2f9aa0' : undefined))
  const crest = new Vox(3, 12, 20)
  for (let z = 0; z < 20; z++) {
    const h = z % 5 === 2 ? 11 - floor(Math.abs(z - 9) * 0.5) : 5 - floor(Math.abs(z - 9) * 0.25)
    crest.box(1, 0, z, 1, h, z, z % 5 === 2 ? P[2] : '#2f9aa0')
    if (z % 5 === 2) crest.box(0, 0, z, 2, 3, z, P[0]).set(1, h, z, '#8dfff0')
  }
  const mast = new Vox(23, 25, 7)
  for (let y = 0; y < 24; y++) mast.box(10 + floor(y / 9), y, 2, 11 + floor(y / 9), y, 3, y % 6 === 0 ? '#4a3020' : y & 1 ? '#8a5f3c' : '#7a5232')
  mast.box(2, 17, 2, 21, 17, 3, '#6b4529').box(5, 9, 2, 18, 9, 3, '#6b4529')
  for (let x = 3; x < 21; x++) { // a torn sail
    const low = 9 + (x * 5) % 4 - (x % 5 === 0 ? 2 : 0)
    for (let y = low; y < 17; y++) if ((x * 3 + y * 7) % 17 && hypot(x - 15, y - 13) > 1.8) mast.set(x, y, 4, (x >> 2) & 1 ? '#d8cfae' : '#b9553f')
  }
  mast.box(9, 20, 0, 14, 21, 5, '#6b4529').box(10, 21, 1, 13, 21, 4, null).box(12, 22, 2, 12, 24, 2, '#4a3020')
  mast.dye((x, y, z) => (z < 4 && (x * 3 + y * 5) % 19 === 0 ? '#5fae6a' : undefined))
  for (const [x, y] of [[4, 5], [19, 8]]) mast.box(x, y, 2, x, 16, 2, '#5fae6a') // weed
  const fin = new Vox(17, 5, 15)
  for (let x = 0; x < 17; x++) {
    const y = max(0, 3 - (x >> 2))
    const z0 = 0 + floor(x * 0.1)
    const z1 = 14 - floor(x * 0.55)
    fin.box(x, y, z0, x, y + 1, z1, x % 5 === 4 ? P[0] : N[0]).set(x, y + 1, z1, '#8dfff0')
  }
  fin.box(0, 1, 2, 4, 4, 11, N[1]).box(6, 2, 6, 7, 4, 7, BARNACLE)
  const tail = new Vox(16, 15, 20)
  for (let z = 0; z < 20; z++) {
    const k = 0.5 + ((z >> 1) / 9) * 0.5
    tail.ball(8, 7, z + 0.5, 7.8 * k, 6.8 * k, 0.6, (x, y) => (y > 8 && Math.abs(x - 7.5) < 4.5 ? (z % 5 === 0 ? '#4d625e' : P[floor(z / 5) % 3]) : y < 4 ? W[z & 1] : N[(z >> 1) % 3]), 2.5)
  }
  const fluke = new Vox(27, 9, 22)
  for (let z = 9; z < 22; z++) {
    const k = 0.35 + ((z - 9) >> 2) * 0.22
    fluke.ball(13.5, 4.5, z + 0.5, 4.2 * k, 4.2 * k, 0.6, (x, y) => (y > 5 ? P[(z >> 2) % 3] : N[(z >> 2) % 3]), 2.5)
  }
  for (let x = 0; x < 13; x++) {
    const c = x % 4 === 3 ? P[1] : N[0]
    const z0 = max(0, 4 - (x >> 1) + (x > 9 ? (x - 9) * 2 : 0))
    for (const k of [12 - x, 14 + x]) fluke.box(k, 4, z0 + (x < 4 ? 3 - x : 0), k, 5, 11 - floor(x * 0.4), c).set(k, 5, z0 + (x < 4 ? 3 - x : 0), '#8dfff0')
  }
  return {
    rig: 'swim', hover: 0.5, size: 0.94, color: '#3fd6c4', sparks: '#8dfff0',
    parts: [
      part('body', body, [10, 8, 13], [0, 2.75, 0], o),
      part('head', head, [10, 4, 6], [0, 5.1, 3.6], o),
      part('jaw', jaw, [9, 4, 3], [0, -0.9, -0.3], { unit: BU * 0.96, parent: 'head' }),
      ...pair('ear', ear, [0, 5, 1], [2.8, 0.5, 0], { ...o, parent: 'head' }),
      part('crest', crest, [1.5, 1, 10], [0, 2.4, 0.2], { ...o, parent: 'head' }),
      part('top', mast, [11, 0, 3], [0.3, 2.1, -2.4], { unit: BU * 1.12 }),
      ...pair('fin', fin, [1, 2, 7], [2.5, -1.1, 1.4], o),
      part('tail', tail, [8, 7, 18], [0, 0, -3.2], o),
      part('tail2', fluke, [13.5, 4.5, 20], [0, 0, -5.5], { ...o, parent: 'tail' }),
    ],
  }
}

// Mythic: half shark, half swordfish, with fins like lightning.
function stormfin() {
  const N = ['#2b62c4', '#3470d6', '#2456ae']
  const Y = ['#ffe14a', '#fff6b0']
  const body = new Vox(13, 14, 30)
  body.ball(6.5, 6.6, 16, 6, 5.8, 14, (x, y) => (y < 5 ? '#f2f8ff' : N[y % 3]), 2.3)
  body.dye((x, y, z) => (y >= 4 && y <= 7 && Math.abs(y - 5.5 - (z % 6 < 3 ? (z % 6) - 1 : 4 - (z % 6))) < 0.8 && z < 21 ? Y[0] : undefined)) // a bolt along each side
  for (const z of [19, 21, 23]) for (const x of [0, 1, 11, 12]) body.dye((a, y, c) => (a === x && c === z && y > 3 && y < 9 ? '#173a78' : undefined))
  const head = new Vox(13, 11, 9)
  head.ball(6.5, 5.4, 2, 6.2, 5.2, 6.8, (x, y) => (y < 4 ? '#f2f8ff' : N[y % 3]), 2.5)
  eyes(head, 1, 5, 3, 3, Y[0])
  for (const [x, y] of [[0, 9], [1, 8], [2, 8], [3, 7]]) head.face(x, y, '#173a78').face(12 - x, y, '#173a78')
  for (let x = 3; x < 10; x++) head.face(x, 2, x & 1 ? '#ffffff' : '#8a2440')
  const sword = new Vox(5, 5, 19)
  for (let z = 0; z < 19; z++) {
    const r = z < 5 ? 2 : z < 10 ? 1 : 0
    sword.box(2 - r, 2 - (r >> 1), z, 2 + r, 2 + (r >> 1), z, z > 14 ? '#ffffff' : z > 4 ? Y[z & 1] : N[z % 3])
  }
  for (const z of [6, 9, 12]) sword.set(0, 2, z, '#ffffff').set(4, 2, z, '#ffffff')
  const bolt = (w, h, pts, wide) => { // a zigzag blade through the given points
    const v = new Vox(1, h, w)
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= 12; k++) {
      const z = pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * k) / 12
      const y = pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * k) / 12
      const r = wide * (1 - (i + k / 12) / (pts.length - 1)) + 0.6
      v.box(0, round(y), round(z - r), 0, round(y), round(z + r), Y[0]).set(0, round(y), round(z + r), '#fffbe0').set(0, round(y), round(z - r), '#ff9f2a')
    }
    return v
  }
  const dorsal = bolt(17, 17, [[11, 0], [8, 6], [10, 7], [5, 12], [6, 13], [1, 16]], 4.4)
  const flat = bolt(15, 15, [[9, 0], [7, 5], [9, 6], [4, 10], [5, 11], [1, 14]], 3.8)
  const fin = new Vox(15, 2, 15) // the same bolt lying down
  flat.each((x, y, z, on) => { if (on) fin.box(y, 0, z, y, y < 4 ? 1 : 0, z, flat.palette[flat.at(x, y, z)]) })
  const stem = new Vox(7, 8, 9)
  for (let z = 0; z < 9; z++) stem.ball(3.5, 4, z + 0.5, 1.6 + z * 0.2, 1.8 + z * 0.22, 0.6, (x, y) => (y < 3 ? '#f2f8ff' : N[(y + z) % 3]))
  const blade = new Vox(3, 25, 14)
  for (let y = 0; y < 25; y++) {
    const k = Math.abs(y - 12)
    const z = round(12 - k * 0.55 - (k % 6 > 3 ? 1.5 : 0))
    blade.box(1, y, max(0, z - 4 + (k >> 2)), 1, y, max(0, z), k > 9 ? '#fffbe0' : Y[0]).set(1, y, max(0, z), N[1])
  }
  blade.box(0, 9, 9, 2, 15, 12, N[0])
  return {
    rig: 'swim', hover: 0.35, size: 0.87, color: '#3470d6', sparks: '#ffe14a',
    parts: [
      part('body', body, [6.5, 6.5, 16], [0, 1.15, 0]),
      part('head', head, [6.5, 5.4, 2], [0, 0, 1.18]),
      part('sword', sword, [2.5, 2.5, 2], [0, 0.16, 0.58], { parent: 'head', shade: [1, 1.05] }),
      part('dorsal', dorsal, [0.5, 0.6, 11], [0, 0.62, 0.1], { shade: [0.9, 1.08] }),
      ...pair('fin', fin, [0.6, 1, 9], [0.6, -0.26, 0.45]),
      part('tail', stem, [3.5, 4, 8], [0, 0, -1.35]),
      part('tail2', blade, [1.5, 12.5, 11], [0, 0, -0.78], { parent: 'tail' }),
    ],
  }
}

// Secret: a black octopus; the night sky moves over its skin.
function abyssling() {
  const K = ['#15132e', '#1c1940', '#110f26']
  const sky = (x, y, z) => {
    const h = (x * 73 + y * 151 + z * 199) % 149
    if (h < 2) return '#ffffff'
    if (h < 3) return '#8fe0ff'
    if (h < 4) return '#ffd48a'
    const cloud = sin((x >> 1) + (y >> 1) * 0.7) + sin((z >> 1) * 0.9 - (y >> 1) * 0.8 + 1)
    return cloud > 1.25 ? '#5a35a8' : cloud > 0.8 ? '#33267a' : K[(y >> 2) % 3]
  }
  const body = new Vox(19, 24, 19)
  body.ball(9.5, 15, 7.4, 9.3, 8.6, 7.4, sky, 2.5).ball(9.5, 5.6, 9.8, 8.4, 5.8, 7.8, sky, 3)
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { // great pale eyes
    if ((i === 0 || i === 4) && (j === 0 || j === 5)) continue
    body.face(s ? 16 - i : 2 + i, 4 + j, i > 1 && i < 4 && j > 0 && j < 4 ? (i === 3 && j === 3 ? '#ffffff' : '#17171f') : j > 2 ? '#fff6c0' : '#ffd04a')
  }
  body.face(8, 3, '#8fe0ff').face(9, 2, '#8fe0ff').face(10, 3, '#8fe0ff')
  // One arm: out, down and curled up again at the tip, in the direction a.
  const arm = (a, k) => {
    const v = new Vox(21, 15, 21)
    for (let i = 0; i <= 44; i++) {
      const t = i / 44
      const r = t < 0.72 ? t * 13 : 9.4 + sin((t - 0.72) * 9) * 1.4
      const y = t < 0.72 ? 13 - 11.4 * sin(t * 2.1) : 1.6 + (t - 0.72) * (22 + k * 5)
      const w = t < 0.35 ? 1 : t < 0.8 ? 0.6 : 0.2
      const x = 10 + sin(a) * r
      const z = 10 + cos(a) * r
      v.box(round(x - w), round(y - w), round(z - w), round(x + w), round(y + w), round(z + w), t > 0.93 ? '#8fe0ff' : (i >> 2) % 3 === 0 ? '#5a35a8' : K[1])
    }
    return v.dye((x, y, z) => ((x * 73 + y * 151 + z * 199) % 89 === 0 ? '#ffffff' : y < 2 ? '#8a5ad8' : undefined))
  }
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 6.283 + 0.39
    return part(`t${i}`, arm(a, i % 3), [10.5, 13, 10.5], [sin(a) * 0.42, -0.02, cos(a) * 0.42 + 0.02])
  })
  const star = new Vox(7, 7, 3)
  star.box(3, 0, 1, 3, 6, 1, '#fff6c0').box(0, 3, 1, 6, 3, 1, '#fff6c0').box(2, 2, 0, 4, 4, 2, '#ffffff')
  const moon = new Vox(7, 7, 2)
  moon.ball(3.5, 3.5, 1, 3.5, 3.5, 2, '#ffe9a0').ball(5, 4.4, 1, 2.8, 2.8, 2, null)
  const S = { shade: [1, 1.05] }
  return {
    rig: 'float', hover: 0.3, orbit: 0.8, size: 0.82, color: '#7a4ce0', sparks: '#fff6c0',
    parts: [
      part('body', body, [9.5, 2, 9.5], [0, 1.35, 0], { shade: [0.95, 1.2] }),
      ...arms,
      part('orb0', star, [3.5, 3.5, 1.5], [1.55, 1.5, 0], S),
      part('orb1', moon, [3.5, 3.5, 1], [-0.78, 1.9, 1.34], S),
      part('orb2', star, [3.5, 3.5, 1.5], [-0.78, 1.2, -1.34], S),
    ],
  }
}

export default { clawdius, jellume, reefback, lurelight, mantaregent, leviathan, stormfin, abyssling }
