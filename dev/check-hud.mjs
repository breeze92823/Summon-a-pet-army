// Dev only: looks for HUD parts that overlap each other, the thumb controls or leave the screen, at
// every size the game supports, in play, in a boss fight and in the tutorial.
// node dev/check-hud.mjs [folder for pictures]   (needs the dev server; PORT=5241)
import { launch, sleep } from './browser.mjs'
const out = process.argv[2]
const SIZES = [[360, 640, 1], [390, 844, 1], [640, 360, 1], [844, 390, 1], [768, 1024, 1], [1920, 1080, 0]]
const b = await launch()
let bad = 0
const measure = `
  const pick = { army: '.banner.army', home: '.banner.home', index: '.banner.index', shop: '.banner.shop', coins: '.pill.coins', power: '.pill.power', clock: '.clock', goal: '.goal', boss: '.boss', tut: '.tut', hp: '.hp', boosts: '.boosts' }
  const r = {}
  for (const [k, q] of Object.entries(pick)) { const e = document.querySelector(q); if (!e || !e.offsetParent || !e.children.length && k !== 'hp') continue; const c = e.getBoundingClientRect(); if (c.width > 2 && c.height > 2) r[k] = [c.left, c.top, c.right, c.bottom] }
  const touch = document.querySelectorAll('#touch button, #touch .stick, .touch button, [class*=stick]')
  let n = 0
  for (const e of touch) { const c = e.getBoundingClientRect(); if (e.offsetParent !== null && c.width > 20) r['thumb' + n++] = [c.left, c.top, c.right, c.bottom] }
  return r`
await Promise.all(SIZES.map(async ([w, h, touch]) => {
  const p = await b.page({ w, h, touch: !!touch, context: true, url: `http://127.0.0.1:${process.env.PORT ?? 5241}/?offline&clean` })
  const look = async (state) => {
    const r = await p.run(measure)
    const names = Object.keys(r)
    for (const [i, a] of names.entries()) {
      const A = r[a]
      if (A[0] < -1 || A[1] < -1 || A[2] > w + 1 || A[3] > h + 1) console.log(`${w}x${h} ${state}: ${a} leaves the screen ${A.map(Math.round)}`, bad++)
      for (const c of names.slice(i + 1)) {
        const C = r[c]
        const x = Math.min(A[2], C[2]) - Math.max(A[0], C[0])
        const y = Math.min(A[3], C[3]) - Math.max(A[1], C[1])
        if (x > 3 && y > 3 && !(a.startsWith('thumb') && c.startsWith('thumb'))) console.log(`${w}x${h} ${state}: ${a} and ${c} overlap by ${Math.round(x)}x${Math.round(y)}`, bad++)
      }
    }
    if (out) await p.shot(`${out}/hud_${w}x${h}_${state}.jpg`)
  }
  await p.ready()
  await sleep(0.8)
  await look('tutorial')
  await p.run(`await T.cheat((p) => { p.tut = 7; p.coins = 98765432; p.power = 3e12; p.rested = 900; p.met = ['meadow']; p.pets = [{ id: 1, s: 'solwyrm', z: 2, x: 0 }]; p.active = [1]; p.boosts = { luck: Date.now() + 5e5, coins2: Date.now() + 5e5 } }); T.day()`)
  await sleep(1)
  await look('play')
  await p.run(`await T.cheat((p) => { p.power = 3e5 }); __game.place(3, -57, Math.PI); __game.setView(0, 0.3, 18)`)
  await sleep(1.6)
  await p.run(`T.near('boss', 5); __game.inputState.action = true; await T.sleep(1.2); __game.inputState.action = false`)
  await look('boss')
  if (p.errors.length) console.log(w, h, p.errors.slice(0, 3).join('\n'), bad++)
}))
console.log(bad ? `${bad} problem(s)` : 'HUD ok at every size')
b.close()
process.exit(bad ? 1 : 0)
