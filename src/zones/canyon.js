// Zone 2: a hot sandstone valley running north to the Dune Tyrant's pit.
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { cliffLine, ground, nextFrame, pad, rock, tuft } from './kit.js'

const RED = ['#d98a52', '#c9753f', '#e39d63', '#bd6838']
const STONE = ['#d08a55', '#e0a06a', '#b96f40']

function cactus(b, x, z, rand, s = 1) {
  const h = (3.4 + rand() * 2) * s
  const G = ['#4a9c58', '#57ad66']
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, 0, 0, 1.2 * s, h, 1.2 * s, G[0], { shade: 0.7 })
    b.box(0, h, 0, 0.8 * s, 0.3 * s, 0.8 * s, G[1])
    b.box(1.1 * s, h * 0.4, 0, 1.4 * s, 0.7 * s, 0.8 * s, G[1], { bottom: true })
    b.box(1.6 * s, h * 0.45, 0, 0.75 * s, h * 0.36, 0.75 * s, G[0])
    b.box(-1 * s, h * 0.55, 0, 1.2 * s, 0.65 * s, 0.75 * s, G[1], { bottom: true })
    b.box(-1.4 * s, h * 0.6, 0, 0.7 * s, h * 0.28, 0.7 * s, G[0])
    b.box(0.2, h + 0.2, 0.1, 0.7 * s, 0.35 * s, 0.7 * s, '#ff6f9c', { stud: false })
  })
  solidPole(x, 0, z, 0.9 * s, 5)
}
function deadTree(b, x, z, rand) {
  const c = '#8a6248'
  b.at(x, 0, z, rand() * 6.28, () => {
    b.box(0, 0, 0, 1, 4.6, 1, c, { rz: 0.08, shade: 0.7 })
    b.box(0.9, 3.4, 0, 2.6, 0.5, 0.5, c, { rz: 0.6, bottom: true })
    b.box(-0.9, 4, 0.1, 2.2, 0.45, 0.45, c, { rz: -0.7, bottom: true })
    b.box(1.9, 4.4, 0, 0.35, 1.5, 0.35, c)
    b.box(0, 0, 0.6, 0.6, 0.5, 1.6, c)
  })
  solidPole(x, 0, z, 0.7, 5)
}
function bones(b, x, z, rand) {
  b.at(x, 0, z, rand() * 6.28, () => {
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const k = 1 - Math.abs(i - 2) * 0.16
      b.box(s * 1.3 * k, 0, i * 1.1 - 2.2, 0.34, 1.9 * k, 0.34, '#fff3dc', { rz: s * 0.3, stud: false })
      b.box(s * 0.7 * k, 1.75 * k, i * 1.1 - 2.2, 1.3 * k, 0.32, 0.34, '#f0e2c4', { rz: -s * 0.35, stud: false })
    }
    b.box(0, 0, 3.6, 1.7, 1.3, 1.9, '#fff3dc', { stud: false })
    b.box(0, 0.5, 4.6, 1.1, 0.4, 0.14, '#3a2418', { stud: false })
    for (const s of [-1, 1]) b.box(s * 0.45, 0.8, 4.58, 0.4, 0.35, 0.14, '#3a2418', { stud: false })
  })
}
function arch(b, x, z, yaw) {
  b.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      b.box(s * 6, 0, 0, 4, 6, 4.4, STONE[0])
      b.box(s * 5.4, 5.6, 0, 3.6, 3.4, 4, STONE[2])
    }
    b.box(0, 8.4, 0, 13.4, 2.2, 3.8, STONE[1], { bottom: true })
    b.box(1.5, 10.4, 0, 7, 1.1, 3, STONE[0])
  })
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  for (const k of [-6, 6]) solidBox(x + c * k, 0, z - s * k, 4, 9, 4.4, yaw)
}

export async function buildCanyon(detail) {
  const L = WILD.canyon
  const rand = mulberry32(61)
  const b = new Builder()
  const { boss, home } = L
  ground(b, -60, -120, 60, 72, '#f3d596', '#e8c37e')

  const wall = { colors: RED, cap: '#f0c27a', rise: 5.6 }
  const west = [[-34, 66], [-48, 40], [-49, 6], [-50, -32], [-43, -66], [-30, -96], [-14, -106]]
  for (let i = 0; i < west.length - 1; i++) {
    for (const side of [1, -1]) {
      const ax = west[i][0] * side
      const bx = west[i + 1][0] * side
      const az = west[i][1]
      const bz = west[i + 1][1]
      let out = Math.atan2(az - bz, bx - ax)
      if (Math.sin(out) * (ax + bx) < 0) out += Math.PI
      cliffLine(b, rand, ax, az, bx, bz, out, wall)
    }
  }
  cliffLine(b, rand, -36, 66, 36, 66, 0, { ...wall, terraces: 2 })
  await nextFrame()

  // --- The Tyrant's pit and gate ---
  b.cyl(boss.x, 0, boss.z, boss.r, boss.r - 0.5, 0.22, '#a35a2a', { seg: 44, top: '#dba86a' })
  b.ring(boss.x, 0.23, boss.z, boss.r - 3.4, boss.r - 2, '#8a4a26', { seg: 44 })
  b.ring(boss.x, 0.23, boss.z, 5, 6.2, '#8a4a26', { seg: 30 })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283
    b.box(boss.x + Math.sin(a) * 11, 0.2, boss.z + Math.cos(a) * 11, 1.2, 0.05, 6, i & 1 ? '#c98a4c' : '#ffb53a', { yaw: a, stud: false })
    if (i !== 0 && i !== 6) b.box(boss.x + Math.sin(a) * (boss.r + 1.4), 0, boss.z + Math.cos(a) * (boss.r + 1.4), 1.6, 2.4 + (i % 3), 1.2, '#fff0d0', { yaw: a, rx: -0.3, stud: false })
  }
  solidPole(boss.x, -0.8, boss.z, boss.r - 0.2, 1)
  b.box(0, -0.5, -108, 42, 24, 8, '#a85a30', { shade: 0.75 })
  b.box(0, 23.4, -108, 44, 1.2, 9.4, '#f0c27a')
  b.box(0, 0, -103.6, 16, 18, 1.2, '#8a4a26')
  b.box(0, 0, -103, 12.6, 16, 0.9, '#3a2030')
  b.cyl(0, 6, -102.6, 0.01, 0.01, 0.01, '#ffb53a', { seg: 3 })
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283
    b.box(Math.sin(a) * 2.6, 8 + Math.cos(a) * 2.6, -102.4, 0.7, 1.7, 0.3, '#ffb53a', { rz: -a, stud: false, glow: true })
  }
  b.box(0, 7.4, -102.4, 2.4, 2.4, 0.3, '#ffd35a', { stud: false, glow: true })
  solidBox(0, 0, -105, 42, 24, 6)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.box(s * 18, i * 2.6, -92, 4.4 - i * 0.6, 2.7, 4.4 - i * 0.6, i & 1 ? '#c8743a' : '#e0a06a')
    b.box(s * 18, 15.4, -92, 0.9, 1.9, 0.9, '#ffb53a', { stud: false, glow: true })
    solidBox(s * 18, 0, -92, 4.6, 14, 4.6)
  }
  await nextFrame()

  arch(b, -30, 20, 0.5)
  arch(b, 32, -14, -0.4)
  for (const [x, z, s] of [[-26, 40, 1.8], [25, 46, 1.4], [38, 26, 2.1], [-40, -8, 2], [22, 10, 0.9], [-38, -44, 2.1], [38, -44, 2], [-16, -48, 1], [30, -68, 1.6], [-32, -76, 1.5]]) rock(b, x, z, rand, s, STONE)
  for (const [x, z, s] of [[-14, 36, 1], [11, 14, 0.8], [34, 4, 1.2], [-24, 2, 1], [-34, -26, 1.2], [14, -14, 0.9], [26, -36, 1.1], [-8, -34, 0.8], [40, 46, 1.2], [-42, 48, 1.1], [-26, -62, 1], [16, -56, 0.9]]) cactus(b, x, z, rand, s)
  for (const [x, z] of [[20, 34], [-34, -14], [36, -26], [-18, -26], [-40, 28], [12, -50]]) deadTree(b, x, z, rand)
  await nextFrame()
  bones(b, -9, 6, rand)
  bones(b, 20, -20, rand)
  if (detail > 0.5) bones(b, -26, -50, rand)
  for (let i = 0; i < 70 * detail; i++) tuft(b, (rand() - 0.5) * 88, 60 - rand() * 118, rand, '#c9a24e')
  for (let i = 0; i < 26 * detail; i++) {
    const x = (rand() - 0.5) * 84
    const z = 56 - rand() * 112
    b.box(x, 0, z, 0.5 + rand() * 0.7, 0.25 + rand() * 0.4, 0.5 + rand() * 0.6, STONE[i % 3], { yaw: rand() * 3 })
  }
  // A dry river bed with a few turquoise crystals
  for (let i = 0; i < 9; i++) b.poly(0.04, wobble(2 + Math.sin(i * 0.9) * 7, 30 - i * 10, 4.6, 6), '#dcb06e', { stud: false })
  for (const [x, z] of [[8, 34], [-6, -10], [10, -34], [-14, -60]]) for (let k = 0; k < 3; k++) b.cyl(x + k * 0.6, 0, z + (k % 2) * 0.5, 0.35, 0.05, 1.4 - k * 0.3, '#5fe0d0', { seg: 5, glow: true })

  pad(b, home.x, home.z, Math.PI, 3.4, 'canyon', true)
  return {
    group: b.finish(),
    motes: '#ffe2a8',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('canyon'),
  }
}
function wobble(x, z, rx, rz) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * 6.283
    return [x + Math.sin(a) * rx, z + Math.cos(a) * rz]
  })
}
