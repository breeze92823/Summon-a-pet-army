// The rings around fallen pets: stand inside until the ring is full and the pet is saved.
import { Mesh, MeshBasicMaterial, RingGeometry } from 'three'
import { PET } from '../shared/balance.js'

const SEG = 48
const flat = (r0, r) => new RingGeometry(r0, r, SEG).rotateX(-Math.PI / 2)
const pool = []

function make(scene) {
  const mesh = (geo, color, opacity) => {
    const m = new Mesh(geo, new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }))
    m.renderOrder = 2
    scene.add(m)
    return m
  }
  const ring = { base: mesh(flat(PET.reach - 0.35, PET.reach), '#ffffff', 0.55), fill: mesh(flat(PET.reach - 0.42, PET.reach + 0.07), '#7ff06a', 1) }
  pool.push(ring)
  return ring
}

// list: [{ x, z, save: 0..1, left: s }]
export function drawRescue(scene, list, time) {
  for (let i = 0; i < Math.max(pool.length, list.length); i++) {
    const q = list[i]
    const r = pool[i] ?? make(scene)
    r.base.visible = r.fill.visible = !!q
    if (!q) continue
    r.base.position.set(q.x, 0.34, q.z)
    r.fill.position.set(q.x, 0.36, q.z)
    r.base.material.color.set(q.left < 4 ? '#ff5a4a' : '#ffffff')
    r.base.material.opacity = 0.5 + 0.3 * Math.sin(time * (q.left < 4 ? 14 : 7))
    r.fill.geometry.setDrawRange(0, Math.round(Math.min(1, q.save) * SEG) * 6)
  }
}
