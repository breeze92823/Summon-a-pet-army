// Rapier physics: static colliders and the player's kinematic capsule (player.js), stepped at a
// fixed rate from an accumulator. Each zone registers its colliders in a set that is removed
// again when the player leaves.
import RAPIER from '@dimforge/rapier3d-compat'
import { PHYSICS } from './config.js'

export { RAPIER }
export let world = null
export let alpha = 0 // 0..1 of the way from the last tick to the next one

const tickListeners = []
let accumulator = 0
let current = null // the collider set being filled
let rayFlags = 0
let ray = null

export async function initPhysics() {
  await RAPIER.init()
  world = new RAPIER.World({ x: 0, y: PHYSICS.gravity, z: 0 })
  world.timestep = PHYSICS.fixedStep
  rayFlags = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS
  ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })
  return world
}

// fn(dt) runs before every physics tick (the player controller moves here).
export function onTick(fn) {
  tickListeners.push(fn)
}

export function stepPhysics(frameDt) {
  accumulator = Math.min(accumulator + frameDt, PHYSICS.fixedStep * PHYSICS.maxSubSteps)
  while (accumulator >= PHYSICS.fixedStep) {
    for (const fn of tickListeners) fn(PHYSICS.fixedStep)
    world.step()
    accumulator -= PHYSICS.fixedStep
  }
  alpha = accumulator / PHYSICS.fixedStep
}

// --- Static colliders -----------------------------------------------------------
// Every collider added between open() and close() belongs to the set; remove() takes them out.
export const colliderSet = {
  open() {
    const mine = (current = [])
    return {
      close() {
        current = null
        world.step() // the camera's rays see them at once
      },
      remove() {
        for (const c of mine.splice(0)) world.removeCollider(c, false)
      },
    }
  },
}
function add(shape, x, y, z, yaw) {
  shape.setTranslation(x, y, z).setFriction(0.8)
  if (yaw) shape.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
  const c = world.createCollider(shape)
  current?.push(c)
  return c
}
// A box standing on y.
export const solidBox = (x, y, z, w, h, d, yaw = 0) => add(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), x, y + h / 2, z, yaw)
// A round pillar standing on y.
export const solidPole = (x, y, z, radius, height) => add(RAPIER.ColliderDesc.cylinder(height / 2, radius), x, y + height / 2, z, 0)

// First static collider between two points, as a 0..1 fraction of the segment (1 = clear).
export function segmentClear(ax, ay, az, bx, by, bz) {
  const len = Math.hypot(bx - ax, by - ay, bz - az)
  if (!world || len < 1e-4) return 1
  ray.origin.x = ax
  ray.origin.y = ay
  ray.origin.z = az
  ray.dir.x = (bx - ax) / len
  ray.dir.y = (by - ay) / len
  ray.dir.z = (bz - az) / len
  const hit = world.castRay(ray, len, true, rayFlags)
  return hit ? hit.timeOfImpact / len : 1
}

export const colliderCount = () => (world ? world.colliders.len() : 0)
