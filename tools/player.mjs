// A simulated player who plays the real rules (shared/world.js) from the first punch on, through
// the same requests the game sends. Used by simulate.mjs and calibrate.mjs.
import { GameWorld } from '../src/shared/world.js'
import * as R from '../src/shared/rules.js'
import { ARMY, BOSSES, COMBAT, DRUM, DRUMS, PLOTS, SHOP, SPECIES, TUTORIAL, UPGRADES, ZONES } from '../src/shared/balance.js'
import { WILD, padOf, plotToWorld, PLOT } from '../src/shared/layout.js'
import { mulberry32 } from './rng.mjs'

// skill: share of punches that land in a normal fight. boss: the same while dodging. dodge: attacks
// avoided. walk: share of the top speed. think: s before each thing. menu: s per purchase.
// ready: attempts a boss when the fight should take at most this many s.
export const TYPES = {
  typical: { rescue: 0.8, skill: 0.82, boss: 0.7, dodge: 0.8, walk: 0.85, think: 1.3, menu: 2.6, ready: 190, rhythm: false, boosts: 0.25, wise: false, chest: 0.7, trip: [7, 11] },
  fastest: { rescue: 0.97, skill: 0.98, boss: 0.92, dodge: 0.97, walk: 1, think: 0.25, menu: 0.9, ready: 200, rhythm: true, boosts: 1, wise: true, chest: 1, trip: [10, 10] },
}
// Hours of the day (0 = first start) at which someone plays: [start, length].
export const HABITS = {
  regular: (seed) => (seed % 2 ? [[0, 2], [4, 2]] : [[0, 1.5], [2.5, 1.5], [5.5, 1]]),
  light: () => [[0, 1]],
}

export function play({ seed = 1, type = 'typical', habit = null, until = 'godfall', maxHours = 60, maxDays = 60, knobs = null, force = null, onWorld = null }) {
  const T = TYPES[type]
  const rand = mulberry32(seed * 7919 + 13)
  const START = 1767200400000 // 17:00 UTC
  let now = START
  let active = 0 // s really played
  let ended = false
  const spent = { hunt: 0, drum: 0, boss: 0, travel: 0, menu: 0, explore: 0 }
  let doing = 'hunt'
  const coins = { pets: 0, away: 0, quests: 0, bosses: 0, sold: 0, other: 0 }
  const power = { drum: 0, fights: 0, away: 0, quests: 0 }
  const worlds = [] // { id, at: s played when its boss fell, day, ... }
  const days = []
  let lastBig = 0
  const gaps = [] // [length, at]
  let bigs = 0
  let source = 'pets'
  const big = () => {
    gaps.push([active - lastBig, active, topId()])
    lastBig = active
    bigs++
  }
  const army = { fell: 0, lost: 0, fainted: 0 }
  const fights = { kills: 0, secs: 0, tries: 0, falls: 0, bossSecs: [], bossTries: 0 }

  const w = new GameWorld((id, msg, d) => {
    if (msg === 'summoned' || msg === 'soulOpened' || msg === 'joined') d.isNew && big()
    else if (msg === 'questDone') big()
    else if (msg === 'bought') big()
    else if (msg === 'petHp') d.fall > 0 ? army.fell++ : d.rest > 0 && army.fainted++
    else if (msg === 'petLost') army.lost++
    else if (msg === 'beat') power.drum += d.got
    else if (msg === 'defeated') power.fights += d.power
    else if (msg === 'sold') coins.sold += d.coins
    else if (msg === 'bossWin' && d.real && d.first) won(d.zone)
  }, { now: () => now, rand })
  if (knobs) w.setKnobs(knobs)
  const earn = w.earn.bind(w)
  w.earn = (s, c) => {
    const n = earn(s, c)
    coins[source] += n
    return n
  }
  const pack = w.pack.bind(w)
  w.pack = (s, r) => {
    const was = source
    source = 'quests'
    const g = pack(s, r)
    power.quests += g.power
    source = was
    return g
  }
  const beatBoss = w.beatBoss.bind(w)
  w.beatBoss = (b, t) => {
    source = 'bosses'
    beatBoss(b, t)
    source = 'pets'
  }

  const profile = R.loadProfile(null)
  let s = w.join('sim', 'Sim', profile)
  const p = s.p
  const topId = () => p.zones[p.zones.length - 1]
  const send = (t, m) => {
    source = t === 'release' ? 'other' : source
    w.handle('sim', t, m)
    source = 'pets'
  }
  let enteredAt = 0
  function won(zone) {
    worlds.push({ id: zone, at: active, took: active - enteredAt, day: Math.floor((now - START) / 86400000) + 1, power: p.power, income: R.fullIncome(p), drum: p.drum, slots: p.slots, plot: p.plot, found: R.foundCount(p), best: Math.max(...p.pets.map(R.petLevel)) })
    enteredAt = active
    onWorld?.(zone, { p, s, w })
    big()
    if (topId() === until && zone !== until) ended = true
  }

  const sessions = habit ? HABITS[habit](seed) : null
  let sessionEnd = Infinity
  let day = 0
  let nth = 0
  if (sessions) sessionEnd = START + sessions[0][1] * 3600000
  const stop = () => ended || active > maxHours * 3600
  // Leaves at the end of a session and comes back for the next one.
  function pauseIfDue() {
    if (now < sessionEnd || s.zone !== 'hub') return
    w.leave('sim')
    nth++
    if (nth === sessions.length) {
      days.push({ day: day + 1, zone: topId(), hours: active / 3600 })
      nth = 0
      day++
      if (day >= maxDays) return (ended = true)
    }
    const next = START + day * 86400000 + sessions[nth][0] * 3600000
    now = Math.max(now, next)
    sessionEnd = now + sessions[nth][1] * 3600000
    w.last = now
    const c = p.coins
    const q = p.power
    source = 'away'
    s = w.join('sim', 'Sim', p)
    source = 'pets'
    coins.away += p.coins - c
    power.away += p.power - q
    wait(6)
  }

  // Time passes in steps of `step` s.
  let acc = 0
  function wait(sec, step = 0.5) {
    for (acc += sec; acc >= step; acc -= step) {
      now += step * 1000
      active += step
      spent[doing] += step
      w.tick()
    }
  }
  const put = (x, z) => {
    const d = Math.hypot(x - s.x, z - s.z)
    const was = doing
    if (doing !== 'explore') doing = 'travel'
    wait(d / (R.moveSpeed(p) * T.walk))
    doing = was
    s.x = x
    s.z = z
  }
  const think = () => wait(T.think * (0.6 + rand() * 0.8))
  const rate = (skill) => {
    const d = R.damageRate(p, now)
    return d.punch * skill + d.pets
  }

  // A fallen pet: most players run over, some notice too late.
  const seenFall = new Set()
  function rescue() {
    for (const [id, v] of s.hurt) {
      if (!(v.fall > 0) || seenFall.has(id)) continue
      if (rand() > T.rescue) {
        seenFall.add(id)
        continue
      }
      const [x, z] = [s.x, s.z]
      wait(0.9, 0.1)
      s.x = v.x
      s.z = v.z
      for (let i = 0; i < 40 && v.fall > 0 && !s.down; i++) {
        s.heardAt = now
        wait(0.1, 0.1)
      }
      s.x = x
      s.z = z
    }
    for (const id of seenFall) if (!(s.hurt.get(id)?.fall > 0)) seenFall.delete(id)
  }
  function waitFallen() {
    while (w.fallen(s) && !s.down) {
      s.heardAt = now
      wait(0.5, 0.1)
    }
  }

  function fight(c) {
    doing = 'hunt'
    put(c.x, c.zz + 1.5)
    think()
    const t0 = now
    let hits = 0
    while (c.state === 'wild' && now - t0 < 90000 && !s.down) {
      s.x = c.x
      s.z = c.zz + 1.2
      send('punch', { i: c.i })
      wait(R.punchEvery(p) / T.skill, 0.1)
      rescue()
      if (++hits > 400) break
    }
    if (s.down) return stand()
    waitFallen()
    if (c.state !== 'defeated') return
    fights.kills++
    fights.secs += (now - t0) / 1000
    // Keeps what is worth keeping; releases weak ones once the camp is full.
    const useful = !p.index[c.s] || p.pets.length < p.slots + PLOTS[p.plot].pen || R.petIncome(c) * 30 > R.petIncome(c) * COMBAT.releaseCoins
    wait(T.wise ? 0.5 : 1)
    if (useful && p.pets.length < ARMY.storageMax) {
      send('summon', { i: c.i })
      wait(T.wise ? 1 : 2)
    } else send('release', { i: c.i })
  }
  function stand() {
    fights.falls++
    wait(5)
    send('respawn', {})
  }
  function go(to, by) {
    if (s.down) stand()
    if (s.zone === to) return
    waitFallen()
    if (by === 'door') put(WILD[s.zone].door.x, WILD[s.zone].door.z + 2)
    else if (to !== 'hub') {
      if (s.zone !== 'hub') go('hub')
      const pad = padOf(to)
      put(pad.x, pad.z)
    }
    doing = 'travel'
    send('travel', { to, by })
    wait(2)
  }

  // --- Spending ---
  function buy(o) {
    const [t, m] = o.up ? ['upgrade', { k: o.k }] : o.k === 'slot' ? ['buySlot', {}] : o.k === 'drum' ? ['upDrum', {}] : ['upPlot', {}]
    const was = p.coins
    send(t, m)
    wait(T.menu)
    return p.coins < was
  }
  // What a purchase is worth: how much faster it makes the player in what decides the next boss.
  function worth(o) {
    const d = R.damageRate(p, now)
    const all = d.punch + d.pets
    const inc = R.fullIncome(p)
    const best = [...p.pets].sort((a, b) => R.petPower(b) - R.petPower(a))
    if (o.k === 'drum') return 0.62 * (DRUMS[p.drum + 1].power / DRUMS[p.drum].power - 1) * 0.7 * (d.punch / all)
    if (o.k === 'slot') return best[p.slots] ? (R.petDamage(p, best[p.slots]) / COMBAT.petEvery) / all : 0.05
    if (o.k === 'plot') {
      const stored = R.storedPets(p).length
      const more = PLOTS[p.plot + 1].pen - PLOTS[p.plot].pen
      return Math.max(0.08, (Math.min(more, Math.max(0, stored - PLOTS[p.plot].pen + 4)) * R.penRaw(p)) / Math.max(1, Math.min(stored, PLOTS[p.plot].pen)) / Math.max(1, inc)) * 0.9
    }
    if (o.k === 'income') return (UPGRADES.income.step / R.incomeBonus(p)) * 0.9
    if (o.k === 'fist') return (UPGRADES.fist.step / (1 + UPGRADES.fist.step * p.up.fist)) * (d.punch / all)
    if (o.k === 'pets') return (UPGRADES.pets.step / (1 + UPGRADES.pets.step * p.up.pets)) * (d.pets / all)
    if (o.k === 'punch') return UPGRADES.punch.step * (d.punch / all)
    if (o.k === 'crit') return UPGRADES.crit.step * (d.punch / all)
    return 0.012
  }
  function shop() {
    doing = 'menu'
    for (let n = 0; n < 30; n++) {
      const list = R.offers(p).map((o) => ({ ...o, v: worth(o) / o.cost }))
      if (T.wise) {
        // Best value first; saves up for it when it is near.
        list.sort((a, b) => b.v - a.v)
        const top = list[0]
        if (!top) break
        const secs = (top.cost - p.coins) / Math.max(1, R.fullIncome(p))
        const o = secs <= 0 ? top : secs < 240 ? null : list.find((x) => x.cost <= p.coins && x.cost < R.fullIncome(p) * 400)
        if (!o || !buy(o)) break
      } else {
        // Buys what looks good and is affordable, now and then something else.
        const can = list.filter((o) => o.cost <= p.coins)
        if (!can.length) break
        can.sort((a, b) => b.v - a.v)
        if (!buy(can[rand() < 0.75 ? 0 : Math.floor(rand() * can.length)])) break
      }
    }
    for (const k of ['coins2', 'power2']) if (!R.boosted(p, k, now) && rand() < T.boosts && p.coins > R.shopPrice(p, k) * (T.wise ? 1 : 2) && p.playtime > 900) {
      send('shop', { k })
      wait(T.menu)
    }
  }
  function tidy() {
    doing = 'menu'
    send('equipBest', {})
    while (p.pets.length > PLOTS[p.plot].pen + p.slots + 3) {
      const worst = R.storedPets(p).reduce((a, b) => (R.petIncome(b) < R.petIncome(a) ? b : a))
      send('sell', { id: worst.id })
      wait(T.wise ? 0.2 : 0.35)
    }
    for (const z of p.zones) if (R.canClaimWorld(p, z)) send('claimWorld', { zone: z })
    while (p.souls > 0) {
      const n = p.souls
      send('soul', {})
      wait(T.menu)
      if (p.souls === n) break
    }
    if (p.tut >= TUTORIAL.goals && R.dayOf(now) > p.gift.day) send('gift', {})
  }
  function drum(max) {
    const at = plotToWorld(s.plot, PLOT.drum.x, PLOT.drum.z + 3)
    put(at.x, at.z)
    doing = 'drum'
    for (let t = 0; t < max; ) {
      const dt = DRUM.cooldown + (T.rhythm ? 0.1 : DRUM.holdLate)
      wait(dt, 0.1)
      t += dt
      send('drum', { t: now })
      if (p.tut !== 5 && p.spirit < 1) break
    }
  }
  function explore() {
    // Landmarks a quest asks for, and chests on the way.
    const q = R.questOf(p, s.zone)
    if (q?.[0] === 'place') {
      doing = 'explore'
      const at = WILD[s.zone].places[q[2]]
      wait(T.think * 4)
      put(at.x, at.z)
      wait(1.2)
    }
    if (s.chest && rand() < T.chest) {
      doing = 'explore'
      put(s.chest.x, s.chest.z)
      send('openChest', {})
      wait(1)
    }
  }
  function hunt(n) {
    for (let k = 0; k < n && !stop(); k++) {
      if (s.down) stand()
      if (s.hp < 40) wait(T.wise ? 4 : 5) // catches a breath
      explore()
      const d = rate(T.skill)
      const q = R.questOf(p, s.zone)
      const score = (c) => {
        const sp = SPECIES[c.s]
        const secs = c.max / d + (T.wise ? 2 : 4) + Math.hypot(c.x - s.x, c.zz - s.z) / (R.moveSpeed(p) * T.walk)
        let v = R.wildPower(p, c) * (1 + (0.6 * R.petIncome(c)) / Math.max(1, R.fullIncome(p) / 12))
        if (!p.index[c.s]) v *= 4
        if (q?.[0] === 'catch' && q[2] === sp.slot) v *= 2.5
        if (q?.[0] === 'size' && c.z >= q[2]) v *= 2
        return v / secs
      }
      const list = [...s.wild.values()].filter((c) => c.state === 'wild' && c.max / d < 22)
      if (!list.length) break
      fight(list.reduce((a, b) => (score(b) > score(a) ? b : a)))
    }
  }
  let nextTry = 0
  function tryBoss(zone) {
    const b = w.bosses[zone]
    if (b.state === 'gone') return
    if (force) return
    if (p.wins[zone] || active < nextTry) return
    const strong = T.boosts > 0.5 || rand() < 0.5
    const need = b.def.hp / (R.grip(p, zone) * rate(T.boss) * (strong ? 1 + (SHOP.strong.mult - 1) * 0.6 : 1))
    if (need > T.ready) return
    if (strong && !R.boosted(p, 'strong', now) && p.coins > R.shopPrice(p, 'strong')) send('shop', { k: 'strong' })
    fights.bossTries++
    doing = 'boss'
    put(b.x, b.z + 5)
    const t0 = now
    let seen = null
    let safe = true
    while (b === w.bosses[zone] && b.state !== 'gone' && now - t0 < 330000) {
      if (s.down) {
        stand()
        doing = 'boss'
        if (now - t0 > 250000 || b !== w.bosses[zone]) break
        put(b.x, b.z + 5)
      }
      const a = b.landing[0]
      if (a && a !== seen) {
        seen = a
        safe = rand() < T.dodge
      }
      if (a && safe) s.safeUntil = Math.max(s.safeUntil, a.at + 60)
      s.x = b.x
      s.z = b.z + 4.5
      send('punch', { i: 'boss' })
      wait(R.punchEvery(p) / T.boss, 0.1)
      rescue()
    }
    waitFallen()
    fights.bossSecs.push((now - t0) / 1000)
    if (!p.wins[zone]) nextTry = active + 600
    else wait(T.wise ? 2 : 8)
  }

  // --- The tutorial: a new player reads, looks around and hesitates ---
  const read = (sec) => wait(sec * (T.wise ? 0.3 : 0.7 + rand() * 0.6))
  doing = 'hunt'
  read(10)
  while (p.tut <= 3) {
    read(8)
    fight([...s.wild.values()].filter((c) => c.state === 'wild')[p.pets.length ? 1 : 0] ?? [...s.wild.values()][0])
  }
  read(10)
  go('hub')
  read(18)
  while (p.tut === 5) drum(2)
  drum(14)
  read(25)
  go('meadow')

  while (!stop()) {
    const zone = topId()
    if (s.zone !== zone) go(zone)
    if (force) force({ zone, p, s, w, active, enteredAt, dps: rate(T.boss) })
    else tryBoss(zone)
    if (stop()) break
    if (topId() !== zone) {
      // Straight through the new door for a first look.
      if (s.zone === zone) go(topId(), 'door')
      continue
    }
    hunt(T.trip[0] + Math.floor(rand() * (T.trip[1] - T.trip[0] + 1)))
    go('hub')
    tidy()
    shop()
    drum(DRUM.spirit + 5)
    shop()
    if (sessions) pauseIfDue()
  }
  gaps.push([active - lastBig, active, topId()])
  return { seed, type, habit, worlds, days, hours: active / 3600, spent, coins, power, gaps: gaps.sort((a, b) => b[0] - a[0]).slice(0, 5), bigs, fights, army, end: { coins: p.coins, power: p.power, drum: p.drum, plot: p.plot, slots: p.slots, up: p.up, found: R.foundCount(p), worlds: p.worlds.length, zone: topId() } }
}
export { BOSSES, ZONES }
