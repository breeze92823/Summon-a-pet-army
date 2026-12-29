---
gameSlug: summon-a-pet-army
clientDir: Summon-a-pet-army
buildCommand: npm run build
distDir: dist
canDie: true
hasScore: true
rewards: true
videoItems: false
notApplicable:
  gems: Nothing in this game is sold for Gems or Robux, by the owner's decision.
  gameStore: Same reason, there is nothing to sell for Gems.
  hub: This game is not a platform hub.
  partyApi: Hosted on Bloxity behind the matchmaker, which keeps parties and friends rooms together by itself.
---

# Notes for reviewers

- **canDie: true.** At 0 health the player is knocked out. The Bloxity death screen runs the Respawn button; a revive video is offered next to it. A knockout costs no pets and no Coins.
- **hasScore: true.** Boards: `income` (Highest Income, weekly), `power` (Total Power, weekly), `discovered` (Creatures Discovered, all time). Submitted by the game server only.
- **videoItems: false for now.** The code is ready on both sides. Four items are proposed in `src/shared/balance.js` (`VIDEO.items`) and are not declared until the owner approves them (`VIDEO.approved`).
- **Screens for ads:** `panel` (army, index, shop, upgrades and similar windows) and `gameplay`. Banners during gameplay are not requested.
- **Event knobs:** coinsMultiplier, powerMultiplier, rareMultiplier, moveSpeed, jumpPower, gravity, timeOfDay, weather. Declared and followed by the server.
