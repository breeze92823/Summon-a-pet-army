// Shows the way: yellow arrows on the ground toward a goal and a bouncing marker above it.
import { BufferGeometry, ConeGeometry, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { player } from '../player.js'
import { G } from './ctx.js'

const MAX = 12
let arrows = null
let marker = null
const m = new Matrix4()
const q = new Quaternion()
const UP = new Vector3(0, 1, 0)
const p = new Vector3()
const s = new Vector3()

function setup() {
  // A flat arrow with a darker rim, pointing to +Z.
  const outline = [[-0.22, -0.7], [0.22, -0.7], [0.22, 0.05], [0.55, 0.05], [0, 0.75], [-0.55, 0.05], [-0.22, 0.05]]
  const tri = [[0, 1, 2], [0, 2, 6], [5, 3, 4]]
  const pos = []
  const col = []
  for (const [k, y, c] of [[1.25, 0, [0.62, 0.4, 0.02]], [1, 0.03, [1, 0.86, 0.12]]]) {
    for (const t of tri) for (const i of [t[0], t[2], t[1]]) {
      pos.push(outline[i][0] * k, y, outline[i][1] * k)
      col.push(...c)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  arrows = new InstancedMesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, side: 2 }), MAX)
  arrows.instanceMatrix.setUsage(DynamicDrawUsage)
  arrows.frustumCulled = false
  arrows.renderOrder = 3
  marker = new Mesh(new ConeGeometry(0.55, 0.85, 3).rotateX(Math.PI), new MeshBasicMaterial({ color: '#ffd21f' }))
  const rim = new Mesh(new ConeGeometry(0.75, 1.1, 3).rotateX(Math.PI), new MeshBasicMaterial({ color: '#3a2408', side: 1 }))
  marker.add(rim)
  G.scene.add(arrows, marker)
}

// goal: { x, z, top } or null.
export function updateGuide(goal) {
  if (!arrows) setup()
  arrows.visible = marker.visible = !!goal
  if (!goal) return
  marker.position.set(goal.x, goal.top + 1.1 + Math.abs(Math.sin(G.time * 4)) * 0.5, goal.z)
  marker.rotation.y = G.time * 2
  const at = player.renderPosition
  const dx = goal.x - at.x
  const dz = goal.z - at.z
  const d = Math.hypot(dx, dz)
  const n = Math.min(MAX, Math.floor((d - 2.2) / 2.4))
  arrows.count = Math.max(0, n)
  if (n <= 0) return
  q.setFromAxisAngle(UP, Math.atan2(dx, dz))
  const slide = (G.time * 1.2) % 1
  for (let i = 0; i < n; i++) {
    const t = 1.8 + (i + slide) * 2.4
    const fade = Math.min(1, (t - 1.6) / 1.5, (d - t) / 1.5)
    const k = Math.max(0.01, fade) * 0.95
    arrows.setMatrixAt(i, m.compose(p.set(at.x + (dx / d) * t, 0.3, at.z + (dz / d) * t), q, s.set(k, 1, k)))
  }
  arrows.instanceMatrix.needsUpdate = true
}
