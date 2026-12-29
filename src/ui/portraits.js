// Pictures of creatures for cards and windows, rendered once from the real 3D models.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderTarget, SRGBColorSpace } from 'three'
import { createBatch } from '../creatures/batch.js'
import { CreatureView } from '../creatures/view.js'
import { model } from '../creatures/models.js'
import { G } from '../game/ctx.js'

const SIZE = 192
const done = new Map() // species -> data URL
let studio = null

function setup() {
  const scene = new Scene()
  const sun = new DirectionalLight('#fff6e0', 2.2)
  sun.position.set(2.5, 5, 5)
  scene.add(sun, new HemisphereLight('#ffffff', '#d8d8e4', 3))
  return { scene, batch: createBatch(scene), camera: new PerspectiveCamera(24, 1, 0.1, 60), target: new WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: SRGBColorSpace }) }
}

export function portrait(id) {
  if (done.has(id)) return done.get(id)
  studio ??= setup()
  const { scene, batch, camera, target } = studio
  const view = new CreatureView(batch, id, 1)
  view.time = 0.4
  view.phase = 0
  view.yaw = 0.55
  view.update(0.001)
  batch.flush()
  const height = model(id).height
  const wide = model(id).rig === 'quad' ? 1.12 : 1
  camera.position.set(0, height * 0.7, height * 2.75 * wide)
  camera.lookAt(0, height * 0.5, 0)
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
  view.dispose()
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')
  const img = g.createImageData(SIZE, SIZE) // the target is sRGB, so the pixels are ready to use
  for (let y = 0; y < SIZE; y++) img.data.set(px.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4)
  g.putImageData(img, 0, 0)
  const url = c.toDataURL('image/png')
  done.set(id, url)
  return url
}
