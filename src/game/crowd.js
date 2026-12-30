// The other players in the room: smooth movement, punches, drumming, their pets, names and chat.
import { audio } from '../audio.js'
import * as bloxity from '../bloxity.js'
import { h } from '../ui/dom.js'
import { layout } from '../ui/layout.js'
import { player } from '../player.js'
import { ui } from '../ui/hud.js'
import { Vector3 } from 'three'
import { Avatar } from './avatar.js'
import { strikeAt } from './camps.js'
import { G, me } from './ctx.js'
import { Squad } from './pets.js'

const LAG = 0.16 // s behind the server, so there is always a next position to move toward
const parse = (text) => (text ? text.split(',').map((t) => {
  const [id, s, z, g] = t.split(':')
  return { id: +id, s, z: +z, ...(g ? { g: 1 } : {}) }
}) : [])

class Member {
  constructor(id, p) {
    this.id = id
    this.name = p.name
    this.uid = p.uid
    this.zone = ''
    this.plot = -1
    this.plotLv = this.drumLv = 0
    this.penPets = []
    this.pets = []
    this.avatar = null // only while in our zone
    this.squad = new Squad()
    this.track = [] // { t, x, y, z, yaw, speed }
    this.x = p.x
    this.y = p.y
    this.z = p.z
    this.yaw = p.yaw
    this.speed = 0
    this.punches = p.punches
    this.beats = p.beats
    this.side = 1
    this.look = null
    this.emoteAt = p.emoteAt

  }
  leaveView() {
    this.avatar?.dispose()
    this.avatar = null
    this.squad.dispose()
    this.track.length = 0
  }
}

export class Crowd {
  constructor() {
    this.members = new Map()
    this.onCamps = () => {}
    this.bubbles = new Map() // member | 'me' -> { el, until, height, at() }
  }

  // Reads the room's roster. Cheap when nothing changed.
  sync(players, mine, joining) {
    let camps = false
    for (const [id, p] of players.entries()) {
      if (id === mine) continue
      let m = this.members.get(id)
      if (!m) {
        this.members.set(id, (m = new Member(id, p)))
        // A toast from Bloxity when it is a friend.
        if (joining) bloxity.playerInRoom(p.name)
        else bloxity.playerJoined(p.name)
      }
      if (m.plot !== p.plot || m.plotLv !== p.plotLv || m.drumLv !== p.drumLv || m.penText !== p.pen) {
        m.plot = p.plot
        m.plotLv = p.plotLv
        m.drumLv = p.drumLv
        m.penText = p.pen
        m.penPets = parse(p.pen)
        camps = true
      }
      if (m.petText !== p.pets) {
        m.petText = p.pets
        m.pets = parse(p.pets)
        m.petsDirty = true
      }
      if (m.look !== p.look) {
        m.look = p.look
        m.avatar?.dress(readLook(p.look))
      }
      if (m.zone !== p.zone) {
        m.zone = p.zone
        m.leaveView()
        m.x = p.x
        m.y = p.y
        m.z = p.z
      }
      m.down = p.down
      m.online = p.online
      const last = m.track[m.track.length - 1]
      if (!last || last.x !== p.x || last.z !== p.z || last.y !== p.y || last.yaw !== p.yaw || last.speed !== p.speed) {
        // Reuse the oldest sample instead of making a new one.
        const s = m.track.length > 7 ? m.track.shift() : {}
        s.t = G.time
        s.x = p.x
        s.y = p.y
        s.z = p.z
        s.yaw = p.yaw
        s.speed = p.speed
        m.track.push(s)
      }
      if (p.punches !== m.punches) {
        m.punches = p.punches
        m.swing = true
      }
      if (p.beats !== m.beats) {
        m.beats = p.beats
        m.beat = true
      }
      if (p.emoteAt !== m.emoteAt) {
        m.emoteAt = p.emoteAt
        m.avatar?.emote(p.emote)
      }
    }
    for (const [id, m] of this.members) {
      if (players.has(id)) continue
      this.hush(m)
      m.leaveView()
      this.members.delete(id)
      camps = true
    }
    if (camps) this.onCamps()
  }
  clear() {
    for (const m of this.members.values()) {
      this.hush(m)
      m.leaveView()
    }
    this.members.clear()
    this.onCamps()
  }

  update(dt) {
    const at = G.time - LAG
    for (const m of this.members.values()) {
      if (m.zone !== me.zone || G.travelling) {
        m.swing = m.beat = false
        continue
      }
      if (!m.avatar) {
        m.avatar = new Avatar(G.scene, { shadow: G.preset.sceneryShadows })
        m.avatar.dress(readLook(m.look))
        m.petsDirty = true
      }
      // Between the two known positions around `at`; a little past the last one on a late packet.
      const t = m.track
      while (t.length > 2 && t[1].t <= at) t.shift()
      if (t.length) {
        const a = t[0]
        const b = t[1] ?? a
        const k = b.t > a.t ? Math.max(0, Math.min(1.15, (at - a.t) / (b.t - a.t))) : 1
        const nx = a.x + (b.x - a.x) * k
        const nz = a.z + (b.z - a.z) * k
        const jump = Math.hypot(nx - m.x, nz - m.z) > 12
        const ease = jump ? 1 : 1 - Math.exp(-18 * dt)
        m.x += (nx - m.x) * ease
        m.z += (nz - m.z) * ease
        m.y += (a.y + (b.y - a.y) * k - m.y) * ease
        const turn = Math.atan2(Math.sin(b.yaw - m.yaw), Math.cos(b.yaw - m.yaw))
        m.yaw += turn * (1 - Math.exp(-12 * dt))
        m.speed += (b.speed - m.speed) * (1 - Math.exp(-10 * dt))
        if (jump) m.squad.gather(m.x, m.z, m.yaw)
      }
      const an = m.avatar.animator
      an.down = m.down
      if (m.swing) {
        m.swing = false
        m.side = -m.side
        an.punch(m.side, false, 0.34)
        audio.play('punch2', { x: m.x, z: m.z, volume: 0.45 })
      }
      if (m.beat) {
        m.beat = false
        m.side = -m.side
        an.beat(m.side)
        strikeAt(m.plot, m.drumLv, 0.6)
      }
      m.avatar.update(dt, m.x, m.y, m.z, m.yaw, m.y < 0.6 || Math.abs(m.speed) < 0.1, m.speed, 0)
      if (m.petsDirty) {
        m.petsDirty = false
        m.squad.set(m.pets.slice(0, G.preset.remotePets), m.x, m.z)
      }
      // Pets of players far away move in slower steps.
      const far = Math.hypot(m.x - player.renderPosition.x, m.z - player.renderPosition.z) > 45
      m.skip = (m.skip ?? 0) + 1
      if (!far || m.skip % 3 === 0) m.squad.update(far ? dt * 3 : dt, m.x, m.z, m.yaw, m.speed, null)
    }
  }

  plates(want) {
    for (const m of this.members.values()) if (m.avatar) want('player', m, m.x, m.y + 2.35, m.z, 55)
    this.placeBubbles()
  }

  // --- Chat over heads (the text comes checked and filtered from Bloxity) ---
  say(message, avatar) {
    const who = message.isLocalPlayer ? 'me' : [...this.members.values()].find((m) => m.uid && m.uid === message.userId)
    if (!who || (who !== 'me' && !who.avatar)) return
    this.hush(who)
    const el = h('div', 'bubble')
    el.textContent = bloxity.bubbleText(message)
    ui.append(el)
    this.bubbles.set(who, { el, until: G.time + bloxity.bubbleSeconds(), avatar })
  }
  hush(who) {
    this.bubbles.get(who)?.el.remove()
    this.bubbles.delete(who)
  }
  placeBubbles() {
    for (const [who, b] of this.bubbles) {
      if (G.time > b.until || (who !== 'me' && !who.avatar)) {
        this.hush(who)
        continue
      }
      const p = who === 'me' ? player.renderPosition : who
      v.set(p.x, p.y + (who === 'me' ? 2.5 : 2.95), p.z).project(G.camera)
      b.el.style.display = v.z < 1 ? '' : 'none'
      b.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * layout.w).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * layout.h).toFixed(1)}px) translate(-50%, -100%)`
    }
  }
}
const v = new Vector3()

function readLook(text) {
  try {
    const d = JSON.parse(text)
    if (!d || typeof d.e !== 'object') return null
    return { equipped: d.e, proportions: d.p ?? null, outfitKey: typeof d.k === 'string' ? d.k : '', skin: bloxity.skinTextureUrlFor(d.e) }
  } catch {
    return null
  }
}
