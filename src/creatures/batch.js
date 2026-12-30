// Every creature part on screen (wild, pets, other players' pets, bosses) lives in ONE BatchedMesh:
// one draw call, plus one for the shadow pass, however many creatures there are.
import { BatchedMesh, BufferAttribute, BufferGeometry, Color, Matrix4, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking } from 'three'
import { COARSE_POINTER } from '../config.js'
import { brickMap } from '../gfx/materials.js'
import { toGeometry } from '../gfx/voxel.js'
import { model } from './models.js'

const MAX_PARTS = 1000
// Vertices: room for the creatures of a world and its boss, growing when pets from other worlds come.
const START_VERTS = 90000
const MAX_VERTS = COARSE_POINTER ? 260000 : 420000
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

export function createBatch(scene, verts = START_VERTS) {
  const glow = { value: new Color('#f3ffc4') }
  const mat = new MeshLambertMaterial({ vertexColors: true, map: brickMap })
  // The free alpha channel of each instance's colour carries a glow amount: 0 = normal, 1 = a pale
  // unlit silhouette (hit flash, defeated creatures, summoning).
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vGold;')
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
        #ifdef USE_BATCHING_COLOR
          { int gi = int(getIndirectIndex(gl_DrawID)); int gs = textureSize(batchingColorTexture, 0).x;
            vec4 gc = texelFetch(batchingColorTexture, ivec2(gi % gs, gi / gs), 0);
            vGlow = 1.0 - gc.a; vGold = step(1.002, gc.r); }
        #else
          vGlow = 0.0; vGold = 0.0;
        #endif`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vGold; uniform vec3 uGlow;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (vGold > 0.5) { float gl = dot(gl_FragColor.rgb, vec3(0.35, 0.5, 0.15)); gl_FragColor.rgb = mix(vec3(0.32, 0.12, 0.01), vec3(1.0, 0.78, 0.2), clamp(gl * 1.7, 0.0, 1.0)) + max(0.0, gl - 0.55) * 0.6; }\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, clamp(vGlow, 0.0, 1.0));')
  }
  const mesh = new BatchedMesh(MAX_PARTS, verts, verts * 1.5, mat)
  mesh.sortObjects = false
  mesh.frustumCulled = false
  mesh.castShadow = true
  mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }) // not shared: see avatar/merge.js
  mesh.receiveShadow = false
  scene.add(mesh)
  mesh.userData.shared = true

  const geometryIds = new Map() // "species/part" -> geometry id
  const users = new Map() // species -> views alive
  const owner = new Map() // instance -> species
  const free = []
  let made = 0
  let colorDirty = false

  // Resting instances point here, so the shapes they once had can be forgotten.
  const nothing = mesh.addGeometry(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(9), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(6), 2)).setAttribute('color', new BufferAttribute(new Float32Array(9), 3)).setIndex([0, 1, 2]))

  function geometryOf(id, i) {
    const key = `${id}/${i}`
    let g = geometryIds.get(key)
    if (g === undefined) {
      const geo = toGeometry(model(id).parts[i].data)
      g = mesh.addGeometry(geo)
      geo.dispose()
      geometryIds.set(key, g)
    }
    return g
  }

  // Space for all shapes of a species, or false: then this creature is not drawn.
  function fits(id) {
    if (geometryIds.has(`${id}/0`)) return true
    let need = 0
    for (const p of model(id).parts) need += p.data.pos.length / 3
    const free = () => Math.min(mesh.unusedVertexCount, mesh.unusedIndexCount / 1.5)
    if (free() >= need) return true
    makeRoom()
    while (free() < need && verts < MAX_VERTS) {
      verts = Math.min(MAX_VERTS, Math.ceil(verts * 1.6))
      mesh.setGeometrySize(verts, verts * 1.5)
    }
    return free() >= need
  }
  // Forgets the shapes of creatures nobody shows any more (a world left behind) and closes the gaps.
  function makeRoom() {
    for (const [key, g] of geometryIds) {
      if (users.get(key.split('/')[0]) > 0) continue
      mesh.deleteGeometry(g)
      geometryIds.delete(key)
    }
    mesh.optimize()
    // optimize() notes the ranges it moved; they only still have to be sent.
    for (const a of [...Object.values(mesh.geometry.attributes), mesh.geometry.index]) a.needsUpdate = true
  }

  return {
    mesh,
    makeRoom,
    get used() {
      return made - free.length
    },
    // Instance ids for every part of a model, or null when the batch is full.
    take(id, golden = false) {
      const parts = model(id).parts
      if (made - free.length + parts.length > MAX_PARTS || !fits(id)) return null
      users.set(id, (users.get(id) ?? 0) + 1)
      return parts.map((_, i) => {
        const g = geometryOf(id, i)
        let inst = free.pop()
        if (inst === undefined) {
          inst = mesh.addInstance(g)
          made++
        } else mesh.setGeometryIdAt(inst, g)
        mesh.setColorAt(inst, golden ? GOLD : WHITE)
        owner.set(inst, id)
        mesh.setVisibleAt(inst, true)
        mesh.setMatrixAt(inst, HIDDEN)
        return inst
      })
    },
    give(ids) {
      const id = owner.get(ids[0])
      users.set(id, users.get(id) - 1)
      for (const i of ids) {
        mesh.setVisibleAt(i, false)
        mesh.setGeometryIdAt(i, nothing)
        free.push(i)
      }
    },
    setMatrix: (i, m) => mesh.setMatrixAt(i, m),
    setVisible: (i, on) => mesh.setVisibleAt(i, on),
    setGlow(ids, amount) {
      const a = mesh._colorsTexture.image.data
      for (const i of ids) a[i * 4 + 3] = 1 - amount
      colorDirty = true
    },
    flush() {
      if (colorDirty) mesh._colorsTexture.needsUpdate = true
      colorDirty = false
    },
  }
}
const WHITE = new Color(1, 1, 1)
const GOLD = new Color(1.004, 1, 1) // a mark the shader reads: every brick of a golden creature shines gold
