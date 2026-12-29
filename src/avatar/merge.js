// The base rig is six skinned meshes on one skeleton. Once dressed they share one material, so they
// are drawn as a single mesh: one draw call per player instead of six.
import { BufferAttribute, BufferGeometry, MeshDepthMaterial, RGBADepthPacking, SkinnedMesh } from 'three'

const cache = new Map() // the parts' geometry ids -> merged geometry (the stock body is common)
// Its own shadow material, so the renderer never has to switch one between kinds of meshes.
export const skinnedDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })

function merge(parts) {
  const key = parts.map((m) => m.geometry.uuid).join()
  if (cache.has(key)) return cache.get(key)
  let verts = 0
  let count = 0
  for (const { geometry: g } of parts) {
    if (!['normal', 'uv', 'skinIndex', 'skinWeight'].every((n) => g.attributes[n])) return null
    verts += g.attributes.position.count
    count += g.index ? g.index.count : g.attributes.position.count
  }
  const out = new BufferGeometry()
  const make = { position: [Float32Array, 3], normal: [Float32Array, 3], uv: [Float32Array, 2], skinIndex: [Uint16Array, 4], skinWeight: [Float32Array, 4] }
  const index = new Uint16Array(count)
  let v = 0
  let n = 0
  const data = Object.fromEntries(Object.entries(make).map(([k, [T, size]]) => [k, new T(verts * size)]))
  for (const { geometry: g } of parts) {
    for (const [k, [, size]] of Object.entries(make)) {
      const a = g.attributes[k]
      for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) data[k][(v + i) * size + c] = a.getComponent(i, c)
    }
    const total = g.index ? g.index.count : g.attributes.position.count
    for (let i = 0; i < total; i++) index[n++] = v + (g.index ? g.index.getX(i) : i)
    v += g.attributes.position.count
  }
  for (const [k, [, size]] of Object.entries(make)) out.setAttribute(k, new BufferAttribute(data[k], size))
  out.setIndex(new BufferAttribute(index, 1))
  if (cache.size > 40) {
    const [old, g] = cache.entries().next().value
    g.dispose()
    cache.delete(old)
  }
  cache.set(key, out)
  return out
}

export function mergeBody(root) {
  const parts = []
  root.traverse((o) => o.isSkinnedMesh && o.visible && parts.push(o))
  const [first] = parts
  if (parts.length < 2) return
  const same = parts.every((m) => m.material === first.material && m.skeleton.bones.every((b, i) => b === first.skeleton.bones[i]) && m.bindMatrix.equals(first.bindMatrix) && m.skeleton.bones.length === first.skeleton.bones.length)
  const geometry = same ? merge(parts) : null
  if (!geometry) return
  const mesh = new SkinnedMesh(geometry, first.material)
  mesh.name = 'body'
  mesh.frustumCulled = false
  first.parent.add(mesh)
  mesh.position.copy(first.position)
  mesh.quaternion.copy(first.quaternion)
  mesh.scale.copy(first.scale)
  mesh.bind(first.skeleton, first.bindMatrix)
  mesh.customDepthMaterial = skinnedDepth
  for (const m of parts) m.removeFromParent()
}
