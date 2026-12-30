// Everything that is always on screen: banner buttons, currency, tutorial and boss bar, health,
// day clock, prompts and messages.
import { BOSS_RULES, RARITIES, SHOP, SPECIES, TUTORIAL, zoneById } from '../shared/balance.js'
import { boosted, dayPhase, fmt, fullName, newCount } from '../shared/rules.js'
import { audio } from '../audio.js'
import { holdCursor, onKey } from '../input.js'
import { G, emit, me, on } from '../game/ctx.js'
import { button, clock, esc, h, replay, setText } from './dom.js'
import { ICONS } from './icons.js'
import { layout } from './layout.js'
import { pic } from './portraits.js'
import { closeWindow, openArmy, openIndex, openQuests, openShop, windowOpen } from './windows.js'

export let ui = null
const el = {}
let shownCoins = 0
let shownPower = 0

const cloth = (c, d) => `<svg viewBox="0 0 112 132" aria-hidden="true"><g stroke="#2b1a12" stroke-width="3.500" stroke-linejoin="round"><path d="M14 14h84v88l-20 26-22-20-22 20-20-26z" fill="${d}"/><path d="M14 14h84v76H14z" fill="${c}"/><rect x="8" y="6" width="96" height="11" rx="4" fill="#9a6236"/><circle cx="8" cy="11.500" r="7.500" fill="#7b4a28"/><circle cx="104" cy="11.500" r="7.500" fill="#7b4a28"/></g><path d="M21 90V24h70v66" fill="none" stroke="#ffffff99" stroke-width="2.400" stroke-dasharray="6 5"/><g stroke="#2b1a12" stroke-width="3.500" stroke-linejoin="round"><path d="M3 80h16v27H3zM93 80h16v27H93z" fill="#cdb48a"/><path d="M11 75h90v29H11z" fill="#fff3dc"/></g></svg>`

function banner(name, icon, c, d, fn) {
  const b = button(`banner ${name.toLowerCase()}`, `${cloth(c, d)}<span class="ico">${ICONS[icon]}</span><b>${name}</b>`, () => {
    audio.ui('click')
    fn()
  }, name)
  return b
}

export function installHud(actions) {
  ui = h('div')
  ui.id = 'ui'
  document.body.append(ui)
  el.hurt = h('div', 'hurt')
  el.army = banner('ARMY', 'paw', '#3d8f4a', '#2c6e38', () => toggle('army', openArmy))
  el.count = h('span', 'tag out', '0/2')
  el.army.append(el.count)
  el.home = banner('HOME', 'tent', '#3171c2', '#24549a', actions.home)
  el.index = banner('INDEX', 'book', '#7d44a8', '#5f2f86', () => toggle('index', openIndex))
  el.dot = h('span', 'dot', '!')
  el.index.append(el.dot)
  el.shop = banner('SHOP', 'bag', '#d8942a', '#b0741c', () => toggle('shop', openShop))
  el.coins = h('div', 'pill coins', `<span class="ico">${ICONS.coin}</span><b class="out">0</b>`)
  el.power = h('div', 'pill power', `<span class="ico">${ICONS.swords}</span><b class="out">0</b>`)
  el.power.append(button('plus', ICONS.plus, () => toggle('shop', openShop), 'More Power'))
  el.money = h('div', 'money')
  el.money.append(el.coins, el.power)
  el.boosts = h('div', 'boosts')
  el.left = h('div', 'col left')
  el.right = h('div', 'col right')
  el.top = h('div', 'topbar')
  el.tut = h('div', 'tut hide', '<em class="out">TUTORIAL</em><span class="ico"></span><b></b><i class="hide"><u></u></i>')
  el.boss = h('div', 'boss hide', `<b class="out"></b><div class="row"><span class="skull">${ICONS.skull}</span><i><s></s><u></u><em></em><strong class="out"></strong></i></div><small class="out"></small><span class="share out"></span>`)
  el.goal = button('goal hide', `<span class="ico"></span><span class="t"><b></b><i><u></u></i></span><small></small><span class="gift hide">${ICONS.gift}</span>`, () => {
    if (layout.compact && el.goal.classList.contains('tiny')) {
      el.goal.classList.remove('tiny')
      return audio.ui('click')
    }
    toggle('quests', openQuests)
  }, 'Next goal')
  el.fold = button('fold hide', '−', () => {
    el.goal.classList.add('tiny')
    audio.ui('click')
  }, 'Hide the goal')
  el.hp = h('div', 'hp full', '<u></u>')
  el.clock = h('div', 'clock', '<div class="dial"><i></i></div><small class="out"></small><b class="out"></b>')
  el.dial = el.clock.querySelector('.dial i')
  el.prompt = h('div', 'prompt')
  el.toasts = h('div', 'toasts')
  el.done = h('div', 'dones')
  el.travel = h('div', 'travel', '<b class="out"></b>')
  ui.append(el.hurt, el.left, el.right, el.top, el.prompt, el.toasts, el.done, el.travel)
  arrange()
  window.addEventListener('resize', arrange)

  on('profile', (keys) => {
    if ('coins' in keys && keys.coins > coinsWas) replay(el.coins, 'bump')
    if ('power' in keys && keys.power > powerWas) replay(el.power, 'bump')
    coinsWas = me.p.coins
    powerWas = me.p.power
    refresh()
  })
  on('hp', ({ hp, before }) => {
    el.hp.firstChild.style.transform = `scaleX(${hp / 100})`
    el.hp.classList.toggle('low', hp < 35)
    el.hp.classList.toggle('full', hp >= 100)
    if (hp < before) replay(el.hurt, 'on')
  })
  on('toast', (t) => toast(t.text, t.bad))
  onKey('KeyB', () => toggle('army', openArmy))
  onKey('KeyI', () => el.index.isConnected && !el.index.classList.contains('hide') && toggle('index', openIndex))
  onKey('KeyH', actions.home)
  onKey('KeyQ', () => !el.goal.classList.contains('hide') && toggle('quests', openQuests))
}
let coinsWas = 0
let powerWas = 0
const toggle = (name, open) => (windowOpen() === name ? closeWindow() : !me.down && open())

// The same elements live in different places on phones and desktops.
let arranged = null
export function arrange() {
  const c = layout.compact
  if (arranged === c) return
  arranged = c
  if (c) {
    el.right.append(el.army, el.home, el.index, el.shop)
    el.money.append(el.clock)
    el.top.append(el.tut, el.boss, el.money, el.goal, el.hp, el.boosts)
    el.goal.append(el.fold)
  } else {
    el.right.append(el.army, el.home)
    el.left.append(el.shop, el.index, el.money, el.boosts)
    el.top.append(el.tut, el.boss, el.goal)
    ui.append(el.hp, el.clock)
  }
}

export function refresh() {
  const p = me.p
  if (!p) return
  setText(el.count, `${p.active.length}/${p.slots}`)
  // Buttons appear when they become useful.
  el.index.classList.toggle('hide', !p.pets.length && p.tut < 3)
  el.shop.classList.toggle('hide', p.tut < 6 && p.power < 1)
  el.clock.classList.toggle('hide', p.tut < 6)
  el.dot.classList.toggle('hide', !newCount(p))
  el.home.classList.toggle('pulse', p.tut === 4 && me.zone !== 'hub')
}

// --- Tutorial banner -----------------------------------------------------------------------
let tutShown = ''
export function setTutorial(text, icon, color, progress = null) {
  el.tut.classList.toggle('hide', !text)
  if (text && text !== tutShown) {
    const e = el.tut.children
    e[1].innerHTML = ICONS[icon]
    e[1].style.background = color
    e[2].textContent = text
    replay(el.tut, 'in')
  }
  tutShown = text
  const bar = el.tut.lastChild
  bar.classList.toggle('hide', progress === null)
  if (progress !== null) bar.firstChild.style.transform = `scaleX(${Math.min(1, progress)})`
}
export const tutorialStep = (n) => TUTORIAL.steps[n]

// The boss bar shows near the arena, before the fight too. It keeps the DOM work to real changes.
let bossKey = ''
export function setBossBar(boss, door) {
  const on = !!boss && boss.state !== 'gone'
  el.boss.classList.toggle('hide', !on)
  document.body.classList.toggle('bossing', on)
  if (!on) return (bossKey = '')
  const [name, row, line, share] = el.boss.children
  const [ghost, bar, , num] = row.lastChild.children
  const k = Math.max(0, Math.min(1, boss.hp / boss.max))
  setText(num, `${fmt(Math.ceil(boss.hp))} / ${fmt(boss.max)}`)
  bar.style.transform = ghost.style.transform = `scaleX(${k.toFixed(4)})`
  el.boss.classList.toggle('strong', !!boss.strong)
  const goal = door && !door.open ? (door.soon ? '' : `Defeat it to open ZONE ${door.next.n}!`) : ''
  const pct = Math.floor(boss.share * 100)
  // Everyone sees what their own part of the damage is and what it is good for.
  const part = boss.state === 'fight' ? (boss.share >= BOSS_RULES.minShare ? `Your share ${pct}% ✓` : `Your share ${pct}% of the ${BOSS_RULES.minShare * 100}% you need`) : ''
  const key = `${boss.def.name}|${goal}|${part}`
  if (key === bossKey) return
  bossKey = key
  setText(name, boss.def.name.toUpperCase())
  setText(line, goal)
  setText(share, part)
  share.classList.toggle('ok', boss.share >= BOSS_RULES.minShare)
}

// The goal tracker: one line with the best next goal (rules.js nextGoal).
let goalKey = ''
export function setGoal(goal, gift) {
  el.goal.classList.toggle('hide', !goal)
  el.fold.classList.toggle('hide', !layout.compact)
  if (!goal) return
  const key = `${goal.icon}|${goal.text}|${goal.have}|${goal.need}|${gift}`
  if (key === goalKey) return
  if (goalKey && goalKey.split('|')[1] !== goal.text) replay(el.goal, 'in')
  goalKey = key
  const [icon, body, count, present] = el.goal.children
  icon.innerHTML = ICONS[goal.icon]
  setText(body.firstChild, goal.text)
  body.lastChild.firstChild.style.transform = `scaleX(${Math.min(1, goal.have / goal.need)})`
  setText(count, goal.ready ? 'GO!' : goal.percent ? `${goal.have}%` : `${fmt(goal.have)}/${fmt(goal.need)}`)
  el.goal.classList.toggle('ready', !!goal.ready)
  present.classList.toggle('hide', !gift)
}

// --- Messages and cards ------------------------------------------------------------------------
export function toast(text, bad = false) {
  for (const t of el.toasts.children) if (t.textContent === text) t.remove()
  const t = h('div', `toast ${bad ? 'bad' : ''}`)
  t.textContent = text
  el.toasts.prepend(t)
  while (el.toasts.children.length > 3) el.toasts.lastChild.remove()
  setTimeout(() => t.remove(), 2600)
}
export function showNew(pet, isNew = true) {
  const sp = SPECIES[pet.s]
  const r = RARITIES[sp.rarity]
  ui.querySelector('.fresh')?.remove()
  const e = h('div', `fresh r-${sp.rarity}`, `<em class="out">${isNew ? 'NEW!' : 'NEW SIZE!'}</em>${pic(pet.s, pet.g)}<b class="out">${esc(fullName(pet))}</b><small>${r.name}</small>`)
  e.style.setProperty('--r', r.color)
  e.style.setProperty('--l', r.light)
  ui.append(e)
  setTimeout(() => e.remove(), 2300)
}
// Large words over the middle for a moment: a boss's name, "SECRET SPAWN!". Touches go through.
export function showTitle(text, { small = false, sub = '', cls = '' } = {}) {
  ui.querySelector('.title')?.remove()
  const e = h('div', `title ${small ? 'small' : ''} ${cls}`, `<b class="out">${esc(text.toUpperCase())}</b>${sub ? `<small class="out">${esc(sub)}</small>` : ''}`)
  ui.append(e)
  setTimeout(() => e.remove(), small ? 1900 : 2500)
}
// A finished quest: a small card that slides in at the side.
export function showQuest(d) {
  const got = [d.coins ? `<span class="ico">${ICONS.coin}</span>${fmt(d.coins)}` : '', d.power ? `<span class="ico">${ICONS.swords}</span>${fmt(d.power)}` : '', d.souls ? `<span class="ico">${ICONS.soul}</span>+${d.souls}` : ''].filter(Boolean).join(' ')
  const e = h('div', 'done', `<em class="out">${d.head ?? 'QUEST DONE'}</em><b>${esc(d.text)}</b><small class="out">${got}</small>`)
  el.done.append(e)
  while (el.done.children.length > 2) el.done.firstChild.remove()
  setTimeout(() => e.remove(), 3600)
}
export function showReward(big, small) {
  const e = h('div', 'reward', `<b class="out">${esc(big)}</b><small class="out">${esc(small)}</small>`)
  ui.append(e)
  setTimeout(() => e.remove(), 3400)
}

// A big contextual button ("UPGRADE", "PUNCH TO DRUM") at the lower middle.
let promptKey = ''
export function setPrompt(key, html = '', fn = null) {
  if (key === promptKey) return
  promptKey = key
  el.prompt.innerHTML = ''
  if (!key) return
  el.prompt.append(button('btn', html, fn))
  promptFn = fn
}
let promptFn = null
export const pressPrompt = () => promptKey && promptFn?.()

// --- Travel cover ----------------------------------------------------------------------------------
const HOME_TINT = ['#d6ecff', '#4a90e0', '#1f4a8f']
export function cover(zone, name) {
  const css = zoneById(zone)?.color
  const [a, b, c] = css ? [`color-mix(in srgb, ${css}, #fff 70%)`, css, `color-mix(in srgb, ${css}, #000 55%)`] : HOME_TINT
  el.travel.style.setProperty('--t1', a)
  el.travel.style.setProperty('--t2', b)
  el.travel.style.setProperty('--t3', c)
  el.travel.firstChild.textContent = name
  el.travel.className = 'travel on'
  return new Promise((r) => setTimeout(r, 400))
}
export function uncover() {
  el.travel.className = 'travel off'
}

// --- Connection message --------------------------------------------------------------------------------
let net = null
export function netMessage(text, actions = []) {
  net?.remove()
  net = null
  holdCursor('net', !!text && actions.length > 0)
  if (!text) return
  net = h('div', 'net')
  net.style.zIndex = 9
  net.append(h('div', '', esc(text)))
  for (const [label, fn, cls = ''] of actions) net.append(button(`btn ${cls}`, label, fn))
  ui.append(net)
}

// --- Every frame -------------------------------------------------------------------------------------------
let slow = 0
export function updateHud(dt) {
  if (!me.p) return
  // Counters roll to their value.
  const roll = (shown, real) => (Math.abs(real - shown) < 1 ? real : shown + (real - shown) * (1 - Math.exp(-9 * dt)))
  shownCoins = roll(shownCoins, me.p.coins)
  shownPower = roll(shownPower, me.p.power)
  setText(el.coins.lastChild, fmt(shownCoins))
  setText(el.power.children[1], fmt(shownPower))
  if ((slow -= dt) > 0) return
  slow = 0.25
  const now = G.link.now()
  const phase = dayPhase(now)
  setText(el.clock.children[1], phase.night ? 'DAY IN' : 'NIGHT IN')
  setText(el.clock.children[2], clock(phase.left))
  const turn = phase.night ? 180 + (1 - phase.left / 90) * 180 : (1 - phase.left / 240) * 180
  el.dial.style.transform = `rotate(${(turn - 60).toFixed(0)}deg)`
  let html = me.p.rested > 0 ? `<span class="boost rest"><span class="ico">${ICONS.tent}</span>RESTED ${clock(me.p.rested)}</span>` : ''
  for (const k in SHOP) if (boosted(me.p, k, now)) html += `<span class="boost"><span class="ico">${ICONS[SHOP[k].icon]}</span>${clock((me.p.boosts[k] - now) / 1000)}</span>`
  if (el.boosts.innerHTML !== html) el.boosts.innerHTML = html
}
// Coins that fly from a place on screen to the counter.
export function flyCoins(x, y, n = 6) {
  const to = el.coins.getBoundingClientRect()
  for (let i = 0; i < n; i++) {
    const c = h('span', 'ico', ICONS.coin)
    c.style.cssText = `position:absolute;left:0;top:0;width:26px;height:26px;z-index:7`
    ui.append(c)
    const mx = x + (Math.random() - 0.5) * 130
    const my = y + (Math.random() - 0.5) * 90
    c.animate(
      [{ transform: `translate(${x}px,${y}px) scale(0.3)` }, { transform: `translate(${mx}px,${my}px) scale(1.2)`, offset: 0.35 }, { transform: `translate(${to.left + 8}px,${to.top + 4}px) scale(0.8)` }],
      { duration: 620 + i * 70, easing: 'cubic-bezier(0.4,0,0.6,1)' },
    ).onfinish = () => {
      c.remove()
      if (i % 2 === 0) audio.ui('coin', { pitch: 1 + i * 0.03 })
    }
  }
}
on('coinFly', () => flyCoins(layout.w / 2, layout.h * 0.45, 9))
export { emit }
