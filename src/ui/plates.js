// Nameplates: a fixed pool of DOM labels handed each frame to the nearest things that want one.
import { Vector3 } from 'three'
import { RARITIES, SIZES, SPECIES } from '../shared/balance.js'
import { fmt, petIncome, petLevel, petTitle } from '../shared/rules.js'
import { G } from '../game/ctx.js'
import { petFall, petRest, petShare } from '../game/pets.js'
import { clock, esc, h, setText } from './dom.js'
import { layout } from './layout.js'

const POOL = 20
const v = new Vector3()
let root = null
const plates = []
const wants = [] // reused entries { kind, ref, x, y, z, d, text... }
let used = 0

export function installPlates(ui) {
  root = h('div', 'plates')
  ui.append(root)
  for (let i = 0; i < POOL; i++) {
    const e = h('div', 'plate', '<small></small><b></b><i><u></u></i><em></em>')
    e.style.display = 'none'
    root.append(e)
    plates.push({ e, small: e.children[0], name: e.children[1], bar: e.children[2], fill: e.children[2].firstChild, extra: e.children[3], ref: null, key: '', shown: false, hp: -1 })
  }
}

// Asks for a plate this frame. kind: 'wild' | 'pet' | 'ally' (health of an own pet) | 'player' | 'boss'.
export function want(kind, ref, x, y, z, far) {
  const c = G.camera.position
  const d = Math.hypot(c.x - x, c.y - y, c.z - z)
  if (d > far) return
  const w = (wants[used] ??= {})
  used++
  w.kind = kind
  w.ref = ref
  w.x = x
  w.y = y
  w.z = z
  w.d = kind === 'player' ? d * 0.6 : d
  w.k = kind !== 'ally' ? 1 : petFall(ref.key) ? 1.5 : 0.85
  if (w.k > 1) w.d = 0 // a pet that needs help comes before everything else
}

function fill(p, w) {
  const r = w.ref
  p.ref = r
  p.e.className = `plate k-${w.kind}`
  p.hp = -1
  if (w.kind === 'player') {
    setText(p.small, '')
    p.name.textContent = r.name
    setText(p.extra, '')
    return
  }
  if (w.kind === 'ally') {
    p.small.textContent = p.name.textContent = ''
    setText(p.extra, '')
    return
  }
  const size = SIZES[r.z]
  const sp = SPECIES[r.s]
  const rar = RARITIES[sp.rarity]
  p.small.textContent = rar.name
  p.small.style.color = sp.rarity === 'common' ? '#e8eaf0' : rar.light
  p.name.innerHTML = `<span style="color:${r.g ? '#ffe27a' : size.color}">${petTitle(r)}</span> ${esc(sp.name.replace(/^The /, ''))}`
  setText(p.extra, w.kind === 'pet' ? `Lv ${petLevel(r.d)}  $${fmt(petIncome(r.d))}/s` : '')
}

export function updatePlates() {
  const limit = layout.compact ? 13 : POOL
  const list = wants.slice(0, used).sort((a, b) => a.d - b.d)
  used = 0
  const width = layout.w
  const height = layout.h
  let n = 0
  for (const p of plates) p.taken = false
  for (const w of list) {
    if (n >= limit) break
    v.set(w.x, w.y, w.z).project(G.camera)
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.15) continue
    let p = plates.find((q) => q.ref === w.ref && !q.taken) ?? plates.find((q) => !q.taken && !list.some((o) => o.ref === q.ref))
    if (!p) continue
    p.taken = true
    n++
    if (p.ref !== w.ref || p.kind !== w.kind) {
      p.kind = w.kind
      fill(p, w)
    }
    if (w.kind === 'pet') setText(p.extra, `Lv ${petLevel(w.ref.d)}  $${fmt(petIncome(w.ref.d))}/s`)
    if (w.kind === 'ally') {
      const rest = petRest(w.ref.key)
      const fall = petFall(w.ref.key)
      setText(p.extra, fall ? `SAVE ME! ${Math.ceil(fall)}` : rest ? `Resting ${clock(rest)}` : '')
      p.e.classList.toggle('rest', rest > 0 || fall > 0)
      p.e.classList.toggle('fall', fall > 0)
    }
    if (w.kind === 'wild' || w.kind === 'ally') {
      const hp = w.kind === 'ally' ? petShare(w.ref.key) : Math.max(0, Math.min(1, w.ref.hp / w.ref.max))
      if (hp !== p.hp) {
        p.hp = hp
        if (w.kind === 'ally') {
          p.e.classList.toggle('mid', hp <= 0.55 && hp > 0.25)
          p.e.classList.toggle('low', hp <= 0.25)
        }
        p.fill.style.transform = `scaleX(${hp.toFixed(3)})`
      }
    }
    if (!p.shown) {
      p.shown = true
      p.e.style.display = ''
    }
    const d = w.k > 1 ? 20 : w.d
    const k = Math.max(0.55, Math.min(1, 20 / d)) * (layout.compact ? 0.82 : 1) * w.k
    p.e.style.transform = `translate3d(${((v.x * 0.5 + 0.5) * width).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * height).toFixed(1)}px, 0) translate(-50%, -100%) scale(${k.toFixed(2)})`
  }
  for (const p of plates) {
    if (!p.taken && p.shown) {
      p.shown = false
      p.ref = null
      p.e.style.display = 'none'
    }
  }
}
