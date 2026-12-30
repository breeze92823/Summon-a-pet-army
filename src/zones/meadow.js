// Zone 1: a bright valley running north to the Grovewarden's gate.
import { Mesh } from 'three'
import { WILD, padOf } from '../shared/layout.js'
import { Builder } from '../gfx/builder.js'
import { waterMat } from '../gfx/materials.js'
import { mulberry32 } from '../textures.js'
import { arena, createDoor, gateway } from './gate.js'
import { birch, bush, flowers, ground, mushroom, nextFrame, pad, reed, rock, stump, tree, tuft, valleyWalls } from './kit.js'

const LOOK = {
  wall: { colors: ['#5069c8', '#5a75d4', '#4860bc', '#6480de'], cap: '#5cb03e' },
  arena: { side: '#7f9088', top: '#c9c6ae', rim: '#8dffb0' },
  gate: { wall: '#4257a8', cap: '#5cb03e', frame: '#8d98a8', trim: '#6f7c92', slab: '#a3957c' },
}

export async function build(detail) {
  const L = WILD.meadow
  const rand = mulberry32(20)
  const b = new Builder()
  const { home } = L
  ground(b, -60, -120, 60, 72, '#a0e86c', '#86d855')

  valleyWalls(b, rand, LOOK.wall, [[-34, 66], [-46, 44], [-50, 10], [-50, -30], [-44, -66], [-32, -96], [-20, -105]])
  await nextFrame()
  arena(b, 'meadow', LOOK, daisies)
  gateway(b, 'meadow', LOOK, vinePillar)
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
  const door = createDoor('meadow', LOOK)
  group.add(door.group)
  return {
    group,
    door,
    lamps: [],
    motes: '#fff6c0',
    labels: [{ text: 'HOME', sub: 'TO THE CAMP', color: '#ffffff', x: home.x, y: 4.6, z: home.z, size: 1.5 }],
    pads: [{ to: 'hub', x: home.x, z: home.z, r: 2 }],
    falls: { x: px + 12, z: pz - 4 },
    from: padOf('meadow'),
  }
}

// Four great daisies with leaves between them, as in a flower press.
function daisies(b, x, z, r) {
  for (let k = 0; k < 4; k++) {
    const a = k * 1.571 + 0.785
    const cx = x + Math.sin(a) * r * 0.5
    const cz = z + Math.cos(a) * r * 0.5
    for (let i = 0; i < 5; i++) {
      const q = a + (i / 5) * 6.283
      const petal = (d, w, l, y, c) => b.poly(y, oval(cx + Math.sin(q) * d, cz + Math.cos(q) * d, w, l, q), c, { stud: false })
      petal(3.1, 1.75, 2.7, 0.262, '#fffdf6')
      petal(3, 0.95, 1.6, 0.272, '#f6c3e6')
    }
    b.ring(cx, 0.285, cz, 0, 1.35, '#f7d02e', { seg: 16 })
    const l = k * 1.571
    b.poly(0.258, oval(x + Math.sin(l) * r * 0.66, z + Math.cos(l) * r * 0.66, 1.5, 4.6, l), '#3f9f45', { stud: true })
    b.poly(0.268, oval(x + Math.sin(l) * r * 0.66, z + Math.cos(l) * r * 0.66, 0.16, 4.2, l), '#2f7f38', { stud: false })
  }
  b.ring(x, 0.27, z, 0, 2.4, '#ffe27a', { seg: 20 })
  b.ring(x, 0.28, z, 0, 1.5, '#f7d02e', { seg: 20 })
}
const oval = (x, z, w, l, yaw) => Array.from({ length: 12 }, (_, i) => {
  const t = (i / 12) * 6.283
  const px = Math.sin(t) * w
  const pz = Math.cos(t) * l
  return [x + px * Math.cos(yaw) + pz * Math.sin(yaw), z - px * Math.sin(yaw) + pz * Math.cos(yaw)]
})

function vinePillar(b, px, pz, side) {
  b.box(px, 0, pz, 5, 1.4, 5, '#9aa4b4')
  b.box(px, 1.2, pz, 3.4, 17, 3.4, '#a9b3c0', { shade: 0.72 })
  for (const y of [6, 12]) b.box(px, y, pz, 3.9, 0.7, 3.9, '#5f8a72', { bottom: true })
  for (let i = 0; i < 9; i++) b.box(px + (i & 1 ? 1.1 : -1), 2 + i * 1.7, pz + 1.7, 0.9, 1.9, 0.4, '#3f9437', { yaw: 0.1 * (i % 3) })
  for (let i = 0; i < 5; i++) b.box(px - side * 1.75, 3 + i * 3, pz + (i & 1 ? 0.9 : -0.8), 0.4, 2.2, 0.8, '#4aa53f')
  b.box(px, 18, pz, 4.8, 1.2, 4.8, '#8d98a8')
  b.box(px, 19.1, pz, 4.2, 0.9, 4.2, '#4aa53f')
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7
    b.box(px + Math.sin(a) * 1.4, 19.8, pz + Math.cos(a) * 1.4, 1.2, 0.7 + (i % 3) * 0.35, 1.2, i % 4 === 3 ? '#ffd6e8' : '#ffffff', { yaw: a, stud: false })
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
