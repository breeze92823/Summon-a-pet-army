// Dev only: pictures of the creature gallery without opening a browser window.
// node dev/shoot.mjs out.jpg "zone=canyon&angle=30" ["zone=canyon&angle=200" ...]   (needs npm run dev; PORT=5173)
import { launch, sleep } from './browser.mjs'
const [out, ...queries] = process.argv.slice(2)
const b = await launch()
await Promise.all(queries.map(async (q, i) => {
  const p = await b.page({ w: 1400, h: 800, url: `http://127.0.0.1:${process.env.PORT ?? 5241}/dev/gallery.html?${q}` })
  for (let k = 0; k < 60 && !(await p.run('return !!window.ready').catch(() => false)); k++) await sleep(0.25)
  await sleep(1)
  if (p.errors.length) console.log(q, p.errors.slice(0, 3).join('\n'))
  if (i === 0) console.log((await p.run('return window.models?.()').catch(() => []))?.map((m) => `${m.id} parts ${m.parts} tris ${m.tris} h ${m.h} wide ${m.wide}`).join('\n'))
  await p.shot(queries.length > 1 ? out.replace(/(\.\w+)$/, `${i}$1`) : out)
}))
b.close()
process.exit(0)
