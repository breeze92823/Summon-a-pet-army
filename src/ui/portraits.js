// Pictures of creatures for cards and windows, rendered once from the real 3D models.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderTarget, SRGBColorSpace } from 'three'
import { createBatch } from '../creatures/batch.js'
import { CreatureView } from '../creatures/view.js'
import { SPECIES } from '../shared/balance.js'
import { hasModel, loadCreatures, model } from '../creatures/models.js'
import { disposeGroup } from '../gfx/builder.js'
import { G } from '../game/ctx.js'

const SIZE = 192
const done = new Map() // species -> data URL
let studio = null

function setup() {
  const scene = new Scene()
  const sun = new DirectionalLight('#fff6e0', 2.2)
  sun.position.set(2.5, 5, 5)
  scene.add(sun, new HemisphereLight('#ffffff', '#d8d8e4', 3))
  return { scene, batch: createBatch(scene, 16000), camera: new PerspectiveCamera(24, 1, 0.1, 60), target: new WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: SRGBColorSpace }) }
}

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
// An <img> that shows the creature as soon as its model is there.
export const pic = (id, golden = false, cls = '') => `<img alt="" class="${cls}" data-pic="${id}${golden ? ':g' : ''}" src="${portrait(id, golden)}">`
const waiting = new Set()
function fillLater(key, id, golden) {
  if (waiting.has(key)) return
  waiting.add(key)
  loadCreatures(SPECIES[id].zone).then(() => {
    waiting.delete(key)
    const url = portrait(id, golden)
    for (const e of document.querySelectorAll(`img[data-pic="${key}"]`)) e.src = url
  }, () => waiting.delete(key))
}
// Renders the studio into a picture.
function snap(scene, camera, target) {
  const r = G.renderer
  const old = { target: r.getRenderTarget(), color: r.getClearColor(new Color()), alpha: r.getClearAlpha(), shadow: r.shadowMap.enabled }
  r.setRenderTarget(target)
  r.setClearColor(0x000000, 0)
  r.clear()
  r.render(scene, camera)
  const px = new Uint8Array(SIZE * SIZE * 4)
  r.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px)
  r.setRenderTarget(old.target)
  r.setClearColor(old.color, old.alpha)
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')
  const img = g.createImageData(SIZE, SIZE) // the target is sRGB, so the pixels are ready to use
  for (let y = 0; y < SIZE; y++) img.data.set(px.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4)
  g.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}
// A picture of any small scenery group, e.g. the next drum. The group is freed again.
export function thing(key, make, { height, wide, up = 0.55 }) {
  if (done.has(key)) return done.get(key)
  studio ??= setup()
  const { scene, camera, target } = studio
  const group = make()
  group.rotation.y = 0.5
  group.updateMatrixWorld(true)
  scene.add(group)
  const far = Math.max(height, wide) * 2.7
  camera.position.set(0, height * 0.5 + far * up, far)
  camera.far = far * 4
  camera.updateProjectionMatrix()
  camera.lookAt(0, height * 0.42, 0)
  const url = snap(scene, camera, target)
  scene.remove(group)
  disposeGroup(group)
  done.set(key, url)
  return url
}
export function portrait(id, golden = false) {
  const key = golden ? `${id}:g` : id
  if (done.has(key)) return done.get(key)
  if (!hasModel(id)) {
    fillLater(key, id, golden)
    return BLANK
  }
  studio ??= setup()
  const { scene, batch, camera, target } = studio
  const view = new CreatureView(batch, id, 1, { golden, arena: true })
  view.time = 0.4
  view.phase = 0
  view.yaw = 0.55
  view.update(0.001)
  batch.flush()
  // Fits the whole creature, tall or long, hovering or not.
  const m = model(id)
  const mid = m.height * 0.5 + (m.hover ?? 0) * 0.6
  const far = Math.max(m.height * 1.06 + (m.hover ?? 0) * 0.4, m.wide * 1.75) * 2.45
  camera.position.set(0, mid + far * 0.09, far)
  camera.far = far * 3
  camera.updateProjectionMatrix()
  camera.lookAt(0, mid, 0)
  const url = snap(scene, camera, target)
  view.dispose()
  done.set(key, url)
  return url
}
