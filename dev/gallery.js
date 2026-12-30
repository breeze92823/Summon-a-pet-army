// Dev only: creatures side by side, to look at the models up close.
// ?zone=meadow or ?id=budling,mantis  &angle=30  &state=walk|attack|defeated|roar|happy  &t=0.5 (moment of
// the attack)  &move=0..3 (boss attack)  &golden  &cols=4  &spread=3
import { Color, DirectionalLight, HemisphereLight, NeutralToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createBatch } from '../src/creatures/batch.js'
import { SPECIES, speciesOf } from '../src/shared/balance.js'
import { loadCreatures, model } from '../src/creatures/models.js'
import { CreatureView } from '../src/creatures/view.js'
const q = new URLSearchParams(location.search)
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
r.toneMapping = NeutralToneMapping
r.setSize(innerWidth, innerHeight)
document.body.append(r.domElement)
const scene = new Scene()
scene.background = new Color('#8fce6a')
const sun = new DirectionalLight('#fff3d6', 1.9)
sun.position.set(3, 6, 4)
scene.add(sun, new HemisphereLight('#e8f4ff', '#c2cdb8', 2.7))
const batch = createBatch(scene)
const zoneId = q.get('zone') ?? 'meadow'
const ids = q.get('id') ? q.get('id').split(',') : speciesOf(zoneId)
await Promise.all([...new Set(ids.map((id) => SPECIES[id].zone))].map(loadCreatures))
const state = q.get('state')
const angle = ((+(q.get('angle') ?? 30)) * Math.PI) / 180
const cols = Math.min(ids.length, +(q.get('cols') ?? 4))
const views = ids.map((id, i) => {
  const v = new CreatureView(batch, id, q.has('big') ? 1 : SPECIES[id].boss ? 1.15 : 1, { golden: q.has('golden'), arena: q.has('big') })
  v.x = ((i % cols) - (cols - 1) / 2) * (+(q.get('spread') ?? 3))
  v.y = -Math.floor(i / cols) * (+(q.get('spread') ?? 3))
  v.yaw = angle
  if (state === 'walk') v.speed = 6
  if (state === 'defeated') v.mode = 'defeated'
  return v
})
const cam = new PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100)
window.models = () => ids.map((id) => ({ id, parts: model(id).parts.length, tris: model(id).parts.reduce((a, p) => a + p.data.idx.length / 3, 0), verts: model(id).parts.reduce((a, p) => a + p.data.pos.length / 3, 0), h: +model(id).height.toFixed(2), wide: +model(id).wide.toFixed(2) }))
window.ready = true
const rows = Math.ceil(ids.length / cols)
cam.position.set(0, 2.2 - (rows - 1) * 2.2, Math.max(cols * (+(q.get('spread') ?? 3)) * 1.1 / cam.aspect, rows * 4.4) * 1.85 + 1)
cam.lookAt(0, 1.5 - (rows - 1) * 2.2, 0)
let last = performance.now()
r.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  for (const v of views) {
    if (state === 'roar') v.roar = 1
    if (state === 'happy') v.happy = 0.5
    if (state === 'attack') { v.move = +(q.get('move') ?? 0); v.attackT = +(q.get('t') ?? 0.5); v.attackRate = 0 }
    v.update(dt)
  }
  batch.flush()
  r.render(scene, cam)
})
