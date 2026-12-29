// Chooses how to play: with a server when there is one, otherwise offline on this device.
import { createLocalLink } from './local.js'
import * as bloxity from '../bloxity.js'

const POSE_EVERY = 100 // ms between position reports
const POSE_IDLE = 2000 // ms between reports while standing still

// Position reports, the same for both links: only when something changed, at a limited rate.
function poseSender(send) {
  const last = { x: 0, y: 0, z: 0, yaw: 0, at: 0, speed: 0 }
  const msg = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, zone: '' }
  const r = (v) => Math.round(v * 100) / 100
  return (p, yaw, speed, zone) => {
    const now = performance.now()
    if (now - last.at < POSE_EVERY) return
    const moved = Math.abs(p.x - last.x) + Math.abs(p.y - last.y) + Math.abs(p.z - last.z) > 0.03 || Math.abs(yaw - last.yaw) > 0.04 || speed < 0.1 !== last.speed < 0.1
    if (!moved && now - last.at < POSE_IDLE) return
    last.x = p.x
    last.y = p.y
    last.z = p.z
    last.yaw = yaw
    last.speed = speed
    last.at = now
    msg.x = r(p.x)
    msg.y = r(p.y)
    msg.z = r(p.z)
    msg.yaw = r(yaw)
    msg.speed = r(speed)
    msg.zone = zone
    send('pose', msg)
  }
}

// The link is a stand-in whose target can change once: from a server that never answered to
// offline play. The game keeps one object.
export async function connect(game) {
  const link = { others: null }
  const become = (real) => {
    Object.defineProperties(link, Object.getOwnPropertyDescriptors(real))
    link.pose = poseSender(real.send)
  }
  const offline = (why) => {
    const real = createLocalLink(bloxity.displayName())
    real.onMessage(game.onMessage)
    become(real)
    if (why) game.toast(why)
    game.status('')
    return real
  }

  const told = bloxity.environment()
  // The developer's own server, told by the dev page. A page on a local address that was told
  // nothing (vite preview) has no server of its own and must not knock on production's door.
  const local = told.env === 'local' && !!window.BLOXITY_ENV?.playUrl
  const wantOffline = import.meta.env.DEV && new URLSearchParams(location.search).has('offline')
  if (wantOffline || (!local && (told.env === 'local' || !bloxity.canResolveServer()))) {
    offline('')
    return link
  }
  const playOffline = (why) => offline(why).start()
  playOffline.allowed = true
  await bloxity.authSettled() // so the first join already carries the player's account
  const { createRemoteLink } = await import('./remote.js')
  become(createRemoteLink({
    ...game, local, playOffline,
    pickServer: local ? async () => ({ endpoint: told.playUrl.replace(/^http/, 'ws') }) : bloxity.resolveServerEndpoint,
  }))
  return link
}
