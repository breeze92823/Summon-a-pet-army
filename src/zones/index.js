// Builds one zone at a time and frees it again. A zone returns its merged group plus where its
// labels, pads and lamps are; the game loop only sees this module.
import { createLabels } from '../gfx/fx.js'
import { disposeGroup } from '../gfx/builder.js'
import { colliderSet, solidBox } from '../physics.js'
import { loadCreatures } from '../creatures/models.js'
import { build as buildMeadow } from './meadow.js'
import { zoneById } from '../shared/balance.js'
import { WILD } from '../shared/layout.js'

// One file per place, each exporting `build(detail, ctx)`; the Meadow comes with the first download.
const FILES = import.meta.glob(['./meadow.js', './hub.js', './canyon.js', './peaks.js', './hollow.js', './ocean.js', './volcano.js', './jungle.js', './isles.js', './sanctum.js', './godfall.js'], { import: 'build' })
const loadFile = (id) => (id === 'meadow' ? Promise.resolve(buildMeadow) : FILES[`./${id}.js`]())
// Fetches a world before it is needed, so its door opens without a wait.
export function preloadZone(id) {
  loadFile(id).catch(() => {})
  if (id !== 'hub') loadCreatures(id).catch(() => {})
}

export let zone = null // { id, group, labels, pads, ... } of the zone on screen

export function createZones(scene, getPreset) {
  let removeColliders = null

  function unload() {
    if (!zone) return
    zone.dispose?.()
    scene.remove(zone.group)
    disposeGroup(zone.group)
    removeColliders?.()
    removeColliders = null
    zone = null
  }

  return {
    // Swaps to a zone. ctx is handed to its builder (the hub draws every player's plot).
    async load(id, ctx) {
      const [build] = await Promise.all([loadFile(id), id === 'hub' ? null : loadCreatures(id)])
      unload()
      // Colliders are collected while the builder runs; builders await frames in between, so the
      // set stays open until they are done.
      let done
      const finished = new Promise((r) => (done = r))
      const set = collectAsync(() => build(getPreset().detail, ctx), done)
      const built = await finished
      removeColliders = set.remove
      zone = { id, lamps: [], pads: [], ...built }
      // The arch back to the world before works like a pad.
      if (built.prev) {
        const at = WILD[id].back
        zone.pads.push({ to: built.prev, by: 'back', x: at.x, z: at.z - 1.6, r: at.r })
        zone.labels.push({ text: zoneById(built.prev).name.toUpperCase(), sub: 'BACK TO', color: '#ffffff', x: at.x, y: 8.4, z: at.z, size: 1.6 })
      }
      zone.labelSet = createLabels(zone.group, 48)
      zone.labelIds = (built.labels ?? []).map((l) => zone.labelSet.add(l))
      scene.add(zone.group)
      zone.start?.()
      zone.applyPreset = (p) => zone && applyShadows(zone.group, p)
      zone.applyPreset(getPreset())
      return zone
    },
    unload,
  }
}

function applyShadows(group, preset) {
  group.traverse((o) => {
    if (o.isMesh && o.userData.caster === undefined) o.userData.caster = o.castShadow
    if (o.isMesh && o.userData.caster) o.castShadow = preset.sceneryShadows
  })
}

function collectAsync(build, done) {
  const set = colliderSet.open()
  build().then((built) => {
    solidBox(0, -4, 0, 400, 4, 400) // the ground
    set.close()
    done(built)
  })
  return set
}
