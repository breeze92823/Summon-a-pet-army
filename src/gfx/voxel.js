// Voxel models: fill a small grid with colours, get one mesh back. Hidden faces are dropped and
// neighbouring faces of one colour are merged (greedy meshing), so a detailed model stays cheap.
import { BufferAttribute, BufferGeometry, Color } from 'three'

const tmp = new Color()
const linear = new Map() // css colour -> [r, g, b] in linear space
export function rgb(css) {
  let v = linear.get(css)
  if (!v) {
    tmp.set(css)
    linear.set(css, (v = [tmp.r, tmp.g, tmp.b]))
  }
  return v
}

export class Vox {
  constructor(w, h, d) {
    this.w = w
    this.h = h
    this.d = d
    this.data = new Uint8Array(w * h * d)
    this.palette = ['']
  }
  color(css) {
    let i = this.palette.indexOf(css, 1)
    if (i < 0) i = this.palette.push(css) - 1
    return i
  }
  at(x, y, z) {
    return x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.h || z >= this.d ? 0 : this.data[x + this.w * (y + this.h * z)]
  }
  set(x, y, z, css) {
    if (x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.h || z >= this.d) return this
    this.data[x + this.w * (y + this.h * z)] = css ? this.color(css) : 0
    return this
  }
  // Runs fn(x, y, z, filled) for every cell; a returned colour is painted, null clears, undefined keeps.
  each(fn) {
    for (let z = 0; z < this.d; z++) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = fn(x, y, z, this.at(x, y, z) > 0)
      if (c !== undefined) this.set(x, y, z, c)
    }
    return this
  }
  // Inclusive box, in cells.
  box(x0, y0, z0, x1, y1, z1, css) {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, z, css)
    return this
  }
  // Superellipsoid around a centre in cell units (e = 2 round, higher = boxier).
  ball(cx, cy, cz, rx, ry, rz, css, e = 2) {
    return this.each((x, y, z) => {
      const v = Math.abs((x + 0.5 - cx) / rx) ** e + Math.abs((y + 0.5 - cy) / ry) ** e + Math.abs((z + 0.5 - cz) / rz) ** e
      return v <= 1 ? (typeof css === 'function' ? css(x, y, z) : css) : undefined
    })
  }
  // Recolours filled cells only.
  dye(fn) {
    return this.each((x, y, z, on) => (on ? fn(x, y, z) ?? undefined : undefined))
  }
  // Paints the first filled cell seen from the front (+Z) at x, y.
  face(x, y, css, depth = 1) {
    for (let z = this.d - 1; z >= 0; z--) {
      if (!this.at(x, y, z)) continue
      for (let k = 0; k < depth; k++) this.set(x, y, z - k, css)
      return this
    }
    return this
  }
  // Copies the left half (low x) onto the right.
  mirror() {
    for (let z = 0; z < this.d; z++) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) this.set(this.w - 1 - x, y, z, this.palette[this.at(x, y, z)])
    return this
  }
}

// { pos, nor, uv, col, idx } with `pivot` (cells) at the origin and `unit` metres per cell.
// uvScale: texture tiles per cell. shade: brightness at the bottom and the top of the model.
export function meshVox(v, { unit = 0.1, pivot = [v.w / 2, 0, v.d / 2], uvScale = 1, shade = [0.74, 1.06], flip = false } = {}) {
  const out = { pos: [], nor: [], uv: [], col: [], idx: [] }
  const dims = [v.w, v.h, v.d]
  const p = [0, 0, 0]
  const q = [0, 0, 0]
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3
    const w = (a + 2) % 3
    q[0] = q[1] = q[2] = 0
    q[a] = 1
    const mask = new Int16Array(dims[u] * dims[w])
    for (p[a] = -1; p[a] < dims[a]; ) {
      let n = 0
      for (p[w] = 0; p[w] < dims[w]; p[w]++) {
        for (p[u] = 0; p[u] < dims[u]; p[u]++) {
          const s = v.at(p[0], p[1], p[2])
          const t = v.at(p[0] + q[0], p[1] + q[1], p[2] + q[2])
          mask[n++] = !s === !t ? 0 : s ? s : -t
        }
      }
      p[a]++
      for (let j = 0; j < dims[w]; j++) {
        for (let i = 0; i < dims[u]; ) {
          const c = mask[j * dims[u] + i]
          if (!c) {
            i++
            continue
          }
          let len = 1
          while (i + len < dims[u] && mask[j * dims[u] + i + len] === c) len++
          let hei = 1
          grow: for (; j + hei < dims[w]; hei++) for (let k = 0; k < len; k++) if (mask[(j + hei) * dims[u] + i + k] !== c) break grow
          for (let y = 0; y < hei; y++) for (let k = 0; k < len; k++) mask[(j + y) * dims[u] + i + k] = 0
          quad(out, v, a, u, w, p[a], i, j, len, hei, c, unit, pivot, uvScale, shade, flip)
          i += len
        }
      }
    }
  }
  return out
}

function quad(out, v, a, u, w, at, i, j, len, hei, c, unit, pivot, uvScale, shade, flip) {
  const base = out.pos.length / 3
  const col = rgb(v.palette[Math.abs(c)])
  const sign = c > 0 ? 1 : -1
  for (let k = 0; k < 4; k++) {
    const du = k === 1 || k === 2 ? len : 0
    const dw = k >= 2 ? hei : 0
    const r = [0, 0, 0]
    r[a] = at
    r[u] = i + du
    r[w] = j + dw
    const x = (r[0] - pivot[0]) * unit
    out.pos.push(flip ? -x : x, (r[1] - pivot[1]) * unit, (r[2] - pivot[2]) * unit)
    const n = [0, 0, 0]
    n[a] = sign
    out.nor.push(flip ? -n[0] : n[0], n[1], n[2])
    // Texture v runs up the model on the sides.
    if (a === 0) out.uv.push(r[2] * uvScale, r[1] * uvScale)
    else if (a === 1) out.uv.push(r[0] * uvScale, r[2] * uvScale)
    else out.uv.push(r[0] * uvScale, r[1] * uvScale)
    const s = shade[0] + (shade[1] - shade[0]) * (r[1] / v.h)
    out.col.push(col[0] * s, col[1] * s, col[2] * s)
  }
  if (sign > 0 !== flip) out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  else out.idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
}

// Joins parts ({ data, x, y, z }) into one data block.
export function joinData(list) {
  const out = { pos: [], nor: [], uv: [], col: [], idx: [] }
  for (const { data, x = 0, y = 0, z = 0 } of list) {
    const base = out.pos.length / 3
    for (let i = 0; i < data.pos.length; i += 3) out.pos.push(data.pos[i] + x, data.pos[i + 1] + y, data.pos[i + 2] + z)
    for (const k of ['nor', 'uv', 'col']) for (const n of data[k]) out[k].push(n)
    for (const n of data.idx) out.idx.push(n + base)
  }
  return out
}

export function toGeometry(d) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(d.pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(d.nor), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(d.uv), 2))
  g.setAttribute('color', new BufferAttribute(new Float32Array(d.col), 3))
  g.setIndex(d.pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(d.idx), 1) : new BufferAttribute(new Uint16Array(d.idx), 1))
  return g
}
