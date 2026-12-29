// The game's windows: Army, Index, Shop, Upgrades, Tips, Offline earnings and the knockout screen.
// One at a time. They redraw from the profile and only ever ASK the server to change something.
import { ARMY, DRUMS, INDEX_REWARDS, PLOTS, RARITIES, RARITY_ORDER, SHOP, SIZES, SPECIES, SPECIES_IDS, UPGRADES, ZONES, zoneById } from '../shared/balance.js'
import * as R from '../shared/rules.js'
import { audio } from '../audio.js'
import * as bloxity from '../bloxity.js'
import { G, emit, me, on } from '../game/ctx.js'
import { button, clock, esc, h } from './dom.js'
import { ICONS } from './icons.js'
import { portrait } from './portraits.js'

export const CALM_KEY = 'summon-a-pet-army:calm'
let ui = null
let open = null // { name, shade, draw }
export const windowOpen = () => open?.name ?? null
export function installWindows(root) {
  ui = root
  on('profile', (keys) => open?.draw && open.uses.some((k) => k in keys) && open.draw())
}

const ico = (name) => `<span class="ico">${ICONS[name]}</span>`
const price = (n) => `<span class="price ${me.p.coins < n ? 'poor' : ''}">${ico('coin')}${R.fmt(n)}</span>`
const send = (type, msg) => G.link.send(type, msg)

export function closeWindow(silent = false) {
  if (!open) return
  const o = open
  open = null
  o.shade.classList.add('out')
  setTimeout(() => o.shade.remove(), 150)
  if (!silent) audio.ui('close')
  o.onClose?.()
  bloxity.screenAds(null)
  emit('window', null)
}

// Builds the frame; draw(body, foot, head) fills it and runs again when the profile changes.
function show(name, { title = '', small = false, uses = ['coins'], locked = false, onClose = null, ads = true }, draw) {
  closeWindow(true)
  const shade = h('div', 'shade')
  const win = h('div', `win ${small ? 'small' : ''} ${name}`)
  win.setAttribute('role', 'dialog')
  win.setAttribute('aria-label', title || name)
  const head = h('header', '', title ? `<h2 class="out">${title}</h2>` : '')
  const body = h('div', 'sheet')
  const foot = h('div', 'foot')
  win.append(head, body, foot)
  if (!locked) {
    win.append(button('x', ICONS.close, () => closeWindow(), 'Close'))
    shade.addEventListener('pointerdown', (e) => e.target === shade && closeWindow())
  }
  shade.append(win)
  ui.append(shade)
  open = {
    name, shade, uses, onClose,
    draw() {
      const top = body.scrollTop
      draw(body, foot, head)
      foot.classList.toggle('hide', !foot.children.length)
      body.scrollTop = top
    },
  }
  open.draw()
  audio.ui('open')
  if (ads) bloxity.screenAds('panel')
  emit('window', name)
}

// --- Army --------------------------------------------------------------------------------
function petCard(pet, selected, fn) {
  const sp = SPECIES[pet.s]
  const size = SIZES[pet.z]
  const r = RARITIES[sp.rarity]
  const b = button(`pet ${selected ? 'sel' : ''}`, `<div class="pic"><img alt="" src="${portrait(pet.s)}"></div><b class="out">${esc(sp.name)}</b><small class="out" style="color:${size.color}">${size.name}</small><span class="pw out">${ico('paw')}${R.fmt(R.petPower(pet))}</span>`, fn, `${size.name} ${sp.name}`)
  b.style.setProperty('--r', r.color)
  b.style.setProperty('--l', r.light)
  return b
}

let selected = null
let confirmSell = 0
export function openArmy() {
  selected = null
  show('army', { uses: ['coins', 'pets', 'active', 'slots'] }, (body, foot, head) => {
    const p = me.p
    const active = R.activePets(p)
    const stored = R.storedPets(p)
    if (selected && !R.petById(p, selected)) selected = null
    const pick = (pet) => () => {
      selected = selected === pet.id ? null : pet.id
      confirmSell = 0
      audio.ui('click')
      open.draw()
    }
    head.innerHTML = `<div class="stat pow out">${ico('paw')}${R.fmt(R.armyPower(p))}</div><div class="stat out">${ico('coin')}${R.fmt(p.coins)}</div>`
    body.innerHTML = `<h4>ACTIVE &nbsp;${active.length}/${p.slots}</h4><div class="tray a"></div><h4>STORAGE (${stored.length})</h4><div class="tray s"></div>`
    const tray = body.querySelector('.a')
    for (const x of active) tray.append(petCard(x, x.id === selected, pick(x)))
    const canPut = selected && !p.active.includes(selected)
    for (let i = active.length; i < p.slots; i++) {
      if (canPut) tray.append(button('slot put', 'PUT HERE', () => equip()))
      else tray.append(h('div', 'slot', 'EMPTY'))
    }
    const cost = R.slotCost(p)
    if (cost !== null) tray.append(button('slot buy out', `${ico('plus')}NEW SLOT${price(cost)}`, () => send('buySlot'), 'Buy a new slot'))
    const tray2 = body.querySelector('.s')
    for (const x of stored) tray2.append(petCard(x, x.id === selected, pick(x)))
    if (!stored.length) tray2.append(h('div', 'empty', 'Empty'))

    const equip = () => {
      send('equip', { id: selected })
      audio.ui('squeak')
      selected = null
      open.draw()
    }
    foot.innerHTML = ''
    if (selected) {
      const pet = R.petById(p, selected)
      const on = p.active.includes(pet.id)
      if (on) foot.append(button('btn blue', 'UNEQUIP', () => {
        send('unequip', { id: pet.id })
        audio.ui('click')
        selected = null
        open.draw()
      }))
      else if (active.length < p.slots) foot.append(button('btn', 'EQUIP', equip))
      const rare = RARITY_ORDER.indexOf(R.petRarity(pet)) >= 2 || pet.z >= 4
      foot.append(button('btn red', confirmSell === pet.id ? 'REALLY SELL?' : `${ico('coin')}SELL ${R.fmt(R.petPrice(pet))}`, () => {
        if (rare && confirmSell !== pet.id) {
          confirmSell = pet.id
          audio.ui('no')
          open.draw()
          return
        }
        send('sell', { id: pet.id })
        selected = null
      }))
      foot.append(button('btn grey', 'CANCEL', () => {
        selected = null
        confirmSell = 0
        audio.ui('click')
        open.draw()
      }))
    } else if (stored.length) foot.append(button('btn', `${ico('star')}EQUIP BEST`, () => {
      send('equipBest')
      audio.ui('upgrade', { volume: 0.5 })
    }))
  })
}

// --- Index -------------------------------------------------------------------------------------
export function openIndex() {
  const fresh = new Set(Object.keys(me.p.index).filter((k) => me.p.index[k] === 1))
  show('index', { title: 'INDEX', uses: ['index', 'rewards'], onClose: () => send('indexSeen') }, (body) => {
    const p = me.p
    const found = R.foundCount(p)
    const total = SPECIES_IDS.length * SIZES.length
    const next = INDEX_REWARDS[p.rewards]
    body.innerHTML = `<div class="goal"><b>${found}/${total}</b><div class="track"><u style="width:${next ? Math.min(100, (found / next.found) * 100) : 100}%"></u></div><span class="btnp"></span></div>`
    if (next) {
      const ready = found >= next.found
      const b = button(`btn ${ready ? 'gold' : 'grey'}`, `${ico('coin')}${R.fmt(next.coins)} ${ready ? 'CLAIM' : `at ${next.found}`}`, () => send('indexReward'))
      b.disabled = !ready
      body.querySelector('.btnp').append(b)
    }
    for (const zone of ZONES.filter((z) => SPECIES_IDS.some((s) => SPECIES[s].zone === z.id))) {
      body.append(h('h4', '', zone.name.toUpperCase()))
      const grid = h('div', 'grid')
      for (const s of SPECIES_IDS.filter((id) => SPECIES[id].zone === zone.id)) {
        SIZES.forEach((size, z) => {
          const key = `${s}:${z}`
          const has = p.index[key]
          const r = RARITIES[SPECIES[s].rarity]
          const e = h('div', `ix ${has ? '' : 'unknown'}`, `<img alt="" src="${portrait(s)}" style="scale:${0.72 + z * 0.07}"><b>${has ? `${size.name} ${esc(SPECIES[s].name)}` : `${size.name} ???`}</b>${fresh.has(key) ? '<em>NEW</em>' : ''}`)
          e.style.setProperty('--r', r.color)
          e.style.setProperty('--l', r.light)
          grid.append(e)
        })
      }
      body.append(grid)
    }
  })
}

// --- Shop: everything costs Coins ------------------------------------------------------------------
export function openShop() {
  show('shop', { title: 'SHOP', uses: ['coins', 'boosts', 'slots'] }, (body, foot, head) => {
    head.innerHTML = `<h2 class="out">SHOP</h2><div class="stat out">${ico('coin')}${R.fmt(me.p.coins)}</div>`
    body.innerHTML = ''
    const row = (icon, name, what, cost, buy, label = null) => {
      const e = h('div', 'item', `${ico(icon)}<div class="t"><b>${name}</b><small>${what}</small></div>`)
      const b = button(`btn ${cost !== null && me.p.coins >= cost ? 'gold' : 'poor'}`, label ?? `${ico('coin')}${R.fmt(cost)}`, buy)
      if (cost === null) b.disabled = true
      e.append(b)
      body.append(e)
    }
    for (const [k, item] of Object.entries(SHOP)) {
      const left = ((me.p.boosts[k] ?? 0) - G.link.now()) / 1000
      row(item.icon, item.name, `${item.what}, ${item.minutes} min${left > 0 ? ` <b style="display:inline;font-size:1em;color:#2f8f3a">${clock(left)} left</b>` : ''}`, R.shopPrice(me.p, k), () => send('shop', { k }))
    }
    const slot = R.slotCost(me.p)
    row('paw', 'Army Slot', 'One more pet fights beside you', slot, () => send('buySlot'), slot === null ? 'MAX' : null)
    videoRow(body)
  })
}
// Items that cost videos appear only when Bloxity serves ads and the owner has approved them.
function videoRow(body) {
  if (!bloxity.adsAvailable()) return
  bloxity.videoConfig().then((config) => {
    const items = config?.enabled === false ? [] : (config?.items ?? []).filter((i) => i.enabled !== false)
    if (!items.length || open?.name !== 'shop') return
    body.append(h('h4', '', 'FREE FOR VIDEOS'))
    for (const it of items) {
      const have = me.p.video[it.id] ?? 0
      const e = h('div', 'item', `${ico('video')}<div class="t"><b>${esc(it.name)}${it.best ? ' ★ BEST' : ''}</b><small>${esc(it.description)}</small></div>`)
      e.append(button('btn blue', `${ico('video')}${have}/${it.videos}`, async () => {
        const r = await bloxity.watchItem(it.id)
        if (r.status === 'completed' && r.rewardToken) send('videoItem', { id: it.id, rewardToken: r.rewardToken })
        else emit('toast', { text: r.reason === 'cooldown' ? `Next video in ${clock((r.retryAfterMs ?? 0) / 1000)}` : 'No video right now, try again later', bad: true })
      }))
      body.append(e)
    }
  })
}

// --- Upgrades shrine --------------------------------------------------------------------------------
const UP_ICONS = { speed: 'boot', punch: 'fist', crit: 'crit', income: 'coin' }
export function openUpgrades() {
  show('upgrades', { title: 'UPGRADES', uses: ['coins', 'up', 'drum', 'plot'] }, (body, foot, head) => {
    const p = me.p
    head.innerHTML = `<h2 class="out">UPGRADES</h2><div class="stat out">${ico('coin')}${R.fmt(p.coins)}</div>`
    body.innerHTML = ''
    for (const [k, u] of Object.entries(UPGRADES)) {
      const cost = R.upgradeCost(p, k)
      const e = h('div', 'item', `${ico(UP_ICONS[k])}<div class="t"><b>${u.name}</b><small>${u.what}</small><div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < p.up[k] ? 'on' : ''}"></i>`).join('')}</div></div>`)
      const b = button(`btn ${cost !== null && p.coins >= cost ? '' : 'poor'}`, cost === null ? 'MAX' : `${ico('coin')}${R.fmt(cost)}`, () => send('upgrade', { k }))
      b.disabled = cost === null
      e.append(b)
      body.append(e)
    }
  })
}

// --- Drum and plot signs: a clear before / after with one price ------------------------------------------
export function openSign(kind) {
  const list = kind === 'drum' ? DRUMS : PLOTS
  show(kind, { title: kind === 'drum' ? 'DRUM' : 'CAMP', small: true, uses: ['coins', kind] }, (body, foot) => {
    const lv = me.p[kind]
    const next = list[lv + 1]
    const line = (x) => (kind === 'drum' ? `+${R.fmt(x.power)} Power per beat` : `${x.pen} pets live in the pen and always earn`)
    body.innerHTML = `<div class="item">${ico(kind === 'drum' ? 'drum' : 'fence')}<div class="t"><b>${list[lv].name}</b><small>${line(list[lv])}</small></div></div>${next ? `<div class="center" style="font-size:22px">▼</div><div class="item" style="background:#e3f7d3">${ico(kind === 'drum' ? 'drum' : 'fence')}<div class="t"><b>${next.name}</b><small>${line(next)}</small></div></div>` : '<p class="center">This is the best one!</p>'}`
    foot.innerHTML = ''
    if (next) foot.append(button(`btn ${me.p.coins >= next.cost ? 'gold' : 'poor'}`, `${ico('coin')}${R.fmt(next.cost)}`, () => send(kind === 'drum' ? 'upDrum' : 'upPlot')))
  })
}

// --- Tips ----------------------------------------------------------------------------------------------
export function openTips() {
  const rows = [
    ['fist', 'Punch', 'Hold to keep punching. Every third hit is stronger.'],
    ['drum', 'Drum', 'Tap when the ring lights up for +50% Power.'],
    ['fence', 'Pen', 'Stored pets live in your pen and earn Coins all the time. Pets with you earn while you are home.'],
    ['paw', 'Sizes', 'Tiny, Small, Medium, Large, Huge: bigger pets are stronger and earn more.'],
    ['clover', 'Night', 'Rare creatures come out at night.'],
    ['swords', 'Bosses', 'Leave the red circles before they fill. Beating a boss opens the next zone.'],
  ]
  show('tips', { title: 'TIPS' }, (body) => {
    body.innerHTML = rows.map(([i, a, b]) => `<div class="item">${ico(i)}<div class="t"><b>${a}</b><small>${b}</small></div></div>`).join('')
    const still = document.body.classList.contains('calm')
    const e = h('div', 'item', `${ico('sparkle')}<div class="t"><b>Calm effects</b><small>No camera shake, zooms or swinging</small></div>`)
    e.append(button(`btn ${still ? '' : 'grey'}`, still ? 'ON' : 'OFF', () => {
      try {
        localStorage.setItem(CALM_KEY, still ? '0' : '1')
      } catch {
        // Private mode: nothing to remember it with.
      }
      audio.ui('click')
      emit('calm')
      open.draw()
    }))
    body.append(e)
  })
}

// --- While you were away ----------------------------------------------------------------------------------
export function openOffline({ secs, coins }) {
  const t = secs >= 3600 ? `${Math.floor(secs / 3600)} h ${Math.floor((secs % 3600) / 60)} min` : `${Math.max(1, Math.floor(secs / 60))} min`
  show('offline', { title: 'WELCOME BACK', small: true, uses: [], ads: false }, (body, foot) => {
    body.innerHTML = `<div class="center"><p>While you were away for ${t},<br>your pets earned</p><div class="big out">+$${R.fmt(coins)}</div></div>`
    foot.innerHTML = ''
    foot.append(button('btn', 'NICE!', () => {
      closeWindow()
      audio.ui('buy')
      emit('coinFly', {})
    }))
  })
}

// --- Knocked out: Bloxity's countdown runs the Respawn button (section "Death screen") -----------------------
let runRevives = 0 // video revives used since the last normal respawn
let death = null
let deathUi = null
export function openDown() {
  death = bloxity.deathShow()
  drawDown()
}
async function drawDown() {
  show('down', { title: 'KNOCKED OUT', small: true, uses: [], locked: true, ads: false }, (body, foot) => {
    body.innerHTML = '<div class="center"><p>No pets and no Coins were lost.</p></div>'
    foot.innerHTML = ''
    foot.style.justifyContent = 'center'
    const b = button('btn', 'RESPAWN', () => {
      if (!death?.respawn()) return audio.ui('no')
      runRevives = 0
      closeDown()
      send('respawn')
    })
    death?.onCountdown((n) => {
      b.disabled = n > 0
      b.textContent = n > 0 ? String(n) : 'RESPAWN'
    })
    foot.append(b)
    deathUi = { foot }
  })
  if (!bloxity.adsAvailable()) return
  const config = await bloxity.videoConfig()
  const max = config ? config.revive?.perRun ?? 1 : 1
  if (!me.down || open?.name !== 'down' || config?.revive?.enabled === false || runRevives >= max) return
  deathUi.foot.prepend(button('btn blue', `${ico('video')}REVIVE`, async () => {
    // Hidden while the video plays and its token is checked; back only if it did not count.
    closeWindow(true)
    const r = await bloxity.watchRevive()
    if (r.status === 'completed' && r.rewardToken) {
      runRevives++
      send('revive', { rewardToken: r.rewardToken })
      setTimeout(() => me.down && drawDown(), 6000)
    } else if (me.down) {
      drawDown()
      emit('toast', { text: 'No video right now, try again later', bad: true })
    }
  }))
}
export function closeDown() {
  if (death) bloxity.deathHide()
  death = null
  if (open?.name === 'down') closeWindow(true)
}

export const armyIsFull = () => me.p.pets.length >= ARMY.storageMax
export const zoneName = (id) => (id === 'hub' ? 'Home' : zoneById(id)?.name ?? '')
