// Dev only: a scripted player for checks. In the console: await import('/dev/driver.js')
const g = window.__game
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000))
export const T = {
  sleep,
  near(i, d = 2) {
    const w = i === 'boss' ? { x: g.boss.x, zz: g.boss.z } : g.wild.get(i)
    const p = g.player.position
    const a = Math.atan2(p.x - w.x, p.z - w.zz)
    g.place(w.x + Math.sin(a) * d, w.zz + Math.cos(a) * d, a + Math.PI)
  },
  async kill(i, max = 30) {
    const t = performance.now()
    while (g.wild.get(i)?.state === 'wild' && performance.now() - t < max * 1000) {
      const w = g.wild.get(i)
      if (Math.hypot(w.x - g.player.position.x, w.zz - g.player.position.z) > w.r + 2.6) T.near(i)
      g.inputState.action = true
      await sleep(0.05)
    }
    g.inputState.action = false
    return [g.wild.get(i)?.state, +((performance.now() - t) / 1000).toFixed(1)]
  },
  click: (text) => {
    const b = [...document.querySelectorAll('#ui button')].find((x) => x.textContent.trim().toUpperCase().includes(text) && x.offsetParent !== null)
    b?.click()
    return !!b
  },
  async drum(n) {
    for (let i = 0; i < n; i++) {
      g.inputState.tapped++
      g.inputState.lastTap = performance.now()
      await sleep(0.2)
    }
  },
  state: () => JSON.stringify({ zone: g.me.zone, tut: g.me.p.tut, coins: Math.round(g.me.p.coins), power: Math.round(g.me.p.power), pets: g.me.p.pets.length, active: g.me.p.active.length, hp: Math.round(g.me.hp), info: g.info(), audio: { ...g.audio.debug(), tap: undefined } }),
}
window.T = T
// Offline only: edits the local save through the rules' own objects.
T.cheat = async (change) => {
  const w = g.G.link.world
  const s = w.players.get('local')
  change(s.p, s)
  for (const k of Object.keys(s.p)) s.dirty.add(k)
  w.flush(s)
  await sleep(0.1)
}
T.go = async (zone) => {
  if (zone !== 'hub' && g.me.zone !== 'hub') await T.go('hub')
  if (zone === 'hub') g.travel('hub')
  else {
    const L = await import('/src/shared/layout.js')
    const p = L.padOf(zone)
    g.place(p.x, p.z)
    g.travel(zone)
  }
  for (let i = 0; i < 80 && (g.me.zone !== zone || g.G.travelling); i++) await sleep(0.1)
  await sleep(0.3)
}
T.day = () => {
  g.lighting.setNight(false, true)
  g.lighting.setNight = () => {}
}
