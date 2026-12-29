import { inputState } from './input.js'
import { getYaw, syncYawToPlayer } from './camera.js'
import { RAPIER, alpha, onTick, world } from './physics.js'
import { PHYSICS, PLAYER_DIMS } from './config.js'

// The local player, mutated in place. A kinematic Rapier capsule driven by Rapier's
// KinematicCharacterController: it slides along walls, autosteps small ledges and climbs slopes.
// Gravity, jumping (with coyote time and a jump buffer) and acceleration are ours.
export const player = {
  position: { x: 0, y: 0, z: 0 }, // capsule base (feet), at the latest tick
  renderPosition: { x: 0, y: 0, z: 0 }, // feet, interpolated for this frame
  velocity: { x: 0, y: 0, z: 0 },
  grounded: true,
  facing: Math.PI, // yaw the character model faces, radians
  aim: null, // yaw to turn toward (a target in reach), or null
  frozen: false, // no input: travelling, knocked out, an ad is playing
  speed: 10, // m/s, set from the upgrades and event knobs
  jump: 1, // event knobs
  gravity: 1,
  dims: PLAYER_DIMS,
}
let home = { x: 0, y: 0.05, z: 0, yaw: Math.PI }
let onFall = null
export const setFallHandler = (fn) => (onFall = fn)

const HALF = PLAYER_DIMS.height / 2 // capsule centre above the feet
const prev = { x: 0, y: 0, z: 0 }
const desired = { x: 0, y: 0, z: 0 }
const next = { x: 0, y: 0, z: 0 }
let body = null
let collider = null
let controller = null
let sinceGrounded = 0
let jumpQueued = 0 // s left on a buffered jump

export function createPlayerBody() {
  const r = PLAYER_DIMS.radius
  body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, HALF, 0))
  collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF - r, r).setFriction(0), body)
  controller = world.createCharacterController(0.02)
  controller.setUp({ x: 0, y: 1, z: 0 })
  controller.enableAutostep(PHYSICS.stepHeight, 0.15, false)
  controller.enableSnapToGround(PHYSICS.snapToGround)
  controller.setMaxSlopeClimbAngle((PHYSICS.maxSlope * Math.PI) / 180)
  controller.setMinSlopeSlideAngle(((PHYSICS.maxSlope + 5) * Math.PI) / 180)
  onTick(step)
}

// Puts the player somewhere at once (a trip, a respawn, a server correction).
export function placePlayer(x, z, yaw = player.facing, { y = 0.05, turnCamera = true, isHome = true } = {}) {
  if (isHome) home = { x, y, z, yaw }
  player.position.x = prev.x = player.renderPosition.x = x
  player.position.y = prev.y = player.renderPosition.y = y
  player.position.z = prev.z = player.renderPosition.z = z
  player.velocity.x = player.velocity.y = player.velocity.z = 0
  player.grounded = true
  player.facing = yaw
  body.setTranslation({ x, y: y + HALF, z }, true)
  body.setNextKinematicTranslation({ x, y: y + HALF, z })
  if (turnCamera) syncYawToPlayer()
}

const TAU = Math.PI * 2
// Turns angle `from` toward `to` by at most maxDelta, the short way round.
export function rotateTowards(from, to, maxDelta) {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  if (Math.abs(diff) <= maxDelta) return to
  return (from + Math.sign(diff) * maxDelta) % TAU
}

function step(dt) {
  prev.x = player.position.x
  prev.y = player.position.y
  prev.z = player.position.z

  // Camera-relative ground basis.
  const yaw = getYaw()
  const mv = inputState.move
  const len = player.frozen ? 0 : Math.hypot(mv.x, mv.z)
  const scale = len > 1 ? 1 / len : len > 0 ? 1 : 0
  const wishX = (-Math.sin(yaw) * mv.z + Math.cos(yaw) * mv.x) * scale
  const wishZ = (-Math.cos(yaw) * mv.z - Math.sin(yaw) * mv.x) * scale

  // Velocity moves toward the target as one 2D vector, so it curves instead of warping per axis.
  const v = player.velocity
  const rate = (!player.grounded ? PHYSICS.airAccel : len > 0.01 ? PHYSICS.accel : PHYSICS.decel) * dt
  const dx = wishX * player.speed - v.x
  const dz = wishZ * player.speed - v.z
  const dist = Math.hypot(dx, dz)
  const k = dist <= rate || dist === 0 ? 1 : rate / dist
  v.x += dx * k
  v.z += dz * k

  // Jump: buffered a little before landing, and allowed a little after leaving a ledge.
  if (inputState.jump) {
    if (!player.frozen) jumpQueued = PHYSICS.jumpBuffer
    inputState.jump = false
  }
  sinceGrounded = player.grounded ? 0 : sinceGrounded + dt
  let jumped = false
  if (jumpQueued > 0 && sinceGrounded <= PHYSICS.coyoteTime) {
    v.y = PHYSICS.jumpSpeed * player.jump
    jumpQueued = 0
    sinceGrounded = PHYSICS.coyoteTime + 1
    jumped = true
    player.onJump?.()
  }
  jumpQueued = Math.max(0, jumpQueued - dt)

  v.y += PHYSICS.gravity * player.gravity * dt
  if (player.grounded && !jumped && v.y < -2) v.y = -2 // stay pressed to slopes

  desired.x = v.x * dt
  desired.y = v.y * dt
  desired.z = v.z * dt
  controller.computeColliderMovement(collider, desired, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS)
  const moved = controller.computedMovement()
  const wasAir = !player.grounded
  player.grounded = !jumped && controller.computedGrounded()
  if (wasAir && player.grounded && v.y < -6) player.onLand?.()

  if (v.y > 0 && moved.y < desired.y * 0.5) v.y = 0 // a ceiling stops the rise

  const t = body.translation()
  next.x = t.x + moved.x
  next.y = t.y + moved.y
  next.z = t.z + moved.z
  body.setNextKinematicTranslation(next)
  player.position.x = next.x
  player.position.y = next.y - HALF
  player.position.z = next.z

  if (player.position.y < PHYSICS.killY) {
    placePlayer(home.x, home.z, home.yaw, { y: home.y })
    onFall?.()
    return
  }

  // Turns toward its heading, or toward a target in reach.
  if (player.aim !== null) player.facing = rotateTowards(player.facing, player.aim, PHYSICS.turnSpeed * 1.3 * dt)
  else if (Math.hypot(wishX, wishZ) > 0.05) player.facing = rotateTowards(player.facing, Math.atan2(wishX, wishZ), PHYSICS.turnSpeed * dt)
}

// Called once per frame after the physics ticks: interpolated feet position.
export function interpolate() {
  const p = player.position
  const r = player.renderPosition
  r.x = prev.x + (p.x - prev.x) * alpha
  r.y = prev.y + (p.y - prev.y) * alpha
  r.z = prev.z + (p.z - prev.z) * alpha
}
