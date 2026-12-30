# Summon a Pet Army: frontend

Punch creatures, summon them as pets, earn Coins in your camp, drum for Power, beat bosses, walk through their doors into ten worlds. The build plan is `../BUILD_PROMPT.md`, the ten worlds are planned in `docs/WORLDS_PLAN.md`; the root `../CLAUDE.md` rules always apply (nothing may cost Gems or Robux).

Three.js (vanilla) + Vite + Rapier + the Colyseus client. Everything visible and audible is made in code; the only model file is the Bloxity base rig `public/avatars/player.glb`. Server: `../Summon-a-pet-army-backend`.

- `npm run dev`, `npm run build`, `npm run simulate` (plays all ten worlds with the real rules for four kinds of player and compares with `tools/targets.mjs`; `-- --seeds=24 --events`, `--only=typical`), `node tools/calibrate.mjs --write` (sets boss and creature health and drum prices from what the typical player can do; run it twice after changing the economy, then simulate), `npm run sync:shared` (**run after any change in `src/shared/`**: copies it to the server; a server test fails when the copies differ).
- The dev page is told `env: 'local'` by `vite.config.js` and joins `ws://localhost:2567` (`GAME_SERVER=...` picks another). Without that server, or with `?offline`, it plays offline. `?clean` hides the performance overlay. `VITE_DEV_MODE=true` skips the SDK.
- In dev, `window.__game` has the state; `await import('/dev/driver.js')` adds `T` (scripted player: `T.near(i)`, `T.kill(i)`, `T.click('SUMMON')`, `T.go('hub')`, `T.drum(n)`, `T.cheat(p => ...)` offline only). `dev/browser.mjs` drives a headless Chrome for real-size screenshots, touch and CPU throttling. `/dev/gallery.html?zone=canyon&angle=30&state=walk` shows models up close; `node dev/shoot.mjs` and `node dev/shootzone.mjs <zone> out.jpg` photograph creatures and worlds, `node dev/check-hud.mjs` finds HUD overlaps at every screen size (they need the dev server, `PORT=5241`).

## The one big idea: shared rules
`src/shared/` is the game, without graphics or network:
- `balance.js`: EVERY number and display name (worlds, 80 species, sizes, bosses, costs, quests, shop, event knobs). Rename creatures here. A creature's numbers = its place in the world (`SLOTS`) x the world's `scale`.
- `layout.js`: places (camps, pads, buildings; per world the spawns, landmarks, arena, door). Client builds from it, server checks against it.
- `rules.js`: pure functions on a saved profile (income, damage, prices, quests, time away, `nextGoal` and `advice`, `loadProfile` repair and migration).
- `world.js`: `GameWorld`, the authority. `handle(player, type, msg)` checks every request, `tick()` runs time, `out()` sends. The server runs it per room; `net/local.js` runs the same class in the page for offline play.

Own pets have health (`PET` in `balance.js`): `s.hurt` holds the pets below full health, for this visit only (never saved). They fight only while their player punches (`PET.stay`). At 0 health `R.mortal` pets fall and are lost unless their player stands beside them in time; the others faint and rest. The rescue timer stops when the player's game is silent, and nobody loses the last pet. The drum takes one beat per `DRUM.cooldown`; a beat pays for the time since the last one.

The client never changes Coins, Power, pets or unlocks. It sends requests (`G.link.send`) and draws the answers (`handlers` in `main.js`). Only effects are predicted: a punch uses the same formulas and dice (`critRoll`), then `punched` settles it.

## Files (`src/`)
- `main.js`: boot, settings, travel, server messages, frame loop. `game/ctx.js`: `G` (shared handles) and `me` (local player), small event bus.
- `game/`: `combat` (punching, hit feel), `wildlife` (own wild creatures: gaits, notice, chase), `strike` (what each kind of attack throws around), `boss` (entrance film, body, attacks), `treasure` (chests), `goals` (goal tracker, arrows), `pets` (`Squad`, `penWalk`), `summon` (card and summoning), `camps` (pens, income pops, drum), `tutorial` + `guide` (banner logic, arrows), `avatar` (a dressed player), `crowd` (other players, chat bubbles).
- `creatures/`: `worlds/<zone>.js` (eight voxel builders per world, loaded with the world), `kit` (parts, pairs, eyes), `models` (registry), `rigs` (animations per body type; its header lists the part names), `view` (one creature), `batch` (ALL creature parts are one `BatchedMesh`: one draw call; glow is packed in the colour's alpha).
- `zones/`: `index` (load and free one zone), `kit` (cliffs, valley walls, `scatter`, trees, pads), `gate` (boss arena, the door, the arch back), one file per world exporting `build(detail)`, `hub`, `plot`, `buildings`. Static scenery goes through `gfx/builder.js`, which merges it into a few chunks.
- `gfx/`: `materials` (one stud material for the whole world, colours are vertex colours), `voxel` (greedy mesher), `fx` (particles, numbers, labels: one draw call each), `warn` (all boss warnings in one draw call).
- `ui/`: `hud`, `windows`, `plates`, `portraits` (pictures, filled in when a model arrives), `preview` (the one live 3D picture, drawn by the game's renderer), `layout` (places the HUD around Bloxity's reserved areas and the thumbs), `style.css`.
- `net/`: `index` (server or offline), `remote` (join, retry, reconnect, sign-in, room links), `local`.
- `audio.js`: synth recipes and note lists, one context, limiter, voice caps, one music track. `lighting.js`: sky, sun, day and night. `perf.js`: overlay and automatic quality. `bloxity.js`: every SDK call and the only place with Bloxity URLs. `avatar/`: rig, animator, look loader, `merge` (one mesh per player).

## Things that are easy to break
- **A model may not be loaded yet.** Pets come from any world. `CreatureView` waits by itself; elsewhere ask `hasModel(id)` before `model(id)`, and use `pic(id)` for pictures.
- **Doors are personal**: `zone.door.set()` follows `me.p.zones`. The server checks every trip (`travel` with `by: 'door' | 'back'`).
- **Boss attacks** are shapes (`SHAPES` in `world.js`: disc, ring, line, cone); the server decides hits with `inShape`, `gfx/warn.js` draws the same shapes. A new kind needs a `MOVES` entry in `game/boss.js`.
- A new world = `ZONES`, `ROSTER`, `BOSSES`, `QUESTS` (balance), `WILD` (layout), `SKIES` (config), a creature file, a zone file, a track, a boss theme and a roar (audio), a pad symbol (kit).
- Changing the saved profile: raise `SAVE_VERSION`, add the step to `migrate` in `rules.js`.

## Rules for changes
- **Bloxity**: SDK calls only in `bloxity.js`, never throwing. Never detect the environment from a hostname, never write a Bloxity URL elsewhere. Never build menu, chat, emote, avatar, invite, leaderboard or sign-in buttons, and keep the HUD out of the reserved areas. Never bind P.
- **Phones first**: every action has a touch path, tap targets at least 44 px, no hover-only actions, `env(safe-area-inset-*)`. Check 360x640, 390x844, 844x390, 640x360, 768x1024, 1920x1080: HUD, thumb controls and tutorial must not overlap.
- **Budget**: phone under 120 draw calls and 200K triangles, desktop under 250 and 600K. No objects or arrays made per frame, pool everything, dispose a zone's own geometry and textures on leaving.
- **Middle of the screen stays clear** while playing; popups there are short and let touches through.
- Studs are textures, never meshes. Audio is original or CC0 and listed in `CREDITS.md`.
