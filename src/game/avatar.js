// A player's body: the Bloxity base rig dressed in their look, with its animator. Used for the
// local player and for everyone else in the room.
import { Group, Mesh, MeshBasicMaterial, CircleGeometry } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import * as bloxity from '../bloxity.js'
import { buildDefaultCharacter, loadBaseCharacter } from '../avatar/character.js'
import { applyProportions, attachEquippedAccessories } from '../avatar/loader.js'
import { disposeAnimator, makeAnimator } from '../avatar/animator.js'
import { mergeBody } from '../avatar/merge.js'

const blobGeo = new CircleGeometry(0.62, 18).rotateX(-Math.PI / 2)
const blobMat = new MeshBasicMaterial({ color: '#0b2410', transparent: true, opacity: 0.25, depthWrite: false })

export class Avatar {
  constructor(scene, { shadow = true } = {}) {
    this.group = new Group()
    this.shadow = shadow
    this.body = null
    this.animator = null
    this.kit = null // Bloxity character kit handle
    this.turn = 0 // load counter: only the newest look may land
    this.scene = scene
    this.blob = new Mesh(blobGeo, blobMat)
    this.blob.position.y = 0.04
    this.blob.renderOrder = 1
    this.group.add(this.blob)
    this.motion = { grounded: true, speed: 0, verticalVelocity: 0, turn: 0 }
    scene.add(this.group)
    this.mount(buildDefaultCharacter()) // visible at once; replaced when the rig loads
  }

  mount(body) {
    if (this.body) this.group.remove(this.body)
    const down = this.animator?.down
    disposeAnimator(this.animator)
    this.body = body
    body.traverse((o) => {
      if (o.isMesh) o.castShadow = this.shadow
    })
    this.group.add(body)
    this.animator = makeAnimator(body)
    this.animator.down = !!down
  }

  // look: { equipped, proportions, skin, outfitKey } or null for the default body.
  async dress(look) {
    const mine = ++this.turn
    try {
      const custom = look ? await bloxity.customCharacterFor(look.equipped) : null
      const body = await loadBaseCharacter(custom?.glbUrl)
      if (mine !== this.turn) return
      let kitOn = false
      if (look && !custom) {
        // The platform kit first; it answers null while it is switched off for this game.
        const kit = look.outfitKey ? await bloxity.dress({ THREE, GLTFLoader, root: body, outfitKey: look.outfitKey }) : null
        if (mine !== this.turn) return kit?.dispose?.()
        if (kit) {
          this.kit?.dispose?.()
          this.kit = kit
          kitOn = true
        } else {
          await attachEquippedAccessories(body, look.equipped, { skinTextureUrl: look.skin })
          if (mine !== this.turn) return
          applyProportions(body, look.proportions)
        }
      }
      if (!kitOn) mergeBody(body)
      this.mount(body)
      const walk = await bloxity.walkClip(look?.equipped?.walkId)
      if (mine === this.turn && this.animator) this.animator.walk = walk
    } catch (err) {
      console.warn('[avatar] look failed, keeping the current one', err)
    }
  }
  setProportions(p) {
    if (this.body && !this.kit) applyProportions(this.body, p)
  }
  async emote(id) {
    const clip = await bloxity.emoteClip(id)
    this.animator?.play(clip)
  }

  update(dt, x, y, z, yaw, grounded, speed, vy) {
    this.group.position.set(x, y, z)
    this.group.rotation.y = yaw
    this.blob.position.y = 0.04 - y
    const m = this.motion
    m.grounded = grounded
    m.speed = speed
    m.verticalVelocity = vy
    this.animator?.update(dt, m)
  }
  dispose() {
    this.turn++
    this.kit?.dispose?.()
    disposeAnimator(this.animator)
    this.scene.remove(this.group)
  }
}

export function localLook() {
  const equipped = bloxity.getEquippedAvatar()
  if (!equipped) return null
  return { equipped, proportions: bloxity.getProportions(), skin: bloxity.getSkinTextureUrl(), outfitKey: bloxity.outfitKey() }
}
