// The one live 3D picture: a creature slowly turning in the Index. It is drawn by the game's own
// renderer just before the world and copied into a small canvas, so there is no second WebGL context.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector4 } from 'three'
import { createBatch } from '../creatures/batch.js'
import { hasModel } from '../creatures/models.js'
import { CreatureView } from '../creatures/view.js'
import { G } from '../game/ctx.js'

let studio = null
let on = null // { canvas, id, view, color }
const old = new Vector4()
const oldColor = new Color()

export function showPreview(canvas, id, { golden = false } = {}) {
  hidePreview()
  studio ??= (() => {
    const scene = new Scene()
    const sun = new DirectionalLight('#fff6e0', 2.2)
    sun.position.set(2.5, 5, 5)
    scene.add(sun, new HemisphereLight('#ffffff', '#d8d8e4', 3))
    return { scene, batch: createBatch(scene, 16000), camera: new PerspectiveCamera(24, 1, 0.1, 200) }
  })()
  studio.scene.background = null
  on = { canvas, id, golden, view: null, turn: 0.55, skip: 0 }
}
export function hidePreview() {
  on?.view?.dispose()
  on = null
}
export function drawPreview(dt, act = 0) {
  if (!on) return
  if (!on.canvas.isConnected) return hidePreview()
  if (!on.view) {
    if (!hasModel(on.id)) return
    on.view = new CreatureView(studio.batch, on.id, 1, { golden: on.golden, arena: true })
  }
  const r = G.renderer
  const { scene, camera, batch } = studio
  const v = on.view
  if ((on.turn += dt * 0.7) > 6.283) {
    on.turn -= 6.283
    v.attack(1.4, act)
  }
  v.yaw = on.turn
  v.update(dt)
  batch.flush()
  const m = v.model
  const mid = m.height * 0.5 + (m.hover ?? 0) * 0.7
  // As sharp as the box it is shown in, and never larger than the game's own picture.
  const el = r.domElement
  const box = on.canvas.getBoundingClientRect()
  const sharp = Math.min(1.5, window.devicePixelRatio, el.width / Math.max(1, box.width), el.height / Math.max(1, box.height))
  const w = Math.max(8, Math.round(box.width * sharp))
  const hh = Math.max(8, Math.round(box.height * sharp))
  if (on.canvas.width !== w || on.canvas.height !== hh) {
    on.canvas.width = w
    on.canvas.height = hh
  }
  camera.aspect = w / hh
  const far = Math.max(m.height * 1.1 + (m.hover ?? 0) * 0.5, (m.wide * 2) / Math.min(1.2, camera.aspect)) * 2.45
  camera.position.set(0, mid + far * 0.1, far)
  camera.lookAt(0, mid, 0)
  camera.far = far * 3
  camera.updateProjectionMatrix()
  const ratio = r.getPixelRatio()
  r.getViewport(old)
  r.getClearColor(oldColor)
  const alpha = r.getClearAlpha()
  const shadows = r.shadowMap.enabled
  r.shadowMap.enabled = false
  r.setClearColor(on.canvas.dataset.bg ?? '#dfe3ea', 1)
  r.setViewport(0, 0, w / ratio, hh / ratio)
  r.setScissor(0, 0, w / ratio, hh / ratio)
  r.setScissorTest(true)
  r.clear()
  r.render(scene, camera)
  r.setScissorTest(false)
  r.setViewport(old)
  r.setClearColor(oldColor, alpha)
  r.shadowMap.enabled = shadows
  const g = on.canvas.getContext('2d')
  g.drawImage(el, 0, el.height - hh, w, hh, 0, 0, w, hh)
}
