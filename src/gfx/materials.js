// The few materials the whole world shares. Colour comes from vertex colours, so everything
// static in a zone merges into a handful of draw calls.
import { MeshBasicMaterial, MeshLambertMaterial, Vector2 } from 'three'
import { SOFT, heightToNormal, toTexture } from '../textures.js'

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return c
}

// One brick stud per tile: a raised rounded square with baked light and shade, and a normal map.
// The corners are flat, which is where "smooth" surfaces point all their UVs.
function studTextures() {
  const n = 64
  const c = canvas(n)
  const g = c.getContext('2d', SOFT)
  g.fillStyle = '#f1f1f1'
  g.fillRect(0, 0, n, n)
  const box = (x, y, w, r, fill) => {
    g.beginPath()
    g.roundRect(x, y, w, w, r)
    g.fillStyle = fill
    g.fill()
  }
  box(17, 18, 34, 8, '#c9c9c9') // shadow side
  box(13, 13, 34, 8, '#ffffff') // light side
  box(15, 15, 33, 7, '#f4f4f4')
  const h = new Float32Array(n * n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.max(Math.abs(x - 31.5), Math.abs(y - 31.5))
      h[y * n + x] = Math.min(1, Math.max(0, (18 - d) / 4))
    }
  }
  return { map: toTexture(c, { srgb: true, anisotropy: 4 }), normalMap: toTexture(heightToNormal(h, n, 0.5), { anisotropy: 4 }) }
}

// One brick per tile with soft bevelled edges, for creatures.
function brickTexture() {
  const n = 32
  const c = canvas(n)
  const g = c.getContext('2d', SOFT)
  g.fillStyle = '#f4f4f4'
  g.fillRect(0, 0, n, n)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, n, 3)
  g.fillRect(0, 0, 3, n)
  g.fillStyle = '#cfcfcf'
  g.fillRect(0, n - 3, n, 3)
  g.fillRect(n - 3, 0, 3, n)
  return toTexture(c, { srgb: true, anisotropy: 4 })
}

const stud = studTextures()
export const FLAT_UV = 0.02 // where the stud tile is flat

export const worldMat = new MeshLambertMaterial({ vertexColors: true, map: stud.map, normalMap: stud.normalMap, normalScale: new Vector2(0.7, 0.7) })
export const glowMat = new MeshBasicMaterial({ vertexColors: true }) // unlit: lamps, crystals, magic
export const waterMat = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.86, emissive: '#1b5f8a', emissiveIntensity: 0.35 })
export const brickMap = brickTexture()
