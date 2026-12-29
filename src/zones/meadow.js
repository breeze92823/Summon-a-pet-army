// Zone 1: a bright valley running north to the Mossgolem's gate.
import { Mesh } from 'three'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { mulberry32 } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { birch, bush, cliffLine, flowers, ground, mushroom, nextFrame, pad, reed, rock, stump, tree, tuft } from './kit.js'

const BLUE = ['#5069c8', '#5a75d4', '#4860bc', '#6480de']
const GRASS = '#5cb03e'

export async function buildMeadow(detail) {
  const L = WILD.meadow
  const rand = mulberry32(20)
  const b = new Builder()
  const { boss, home } = L
  ground(b, -60, -120, 60, 72, '#a0e86c', '#86d855')

  // --- Valley walls, wider in the middle ---
  const wall = { colors: BLUE, cap: GRASS }
  const west = [[-34, 66], [-46, 44], [-50, 10], [-50, -30], [-44, -66], [-30, -96], [-14, -106]]
  for (let i = 0; i < west.length - 1; i++) {
    for (const side of [1, -1]) {
      const ax = west[i][0] * side
      const bx = west[i + 1][0] * side
      const az = west[i][1]
      const bz = west[i + 1][1]
      // The normal pointing away from the valley's middle.
      let out = Math.atan2(az - bz, bx - ax)
      if (Math.sin(out) * (ax + bx) < 0) out += Math.PI
      cliffLine(b, rand, ax, az, bx, bz, out, wall)
    }
  }
  cliffLine(b, rand, -36, 66, 36, 66, 0, { ...wall, terraces: 2 })
  await nextFrame()

  // --- Boss arena and gate ---
  arena(b, boss.x, boss.z, boss.r)
  gate(b, 0, -105)
  await nextFrame()

  // --- Trees and rocks: the sides are full, the middle stays open ---
  for (const [x, z, s] of [[-40, 34, 1.15], [-34, 12, 1.05], [-41, -4, 1.25], [-31, -14, 1], [-40, -30, 1.2], [-26, -40, 0.95], [40, -12, 1.1], [38, -36, 1.2], [30, -56, 1], [-36, -58, 1.1], [42, 40, 1.1], [-26, 56, 1], [27, 56, 1.05], [-20, -18, 0.85]]) tree(b, x, z, rand, s)
  tree(b, -24, -62, rand, 2.5)
  for (const [x, z, s] of [[-14, -14, 0.9], [16, -8, 1], [27, 14, 1.15], [-12, -48, 0.95], [18, -34, 1], [32, -28, 0.9], [-30, 40, 1], [12, -56, 0.9]]) birch(b, x, z, rand, s)
  for (const [x, z, s] of [[24, 30, 2], [-33, 24, 1.8], [-38, -18, 1.5], [36, -46, 1.6], [-30, -72, 1.4], [33, -68, 1.5], [44, 22, 1.6], [16, 40, 0.7]]) rock(b, x, z, rand, s)
  await nextFrame()

  // --- Small things ---
  const some = (list) => list.slice(0, Math.ceil(list.length * detail))
  for (const [x, z, s, berry] of some([[-9, 22, 1], [8, 20, 1, 1], [-22, 26, 1.3], [12, 2, 1.1], [-16, 6, 1], [24, -4, 1.2, 1], [-4, -6, 0.9], [5, -26, 1.2], [-18, -34, 1.3, 1], [14, -44, 1], [-8, -56, 1], [28, 44, 1.3], [-18, 46, 1.1], [34, -4, 1.1], [-44, 20, 1.2]])) bush(b, x, z, rand, s, undefined, !!berry)
  for (const [x, z] of some([[-36, 28], [-34, 30], [-24, 8], [20, 12], [35, -18], [-10, -28], [24, -58], [-38, -44], [30, 50], [-28, -8], [9, -60]])) {
    mushroom(b, x, z, rand, 1.2)
    mushroom(b, x + 1.7, z + 0.8, rand, 0.8)
  }
  for (const [x, z] of [[17, 14], [-7, -20], [26, -40], [-29, 48]]) stump(b, x, z, rand)
  for (let i = 0; i < 20 * detail; i++) flowers(b, (rand() - 0.5) * 84, 58 - rand() * 112, rand, 4)
  for (let i = 0; i < 90 * detail; i++) tuft(b, (rand() - 0.5) * 90, 60 - rand() * 118, rand)

  // --- Pond with reeds and a waterfall ---
  const px = 37
  const pz = 6
  const water = new Builder(200)
  pond(b, water, px, pz, rand)
  await nextFrame()

  // --- The way back ---
  pad(b, home.x, home.z, Math.PI, 3.4, 'meadow', true)

  const group = b.finish()
  for (const w of water.finish({ castShadow: false }).children) {
    group.add(new Mesh(w.geometry, waterMat))
  }
  return {
    group,
    lamps: [],
    motes: '#fff6c0',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', color: '#ffffff', x: home.x, y: 4.6, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    falls: { x: px + 12, z: pz - 4 },
    from: padOf('meadow'),
  }
}

function arena(b, x, z, r) {
  b.cyl(x, 0, z, r, r - 0.4, 0.22, '#8d98a8', { seg: 48, top: '#c3cbd2' })
  b.ring(x, 0.23, z, r - 3.2, r - 1.6, '#e6b9cf', { seg: 48 })
  b.ring(x, 0.23, z, r - 6.4, r - 5.6, '#7fbd68', { seg: 48 })
  b.ring(x, 0.23, z, 5.4, 6.4, '#7fbd68', { seg: 32 })
  b.ring(x, 0.23, z, 0, 4.4, '#dfe5e2', { seg: 32 })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283
    b.box(x + Math.sin(a) * (r - 9.6), 0.2, z + Math.cos(a) * (r - 9.6), 1.5, 0.05, 4, i & 1 ? '#aab5bd' : '#e6b9cf', { yaw: a, stud: false })
  }
  solidPole(x, -0.8, z, r - 0.2, 1)
}

function gate(b, x, z) {
  b.box(x, -0.5, z - 3, 40, 25, 8, '#4257a8', { shade: 0.8 })
  b.box(x, 24, z - 3, 42, 1.4, 9.5, GRASS)
  b.box(x, 0, z + 1.4, 15, 19, 1.2, '#8d98a8', { shade: 0.75 })
  b.box(x, 0, z + 2, 12, 17, 0.9, '#c9ad7e', { shade: 0.8 })
  for (let i = 0; i < 4; i++) b.box(x, 2 + i * 4, z + 2.55, 12.3, 0.8, 0.3, '#a78a5e')
  b.box(x, 7, z + 2.7, 2.6, 2.6, 0.5, '#e8c46a', { stud: false })
  b.box(x, 7.5, z + 3, 1.4, 1.4, 0.4, '#7fbd68', { stud: false })
  solidBox(x, 0, z, 40, 30, 6)
  for (const side of [-1, 1]) {
    const px = side * 17
    const pz = z + 14
    b.box(px, 0, pz, 5, 1.4, 5, '#9aa4b4')
    b.box(px, 1.2, pz, 3.4, 17, 3.4, '#a9b3c0', { shade: 0.72 })
    for (let i = 0; i < 9; i++) b.box(px + (i & 1 ? 1.1 : -1), 2 + i * 1.7, pz + 1.7, 0.9, 1.9, 0.4, '#3f9437', { yaw: 0.1 * (i % 3) })
    for (let i = 0; i < 5; i++) b.box(px - side * 1.75, 3 + i * 3, pz + (i & 1 ? 0.9 : -0.8), 0.4, 2.2, 0.8, '#4aa53f')
    b.box(px, 18, pz, 4.6, 1.2, 4.6, '#8d98a8')
    b.box(px, 19.1, pz, 4, 0.9, 4, '#4aa53f')
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7
      b.box(px + Math.sin(a) * 1.3, 19.8, pz + Math.cos(a) * 1.3, 1.1, 0.7 + (i % 3) * 0.3, 1.1, i % 4 === 3 ? '#ffd6e8' : '#ffffff', { yaw: a, stud: false })
    }
    solidBox(px, 0, pz, 5, 18, 5)
  }
}

function pond(b, water, x, z, rand) {
  const pts = []
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283
    const r = 9 + Math.sin(a * 3) * 1.6
    pts.push([x + Math.sin(a) * r, z + Math.cos(a) * r * 0.85])
  }
  water.poly(0.16, pts, '#7fd8ff', { stud: true })
  b.poly(0.03, pts.map(([px, pz]) => [x + (px - x) * 0.98, z + (pz - z) * 0.98]), '#3f86c9', { stud: false })
  pts.forEach(([px, pz], i) => {
    b.box(px, -0.1, pz, 3.4, 0.55 + (i % 3) * 0.22, 1.5, i & 1 ? '#5a74cf' : '#6b86da', { yaw: (i / 14) * 6.283 })
    if (i % 2 === 0) for (let k = 0; k < 3; k++) reed(b, x + (px - x) * 0.86 + (rand() - 0.5) * 1.6, z + (pz - z) * 0.86 + (rand() - 0.5) * 1.6, rand)
  })
  for (const [dx, dz] of [[-2, 1.5], [2.6, -2], [0.5, 4], [-4, -2.5]]) {
    b.cyl(x + dx, 0.14, z + dz, 0.8, 0.75, 0.1, '#58b545', { seg: 9 })
    b.box(x + dx + 0.2, 0.22, z + dz, 0.4, 0.3, 0.4, '#ffb9dc', { stud: false, yaw: 0.6 })
  }
  // The falls drop from the cliff behind.
  for (let i = 0; i < 5; i++) b.box(x + 11.5, 0, z - 6 + i * 1.3, 1, 15 + (i % 2), 1.2, i & 1 ? '#bfeeff' : '#8fdcff', { stud: false, glow: true })
}
