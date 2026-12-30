// All sound, synthesised in code: nothing is downloaded and everything is original (CREDITS.md).
//  - one AudioContext, unlocked by the first touch, click or key
//  - music, effects, UI and ambience channels -> master -> limiter
//  - one music track at a time, crossfaded; short "duck" for big moments
//  - a cap on voices overall and per sound, short cooldowns and slight pitch changes, so rapid
//    punching or six drummers never pile up
const RATE = 32000
const MAX_VOICES = 24
const PER_SOUND = 3
const TAU = Math.PI * 2

let ctx = null
let master = null
let channels = {}
let masterVolume = 0.8
let musicVolume = 0.8
let musicGain = null // the ducking stage
let tap = null // development only
let hold = 0 // reasons to be silent (hidden tab, ad)
const muted = new Set()
let voices = 0
const buffers = new Map()
const lastPlayed = new Map()
const playing = new Map()
let listener = null // { x, z } of the local player

// --- Effects: small layered recipes rendered once into buffers ----------------------------------
// layer: [wave, f0, f1, gain, attack, decay, delay = 0, bend = 1, lowpass = 1]
const S = 'sine'
const T = 'tri'
const Q = 'square'
const N = 'noise'
const SOUNDS = {
  punch1: { v: 0.75, l: [[S, 210, 60, 0.9, 0.001, 0.11], [N, 0, 0, 0.55, 0.001, 0.05, 0, 1, 0.35], [Q, 320, 120, 0.12, 0.001, 0.05]] },
  punch2: { v: 0.75, l: [[S, 240, 70, 0.9, 0.001, 0.1], [N, 0, 0, 0.5, 0.001, 0.045, 0, 1, 0.45], [T, 420, 150, 0.2, 0.001, 0.05]] },
  punch3: { v: 0.95, l: [[S, 190, 42, 1, 0.001, 0.2], [N, 0, 0, 0.7, 0.001, 0.09, 0, 1, 0.3], [Q, 260, 70, 0.16, 0.001, 0.09]] },
  crit: { v: 0.8, l: [[S, 170, 40, 1, 0.001, 0.24], [N, 0, 0, 0.6, 0.001, 0.12, 0, 1, 0.5], [T, 1250, 1900, 0.32, 0.001, 0.2, 0.01], [T, 1880, 2500, 0.2, 0.001, 0.22, 0.05]] },
  whoosh: { v: 0.28, l: [[N, 0, 0, 0.8, 0.05, 0.12, 0, 1, 0.16]] },
  bite: { v: 0.42, l: [[N, 0, 0, 0.6, 0.001, 0.05, 0, 1, 0.5], [T, 520, 190, 0.5, 0.001, 0.08]] },
  hurt: { v: 0.6, l: [[S, 300, 110, 0.8, 0.002, 0.2], [Q, 180, 80, 0.16, 0.002, 0.14], [N, 0, 0, 0.3, 0.001, 0.06, 0, 1, 0.25]] },
  squeak: { v: 0.34, l: [[T, 720, 1150, 0.7, 0.008, 0.1], [S, 1440, 2100, 0.2, 0.008, 0.08]] },
  defeat: { v: 0.7, l: [[T, 660, 330, 0.5, 0.004, 0.24], [T, 495, 247, 0.4, 0.004, 0.32, 0.09], [S, 1320, 1980, 0.25, 0.02, 0.5, 0.16], [S, 1760, 2640, 0.16, 0.02, 0.55, 0.26]] },
  charge: { v: 0.6, l: [[T, 200, 900, 0.42, 0.5, 0.25, 0, 1.6], [S, 400, 1800, 0.25, 0.5, 0.25, 0, 1.6], [N, 0, 0, 0.16, 0.6, 0.2, 0, 1, 0.3]] },
  summon: { v: 0.95, l: [[S, 130, 40, 1, 0.001, 0.4], [N, 0, 0, 0.5, 0.001, 0.25, 0, 1, 0.45], [T, 523, 523, 0.3, 0.004, 0.5], [T, 659, 659, 0.3, 0.004, 0.5, 0.06], [T, 784, 784, 0.3, 0.004, 0.55, 0.12], [T, 1047, 1047, 0.34, 0.004, 0.8, 0.18], [S, 2093, 2093, 0.14, 0.004, 0.9, 0.24]] },
  isnew: { v: 0.6, l: [[T, 784, 784, 0.4, 0.004, 0.2], [T, 988, 988, 0.4, 0.004, 0.2, 0.09], [T, 1175, 1175, 0.4, 0.004, 0.2, 0.18], [T, 1568, 1568, 0.45, 0.004, 0.6, 0.27], [S, 3136, 3136, 0.12, 0.004, 0.5, 0.27]] },
  release: { v: 0.45, l: [[S, 880, 440, 0.5, 0.02, 0.4], [S, 1320, 660, 0.25, 0.02, 0.45, 0.06]] },
  coin: { v: 0.34, l: [[Q, 988, 988, 0.22, 0.001, 0.05], [Q, 1319, 1319, 0.24, 0.001, 0.16, 0.05], [S, 2637, 2637, 0.2, 0.001, 0.14, 0.05]] },
  buy: { v: 0.6, l: [[N, 0, 0, 0.35, 0.001, 0.04, 0, 1, 0.7], [T, 659, 659, 0.35, 0.002, 0.12, 0.03], [T, 880, 880, 0.35, 0.002, 0.12, 0.1], [T, 1319, 1319, 0.4, 0.002, 0.4, 0.17]] },
  upgrade: { v: 0.75, l: [[T, 392, 392, 0.34, 0.004, 0.18], [T, 523, 523, 0.34, 0.004, 0.18, 0.1], [T, 659, 659, 0.34, 0.004, 0.18, 0.2], [T, 784, 784, 0.36, 0.004, 0.7, 0.3], [T, 1047, 1047, 0.3, 0.004, 0.8, 0.3], [N, 0, 0, 0.12, 0.2, 0.4, 0.1, 1, 0.6]] },
  no: { v: 0.4, l: [[Q, 196, 185, 0.3, 0.003, 0.1], [Q, 155, 147, 0.3, 0.003, 0.16, 0.11]] },
  click: { v: 0.35, l: [[T, 620, 880, 0.6, 0.001, 0.045], [N, 0, 0, 0.2, 0.001, 0.015, 0, 1, 0.8]] },
  open: { v: 0.38, l: [[T, 420, 760, 0.5, 0.004, 0.09], [N, 0, 0, 0.2, 0.004, 0.06, 0, 1, 0.3]] },
  close: { v: 0.34, l: [[T, 700, 380, 0.5, 0.004, 0.09]] },
  jump: { v: 0.26, l: [[S, 260, 520, 0.7, 0.004, 0.12]] },
  land: { v: 0.3, l: [[S, 120, 60, 0.8, 0.001, 0.09], [N, 0, 0, 0.3, 0.001, 0.05, 0, 1, 0.15]] },
  step: { v: 0.11, l: [[N, 0, 0, 0.7, 0.001, 0.045, 0, 1, 0.12], [S, 140, 80, 0.4, 0.001, 0.04]] },
  portal: { v: 0.6, l: [[S, 220, 1100, 0.4, 0.15, 0.5, 0, 1.4], [T, 330, 1650, 0.2, 0.15, 0.5, 0, 1.4], [N, 0, 0, 0.3, 0.25, 0.4, 0, 1, 0.22]] },
  warn: { v: 0.6, l: [[Q, 110, 116, 0.22, 0.03, 0.3], [T, 220, 233, 0.4, 0.03, 0.34], [N, 0, 0, 0.16, 0.1, 0.3, 0, 1, 0.1]] },
  slam: { v: 1, l: [[S, 95, 26, 1, 0.001, 0.6], [N, 0, 0, 0.8, 0.001, 0.35, 0, 1, 0.16], [N, 0, 0, 0.35, 0.02, 0.6, 0.05, 1, 0.07]] },
  roar: { v: 0.8, l: [[Q, 92, 58, 0.34, 0.05, 0.8], [Q, 97, 61, 0.3, 0.05, 0.8], [N, 0, 0, 0.4, 0.08, 0.7, 0, 1, 0.09]] },
  victory: { v: 0.85, l: [[T, 523, 523, 0.3, 0.004, 0.18], [T, 523, 523, 0.3, 0.004, 0.18, 0.16], [T, 523, 523, 0.3, 0.004, 0.18, 0.28], [T, 698, 698, 0.36, 0.004, 0.5, 0.4], [T, 880, 880, 0.3, 0.004, 0.5, 0.4], [T, 784, 784, 0.32, 0.004, 0.2, 0.75], [T, 1047, 1047, 0.4, 0.004, 1.1, 0.92], [T, 1319, 1319, 0.3, 0.004, 1.1, 0.92], [S, 262, 262, 0.4, 0.004, 1, 0.92]] },
  down: { v: 0.7, l: [[T, 440, 220, 0.4, 0.01, 0.4], [T, 349, 175, 0.4, 0.01, 0.5, 0.2], [T, 262, 98, 0.45, 0.01, 0.9, 0.42]] },
  // Attacks of creatures and pets
  biteb: { v: 0.42, l: [[N, 0, 0, 0.6, 0.001, 0.06, 0, 1, 0.38], [T, 430, 160, 0.5, 0.001, 0.09]] },
  punch1b: { v: 0.75, l: [[S, 185, 52, 0.95, 0.001, 0.12], [N, 0, 0, 0.6, 0.001, 0.045, 0, 1, 0.28], [T, 380, 130, 0.16, 0.001, 0.05]] },
  punch2b: { v: 0.75, l: [[S, 265, 78, 0.85, 0.001, 0.09], [N, 0, 0, 0.55, 0.001, 0.055, 0, 1, 0.4], [Q, 300, 140, 0.1, 0.001, 0.05]] },
  pew: { v: 0.34, l: [[T, 1300, 420, 0.6, 0.002, 0.13], [S, 2100, 700, 0.25, 0.002, 0.1]] },
  spit: { v: 0.4, l: [[S, 320, 620, 0.6, 0.01, 0.09], [N, 0, 0, 0.35, 0.002, 0.07, 0.02, 1, 0.22]] },
  zap: { v: 0.32, l: [[Q, 1500, 180, 0.3, 0.001, 0.11], [N, 0, 0, 0.5, 0.001, 0.08, 0, 1, 0.9], [Q, 90, 60, 0.2, 0.001, 0.1]] },
  slash: { v: 0.34, l: [[N, 0, 0, 0.8, 0.012, 0.09, 0, 1, 0.6], [T, 1700, 800, 0.18, 0.004, 0.08]] },
  stomp: { v: 0.62, l: [[S, 130, 38, 1, 0.001, 0.2], [N, 0, 0, 0.5, 0.001, 0.1, 0, 1, 0.14]] },
  whirl: { v: 0.32, l: [[N, 0, 0, 0.7, 0.06, 0.16, 0, 1, 0.3], [T, 500, 900, 0.2, 0.05, 0.14]] },
  // Bosses and the door
  warn2: { v: 0.7, l: [[Q, 82, 88, 0.24, 0.05, 0.5], [T, 330, 392, 0.34, 0.05, 0.24], [T, 392, 466, 0.34, 0.03, 0.4, 0.2], [N, 0, 0, 0.2, 0.2, 0.4, 0, 1, 0.12]] },
  zapbig: { v: 0.95, l: [[N, 0, 0, 1, 0.001, 0.25, 0, 1, 0.8], [S, 120, 30, 0.9, 0.001, 0.5], [Q, 1900, 120, 0.22, 0.001, 0.2], [N, 0, 0, 0.4, 0.05, 0.7, 0.08, 1, 0.08]] },
  lockbreak: { v: 0.8, l: [[Q, 880, 300, 0.24, 0.001, 0.1], [N, 0, 0, 0.9, 0.001, 0.14, 0, 1, 0.8], [T, 2400, 1500, 0.3, 0.001, 0.3, 0.05], [T, 1800, 1200, 0.25, 0.001, 0.3, 0.14]] },
  door: { v: 1, l: [[N, 0, 0, 1, 0.3, 1.9, 0, 1, 0.05], [S, 58, 40, 0.8, 0.2, 2, 0], [Q, 46, 38, 0.2, 0.2, 1.8, 0], [T, 523, 523, 0.24, 0.02, 0.7, 1.9], [T, 784, 784, 0.24, 0.02, 0.8, 2.05], [T, 1047, 1047, 0.28, 0.02, 1.2, 2.2]] },
  // Rewards, from small to large
  chest: { v: 0.4, l: [[T, 880, 1100, 0.4, 0.004, 0.12], [T, 1320, 1650, 0.4, 0.004, 0.2, 0.1]] },
  chestopen: { v: 0.75, l: [[N, 0, 0, 0.4, 0.002, 0.08, 0, 1, 0.3], [T, 523, 523, 0.3, 0.003, 0.14, 0.06], [T, 659, 659, 0.3, 0.003, 0.14, 0.13], [T, 784, 784, 0.3, 0.003, 0.14, 0.2], [T, 1047, 1047, 0.36, 0.003, 0.5, 0.27], [S, 2637, 2637, 0.14, 0.003, 0.4, 0.3]] },
  discover: { v: 0.6, l: [[T, 587, 587, 0.34, 0.01, 0.3], [T, 880, 880, 0.34, 0.01, 0.4, 0.16], [T, 1175, 1175, 0.36, 0.01, 0.8, 0.32], [S, 587, 587, 0.2, 0.05, 1, 0.1]] },
  quest: { v: 0.62, l: [[T, 659, 659, 0.34, 0.004, 0.14], [T, 831, 831, 0.34, 0.004, 0.14, 0.1], [T, 988, 988, 0.38, 0.004, 0.5, 0.2], [S, 1976, 1976, 0.12, 0.004, 0.4, 0.2]] },
  levelup: { v: 0.36, l: [[T, 784, 1175, 0.5, 0.01, 0.12], [T, 1175, 1568, 0.45, 0.01, 0.22, 0.09]] },
  chirp: { v: 0.11, l: [[S, 2600, 3400, 0.6, 0.01, 0.06], [S, 3100, 2500, 0.6, 0.01, 0.07, 0.11], [S, 2800, 3600, 0.5, 0.01, 0.06, 0.24]] },
  // Sounds of the worlds, played now and then
  wind: { v: 0.12, l: [[N, 0, 0, 0.9, 0.9, 1.2, 0, 1, 0.045]] },
  drip: { v: 0.1, l: [[S, 1300, 2300, 0.6, 0.002, 0.07], [S, 1100, 1900, 0.4, 0.002, 0.08, 0.16]] },
  bubble: { v: 0.12, l: [[S, 340, 820, 0.6, 0.01, 0.08], [S, 420, 980, 0.5, 0.01, 0.08, 0.12], [S, 500, 1200, 0.4, 0.01, 0.07, 0.21]] },
  rumble: { v: 0.2, l: [[N, 0, 0, 1, 0.5, 1, 0, 1, 0.03], [S, 48, 38, 0.5, 0.4, 0.9]] },
  parrot: { v: 0.1, l: [[Q, 1100, 1600, 0.3, 0.01, 0.1], [Q, 1500, 900, 0.3, 0.01, 0.16, 0.14]] },
  chime: { v: 0.09, l: [[S, 1568, 1568, 0.5, 0.004, 1.1], [S, 2093, 2093, 0.35, 0.004, 1, 0.22], [S, 2637, 2637, 0.25, 0.004, 0.9, 0.5]] },
  choir: { v: 0.1, l: [[T, 523, 523, 0.4, 0.5, 1.2], [T, 659, 659, 0.35, 0.6, 1.2], [T, 784, 784, 0.35, 0.7, 1.2]] },
  cricket: { v: 0.05, l: [[S, 4300, 4300, 0.6, 0.004, 0.03], [S, 4300, 4300, 0.6, 0.004, 0.03, 0.05], [S, 4300, 4300, 0.6, 0.004, 0.03, 0.1]] },
}
// Every boss has its own voice: two growling tones, how long, how rough, and something on top.
const ROARS = {
  meadow: [92, 54, 0.9, 0.09], canyon: [150, 88, 0.6, 0.3, [Q, 900, 500, 0.08, 0.02, 0.5, 0.1]], peaks: [120, 62, 1.1, 0.12, [S, 340, 180, 0.3, 0.1, 0.8]],
  hollow: [78, 104, 1, 0.05, [T, 620, 380, 0.22, 0.1, 0.9]], ocean: [66, 44, 1.4, 0.05, [S, 260, 620, 0.35, 0.3, 0.9, 0.2]], volcano: [70, 40, 1.2, 0.16, [N, 0, 0, 0.5, 0.3, 1, 0.1, 1, 0.5]],
  jungle: [130, 52, 1.2, 0.2, [T, 420, 150, 0.4, 0.05, 0.9]], isles: [240, 130, 0.9, 0.35, [T, 1500, 760, 0.3, 0.04, 0.8]], sanctum: [104, 78, 1.3, 0.08, [S, 830, 622, 0.24, 0.2, 1.2]], godfall: [58, 55, 1.6, 0.06, [T, 349, 349, 0.24, 0.2, 1.4], [T, 415, 415, 0.24, 0.2, 1.4]],
}
for (const [zone, [a, b, len, rough, ...top]] of Object.entries(ROARS)) SOUNDS[`roar_${zone}`] = { v: 0.85, l: [[Q, a, b, 0.32, 0.05, len], [Q, a * 1.05, b * 1.04, 0.28, 0.05, len], [N, 0, 0, 0.42, 0.08, len * 0.9, 0, 1, rough], ...top] }

// One voice per drum, cycling with new pitches: skin pitch, body length, brightness, ring.
const DRUM_VOICES = [[150, 0.22, 0.16], [112, 0.32, 0.12], [170, 0.5, 0.34, 1], [92, 0.4, 0.3, 1], [210, 0.45, 0.5, 2], [330, 0.7, 0.5, 2], [84, 0.6, 0.1], [128, 0.55, 0.26, 2], [98, 0.42, 0.2, 1], [240, 0.6, 0.4, 2], [70, 0.8, 0.4, 3], [62, 0.95, 0.3, 3]]
DRUM_VOICES.forEach(([f, d, b, kind], i) => {
  const ring = kind === 1 ? [[T, f * 4.1, f * 4.05, 0.16, 0.002, 0.5]] : kind === 2 ? [[S, f * 4, f * 4, 0.28, 0.002, 0.7], [S, f * 6, f * 6, 0.12, 0.002, 0.6]] : kind === 3 ? [[Q, f * 3, f, 0.12, 0.002, 0.3], [S, f * 8, f * 8, 0.1, 0.002, 0.5]] : []
  SOUNDS[`drum${i}`] = { v: 0.85, l: [[S, f * 1.7, f * 0.62, 1, 0.001, d], [N, 0, 0, 0.42, 0.001, 0.035, 0, 1, b], [T, f * 2.4, f * 1.4, 0.22, 0.001, d * 0.4], ...ring] }
})

function render(recipe) {
  let len = 0
  for (const [, , , , a, d, delay = 0] of recipe.l) len = Math.max(len, delay + a + d * 1.3)
  const n = Math.ceil(len * RATE)
  const buf = ctx.createBuffer(1, n, RATE)
  const out = buf.getChannelData(0)
  for (const [wave, f0, f1, gain, a, d, delay = 0, bend = 1, lp = 1] of recipe.l) {
    const start = Math.floor(delay * RATE)
    const m = Math.min(n - start, Math.floor((a + d * 1.3) * RATE))
    let phase = 0
    let low = 0
    for (let i = 0; i < m; i++) {
      const t = i / RATE
      const env = t < a ? t / a : Math.exp((-(t - a) / d) * 4.2)
      let s
      if (wave === N) {
        low += (Math.random() * 2 - 1 - low) * lp
        s = low * (1 / Math.sqrt(lp)) * 0.6
      } else {
        const k = Math.min(1, t / (a + d)) ** bend
        phase += (f0 * (f1 / f0) ** k) / RATE
        const x = phase % 1
        s = wave === S ? Math.sin(x * TAU) : wave === T ? 1 - 4 * Math.abs(x - 0.5) : x < 0.5 ? 0.8 : -0.8
      }
      out[start + i] += s * env * gain
    }
  }
  // Soft clip, and a tiny fade so nothing ends in a click.
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * 1.1) * Math.min(1, (n - i) / 200)
  return buf
}

// --- Music: short scores rendered once by an OfflineAudioContext ----------------------------------
const NOTE = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }
const hz = (name) => {
  const m = /^([A-G](?:#|b)?)(\d)$/.exec(name)
  return 440 * 2 ** ((NOTE[m[1]] + (m[2] - 4) * 12 - 9) / 12)
}
// melody: 8 steps per bar, "." rests, "-" holds. chords: root + notes per bar.
const TRACKS = {
  meadow: {
    bpm: 108, lead: 'pluck', gain: 0.5, drums: 'soft',
    chords: ['C3 E4 G4 C5', 'A2 E4 A4 C5', 'F2 F4 A4 C5', 'G2 D4 G4 B4', 'C3 E4 G4 C5', 'E3 E4 G4 B4', 'F2 F4 A4 C5', 'G2 D4 G4 B4'],
    melody: ['G5 . E5 . C5 . D5 E5', 'C5 - - . A4 . C5 .', 'A5 . G5 . F5 . E5 F5', 'D5 - - . . . G4 .', 'G5 . E5 . C5 . E5 G5', 'B5 - G5 . E5 . . .', 'A5 G5 F5 E5 F5 . A5 .', 'G5 - - - . . . .', 'E5 . E5 . G5 . E5 .', 'C5 . E5 . A5 - - .', 'F5 . A5 . C6 . A5 .', 'B5 - G5 - D5 . . .', 'E5 . G5 . C6 . B5 G5', 'E5 - - . G5 . B5 .', 'A5 . F5 . D5 . F5 .', 'C5 - - - . . . .'],
  },
  canyon: {
    bpm: 96, lead: 'reed', gain: 0.46, drums: 'shaker',
    chords: ['D3 F4 A4 D5', 'D3 F4 A4 D5', 'C3 E4 G4 C5', 'D3 F4 A4 D5', 'Bb2 F4 Bb4 D5', 'C3 E4 G4 C5', 'A2 E4 A4 C#5', 'D3 F4 A4 D5'],
    melody: ['D5 - . F5 E5 D5 . .', 'A4 . D5 . F5 - E5 .', 'G5 - F5 E5 . C5 . .', 'D5 - - - . . A4 .', 'D5 . F5 . Bb5 - A5 .', 'G5 . E5 . C5 . E5 .', 'C#5 - E5 - A5 - G5 .', 'F5 E5 D5 - - . . .', 'A5 - . G5 F5 E5 . .', 'D5 . E5 . F5 . A5 .', 'G5 . . E5 . . C5 .', 'D5 - - . F5 E5 D5 .', 'Bb4 . D5 . F5 . D5 .', 'E5 . G5 . C5 . . .', 'A4 . C#5 . E5 . G5 .', 'D5 - - - . . . .'],
  },
  hub: {
    bpm: 116, lead: 'pluck', gain: 0.46, drums: 'march',
    chords: ['G2 D4 G4 B4', 'E3 E4 G4 B4', 'C3 E4 G4 C5', 'D3 D4 F#4 A4', 'G2 D4 G4 B4', 'B2 D4 F#4 B4', 'C3 E4 G4 C5', 'D3 D4 F#4 A4'],
    melody: ['D5 . G5 . B5 . A5 G5', 'E5 . G5 . B5 - - .', 'C6 . B5 . A5 . G5 .', 'A5 - F#5 - D5 . . .', 'D5 . G5 . B5 . D6 .', 'B5 . A5 . F#5 . D5 .', 'E5 G5 C6 . B5 . A5 .', 'G5 - - . D5 . . .', 'B5 . B5 . D6 . B5 .', 'G5 . E5 . G5 . B5 .', 'C6 . . B5 . . G5 .', 'A5 . F#5 . A5 . D6 .', 'B5 . G5 . D5 . G5 .', 'F#5 . D5 . B4 . D5 .', 'E5 . C5 . E5 . G5 .', 'G5 - - - . . . .'],
  },
  night: {
    bpm: 76, lead: 'bell', gain: 0.5, drums: 'none',
    chords: ['F3 A4 C5 E5', 'D3 F4 A4 C5', 'Bb2 F4 Bb4 D5', 'C3 E4 G4 Bb4', 'F3 A4 C5 E5', 'A2 E4 G4 C5', 'Bb2 F4 Bb4 D5', 'C3 E4 G4 Bb4'],
    melody: ['C6 - - . A5 . . .', 'F5 - - . . . G5 .', 'A5 - Bb5 - D6 . . .', 'C6 - - - . . . .', 'E6 - - . C6 . . .', 'G5 - - . . . A5 .', 'Bb5 . A5 . F5 . D5 .', 'G5 - - - . . . .'],
  },
  peaks: {
    bpm: 88, lead: 'bell', gain: 0.5, drums: 'soft',
    chords: ['D3 F#4 A4 D5', 'A2 E4 A4 C#5', 'B2 F#4 B4 D5', 'G2 D4 G4 B4', 'D3 F#4 A4 D5', 'F#2 F#4 A4 C#5', 'G2 D4 G4 B4', 'A2 E4 A4 C#5'],
    melody: ['F#5 - . A5 - . D6 .', 'C#6 - - . A5 . . .', 'B5 - . D6 - . F#6 .', 'E6 - D6 - B5 . . .', 'A5 - . D6 . C#6 A5 .', 'F#5 - - . . . A5 .', 'B5 . A5 . G5 . E5 .', 'A5 - - - . . . .', 'D6 . . A5 . . F#5 .', 'E5 . A5 . C#6 - - .', 'D6 - . B5 - . F#5 .', 'G5 - - . . . B5 .', 'A5 . F#5 . D5 . F#5 .', 'A5 - C#6 - F#6 - - .', 'E6 . D6 . B5 . G5 .', 'E5 - - - . . . .'],
  },
  hollow: {
    bpm: 82, lead: 'pluck', gain: 0.5, drums: 'shaker',
    chords: ['E3 G4 B4 E5', 'C3 G4 C5 E5', 'A2 E4 A4 C5', 'B2 F#4 B4 D5', 'E3 G4 B4 E5', 'G2 D4 G4 B4', 'F2 C4 F4 A4', 'B2 F#4 A4 B4'],
    melody: ['E5 . . G5 . . B5 .', 'C6 - B5 . G5 . . .', 'A5 . . C6 . . E6 .', 'D6 - - . B5 . . .', 'E5 . B5 . G5 . E5 .', 'D5 . G5 . B5 - - .', 'A5 . F5 . C5 . F5 .', 'F#5 - - - . . . .', 'B5 . . E6 . . D6 .', 'G5 - . E5 - . C5 .', 'E5 . A5 . C6 . B5 .', 'B5 - F#5 - D5 . . .', 'G5 . . B5 . . E6 .', 'D6 . B5 . G5 . D5 .', 'C5 . F5 . A5 . C6 .', 'B5 - - - . . . .'],
  },
  ocean: {
    bpm: 90, lead: 'flute', gain: 0.5, drums: 'soft', pads: true,
    chords: ['F3 A4 C5 E5', 'A2 E4 G4 C5', 'Bb2 F4 A4 D5', 'C3 G4 Bb4 E5', 'D3 F4 A4 C5', 'A2 E4 G4 C5', 'Bb2 D4 F4 A4', 'C3 E4 G4 Bb4'],
    melody: ['A5 - - G5 - - E5 .', 'C5 - - - . . E5 .', 'F5 - - A5 - - D6 .', 'C6 - - Bb5 - . G5 .', 'A5 - F5 - D5 - . .', 'E5 - G5 - C6 - - .', 'Bb5 - A5 - F5 - D5 .', 'E5 - - - . . . .', 'C6 - - A5 - - F5 .', 'G5 - - - E5 . . .', 'D5 - F5 - A5 - C6 .', 'Bb5 - - - G5 . . .', 'F5 - A5 - D6 - C6 .', 'A5 - - G5 - - E5 .', 'F5 - D5 - Bb4 - D5 .', 'C5 - - - . . . .'],
  },
  volcano: {
    bpm: 118, lead: 'brass', gain: 0.4, drums: 'war',
    chords: ['D3 F4 A4 D5', 'D3 F4 A4 D5', 'Bb2 F4 Bb4 D5', 'C3 E4 G4 C5', 'D3 F4 A4 D5', 'G2 D4 G4 Bb4', 'A2 E4 A4 C#5', 'A2 E4 G4 C#5'],
    melody: ['D5 . . D5 F5 . A5 .', 'G5 . F5 . D5 . . .', 'D5 . F5 . Bb5 - A5 .', 'G5 - E5 - C5 . . .', 'A5 . . A5 D6 . C6 .', 'Bb5 . G5 . D5 . . .', 'E5 . A5 . C#6 - - .', 'A5 - - - . . . .', 'F5 . D5 . F5 . A5 .', 'D6 - . C6 A5 . F5 .', 'Bb5 . . D6 . . F5 .', 'E5 . G5 . C6 - - .', 'D6 . A5 . F5 . D5 .', 'G5 . Bb5 . D6 . Bb5 .', 'A5 . G5 . E5 . C#5 .', 'D5 - - - . . . .'],
  },
  jungle: {
    bpm: 112, lead: 'pluck', gain: 0.46, drums: 'shaker',
    chords: ['A2 E4 A4 C5', 'A2 E4 A4 C5', 'G2 D4 G4 B4', 'D3 D4 F#4 A4', 'F2 C4 F4 A4', 'C3 E4 G4 C5', 'D3 D4 F4 A4', 'E3 E4 G4 B4'],
    melody: ['A5 . C6 A5 . G5 E5 .', 'G5 . A5 . . . E5 .', 'D5 . G5 . B5 A5 G5 .', 'A5 - F#5 . D5 . . .', 'C6 . A5 . F5 . A5 .', 'G5 . E5 . C5 . E5 .', 'F5 . A5 D6 . C6 A5 .', 'B5 - - . G5 . E5 .', 'E5 . A5 . C6 . E6 .', 'D6 C6 A5 . G5 . . .', 'B5 . . G5 . . D5 .', 'F#5 . A5 . D6 - - .', 'C6 . . A5 C6 . F5 .', 'E5 . G5 . C6 . G5 .', 'A5 . F5 . D5 . F5 .', 'E5 - - - . . . .'],
  },
  isles: {
    bpm: 122, lead: 'flute', gain: 0.48, drums: 'march',
    chords: ['C3 E4 G4 C5', 'D3 D4 F#4 A4', 'F2 C4 F4 A4', 'C3 E4 G4 C5', 'A2 E4 A4 C5', 'D3 D4 F#4 A4', 'G2 D4 G4 B4', 'G2 D4 F4 B4'],
    melody: ['G5 - C6 - E6 - D6 C6', 'D6 - - A5 - . F#5 .', 'A5 - C6 - F6 - E6 .', 'E6 - C6 - G5 . . .', 'A5 . C6 . E6 . C6 .', 'D6 . A5 . F#5 . A5 .', 'B5 - D6 - G6 - F6 .', 'D6 - - - B5 . . .', 'E6 - D6 C6 G5 - . .', 'F#5 . A5 . D6 . F#6 .', 'F6 - E6 - C6 - A5 .', 'G5 - - - E5 . G5 .', 'C6 . B5 . A5 . E5 .', 'F#5 - A5 - D6 - - .', 'B5 . G5 . B5 . D6 .', 'C6 - - - . . . .'],
  },
  sanctum: {
    bpm: 80, lead: 'bell', gain: 0.52, drums: 'none', pads: true,
    chords: ['B2 F#4 B4 D5', 'G2 D4 G4 B4', 'D3 F#4 A4 D5', 'A2 E4 A4 C#5', 'E3 G4 B4 E5', 'B2 F#4 B4 D5', 'F#2 F#4 Bb4 C#5', 'F#2 E4 Bb4 C#5'],
    melody: ['F#5 - - D6 - - C#6 .', 'B5 - - - G5 . . .', 'A5 - - F#5 - - D5 .', 'E5 - - - . . A5 .', 'G5 - B5 - E6 - D6 .', 'C#6 - B5 - F#5 . . .', 'Bb5 - C#6 - E6 - C#6 .', 'F#5 - - - . . . .', 'D6 - - F#6 - - E6 .', 'D6 - B5 - G5 . . .', 'F#5 - A5 - D6 - A5 .', 'C#6 - - - . . E6 .', 'E6 - D6 - B5 - G5 .', 'F#5 - - - B5 . . .', 'C#6 - Bb5 - F#5 - E5 .', 'B4 - - - . . . .'],
  },
  godfall: {
    bpm: 98, lead: 'choir', gain: 0.46, drums: 'march',
    chords: ['Eb3 G4 Bb4 Eb5', 'C3 G4 C5 Eb5', 'Ab2 Eb4 Ab4 C5', 'Bb2 F4 Bb4 D5', 'Eb3 G4 Bb4 Eb5', 'G2 D4 G4 Bb4', 'Ab2 C4 Eb4 Ab4', 'Bb2 D4 F4 Bb4'],
    melody: ['Eb5 - - F5 G5 - Bb5 .', 'C6 - - - G5 . . .', 'Ab5 - C6 - Eb6 - C6 .', 'Bb5 - - - F5 . . .', 'G5 - Bb5 - Eb6 - D6 .', 'Bb5 - - G5 D5 - . .', 'C6 - Ab5 - Eb5 - Ab5 .', 'Bb5 - - - . . . .', 'Eb6 - D6 - Bb5 - G5 .', 'C6 - Eb6 - G6 - - .', 'F6 - Eb6 - C6 - Ab5 .', 'D6 - Bb5 - F5 . . .', 'G5 - - Bb5 - - Eb6 .', 'D6 - Bb5 - G5 - - .', 'Ab5 - Bb5 - C6 - D6 .', 'Eb6 - - - . . . .'],
  },
}
// One theme per boss: tempo, four chords and four bars. The second time round it climbs an octave.
const BOSS_THEMES = {
  meadow: [138, ['A2 A3 C4 E4', 'F2 A3 C4 F4', 'G2 B3 D4 G4', 'E2 Ab3 B3 E4'], ['A4 . A4 C5 . A4 E5 .', 'F5 . E5 . C5 . A4 .', 'B4 . D5 . G5 - F5 D5', 'E5 - - Ab4 B4 . E5 .']],
  canyon: [146, ['D3 D4 F4 A4', 'Eb3 Eb4 G4 Bb4', 'D3 D4 F#4 A4', 'C3 C4 Eb4 G4'], ['D5 Eb5 F#5 . G5 . A5 .', 'Bb5 . A5 G5 . F#5 Eb5 .', 'D5 . F#5 . A5 . Bb5 A5', 'G5 F#5 Eb5 . D5 . . .']],
  peaks: [132, ['B2 B3 D4 F#4', 'G2 B3 D4 G4', 'E2 B3 E4 G4', 'F#2 Bb3 C#4 F#4'], ['B4 - . F#5 - . D5 .', 'E5 . D5 . B4 . G4 .', 'G5 - . E5 - . B4 .', 'C#5 . E5 . F#5 - - .']],
  hollow: [128, ['C3 C4 Eb4 G4', 'Ab2 C4 Eb4 Ab4', 'F2 C4 F4 Ab4', 'G2 B3 D4 G4'], ['C5 . Eb5 . D5 . F5 .', 'Eb5 . C5 . Ab4 - - .', 'F5 Ab5 . F5 . D5 . C5', 'B4 . D5 . G5 . F5 .']],
  ocean: [124, ['F2 C4 F4 Ab4', 'C3 C4 Eb4 G4', 'Bb2 Bb3 D4 F4', 'C3 C4 E4 G4'], ['F4 - Ab4 - C5 - F5 .', 'Eb5 - C5 - G4 . . .', 'D5 . F5 . Bb5 . Ab5 .', 'G5 - - E5 C5 . . .']],
  volcano: [152, ['E2 B3 E4 G4', 'F2 C4 F4 A4', 'E2 B3 E4 G4', 'D2 A3 D4 F4'], ['E5 E5 . E5 G5 . E5 .', 'F5 . F5 A5 . F5 C5 .', 'E5 E5 . B5 . A5 G5 .', 'F5 . D5 . A4 . D5 .']],
  jungle: [148, ['G2 G3 Bb3 D4', 'F2 A3 C4 F4', 'Eb3 G3 Bb3 Eb4', 'D3 F#3 A3 D4'], ['G4 . G4 . Bb4 G4 D5 .', 'C5 . A4 . F4 . A4 .', 'Bb4 . Eb5 . G5 . F5 Eb5', 'D5 . F#5 . A5 . D5 .']],
  isles: [156, ['E3 G4 B4 E5', 'C3 E4 G4 C5', 'D3 F#4 A4 D5', 'B2 D4 F#4 B4'], ['B5 . E6 . D6 . B5 .', 'C6 . G5 . E5 . G5 .', 'A5 . D6 . F#6 - E6 D6', 'B5 . F#5 . B5 - - .']],
  sanctum: [130, ['F#2 A3 C#4 F#4', 'D3 F#4 A4 D5', 'B2 D4 F#4 B4', 'C#3 F4 Ab4 C#5'], ['F#5 - C#5 - A5 - Ab5 .', 'F#5 . D5 . A4 - - .', 'B4 . D5 . F#5 . B5 .', 'C#6 - Ab5 - F5 . . .']],
  godfall: [142, ['C3 Eb4 G4 C5', 'Ab2 C4 Eb4 Ab4', 'Bb2 D4 F4 Bb4', 'G2 B3 D4 G4'], ['C5 - G5 - Eb5 F5 G5 .', 'Ab5 - Eb5 - C5 . Eb5 .', 'F5 - Bb5 - D6 - C6 Bb5', 'G5 - - B5 D6 . G5 .']],
}
const higher = (bar) => bar.replace(/([A-G](?:#|b)?)(\d)/g, (m, n, o) => `${n}${Math.min(6, +o + 1)}`)
for (const [zone, [bpm, chords, bars]] of Object.entries(BOSS_THEMES)) TRACKS[`boss_${zone}`] = { bpm, boss: true, lead: zone === 'isles' || zone === 'hollow' ? 'reed' : 'brass', gain: 0.46, drums: 'war', chords, melody: [...bars, ...bars.map((b, i) => (i % 2 ? b : higher(b)))] }

async function renderTrack(id) {
  const t = TRACKS[id]
  const step = 60 / t.bpm / 2
  const bars = t.melody.length
  const loop = bars * 8 * step
  const tail = 1.5
  const rate = 24000
  const off = new OfflineAudioContext(2, Math.ceil((loop + tail) * rate), rate)
  const out = off.createGain()
  out.gain.value = t.gain
  out.connect(off.destination)
  const noise = off.createBuffer(1, rate, rate)
  const nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  const tone = (type, f, at, dur, gain, { attack = 0.005, pan = 0, cut = 0, f1 = 0 } = {}) => {
    const o = off.createOscillator()
    const g = off.createGain()
    const p = off.createStereoPanner()
    p.pan.value = pan
    o.type = type
    o.frequency.setValueAtTime(f, at)
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + dur)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(gain, at + attack)
    g.gain.exponentialRampToValueAtTime(0.0008, at + attack + dur)
    let node = o
    if (cut) {
      const l = off.createBiquadFilter()
      l.frequency.value = cut
      o.connect(l)
      node = l
    }
    node.connect(g).connect(p).connect(out)
    o.start(at)
    o.stop(at + attack + dur + 0.02)
  }
  const hit = (at, dur, gain, type, freq, pan = 0) => {
    const s = off.createBufferSource()
    s.buffer = noise
    const l = off.createBiquadFilter()
    l.type = type
    l.frequency.value = freq
    const g = off.createGain()
    const p = off.createStereoPanner()
    p.pan.value = pan
    g.gain.setValueAtTime(gain, at)
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur)
    s.connect(l).connect(g).connect(p).connect(out)
    s.start(at, Math.random() * 0.5, dur + 0.02)
  }
  const LEADS = {
    flute: (f, at, d) => {
      tone('sine', f, at, Math.max(0.4, d * 1.3), 0.24, { attack: 0.05, pan: 0.1 })
      tone('triangle', f, at, Math.max(0.35, d * 1.2), 0.07, { attack: 0.06, pan: 0.1 })
      tone('sine', f * 2, at, 0.16, 0.03, { attack: 0.03, pan: -0.15 })
    },
    choir: (f, at, d) => {
      for (const [k, p] of [[1, -0.3], [1.005, 0.3], [0.5, 0]]) tone('sawtooth', f * k, at, Math.max(0.6, d * 1.5), k === 0.5 ? 0.06 : 0.09, { cut: 1500, attack: 0.09, pan: p })
      tone('sine', f, at, Math.max(0.6, d * 1.5), 0.12, { attack: 0.07 })
    },
    pluck: (f, at, d) => {
      tone('triangle', f, at, Math.max(0.35, d * 1.4), 0.3, { pan: 0.12 })
      tone('sine', f * 4, at, 0.09, 0.07, { pan: 0.12 })
    },
    reed: (f, at, d) => {
      tone('sawtooth', f, at, Math.max(0.3, d * 1.3), 0.14, { cut: 1700, attack: 0.03, pan: -0.1 })
      tone('sine', f, at, Math.max(0.3, d * 1.3), 0.14, { attack: 0.03, pan: -0.1 })
    },
    bell: (f, at, d) => {
      tone('sine', f, at, Math.max(1.2, d * 2), 0.2, { pan: 0.15 })
      tone('sine', f * 2.76, at, 0.5, 0.035, { pan: 0.15 })
      tone('triangle', f / 2, at + 0.02, 1, 0.06, { pan: -0.2 })
    },
    brass: (f, at, d) => {
      tone('sawtooth', f, at, Math.max(0.24, d * 1.2), 0.17, { cut: 2300, attack: 0.015 })
      tone('sawtooth', f * 1.006, at, Math.max(0.24, d * 1.2), 0.12, { cut: 1900, attack: 0.015, pan: 0.25 })
    },
  }
  for (let b = 0; b < bars; b++) {
    const at = b * 8 * step
    // Long sessions need rest: four bars in the middle leave out the drums and the strumming.
    const quiet = bars === 16 && !t.boss && b >= 8 && b < 12
    const [bass, ...chord] = t.chords[b % t.chords.length].split(' ').map(hz)
    // Bass
    const bassSteps = t.boss ? [0, 1, 3, 4, 6, 7] : (t.pads || id === 'night') ? [0] : [0, 3, 4, 6]
    for (const k of bassSteps) tone(t.boss ? 'sawtooth' : 'triangle', k === 3 || k === 7 ? bass * 1.5 : bass, at + k * step, (t.pads || id === 'night') ? 2.4 : 0.26, t.boss ? 0.2 : 0.3, { cut: t.boss ? 620 : 900 })
    // Chords: pads at night, off-beat strums otherwise
    if ((t.pads || id === 'night')) chord.forEach((f, i) => tone('sine', f, at, 3, 0.07, { attack: 0.5, pan: (i - 1) * 0.35 }))
    else for (const k of t.boss ? [0, 3, 6] : quiet ? [4] : [2, 6]) chord.forEach((f, i) => tone('triangle', f, at + k * step + i * 0.012, 0.22, 0.075, { pan: (i - 1) * 0.4 }))
    // Drums
    for (let k = 0; k < 8 && !quiet; k++) {
      const s = at + k * step
      if (t.drums === 'soft') {
        if (k === 0 || k === 5) tone('sine', 120, s, 0.12, 0.3, { f1: 48 })
        if (k % 2) hit(s, 0.035, 0.05, 'highpass', 6500, 0.3)
        if (k === 4) hit(s, 0.09, 0.09, 'bandpass', 1900, -0.2)
      } else if (t.drums === 'shaker') {
        hit(s, k % 2 ? 0.05 : 0.025, k % 2 ? 0.075 : 0.035, 'highpass', 5200, 0.35)
        if (k === 0 || k === 3) tone('sine', 140, s, 0.2, 0.34, { f1: 62 })
        if (k === 6) tone('sine', 230, s, 0.12, 0.2, { f1: 130, pan: -0.3 })
      } else if (t.drums === 'march') {
        if (k === 0 || k === 4) tone('sine', 125, s, 0.13, 0.36, { f1: 46 })
        if (k === 2 || k === 6 || (k === 7 && b % 2)) hit(s, 0.08, 0.13, 'bandpass', 2300, 0.15)
        if (k % 2) hit(s, 0.03, 0.04, 'highpass', 7500, -0.3)
      } else if (t.drums === 'war') {
        if (k % 4 === 0 || k === 3) tone('sine', 150, s, 0.22, 0.5, { f1: 44 })
        if (k === 2 || k === 6) hit(s, 0.13, 0.2, 'bandpass', 1500)
        if (k === 5 || k === 7) tone('sine', 210, s, 0.16, 0.26, { f1: 90, pan: 0.35 })
        hit(s, 0.03, 0.045, 'highpass', 7000, -0.35)
      }
    }
    // Melody
    const steps = t.melody[b].split(' ')
    for (let k = 0; k < 8; k++) {
      if (steps[k] === '.' || steps[k] === '-') continue
      let d = 1
      while (steps[k + d] === '-') d++
      LEADS[t.lead](hz(steps[k]), at + k * step, d * step)
    }
  }
  const full = await off.startRendering()
  // The tail after the last bar is mixed into the start, so the loop has no seam.
  const n = Math.floor(loop * rate)
  const buf = ctx.createBuffer(2, n, rate)
  for (let c = 0; c < 2; c++) {
    const from = full.getChannelData(c)
    const to = buf.getChannelData(c)
    to.set(from.subarray(0, n))
    for (let i = n; i < from.length; i++) to[i - n] += from[i]
  }
  return buf
}

let wantTrack = null
let current = null // { id, src, gain }
const tracks = new Map() // id -> buffer; only the last two are kept

async function startTrack(id) {
  if (!ctx || current?.id === id) return
  let buf = tracks.get(id)
  if (!buf) {
    try {
      buf = await renderTrack(id)
    } catch (err) {
      console.warn('[audio] track failed', id, err)
      return
    }
    tracks.set(id, buf)
    if (tracks.size > 2) for (const k of tracks.keys()) if (k !== id && k !== current?.id) {
      tracks.delete(k)
      break
    }
  }
  if (wantTrack !== id || current?.id === id) return // changed again while rendering
  const now = ctx.currentTime
  if (current) {
    const old = current
    old.gain.gain.cancelScheduledValues(now)
    old.gain.gain.setValueAtTime(old.gain.gain.value, now)
    old.gain.gain.linearRampToValueAtTime(0, now + 1.2)
    old.src.stop(now + 1.25)
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(1, now + 1.4)
  src.connect(gain).connect(musicGain)
  src.start(now)
  current = { id, src, gain }
}

// --- Public ---------------------------------------------------------------------------------
function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC({ latencyHint: 'interactive' })
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.knee.value = 6
    limiter.ratio.value = 14
    limiter.attack.value = 0.002
    limiter.release.value = 0.16
    master = ctx.createGain()
    const headroom = ctx.createGain() // the limiter lets the very first peak through
    headroom.gain.value = 0.84
    master.connect(limiter).connect(headroom).connect(ctx.destination)
    if (import.meta.env.DEV) {
      // Lets a check read what really reaches the speakers.
      tap = ctx.createAnalyser()
      tap.fftSize = 2048
      headroom.connect(tap)
    }
    for (const [name, v] of [['music', 0.7], ['sfx', 0.9], ['ui', 0.8], ['ambience', 0.7]]) {
      const g = (channels[name] = ctx.createGain())
      g.gain.value = v
      g.connect(master)
    }
    musicGain = ctx.createGain()
    musicGain.connect(channels.music)
    applyVolume()
    // The effects are rendered in small slices while the game runs.
    const names = Object.keys(SOUNDS)
    const next = () => {
      const name = names.shift()
      if (!name) return
      if (!buffers.has(name)) buffers.set(name, render(SOUNDS[name]))
      setTimeout(next, 8)
    }
    next()
    if (wantTrack) startTrack(wantTrack)
  }
  if (ctx.state === 'suspended' && !hold) ctx.resume().catch(() => {})
}
for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { capture: true, passive: true })

function applyVolume() {
  if (!ctx) return
  const now = ctx.currentTime
  master.gain.setTargetAtTime(masterVolume, now, 0.05)
  channels.music.gain.setTargetAtTime(0.7 * musicVolume, now, 0.05)
}

function setHold(why, on) {
  if (on) muted.add(why)
  else muted.delete(why)
  hold = muted.size
  if (!ctx) return
  if (hold) ctx.suspend().catch(() => {})
  else ctx.resume().catch(() => {})
}
document.addEventListener('visibilitychange', () => setHold('hidden', document.hidden))

export const audio = {
  setMaster(v) {
    masterVolume = v
    applyVolume()
  },
  setMusic(v) {
    musicVolume = v
    applyVolume()
  },
  hold: setHold, // audio.hold('ad', true) pauses everything
  setListener: (p) => (listener = p),
  music(id) {
    if (id === wantTrack) return
    wantTrack = id
    startTrack(id)
  },
  // Lowers the music for a big moment.
  duck(seconds = 1.2, to = 0.25) {
    if (!ctx) return
    const g = musicGain.gain
    const now = ctx.currentTime
    g.cancelScheduledValues(now)
    g.setTargetAtTime(to, now, 0.05)
    g.setTargetAtTime(1, now + seconds, 0.35)
  },
  // opts: volume, pitch, vary (random pitch), channel, x / z (fades with distance), gap (s)
  play(name, { volume = 1, pitch = 1, vary = 0.06, channel = 'sfx', x, z, gap = 0.035 } = {}) {
    if (!ctx || hold || ctx.state !== 'running') return
    // Sounds heard thousands of times have a second take.
    if (SOUNDS[`${name}b`] && Math.random() < 0.5) name += 'b'
    const recipe = SOUNDS[name]
    if (!recipe) return
    const now = ctx.currentTime
    if (now - (lastPlayed.get(name) ?? -1) < gap || (playing.get(name) ?? 0) >= PER_SOUND || voices >= MAX_VOICES) return
    let v = recipe.v * volume
    let pan = 0
    if (x !== undefined && listener) {
      const dx = x - listener.x
      const d = Math.hypot(dx, z - listener.z)
      if (d > 48) return
      v *= 1 / (1 + (d / 9) ** 2)
      pan = Math.max(-0.7, Math.min(0.7, dx / 30))
    }
    if (v < 0.01) return
    if (!buffers.has(name)) buffers.set(name, render(recipe))
    lastPlayed.set(name, now)
    voices++
    playing.set(name, (playing.get(name) ?? 0) + 1)
    const src = ctx.createBufferSource()
    src.buffer = buffers.get(name)
    src.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * vary)
    const g = ctx.createGain()
    g.gain.value = v
    if (pan) {
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      src.connect(g).connect(p).connect(channels[channel])
    } else src.connect(g).connect(channels[channel])
    src.onended = () => {
      voices--
      playing.set(name, playing.get(name) - 1)
      g.disconnect()
    }
    src.start()
  },
  ui: (name, opts) => audio.play(name, { channel: 'ui', vary: 0.02, ...opts }),
  // Birds by day, crickets by night; every other world has its own voices.
  ambience(dt, night, zone) {
    birdIn -= dt
    if (birdIn > 0) return
    const list = VOICES[zone]
    birdIn = list ? 2.5 + Math.random() * 5 : night ? 0.7 + Math.random() * 1.6 : 2.5 + Math.random() * 5
    audio.play(list ? list[Math.floor(Math.random() * list.length)] : night ? 'cricket' : 'chirp', { channel: 'ambience', vary: 0.2 })
  },
  debug: () => ({ state: ctx?.state ?? 'locked', voices, track: current?.id ?? null, want: wantTrack, cached: tracks.size, sounds: buffers.size, hold: [...muted], tap }),
}
let birdIn = 3
const VOICES = { canyon: ['wind', 'wind', 'chirp'], peaks: ['wind', 'wind', 'chime'], hollow: ['drip', 'drip', 'chime'], ocean: ['bubble', 'bubble', 'drip'], volcano: ['rumble', 'rumble', 'wind'], jungle: ['parrot', 'chirp', 'cricket', 'drip'], isles: ['wind', 'chirp', 'chime'], sanctum: ['chime', 'chime', 'cricket'], godfall: ['choir', 'wind', 'chime'] }
