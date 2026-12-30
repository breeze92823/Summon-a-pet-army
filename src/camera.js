import { inputState } from './input.js'
import { player } from './player.js'
import { segmentClear } from './physics.js'
import { CAMERA, JUICE } from './config.js'

// Third-person chase camera: it owns its yaw and pitch and orbits the player with one smoothing
// stage on the followed point, an eased wheel zoom, and a ray against static colliders that pulls
// the boom in so it never sits inside a wall. Shake, push-in and field-of-view kicks are added on
// top and shrink to nothing with reduced motion.
const state = { yaw: 0, pitch: CAMERA.startPitch }
const TELEPORT_DISTANCE = 15 // a same-frame jump bigger than this snaps

let sensitivity = 1 // the Bloxity `camera_sensitivity` setting
export const setCameraSensitivity = (value) => (sensitivity = value)

// --- Effects ---
let motion = 1 // 0 = reduced motion
export const setMotion = (value) => (motion = value)
export const getMotion = () => motion
let trauma = 0
let push = 0
let pushTarget = 0
let kick = 0 // extra field of view, degrees
let time = 0
export const shake = (amount) => (trauma = Math.max(trauma, amount * motion))
export const pushIn = (on) => (pushTarget = on ? JUICE.pushIn * motion : 0)
export const fovKick = (degrees) => (kick = degrees * motion)

// A short film: at(k, eye, look) places the camera for k = 0..1. It blends in and out of the normal
// view and can be skipped at any time. With reduced motion there is none.
let shot = null
export function playShot(secs, at, done = null) {
  if (!motion) return done?.()
  shot = { t: 0, secs, at, done }
}
export function skipShot() {
  if (shot) shot.t = Math.max(shot.t, shot.secs - 0.3)
}
export const filming = () => !!shot
const eye = { x: 0, y: 0, z: 0 }
const look = { x: 0, y: 0, z: 0 }

const followed = { x: 0, y: 0, z: 0 } // smoothed feet position
const last = { x: 0, y: 0, z: 0 }
let ready = false
let zoomTarget = CAMERA.distance
let zoomEased = CAMERA.distance
let clearance = 1 // 0..1 of the boom the walls allow, eased back out

export const getYaw = () => state.yaw
export const setView = (yaw, pitch = state.pitch, zoom = zoomTarget) => {
  state.yaw = yaw
  state.pitch = pitch
  zoomTarget = zoomEased = zoom
}
// Glides to a distance, e.g. further back in a boss fight. The wheel still works from there.
export const zoomTo = (zoom) => (zoomTarget = zoom)
// Snaps the orbit to sit directly behind the player.
export function syncYawToPlayer() {
  state.yaw = player.facing + Math.PI
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)

export function update(camera, dt) {
  time += dt
  state.yaw -= inputState.look.dx * CAMERA.lookSensitivity * sensitivity
  state.pitch = clamp(state.pitch + inputState.look.dy * CAMERA.lookSensitivity * sensitivity, CAMERA.minPitch, CAMERA.maxPitch)
  inputState.look.dx = 0
  inputState.look.dy = 0
  if (inputState.zoom !== 0) {
    zoomTarget = clamp(zoomTarget + inputState.zoom * CAMERA.zoomStep, CAMERA.minDistance, CAMERA.maxDistance)
    inputState.zoom = 0
  }

  const p = player.renderPosition
  const teleported = Math.hypot(p.x - last.x, p.z - last.z) > TELEPORT_DISTANCE
  last.x = p.x
  last.z = p.z
  const t = !ready || teleported ? 1 : 1 - Math.exp(-CAMERA.followLerp * dt)
  followed.x += (p.x - followed.x) * t
  followed.y += (p.y - followed.y) * t
  followed.z += (p.z - followed.z) * t
  if (t === 1) clearance = 1
  ready = true

  push += (pushTarget - push) * (1 - Math.exp(-5 * dt))
  kick *= Math.exp(-3.5 * dt)
  const fov = CAMERA.fov + kick
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }

  zoomEased += (zoomTarget - zoomEased) * (1 - Math.exp(-CAMERA.zoomEase * dt))
  const distance = zoomEased * (1 - push) * (camera.aspect < 0.8 ? CAMERA.portraitBoost : 1)
  const lx = followed.x
  const ly = followed.y + player.dims.height * CAMERA.targetHeight
  const lz = followed.z
  const cp = Math.cos(state.pitch)
  const px = lx + Math.sin(state.yaw) * cp * distance
  const py = Math.max(0.4, ly + Math.sin(state.pitch) * distance)
  const pz = lz + Math.cos(state.yaw) * cp * distance

  const hit = segmentClear(lx, ly, lz, px, py, pz)
  const want = hit < 1 ? Math.max(0.12, hit - 0.05) : 1
  clearance = want < clearance ? want : clearance + (want - clearance) * (1 - Math.exp(-CAMERA.clearEase * dt))
  camera.position.set(lx + (px - lx) * clearance, ly + (py - ly) * clearance, lz + (pz - lz) * clearance)
  if (shot) {
    shot.t += dt
    const k = Math.min(1, shot.t / shot.secs)
    shot.at(k, eye, look)
    const ease = (v) => v * v * (3 - 2 * v)
    const w = ease(Math.min(1, shot.t / 0.35)) * ease(Math.min(1, Math.max(0, shot.secs - shot.t) / 0.3))
    camera.position.set(camera.position.x + (eye.x - camera.position.x) * w, camera.position.y + (eye.y - camera.position.y) * w, camera.position.z + (eye.z - camera.position.z) * w)
    camera.lookAt(lx + (look.x - lx) * w, ly + (look.y - ly) * w, lz + (look.z - lz) * w)
    if (k >= 1) {
      const end = shot.done
      shot = null
      end?.()
    }
  } else camera.lookAt(lx, ly, lz)

  if (trauma > 0.002) {
    camera.position.x += Math.sin(time * 71) * trauma
    camera.position.y += Math.sin(time * 89 + 1) * trauma
    camera.position.z += Math.sin(time * 63 + 2) * trauma
    trauma *= Math.exp(-JUICE.shakeDecay * dt)
  }
}
