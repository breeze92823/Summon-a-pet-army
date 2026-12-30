// The game's windows: Army, Index, Shop, Upgrades, Tips, Offline earnings and the knockout screen.
// One at a time. They redraw from the profile and only ever ASK the server to change something.
import { ARMY, BOUNTY, DAILY, DRUM, DRUMS, GIFTS, LOCKED_ZONES, PET, PLOTS, QUESTS, RARITIES, RARITY_ORDER, SHOP, SIZES, SPECIES, SPECIES_IDS, STARS, UPGRADES, WORLD_REWARD, ZONES, bossSpecies, speciesOf, zoneById } from '../shared/balance.js'
import { WILD } from '../shared/layout.js'
import * as R from '../shared/rules.js'
import { audio } from '../audio.js'
import * as bloxity from '../bloxity.js'
import { G, emit, me, on } from '../game/ctx.js'
import { petFall, petRest, petShare } from '../game/pets.js'
import { button, clock, esc, h } from './dom.js'
import { ICONS } from './icons.js'
import { layout } from './layout.js'
import { pic, thing } from './portraits.js'
import { buildDrum, buildPlot } from '../zones/plot.js'
import { hidePreview, showPreview } from './preview.js'

export const CALM_KEY = 'summon-a-pet-army:calm'
let ui = null
let open = null // { name, shade, draw }
export const windowOpen = () => open?.name ?? null
export function installWindows(root) {
  ui = root
  on('army', () => open?.name === 'army' && armyHealth(open.shade))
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
  const b = button(`pet r-${sp.rarity} ${selected ? 'sel' : ''}`, `<div class="pic">${pic(pet.s, pet.g)}</div><i class="hpb"><u></u></i><i class="zz out"></i><i class="lv out">Lv ${R.petLevel(pet)}</i><b class="out">${esc(sp.name.replace(/^The |,.*$/g, ''))}</b><small class="out" style="color:${pet.g ? '#ffe27a' : size.color}">${R.petTitle(pet)}</small><span class="pw out">${ico('paw')}${R.fmt(R.petPower(pet))}</span>`, fn, `${size.name} ${sp.name}`)
  b.style.setProperty('--r', r.color)
  b.style.setProperty('--l', r.light)
  b.dataset.pet = pet.id
  return b
}
// Health bars and rest times on the cards, without drawing the window again.
function armyHealth(root) {
  for (const b of root.querySelectorAll('[data-pet]')) {
    const id = +b.dataset.pet
    const hp = petShare(id)
    const rest = petRest(id)
    b.classList.toggle('rest', rest > 0)
    b.querySelector('.zz').textContent = petFall(id) ? 'FALLEN' : rest ? `REST ${clock(rest)}` : ''
    const wake = root.querySelector('.wake')
    if (wake && +wake.dataset.wake === id) {
      if (rest) wake.lastElementChild.lastChild.textContent = R.fmt(R.wakePrice(me.p, rest))
      else wake.remove()
    }
    const bar = b.querySelector('.hpb')
    bar.className = `hpb ${hp <= 0.25 ? 'low' : hp <= 0.55 ? 'mid' : ''}`
    bar.firstChild.style.transform = `scaleX(${hp.toFixed(3)})`
  }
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
    if (cost !== null) tray.append(button('slot buy out', R.capped(p, 'slot') ? `${ico('lock')}NEXT WORLD` : `${ico('plus')}NEW SLOT${price(cost)}`, () => send('buySlot'), 'Buy a new slot'))
    const tray2 = body.querySelector('.s')
    for (const x of stored) tray2.append(petCard(x, x.id === selected, pick(x)))
    if (!stored.length) tray2.append(h('div', 'empty', 'Empty'))
    armyHealth(body)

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
      if (petRest(pet.id)) {
        const wake = button('btn wake', `WAKE ${price(R.wakePrice(me.p, petRest(pet.id)))}`, () => {
          audio.ui('click')
          send('wake', { id: pet.id })
        })
        wake.dataset.wake = pet.id
        foot.append(wake)
      }
      const rare = RARITY_ORDER.indexOf(R.petRarity(pet)) >= 2 || pet.z >= 4 || pet.g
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
// Left the worlds, in the middle the eight of one world, right the chosen creature in 3D. On phones the
// worlds become a strip and the details a sheet that slides up.
let indexZone = null
let indexPick = null
let indexTab = 'zones'
export function openIndex(at = null) {
  const fresh = new Set(Object.keys(me.p.index).filter((k) => me.p.index[k] === 1))
  if (typeof at === 'string') indexZone = at
  indexZone ??= me.zone === 'hub' ? R.topZone(me.p).id : me.zone
  indexPick = null
  let sheet = false // phones: the details are up
  const world = (z) => {
    const n = R.worldFound(me.p, z.id)
    const open = me.p.zones.includes(z.id)
    const b = button(`wz ${z.id === indexZone ? 'on' : ''} ${open ? '' : 'far'}`, `${ico(z.icon)}<span><small class="out">ZONE ${z.n}</small><b class="out">${z.name.toUpperCase()}</b><i><u style="width:${n * 12.5}%"></u></i></span><em class="out">${n}/8</em>${R.canClaimWorld(me.p, z.id) ? '<strong class="out">!</strong>' : ''}`, () => {
      indexZone = z.id
      indexPick = null
      sheet = false
      audio.ui('click')
      open_.draw()
    }, z.name)
    b.style.setProperty('--z', z.color)
    return b
  }
  const card = (id) => {
    const sp = SPECIES[id]
    const r = RARITIES[sp.rarity]
    const has = me.p.index[id]
    const b = button(`cr r-${sp.rarity} ${has ? '' : 'unknown'} ${id === indexPick ? 'on' : ''}`, `<div class="pic">${pic(id)}${has ? '' : '<q class="out">?</q>'}</div><b class="out">${has ? esc(sp.name.replace(/,.*$/, '')) : '???'}</b><small class="out">${r.name}</small>${fresh.has(id) ? '<em class="out">NEW!</em>' : ''}`, () => {
      indexPick = id
      sheet = true
      audio.ui('click')
      open_.draw()
    }, has ? sp.name : 'Unknown creature')
    b.style.setProperty('--r', r.color)
    b.style.setProperty('--l', r.light)
    b.style.setProperty('--d', r.dark)
    return b
  }
  function detail(box) {
    const id = indexPick
    const sp = SPECIES[id]
    const r = RARITIES[sp.rarity]
    const has = me.p.index[id]
    const bits = me.p.sizes[id] ?? 0
    const stars = me.p.stars[sp.zone] ?? 0
    box.className = `detail r-${sp.rarity} ${has ? '' : 'unknown'} ${sheet ? 'up' : ''}`
    box.style.setProperty('--r', r.color)
    box.style.setProperty('--l', r.light)
    box.style.setProperty('--d', r.dark)
    const best = { s: id, z: 2, x: 0 }
    box.innerHTML = `<div class="stage"><canvas width="320" height="320" data-bg="${has ? r.light : '#8fa4b8'}"></canvas>${has ? '' : '<q class="out">?</q>'}</div><div class="info"><h3 class="out">${has ? esc(sp.name) : '???'}</h3><span class="rar out">${r.name}</span><div class="nums"><span class="out">${ico('coin')}${has ? `${R.fmt(R.petIncome(best))}/s` : '???'}</span><span class="out pw">${ico('paw')}${has ? R.fmt(R.petPower(best)) : '???'}</span></div>${has ? `<div class="sizes">${SIZES.map((z, i) => `<i class="${bits & (1 << i) ? 'on' : ''}" style="--c:${z.color}">${z.name}</i>`).join('')}<i class="${bits & 32 ? 'on' : ''}" style="--c:#ffd84a">Golden</i></div>` : `<p class="out">${sp.boss ? 'Beat it to catch it!' : 'Catch it to unlock!'}</p>`}${sp.boss ? `<div class="stars">${STARS.list.map((q, i) => `<span class="${stars & (1 << i) ? 'on' : ''}">${ico('star')}<small>${q.what}</small></span>`).join('')}</div>` : ''}</div>`
    box.append(button('back', '✕', () => {
      sheet = false
      audio.ui('close')
      open_.draw()
    }, 'Close details'))
    showPreview(box.querySelector('canvas'), id)
  }
  let open_ = null
  show('index', { uses: ['index', 'worlds', 'sizes', 'stars'], onClose: () => {
    hidePreview()
    send('indexSeen')
  } }, (body, foot, head) => {
    open_ = open
    const p = me.p
    const found = R.foundCount(p)
    head.innerHTML = `<h2 class="out">UNLOCKED</h2><div class="track"><u style="width:${(found / SPECIES_IDS.length) * 100}%"></u></div><div class="stat out">${ico('coin')}+${Math.round(WORLD_REWARD.income * 100 * p.worlds.length)}%</div><div class="stat out">${ico('book')}${found}/${SPECIES_IDS.length}</div>`
    const keep = body.querySelector('.worlds')
    const [sx, sy] = [keep?.scrollLeft ?? 0, keep?.scrollTop ?? 0]
    const same = keep?.dataset.tab === indexTab
    body.innerHTML = `<div class="ixl"><div class="tabs"></div><div class="worlds" data-tab="${indexTab}"></div></div><div class="ixm"></div><div class="detail"></div>`
    const [left, middle, box] = body.children
    const tab = (id, text) => left.firstChild.append(button(`tab out ${indexTab === id ? 'on' : ''}`, text, () => {
      indexTab = id
      sheet = false
      audio.ui('click')
      open_.draw()
    }))
    tab('zones', 'ZONES')
    tab('events', 'EVENTS')
    const list = left.lastChild
    body.classList.toggle('soon', indexTab === 'events')
    if (indexTab === 'events') {
      hidePreview()
      list.innerHTML = '<div class="wz lock"><span><b class="out">COMING SOON</b></span></div>'
      middle.innerHTML = `<div class="later">${ico('gift')}<b class="out">EVENTS</b><p>Special creatures will visit from time to time. Coming soon!</p></div>`
      return
    }
    for (const z of ZONES) list.append(world(z))
    for (let i = 0; i < LOCKED_ZONES; i++) list.append(h('div', 'wz lock', `${ico('lock')}<span><small class="out">ZONE ???</small><b class="out">???</b></span>`))
    list.scrollLeft = sx
    list.scrollTop = sy
    if (!same) list.querySelector('.on')?.scrollIntoView({ block: 'center', inline: 'center' })
    const z = zoneById(indexZone)
    const ids = speciesOf(z.id)
    indexPick ??= ids.find((id) => fresh.has(id)) ?? ids[0]
    const n = R.worldFound(p, z.id)
    middle.innerHTML = `<div class="zh">${ico(z.icon)}<b class="out">ZONE ${z.n} · ${z.name.toUpperCase()}</b><i><u style="width:${n * 12.5}%"></u></i><em class="out">${n}/8</em></div><div class="cards"></div><div class="rew"><b class="out">REWARDS:</b><span class="r1 out">${ico('coin')}+${WORLD_REWARD.income * 100}% income</span><span class="r2 out">${ico('soul')}+${WORLD_REWARD.souls} Mystery Soul</span></div>`
    middle.firstChild.style.setProperty('--z', z.color)
    for (const id of ids) middle.children[1].append(card(id))
    const done = p.worlds.includes(z.id)
    const claim = button(`btn ${n === 8 && !done ? 'gold' : 'blue'}`, done ? 'DONE ✓' : n === 8 ? 'CLAIM' : `${n}/8`, () => send('claimWorld', { zone: z.id }))
    claim.disabled = done || n < 8
    middle.lastChild.append(claim)
    detail(box)
  })
}

// --- Quests: the goal, the world's chain, today's quests and the daily gift ---------------------------
const reward = (r) => `<span class="rw out">${r.coins ? `${ico('coin')}${R.fmt(r.coins)}` : ''}${r.power ? `${ico('swords')}${R.fmt(r.power)}` : ''}${r.souls ? `${ico('soul')}+${r.souls}` : ''}${r.boost ? `${ico(SHOP[r.boost].icon)}${r.minutes} min` : ''}</span>`
export const giftWaits = () => me.p.tut >= 7 && R.dayOf(G.link.now()) > me.p.gift.day
const questRow = (icon, text, have, need, r, cls = '') => h('div', `item q ${cls}`, `${ico(icon)}<div class="t"><b>${esc(text)}</b><div class="bar"><u style="width:${Math.min(100, (have / need) * 100)}%"></u><small>${R.fmt(Math.min(have, need))}/${R.fmt(need)}</small></div>${r ? reward(r) : ''}</div>`)
export function openQuests() {
  show('quests', { title: 'QUESTS', uses: ['quests', 'daily', 'gift', 'bounty', 'souls', 'zones'] }, (body) => {
    const p = me.p
    const goal = R.nextGoal(p, me.zone)
    body.innerHTML = ''
    const next = h('div', 'item next', `${ico(goal.icon)}<div class="t"><small>YOUR NEXT GOAL</small><b>${esc(goal.text)}</b><small>${esc(goalHint(goal))}</small></div>`)
    next.append(button('btn', `${ico('arrow')}SHOW ME`, () => {
      closeWindow()
      emit('guide', goal)
    }))
    body.append(next)
    if (giftWaits()) body.append(giftRow())
    if (p.souls > 0) body.append(soulRow())
    const top = me.zone === 'hub' ? R.topZone(p) : zoneById(me.zone)
    for (const z of [...p.zones].reverse().map(zoneById)) {
      const q = R.questOf(p, z.id)
      if (!q || (z !== top && z !== R.topZone(p))) continue
      const st = p.quests[z.id] ?? { n: 0, c: 0 }
      body.append(h('h4', '', `${z.name.toUpperCase()} &nbsp;${st.n}/${QUESTS[z.id].length}`))
      body.append(questRow(R.QUEST_ICONS[q[0]], R.questText(q, z.id), st.c, q[1], R.questReward(p, st.n)))
      if (z === R.topZone(p)) body.append(questRow('fist', `Hunting bounty: beat ${BOUNTY.count} creatures in ${z.name}`, p.bounty, BOUNTY.count, R.bountyReward(p)))
    }
    if (p.daily.list.length) {
      body.append(h('h4', '', 'TODAY'))
      p.daily.list.forEach((d, i) => {
        const q = DAILY.list[d.q]
        const e = questRow(R.QUEST_ICONS[q[0]], R.questText(q), d.done ? q[1] : d.c, q[1], d.done ? null : R.dailyReward(p), d.done ? 'ok' : '')
        if (d.done) e.append(h('div', 'tick out', '✓'))
        else if (p.daily.rerolls > 0) e.append(button('btn grey', 'SWAP', () => {
          send('reroll', { i })
          audio.ui('click')
        }, 'Swap this quest once a day'))
        body.append(e)
      })
    }
  })
}
function giftRow() {
  const n = me.p.gift.n % GIFTS.length
  const e = h('div', 'item gift', `${ico('gift')}<div class="t"><b>Daily gift ${n + 1} of ${GIFTS.length}</b><div class="days">${GIFTS.map((g, i) => `<i class="${i < n ? 'had' : i === n ? 'now' : ''}">${ico(g.coins ? 'coin' : g.drum ? 'swords' : g.souls ? 'soul' : SHOP[g.boost].icon)}</i>`).join('')}</div>${reward(R.giftOf(me.p))}</div>`)
  e.append(button('btn gold', 'TAKE', () => send('gift')))
  return e
}
function soulRow() {
  const e = h('div', 'item', `${ico('soul')}<div class="t"><b>Mystery Soul ×${me.p.souls}</b><small>A random creature from the worlds you have opened</small></div>`)
  e.append(button('btn', 'OPEN', () => send('soul')))
  return e
}
// What to do about a goal, in one sentence.
export function goalHint(g) {
  const z = g.zone && zoneById(g.zone)
  if (g.where === 'boss') return g.ready ? `${z.name}, at the far end of the valley` : R.advice(me.p, g.zone)
  if (g.where === 'drum' && !g.quest) return 'At the sign beside your drum'
  if (g.where === 'plot') return 'At the sign beside your pen'
  if (g.where === 'slot') return 'In the ARMY window'
  if (g.where === 'index') return 'In the INDEX'
  if (g.where === 'drum') return 'At your camp'
  if (g.where === 'buy') return 'Upgrades shrine, drum, camp or army slot'
  if (g.where === 'level') return 'Pets learn in the pen and by fighting beside you'
  if (g.where === 'chest') return 'A beam of light shows where one has appeared'
  if (g.where === 'place') return `Somewhere in ${z.name}`
  if (z) return `In ${z.name}`
  return ''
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
    const wait = slot !== null && R.capped(me.p, 'slot')
    row('paw', 'Army Slot', 'One more pet fights beside you', slot, () => send('buySlot'), slot === null ? 'MAX' : wait ? 'NEXT WORLD' : null)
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
export function openUpgrades() {
  show('upgrades', { title: 'UPGRADES', uses: ['coins', 'up', 'zones'] }, (body, foot, head) => {
    const p = me.p
    head.innerHTML = `<h2 class="out">UPGRADES</h2><div class="stat out">${ico('coin')}${R.fmt(p.coins)}</div>`
    body.innerHTML = ''
    for (const [k, u] of Object.entries(UPGRADES)) {
      const cost = R.upgradeCost(p, k)
      const wait = cost !== null && R.capped(p, k)
      const e = h('div', 'item', `${ico(u.icon)}<div class="t"><b>${u.name} <span class="lvl">${p.up[k]}/${u.max}</span></b><small>${u.what}</small><div class="bar"><u style="width:${(p.up[k] / u.max) * 100}%"></u></div></div>`)
      const b = button(`btn ${cost !== null && p.coins >= cost ? '' : 'poor'}`, cost === null ? 'MAX' : wait ? 'NEXT WORLD' : `${ico('coin')}${R.fmt(cost)}`, () => send('upgrade', { k }))
      b.disabled = cost === null || wait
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
    const line = (x) => (kind === 'drum' ? `+${R.fmt((x.power * DRUM.cooldown) / DRUM.holdEvery)} Power per beat, teaches up to about ${R.fmt(x.teaches)}` : `${x.pen} pets live in the pen. Away: ${Math.round(x.off * 100)}% of your income`)
    const shot = (n) => `<img class="thing" alt="" src="${kind === 'drum' ? thing(`drum${n}`, () => buildDrum(n), { height: 2, wide: 3.4 }) : thing(`plot${n}`, () => buildPlot(n, true), { height: 6, wide: 30, up: 0.62 })}">`
    body.innerHTML = `<div class="item">${shot(lv)}<div class="t"><b>${list[lv].name}</b><small>${line(list[lv])}</small></div></div>${next ? `<div class="center" style="font-size:22px">▼</div><div class="item" style="background:#e3f7d3">${shot(lv + 1)}<div class="t"><b>${next.name}</b><small>${line(next)}</small></div></div>` : '<p class="center">This is the best one!</p>'}`
    foot.innerHTML = ''
    if (next && R.capped(me.p, kind)) foot.append(h('p', 'center', `Open the next world to get the ${next.name}`))
    else if (next) foot.append(button(`btn ${me.p.coins >= next.cost ? 'gold' : 'poor'}`, `${ico('coin')}${R.fmt(next.cost)}`, () => send(kind === 'drum' ? 'upDrum' : 'upPlot')))
  })
}

// --- Tips ----------------------------------------------------------------------------------------------
export function openTips() {
  const rows = [
    ['fist', 'Punch', 'Hold to keep punching. Every third hit is stronger.'],
    ['drum', 'Drum', `It needs ${DRUM.cooldown} second${DRUM.cooldown === 1 ? '' : 's'} between beats. Hold to keep beating it, or tap right when the ring is full for a small bonus. A drum warms up again while you fight.`],
    ['heart', 'Pet health', `Pets fight while you punch and come back when you stop. Up to Epic they can be lost: when one falls, stand beside it within ${PET.rescue} seconds. Rarer and golden pets only faint and need a rest.`],
    ['star', 'Levels', 'Pets gain levels by working and by fighting beside you.'],
    ['tent', 'Away', 'Your camp works on while you are gone, and you come back rested: +50% Coins and drum Power for a while.'],
    ['fence', 'Pen', 'Stored pets live in your pen and earn Coins all the time. Pets with you earn while you are home.'],
    ['paw', 'Sizes', 'Tiny, Small, Medium, Large, Huge: bigger pets are stronger and earn more.'],
    ['clover', 'Night', 'Rare creatures come out at night.'],
    ['skull', 'Bosses', 'Leave the red shapes before they fill. Do at least 10% of the damage yourself and your own door opens.'],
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

// --- While you were away: the only window that opens by itself, once per visit -------------------------------
export function openOffline(d) {
  const { secs = 0, coins = 0, power = 0, levels = 0, rested = 0 } = d ?? {}
  const t = secs >= 3600 ? `${Math.floor(secs / 3600)} h ${Math.floor((secs % 3600) / 60)} min` : `${Math.max(1, Math.floor(secs / 60))} min`
  let shown = false
  show('offline', { title: 'WELCOME BACK', small: true, uses: ['gift'], ads: false }, (body, foot) => {
    const p = me.p
    const goal = R.nextGoal(p, 'hub')
    const crew = [...R.pennedPets(p), ...R.activePets(p)].slice(0, 6)
    body.innerHTML = d ? `<div class="center"><p>While you were away for ${t}, your camp worked on:</p><div class="crew">${crew.map((x, i) => `<span style="animation-delay:${-i * 0.23}s">${pic(x.s, x.g)}</span>`).join('')}</div><div class="big out"><span class="ico">${ICONS.coin}</span><span class="n1">0</span> &nbsp;<span class="ico">${ICONS.swords}</span><span class="n2">0</span></div>${levels ? `<p>${levels} pet level${levels > 1 ? 's' : ''} gained</p>` : ''}${rested > 60 ? `<p class="rested">Rested: +50% Coins and drum Power for ${Math.round(rested / 60)} min</p>` : ''}</div>` : ''
    if (giftWaits()) body.append(giftRow())
    body.append(h('div', 'item next', `${ico(goal.icon)}<div class="t"><small>A GOOD NEXT STEP</small><b>${esc(goal.text)}</b><small>${esc(goalHint(goal))}</small></div>`))
    const [a, b] = [body.querySelector('.n1'), body.querySelector('.n2')]
    if (a) {
      // Counts up the first time, then stands still.
      const from = performance.now()
      const tick = () => {
        const k = shown ? 1 : Math.min(1, (performance.now() - from) / 1300)
        const e = 1 - (1 - k) ** 3
        a.textContent = R.fmt(coins * e)
        b.textContent = R.fmt(power * e)
        if (k < 1 && a.isConnected) requestAnimationFrame(tick)
        else shown = true
      }
      tick()
    }
    foot.innerHTML = ''
    foot.style.justifyContent = 'center'
    foot.append(button('btn', 'LET\'S GO!', () => {
      closeWindow()
      audio.ui('buy')
      if (coins) emit('coinFly', {})
      emit('guide', goal)
    }))
  })
}
// Shown when a session is about to end by itself (a calm moment at home): what pets will earn meanwhile.
export function restLine() {
  const g = R.awayGain(me.p, 8 * 3600)
  return `Good place for a break: 8 hours away bring about $${R.fmt(g.coins)} and ${R.fmt(g.power)} Power`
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
export const bossName = (zone) => SPECIES[bossSpecies(zone)].name
export const placeName = (zone, i) => WILD[zone].places[i].name
export const isCompact = () => layout.compact
export const zoneName = (id) => (id === 'hub' ? 'Home' : zoneById(id)?.name ?? '')
