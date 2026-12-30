// The treasure chest that appears near the player for a while: a beam to see it from afar, a bouncing
// lid, and a burst of Coins when it is opened. The server says where and when, and pays.
import { Group } from 'three'
import { TREASURE, zoneById } from '../shared/balance.js'
import { fmt } from '../shared/rules.js'
import { Builder, disposeGroup } from '../gfx/builder.js'
import { SPRITE } from '../gfx/fx.js'
import { audio } from '../audio.js'
import { player } from '../player.js'
import { G, emit, me } from './ctx.js'

export let chest = null // { x, z, until, group, lid }
let asked = 0

export function setChest(d) {
  if (chest) {
    G.scene.remove(chest.group)
    disposeGroup(chest.group)
    chest = null
  }
  if (!d || me.zone === 'hub') return
  const c = zoneById(me.zone).color
  const base = new Builder(400)
  base.box(0, 0, 0, 2.2, 1.1, 1.5, '#8d5a30')
  for (const s of [-1, 1]) base.box(s * 0.98, 0, 0, 0.3, 1.16, 1.6, '#ffc53a', { stud: false })
  base.box(0, 0.95, 0, 1.6, 0.14, 1.2, '#ffe27a', { glow: true, stud: false })
  const top = new Builder(400)
  top.box(0, 0, 0.75, 2.3, 0.6, 1.6, c)
  for (const s of [-1, 1]) top.box(s * 1, 0, 0.75, 0.3, 0.68, 1.7, '#ffc53a', { stud: false })
  top.box(0, -0.35, 1.56, 0.5, 0.65, 0.16, '#fff3dc', { stud: false })
  const group = new Group()
  const lid = new Group()
  lid.add(top.finish())
  lid.position.set(0, 1.12, -0.75)
  group.add(base.finish(), lid)
  group.position.set(d.x, 0, d.z)
  group.rotation.y = Math.atan2(player.renderPosition.x - d.x, player.renderPosition.z - d.z)
  G.scene.add(group)
  chest = { x: d.x, z: d.z, until: G.time + d.secs, group, lid }
  audio.play('chest')
  emit('chest', chest)
}

export function updateTreasure(dt) {
  if (!chest) return
  const left = chest.until - G.time
  const hop = Math.max(0, Math.sin(G.time * 5)) ** 3
  chest.group.position.y = hop * 0.25
  chest.lid.rotation.x = -hop * 0.35
  chest.group.scale.setScalar(left < 1 ? Math.max(0.01, left) : 1)
  if (Math.random() < dt * 16) G.particles.sparkleUp(chest.x, 0.6, chest.z, 1.2, '#ffe27a')
  if (Math.random() < dt * 8) G.particles.spawn(chest.x, 5 + Math.random() * 6, chest.z, 0, 1.5, 0, 0.8, 2.4, 1.6, '#fff3b0', SPRITE.streak, 0.9)
  const p = player.renderPosition
  if (Math.hypot(p.x - chest.x, p.z - chest.z) < TREASURE.reach && G.time - asked > 1 && !me.down) {
    asked = G.time
    G.link.send('openChest')
  }
}

export function onChestOpened(d) {
  if (!chest) return
  const { x, z } = chest
  G.particles.burst(x, 1.4, z, ['#ffe27a', '#ffffff', zoneById(me.zone).color], 34, 10)
  G.particles.coins(x, 1.2, z, 16)
  G.particles.swords(x, 1.6, z, 4)
  G.numbers.show(`+$${fmt(d.coins)}`, x, 3.4, z, '#ffd84a', 1.5, 1.4)
  G.numbers.show(`+${fmt(d.power)}`, x, 2.4, z, '#ffb19a', 1.2, 1.4)
  audio.play('chestopen', { vary: 0 })
  setChest(null)
}
