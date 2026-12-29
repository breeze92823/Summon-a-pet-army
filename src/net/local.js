// Plays without a server: the same GameWorld the server runs, in this page, for one player. Used
// when Bloxity's matchmaker is not there (its SDK is blocked, or the game is opened on its own).
// The save stays on this device under its own key and is never sent to a server.
import { GameWorld } from '../shared/world.js'
import { loadProfile } from '../shared/rules.js'

const KEY = 'summon-a-pet-army:offline-save'

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function createLocalLink(name) {
  let deliver = () => {}
  let session = null
  const world = new GameWorld((id, type, data, zone) => {
    if (id === null && session?.zone !== zone) return
    // Copied, as it would be on the wire, so the page can never change the rules' own objects.
    const copy = structuredClone(data)
    queueMicrotask(() => deliver(type, copy))
  })
  const save = () => {
    if (!session) return
    try {
      localStorage.setItem(KEY, JSON.stringify(session.p))
    } catch {
      // Private mode or a full disk: this visit still plays.
    }
  }
  return {
    kind: 'local',
    others: null, // nobody else here
    world, // for the developer tools
    now: () => Date.now(),
    onMessage: (fn) => (deliver = fn),
    start() {
      session = world.join('local', name, loadProfile(read()))
      setInterval(() => world.tick(), 100)
      setInterval(save, 5000)
      window.addEventListener('pagehide', save)
      document.addEventListener('visibilitychange', () => document.hidden && save())
    },
    send: (type, msg) => world.handle('local', type, msg),
    setName(n) {
      session && (session.name = n)
    },
  }
}
