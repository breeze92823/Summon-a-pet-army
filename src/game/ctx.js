// What the game modules share. main.js fills G once at boot; `me` mirrors the server's view of the
// local player and is only written from server messages (link.on) and small visual predictions.
export const G = {
  scene: null, camera: null, renderer: null, lighting: null, zones: null,
  particles: null, numbers: null, batch: null, link: null, preset: null,
  time: 0, // s since boot
  hitStop: 0, // s the action still holds its breath
  slow: 0, // s of slow motion left (a boss falls)
  paused: false, // an ad is playing
  travelling: false,
  engaged: null, // { x, z, r } the pets fight around, or null
  engagedUntil: 0,
}

export const me = {
  id: '', name: 'Player', plot: 0, zone: 'meadow',
  p: null, // the saved profile (shared/rules.js)
  hp: 100, down: false, seed: 1, punches: 0,
  army: new Map(), // pet id -> { hp, max, rest, fall, x, z, at, save } of the own pets that are not at full health
  knobs: {},
  home: false, // standing in the own plot
}

const listeners = new Map()
// Events inside the client: 'profile' (changed keys), 'zone', 'hp', 'summoned', ...
export function on(type, fn) {
  if (!listeners.has(type)) listeners.set(type, new Set())
  listeners.get(type).add(fn)
  return () => listeners.get(type).delete(fn)
}
export function emit(type, data) {
  for (const fn of listeners.get(type) ?? []) fn(data)
}
