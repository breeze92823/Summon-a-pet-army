// What an attack throws around, by its kind (SPECIES.atk): claws, lightning, spit, a stomp. Used by wild
// creatures and pets; purely for the eye, the server decides what it does.
import { SPRITE } from '../gfx/fx.js'
import { audio } from '../audio.js'
import { G } from './ctx.js'

const RANGED = { shoot: 1, spit: 1, zap: 1 }
export const isRanged = (atk) => !!RANGED[atk]

// From x, y, z to the target; color = the creature's own.
export function strikeFx(atk, x, y, z, tx, ty, tz, color, size = 1, volume = 1) {
  const P = G.particles
  const dx = tx - x
  const dy = ty - y
  const dz = tz - z
  const d = Math.hypot(dx, dz) || 1
  const sound = (name, o) => audio.play(name, { x, z, volume, vary: 0.14, ...o })
  switch (atk) {
    case 'shoot': // a volley of bright shots
      for (let i = 0; i < 4; i++) P.spawn(x + dx * 0.1 * i, y + 0.1 * i, z + dz * 0.1 * i, dx * 4.4, dy * 4.4, dz * 4.4, 0.22, 0.5 * size, 0.7 * size, i & 1 ? '#ffffff' : color, SPRITE.star, 0.7, 0, 0, 9)
      sound('pew')
      break
    case 'spit': // a lobbed blob
      for (let i = 0; i < 5; i++) P.spawn(x, y, z, dx * 3 + (Math.random() - 0.5), 3.4 + Math.random(), dz * 3 + (Math.random() - 0.5), 0.34, 0.55 * size, 0.3, color, SPRITE.disc, 0, -18)
      sound('spit')
      break
    case 'zap': // a jagged bolt
      for (let i = 1; i < 7; i++) P.spawn(x + (dx * i) / 7 + (Math.random() - 0.5) * 0.5, y + (dy * i) / 7 + (Math.random() - 0.5) * 0.6, z + (dz * i) / 7 + (Math.random() - 0.5) * 0.5, 0, 0, 0, 0.16, 0.8 * size, 0.2, i & 1 ? '#ffffff' : color, SPRITE.spark, 0.9, 0, 0, 14)
      sound('zap')
      break
    case 'slash':
      for (let i = -1; i < 2; i++) P.spawn(tx + (dz / d) * i * 0.35, ty + 0.2 + i * 0.2, tz - (dx / d) * i * 0.35, 0, -2, 0, 0.2, 1.5 * size, 1.9 * size, '#ffffff', SPRITE.streak, 0.6, 0, 0, 3)
      sound('slash')
      break
    case 'stomp':
      P.ringDust(x, 0.1, z, 0.9 * size)
      P.spawn(x, 0.3, z, 0, 0, 0, 0.3, 1, 5 * size, color, SPRITE.ring, 0.4)
      sound('stomp')
      break
    case 'spin':
      for (let i = 0; i < 8; i++) P.spawn(x + Math.sin(i * 0.785) * size, y, z + Math.cos(i * 0.785) * size, Math.sin(i * 0.785 + 1.5) * 6, 0.5, Math.cos(i * 0.785 + 1.5) * 6, 0.26, 0.45, 0.1, i & 1 ? '#ffffff' : color, SPRITE.spark, 0.5, 0, 3)
      sound('whirl')
      break
    case 'charge':
      P.dust(x - (dx / d) * 0.8, 0, z - (dz / d) * 0.8, 5)
      sound('stomp', { pitch: 1.5 })
      break
    case 'dive':
      for (let i = 0; i < 4; i++) P.spawn(x, y + 0.5 + i * 0.4, z, dx * 1.4, -4, dz * 1.4, 0.25, 0.5, 0.1, '#ffffff', SPRITE.streak, 0.5)
      sound('slash', { pitch: 1.4 })
      break
    default: // bite, bump
      sound('bite')
  }
}
