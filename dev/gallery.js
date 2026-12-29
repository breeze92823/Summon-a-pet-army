// Dev only: every creature side by side, to look at the models up close. ?id=budling&angle=30&state=walk
import { Color, DirectionalLight, HemisphereLight, NeutralToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createBatch } from '../src/creatures/batch.js'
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
const all = ['budling', 'sparkfang', 'shroomp', 'bloomboar', 'solwyrm', 'prickle', 'sandscoot', 'geodillo', 'emberkit', 'boss:meadow', 'boss:canyon']
const ids = q.get('id') ? q.get('id').split(',') : all
const state = q.get('state')
const angle = ((+q.get('angle') || 30) * Math.PI) / 180
const cols = Math.min(ids.length, 6)
const views = ids.map((id, i) => {
  const big = id.startsWith('boss')
  const v = new CreatureView(batch, id, big ? 0.27 : 1)
  v.x = ((i % cols) - (cols - 1) / 2) * 3
  v.y = -Math.floor(i / cols) * 3
  v.yaw = angle
  if (state === 'walk') v.speed = 6
  if (state === 'defeated') v.mode = 'defeated'
  return v
})
const cam = new PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100)
const rows = Math.ceil(ids.length / cols)
cam.position.set(0, 1.9 - (rows - 1) * 1.5, Math.max(cols * 3.3 / cam.aspect, rows * 3.2) * 1.85 + 1)
cam.lookAt(0, 1 - (rows - 1) * 1.5, 0)
let last = performance.now()
r.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  for (const v of views) {
    if (state === 'attack') { v.attackT = +(q.get('t') ?? 0.5); v.attackRate = 0 }
    v.update(dt)
  }
  batch.flush()
  r.render(scene, cam)
})
