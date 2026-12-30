// Animations. Part names each rig moves (all are optional except body):
//   hop      body, top, armL/R, legL/R
//   quad     body, head, legFL/R, legBL/R (+ `low` lizards, `heavy` ones)
//   biped    body, head, armL/R, legL/R
//   bug      body, head, armL/R (claws, blades), legF/legM/legB/legX + L/R
//   fly      body (hovers at model.hover), wingL/R, wing2L/R (outer half, parent wing), legL/R
//   swim     body (hovers), tail, tail2 (parent tail), finL/R
//   float    body (hovers), t0..t9 tentacles or ribbons, orb0..orb7 circling stones, armL/R
//   serpent  body = the neck, head, seg1..seg12 (each the parent of the next), finL/R
//   golem    body, head, armL/R, legL/R (bosses)   scorpion   see below
// and in every rig (common): jaw, earL/R, hornL/R, tail, tail2, tail3, wingL/R, finL/R, top, head2,
// head3, plus anything else, which stays still on its parent.
// A rig writes offsets for every part: rotation (rad), position (m) and scale, on top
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
      default:
        common(v, P, o, parts[i], t, moving, st, down)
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
      case 'legFL':
      case 'legFR':
      case 'legBL':
      case 'legBR': {
        // Legs: diagonal pairs at a walk, front and back pairs at a run.
        const front = parts[i].name.startsWith('legF')
        const phase = (front ? 0 : PI * (1 - run * 0.55)) + (side > 0 ? 0 : PI * (1 - run * 0.85))
        P[o + RX] = sin(w + phase) * amp + (down ? (front ? -0.55 : 0.55) : 0) + (st < 0 ? 0 : (front ? -1 : 1) * st * 0.4)
        if (low) P[o + RY] = sin(w + phase) * 0.45 * moving
        P[o + PY] = max(0, cos(w + phase)) * 0.06 * moving
        break
      }
      default:
        common(v, P, o, parts[i], t, moving, st, down)
    }
  }
}

// Parts that move the same in every rig.
function common(v, P, o, part, t, moving, st, down) {
  const side = part.side
  const name = part.name
  if (name === 'jaw') P[o + RX] = max(0, sin(t * 1.1) - 0.9) * 2 + (st < 0 ? -st * 1.1 : 0) + v.roar * 0.75 + (down ? 0.35 : 0)
  else if (name === 'earL' || name === 'earR') {
    P[o + RZ] = -side * (0.08 + max(0, sin(t * 1.3 + side * 2) - 0.93) * 4 + (down ? 0.6 : 0) + v.hurtT * 0.5)
    P[o + RX] = -0.1 * moving - v.hurtT * 0.3
  } else if (name === 'tail' || name === 'tail2' || name === 'tail3') {
    const k = name === 'tail' ? 0 : name === 'tail2' ? 1 : 2
    P[o + RY] = sin(t * (moving > 0.3 ? 6 : 2.2) - k * 0.8) * (0.16 + k * 0.06)
    P[o + RX] = sin(t * 1.7 - k * 0.7) * 0.06 - (down ? 0.2 : 0)
  } else if (name === 'wingL' || name === 'wingR' || name === 'wing2L' || name === 'wing2R') {
    const outer = name[4] === '2'
    const f = sin(t * (moving > 0.2 || v.roar > 0 ? 8 : 2.2) - (outer ? 0.7 : 0))
    P[o + RZ] = side * (-(outer ? 0.12 : 0.2) + f * (moving > 0.2 || v.roar > 0 ? 0.42 : 0.09) + (down ? 0.6 : 0) - max(0, st) * 0.5)
  } else if (name === 'finL' || name === 'finR') {
    P[o + RZ] = side * (0.1 + sin(t * 3) * 0.16)
    P[o + RY] = side * sin(t * 2.1) * 0.12
  } else if (name === 'top') {
    P[o + RZ] = sin(t * 1.5) * 0.05
    P[o + RX] = sin(t * 1.2) * 0.04 - st * 0.12 + v.hurtT * 0.12
  } else if (name === 'head2' || name === 'head3') {
    const k = name === 'head2' ? 1 : -1
    P[o + RX] = sin(t * 1.9 + k) * 0.08 + st * 0.5 + (down ? 0.4 : 0)
    P[o + RY] = sin(t * 0.9 + k * 2) * 0.22
  }
}
const eachPart = (v, P, fn) => {
  const parts = v.model.parts
  const t = v.time
  const moving = clamp01(v.speed / 1.5)
  const st = strike(v.attackT)
  const down = v.mode === 'defeated'
  for (let i = 0; i < parts.length; i++) if (!fn(parts[i].name, i * S, parts[i].side, moving, st, down, t)) common(v, P, i * S, parts[i], t, moving, st, down)
}
const spinJoy = (v) => (v.happy > 0 ? sin(v.happy * PI) : 0)

// Stands on two legs: raptors, apes, imps.
function biped(v, P, dt) {
  const run = clamp01(v.speed / 1.5)
  v.phase += dt * (run > 0.05 ? 4.5 + v.speed * (v.model.heavy ? 0.8 : 1.15) : 0)
  const w = v.phase
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      P[o + PY] = abs(sin(w)) * 0.12 * moving + sin(t * 2.1) * 0.014 + joy * 0.6 - (down ? 0.22 * v.model.height * 0.5 : 0)
      P[o + PZ] = st * 0.6
      P[o + RX] = moving * 0.1 + st * 0.3 - v.hurtT * 0.25 + (down ? 0.3 : 0)
      P[o + RZ] = sin(w) * 0.06 * moving + (down ? sin(t * 3.2) * 0.12 : 0)
      P[o + SY] = 1 + sin(t * 2.1) * 0.018
    } else if (name === 'head') {
      P[o + RX] = sin(t * 2.1 - 0.6) * 0.05 + st * 0.35 + (down ? 0.4 : 0) - v.roar * 0.3
      P[o + RY] = sin(t * 0.7) * sin(t * 0.33) * 0.5 * (1 - moving)
    } else if (name === 'armL' || name === 'armR') {
      P[o + RX] = sin(w) * side * 0.6 * moving - max(0, st) * 1.7 - min0(st) * 2.2 + sin(t * 2.1 + side) * 0.05 - joy * 2
      P[o + RZ] = side * (0.1 + sin(t * 2.1) * 0.03 + v.roar * 0.6)
    } else if (name === 'legL' || name === 'legR') {
      P[o + RX] = -sin(w) * side * 0.75 * moving + (down ? -0.7 : 0)
      P[o + PY] = max(0, cos(w) * side) * 0.08 * moving
    } else return false
    return true
  })
}
const min0 = (x) => (x < 0 ? x : 0)

// Six or eight legs that ripple; arms are claws or blades.
function bug(v, P, dt) {
  const run = clamp01(v.speed / 1.5)
  v.phase += dt * (3 + v.speed * 2) * run
  const w = v.phase
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      P[o + PY] = sin(t * 2.4) * 0.03 + abs(sin(w * 2)) * 0.05 * moving + joy * 0.6 - (down ? 0.25 * v.model.height * 0.4 : 0) + (v.model.hover ?? 0) + (v.model.hover ? sin(t * 3) * 0.08 : 0)
      P[o + PZ] = st * 0.6
      P[o + RX] = st * 0.18 - v.hurtT * 0.2
      P[o + RZ] = sin(t * 1.7) * 0.03 + (down ? sin(t * 3.2) * 0.12 : 0)
    } else if (name === 'head') {
      P[o + RY] = sin(t * 0.9) * 0.3 * (1 - moving)
      P[o + RX] = sin(t * 1.9) * 0.05 + st * 0.3 + (down ? 0.35 : 0)
    } else if (name === 'armL' || name === 'armR') {
      P[o + RX] = sin(t * 1.8 + side) * 0.07 + (st < 0 ? st * 1.7 : st * 0.9)
      P[o + RY] = side * (0.12 + sin(t * 1.5 + side) * 0.06 - max(0, st) * 0.5)
      P[o + PZ] = max(0, st) * 0.15
    } else if (name.startsWith('leg')) {
      const k = 'FMBX'.indexOf(name[3])
      const p = w + k * 1.7 + (side > 0 ? 0 : PI)
      P[o + RY] = side * sin(p) * 0.34 * moving
      P[o + RZ] = side * (max(0, cos(p)) * 0.3 * moving + (down ? 0.35 : 0) + joy * 0.3)
    } else return false
    return true
  })
}

// Wings carry it: birds, bats, moths, big ones too.
function fly(v, P, dt) {
  const big = v.model.height * v.scale > 5
  const busy = clamp01(v.speed / 3)
  v.phase += dt * (big ? 3.6 : 7) * (1 + busy * 0.6 + (v.attackT >= 0 ? 0.6 : 0))
  const w = v.phase
  const hover = v.model.hover ?? 0.8
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    const flap = sin(w)
    if (name === 'body') {
      P[o + PY] = (down ? hover * 0.12 + sin(t * 3) * 0.03 : hover - flap * 0.09 * (big ? 3 : 1) + sin(t * 1.3) * 0.08) + joy * 0.8
      P[o + PZ] = st * 0.7
      P[o + RX] = moving * 0.22 + st * 0.35 - v.hurtT * 0.3 - v.roar * 0.35
      P[o + RZ] = sin(t * 1.1) * 0.06 + (down ? sin(t * 3) * 0.14 : 0)
      P[o + RY] = joy > 0 ? joy * 3 : 0
    } else if (name === 'wingL' || name === 'wingR') {
      P[o + RZ] = side * (down ? 0.75 : -0.12 - flap * 0.62 + v.roar * -0.5)
      P[o + RY] = side * cos(w) * 0.12
    } else if (name === 'wing2L' || name === 'wing2R') P[o + RZ] = side * (down ? 0.5 : -sin(w - 0.9) * 0.5 - 0.05)
    else if (name === 'head') {
      P[o + RX] = -moving * 0.18 + flap * 0.04 + st * 0.3 + (down ? 0.4 : 0) - v.roar * 0.2
      P[o + RY] = sin(t * 0.8) * 0.3 * (1 - moving)
    } else if (name === 'legL' || name === 'legR') P[o + RX] = 0.35 + moving * 0.5 + sin(t * 2 + side) * 0.08 - max(0, st) * 1.4
    else return false
    return true
  })
}

// Swims through the air: fish, whales, rays.
function swim(v, P, dt) {
  const big = v.model.height * v.scale > 5
  v.phase += dt * (big ? 1.8 : 3.2 + v.speed * 0.7)
  const w = v.phase
  const hover = v.model.hover ?? 0.6
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      P[o + PY] = (down ? 0.08 : hover + sin(t * 1.7) * 0.1) + joy * 0.8
      P[o + PZ] = st * 0.8
      P[o + RY] = sin(w) * 0.12 * (0.4 + moving) + joy * 3
      P[o + RZ] = sin(t * 1.2) * 0.06 + (down ? 0.5 + sin(t * 3) * 0.08 : 0)
      P[o + RX] = st * 0.25 - v.hurtT * 0.3 - v.roar * 0.3
    } else if (name === 'tail') P[o + RY] = sin(w - 0.9) * (0.28 + moving * 0.2)
    else if (name === 'tail2') P[o + RY] = sin(w - 1.8) * (0.34 + moving * 0.2)
    else if (name === 'head') {
      P[o + RY] = sin(w + 0.6) * -0.08
      P[o + RX] = st * 0.3
    } else if (name === 'finL' || name === 'finR') {
      P[o + RZ] = side * (0.12 - sin(w * 0.9) * 0.4)
      P[o + RY] = side * cos(w * 0.9) * 0.18
    } else return false
    return true
  })
}

// Hangs in the air: jellyfish, eyes, storm clouds, living stones.
function float(v, P, dt) {
  v.phase += dt * (2 + v.speed * 0.4)
  const w = v.phase
  const hover = v.model.hover ?? 0.7
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      const pulse = v.model.pulse ? max(0, sin(w * 1.2)) : 0
      P[o + PY] = (down ? 0.1 : hover + sin(t * 1.5) * 0.12 + pulse * 0.12) + joy * 0.8
      P[o + PZ] = st * 0.6
      P[o + RX] = moving * 0.25 + st * 0.2 - v.hurtT * 0.3
      P[o + RZ] = sin(t * 1.1) * 0.07 + (down ? sin(t * 3) * 0.15 : 0)
      P[o + RY] = joy * 3
      P[o + SY] = 1 - pulse * 0.1
      P[o + SX] = P[o + SZ] = 1 + pulse * 0.07
    } else if (/^t\d$/.test(name)) {
      const k = +name[1]
      P[o + RX] = sin(t * 2.1 + k * 1.3) * 0.22 + moving * 0.5 - max(0, st) * 0.8
      P[o + RZ] = cos(t * 1.7 + k * 1.9) * 0.2
      P[o + SY] = 1 + sin(t * 2.1 + k) * 0.07 + v.roar * 0.2
    } else if (name.startsWith('orb')) {
      // Circles the body; its own `at` says how far out and how high.
      const a = t * (0.9 + max(0, st) * 5) * (v.model.orbit ?? 1)
      const at = v.model.parts[o / S].at
      P[o + PX] = at[0] * cos(a) + at[2] * sin(a) - at[0]
      P[o + PZ] = -at[0] * sin(a) + at[2] * cos(a) - at[2]
      P[o + PY] = sin(t * 1.9 + at[0] * 3) * 0.1
      P[o + RY] = a * 1.6
    } else if (name === 'armL' || name === 'armR') {
      P[o + PY] = sin(t * 1.6 + side) * 0.08
      P[o + RX] = (st < 0 ? st * 1.6 : st * 0.9) - v.roar * 1.2
      P[o + RZ] = side * (0.1 + sin(t * 1.3) * 0.06)
    } else if (name === 'head') P[o + RY] = sin(t * 0.8) * 0.3
    else return false
    return true
  })
}

// A chain of segments that winds behind its head.
function serpent(v, P, dt) {
  v.phase += dt * (1.6 + v.speed * 1.1)
  const w = v.phase
  const hover = v.model.hover ?? 0
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      P[o + PY] = (down ? 0 : hover + (hover ? sin(t * 1.4) * 0.12 : 0)) + joy * 0.7
      P[o + PZ] = st * 0.9
      P[o + RY] = sin(w) * 0.14 + joy * 3
      P[o + RX] = (st < 0 ? st * 0.7 : st * 0.45) - v.hurtT * 0.2 + (down ? 0.3 : 0) - v.roar * 0.25
    } else if (name === 'head') {
      P[o + RY] = -sin(w) * 0.12 + sin(t * 0.8) * 0.18 * (1 - moving)
      P[o + RX] = sin(t * 1.7) * 0.06 + (down ? 0.35 : 0) + (st < 0 ? st * 0.4 : 0)
    } else if (name.startsWith('seg')) {
      const k = +name.slice(3)
      P[o + RY] = sin(w - k * 0.75) * (v.model.wind ?? 0.3)
      P[o + RX] = hover ? cos(w * 0.8 - k * 0.7) * 0.16 : 0
    } else if (name.startsWith('leg')) P[o + RX] = sin(w * 2.4 + name.charCodeAt(3) + (side > 0 ? 0 : PI)) * 0.5 * (0.3 + moving)
    else return false
    return true
  })
}

// Slides on its belly, stretching and gathering: snails, slugs, lava blobs.
function slug(v, P, dt) {
  v.phase += dt * (1.5 + v.speed * 1.6)
  const w = v.phase
  const joy = spinJoy(v)
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    const wave = sin(w)
    if (name === 'body') {
      P[o + PZ] = st * 0.5 + wave * 0.08 * moving
      P[o + SZ] = 1 + wave * 0.1 * moving + max(0, st) * 0.16
      P[o + SY] = 1 - wave * 0.07 * moving + sin(t * 2) * 0.02 - (down ? 0.14 : 0)
      P[o + PY] = joy * 0.6
      P[o + RZ] = down ? sin(t * 3) * 0.08 : 0
    } else if (name === 'head') {
      P[o + RX] = sin(t * 1.6) * 0.07 + (st < 0 ? st * 0.6 : st * 0.5) + (down ? 0.4 : 0)
      P[o + RY] = sin(t * 0.8) * 0.25
    } else if (name === 'top') P[o + RX] = -wave * 0.06 * moving - st * 0.12
    else return false
    return true
  })
}

// Great stone and bark giants. move: 0 pound, 1 throw, 2 lunge, 3 call something down.
function golem(v, P, dt) {
  const run = clamp01(v.speed / 1.5)
  v.phase += dt * 3.2 * run
  const w = v.phase
  const a = v.attackT
  const roar = v.roar
  eachPart(v, P, (name, o, side, moving, st, down, t) => {
    if (name === 'body') {
      P[o + PY] = sin(t * 1.6) * 0.05 + abs(sin(w)) * 0.16 * moving - max(0, st) * 0.5 - (down ? 1.1 : 0)
      P[o + PZ] = v.move === 2 ? st * 1.2 : 0
      P[o + RZ] = sin(w) * 0.06 * moving + (down ? sin(t * 2) * 0.06 : 0)
      P[o + RX] = st * (v.move === 3 ? -0.15 : 0.42) - v.hurtT * 0.05 + (down ? 0.35 : 0) - roar * 0.2
      P[o + SY] = 1 + sin(t * 1.6) * 0.014
    } else if (name === 'head') {
      P[o + RY] = sin(t * 0.6) * 0.2 * (1 - moving)
      P[o + RX] = sin(t * 1.6 - 0.5) * 0.03 - st * 0.3 + (down ? 0.5 : 0) - roar * 0.35
      P[o + RZ] = roar * sin(t * 30) * 0.05
    } else if (name === 'armL' || name === 'armR') {
      const both = v.move !== 1 || side > 0
      if (v.move === 3 && a >= 0) P[o + RX] = -2.7 * ease(clamp01(a / 0.3)) * (a > 0.6 ? 1 - ease((a - 0.6) / 0.4) : 1)
      else P[o + RX] = both && a >= 0 ? (st < 0 ? st * 5.2 : -2.86 + ease(clamp01((a - 0.35) / 0.15)) * 2.3) * (a > 0.5 ? 1 - ease((a - 0.5) * 2) : 1) : sin(w) * side * 0.4 * moving + sin(t * 1.6 + side) * 0.04
      P[o + RX] -= roar * 0.5
      P[o + RZ] = side * (0.12 + sin(t * 1.6) * 0.03 + roar * 0.7)
    } else if (name === 'legL' || name === 'legR') {
      P[o + RX] = sin(w) * side * -0.5 * moving
      P[o + PY] = max(0, cos(w) * side) * 0.3 * moving
    } else return false
    return true
  })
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
  const claws = a >= 0 && (v.move === 0 || v.move === 3) ? st : 0
  const tail = a >= 0 && !claws ? st : 0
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

export const RIGS = { hop, quad, biped, bug, fly, swim, float, serpent, slug, golem, scorpion }

// How the kinds of attack (SPECIES.atk) look on any body, on top of the rig's own strike.
export function attackPose(v, P, o) {
  const t = v.attackT
  if (t < 0 || !v.atk) return
  const st = strike(t)
  const up = sin(clamp01(t / 0.5) * PI)
  switch (v.atk) {
    case 'spin':
      P[o + RY] += ease(clamp01((t - 0.15) / 0.6)) * PI * 2
      P[o + PY] += sin(t * PI) * 0.25
      break
    case 'stomp':
      P[o + PY] += up * 0.8 * (t < 0.5 ? 1 : 0)
      P[o + SY] *= t < 0.5 ? 1 : 1 - (1 - t) * 0.35
      break
    case 'charge':
      P[o + PZ] += st * 0.7
      break
    case 'slash':
      P[o + RY] += st * 0.8
      break
    case 'dive':
      P[o + PY] += st < 0 ? -st * 0.8 : -st * Math.min(0.7, (v.model.hover ?? 0) * 0.7)
      P[o + RX] += st * 0.4
      break
    case 'shoot':
    case 'spit':
    case 'zap':
      P[o + PZ] -= max(0, st) * 1.1
      P[o + RX] -= st * 0.4
      P[o + SY] *= 1 - st * 0.08
      break
  }
}
