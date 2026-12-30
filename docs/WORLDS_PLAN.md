# Ten worlds: the plan

Names and all numbers live in `src/shared/balance.js`, places in `src/shared/layout.js`. This file says what
things look like and why. `docs/simulation.txt` holds the last full simulation.

## Creatures (Index order; the 6th is the boss)

| World | # | Creature | Rarity | Body (rig) | Look | Moves and fights |
|---|---|---|---|---|---|---|
| Meadow | 1 | Budling | Common | hop | round leaf bud with a sprout | hops, bumps |
| | 2 | Sparkfang | Common | quad | dark wolf with blue sparks | darts, lightning |
| | 3 | Boulder Boar | Uncommon | quad | boar under mossy boulders | heavy, charges |
| | 4 | Bladeleaf Mantis | Uncommon | bug | tall mantis, leaf blades | stalks, slashes |
| | 5 | Solwyrm | Rare | quad | white and gold winged goat | shy, shoots light |
| | 6 | The Grovewarden | BOSS | golem | bark giant, two trees on its back | see bosses |
| | 7 | Bramblehide | Epic | biped | violet bear grown through with thorns | heavy, stomps |
| | 8 | Petalynx | Legendary | quad | slender lynx with a fan of petal tails | darts, spins |
| Canyon | 1 | Prickle | Uncommon | hop | cactus with a flower hat | hops, spins thorns |
| | 2 | Sandscoot | Uncommon | quad (low) | frilled lizard | darts, bites |
| | 3 | Geodillo | Rare | quad | armadillo with crystals | heavy, rolls in |
| | 4 | Dunestrider | Rare | quad | long-legged camel with a saddle rug | stalks, spits |
| | 5 | Emberkit | Epic | quad | fox with a fire tail | shy, throws embers |
| | 6 | The Dune Tyrant | BOSS | scorpion | giant scorpion | see bosses |
| | 7 | Sunmane | Legendary | quad | sphinx lion with a sun mane | stalks, claws |
| | 8 | Scarabex | Mythic | bug (hovers) | jewelled scarab carrying a small sun | flies, dives |
| Peaks | 1 | Snowpip | Uncommon | hop | fat penguin chick, knitted scarf and bobble hat | hops, bumps |
| | 2 | Frosthare | Uncommon | quad | hare with huge ice-crystal ears | darts, bites |
| | 3 | Glacram | Rare | quad heavy | shaggy ram, curled horns of blue ice | heavy, charges |
| | 4 | Sleetowl | Rare | fly | round snowy owl, icicle brows | flies, dives |
| | 5 | Tuskberg | Epic | quad heavy | small mammoth with an iceberg on its back, trunk | heavy, stomps |
| | 6 | Old Rimefang | BOSS | golem | hunched yeti, ice-spike back, long beard, one broken horn | see bosses |
| | 7 | Aurorelk | Legendary | quad | tall elk, antlers glowing like northern lights | shy, shoots |
| | 8 | Cryowyrm | Mythic | serpent (hovers) | dragon of ice plates with a frill | slithers, frost breath |
| Hollow | 1 | Glowcap | Rare | hop | thin walking mushroom, lantern cap | hops, bumps |
| | 2 | Mossnail | Rare | slug | snail whose shell is a mossy cottage with lit windows | crawls, spits |
| | 3 | Duskbat | Epic | fly | round bat, huge ears, patched wings | flies, dives |
| | 4 | Croakle | Epic | hop | wide frog with a lily crown and glowing belly | leaps, stomps |
| | 5 | Silkshade | Legendary | bug (8 legs) | velvet spider with a moon on its back | stalks, slashes |
| | 6 | The Sporemother | BOSS | golem | mushroom queen: wide spotted cap, root skirt, long arms | see bosses |
| | 7 | Wispmoth | Mythic | fly | great moth, eye-spots that glow | shy, shoots dust |
| | 8 | The Hollow Eye | Secret | float | one large eye in a ring of dark roots, tentacles | floats, zaps |
| Ocean | 1 | Clawdius | Rare | bug | crab with one giant claw and a tiny crown shell | sidesteps, pinches |
| | 2 | Jellume | Rare | float | glowing jellyfish, frilled bell | floats, zaps |
| | 3 | Reefback | Epic | quad low heavy | turtle carrying a coral garden | crawls, stomps |
| | 4 | Lurelight | Epic | swim | anglerfish, lamp, needle teeth | swims, bites |
| | 5 | Manta Regent | Legendary | fly | wide manta with royal markings, long tail | glides, dives |
| | 6 | The Drowned Leviathan | BOSS | swim | armoured whale-serpent with barnacles, a wreck's mast in its back | see bosses |
| | 7 | Stormfin | Mythic | swim | swordfish-shark, lightning fins | darts, rams |
| | 8 | Abyssling | Secret | float | black octopus with star-lit skin | floats, spins |
| Volcano | 1 | Ashling | Epic | hop | sooty imp, flame hair | hops, throws fire |
| | 2 | Magmite | Epic | slug | lava blob with a cooled rock shell | crawls, spits |
| | 3 | Obsidrake | Legendary | quad | black glass drake, short wings | stalks, bites |
| | 4 | Basaltusk | Legendary | quad heavy | rhino of basalt columns, molten horn | heavy, charges |
| | 5 | Pyrrhawk | Mythic | fly | phoenix with streaming tail feathers | flies, dives |
| | 6 | The Caldera King | BOSS | golem | lava giant, a smoking crater for a head, crown of rock | see bosses |
| | 7 | Smouldercoil | Secret | serpent | armoured fire centipede, many legs | slithers, whirls |
| | 8 | Emberheart | Eternal | float | burning crystal heart, circling stones | floats, zaps |
| Jungle | 1 | Raptail | Epic | biped | small feathered raptor | darts, bites |
| | 2 | Tribloom | Legendary | quad heavy | triceratops, flower frill | heavy, charges |
| | 3 | Vinewing | Legendary | fly | pterosaur with leaf wings and a long crest | flies, dives |
| | 4 | Stegothorn | Mythic | quad heavy low | stegosaurus with amber plates and a thorn club | crawls, tail spin |
| | 5 | Idol Ape | Mythic | biped | gold temple monkey with a stone mask | leaps, stomps |
| | 6 | Old King Rex | BOSS | biped heavy | overgrown tyrannosaur, moss, vines, tiny crown | see bosses |
| | 7 | Jadecoil | Secret | serpent | feathered jade serpent | slithers, spits |
| | 8 | Chronosaur | Eternal | quad | long-necked giant with a sundial ruin on its back | stalks, shoots |
| Isles | 1 | Cumulamb | Legendary | hop | lamb made of cloud | hops, bumps |
| | 2 | Kitefin | Legendary | swim | koi with kite tails and ribbons | swims, spins |
| | 3 | Galehorse | Mythic | quad | horse, mane and tail of wind | darts, charges |
| | 4 | Skycalf | Mythic | swim | baby sky whale, a tiny island with a tree on it | floats, spouts |
| | 5 | Thunderpuff | Secret | float | grumpy storm cloud with drums | floats, lightning |
| | 6 | Tempest, the Storm Roc | BOSS | fly | huge thunder bird, bolt feathers, gold crest | see bosses |
| | 7 | Prismwing | Eternal | fly | dragonfly with four stained-glass wings | shy, shoots light |
| | 8 | Celestial Long | Divine | serpent (hovers) | white and gold sky dragon, whiskers, pearl | slithers, dives |
| Sanctum | 1 | Twin Duskjackal | Legendary | quad | two-headed jackal, silver collars | darts, bites |
| | 2 | Runehorn | Legendary | biped heavy | minotaur monk, glowing rune horns | stalks, charges |
| | 3 | Templion | Mythic | quad heavy | stone guardian lion with curls, one paw on a ball | heavy, stomps |
| | 4 | Moonhare | Mythic | hop | white rabbit with a wooden hammer | hops, bumps |
| | 5 | Umbrakin | Secret | quad low | shadow panther, crescent marks | prowls, slashes |
| | 6 | Seraphex, Keeper of the Moon | BOSS | golem + wings | winged stone gargoyle, moon halo, staff arms | see bosses |
| | 7 | Silverback Sage | Eternal | biped heavy | old silver gorilla with beads and lantern | heavy, throws moonlight |
| | 8 | Lunacorn | Divine | quad + wings | winged unicorn of moonlight | shy, zaps |
| Godfall | 1 | Gildhound | Legendary | quad | greyhound in gold armour | darts, bites |
| | 2 | Cherubyte | Legendary | fly | chubby winged golden lion cub with a tiny bow and halo | flies, shoots |
| | 3 | Relicrab | Mythic | bug | crab carrying a broken temple | stalks, slashes |
| | 4 | Aureagle | Mythic | fly | eagle with a laurel and sun wings | shy, dives |
| | 5 | The Blind Oracle | Secret | float | porcelain mask with two floating hands, blindfold | floats, zaps |
| | 6 | Aurelion, the Fallen Titan | BOSS | golem | cracked golden titan, broken halo, one arm of light | see bosses |
| | 7 | Hydra Regis | Eternal | quad heavy | three-headed crowned hydra | heavy, spits |
| | 8 | The First Light | Divine | serpent (hovers) | seraph dragon of light, many small wings | slithers, whirls |

## Bosses

Everyone has at least 3 attacks, one of its own, and one more below half health.

| Boss | Attacks | Own attack | Below half |
|---|---|---|---|
| The Grovewarden | slam, falling rocks, root line | **Bloom**: a flower of six petals, safe between them | faster |
| The Dune Tyrant | slam, claw line | **Stings**: six strikes that follow you | rockfall |
| Old Rimefang | slam, ice rocks | **Avalanche**: lanes sweep across the arena | frost breath |
| The Sporemother | spore breath, slam | **Spore field**: fourteen clouds, find the gap | stings |
| The Drowned Leviathan | water line, rocks | **Tide**: rings run outward, step behind them or jump | breath |
| The Caldera King | slam, lava bombs | **Eruption**: turning spokes of fire | stings |
| Old King Rex | bite cone, stomp | **Rampage**: three charges in a row | rockfall |
| Tempest | gust line, wing cone | **Thunder**: a checkerboard, then its other half | tide |
| Seraphex | slam, stings | **Eclipse**: half the arena, then the other half | eruption |
| Aurelion | light line, falling stars, spokes | **Judgement**: all but one circle of light burns | avalanche |

## Economy in short

- Each world raises creature health, power, income and prices together (about 5x). Upgrades, drums, camps
  and slots open world by world (`CAPS`), so every world has its own shopping list.
- A drum can teach only so much Power (`teaches`), and a boss asks for what the last drum of its world
  teaches. That keeps boosts and luck from skipping hours, and makes Coins, Power, pets and
  upgrades all matter.
- The drum takes one beat every second, and a beat pays for that time, so clicking fast earns nothing extra.
- Pets have health. The typical player sees one fall about once an hour and saves four of five; boss health
  allows for pets that drop out of the fight (`FIGHT` in `tools/calibrate.mjs`).
- The drum cools down while it is beaten and warms up while the player fights (`DRUM.spirit`).
- `npm run simulate` plays all worlds with the real rules for four kinds of player;
  `node tools/calibrate.mjs --write` sets boss health, creature health and drum prices from what the
  typical player can really do.

### What the simulator says (36 runs each, `docs/simulation.txt`)

| Player | Result |
|---|---|
| Typical, non-stop | every world and every total within 15% of the table in the task; Godfall after about 28 hours |
| Fastest, non-stop | quickest of 36 runs enters Godfall after 24:38 |
| Regular, 4 hours a day | Jungle and Godfall at the end of days 2 and 4 in every run; often one world ahead of plan on days 1 and 3 |
| Light, 1 hour a day | Godfall on day 7 to 9, never more than 2 days in one world |

Runs differ by about 30 minutes at the end, so look at 24 seeds or more before trusting a change.

## Quests, examples

Meadow: Summon 2 Budling, Buy 1 upgrade, Find the Lily Pond, Drum for 1 min, Beat 6 creatures, Open a treasure
chest, Raise a pet to level 5, Beat The Grovewarden. Every world has a chain of 12 in its own order and with its
own creatures and landmarks; the 6th and the 12th give a Mystery Soul. The hunting bounty (beat 30 creatures in
the newest world) never ends, so there is always a small reward ahead. Three daily quests with one swap, and a
gift track of seven days that pauses when a day is missed.

## After Godfall: a rebirth idea (proposal only, nothing is built)

- **Ascend** at the Fuse Altar after beating Aurelion. The player keeps pets, the Index, sizes, stars, landmarks
  and camp looks, and starts again in the Meadow with Coins, Power, drum, slots and upgrades reset.
- Each ascension gives a **Star of Dawn**: +25% Coins and Power, one choice of a lasting perk (an extra army slot,
  a warmer drum, better luck, faster pets), and a new border for the camp and name.
- Pets keep their level but sleep until their world is open again, so early worlds stay a game and not a formality.
- Expected length: second run about 40% of the first, then shorter; leaderboards get an "Ascensions" column.
- Risk: it must never be needed to finish the Index, and must ask twice before it resets anything.

## Save migration (version 1 to 2)

Coins, Power, pets, slots, upgrade levels, open worlds and wins stay. Shroomp became the Bladeleaf Mantis and
Bloomboar the Boulder Boar (same id). An old drum or camp becomes the first new one that is at least as good.
Index entries per size become one per creature plus the sizes found. Old Index rewards that were reached but
not taken are paid once. A boss beaten before opens the world built since.

## Risks

- Boss health and prices assume one player; several fighters scale the boss, not the prices.
- Long events with doubled Coins shorten the game by about a third (`docs/simulation.txt`).
- Phone performance can only be emulated here.

## Check on a real phone

Phone results so far are emulated (Chrome, 4x slower processor, 390x844 and 844x390). Please try on a device:

1. First visit on mobile data: time until the first punch, and that sound starts with the first touch.
2. A boss fight with friends (six players if possible): smooth, red warnings visible above the thumbs, in portrait
   and landscape.
3. Hold PUNCH and the drum for a minute; drag the camera at the same time.
4. The Index in portrait: swipe the worlds, tap a creature, close the sheet.
5. Lock the phone for a minute and come back: picture, sound and connection return.
6. Walk through a door on a slow connection: the travel screen hides the loading.
7. Notch and rounded corners: nothing cut off, nothing under Bloxity's buttons.
8. Twenty minutes of play: battery heat, and whether the picture gets coarser (automatic quality).
