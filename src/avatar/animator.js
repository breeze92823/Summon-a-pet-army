// Procedural locomotion animator, ported from Clean Leaves for Loot (itself from
// +1 Cut Grass Adventure's PlayerAnimator + LocomotionCycle). States idle / run /
// airborne / landing are blended through pose buffers; the walk and run are ONE
// cycle at two depths, its phase advancing with distance travelled so the feet
// stay planted at any speed. Writes only to bones and the avatar root's
// rotation / position.y (the player group owns world placement).
import { ANIM } from '../config.js'
import { Euler, Quaternion } from 'three'
import { PlayerRig, PoseBuffer } from './rig.js'

const TAU = Math.PI * 2
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const smoothstep = (e0, e1, v) => ease(clamp((v - e0) / (e1 - e0 || 1), 0, 1))
const kneeCurve = (phase) => {
  const raw = Math.sin(phase - Math.PI / 2.6)
  return raw > 0 ? raw * raw : 0
}

const L = ANIM.locomotion
const RAD = Math.PI / 180
const clipE = new Euler()
const clipQ = new Quaternion()
const sample = [0, 0, 0]
function sampleTrack(keys, t) {
  if (!Array.isArray(keys) || !keys.length) return false
  let a = keys[0]
  let b = a
  for (let i = 0; i < keys.length; i++) {
    if (keys[i][0] <= t) a = b = keys[i]
    else {
      b = keys[i]
      break
    }
  }
  const s = b[0] > a[0] ? ease(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)) : 0
  for (let j = 0; j < 3; j++) sample[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * s
  return true
}

export function makeAnimator(root) {
  if (!root) return null
  return new PlayerAnimator(root)
}

export function disposeAnimator(animator) {
  animator?.dispose()
}

class PlayerAnimator {
  constructor(root) {
    this.root = root
    this.rig = new PlayerRig(root)
    this.target = new PoseBuffer()
    this.from = new PoseBuffer()
    this.output = new PoseBuffer()
    this.scratch = new PoseBuffer()
    this.state = 'idle'
    this.stateTime = 0
    this.blendTime = 0
    this.blendDuration = 0
    this.phase = 0
    this.idleTime = 0
    this.airTime = 0
    this.bank = 0
    this.punchT = 1 // 0..1 through the current punch, 1 = none
    this.punchSide = 1
    this.punchHeavy = false
    this.punchRate = 4
    this.drumT = 1
    this.drumSide = 1
    this.drumming = 0 // s the arms stay up after a beat
    this.hurtT = 0
    this.fallen = 0 // 0..1, knocked out
    this.down = false
    this.clip = null // Bloxity emote: { len, loop, tracks }
    this.clipT = 0
    this.walk = null // Bloxity walking animation clip
    // Bind pose of every rig node, for clips.
    this.bind = new Map()
    for (const name in root.nodes) if (root.nodes[name].isBone) this.bind.set(name, root.nodes[name].quaternion.clone())
  }

  // --- Actions ---
  punch(side, heavy, seconds) {
    this.punchT = 0
    this.punchSide = side
    this.punchHeavy = heavy
    this.punchRate = 1 / Math.max(0.16, seconds)
    this.clip = null
  }
  beat(side) {
    this.drumT = 0
    this.drumSide = side
    this.drumming = 0.7
    this.clip = null
  }
  hurt() {
    this.hurtT = 1
  }
  play(clip) {
    this.clip = clip
    this.clipT = 0
  }

  dispose() {
    this.rig.resetToBindPose()
    this.root.rotation.set(0, 0, 0)
    this.root.position.y = 0
  }

  // input: { grounded, speed, verticalVelocity, turn (-1..1) }
  update(dt, input) {
    if (!(dt > 0)) return
    this.stateTime += dt
    this.resolveState(dt, input)
    this.writePose(dt, input)
    this.blend(dt)
    this.addActions(dt)
    this.rig.applyPose(this.output)
    if (this.clip) {
      if (input.speed > 0.8 || !input.grounded || this.down) this.clip = null
      else {
        this.clipT += dt
        if (!this.clip.loop && this.clipT > this.clip.len) this.clip = null
        else this.applyClip(this.clip, this.clipT)
      }
    } else if (this.walk && this.state === 'run' && input.speed < L.runSpeed * 0.8) {
      this.clipT += dt * (input.speed / 4)
      this.applyClip(this.walk, this.clipT)
    }
    this.applyVisual(dt, input)
  }

  resolveState(dt, input) {
    if (!input.grounded) {
      // Ignore the few frames of a step down a ledge; only a real drop is airborne.
      this.airTime += dt
      if (this.airTime > ANIM.airborneDelay) this.setState('airborne', ANIM.transitions.toAirborne)
      return
    }
    this.airTime = 0
    if (this.state === 'airborne') {
      this.setState('landing', ANIM.transitions.toLanding)
      return
    }
    if (this.state === 'landing' && this.stateTime < ANIM.landing.duration) return
    this.setState(input.speed < L.idleSpeed ? 'idle' : 'run', ANIM.transitions.toLocomotion)
  }

  setState(next, duration) {
    if (next === this.state) return
    this.from.copyFrom(this.output)
    this.state = next
    this.stateTime = 0
    this.blendTime = 0
    this.blendDuration = duration
  }

  writePose(dt, input) {
    const t = this.target
    switch (this.state) {
      case 'idle': {
        // Ease the stride back to a neutral standing phase.
        const goal = this.phase > Math.PI ? TAU : 0
        this.phase += (goal - this.phase) * (1 - Math.exp(-8 * dt))
        if (this.phase >= TAU - 1e-4) this.phase = 0
        this.idleTime += dt
        const breath = Math.sin(this.idleTime * ANIM.idle.breathFrequency * TAU)
        t.applyDefinition(ANIM.idle.basePose)
        t.add('Spine1', breath * ANIM.idle.breathAmount)
        t.add('Neck1', -breath * ANIM.idle.breathAmount * 0.6)
        t.bobY = breath * ANIM.idle.breathBob
        break
      }
      case 'run': {
        const frequency = clamp(input.speed / L.strideDistance, L.minFrequency, L.maxFrequency)
        this.phase = (this.phase + frequency * TAU * dt) % TAU
        this.writeLocomotion(t, input.speed)
        break
      }
      case 'airborne': {
        const rising = clamp(input.verticalVelocity / ANIM.airborne.velocityReference, -1, 1)
        t.applyDefinition(ANIM.airborne.fall)
        this.scratch.applyDefinition(ANIM.airborne.rise)
        t.lerpBetween(t, this.scratch, clamp(0.5 + rising * 0.5, 0, 1))
        t.bobY = 0
        break
      }
      case 'landing': {
        const depth = 1 - ease(clamp(this.stateTime / ANIM.landing.duration, 0, 1))
        t.applyDefinition(ANIM.landing.pose, depth)
        t.bobY = ANIM.landing.bobY * depth
        break
      }
    }
  }

  // One cycle at two depths (walk -> run), derived from actual speed.
  writeLocomotion(out, speed) {
    const run = smoothstep(L.walkSpeed, L.runSpeed, speed)
    const sprint = smoothstep(L.runSpeed, L.sprintSpeed, speed) * 0.4
    const depth = (d) => lerp(lerp(d.walk, d.run, run), d.sprint, sprint)
    const phase = this.phase
    const swing = Math.sin(phase)
    const opposite = -swing
    const hip = depth(L.hipSwing)
    const knee = depth(L.kneeBend)
    const arm = depth(L.armSwing)
    const elbow = depth(L.elbowBend)
    const twist = depth(L.torsoTwist)
    const lean = depth(L.torsoLean)
    const headTwist = depth(L.headCounterTwist)
    const roll = depth(L.torsoRoll)
    const bob = depth(L.bob)

    out.reset()
    // Thighs half a cycle apart; the stride is pushed back more than forward at speed.
    const back = 1 + sprint * 0.35
    out.set('LegL1', hip * (swing > 0 ? swing : swing * back))
    out.set('LegR1', hip * (opposite > 0 ? opposite : opposite * back))
    out.set('LegL2', knee * kneeCurve(phase))
    out.set('LegR2', knee * kneeCurve(phase + Math.PI))
    // Arms counter-swing against the leg on the same side.
    out.set('ArmL1', arm * opposite - sprint * 0.25, 0, sprint * 0.12)
    out.set('ArmR1', arm * swing - sprint * 0.25, 0, -sprint * 0.12)
    out.set('ArmL2', elbow + elbow * 0.35 * Math.max(0, opposite))
    out.set('ArmR2', elbow + elbow * 0.35 * Math.max(0, swing))
    // Torso leans in, twists with the stride and rolls on the footfall.
    out.set('Spine1', lean, twist * opposite, roll * Math.sin(phase * 2))
    out.set('Spine2', lean * 0.4, twist * 0.5 * opposite, 0)
    out.set('Neck1', -lean * 0.7, headTwist * swing, 0)
    out.bobY = -bob * Math.cos(phase * 2)
  }

  blend(dt) {
    if (this.blendDuration > 0) {
      this.blendTime += dt
      const t = clamp(this.blendTime / this.blendDuration, 0, 1)
      this.output.lerpBetween(this.from, this.target, ease(t))
      if (t >= 1) this.blendDuration = 0
    } else {
      this.output.copyFrom(this.target)
    }
  }

  // Punches, drumming and flinches are laid over whatever the legs are doing.
  addActions(dt) {
    const o = this.output
    if (this.punchT < 1) {
      this.punchT = Math.min(1, this.punchT + dt * this.punchRate)
      const t = this.punchT
      const reach = t < 0.22 ? -0.35 * ease(t / 0.22) : t < 0.42 ? -0.35 + 1.35 * ease((t - 0.22) / 0.2) : 1 - ease((t - 0.42) / 0.58)
      const s = this.punchSide
      const k = this.punchHeavy ? 1.25 : 1
      const arm = s > 0 ? 'ArmL' : 'ArmR'
      const other = s > 0 ? 'ArmR' : 'ArmL'
      o.add(`${arm}1`, -1.55 * Math.max(0, reach) * k + 0.7 * Math.max(0, -reach), -s * 0.35 * reach, 0)
      o.add(`${arm}2`, reach < 0 ? 1.3 * -reach * 2.4 : 0.1)
      o.add(`${other}1`, -0.45, 0, 0)
      o.add(`${other}2`, 1)
      o.add('Spine1', 0.16 * reach * k, -s * 0.55 * reach * k)
      o.add('Neck1', 0, s * 0.35 * reach)
    }
    if (this.drumming > 0) {
      this.drumming -= dt
      this.drumT = Math.min(1, this.drumT + dt * 5.5)
      const up = Math.min(1, this.drumming / 0.2)
      const hit = 1 - ease(this.drumT)
      for (const side of [1, -1]) {
        const arm = side > 0 ? 'ArmL' : 'ArmR'
        const mine = side === this.drumSide
        o.add(`${arm}1`, -(mine ? 1.05 + 0.1 * hit : 2.2 - hit * 0.3) * up, -side * 0.2 * up)
        o.add(`${arm}2`, (mine ? 0.15 : 0.7) * up)
      }
      o.add('Spine1', (0.1 + 0.16 * hit) * up)
    }
    if (this.hurtT > 0) {
      this.hurtT = Math.max(0, this.hurtT - dt * 5)
      o.add('Spine1', -0.4 * this.hurtT)
      o.add('Neck1', -0.3 * this.hurtT)
    }
  }

  // Bloxity clips: degrees over the bind pose, XYZ, smoothstep between keys.
  applyClip(clip, time) {
    const t = clip.loop ? time % clip.len : Math.min(time, clip.len)
    this.rig.resetToBindPose()
    for (const name in clip.tracks) {
      const bind = this.bind.get(name)
      if (!bind || !sampleTrack(clip.tracks[name], t)) continue
      this.root.nodes[name].quaternion.copy(bind).multiply(clipQ.setFromEuler(clipE.set(sample[0] * RAD, sample[1] * RAD, sample[2] * RAD, 'XYZ')))
    }
  }

  applyVisual(dt, input) {
    this.fallen += ((this.down ? 1 : 0) - this.fallen) * (1 - Math.exp(-7 * dt))
    const wantBank = this.state === 'run' ? -input.turn * L.bankAngle * 0.6 : 0
    this.bank += (wantBank - this.bank) * (1 - Math.exp(-L.bankRate * dt))
    this.root.rotation.set(-1.5 * this.fallen, 0, this.bank)
    this.root.position.y = this.output.bobY * (1 - this.fallen) + 0.25 * this.fallen
  }
}
