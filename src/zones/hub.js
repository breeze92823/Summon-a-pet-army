// The hub: a round arena in blue cliffs, the plaza with its ring of pads around the Fuse Altar,
// six camps, and shops and machines between them.
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace } from 'three'
import { BOSSES, DRUM, DRUMS, PLOTS, zoneById } from '../shared/balance.js'
import { fmt } from '../shared/rules.js'
import { BUILDINGS, HUB, PADS, PLOT, PLOT_SPOTS, plotToWorld } from '../shared/layout.js'
import { Builder, disposeGroup } from '../gfx/builder.js'
import { fontReady } from '../gfx/fx.js'
import { SOFT, mulberry32 } from '../textures.js'
import { solidPole } from '../physics.js'
import { BUILD } from './buildings.js'
import { birch, bush, cliffLine, flowers, ground, nextFrame, pad, tree } from './kit.js'
import { buildDrum, buildPlot, drumColor, plotColliders } from './plot.js'

const BLUE = ['#5069c8', '#5a75d4', '#4860bc', '#6480de']

export async function build(detail, ctx) {
  const rand = mulberry32(99)
  const b = new Builder(130)
  const R = HUB.radius
  ground(b, -120, -120, 120, 120, '#a0e86c', '#93df60', (x, z) => Math.hypot(x, z) < R + 9)
  const N = 22
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2
    const a1 = ((i + 1) / N) * Math.PI * 2
    cliffLine(b, rand, Math.sin(a0) * R, Math.cos(a0) * R, Math.sin(a1) * R, Math.cos(a1) * R, (a0 + a1) / 2, { colors: BLUE, cap: '#5cb03e', terraces: 3, step: 15, depth: 7 })
  }
  await nextFrame()

  // --- Plaza, pads, altar ---
  b.cyl(0, 0, 0, HUB.plaza, HUB.plaza - 0.5, 0.16, '#a9b8dc', { seg: 24, top: '#d3dcf2' })
  b.ring(0, 0.17, 0, HUB.plaza - 2.2, HUB.plaza - 1.5, '#bcc8e6', { seg: 24 })
  b.ring(0, 0.17, 0, 15.6, 16.2, '#bcc8e6', { seg: 40 })
  const open = new Set(ctx.zones)
  const labels = []
  for (const p of PADS) {
    const z = zoneById(p.zone)
    const on = open.has(p.zone) && !z.soon
    b.at(0, 0.1, 0, 0, () => pad(b, p.x, p.z, p.a, HUB.padRadius, p.zone, on))
    labels.push({
      text: z.name.toUpperCase(), sub: `ZONE ${z.n}`, subColor: z.color, color: '#ffffff',
      lock: on ? '' : z.soon ? 'COMING SOON' : `BEAT ${BOSSES[z.needs].name.toUpperCase()}`, x: p.x, y: 6.3, z: p.z, size: 2.7, far: 75,
    })
  }
  altar(b)
  labels.push({ text: 'Fuse Altar', color: '#7ce8ff', lock: 'COMING SOON', lockColor: '#3a5f8a', x: 0, y: 9.4, z: 0, size: 3.2, far: 95 })
  solidPole(0, 0, 0, HUB.altar, 2.5)
  await nextFrame()

  // --- Shops and machines ---
  const triggers = []
  for (const [id, s] of Object.entries(BUILDINGS)) {
    b.at(s.x, 0, s.z, s.yaw, () => BUILD[id](b, rand))
    solidPole(s.x, 0, s.z, s.r * 0.72, 8)
    const names = { upgrades: ['UPGRADES', '#ffd84a'], shop: ['SHOP', '#ffb35c'], tips: ['TIPS', '#ffe27a'], board: ['TOP INCOME', '#ffd84a'] }
    const [text, color] = names[id] ?? [s.soon.toUpperCase(), s.color]
    labels.push({ text, color, lock: s.soon ? 'COMING SOON' : '', lockColor: '#3a5f8a', x: s.x, y: id === 'board' ? 12.6 : 10.8, z: s.z, size: 3, far: 130 })
    if (['upgrades', 'shop', 'tips'].includes(id)) {
      // The yellow circle in front opens the window.
      const d = s.r + 1.6
      const tx = s.x + Math.sin(s.yaw) * d
      const tz = s.z + Math.cos(s.yaw) * d
      b.ring(tx, 0.08, tz, 2.1, 2.5, '#ffe14a', { seg: 26, glow: true })
      b.ring(tx, 0.06, tz, 0, 2.1, '#f7ef7a', { seg: 26 })
      triggers.push({ id, x: tx, z: tz, r: 2.2 })
    }
    await nextFrame()
  }

  // --- Greenery along the cliffs ---
  const blocked = (x, z) => Object.values(BUILDINGS).some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 5) || PLOT_SPOTS.some((s) => Math.hypot(s.x - x, s.z - z) < 25)
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + rand() * 0.1
    const r = R - 6 - rand() * 8
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    if (blocked(x, z)) continue
    if (i % 3 === 0) tree(b, x, z, rand, 0.95 + rand() * 0.3)
    else if (i % 3 === 1) birch(b, x, z, rand, 0.9)
    else if (rand() < detail) bush(b, x, z, rand, 1.2, undefined, i % 2 === 0)
  }
  for (let i = 0; i < 26 * detail; i++) {
    const a = rand() * 6.28
    const r = 40 + rand() * 54
    if (!blocked(Math.sin(a) * r, Math.cos(a) * r)) flowers(b, Math.sin(a) * r, Math.cos(a) * r, rand, 4)
  }
  await nextFrame()

  const group = b.finish()
  const board = leaderboardBoard()
  group.add(board.mesh)

  // --- Camps ---
  const plots = PLOT_SPOTS.map((s, i) => {
    const root = new Group()
    root.position.set(s.x, 0, s.z)
    root.rotation.y = s.yaw
    group.add(root)
    plotColliders((x, z) => plotToWorld(i, x, z), s.yaw)
    const drum = new Group()
    drum.position.set(PLOT.drum.x, 0.4, PLOT.drum.z)
    root.add(drum)
    return { i, root, drum, body: null, key: '', drumKey: -1, wobble: 0, wobbleV: 0, }
  })
  const campLabels = PLOT_SPOTS.map((s) => labels.push({ text: 'FREE CAMP', color: '#c9d3e8', x: s.x, y: 8, z: s.z, size: 2.6, far: 120 }) - 1)
  const signAt = (spot, y) => {
    const p = plotToWorld(ctx.plot, spot.x, spot.z)
    return { x: p.x, y, z: p.z, size: 2, far: 42 }
  }
  const drumSign = labels.push({ text: '', ...signAt(PLOT.drumSign, 4) }) - 1
  const plotSign = labels.push({ text: '', ...signAt(PLOT.plotSign, 4) }) - 1

  // The ring around the own drum fills up while it cannot be beaten yet.
  const RING = 48
  const own = plotToWorld(ctx.plot, PLOT.drum.x, PLOT.drum.z)
  const rings = [['#2b1a12', 0.45, 0.49], ['#ffe27a', 1, 0.52]].map(([color, opacity, y]) => {
    const m = new Mesh(new RingGeometry(1.95, 2.35, RING).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }))
    m.userData.ownMaterial = true
    m.position.set(own.x, y, own.z)
    group.add(m)
    return m
  })
  const ring = rings[1]
  let ready = 1
  let pulse = 0

  const zone = {
    group, labels, board, lockedText,
    torches: PLOT_SPOTS.flatMap((_, i) => [-1, 1].map((k) => ({ ...plotToWorld(i, k * 3.2, PLOT.drum.z - 2.4), y: 3.2 }))),
    motes: '#fff6c0',
    pads: PADS.map((p) => ({ to: p.zone, x: p.x, z: p.z, r: HUB.padRadius * 0.55 })),
    triggers,
    plots,
    ring,
    // k: 0 right after a beat .. 1 ready again
    setRing(k) {
      if (k >= 1 && ready < 1) pulse = 1
      ready = k
      ring.geometry.setDrawRange(0, Math.round(k * RING) * 6)
    },
    // who: { name, plot, plotLv, drumLv } of a camp's owner, or null when it is free.
    setPlot(i, who) {
      const pl = plots[i]
      const mine = i === ctx.plot
      const level = who?.plotLv ?? 0
      const key = `${level}:${mine}`
      if (pl.key !== key) {
        pl.key = key
        if (pl.body) {
          pl.root.remove(pl.body)
          disposeGroup(pl.body)
        }
        pl.body = buildPlot(level, mine)
        pl.root.add(pl.body)
        this.applyPreset?.(ctx.preset())
      }
      const drumLv = who?.drumLv ?? 0
      if (pl.drumKey !== drumLv) {
        pl.drumKey = drumLv
        for (const c of [...pl.drum.children]) {
          pl.drum.remove(c)
          disposeGroup(c)
        }
        pl.drum.add(buildDrum(drumLv))
        this.applyPreset?.(ctx.preset())
      }
      this.labelSet.set(this.labelIds[campLabels[i]], { text: who ? `${who.name.toUpperCase().slice(0, 16)}'S CAMP` : 'FREE CAMP', color: mine ? '#8dffb0' : who ? '#ffffff' : '#c9d3e8' })
      if (mine && who) {
        const d = DRUMS[drumLv + 1]
        const p = PLOTS[level + 1]
        this.labelSet.set(this.labelIds[drumSign], { sub: d ? 'UPGRADE DRUM' : 'DRUM', text: d ? `$${fmt(d.cost)}` : 'MAX', color: '#ffd84a' })
        this.labelSet.set(this.labelIds[plotSign], { sub: p ? 'UPGRADE CAMP' : 'CAMP', text: p ? `$${fmt(p.cost)}` : 'MAX', color: '#ffd84a' })
      }
    },
    drumColor,
    // The first visit after a boss fell: light shoots up from the new pad. Returns where it is.
    unlockAt: (id) => PADS.find((p) => p.zone === id),
    strike(i) {
      plots[i].wobbleV = -9
    },
    update(dt, now) {
      for (const p of plots) {
        if (p.wobble === 0 && p.wobbleV === 0) continue
        p.wobbleV += (-p.wobble * 420 - p.wobbleV * 13) * dt
        p.wobble += p.wobbleV * dt
        if (Math.abs(p.wobble) < 0.002 && Math.abs(p.wobbleV) < 0.05) p.wobble = p.wobbleV = 0
        p.drum.scale.set(1 - p.wobble * 0.5, 1 + p.wobble, 1 - p.wobble * 0.5)
      }
      pulse = Math.max(0, pulse - dt * 4)
      const k = 1 + pulse * 0.18
      ring.scale.set(k, 1, k)
      ring.material.opacity = ready >= 1 ? 1 : 0.6
    },
  }
  return zone
}

function altar(b) {
  const g = '#e0ac3a'
  for (const [r, y, h, c, t] of [[8.4, 0, 0.7, '#5a6b96', '#7486b4'], [6.7, 0.6, 0.7, '#4d5c86', '#8797c2'], [4.9, 1.2, 0.5, '#5a6b96', '#97a6cf']]) b.cyl(0, y, 0, r, r - 0.15, h, c, { seg: 8, top: t, yaw: 0.39 })
  b.ring(0, 1.31, 0, 5.3, 5.6, g, { seg: 8, from: 0.39, to: 6.673 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283
    b.box(Math.sin(a) * 7.8, 0.2, Math.cos(a) * 7.8, 0.6, 0.35, 0.2, g, { yaw: a, stud: false })
  }
  b.cyl(0, 1.6, 0, 0.9, 0.7, 0.9, g, { seg: 8 })
  b.cyl(0, 2.4, 0, 1.2, 2.7, 0.9, '#4a4f6e', { seg: 12, top: '#7ce8ff' })
  b.cyl(0, 3.25, 0, 2.8, 2.8, 0.2, g, { seg: 12, cap: false })
  b.ring(0, 3.32, 0, 0, 2.6, '#7ce8ff', { seg: 14, glow: true })
  // A twisting flame of blue light
  for (let i = 0; i < 16; i++) {
    const t = i / 16
    const a = t * 7
    const r = 1.25 * (1 - t * 0.6)
    b.box(Math.sin(a) * r, 3.3 + t * 3.9, Math.cos(a) * r, 0.62 - t * 0.3, 0.55, 0.62 - t * 0.3, i & 1 ? '#a8f4ff' : '#6fe0ff', { yaw: a, stud: false, glow: true })
    b.box(-Math.sin(a) * r, 3.3 + t * 3.9, -Math.cos(a) * r, 0.5 - t * 0.25, 0.5, 0.5 - t * 0.25, '#d6fbff', { yaw: a, stud: false, glow: true })
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283 + 0.785
    const x = Math.sin(a) * 6
    const z = Math.cos(a) * 6
    b.cyl(x, 1.2, z, 0.75, 0.6, 1.3, '#4d5c86', { seg: 8, top: g })
    b.box(x + Math.sin(a) * 0.62, 1.5, z + Math.cos(a) * 0.62, 0.5, 0.18, 0.12, '#7ce8ff', { yaw: a, stud: false, glow: true })
    b.box(x + Math.sin(a) * 0.62, 1.34, z + Math.cos(a) * 0.62, 0.18, 0.5, 0.12, '#7ce8ff', { yaw: a, stud: false, glow: true })
    b.box(x, 2.55, z, 0.85, 0.85, 0.85, '#ffffff', { yaw: a, stud: false, glow: true })
    for (const s of [-1, 1]) b.box(x + Math.cos(a) * s * 0.6, 2.5, z - Math.sin(a) * s * 0.6, 0.18, 0.9, 0.3, g, { yaw: a, stud: false })
  }
}

// The Top Income board: a painted sign, redrawn when the rankings arrive.
function leaderboardBoard() {
  const s = BUILDINGS.board
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d', SOFT)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  const mesh = new Mesh(new PlaneGeometry(8.6, 8.6), new MeshBasicMaterial({ map: tex }))
  mesh.userData.ownMaterial = true
  mesh.position.set(s.x + Math.sin(s.yaw) * 0.62, 6.2, s.z + Math.cos(s.yaw) * 0.62)
  mesh.rotation.y = s.yaw
  let rows = []
  function draw() {
    g.fillStyle = '#f4e6c4'
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#8d5a30'
    g.fillRect(0, 0, 512, 74)
    g.fillStyle = '#ffd84a'
    g.font = '700 42px Fredoka, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('TOP INCOME', 256, 40)
    g.font = '600 27px Fredoka, sans-serif'
    for (let i = 0; i < 10; i++) {
      const y = 98 + i * 42
      g.fillStyle = i & 1 ? '#eeddb4' : '#fbf0d4'
      g.fillRect(12, y - 20, 488, 40)
      g.fillStyle = ['#e0a020', '#9aa3b4', '#c07a3e'][i] ?? '#7a5a36'
      g.textAlign = 'left'
      g.fillText(`${i + 1}`, 24, y)
      const r = rows[i]
      g.fillStyle = '#3a2418'
      g.fillText(r ? r.name.slice(0, 18) : '-', 70, y)
      g.textAlign = 'right'
      g.fillStyle = '#c1521f'
      g.fillText(r ? `$${fmt(r.value)}/s` : '', 488, y)
    }
    tex.needsUpdate = true
  }
  fontReady.then(draw)
  return {
    mesh,
    set(list) {
      rows = list
      draw()
    },
  }
}
export const lockedText = (id, zones) => {
  const z = zoneById(id)
  if (z.soon) return `${z.name} is coming soon`
  return zones.includes(z.id) ? '' : `Beat ${BOSSES[z.needs].name} in ${zoneById(z.needs).name} to open ${z.name}`
}
