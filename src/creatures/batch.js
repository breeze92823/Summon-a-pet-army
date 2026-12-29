// Every creature part on screen (wild, pets, other players' pets, bosses) lives in ONE BatchedMesh:
// one draw call, plus one for the shadow pass, however many creatures there are.
import { BatchedMesh, Color, Matrix4, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking } from 'three'
import { brickMap } from '../gfx/materials.js'
import { toGeometry } from '../gfx/voxel.js'
import { model } from './models.js'

const MAX_PARTS = 900
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

export function createBatch(scene) {
  const glow = { value: new Color('#f3ffc4') }
  const mat = new MeshLambertMaterial({ vertexColors: true, map: brickMap })
  // The free alpha channel of each instance's colour carries a glow amount: 0 = normal, 1 = a pale
  // unlit silhouette (hit flash, defeated creatures, summoning).
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
        #ifdef USE_BATCHING_COLOR
          { int gi = int(getIndirectIndex(gl_DrawID)); int gs = textureSize(batchingColorTexture, 0).x;
            vGlow = 1.0 - texelFetch(batchingColorTexture, ivec2(gi % gs, gi / gs), 0).a; }
        #else
          vGlow = 0.0;
        #endif`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; uniform vec3 uGlow;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, clamp(vGlow, 0.0, 1.0));')
  }
  const mesh = new BatchedMesh(MAX_PARTS, 60000, 100000, mat)
  mesh.sortObjects = false
  mesh.frustumCulled = false
  mesh.castShadow = true
  mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }) // not shared: see avatar/merge.js
  mesh.receiveShadow = false
  scene.add(mesh)
  mesh.userData.shared = true

  const geometryIds = new Map() // "species/part" -> geometry id
  const free = []
  let made = 0
  let colorDirty = false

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

  return {
    mesh,
    get used() {
      return made - free.length
    },
    // Instance ids for every part of a model, or null when the batch is full.
    take(id) {
      const parts = model(id).parts
      if (made - free.length + parts.length > MAX_PARTS) return null
      return parts.map((_, i) => {
        const g = geometryOf(id, i)
        let inst = free.pop()
        if (inst === undefined) {
          inst = mesh.addInstance(g)
          made++
          mesh.setColorAt(inst, WHITE)
        } else mesh.setGeometryIdAt(inst, g)
        mesh.setVisibleAt(inst, true)
        mesh.setMatrixAt(inst, HIDDEN)
        return inst
      })
    },
    give(ids) {
      for (const i of ids) {
        mesh.setVisibleAt(i, false)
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
