// The boss's arena, the great door behind it and the arch back to the world before. Every world has
// its own version: a zone passes its colours (`look`) and draws its own pattern on the floor.
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { BOSSES, ZONES, zoneById } from '../shared/balance.js'
import { WILD } from '../shared/layout.js'
import { shake } from '../camera.js'
import { audio } from '../audio.js'
import { Builder } from '../gfx/builder.js'
import { fontReady } from '../gfx/fx.js'
import { SOFT } from '../textures.js'
import { solidBox, solidPole } from '../physics.js'
import { G } from '../game/ctx.js'

export const nextZone = (id) => ZONES.find((z) => z.needs === id) ?? null

// look.arena = { side, top, ring, rim }: stone edge, floor, inner ring, glowing rim. pattern(b, x, z, r)
// draws on the floor (y about 0.24) and must stay flat: creatures walk there.
export function arena(b, zone, look, pattern) {
  const { x, z, r } = WILD[zone].boss
  const a = look.arena
  b.cyl(x, 0, z, r + 1.6, r + 0.2, 0.2, a.side, { seg: 48, top: a.side })
  b.cyl(x, 0, z, r + 0.2, r, 0.23, a.side, { seg: 48, top: a.top })
  b.ring(x, 0.235, z, 0, r - 0.4, a.top, { seg: 48, stud: true })
  b.ring(x, 0.25, z, r - 1.5, r - 0.7, a.rim, { seg: 48, glow: true })
  if (a.ring) b.ring(x, 0.245, z, r - 2.6, r - 1.9, a.ring, { seg: 48 })
  pattern?.(b, x, z, r)
  solidPole(x, -0.8, z, r - 0.2, 1)
}

// The cliff with the doorway, and two pillars in front of the arena drawn by pillar(b, x, z, side).
// look.gate = { wall, cap, frame, trim, slab }
export function gateway(b, zone, look, pillar) {
  const D = WILD[zone].door
  const g = look.gate
  const z = D.z - 4 // the wall's face
  for (const s of [-1, 1]) {
    b.box(s * 13.6, -0.5, z - 4, 13.2, 25, 8, g.wall, { shade: 0.8 })
    b.box(s * 7.6, 0, z + 0.6, 2.4, 15.6, 3.4, g.frame, { shade: 0.75 })
    for (let i = 0; i < 4; i++) b.box(s * 7.6, 1.6 + i * 3.8, z + 0.7, 2.9, 0.7, 3.9, g.trim, { bottom: true })
  }
  b.box(0, 15.2, z - 4, 15, 9.3, 8, g.wall, { shade: 0.85, bottom: true })
  b.box(0, 14.6, z + 0.6, 18.6, 2.6, 3.8, g.frame, { bottom: true })
  b.box(0, 17, z + 0.7, 8, 1.6, 3, g.trim)
  b.box(0, 24.4, z - 4, 42, 1.3, 9.6, g.cap)
  b.box(0, 0, z - 6.5, 14, 16, 1, '#20202c', { stud: false }) // the dark behind the door
  solidBox(0, 0, z - 4, 41, 30, 8)
  for (const s of [-1, 1]) solidBox(s * 7.6, 0, z + 0.6, 2.4, 15, 3.4)
  for (const s of [-1, 1]) {
    pillar(b, s * 19, WILD[zone].boss.z + WILD[zone].boss.r + 4, s)
    solidBox(s * 19, 0, WILD[zone].boss.z + WILD[zone].boss.r + 4, 4.6, 18, 4.6)
  }
}

function sign(lines, w = 512, h = 420) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  const draw = () => {
    const g = c.getContext('2d', SOFT)
    g.fillStyle = '#d9bd86'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${i & 1 ? '255,240,200' : '150,110,60'},0.09)`
      g.beginPath()
      g.ellipse((i * 137) % w, (i * 71) % h, 30 + (i % 5) * 14, 16 + (i % 7) * 6, i, 0, 7)
      g.fill()
    }
    g.strokeStyle = '#8a6234'
    g.lineWidth = 16
    g.strokeRect(8, 8, w - 16, h - 16)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    for (const [text, y, size, color] of lines) {
      let px = size
      do g.font = `700 ${px--}px Fredoka, sans-serif`
      while (g.measureText(text).width > w - 60 && px > 16)
      g.lineWidth = px * 0.24
      g.strokeStyle = '#2b1a12'
      g.strokeText(text, w / 2, y)
      g.fillStyle = color
      g.fillText(text, w / 2, y)
    }
    tex.needsUpdate = true
  }
  draw()
  fontReady.then(draw)
  return tex
}
const plane = (w, h, mat) => {
  const m = new Mesh(new PlaneGeometry(w, h), mat)
  m.userData.ownMaterial = true
  return m
}
// Light that pours out of the open door, in the colour of the world behind it.
function glowTexture(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d', SOFT)
  const q = g.createRadialGradient(64, 74, 6, 64, 74, 92)
  q.addColorStop(0, '#ffffff')
  q.addColorStop(0.35, '#fffbe6')
  q.addColorStop(1, color)
  g.fillStyle = q
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

const H = 14.4
// The door itself: it moves, so it is not merged into the scenery. Whether it is open is each
// player's own business: main.js calls set() from their save.
export function createDoor(zone, look) {
  const next = nextZone(zone)
  const soon = !next || next.soon
  const D = WILD[zone].door
  const g = look.gate
  const root = new Group()
  root.position.set(D.x, 0, D.z - 4)

  const b = new Builder(400)
  b.box(0, 0, 0.6, 12.9, H, 1.5, g.slab, { shade: 0.72 })
  for (let i = 0; i < 3; i++) b.box(0, 1 + i * 5.6, 1.4, 12.9, 0.9, 0.5, g.trim)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * 5.6, 2.4 + i * 3.1, 1.5, 0.8, 0.8, 0.5, g.frame, { stud: false })
  const runes = new Builder(400)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    runes.box(s * 7.6, 2.6 + i * 2.5, 2.42, 0.34, 1.3, 0.1, next?.color ?? '#ffe27a', { glow: true, stud: false, rz: i & 1 ? 0.5 : -0.5 })
    runes.box(s * 7.6, 3 + i * 2.5, 2.44, 1, 0.3, 0.1, next?.color ?? '#ffe27a', { glow: true, stud: false, rz: i & 1 ? 0.2 : -0.3 })
  }
  // A line of light under and beside the slab: a first glimpse of what is behind.
  const slit = new Builder(400)
  for (const s of [-1, 1]) slit.box(s * 6.42, 0, 0.9, 0.14, H, 0.1, next?.color ?? '#ffe27a', { glow: true, stud: false })
  const slab = new Group()
  slab.add(b.finish(), slit.finish())
  const paper = plane(8.6, 7, new MeshBasicMaterial({ map: sign(soon ? [[next ? `ZONE ${next.n}` : 'BEYOND', 92, 60, '#ffe27a'], [next?.name.toUpperCase() ?? '???', 180, 86, '#ffffff'], ['COMING SOON', 310, 54, '#ffb35c']] : [[`ZONE ${next.n}`, 78, 56, '#ffe27a'], [next.name.toUpperCase(), 156, 92, '#ffffff'], ['Defeat', 250, 42, '#ffd9a0'], [BOSSES[zone].name.toUpperCase(), 318, 58, '#ff9b84']]) }))
  paper.position.set(0, 8.2, 1.72)
  slab.add(paper)
  const lockB = new Builder(400)
  lockB.box(0, 0, 0, 2.6, 2.2, 0.9, '#ffc53a', { stud: false, bottom: true })
  lockB.box(0, 0.5, 0.5, 0.5, 1, 0.12, '#3a2418', { stud: false })
  for (const s of [-1, 1]) lockB.box(s * 0.85, 2, 0, 0.45, 1.5, 0.5, '#c9d0dc', { stud: false })
  lockB.box(0, 3.3, 0, 2.15, 0.45, 0.5, '#c9d0dc', { stud: false, bottom: true })
  const lock = lockB.finish()
  lock.matrixAutoUpdate = true
  lock.position.set(0, 1.3, 2)
  slab.add(lock)
  const light = plane(12.9, H, new MeshBasicMaterial({ map: glowTexture(next?.color ?? '#ffe27a'), fog: false }))
  light.position.set(0, H / 2, -1.2)
  light.visible = false
  const runeMesh = runes.finish()
  runeMesh.visible = false
  root.add(slab, light, runeMesh)

  let open = false
  let t = -1 // s since it began to open
  const at = { x: D.x, z: D.z - 2 }
  function pose(k) {
    slab.position.y = -(H + 0.6) * k
    slab.visible = k < 1
    light.visible = runeMesh.visible = open
  }
  return {
    group: root,
    next, soon, at,
    get open() {
      return open
    },
    get moving() {
      return t >= 0
    },
    // animate: the moment it is won. Otherwise it simply stands open or closed.
    set(on, animate = false) {
      if (on === open) return
      open = on && !soon
      lock.visible = !open || animate
      t = open && animate ? 0 : -1
      pose(open && !animate ? 1 : 0)
    },
    update(dt) {
      if (open && Math.random() < dt * 9) G.particles.spawn(at.x + (Math.random() - 0.5) * 11, 0.4 + Math.random() * 9, at.z, (Math.random() - 0.5) * 0.6, 0.5, 1.6 + Math.random(), 1.8, 0.16, 0.34, next.color, 2, 0.9)
      if (t < 0) return
      const was = t
      t += dt
      const hit = (s) => was < s && t >= s
      if (hit(0.25)) {
        lock.visible = false
        audio.play('lockbreak', { vary: 0 })
        G.particles.burst(at.x, 2.6, at.z + 1, ['#ffc53a', '#c9d0dc', '#ffffff'], 26, 9)
        shake(0.2)
      }
      if (hit(0.7)) {
        audio.play('door', { vary: 0 })
        shake(0.22)
      }
      if (t > 0.7) {
        const k = Math.min(1, (t - 0.7) / 2.1)
        pose(k * k * (3 - 2 * k))
        slab.position.x = Math.sin(t * 60) * 0.05 * (1 - k)
        if (Math.random() < dt * 40) G.particles.dust(at.x + (Math.random() - 0.5) * 12, 0.1, at.z + 0.8, 2, '#d9cdb4')
        if (Math.random() < dt * 14) G.particles.spawn(at.x + (Math.random() - 0.5) * 12, H + 0.8, at.z, 0, -1, 0.4, 1.3, 0.5, 1.1, '#cfc4ae', 7, 0, -7)
        if (Math.floor(t / 0.35) !== Math.floor(was / 0.35)) shake(0.09 * (1 - k))
        if (k >= 1) {
          t = -1
          pose(1)
          G.particles.burst(at.x, 5, at.z + 1, [next.color, '#ffffff', '#ffe27a'], 40, 13)
        }
      }
    },
  }
}

// The arch back to the world before, beside the arrival point.
export function backArch(b, zone, look) {
  const prev = zoneById(zone).needs
  if (!prev) return null
  const { x, z } = WILD[zone].back
  const g = look.gate
  for (const s of [-1, 1]) {
    b.box(x + s * 2.7, 0, z, 1.3, 5.4, 1.5, g.frame)
    b.box(x + s * 2.7, 0, z, 1.8, 0.8, 2, g.trim)
    solidBox(x + s * 2.7, 0, z, 1.3, 5, 1.5)
  }
  b.box(x, 5.2, z, 7.4, 1.1, 1.9, g.frame, { bottom: true })
  b.box(x, 6.2, z, 4, 0.7, 1.4, g.trim)
  b.box(x, 0, z + 0.3, 4.2, 5.2, 0.12, zoneById(prev).color, { glow: true, stud: false })
  b.box(x, 0.2, z + 0.2, 3, 4.2, 0.12, '#ffffff', { glow: true, stud: false })
  solidBox(x, 0, z + 0.9, 5.4, 5, 0.6)
  return prev
}
