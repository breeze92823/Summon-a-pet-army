// The connection to the game server: finding it, joining, coming back after a drop, and turning
// the room's roster into the crowd. Nothing here changes the player's progress; the server does.
import { Client } from '@colyseus/sdk'
import * as bloxity from '../bloxity.js'

const GUEST_KEY = 'summon-a-pet-army:guest' // the server's signed proof of our guest save
const GIVE_UP = 60 // s of trying before the player is asked
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const guest = {
  get() {
    try {
      return localStorage.getItem(GUEST_KEY) || undefined
    } catch {
      return undefined
    }
  },
  set(token) {
    try {
      localStorage.setItem(GUEST_KEY, token)
    } catch {
      // Private mode: this guest lasts for the visit.
    }
  },
}

// pickServer() -> { endpoint, relayRoomId }. status(text, buttons) shows a message.
export function createRemoteLink({ pickServer, onMessage, crowd, status, look, playOffline, local }) {
  let room = null
  let relay = ''
  let offset = 0 // server clock minus ours, ms
  let bestTrip = Infinity
  let turn = 0 // connection attempts; an older one that finishes late is dropped
  let lookText = ''
  let account = bloxity.authState.user?._id ?? ''

  const options = () => ({ token: bloxity.getToken() || undefined, guestToken: guest.get(), name: bloxity.displayName() })

  async function joinSomewhere(sameRoom) {
    // Signing in keeps the friends' room; a link or Join button names one; else the matchmaker picks.
    if (sameRoom) {
      try {
        return { room: await new Client(sameRoom.endpoint).joinById(sameRoom.id, options()), ...sameRoom }
      } catch (err) {
        if (err?.code === 503) throw err
      }
    }
    const wanted = bloxity.launchRoomId()
    if (wanted && !launchUsed) {
      launchUsed = true
      try {
        const at = await bloxity.locateRoom(wanted)
        if (at) return { room: await new Client(at.endpoint).joinById(at.roomId, options()), endpoint: at.endpoint, relay: at.relayRoomId }
      } catch {
        // Gone or full: normal matchmaking.
      }
    }
    const at = await pickServer()
    if (at.cold) status('Waking up a server...')
    // Every resolve gets its own Client: an endpoint belongs to one server.
    return { room: await new Client(at.endpoint).joinOrCreate('world', options()), endpoint: at.endpoint, relay: at.relayRoomId }
  }

  let endpoint = ''
  async function open(sameRoom = null) {
    const mine = ++turn
    const began = performance.now()
    for (let n = 0; ; n++) {
      try {
        const got = await joinSomewhere(sameRoom)
        if (mine !== turn) return got.room.leave()
        endpoint = got.endpoint
        relay = got.relay ?? ''
        use(got.room)
        return
      } catch (err) {
        if (mine !== turn) return
        console.warn('[net] join failed', err?.message ?? err)
        sameRoom = null
        const secs = (performance.now() - began) / 1000
        if (local && n === 0) return playOffline('No local server: playing offline')
        if (n > 0 || secs > 6) status(err?.code === 503 ? 'Your progress cannot be loaded right now. It is safe; trying again...' : 'Looking for a server...')
        if (secs > GIVE_UP) {
          status('Cannot reach the server. Your saved progress is safe.', [
            ['TRY AGAIN', () => {
              status('Looking for a server...')
              open()
            }],
            // Only before a first join: offline play is its own save and never touches the real one.
            ...(playOffline.allowed ? [['PLAY OFFLINE', () => {
              turn++
              playOffline('Offline: this progress stays on this device')
            }, 'grey']] : []),
          ])
          return
        }
        await wait(Math.min(8000, 700 * 2 ** n) * (0.8 + Math.random() * 0.4))
      }
    }
  }
  let launchUsed = false

  function use(next) {
    room = next
    playOffline.allowed = false
    const here = room
    room.reconnection.maxRetries = 14
    room.reconnection.minUptime = 0
    room.reconnection.maxDelay = 5000
    room.onMessage('guest', (d) => guest.set(d.token))
    room.onMessage('pong', (d) => {
      const now = Date.now()
      const trip = now - d.t
      if (trip < bestTrip) {
        bestTrip = trip
        offset = d.now + trip / 2 - now
      }
    })
    let replaced = false
    room.onMessage('replaced', () => (replaced = true))
    room.onMessage('moving', () => {
      // This server is closing for an update; everything is saved. On to a new one.
      if (here !== room) return
      status('Moving to a new server...')
      room = null
      crowd.clear()
      here.leave()
      setTimeout(() => open(), 500 + Math.random() * 1500)
    })
    room.onMessage('*', (type, data) => {
      if (here !== room) return
      if (type === 'welcome' && bestTrip === Infinity) offset = data.now - Date.now()
      onMessage(type, data)
    })
    room.onDrop(() => here === room && status('Connection lost. Coming back...'))
    room.onReconnect(() => {
      if (here !== room) return
      status('')
      room.send('ready')
      ping()
    })
    room.onLeave(() => {
      if (here !== room) return
      room = null
      crowd.clear()
      bloxity.updateRoom('')
      if (replaced) return status('You opened the game somewhere else.', [['PLAY HERE', () => open()]])
      status('Connection lost. Looking for a server...')
      open()
    })
    room.onStateChange(() => here === room && crowd.sync(here.state.players, here.sessionId, first))
    let first = true
    setTimeout(() => (first = false), 1500)
    room.onError((code, text) => console.warn('[net] room error', code, text))
    room.send('ready')
    if (lookText) room.send('look', { look: lookText })
    ping()
    // "<relay>~<room>" brings friends through the same relay; a bare id works without one.
    bloxity.updateRoom(relay ? `${relay}~${room.roomId}` : room.roomId)
  }
  const ping = () => room?.connection?.isOpen && room.send('ping', { t: Date.now() })
  setInterval(ping, 8000)

  return {
    kind: 'remote',
    others: crowd.members,
    now: () => Date.now() + offset,
    start: () => open(),
    send(type, msg) {
      // Nothing is queued while the line is down: an old punch means nothing later.
      if (room?.connection?.isOpen) room.send(type, msg)
    },
    setLook(l) {
      lookText = l ? JSON.stringify({ e: l.equipped, p: l.proportions, k: l.outfitKey }) : ''
      if (lookText.length > 3500) lookText = JSON.stringify({ e: l.equipped, p: l.proportions })
      if (room?.connection?.isOpen) room.send('look', { look: lookText })
    },
    // Signed in or out while playing: the same room again, under the new account.
    async authChanged() {
      const id = bloxity.authState.user?._id ?? ''
      if (!bloxity.authState.ready || id === account) return
      account = id
      if (!room) return
      const same = { id: room.roomId, endpoint, relay }
      const old = room
      room = null
      status('Loading your progress...')
      crowd.clear()
      await old.leave() // the server stores the guest's progress first
      open(same)
    },
    // For the developer tools
    get room() {
      return room
    },
    look,
  }
}
