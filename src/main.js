import { Clock, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three'
import { CAMERA, COARSE_POINTER, JUICE, graphicsPreset } from './config.js'
import { PLOT, WILD, plotToWorld } from './shared/layout.js'
import { BOSS_RULES, DRUMS, PLOTS, RARITIES, SHOP, SPECIES, STARS, TUTORIAL, UPGRADES, bossSpecies, speciesOf, zoneById } from './shared/balance.js'
import { activePets, advice, dayPhase, fmt, grip, fullName, moveSpeed } from './shared/rules.js'
import * as bloxity from './bloxity.js'
import { audio } from './audio.js'
import { inputState, install as installInput, holdCursor, onKey } from './input.js'
import { installTouch } from './touch.js'
import { createPlayerBody, interpolate, placePlayer, player } from './player.js'
import { filming, fovKick, getYaw, setCameraSensitivity, setMotion, setView, shake, skipShot, playShot, update as updateCamera } from './camera.js'
import { colliderCount, initPhysics, stepPhysics } from './physics.js'
import { createLighting } from './lighting.js'
import { createNumbers, createParticles, SPRITE } from './gfx/fx.js'
import { createBatch } from './creatures/batch.js'
import { createZones, preloadZone, zone } from './zones/index.js'
import { createPerf } from './perf.js'
import { G, emit, me, on } from './game/ctx.js'
import { Avatar, localLook } from './game/avatar.js'
import { addWild, clearWild, setWild, updateWild, wild } from './game/wildlife.js'
import { boss, bossAttack, checkEntrance, clearBoss, moveBoss, setBoss, updateBoss } from './game/boss.js'
import { Squad } from './game/pets.js'
import { engagedSpot, onArmy, onHp, onPetHit, onPetHp, onPetLost, onPetSaved, onPunched, petBars, anyFallen, updateRescue, setCombatHooks, updateCombat } from './game/combat.js'
import { cancelSummonShow, onCard, onDefeated, onGone, onReleased, onSummoned, pressCard, summoning, updateCard, updateSummon } from './game/summon.js'
import { atHome, canUpgradeHere, drumAction, drumReady, leaveCamps, onBeat, refreshCamps, updateCamps } from './game/camps.js'
import { updateTutorial } from './game/tutorial.js'
import { guideTo, resetGoals, updateGoals } from './game/goals.js'
import { chest, onChestOpened, setChest, updateTreasure } from './game/treasure.js'
import { strikeFx } from './game/strike.js'
import { hitColor } from './creatures/models.js'
import { connect } from './net/index.js'
import { Crowd } from './game/crowd.js'
import { installLayout } from './ui/layout.js'
import { cover, flyCoins, installHud, pressPrompt, refresh, setPrompt, netMessage, setBossBar, showQuest, showReward, showTitle, showNew, toast, uncover, ui, updateHud } from './ui/hud.js'
import { ICONS } from './ui/icons.js'
import { installPlates, updatePlates, want } from './ui/plates.js'
import { CALM_KEY, closeDown, closeWindow, giftWaits, installWindows, openDown, openOffline, openShop, openSign, openTips, openUpgrades, placeName, restLine, windowOpen, zoneName } from './ui/windows.js'
import { portrait } from './ui/portraits.js'
import { drawPreview } from './ui/preview.js'
import './ui/style.css'

// Boot order: Bloxity SDK -> renderer -> physics -> connect -> the player's zone -> loop.
const bootEl = document.getElementById('boot')
function progress(share, text) {
  bootEl?.style.setProperty('--p', `${Math.round(share * 100)}%`)
  if (bootEl) bootEl.querySelector('small').textContent = text
  bloxity.loadingStep(text)
}

bloxity.init()
progress(0.1, 'Waking up the creatures')

// --- Renderer ---------------------------------------------------------------
let preset = graphicsPreset(bloxity.settings.graphics_quality)
const renderer = new WebGLRenderer({ antialias: preset.antialias, powerPreference: 'high-performance' })
renderer.outputColorSpace = SRGBColorSpace
renderer.toneMapping = NeutralToneMapping
renderer.shadowMap.enabled = preset.shadows
renderer.shadowMap.type = PCFSoftShadowMap
document.body.prepend(renderer.domElement)
const scene = new Scene()
const camera = new PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far)
let autoScale = 1
const perf = createPerf(renderer, {
  setScale(s) {
    autoScale = s
    if (s < 0.8) applyPreset({ ...preset, shadows: false })
    resize()
  },
})
function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.dpr) * autoScale)
  renderer.setSize(window.innerWidth, window.innerHeight)
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)

await initPhysics()
progress(0.3, 'Growing the Meadow')
const lighting = createLighting(scene, renderer, preset)
Object.assign(G, { scene, camera, renderer, lighting, preset, particles: createParticles(scene), numbers: createNumbers(scene), batch: createBatch(scene) })
const zones = (G.zones = createZones(scene, () => preset))
G.particles.setDensity(preset.particles)
resize()

function applyPreset(next) {
  preset = G.preset = next
  renderer.shadowMap.enabled = next.shadows
  lighting.setShadows(next)
  G.particles.setDensity(next.particles)
  zone?.applyPreset(next)
  // Materials must recompile when shadows are switched on or off.
  scene.traverse((o) => o.material && (o.material.needsUpdate = true))
}
bloxity.on('setting', (key, value) => {
  if (key === 'camera_sensitivity') setCameraSensitivity(value)
  else if (key === 'master_volume') audio.setMaster(value / 100)
  else if (key === 'music_volume') audio.setMusic(value / 100)
  else if (key === 'fullscreen') bloxity.requestFullscreen(value)
  else if (key === 'show_fps') perf.show(value || overlay)
  else if (key === 'graphics_quality') {
    autoScale = 1
    applyPreset(graphicsPreset(value))
    resize()
  }
})
const DEV = import.meta.env.DEV
const overlay = DEV && !new URLSearchParams(location.search).has('clean') // development only
perf.show(overlay)

const calm = matchMedia('(prefers-reduced-motion: reduce)')
// Calm effects: the player's own choice (Tips window), otherwise what the system asks for.
function applyMotion() {
  let own = null
  try {
    own = localStorage.getItem(CALM_KEY)
  } catch {
    // Private mode: follow the system.
  }
  const still = own === null ? calm.matches : own === '1'
  setMotion(still ? 0 : 1)
  document.body.classList.toggle('calm', still)
}
applyMotion()
calm.addEventListener('change', applyMotion)
on('calm', applyMotion)

// --- Player, input, interface --------------------------------------------------
installInput(bloxity.showMenu, renderer.domElement)
createPlayerBody()
const avatar = new Avatar(scene)
const squad = new Squad()
const crowd = new Crowd()
installLayout()
installHud({ home: () => travel('hub') })
installWindows(ui)
on('window', (name) => holdCursor('window', !!name))
installPlates(ui)
const touch = installTouch()
audio.setListener(player.renderPosition)
player.onJump = () => audio.play('jump')
player.onLand = () => {
  audio.play('land')
  G.particles.dust(player.position.x, player.position.y, player.position.z, 5)
}
onKey('KeyE', () => pressCard() || pressPrompt())
onKey('KeyR', () => pressPrompt())
setCombatHooks({ avatar: () => avatar.animator, drum: drumAction(() => avatar) })

let dressed = ''
function dress() {
  const look = localLook()
  const key = JSON.stringify(look?.equipped ?? null)
  if (key !== dressed) {
    dressed = key
    avatar.dress(look)
  }
  G.link?.setLook?.(look)
}
bloxity.on('auth', () => {
  me.name = bloxity.displayName()
  dress()
  G.link?.authChanged?.()
})
bloxity.on('avatar', dress)
bloxity.on('proportions', () => {
  avatar.setProportions(bloxity.getProportions())
  G.link?.setLook?.(localLook())
})
bloxity.on('respawn', () => {
  if (!me.p || G.travelling) return
  closeDown()
  G.link.send('respawn')
})
bloxity.on('emote', (id) => {
  if (id && !me.down) avatar.emote(id)
  else if (avatar.animator) avatar.animator.clip = null
  G.link?.send('emote', { id: id ?? '' })
})
bloxity.on('chat', (m) => crowd.say(m, avatar))
bloxity.on('break', (start) => {
  G.paused = start
  holdCursor('ad', start)
  audio.hold('ad', start)
  perf.calm()
})

// --- Travel ------------------------------------------------------------------------
let arriving = null // the server's answer to a travel request
// Asks the server for a trip and shows the place. False when it was refused or could not be loaded.
async function trip(to, by) {
  const answer = new Promise((resolve) => (arriving = resolve))
  G.link.send('travel', by ? { to, by } : { to })
  const d = await Promise.race([answer, new Promise((r) => setTimeout(r, 6000, null))])
  arriving = null
  try {
    if (d) await enter(d)
    return !!d
  } catch (err) {
    console.warn('[travel]', to, err)
    return false
  }
}
async function travel(to, by) {
  if (!me.p || G.travelling || me.down || (to === 'hub' && me.zone === 'hub' && atHome())) return
  if (anyFallen()) {
    if (G.time - padToast > 1.5) toast(NO.fallen, true)
    padToast = G.time
    return
  }
  G.travelling = player.frozen = true
  closeWindow(true)
  setPrompt('')
  audio.play('portal')
  fovKick(JUICE.travelFov)
  await cover(to, zoneName(to))
  if (!(await trip(to, by)) && me.zone !== zone?.id) {
    // The new world could not be fetched (a lost connection): home is always there.
    toast('That world could not be loaded. Check your connection and try again', true)
    while (!(await trip('hub'))) await new Promise((r) => setTimeout(r, 2000))
  }
  uncover()
  G.travelling = false
  player.frozen = me.down
  // Standing on the pad we arrived at must not send us away again.
  padArmed = false
}

// Shows the zone the server put us in. Same zone = only a new place (respawn).
let hubPlot = -1 // the camp the hub on screen was built for
const late = [] // messages about creatures that came while their world was still loading
let loading = false
async function enter(d) {
  cancelSummonShow()
  const fresh = zone?.id !== d.zone || (d.zone === 'hub' && hubPlot !== me.plot)
  me.zone = d.zone
  skipShot()
  resetGoals()
  if (fresh) {
    loading = true
    late.length = 0
    setChest(null)
    leaveCamps()
    clearWild()
    clearBoss()
    lighting.setZone(d.zone)
    try {
      await zones.load(d.zone, { plot: me.plot, zones: me.p.zones, preset: () => preset })
    } finally {
      loading = false
    }
    if (d.zone === 'hub') hubPlot = me.plot
    perf.calm()
    G.batch.makeRoom()
  }
  if (!opening) zone.door?.set(me.p.zones.includes(zone.door.next?.id))
  placePlayer(d.x, d.z, d.yaw)
  setView(d.yaw + Math.PI, d.zone === 'hub' ? 0.42 : CAMERA.startPitch, d.zone === 'hub' ? 16 : CAMERA.distance)
  squad.gather(d.x, d.z, d.yaw)
  if (d.zone === 'hub') refreshCamps(crowd.members)
  else {
    setWild(d.zone, d.wild)
    setBoss(d.boss)
    if (d.chest) setChest(d.chest)
  }
  // What happened meanwhile, in its order.
  for (const [type, data] of late.splice(0)) handlers[type]?.(data)
  G.engaged = null
  refresh()
  emit('zone', d.zone)
  chooseMusic()
  // Compile and upload while the cover still hides it.
  renderer.compile(scene, camera)
  await new Promise((r) => (document.hidden ? setTimeout(r, 30) : requestAnimationFrame(() => requestAnimationFrame(r))))
}

function chooseMusic() {
  if (!me.p) return
  if (boss?.state === 'fight' && Math.hypot(player.renderPosition.x - boss.x, player.renderPosition.z - boss.z) < 45) audio.music(`boss_${boss.zone}`)
  else audio.music(me.zone === 'hub' ? (lighting.night > 0.5 ? 'night' : 'hub') : me.zone)
}

// --- Messages from the server --------------------------------------------------------
const NO = {
  coins: 'Not enough Coins', max: 'Already at the maximum', slots: 'No free slot', full: 'Storage is full: sell a pet first', last: 'You need at least one pet', fallen: 'Save your fallen pet first',
  soon: 'Coming soon', locked: 'Not open yet', world: 'Open the next world to go further', far: '', gone: '', down: '', videoNo: 'The video did not count',
}
// These speak of things that exist only once their world is on screen.
const LATE = new Set(['spawn', 'gone', 'defeated', 'wildHp', 'wildHit', 'petHit', 'boss', 'bossHp', 'bossMove', 'bossAttack', 'card', 'chest'])
const handlers = {
  async welcome(d) {
    Object.assign(me, { id: d.id, plot: d.plot, seed: d.seed, punches: d.punches, p: d.profile, hp: d.hp, down: d.down, knobs: d.knobs })
    applyKnobs()
    avatar.animator.down = me.down
    player.frozen = me.down
    if (me.down) openDown()
    else closeDown()
    netMessage('')
    syncSquad()
    onArmy(d.army ?? [], squad)
    emit('profile', { ...d.profile })
    await enter({ ...d.at, wild: d.wild, boss: d.boss })
    ready()
    if (d.offline || (giftWaits() && !gifted)) openOffline(d.offline) // the only window that opens by itself
    gifted = true
  },
  profile(patch) {
    Object.assign(me.p, patch)
    if ('active' in patch || 'pets' in patch) syncSquad()
    if ('up' in patch) applyKnobs()
    if ('zones' in patch && zone?.door && !zone.door.open && !opening) zone.door.set(patch.zones.includes(zone.door.next?.id))
    if (me.zone === 'hub' && ('active' in patch || 'pets' in patch || 'plot' in patch || 'drum' in patch)) refreshCamps(crowd.members)
    emit('profile', patch)
  },
  knobs(k) {
    me.knobs = k
    applyKnobs()
  },
  arrived(d) {
    if (arriving) arriving(d)
    else enter(d)
  },
  correct(d) {
    if (d.zone === me.zone && !G.travelling) placePlayer(d.x, d.z, player.facing, { turnCamera: false, isHome: false })
  },
  punched(d) {
    onPunched(d)
    // Far too weak for this boss: say at once what would help.
    if (d.i === 'boss' && grip(me.p, me.zone) < 0.6 && G.time > weakAt) {
      weakAt = G.time + 25
      toast(advice(me.p, me.zone), true)
    }
  },
  defeated: onDefeated,
  summoned: (d) => onSummoned(d, squad),
  released: onReleased,
  gone: onGone,
  spawn(d) {
    if (me.zone === 'hub') return
    addWild(me.zone, d)
    const r = RARITIES[SPECIES[d.s].rarity]
    if (d.loud) {
      showTitle(`${r.name} spawn!`, { small: true, cls: `loud r-${SPECIES[d.s].rarity}` })
      audio.play('isnew', { vary: 0, pitch: 0.8 })
    } else if (d.g) {
      toast(`A golden ${SPECIES[d.s].name} appeared!`)
      audio.play('isnew', { vary: 0, pitch: 1.2 })
    }
  },
  card: (d) => onCard(d, me.zone),
  // A beaten boss whose winner walked away came along by itself.
  joined(d) {
    toast(`${SPECIES[d.pet.s].name} joined your army!`)
    if (d.isNew) showNew(d.pet)
  },
  chest: setChest,
  chestOpened: onChestOpened,
  place(d) {
    showQuest({ head: 'DISCOVERED!', text: placeName(d.zone, d.i), coins: d.coins })
    audio.play('discover', { vary: 0 })
  },
  questDone(d) {
    showQuest({ ...d, head: d.daily ? 'DAILY QUEST DONE' : d.bounty ? 'BOUNTY DONE' : `QUEST ${d.n}/${d.of} DONE` })
    audio.play('quest', { vary: 0 })
    emit('coinFly')
  },
  level(d) {
    const pet = squad.list.find((q) => q.key === d.id)
    if (!pet || d.n % 1) return
    pet.view.happy = 0.8
    pet.view.squashV = 5
    G.numbers.show(`Lv ${d.n}`, pet.x, pet.top + 0.7, pet.zz, '#8bf07c', 1.05, 1.3)
    G.particles.sparkleUp(pet.x, 0.4, pet.zz, 1, '#8bf07c')
    audio.play('levelup', { x: pet.x, z: pet.zz, gap: 0.3 })
  },
  worldDone(d) {
    audio.play('victory', { vary: 0 })
    audio.duck(3, 0.15)
    showReward(`${zoneById(d.zone).name} complete!`, '+10% income for good and a Mystery Soul')
  },
  soulOpened(d) {
    closeWindow(true)
    showNew(d.pet, d.isNew)
    audio.play('summon', { vary: 0 })
    toast(d.active ? `${fullName(d.pet)} joined you!` : 'Your army is full: sent to Storage')
  },
  gifted(d) {
    audio.play('quest', { vary: 0 })
    showQuest({ head: 'DAILY GIFT', text: d.boost ? `${SHOP[d.boost].name} for ${d.minutes} minutes` : 'Come back tomorrow for the next one', coins: d.coins, power: d.power, souls: d.souls })
    emit('coinFly')
  },
  bossRests() {
    toast('The boss catches its breath and recovers!', true)
    setTimeout(() => toast(advice(me.p, me.zone)), 1800)
  },
  wildHit(d) {
    const w = wild.get(d.i)
    if (!w) return
    w.angry = true
    w.view.attack(2.6)
    // It strikes its player or one of the pets around it.
    const pet = d.pet && squad.list.find((q) => q.key === d.pet)
    const p = pet ? { x: pet.x, y: pet.view.height * 0.5 - 1.1, z: pet.zz } : player.renderPosition
    setTimeout(() => w.view.model && strikeFx(w.def.atk, w.x, w.view.y + w.view.height * 0.6, w.zz, p.x, p.y + 1.1, p.z, hitColor(w.s), w.size.scale, 1), 170)
  },
  wildHp(d) {
    const w = wild.get(d.i)
    if (!w) return
    w.hp = w.real = d.hp
    if (d.calm) w.angry = false
  },
  petHit: (d) => onPetHit(d, squad),
  petHp: (d) => onPetHp(d, squad),
  petSaved: (d) => onPetSaved(d, squad),
  petLost: (d) => onPetLost(d, squad),
  army: (d) => onArmy(d, squad),
  hp: onHp,
  down() {
    me.down = true
    player.frozen = true
    avatar.animator.down = true
    closeWindow(true)
    audio.play('down')
    audio.duck(2.5, 0.2)
    setTimeout(() => me.down && openDown(), 900)
  },
  up(d) {
    me.down = false
    player.frozen = G.travelling
    avatar.animator.down = false
    closeDown()
    onHp(d)
    if (d.revived) {
      audio.play('summon')
      G.particles.burst(player.position.x, 1, player.position.z, ['#8bf07c', '#ffffff'], 20, 7)
    }
  },
  boss: (d) => d.zone === me.zone && setBoss(d),
  bossHp(d) {
    if (!boss) return
    boss.hp = d.by === me.id ? Math.min(boss.hp, Math.max(0.001, d.hp)) : d.hp
    if (d.by === me.id) boss.share = d.share
    // Its last quarter: fetch what is behind the door while there is time.
    if (boss.hp < boss.max * 0.3 && zone.door?.next && !zone.door.soon) preloadZone(zone.door.next.id)
  },
  bossMove: moveBoss,
  bossAttack,
  bossWin(d) {
    audio.play('victory', { vary: 0 })
    audio.duck(3.5, 0.1)
    if (!d.real) {
      showReward(`+$${fmt(d.coins)}`, `Your share was ${Math.floor(d.share * 100)}%. Your door needs ${BOSS_RULES.minShare * 100}%`)
      return
    }
    showReward(`+$${fmt(d.coins)}`, d.first ? 'Boss beaten!' : `Beaten in ${Math.floor(d.secs / 60)}:${String(d.secs % 60).padStart(2, '0')}`)
    flyCoins(window.innerWidth / 2, window.innerHeight * 0.4, 14)
    STARS.list.forEach((q, i) => d.stars & (1 << i) && setTimeout(() => {
      showQuest({ head: `★ ${q.name.toUpperCase()}`, text: q.what, coins: d.bonus / (((d.stars & 1) + ((d.stars >> 1) & 1) + ((d.stars >> 2) & 1)) || 1) })
      audio.play('quest', { vary: 0, pitch: 1 + i * 0.12 })
    }, 1500 + i * 500))
    if (d.unlocked && zone?.door) openDoor(d.unlocked)
  },
  beat: onBeat,
  sold(d) {
    audio.ui('buy')
    toast(`Sold for $${fmt(d.coins)}`)
  },
  coins(d) {
    audio.ui('buy')
    toast(d.why === 'full' ? `Storage is full: the boss was sold for $${fmt(d.coins)}` : `+$${fmt(d.coins)}`)
    emit('coinFly')
  },
  bought(d) {
    audio.ui('buy')
    const p = me.p
    const text = { slot: 'New army slot!', drum: `${DRUMS[p.drum].name}!`, plot: `${PLOTS[p.plot].name}!`, upgrade: UPGRADES[d.k]?.name, boost: SHOP[d.k]?.name, video: d.name }[d.what]
    if (text) toast(text)
    if (d.what === 'drum' || d.what === 'plot') {
      closeWindow(true)
      audio.play('upgrade', { vary: 0 })
      audio.duck(1.5)
      shake(0.2)
      const at = plotToWorld(me.plot, d.what === 'drum' ? PLOT.drum.x : 0, d.what === 'drum' ? PLOT.drum.z : -6)
      G.particles.burst(at.x, 2, at.z, ['#ffd84a', '#ffffff', '#ff9b2f'], 50, 12)
    }
  },
  no(d) {
    const text = NO[d.why]
    if (text) toast(text, true)
    audio.ui('no')
    if (d.type === 'travel') arriving?.(null)
  },
  board: (d) => {
    board = d.rows
    zone?.board?.set(board)
  },
}
let weakAt = 0
// The door opens right after the fall: a glance at it, then on with the game.
let opening = false
function openDoor(id) {
  opening = true
  const door = zone.door
  setTimeout(() => {
    opening = false
    if (zone?.door !== door) return
    door.set(true, true)
    const a = door.at
    playShot(1.9, (k, eye, look) => {
      const p = player.renderPosition
      const d = Math.hypot(p.x - a.x, p.z - a.z) || 1
      const far = 24 - k * 4
      eye.x = a.x + ((p.x - a.x) / d) * far * 0.6
      eye.z = a.z + 20 + far * 0.3
      eye.y = 5.5 + k * 2
      look.x = a.x
      look.y = 7
      look.z = a.z
    })
    setTimeout(() => showTitle(`${zoneById(id).name} is open!`, { small: true }), 2300)
  }, 2700)
}
// The first visit home after a boss fell: the new world's pad lights up, once.
function checkPortals() {
  if (me.zone !== 'hub' || zone?.id !== 'hub' || G.travelling || filming() || windowOpen()) return
  const id = me.p.zones.find((z) => !me.p.portals.includes(z) && !zoneById(z).soon)
  if (!id) return
  me.p.portals.push(id)
  G.link.send('portal', { zone: id })
  const a = zone.unlockAt(id)
  const color = zoneById(id).color
  playShot(2.4, (k, eye, look) => {
    eye.x = a.x * 0.35 + Math.sin(k * 0.8) * 3
    eye.z = a.z * 0.35
    eye.y = 9 - k * 2
    look.x = a.x
    look.y = 2.5
    look.z = a.z
    if (k > 0.25 && k < 0.8) for (let i = 0; i < 2; i++) G.particles.spawn(a.x + (Math.random() - 0.5) * 5, 0.4, a.z + (Math.random() - 0.5) * 5, 0, 9 + Math.random() * 6, 0, 0.9, 1.6, 0.8, i ? '#ffffff' : color, SPRITE.streak, 0.9)
  })
  setTimeout(() => {
    audio.play('portal')
    audio.play('upgrade', { vary: 0 })
    G.particles.burst(a.x, 1.5, a.z, [color, '#ffffff', '#ffe27a'], 50, 13)
    shake(0.2)
    showTitle(`${zoneById(id).name} portal open!`, { small: true })
  }, 600)
}
let board = []
on('bossTitle', (d) => showTitle(d.name, { small: d.short, sub: d.short ? '' : `Boss of ${zoneById(me.zone)?.name ?? ''}` }))
on('bossStrong', () => showTitle('It is furious!', { small: true, cls: 'angry' }))
on('guide', guideTo)
// A tap or key skips the short films.
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => filming() && skipShot(), { capture: true, passive: true })
on('zone', (z) => z === 'hub' && zone.board?.set(board.length ? board : [{ name: me.name, value: 0 }]))

function syncSquad() {
  let pets = activePets(me.p)
  // A pet that is being summoned joins when its light bursts.
  if (summoning()) pets = pets.filter((p) => squad.list.some((q) => q.key === p.id) || p.id !== me.p.nextPet - 1)
  squad.set(pets, player.renderPosition.x, player.renderPosition.z)
}
function applyKnobs() {
  player.speed = moveSpeed(me.p) * (me.knobs.moveSpeed ?? 1)
  player.jump = me.knobs.jumpPower ?? 1
  player.gravity = me.knobs.gravity ?? 1
}

let started = false
let gifted = false // the gift is offered once per visit
function ready() {
  if (started) return
  started = true
  bootEl?.classList.add('gone')
  setTimeout(() => bootEl?.remove(), 400)
  bloxity.applySettings()
  requestAnimationFrame(() => bloxity.notifyFirstFrame())
  // Pictures for the windows, one at a time while playing, so the first window opens at once.
  const ids = me.p.zones.flatMap(speciesOf)
  const next = () => {
    if (!ids.length) return
    if (!G.travelling) portrait(ids.shift())
    setTimeout(next, 500)
  }
  setTimeout(next, 2500)
}

// --- Pads, circles and signs the player stands on -------------------------------------------
let padArmed = false
let circle = null
const OPEN = { upgrades: openUpgrades, shop: openShop, tips: openTips }
let padToast = 0
function checkGround() {
  const p = player.renderPosition
  if (zone?.id !== me.zone || G.travelling || me.down) return
  const pad = zone.pads.find((a) => Math.hypot(a.x - p.x, a.z - p.z) < a.r)
  // The door in the cliff: through when it is open, a hint when it is not.
  const door = zone.door
  if (door && Math.abs(p.x - door.at.x) < 5 && p.z < door.at.z + 2.6) {
    if (door.open && !door.moving) return void travel(door.next.id, 'door')
    if (!door.open && G.time - padToast > 6) {
      padToast = G.time
      audio.ui('no')
      toast(door.soon ? 'What lies beyond is coming soon' : `Beat ${boss?.def.name ?? 'the boss'} to open this door`, true)
    }
  }
  if (!pad) padArmed = true
  else if (padArmed) {
    padArmed = false
    const text = pad.to === 'hub' ? '' : zone.lockedText?.(pad.to, me.p.zones)
    if (text) {
      if (G.time - padToast > 1) toast(text, true)
      padToast = G.time
      audio.ui('no')
    } else travel(pad.to, pad.by)
  }
  if (me.zone !== 'hub') return
  const c = zone.triggers.find((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r)
  if (c !== circle) {
    // Leaving the circle closes its window, stepping in opens it.
    if (circle && windowOpen() === circle.id) closeWindow()
    circle = c
    if (c) OPEN[c.id]()
  }
  if (!windowOpen() && me.p.tut >= 6 && canUpgradeHere(PLOT.drumSign)) setPrompt('drum', `<span class="ico">${ICONS.drum}</span>UPGRADE DRUM`, () => openSign('drum'))
  else if (!windowOpen() && me.p.tut >= 6 && canUpgradeHere(PLOT.plotSign)) setPrompt('plot', `<span class="ico">${ICONS.fence}</span>UPGRADE CAMP`, () => openSign('plot'))
  else setPrompt('')
}

// --- Loop -------------------------------------------------------------------
const clock = new Clock()
let stepIn = 0
let slow = 0
let restAt = 40 * 60 // s of play after which a calm moment at home mentions a break
let icon = ''
let pointed = ''
// An error in one frame must not stop the game, and nothing is drawn while the graphics chip is away
// (a phone that was asleep); three.js uploads everything again when it is back.
const gl = renderer.getContext()
renderer.domElement.addEventListener('webglcontextrestored', () => {
  scene.traverse((o) => o.material && (o.material.needsUpdate = true))
  perf.calm()
})
let frameErrors = 0
renderer.setAnimationLoop(() => {
  if (gl.isContextLost()) return void clock.getDelta()
  try {
    frame()
  } catch (err) {
    if (!gl.isContextLost() && frameErrors++ < 20) console.error('[frame]', err)
  }
})
function frame() {
  const real = clock.getDelta()
  const dt = Math.min(real, 0.1)
  if (!me.p || !zone) return
  if (G.paused) return
  const began = performance.now()
  G.time += dt
  stepPhysics(dt)
  interpolate()
  const p = player.renderPosition
  const speed = Math.hypot(player.velocity.x, player.velocity.z)

  // A hit holds its breath: creatures almost stop for a few hundredths of a second.
  G.hitStop -= dt
  // And a boss falls in slow motion.
  G.slow -= dt
  const act = G.hitStop > 0 ? dt * 0.08 : G.slow > 0 ? dt * 0.3 : dt

  const target = updateCombat(dt)
  avatar.update(act, p.x, p.y, p.z, player.facing, player.grounded, speed, player.velocity.y)
  updateWild(act)
  updateBoss(act, dt)
  me.home = atHome()
  squad.update(act, p.x, p.z, player.facing, speed, engagedSpot(), me.home ? me.plot : -1)
  crowd.update(dt)
  updateCamps(dt, squad, want)
  updateSummon(dt)
  updateTreasure(dt)
  zone.update?.(dt, G.link.now())
  zone.door?.update(dt)

  // Footsteps, dust and drifting motes
  if (player.grounded && speed > 3 && (stepIn -= dt * speed) < 0) {
    stepIn = 3.6
    audio.play('step', { vary: 0.2 })
    if (preset.detail > 0.5) G.particles.spawn(p.x, p.y + 0.1, p.z, 0, 0.6, 0, 0.4, 0.3, 0.8, '#f2ecd2', SPRITE.puff)
  }
  weather(dt, p)

  updateCamera(camera, dt)
  lighting.update(dt, p)
  G.particles.update(dt)
  G.numbers.update(dt)
  G.batch.flush()

  for (const w of wild.values()) {
    if (w.state === 'wild' && w.leaving <= 0) want('wild', w, w.x, w.top + 0.25, w.zz, 34)
  }
  updateRescue(dt)
  petBars(squad, want)
  crowd.plates(want)
  touch.setReady(target === 'drum' ? drumReady() : 1)
  updatePlates()
  updateCard()
  updateHud(dt)
  checkGround()
  if ((slow -= dt) < 0) {
    slow = 0.2
    updateTutorial()
    updateGoals(giftWaits())
    checkEntrance()
    checkPortals()
    const near = boss && Math.hypot(p.x - boss.x, p.z - boss.z) < 46
    setBossBar(near ? boss : null, zone.door)
    chooseMusic()
    // New players keep the bright day of the first minutes.
    lighting.setNight(me.p.tut >= 6 && (me.knobs.timeOfDay === 'night' || dayPhase(G.link.now()).night))
    if (G.time > restAt && me.home && !windowOpen() && me.p.tut >= TUTORIAL.done) {
      restAt = G.time + 60 * 60
      toast(restLine())
    }
    const next = target === 'drum' ? 'drum' : 'fist'
    if (next !== icon) touch.setAction((icon = next))
    const cur = target && !touchVisibleNow() ? 'pointer' : ''
    if (cur !== pointed) renderer.domElement.style.cursor = pointed = cur
  }
  audio.ambience(dt, lighting.night > 0.5, me.zone)
  G.link.pose?.(p, player.facing, speed, me.zone)
  drawPreview(dt)
  renderer.render(scene, camera)
  perf.frame(real * 1000, performance.now() - began)
}
const touchVisibleNow = () => COARSE_POINTER

let moteIn = 0
const WEATHER = { snow: ['#ffffff', SPRITE.flake, -1.6], leaves: ['#e89a3c', SPRITE.leaf, -1.3], confetti: ['#ff7ab0', SPRITE.brick, -1.8], petals: ['#ffc2dc', SPRITE.leaf, -1], embers: ['#ff9a3c', SPRITE.dot, 1.2] }
const MIX = ['#ff7ab0', '#ffd84a', '#7ce8ff', '#8bf07c']
function weather(dt, p) {
  if ((moteIn -= dt) > 0) return
  moteIn = 0.16 / Math.max(0.3, preset.particles)
  const a = Math.random() * 6.28
  const r = 3 + Math.random() * 16
  const x = p.x + Math.sin(a) * r
  const z = p.z + Math.cos(a) * r
  const w = WEATHER[me.knobs.weather]
  if (w) {
    moteIn /= 4
    G.particles.spawn(x, w[2] > 0 ? 0.3 : 9 + Math.random() * 4, z, Math.random() - 0.5, w[2] * (1 + Math.random()), Math.random() - 0.5, 5, 0.22, 0.22, me.knobs.weather === 'confetti' ? MIX[Math.floor(Math.random() * 4)] : w[0], w[1], me.knobs.weather === 'embers' ? 0.8 : 0, 0, 0, 1.5)
  } else if (lighting.night > 0.5 && (me.zone === 'hub' || me.zone === 'meadow')) G.particles.spawn(x, 0.6 + Math.random() * 2.4, z, Math.random() - 0.5, 0.2, Math.random() - 0.5, 3, 0.16, 0.2, '#d8ff7a', SPRITE.dot, 0.9) // fireflies
  else if (zone.air) zone.air(G.particles, x, z, SPRITE)
  else G.particles.spawn(x, 0.4 + Math.random() * 4, z, 0.3, 0.12, 0.2, 4, 0.09, 0.12, zone.motes ?? '#ffffff', SPRITE.dot, 0.5)
  if (zone.torches) for (const t of zone.torches) if (Math.hypot(t.x - p.x, t.z - p.z) < 40) G.particles.spawn(t.x, t.y, t.z, (Math.random() - 0.5) * 0.5, 1.6, (Math.random() - 0.5) * 0.5, 0.5, 0.6, 0.1, '#ff9a2e', SPRITE.dot, 0.8)
}

// --- Connect -----------------------------------------------------------------------
progress(0.55, 'Finding a camp for you')
G.link = await connect({
  onMessage(type, data) {
    if (loading && LATE.has(type)) late.push([type, data])
    else handlers[type]?.(data)
  },
  crowd,
  look: localLook,
  status: netMessage,
  toast,
})
crowd.onCamps = () => refreshCamps(crowd.members)
dressed = ''
dress()
G.link.start()
window.addEventListener('beforeunload', bloxity.teardown)

if (DEV) {
  window.__game = {
    G, me, player, scene, renderer, camera, wild, squad, crowd, audio, perf, setView, inputState, lighting, SPECIES, WILD,
    // Moves the player at once; offline the rules are told too, so they do not put us back.
    place(x, z, yaw) {
      placePlayer(x, z, yaw)
      const s = G.link.world?.players.get('local')
      if (s) Object.assign(s, { x, z })
    },
    travel,
    get boss() {
      return boss
    },
    get zone() {
      return zone
    },
    get chest() {
      return chest
    },
    bossSpecies, chooseMusic,
    view: getYaw,
    colliders: colliderCount,
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ...renderer.info.memory, programs: renderer.info.programs.length }),
  }
}
