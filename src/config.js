// Every CLIENT tunable: look, controls, camera, animation, performance. Gameplay numbers and names
// live in shared/balance.js, places in shared/layout.js (both shared with the server).

// --- Identity -------------------------------------------------------------
export const GAME_SLUG = 'summon-a-pet-army' // slug registered on bloxity.io
export const GAME_TITLE = 'Summon a Pet Army'

// Forces the Bloxity SDK and avatar CDN to be treated as unavailable (see .env.example).
export const DEV_MODE = import.meta.env.VITE_DEV_MODE === 'true'

// --- Physics (physics.js, player.js); metres, +X east, +Z south, +Y up ---------------------
export const PHYSICS = {
  gravity: -26, // m/s^2
  fixedStep: 1 / 60, // s per physics tick; rendering interpolates between ticks
  maxSubSteps: 5, // a long frame never runs more ticks than this
  accel: 80, // m/s^2 toward the target velocity on the ground
  airAccel: 34, // m/s^2 steering while airborne
  decel: 70, // m/s^2 when no key is held
  turnSpeed: 13, // rad/s the body turns toward its heading
  jumpSpeed: 9.6, // m/s
  coyoteTime: 0.1, // s after leaving a ledge a jump still counts
  jumpBuffer: 0.12, // s a jump pressed before landing is remembered
  stepHeight: 0.5, // m autostep
  maxSlope: 50, // degrees the player can walk up
  snapToGround: 0.4, // m the controller stays glued to downward steps and slopes
  killY: -8, // fell this far: back to the zone's arrival point
}
export const PLAYER_DIMS = { radius: 0.6, height: 1.9 } // capsule the character controller moves

// --- Look ------------------------------------------------------------------
export const STUD = 0.6 // m per brick stud, everywhere in the world
export const TILE = 6 // m per checker square
// Sky, light and fog of each zone, by day and by night (lighting.js blends them).
const NIGHT = {
  zenith: '#101c4e', horizon: '#3a5690', cloud: '#5468a8', cloudAmount: 0.55, sunColor: '#b9c8ff', sunIntensity: 1.9, sunElevation: 50, sunAzimuth: -50,
  hemiSky: '#8ea6f2', hemiGround: '#66789e', hemiIntensity: 2.6, stars: 1, fogNear: 60, fogFar: 330, exposure: 1.05,
}
export const SKIES = {
  transition: 6, // s to blend day <-> night
  meadow: {
    day: {
      zenith: '#2a86ea', horizon: '#b7e4fb', cloud: '#ffffff', cloudAmount: 1, sunColor: '#fff3d6', sunIntensity: 1.9, sunElevation: 54, sunAzimuth: 38,
      hemiSky: '#e8f4ff', hemiGround: '#c2cdb8', hemiIntensity: 2.7, stars: 0, fogNear: 45, fogFar: 380, exposure: 1,
    },
    night: NIGHT,
  },
  canyon: {
    day: {
      zenith: '#3f8fe0', horizon: '#ffe0ae', cloud: '#fff4e2', cloudAmount: 0.6, sunColor: '#ffe6b8', sunIntensity: 2.0, sunElevation: 48, sunAzimuth: -40,
      hemiSky: '#fff2e0', hemiGround: '#d8b08a', hemiIntensity: 2.5, stars: 0, fogNear: 45, fogFar: 340, exposure: 1,
    },
    night: { ...NIGHT, zenith: '#1c1748', horizon: '#6a4a78', hemiGround: '#8a6678' },
  },
}
// The other worlds: only what differs from the Meadow's day, and their night.
const DAY = SKIES.meadow.day
const sky = (day, night = {}) => ({ day: { ...DAY, ...day }, night: { ...NIGHT, ...night } })
SKIES.peaks = sky({ zenith: '#4a90dc', horizon: '#e4f2ff', cloudAmount: 1, sunColor: '#fff6ea', sunIntensity: 1.7, sunElevation: 42, hemiSky: '#eaf4ff', hemiGround: '#cfdcec', hemiIntensity: 2.7, fogNear: 35, fogFar: 260 }, { zenith: '#0f1c50', horizon: '#4a6aa8', hemiGround: '#8fa4d0' })
SKIES.hollow = sky({ zenith: '#2a1a5a', horizon: '#6a4aa0', cloud: '#5a3f94', cloudAmount: 0.5, sunColor: '#d8b8ff', sunIntensity: 1.3, sunElevation: 58, hemiSky: '#d9c4ff', hemiGround: '#8a78b8', hemiIntensity: 2.5, stars: 0.5, fogNear: 24, fogFar: 190 }, { zenith: '#120a34', horizon: '#43307c', hemiGround: '#6a5aa4' })
SKIES.ocean = sky({ zenith: '#0f5f9c', horizon: '#4fc4e0', cloud: '#a8f0ff', cloudAmount: 0.35, sunColor: '#d6fbff', sunIntensity: 1.6, sunElevation: 72, hemiSky: '#c8f4ff', hemiGround: '#7fb8c8', hemiIntensity: 2.7, fogNear: 18, fogFar: 170 }, { zenith: '#04203f', horizon: '#14557c', cloudAmount: 0.2, stars: 0, hemiGround: '#4a86a4' })
SKIES.volcano = sky({ zenith: '#4a2430', horizon: '#ff9a5c', cloud: '#5a3a3e', cloudAmount: 1, sunColor: '#ffd0a0', sunIntensity: 1.7, sunElevation: 38, sunAzimuth: -30, hemiSky: '#ffd9c4', hemiGround: '#b88474', hemiIntensity: 2.4, fogNear: 26, fogFar: 210 }, { zenith: '#1c0d18', horizon: '#a0402c', cloud: '#38222a', hemiGround: '#9a5a50' })
SKIES.jungle = sky({ zenith: '#2f8fc0', horizon: '#d6f0b4', cloud: '#fbffe8', cloudAmount: 0.8, sunColor: '#fff0b8', sunIntensity: 1.8, sunElevation: 60, hemiSky: '#ecffe0', hemiGround: '#a8c088', hemiIntensity: 2.6, fogNear: 26, fogFar: 210 }, { zenith: '#0c2440', horizon: '#2c6a60', hemiGround: '#6a9a80' })
SKIES.isles = sky({ zenith: '#2f9af0', horizon: '#fff0d0', cloud: '#ffffff', cloudAmount: 1, sunColor: '#fff2cc', sunIntensity: 1.9, sunElevation: 46, hemiSky: '#f0faff', hemiGround: '#e0d8e8', hemiIntensity: 2.8, fogNear: 60, fogFar: 420 }, { zenith: '#1a1f5c', horizon: '#7a6ab0', hemiGround: '#a09ad0' })
SKIES.sanctum = sky({ zenith: '#1b1e52', horizon: '#6f6fc4', cloud: '#8f8fd8', cloudAmount: 0.45, sunColor: '#dfe2ff', sunIntensity: 1.7, sunElevation: 52, hemiSky: '#dcdcff', hemiGround: '#8c88c0', hemiIntensity: 2.5, stars: 1, fogNear: 34, fogFar: 260 }, { zenith: '#0b0c30', horizon: '#3f3f8c', hemiGround: '#6f6cb0' })
SKIES.godfall = sky({ zenith: '#5a3a78', horizon: '#ffd890', cloud: '#ffe9c4', cloudAmount: 1, sunColor: '#ffe6a8', sunIntensity: 2, sunElevation: 32, sunAzimuth: 170, hemiSky: '#fff0d6', hemiGround: '#c8a890', hemiIntensity: 2.6, fogNear: 36, fogFar: 300 }, { zenith: '#241844', horizon: '#a0687c', hemiGround: '#a88aa4' })
SKIES.hub = { day: { ...SKIES.meadow.day, fogNear: 90, fogFar: 460 }, night: { ...NIGHT, fogNear: 100, fogFar: 420 } }
export const LIGHT = { shadowRange: 34 } // half-width of the sun's shadow box around the player

// Default (fallback) character look, used only when player.glb cannot load.
export const CHARACTER_COLORS = { skin: '#f2c79a', suit: '#2f6fd0', hair: '#4a2f1c' }

export const MATERIAL_PBR = {
  PLAYER: { roughness: 0.7, metalness: 0 },
  GROUND: { roughness: 0.95, metalness: 0 },
}

// --- Graphics presets, picked by the Bloxity graphics_quality setting ----------
// remotePets: how many pets of each other player are drawn. detail: small ground props.
export const GRAPHICS_PRESETS = {
  Low: { shadows: false, shadowMap: 512, antialias: false, dpr: 1, particles: 0.4, remotePets: 1, detail: 0.35, sceneryShadows: false },
  Medium: { shadows: true, shadowMap: 1024, antialias: false, dpr: 1.5, particles: 0.65, remotePets: 2, detail: 0.6, sceneryShadows: false },
  High: { shadows: true, shadowMap: 2048, antialias: true, dpr: 2, particles: 1, remotePets: 4, detail: 1, sceneryShadows: true },
  Ultra: { shadows: true, shadowMap: 4096, antialias: true, dpr: 2, particles: 1, remotePets: 8, detail: 1, sceneryShadows: true },
}

// Phones and tablets default to a lighter preset when the portal sends no value,
// and any preset is capped there (a phone at DPR 3 renders 9x the pixels).
export const COARSE_POINTER = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
export const DEFAULT_GRAPHICS = COARSE_POINTER ? 'Medium' : 'High'
export const MOBILE_GRAPHICS_CAP = { dpr: 1.5, shadowMap: 1024, particles: 0.65, remotePets: 2, detail: 0.6 }

// The preset to render with on this device.
export function graphicsPreset(name) {
  const p = GRAPHICS_PRESETS[name] ?? GRAPHICS_PRESETS[DEFAULT_GRAPHICS]
  if (!COARSE_POINTER) return p
  const cap = MOBILE_GRAPHICS_CAP
  const out = { ...p, sceneryShadows: false }
  for (const k of Object.keys(cap)) out[k] = Math.min(p[k], cap[k])
  return out
}
// When the frame rate stays under `low` for `after` s, the resolution drops a step.
export const AUTO_QUALITY = { low: 40, after: 4, scales: [1, 0.85, 0.7] }

// --- Touch controls (touch.js) --------------------------------------------------
export const TOUCH = {
  deadZone: 0.12, // fraction of the joystick radius that does nothing
  lookScale: 1.5, // touch drag pixels -> look, relative to a mouse pixel
  pinchPixelsPerNotch: 30, // finger spread change that equals one wheel notch
  tapTravel: 14, // px a finger may move and still count as a tap
  tapTime: 260, // ms
}

// --- Camera (camera.js) -------------------------------------------------------
export const CAMERA = {
  fov: 62,
  near: 0.2,
  far: 700,
  startPitch: 0.3, // radians above the horizon
  minPitch: -0.15,
  maxPitch: 1.35,
  distance: 13, // resting boom length, m
  minDistance: 5,
  maxDistance: 34,
  portraitBoost: 1.25, // boom multiplier on tall screens, where the view is narrow
  followLerp: 14, // 1/s: the one smoothing stage, on the point the camera follows
  targetHeight: 1.05, // look-at point as a fraction of player height
  lookSensitivity: 0.0045, // rad per pixel dragged
  zoomStep: 1.1, // m per wheel notch
  zoomEase: 12, // 1/s the zoom glides to its target
  clearEase: 6, // 1/s the boom eases back out once a wall stops blocking it
}
// Hit feel. Everything here is scaled down by reduced motion.
export const JUICE = {
  shake: { hit: 0.07, heavy: 0.13, crit: 0.2, hurt: 0.25, slam: 0.55, summon: 0.12 }, // m at the start
  shakeDecay: 7, // 1/s
  hitStop: { hit: 0.03, heavy: 0.05, crit: 0.075 }, // s
  pushIn: 0.28, // share of the boom the summon camera moves in
  travelFov: 26, // degrees
}

// --- Bloxity (bloxity.js, avatar/) -------------------------------------------------
// SDK setting keys this game listens for; registering a listener makes the control
// appear in the portal's settings menu.
export const SETTINGS = {
  graphics_quality: { def: DEFAULT_GRAPHICS, type: 'enum', values: ['Low', 'Medium', 'High', 'Ultra'] },
  master_volume: { def: '80', type: 'number', min: 0, max: 100 },
  music_volume: { def: '80', type: 'number', min: 0, max: 100 },
  camera_sensitivity: { def: '1', type: 'number', min: 0.1, max: 5 },
  show_fps: { def: 'false', type: 'bool' },
  fullscreen: { def: 'false', type: 'bool' },
}

// The base rig, measured from player.glb: origin at the feet, 6.4 units tall at bind pose.
export const RIG_HEIGHT = 6.4
// Bind-pose values of the rig nodes the SDK proportions drive.
export const RIG = { armOffsetX: 2, legOffsetX: 0.6, neckOffsetY: 0.6 }
// getProportions() ranges, straight from the SDK spec; clamped before they reach the scene graph.
export const PROPORTIONS = {
  height: { def: 1, min: 0.5, max: 1.6 },
  shoulderWidth: { def: 1, min: 0.5, max: 1.5 },
  armLength: { def: 1, min: 0.05, max: 3 },
  legOffsetX: { def: 1, min: -0.7, max: 5 },
  torsoScaleX: { def: 1, min: 0.3, max: 2 },
  neckHeight: { def: 1, min: 0.94, max: 1.2 },
  headScale: { def: 1, min: 0.3, max: 2.6 },
}

// Procedural animation (avatar/animator.js), ported from Clean Leaves for Loot.
// Rotations are radians in CHARACTER space: +X swings a limb backward, +Y yaws, +Z rolls.
const deg = (d) => (d * Math.PI) / 180
export const ANIM = {
  airborneDelay: 0.07, // s off the ground before the air pose (ignores a step down a ledge)
  // Walk -> run is one cycle at two depths; phase advances with distance travelled.
  locomotion: {
    minFrequency: 0.7,
    maxFrequency: 3.6,
    strideDistance: 3.8, // m per cycle
    idleSpeed: 0.6,
    walkSpeed: 2.5,
    runSpeed: 8,
    sprintSpeed: 13,
    hipSwing: { walk: deg(22), run: deg(42), sprint: deg(56) },
    kneeBend: { walk: deg(30), run: deg(58), sprint: deg(72) },
    armSwing: { walk: deg(18), run: deg(36), sprint: deg(52) },
    elbowBend: { walk: deg(14), run: deg(44), sprint: deg(70) },
    torsoTwist: { walk: deg(4), run: deg(7), sprint: deg(9) },
    torsoLean: { walk: deg(3), run: deg(10), sprint: deg(18) },
    headCounterTwist: { walk: deg(2), run: deg(4), sprint: deg(5) },
    torsoRoll: { walk: deg(2), run: deg(3), sprint: deg(3) },
    bob: { walk: 0.03, run: 0.07, sprint: 0.09 }, // m, on the avatar root
    bankAngle: deg(9),
    bankRate: 8,
  },
  idle: {
    breathFrequency: 0.35,
    breathAmount: deg(1.8),
    breathBob: 0.007,
    basePose: {
      ArmL1: { x: deg(-4), z: deg(8) },
      ArmL2: { x: deg(12) },
      ArmR1: { x: deg(-4), z: deg(-8) },
      ArmR2: { x: deg(12) },
      LegL1: { x: deg(-4) },
      LegR1: { x: deg(4) },
    },
  },
  airborne: {
    rise: {
      LegL1: { x: deg(-38) }, LegR1: { x: deg(8) }, LegL2: { x: deg(62) }, LegR2: { x: deg(40) },
      ArmL1: { x: deg(-40), z: deg(34) }, ArmR1: { x: deg(-30), z: deg(-34) },
      ArmL2: { x: deg(30) }, ArmR2: { x: deg(30) }, Spine1: { x: deg(6) },
    },
    fall: {
      LegL1: { x: deg(-14) }, LegR1: { x: deg(10) }, LegL2: { x: deg(22) }, LegR2: { x: deg(18) },
      ArmL1: { x: deg(-70), z: deg(40) }, ArmR1: { x: deg(-60), z: deg(-40) },
      ArmL2: { x: deg(20) }, ArmR2: { x: deg(20) }, Spine1: { x: deg(-4) },
    },
    velocityReference: 8, // m/s vertical speed that reads as fully rising / falling
  },
  landing: {
    duration: 0.16,
    pose: {
      LegL1: { x: deg(-34) }, LegR1: { x: deg(-34) }, LegL2: { x: deg(58) }, LegR2: { x: deg(58) },
      ArmL1: { x: deg(-18), z: deg(20) }, ArmR1: { x: deg(-18), z: deg(-20) }, Spine1: { x: deg(14) },
    },
    bobY: -0.2,
  },
  transitions: { toLocomotion: 0.14, toAirborne: 0.12, toLanding: 0.06 }, // s to blend a pose change
}

export const FONT_FAMILY = 'Fredoka'

export function clamp(n, min, max) {
  return n < min ? min : n > max ? max : n
}

// Coerce one raw SDK string against its SETTINGS entry.
export function coerceSetting(key, raw) {
  const spec = SETTINGS[key]
  if (!spec) return raw
  const value = raw === '' || raw == null ? spec.def : raw
  if (spec.type === 'bool') return value === 'true' || value === true
  if (spec.type === 'enum') return spec.values.includes(value) ? value : spec.def
  const n = Number(value)
  return clamp(Number.isFinite(n) ? n : Number(spec.def), spec.min, spec.max)
}
