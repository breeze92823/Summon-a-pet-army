// Collects the static bricks of a zone and merges them into a few big meshes, cut into square
// chunks so what is off screen is skipped. Colours are per vertex; studs come from the UVs.
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { STUD } from '../config.js'
import { FLAT_UV, glowMat, worldMat } from './materials.js'
import { rgb } from './voxel.js'

class Chunk {
  pos = []
  nor = []
  uv = []
  col = []
  idx = []
}

const m = new Matrix4()
const local = new Matrix4()
const q = new Quaternion()
const e = new Vector3()
const s = new Vector3()
const v = new Vector3()
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)
const q2 = new Quaternion()

// normal axis, u axis, v axis, sign
const FACES = [
  [1, 0, 2, 1], [0, 2, 1, 1], [0, 2, 1, -1], [2, 0, 1, 1], [2, 0, 1, -1], [1, 0, 2, -1],
]

export class Builder {
  constructor(cell = 44) {
    this.cell = cell
    this.chunks = { world: new Map(), glow: new Map() }
    this.stack = [new Matrix4()]
  }
  get top() {
    return this.stack[this.stack.length - 1]
  }
  // Everything built inside fn is placed at x, y, z and turned by yaw.
  at(x, y, z, yaw, fn) {
    this.stack.push(this.top.clone().multiply(m.makeRotationY(yaw).setPosition(x, y, z)))
    fn(this)
    this.stack.pop()
    return this
  }
  chunk(kind, x, z) {
    const key = `${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`
    const map = this.chunks[kind]
    let c = map.get(key)
    if (!c) map.set(key, (c = new Chunk()))
    return c
  }

  // A box standing on y. opts: yaw, rx, rz (lean), stud (true), glow, bottom (draw underside),
  // top (another colour for the top), shade (darken the lower edge of the sides).
  box(x, y, z, w, h, d, color, { yaw = 0, rx = 0, rz = 0, stud = true, glow = false, bottom = false, top = null, shade = 0.82, scale = 1 } = {}) {
    q.setFromAxisAngle(Y, yaw)
    if (rx) q.multiply(q2.setFromAxisAngle(X, rx))
    if (rz) q.multiply(q2.setFromAxisAngle(Z, rz))
    local.compose(e.set(x, y + h / 2, z), q, s.set(1, 1, 1)).premultiply(this.top)
    const c = this.chunk(glow ? 'glow' : 'world', local.elements[12], local.elements[14])
    const size = [w, h, d]
    const side = rgb(color)
    const cap = top ? rgb(top) : side
    for (let f = 0; f < 6; f++) {
      if (f === 5 && !bottom) continue
      const [a, u, t, sign] = FACES[f]
      const base = c.pos.length / 3
      const n = [0, 0, 0]
      n[a] = sign
      e.set(n[0], n[1], n[2]).transformDirection(local)
      const col = f === 0 ? cap : side
      const nu = Math.max(1, Math.round((size[u] / STUD) * scale))
      const nt = Math.max(1, Math.round((size[t] / STUD) * scale))
      for (let k = 0; k < 4; k++) {
        const pu = k === 1 || k === 2 ? 0.5 : -0.5
        const pt = k >= 2 ? 0.5 : -0.5
        const r = [0, 0, 0]
        r[a] = (sign * size[a]) / 2
        r[u] = pu * size[u]
        r[t] = pt * size[t]
        v.set(r[0], r[1], r[2]).applyMatrix4(local)
        c.pos.push(v.x, v.y, v.z)
        c.nor.push(e.x, e.y, e.z)
        if (stud) c.uv.push((pu + 0.5) * nu, (pt + 0.5) * nt)
        else c.uv.push(FLAT_UV, FLAT_UV)
        const dark = !glow && f > 0 && f < 5 && pt < 0 ? shade : 1
        c.col.push(col[0] * dark, col[1] * dark, col[2] * dark)
      }
      // Right-handed (u x t = +axis) for some faces, mirrored for the others.
      const right = (u + 1) % 3 === t
      if (right === sign > 0) c.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
      else c.idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
    }
    return this
  }

  // A prism / cone with flat sides standing on y. r1 = radius at the top.
  cyl(x, y, z, r0, r1, h, color, { seg = 12, glow = false, top = null, stud = false, yaw = 0, cap = true, shade = 0.85 } = {}) {
    local.makeTranslation(x, y, z).premultiply(this.top)
    const c = this.chunk(glow ? 'glow' : 'world', local.elements[12], local.elements[14])
    const side = rgb(color)
    const lid = top ? rgb(top) : side
    const slope = (r0 - r1) / h
    for (let i = 0; i < seg; i++) {
      const a0 = yaw + (i / seg) * Math.PI * 2
      const a1 = yaw + ((i + 1) / seg) * Math.PI * 2
      const am = (a0 + a1) / 2
      const base = c.pos.length / 3
      e.set(Math.sin(am), slope, Math.cos(am)).transformDirection(local)
      const ring = [[a0, r0, 0], [a1, r0, 0], [a1, r1, h], [a0, r1, h]]
      ring.forEach(([a, r, py], k) => {
        v.set(Math.sin(a) * r, py, Math.cos(a) * r).applyMatrix4(local)
        c.pos.push(v.x, v.y, v.z)
        c.nor.push(e.x, e.y, e.z)
        const wide = Math.max(1, Math.round((r0 * Math.PI * 2) / seg / STUD))
        if (stud) c.uv.push(k === 1 || k === 2 ? wide : 0, k >= 2 ? Math.max(1, Math.round(h / STUD)) : 0)
        else c.uv.push(FLAT_UV, FLAT_UV)
        const dark = !glow && k < 2 ? shade : 1
        c.col.push(side[0] * dark, side[1] * dark, side[2] * dark)
      })
      c.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
      if (cap && r1 > 0.001) {
        const b = c.pos.length / 3
        e.set(0, 1, 0).transformDirection(local)
        for (const [px, pz] of [[0, 0], [Math.sin(a0) * r1, Math.cos(a0) * r1], [Math.sin(a1) * r1, Math.cos(a1) * r1]]) {
          v.set(px, h, pz).applyMatrix4(local)
          c.pos.push(v.x, v.y, v.z)
          c.nor.push(e.x, e.y, e.z)
          if (stud) c.uv.push(px / STUD, pz / STUD)
          else c.uv.push(FLAT_UV, FLAT_UV)
          c.col.push(lid[0], lid[1], lid[2])
        }
        c.idx.push(b, b + 1, b + 2)
      }
    }
    return this
  }

  // A flat ring (or part of one) facing up.
  ring(x, y, z, r0, r1, color, { seg = 40, glow = false, from = 0, to = Math.PI * 2, stud = false } = {}) {
    local.makeTranslation(x, y, z).premultiply(this.top)
    const c = this.chunk(glow ? 'glow' : 'world', local.elements[12], local.elements[14])
    const col = rgb(color)
    for (let i = 0; i < seg; i++) {
      const a0 = from + ((to - from) * i) / seg
      const a1 = from + ((to - from) * (i + 1)) / seg
      const base = c.pos.length / 3
      for (const [a, r] of [[a0, r0], [a0, r1], [a1, r1], [a1, r0]]) {
        const px = Math.sin(a) * r
        const pz = Math.cos(a) * r
        v.set(px, 0, pz).applyMatrix4(local)
        c.pos.push(v.x, v.y, v.z)
        c.nor.push(0, 1, 0)
        if (stud) c.uv.push(px / STUD, pz / STUD)
        else c.uv.push(FLAT_UV, FLAT_UV)
        c.col.push(...col)
      }
      c.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    return this
  }

  // A flat polygon (convex, points [x, z] counter-clockwise from above) facing up.
  poly(y, points, color, { stud = true, glow = false } = {}) {
    let cx = 0
    let cz = 0
    for (const [x, z] of points) {
      cx += x / points.length
      cz += z / points.length
    }
    v.set(cx, y, cz).applyMatrix4(this.top)
    const c = this.chunk(glow ? 'glow' : 'world', v.x, v.z)
    const col = rgb(color)
    const base = c.pos.length / 3
    for (const [x, z] of points) {
      v.set(x, y, z).applyMatrix4(this.top)
      c.pos.push(v.x, v.y, v.z)
      c.nor.push(0, 1, 0)
      if (stud) c.uv.push(x / STUD, z / STUD)
      else c.uv.push(FLAT_UV, FLAT_UV)
      c.col.push(...col)
    }
    for (let i = 1; i < points.length - 1; i++) c.idx.push(base, base + i, base + i + 1)
    return this
  }

  // Finished mesh data (voxel.js meshVox) placed in the world, optionally tinted.
  add(data, x, y, z, yaw = 0, scale = 1, tint = null, glow = false) {
    q.setFromAxisAngle(Y, yaw)
    local.compose(e.set(x, y, z), q, typeof scale === 'number' ? s.set(scale, scale, scale) : s.set(...scale)).premultiply(this.top)
    const c = this.chunk(glow ? 'glow' : 'world', local.elements[12], local.elements[14])
    const base = c.pos.length / 3
    const t = tint ?? 1
    for (let i = 0; i < data.pos.length; i += 3) {
      v.set(data.pos[i], data.pos[i + 1], data.pos[i + 2]).applyMatrix4(local)
      c.pos.push(v.x, v.y, v.z)
      v.set(data.nor[i], data.nor[i + 1], data.nor[i + 2]).transformDirection(local)
      c.nor.push(v.x, v.y, v.z)
      c.col.push(data.col[i] * t, data.col[i + 1] * t, data.col[i + 2] * t)
    }
    for (const n of data.uv) c.uv.push(n)
    for (const n of data.idx) c.idx.push(n + base)
    return this
  }

  // One mesh per chunk and material.
  finish({ castShadow = true, receiveShadow = true } = {}) {
    const g = new Group()
    for (const kind of ['world', 'glow']) {
      for (const c of this.chunks[kind].values()) {
        if (!c.idx.length) continue
        const geo = new BufferGeometry()
        geo.setAttribute('position', new BufferAttribute(new Float32Array(c.pos), 3))
        geo.setAttribute('normal', new BufferAttribute(packNormals(c.nor), 3, true))
        geo.setAttribute('uv', new BufferAttribute(new Float32Array(c.uv), 2))
        geo.setAttribute('color', new BufferAttribute(new Float32Array(c.col), 3))
        geo.setIndex(new BufferAttribute(c.pos.length / 3 > 65535 ? new Uint32Array(c.idx) : new Uint16Array(c.idx), 1))
        const mesh = new Mesh(geo, kind === 'glow' ? glowMat : worldMat)
        mesh.castShadow = castShadow && kind === 'world'
        mesh.receiveShadow = receiveShadow && kind === 'world'
        mesh.matrixAutoUpdate = false
        g.add(mesh)
      }
    }
    this.chunks = null
    return g
  }
}

function packNormals(list) {
  const out = new Int8Array(list.length)
  for (let i = 0; i < list.length; i++) out[i] = Math.round(list[i] * 127)
  return out
}

// Frees a zone's own geometry. Shared materials stay.
export function disposeGroup(root) {
  root.traverse((o) => {
    if (o.isMesh || o.isPoints || o.isInstancedMesh) {
      if (!o.userData.shared) o.geometry.dispose()
      if (o.userData.ownMaterial) {
        o.material.map?.dispose()
        o.material.dispose()
      }
      if (o.isInstancedMesh) o.dispose()
    }
  })
}
