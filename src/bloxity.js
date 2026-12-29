// The Bloxity (Legion) SDK facade. Every SDK call goes through here. Nothing here may throw when
// the SDK is missing: a blocked sdk.bloxity.io leaves the game fully playable on the default avatar.
// Docs: https://docs.bloxity.io/#html5
import { GAME_SLUG, GAME_TITLE, SETTINGS, DEV_MODE, coerceSetting } from './config.js'

export function sdk() {
  if (DEV_MODE) return null
  return (typeof window !== 'undefined' && window.Legion && window.Legion.SDK) || null
}
// Runs an SDK call; a missing SDK, a missing method or a throw gives `fallback`.
function call(fn, fallback = null) {
  const SDK = sdk()
  if (!SDK) return fallback
  try {
    const out = fn(SDK)
    return out === undefined ? fallback : out
  } catch (err) {
    console.warn('[bloxity]', err)
    return fallback
  }
}

// --- Environment: told by the platform, never guessed ----------------------------------------------
// The ONLY place Bloxity URLs appear. Production is the fallback when nothing was told.
const PROD = { env: 'prod', apiUrl: 'https://api.bloxity.io', playUrl: 'https://play.bloxity.io', portalUrl: 'https://bloxity.io', staticUrl: 'https://static.bloxity.io' }
export function environment() {
  const told = call((S) => S.environment?.()) ?? (typeof window !== 'undefined' ? window.BLOXITY_ENV : null)
  return told && told.apiUrl ? told : PROD
}

// --- State --------------------------------------------------------------
export const settings = {}
for (const key of Object.keys(SETTINGS)) settings[key] = coerceSetting(key, SETTINGS[key].def)

// `user` is only written from onUserChanged. `ready` flips once auth has settled.
export const authState = { ready: false, user: null, guest: null }
let latestEquipped = null
let latestProportions = null
const unsubscribers = []

// One small event bus for everything the platform tells the game:
// auth, avatar, proportions, setting (key, value), respawn, emote (id | null), chat (message),
// break (true | false).
const bus = new Map()
export function on(event, fn) {
  if (!bus.has(event)) bus.set(event, new Set())
  bus.get(event).add(fn)
  return () => bus.get(event).delete(fn)
}
function emit(event, ...args) {
  for (const fn of bus.get(event) ?? []) {
    try {
      fn(...args)
    } catch (err) {
      console.warn('[bloxity] listener threw', err)
    }
  }
}

// --- Auth ---------------------------------------------------------------
// The SDK fires onUserChanged immediately with a null user, then again once the portal handshake
// answers; a null user only settles auth after a grace period.
const GUEST_SETTLE_MS = 2500
let settleTimer = null
let lastUserId

function onUser() {
  const user = call((S) => S.auth.getUser())
  const id = user?._id ?? null
  if (id !== lastUserId) {
    latestEquipped = null // a different account's equip event must not linger
    latestProportions = null
  }
  lastUserId = id
  if (user || authState.ready) {
    clearTimeout(settleTimer)
    settleTimer = null
    authState.ready = true
  } else settleTimer ??= setTimeout(settle, GUEST_SETTLE_MS)
  authState.user = user
  authState.guest = user ? null : call((S) => S.auth.getGuest?.())
  emit('auth', authState)
}
function settle() {
  settleTimer = null
  if (authState.ready) return
  authState.ready = true
  emit('auth', authState)
}
export const authSettled = () => new Promise((resolve) => {
  if (authState.ready) return resolve()
  const off = on('auth', (s) => {
    if (!s.ready) return
    off()
    resolve()
  })
})
export const getToken = () => call((S) => S.auth.getToken())
export function displayName() {
  const u = authState.user ?? authState.guest
  return u?.displayName || u?.username || u?.name || 'Guest'
}

// --- Init ---------------------------------------------------------------
let initialised = false
export function init() {
  if (initialised) return
  initialised = true
  const SDK = sdk()
  if (!SDK) {
    console.info(DEV_MODE ? '[bloxity] VITE_DEV_MODE=true: skipping the SDK' : '[bloxity] SDK not loaded: playing without it')
    settle()
    return
  }
  try {
    SDK.init({ gameSlug: GAME_SLUG })
  } catch (err) {
    console.warn('[bloxity] init failed; running without the SDK', err)
    settle()
    return
  }
  loadingStep(`Loading ${GAME_TITLE}`)
  // What this game supports. Registered right after init, so the controls are there from the start.
  call((S) => S.game.registerFeature?.('emotes'))
  call((S) => S.game.registerFeature?.('walks'))
  // The server submits the scores; declaring the boards here shows the trophy button.
  call((S) => S.leaderboard?.define?.([
    { id: 'income', label: 'Highest Income', order: 'desc', mode: 'best', format: 'compact', reset: 'weekly' },
    { id: 'power', label: 'Total Power', order: 'desc', mode: 'best', format: 'compact', reset: 'weekly' },
    { id: 'discovered', label: 'Creatures Discovered', order: 'desc', mode: 'best', format: 'number', reset: 'none' },
  ]))
  call((S) => S.ads?.declareScreens?.({ panel: {}, gameplay: {} }))
  const keep = (off) => typeof off === 'function' && unsubscribers.push(off)
  for (const key of Object.keys(SETTINGS)) {
    keep(call((S) => S.settings.listen(key, (raw) => {
      const next = coerceSetting(key, raw)
      if (settings[key] === next) return
      settings[key] = next
      emit('setting', key, next)
    })))
  }
  keep(call((S) => S.auth.onUserChanged(onUser)))
  keep(call((S) => S.avatar.onAvatarChanged((equipped) => {
    // The event payload wins over getEquipped(), which can lag the event.
    if (equipped && typeof equipped === 'object') latestEquipped = equipped
    emit('avatar')
  })))
  keep(call((S) => S.avatar.onProportionsChanged((p) => {
    if (p && typeof p === 'object') latestProportions = p
    emit('proportions')
  })))
  keep(call((S) => S.player.onEvent((event, data) => {
    if (event === 'respawn_request') emit('respawn')
    else if (event === 'play_emote') emit('emote', String(data))
    else if (event === 'stop_emote') emit('emote', null)
  })))
  keep(call((S) => S.chat?.onMessage?.((m) => emit('chat', m))))
  keep(call((S) => S.ads?.onBreakStart?.(() => emit('break', true))))
  keep(call((S) => S.ads?.onBreakEnd?.(() => emit('break', false))))
  setTimeout(settle, GUEST_SETTLE_MS * 2) // whatever happens, boot goes on
}
// Re-sends every setting once the audio and graphics exist.
export function applySettings() {
  for (const key of Object.keys(settings)) emit('setting', key, settings[key])
  call((S) => S.settings.triggerAll?.())
}

export const loadingStep = (text) => call((S) => S.game.loadingStep(text))
let announced = false
// Call once the first playable frame is drawn: the portal takes its loading screen down.
export function notifyFirstFrame() {
  if (announced) return
  announced = true
  call((S) => S.game.loadingEnd())
  call((S) => S.game.gameplayStart())
  screenAds(null)
}
export function teardown() {
  for (const off of unsubscribers.splice(0)) {
    try {
      off()
    } catch {
      // Tearing down anyway.
    }
  }
  call((S) => S.game.gameplayEnd())
}

// --- Avatar ---------------------------------------------------------------------
export const getEquippedAvatar = () => latestEquipped ?? authState.guest?.avatar ?? call((S) => S.avatar.getEquipped())
export function getProportions() {
  const now = call((S) => S.avatar.getProportions())
  return latestProportions ? { ...now, ...latestProportions } : now
}
export const getSkinTextureUrl = () => call((S) => S.avatar.getSkinTextureUrl?.()) || null
export const skinTextureUrlFor = (equipped) => call((S) => S.avatar.getSkinTextureUrlFor?.(equipped)) || null
// Every bone-attached accessory slot, including ones Bloxity adds later.
export const accessorySlots = () => call((S) => S.avatar.getAccessorySlots?.(), []) ?? []
export const accessoryUrls = (field, id) => call((S) => S.avatar.getAccessoryUrls?.(field, id))
export const outfitKey = () => call((S) => S.avatar.getOutfitKey?.()) || ''
export const customCharacterFor = async (equipped) => {
  if (!equipped?.characterId || equipped.characterId === '-1') return null
  try {
    return (await sdk()?.avatar.getCharacterFor?.(equipped)) ?? null
  } catch {
    return null
  }
}
// The platform character kit: dresses a player.glb rig from one outfit key, or null when it is off.
export async function dress(options) {
  try {
    return (await sdk()?.character?.dress?.(options)) ?? null
  } catch {
    return null
  }
}
export async function walkClip(walkId) {
  if (!walkId || walkId === '-1') return null
  try {
    return (await sdk()?.avatar.getWalkById?.(walkId))?.clip ?? null
  } catch {
    return null
  }
}
let emotes = null
export async function emoteClip(id) {
  if (!id) return null
  try {
    emotes ??= fetch(`${environment().apiUrl}/v1/avatar/emotes`).then((r) => r.json()).then((d) => new Map((d.emotes ?? []).map((e) => [String(e.id), e])))
    return (await emotes).get(String(id))?.clip ?? null
  } catch {
    emotes = null
    return null
  }
}

// --- Chat bubbles ------------------------------------------------------------------
export const bubbleText = (m) => call((S) => S.chat.bubbleText(m)) ?? String(m.text ?? '').slice(0, 60)
export const bubbleSeconds = () => call((S) => S.chat.bubbleSeconds) ?? 4

// --- Ads, death screen, videos ---------------------------------------------------------
export const adsAvailable = () => !!call((S) => S.ads?.isAvailable?.(), false)
// 'panel' while a full-screen window is open, otherwise plain gameplay (banners there stay off).
export function screenAds(name) {
  if (!announced) return
  call((S) => S.ads?.screen?.(name ?? 'gameplay', name ? { skip: ['top-right'] } : undefined))
}
// Outside Bloxity the countdown is over at once, so the same code works everywhere.
const freeDeath = { respawn: () => true, onCountdown: (fn) => (fn(0), () => {}) }
export const deathShow = () => call((S) => S.deathScreen?.show?.()) ?? freeDeath
export const deathHide = () => call((S) => S.deathScreen?.hide?.())
const noVideo = { status: 'disabled' }
export const watchRevive = async () => (await call((S) => S.videoRewards?.watchRevive?.())) ?? noVideo
export const watchItem = async (id) => (await call((S) => S.videoRewards?.watchItem?.(id))) ?? noVideo
export const videoConfig = async () => (await call((S) => S.videoRewards?.getConfig?.())) ?? null

// --- Game server ------------------------------------------------------
// The matchmaker picks a pod with room (or wakes one) and the SDK returns its endpoint. Every
// endpoint is pinned to one pod, so net/remote.js builds a new Client per resolve.
export const canResolveServer = () => typeof call((S) => S.net?.resolveEndpoint) === 'function'
export async function resolveServerEndpoint() {
  const { endpoint, roomId, cold } = await sdk().net.resolveEndpoint(GAME_SLUG, authState.user ? { userId: authState.user._id } : undefined)
  return { endpoint, relayRoomId: roomId, cold }
}
// The ?roomId= the page was opened with: an Open Rooms Join button (a bare Colyseus room id) or a
// friend invite (what updateRoom() reported: "<relayRoomId>~<colyseusRoomId>").
export function launchRoomId() {
  try {
    return new URLSearchParams(location.search).get('roomId') || ''
  } catch {
    return ''
  }
}
// Where a launch room lives: { endpoint, roomId, relayRoomId }, or null when it is gone or full.
export async function locateRoom(id) {
  if (!id || !sdk()) return null
  const base = environment().playUrl.replace(/\/$/, '')
  const [relay, roomId] = id.includes('~') ? id.split('~', 2) : ['', id]
  if (relay) return { endpoint: `${base.replace(/^http/i, 'ws')}/v1/ws/${encodeURIComponent(relay)}`, roomId, relayRoomId: relay }
  const res = await fetch(`${base}/v1/dir/${encodeURIComponent(GAME_SLUG)}/list`)
  const rooms = res.ok ? (await res.json())?.rooms ?? [] : []
  const r = rooms.find((x) => x.colyseusRoomId === roomId && !x.locked && x.players < x.maxPlayers)
  return r ? { endpoint: r.joinUrl, roomId: r.colyseusRoomId, relayRoomId: r.relayRoomId } : null
}
// The room this player is in ('' = none), so friend invites land in it.
export const updateRoom = (roomId) => call((S) => S.game.updateRoom?.(roomId))
export const playerJoined = (name) => call((S) => S.game.playerJoined?.(name))
export const playerInRoom = (name) => call((S) => S.game.playerInRoom?.(name))

// --- Portal -----------------------------------------------------------
export const showMenu = () => call((S) => S.portal.showMenu(false)) // no pointer lock to restore
let wasFull = false
export function requestFullscreen(on) {
  if (on === wasFull) return
  wasFull = on
  call((S) => (on ? S.portal.requestFullscreen() : S.portal.exitFullscreen()))
}

// Where Bloxity draws its own controls over the game, as [{ id, left, top, width, height }] in CSS
// px. fn runs now and on every change. Without the SDK it gets the same estimate the SDK starts with.
export function onReservedAreas(fn) {
  const off = call((S) => S.ui?.onReservedAreasChange?.((areas) => fn(Array.isArray(areas) ? areas : [])))
  if (typeof off === 'function') return off
  const update = () => fn(estimatedAreas(window.innerWidth, window.innerHeight))
  window.addEventListener('resize', update)
  update()
  return () => window.removeEventListener('resize', update)
}
function estimatedAreas(w, h) {
  const compact = w < 640 || h <= 500
  const toolbar = 16 + (w < 640 ? 32 : w < 768 ? 40 : 44)
  const chat = compact ? Math.min(w * 0.7, 260) : Math.min(w * 0.8, 360)
  return [
    { id: 'toolbar', left: 0, top: 0, width: Math.min(w, w < 480 ? w : 330), height: toolbar },
    { id: 'chat', left: 0, top: toolbar, width: Math.round(chat + 8), height: compact ? 140 : 180 },
  ]
}
