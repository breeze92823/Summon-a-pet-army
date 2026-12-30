// Zone 2: a hot sandstone valley running north to the Dune Tyrant's pit.
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { arena, backArch, createDoor, gateway } from './gate.js'
import { ground, nextFrame, pad, rock, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#d98a52', '#c9753f', '#e39d63', '#bd6838'], cap: '#f0c27a', rise: 5.6 },
  arena: { side: '#a35a2a', top: '#dba86a', ring: '#8a4a26', rim: '#ffcf5a' },
  gate: { wall: '#a85a30', cap: '#f0c27a', frame: '#c8743a', trim: '#8a4a26', slab: '#d9a566' },
}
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

export async function build(detail) {
  const L = WILD.canyon
  const rand = mulberry32(61)
  const b = new Builder()
  const { home } = L
  ground(b, -60, -120, 60, 72, '#f3d596', '#e8c37e')

  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-48, 40], [-49, 6], [-50, -32], [-43, -66], [-32, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'canyon', LOOK, sunDial)
  gateway(b, 'canyon', LOOK, sandPillar)
  const prev = backArch(b, 'canyon', LOOK)
  await nextFrame()

  arch(b, 30, 17, -0.5) // the Stone Arch
  arch(b, -32, -14, 0.4)
  for (const [x, z, s] of [[-26, 40, 1.8], [25, 46, 1.4], [42, 32, 1.6], [-40, -8, 2], [22, 10, 0.9], [-38, -44, 2.1], [38, -44, 2], [-16, -48, 1], [30, -68, 1.6], [-32, -76, 1.5]]) rock(b, x, z, rand, s, STONE)
  for (const [x, z, s] of [[-14, 36, 1], [11, 14, 0.8], [34, 4, 1.2], [-24, 2, 1], [-34, -26, 1.2], [14, -14, 0.9], [26, -36, 1.1], [-8, -34, 0.8], [40, 46, 1.2], [-42, 48, 1.1], [-26, -62, 1], [16, -56, 0.9]]) cactus(b, x, z, rand, s)
  for (const [x, z] of [[20, 34], [-34, -14], [36, -26], [-18, -26], [-40, 28], [12, -50]]) deadTree(b, x, z, rand)
  await nextFrame()
  bones(b, -9, 6, rand)
  bones(b, -20, -20, rand) // the Dragon Bones
  bones(b, -23, -16, rand)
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
  const group = b.finish()
  const door = createDoor('canyon', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    prev,
    motes: '#ffe2a8',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', x: home.x, y: 5.4, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    from: padOf('canyon'),
  }
}
// A sun with long rays, and the bones of those who challenged it around the edge.
function sunDial(b, x, z, r) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283
    const l = i & 1 ? 9 : 13
    b.poly(0.256, [[x + Math.sin(a + 0.13) * 5, z + Math.cos(a + 0.13) * 5], [x + Math.sin(a - 0.13) * 5, z + Math.cos(a - 0.13) * 5], [x + Math.sin(a) * l, z + Math.cos(a) * l]], i & 1 ? '#c98a4c' : '#ffb53a', { stud: false })
  }
  b.ring(x, 0.262, z, 0, 4.6, '#ffb53a', { seg: 24 })
  b.ring(x, 0.27, z, 2.6, 3.4, '#8a4a26', { seg: 24 })
  b.ring(x, 0.27, z, 0, 1.6, '#ffe27a', { seg: 18 })
  for (let i = 1; i < 12; i++) if (i !== 6) {
    const a = (i / 12) * 6.283
    b.box(x + Math.sin(a) * (r + 2.6), 0, z + Math.cos(a) * (r + 2.6), 1.6, 2.4 + (i % 3), 1.2, '#fff0d0', { yaw: a, rx: -0.3, stud: false })
  }
}
function sandPillar(b, x, z) {
  for (let i = 0; i < 6; i++) b.box(x, i * 2.6, z, 4.6 - i * 0.6, 2.7, 4.6 - i * 0.6, i & 1 ? '#c8743a' : '#e0a06a')
  b.box(x, 6.5, z + 2, 1.4, 1.4, 0.3, '#2fb8b0', { stud: false })
  b.box(x, 15.4, z, 1.5, 0.6, 1.5, '#8a4a26', { stud: false })
  b.box(x, 16, z, 0.9, 1.9, 0.9, '#ffb53a', { stud: false, glow: true })
}
function wobble(x, z, rx, rz) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * 6.283
    return [x + Math.sin(a) * rx, z + Math.cos(a) * rz]
  })
}
