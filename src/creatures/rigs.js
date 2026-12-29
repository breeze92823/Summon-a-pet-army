// Animations. A rig writes offsets for every part: rotation (rad), position (m) and scale, on top
// of the rest pose. All motion comes from time and the view's state, so nothing needs keyframes.
const RX = 0
const RY = 1
const RZ = 2
const PX = 3
const PY = 4
const PZ = 5
const SX = 6
const SY = 7
const SZ = 8
const { sin, cos, max, abs, PI } = Math
const S = 9
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t)
const ease = (t) => t * t * (3 - 2 * t)
// Wind-up (negative) then strike (positive) then settle, over 0..1.
const strike = (t) => (t < 0 ? 0 : t < 0.35 ? -ease(t / 0.35) * 0.55 : t < 0.5 ? -0.55 + ease((t - 0.35) / 0.15) * 1.55 : 1 - ease((t - 0.5) / 0.5))

function hop(v, P, dt) {
  const parts = v.model.parts
  const moving = clamp01(v.speed / 1.2)
  v.phase += dt * (moving > 0.05 ? 7 + v.speed * 0.9 : 2.4)
  const t = v.time
  const hopY = abs(sin(v.phase)) * moving
  const breath = sin(t * 2.6) * (1 - moving)
  const down = v.mode === 'defeated'
  const st = strike(v.attackT)
  const joy = v.happy
  const spin = joy > 0 ? sin(joy * PI) : 0
  for (let i = 0; i < parts.length; i++) {
    const o = i * S
    const side = parts[i].side
    switch (parts[i].name) {
      case 'body':
        P[o + PY] = hopY * 0.34 + spin * 0.5 + max(0, st) * 0.25
        P[o + PZ] = st * 0.75
        P[o + RX] = moving * 0.1 + st * 0.5 - v.hurtT * 0.35 + (down ? 0.18 + sin(t * 5) * 0.04 : 0)
        P[o + RZ] = sin(v.phase) * 0.09 * moving + (down ? sin(t * 3.4) * 0.16 : 0)
        P[o + RY] = spin * PI * 2 * (joy > 0.5 ? 1 : 0)
        P[o + SY] = 1 + breath * 0.025 + (hopY - 0.5) * 0.12 * moving - (down ? 0.08 : 0)
        P[o + SX] = P[o + SZ] = 1 - breath * 0.015 - (hopY - 0.5) * 0.06 * moving
        break
      case 'top':
        P[o + RX] = sin(t * 2.6 - 0.7) * 0.07 + cos(v.phase * 2) * 0.12 * moving - st * 0.35 + v.hurtT * 0.4
        P[o + RZ] = sin(t * 1.7) * 0.06 + v.hurtT * sin(t * 40) * 0.16
        break
      case 'leg':
      case 'legL':
      case 'legR':
        P[o + RX] = sin(v.phase) * side * 0.7 * moving
        P[o + PZ] = sin(v.phase) * side * 0.14 * moving
        P[o + PY] = -hopY * 0.14
        break
      case 'armL':
      case 'armR':
        P[o + RZ] = side * (0.35 + breath * 0.08 + hopY * 0.7 + spin * 1.6 + (down ? -0.25 : 0))
        P[o + RX] = -max(0, st) * 1.7 + sin(v.phase) * side * 0.4 * moving
        break
    }
  }
}

function quad(v, P, dt) {
  const parts = v.model.parts
  const moving = clamp01(v.speed / 1.5)
  const run = clamp01((v.speed - 5) / 5)
  const low = v.model.low
  v.phase += dt * (moving > 0.05 ? 5 + v.speed * (v.model.heavy ? 0.95 : 1.2) : 0)
  const t = v.time
  const w = v.phase
  const down = v.mode === 'defeated'
  const st = strike(v.attackT)
  const spin = v.happy > 0 ? sin(v.happy * PI) : 0
  const look = sin(t * 0.7) * sin(t * 0.31) * (1 - moving)
  const amp = (0.55 + run * 0.35) * moving
  for (let i = 0; i < parts.length; i++) {
    const o = i * S
    const side = parts[i].side
    switch (parts[i].name) {
      case 'body':
        P[o + PY] = abs(sin(w)) * (0.07 + run * 0.12) * moving + sin(t * 2.2) * 0.012 + spin * 0.75 - (down ? 0.3 * v.model.height * 0.4 : 0)
        P[o + PZ] = st * 0.8
        P[o + RX] = sin(w * 2) * 0.05 * moving + run * sin(w) * 0.1 - st * 0.22 - v.hurtT * 0.22 - spin * 0.3
        P[o + RZ] = (low ? 0 : cos(w) * 0.04 * moving) + (down ? sin(t * 3.4) * 0.12 : 0)
        P[o + RY] = low ? sin(w) * 0.14 * moving : 0
        P[o + SY] = 1 + sin(t * 2.2) * 0.02
        break
      case 'head':
        P[o + RX] = sin(t * 2.2 - 0.6) * 0.04 - sin(w * 2 + 0.6) * 0.06 * moving + (st < 0 ? st * 0.7 : st * 0.55) + (down ? 0.42 : 0) - v.hurtT * 0.3
        P[o + RY] = look * 0.6 - (low ? sin(w + 0.6) * 0.16 * moving : 0)
        P[o + RZ] = look * 0.12 + (down ? sin(t * 3.4 + 1) * 0.1 : 0)
        P[o + PZ] = max(0, st) * 0.12
        break
      case 'earL':
      case 'earR': {
        // A twitch now and then.
        const tw = max(0, sin(t * 1.3 + side * 2) - 0.93) * 9
        P[o + RZ] = -side * (0.1 + tw * 0.4 + (down ? 0.7 : 0) + v.hurtT * 0.5)
        P[o + RX] = -0.12 * moving - run * 0.45 - v.hurtT * 0.4
        break
      }
      case 'hornL':
      case 'hornR':
        P[o + RZ] = -side * 0.16
        P[o + RX] = -0.12
        break
      case 'top':
        P[o + RZ] = sin(w) * 0.05 * moving
        P[o + RX] = -sin(w * 2) * 0.04 * moving
        P[o + SY] = 1 + v.hurtT * 0.1
        break
      case 'tail':
        P[o + RX] = low ? 0 : -0.5 + sin(t * 2.1) * 0.08 + run * -0.5 + (down ? -0.9 : 0)
        P[o + RY] = sin(t * (moving > 0.3 ? 9 : 3.1)) * (0.24 + spin * 0.6) + (low ? sin(w - 0.8) * 0.4 * moving : 0)
        break
      case 'wingL':
      case 'wingR': {
        const flap = sin(t * (moving > 0.2 || spin > 0 ? 13 : 2.4))
        P[o + RZ] = side * (-0.35 - (moving > 0.2 || spin > 0 ? 0.55 + flap * 0.6 : flap * 0.08) + (down ? 0.5 : 0) - max(0, st) * 0.6)
        P[o + RX] = 0.18
        break
      }
      default: {
        // Legs: diagonal pairs at a walk, front and back pairs at a run.
        const front = parts[i].name.startsWith('legF')
        const phase = (front ? 0 : PI * (1 - run * 0.55)) + (side > 0 ? 0 : PI * (1 - run * 0.85))
        P[o + RX] = sin(w + phase) * amp + (down ? (front ? -0.55 : 0.55) : 0) + (st < 0 ? 0 : (front ? -1 : 1) * st * 0.4)
        if (low) P[o + RY] = sin(w + phase) * 0.45 * moving
        P[o + PY] = max(0, cos(w + phase)) * 0.06 * moving
      }
    }
  }
}

// The Mossgolem. move: 0 slam, 1 throw rocks, 2 root line.
function golem(v, P, dt) {
  const parts = v.model.parts
  const moving = clamp01(v.speed / 1.5)
  v.phase += dt * 3.2 * moving
  const t = v.time
  const w = v.phase
  const a = v.attackT
  const st = strike(a)
  const down = v.mode === 'defeated'
  for (let i = 0; i < parts.length; i++) {
    const o = i * S
    const side = parts[i].side
    switch (parts[i].name) {
      case 'body':
        P[o + PY] = sin(t * 1.6) * 0.05 + abs(sin(w)) * 0.16 * moving - max(0, st) * 0.5 - (down ? 1.1 : 0)
        P[o + RZ] = sin(w) * 0.06 * moving + (down ? sin(t * 2) * 0.06 : 0)
        P[o + RX] = st * 0.42 - v.hurtT * 0.05 + (down ? 0.35 : 0)
        P[o + SY] = 1 + sin(t * 1.6) * 0.014
        break
      case 'head':
        P[o + RY] = sin(t * 0.6) * 0.2 * (1 - moving)
        P[o + RX] = sin(t * 1.6 - 0.5) * 0.03 - st * 0.3 + (down ? 0.5 : 0)
        break
      case 'top':
        P[o + RZ] = sin(t * 1.3) * 0.05
        P[o + RX] = sin(t * 1.1) * 0.04 - st * 0.12 + v.hurtT * 0.08
        break
      case 'armL':
      case 'armR': {
        const both = v.move !== 1 || side > 0
        P[o + RX] = both && a >= 0 ? (st < 0 ? st * 5.2 : -2.86 + ease(clamp01((a - 0.35) / 0.15)) * 2.3) * (a > 0.5 ? 1 - ease((a - 0.5) * 2) : 1) : sin(w) * side * 0.4 * moving + sin(t * 1.6 + side) * 0.04
        P[o + RZ] = side * (0.12 + sin(t * 1.6) * 0.03)
        break
      }
      default:
        P[o + RX] = sin(w) * side * -0.5 * moving
        P[o + PY] = max(0, cos(w) * side) * 0.3 * moving
    }
  }
}

// The Dune Tyrant. move: 0 claw slam, 1 tail throws, 2 charge line.
function scorpion(v, P, dt) {
  const parts = v.model.parts
  const moving = clamp01(v.speed / 1.5)
  v.phase += dt * 7 * moving
  const t = v.time
  const w = v.phase
  const a = v.attackT
  const st = strike(a)
  const tail = a >= 0 && v.move !== 0 ? st : 0
  const claws = a >= 0 && v.move === 0 ? st : 0
  const down = v.mode === 'defeated'
  for (let i = 0; i < parts.length; i++) {
    const o = i * S
    const side = parts[i].side
    const name = parts[i].name
    if (name === 'body') {
      P[o + PY] = sin(t * 1.8) * 0.05 + abs(sin(w * 2)) * 0.08 * moving - (down ? 1.2 : 0) - max(0, claws) * 0.3
      P[o + RX] = -claws * 0.2 + tail * 0.12
      P[o + RZ] = sin(w) * 0.03 * moving
    } else if (name === 'head') P[o + RX] = sin(t * 1.8 - 0.4) * 0.05 + st * 0.15
    else if (name === 'armL' || name === 'armR') {
      P[o + RY] = side * (0.35 + sin(t * 1.4 + side) * 0.08) - side * max(0, claws) * 0.5
      P[o + RX] = claws < 0 ? claws * 1.9 : claws * 0.35 + sin(t * 1.4 + side) * 0.05 + (down ? 0.3 : 0)
    } else if (name.startsWith('tail')) {
      const k = name === 'tail' ? 0 : name === 'tail2' ? 1 : 2
      P[o + RX] = [-0.75, 0.75, 1.05][k] + sin(t * 1.5 - k * 0.6) * 0.07 + tail * [0.35, 0.5, 0.45][k] - (down ? 0.3 : 0)
      P[o + RZ] = sin(t * 1.1 - k * 0.5) * 0.08
    } else {
      const k = name.startsWith('legF') ? 0 : name.startsWith('legM') ? 2 : 4
      P[o + RY] = side * [0.45, 0, -0.45][k / 2] + sin(w + k + (side > 0 ? 0 : PI)) * 0.3 * moving
      P[o + RZ] = side * max(0, cos(w + k + (side > 0 ? 0 : PI))) * 0.3 * moving
    }
  }
}

export const RIGS = { hop, quad, golem, scorpion }
