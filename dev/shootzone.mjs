// Dev only: pictures of a world from fixed places, plus what it costs to draw.
// node dev/shootzone.mjs peaks out.jpg   (needs the dev server; PORT=5241) -> out0.jpg .. out5.jpg:
// arrival, middle, arena and door, back toward the arrival, and each landmark.
import { launch, sleep } from './browser.mjs'
const [zone, out] = process.argv.slice(2)
const b = await launch()
const p = await b.page({ w: 1280, h: 720, url: `http://127.0.0.1:${process.env.PORT ?? 5241}/?offline&clean` })
await p.ready()
await p.run(`await T.cheat((p) => { p.tut = 7; p.power = 1e15; p.zones = ['meadow','canyon','peaks','hollow','ocean','volcano','jungle','isles','sanctum','godfall']; p.portals = [...p.zones]; p.met = [...p.zones] ; p.pets = [{ id: 1, s: 'budling', z: 1, x: 0 }]; p.active = [1]; p.nextPet = 2 }); T.day(); await T.go('${zone}'); return 1`)
if ((await p.run('return __game.me.zone')) !== zone) console.log('did not arrive:', p.errors.slice(0, 5).join('\n'))
const L = await p.run(`const L = await import('/src/shared/layout.js'); return L.WILD['${zone}']`)
const views = [[0, 46, 0, 0.24, 15], [0, 0, 0, 0.3, 17], [0, -48, 0, 0.26, 20], [0, -30, Math.PI, 0.3, 17], ...L.places.map((q) => [q.x * 0.62, q.z + 9, Math.atan2(q.x * 0.62 - q.x, 9), 0.3, 16])]
for (const [i, [x, z, yaw, pitch, zoom]] of views.entries()) {
  await p.run(`__game.place(${x}, ${z}, ${yaw} + Math.PI); __game.setView(${yaw}, ${pitch}, ${zoom})`)
  await sleep(1.3)
  await p.shot(out.replace(/(\.\w+)$/, `${i}$1`))
  const s = await p.run('return __game.info()')
  console.log(i, `calls ${s.calls} tris ${s.tris}`)
}
if (p.errors.length) console.log(p.errors.slice(0, 8).join('\n'))
b.close()
process.exit(0)
