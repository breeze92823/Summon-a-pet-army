# Summon a Pet Army: frontend

Punch creatures, summon them as pets, earn Coins in your camp, drum for Power, beat bosses, open zones. The build plan is `../BUILD_PROMPT.md`; the root `../CLAUDE.md` rules always apply (nothing may cost Gems or Robux).

Three.js (vanilla) + Vite + Rapier + the Colyseus client. Everything visible and audible is made in code; the only model file is the Bloxity base rig `public/avatars/player.glb`. Server: `../Summon-a-pet-army-backend`.

- `npm run dev`, `npm run build`, `npm run simulate` (economy: minutes to each milestone against the targets), `npm run sync:shared` (**run after any change in `src/shared/`**: copies it to the server; a server test fails when the copies differ).
- The dev page is told `env: 'local'` by `vite.config.js` and joins `ws://localhost:2567` (`GAME_SERVER=...` picks another). Without that server, or with `?offline`, it plays offline. `?clean` hides the performance overlay. `VITE_DEV_MODE=true` skips the SDK.
- In dev, `window.__game` has the state; `await import('/dev/driver.js')` adds `T` (scripted player: `T.near(i)`, `T.kill(i)`, `T.click('SUMMON')`, `T.go('hub')`, `T.drum(n)`, `T.cheat(p => ...)` offline only). `dev/browser.mjs` drives a headless Chrome for real-size screenshots, touch and CPU throttling. `/dev/gallery.html?id=budling&angle=30&state=walk` shows models up close.

## The one big idea: shared rules
`src/shared/` is the game, without graphics or network:
- `balance.js`: EVERY number and display name (species, sizes, zones, bosses, costs, tutorial, shop, event knobs). Rename creatures here.
- `layout.js`: places (camps, pads, buildings, wild spawn points). Client builds from it, server checks against it.
- `rules.js`: pure functions on a saved profile (income, damage, prices, `loadProfile` repair and migration).
- `world.js`: `GameWorld`, the authority. `handle(player, type, msg)` checks every request, `tick()` runs time, `out()` sends. The server runs it per room; `net/local.js` runs the same class in the page for offline play.

The client never changes Coins, Power, pets or unlocks. It sends requests (`G.link.send`) and draws the answers (`handlers` in `main.js`). Only effects are predicted: a punch uses the same formulas and dice (`critRoll`), then `punched` settles it.

## Files (`src/`)
- `main.js`: boot, settings, travel, server messages, frame loop. `game/ctx.js`: `G` (shared handles) and `me` (local player), small event bus.
- `game/`: `combat` (punching, hit feel), `wildlife` (own wild creatures: wander, notice, chase), `boss` (body, ground warnings), `pets` (`Squad`, `penWalk`), `summon` (card and summoning), `camps` (pens, income pops, drum), `tutorial` + `guide` (banner logic, arrows), `avatar` (a dressed player), `crowd` (other players, chat bubbles).
- `creatures/`: `models` (voxel builders; add a species = one builder + one `SPECIES` entry), `rigs` (animations per body type), `view` (one creature), `batch` (ALL creature parts are one `BatchedMesh`: one draw call; glow is packed in the colour's alpha).
- `zones/`: `index` (load and free one zone), `kit` (cliffs, trees, pads), `meadow`, `canyon`, `hub`, `plot`, `buildings`. Static scenery goes through `gfx/builder.js`, which merges it into a few chunks.
- `gfx/`: `materials` (one stud material for the whole world, colours are vertex colours), `voxel` (greedy mesher), `fx` (particles, numbers, labels: one draw call each).
- `ui/`: `hud`, `windows`, `plates`, `portraits`, `layout` (places the HUD around Bloxity's reserved areas and the thumbs), `style.css`.
- `net/`: `index` (server or offline), `remote` (join, retry, reconnect, sign-in, room links), `local`.
- `audio.js`: synth recipes and note lists, one context, limiter, voice caps, one music track. `lighting.js`: sky, sun, day and night. `perf.js`: overlay and automatic quality. `bloxity.js`: every SDK call and the only place with Bloxity URLs. `avatar/`: rig, animator, look loader, `merge` (one mesh per player).

## Rules for changes
- **Bloxity**: SDK calls only in `bloxity.js`, never throwing. Never detect the environment from a hostname, never write a Bloxity URL elsewhere. Never build menu, chat, emote, avatar, invite, leaderboard or sign-in buttons, and keep the HUD out of the reserved areas. Never bind P.
- **Phones first**: every action has a touch path, tap targets at least 44 px, no hover-only actions, `env(safe-area-inset-*)`. Check 360x640, 390x844, 844x390, 640x360, 768x1024, 1920x1080: HUD, thumb controls and tutorial must not overlap.
- **Budget**: phone under 120 draw calls and 200K triangles, desktop under 250 and 600K. No objects or arrays made per frame, pool everything, dispose a zone's own geometry and textures on leaving.
- **Middle of the screen stays clear** while playing; popups there are short and let touches through.
- Studs are textures, never meshes. Audio is original or CC0 and listed in `CREDITS.md`.
