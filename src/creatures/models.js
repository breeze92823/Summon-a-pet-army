// All creature models by id. Each world's creatures live in their own file and load with the world
// (or when a pet from there shows up), so the first download stays small.
import { RARITIES, SPECIES } from '../shared/balance.js'
import meadow from './worlds/meadow.js'

const FILES = import.meta.glob(['./worlds/*.js', '!./worlds/meadow.js'], { import: 'default' })
const BUILDERS = { ...meadow }
const loading = new Map() // zone -> promise
const built = new Map()

// Loads the creatures of a zone. Resolves when model() knows them.
export function loadCreatures(zone) {
  if (zone === 'meadow') return Promise.resolve()
  let p = loading.get(zone)
  if (!p) {
    const get = FILES[`./worlds/${zone}.js`]
    p = get ? get().then((m) => void Object.assign(BUILDERS, m)) : Promise.reject(new Error(`no creatures for ${zone}`))
    loading.set(zone, p)
    p.catch(() => loading.delete(zone)) // a lost connection: try again next time
  }
  return p
}
// True when model(id) can be used now; otherwise starts loading it.
export function hasModel(id) {
  if (BUILDERS[id]) return true
  loadCreatures(SPECIES[id].zone).catch(() => {})
  return false
}

export function model(id) {
  let m = built.get(id)
  if (!m) {
    built.set(id, (m = BUILDERS[id]()))
    // `size` shrinks or grows a whole model after it was built.
    if (m.size) for (const p of m.parts) {
      p.at = p.at.map((v) => v * m.size)
      p.data.pos = p.data.pos.map((v) => v * m.size)
    }
    // The real height and width at rest: nameplates and portraits use them.
    let top = 0
    let wide = 0
    for (const p of m.parts) {
      let [x, y, z] = p.at
      for (let q = p; q.name !== 'body'; x += q.at[0], y += q.at[1], z += q.at[2]) q = m.parts.find((o) => o.name === q.parent)
      for (let i = 0; i < p.data.pos.length; i += 3) {
        top = Math.max(top, y + p.data.pos[i + 1])
        wide = Math.max(wide, Math.abs(x + p.data.pos[i]), Math.abs(z + p.data.pos[i + 2]))
      }
    }
    m.height = top
    m.wide = wide
  }
  return m
}
// The colour of its sparks and splinters when it is hit.
export const hitColor = (id) => (BUILDERS[id] ? model(id).color : null) ?? RARITIES[SPECIES[id].rarity].color
