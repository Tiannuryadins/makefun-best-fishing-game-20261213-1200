# TIDELEDGER: earn 1,500 coins in a five-day fishing season — 24 species across 4 depth zones, a 5-bait diet wheel, tension-and-surge reel fights, tide/weather/hour that move fish and prices, market contracts, rod/line/reel/charm upgrades, a catch ledger, and The Tidekeeper waiting in the abyss

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Tiannuryadins/makefun-best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Tiannuryadins/makefun-best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game for the [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) bounty on make.fun. You have five days on a pier over a living lagoon to earn 1,500 coins — and the tide, the weather and the hour keep rewriting which fish bite, where they swim, and what the market pays for them. Every cast is a read of the water, not a coin flip.

## The systems (all visible in the screenshots)

- **Four depth zones, 24 species** — Shallows, Kelp Beds, Coral Reef and The Abyss, each with its own fish: diets, rarities (Common to Legendary), sizes, prices and behaviours (schooling sprats, shy glass minnows, ambush pike, bottom rays, glow-lured abyss hunters, and The Tidekeeper itself). Every species is drawn in code with its own body, pattern and fins.
- **A five-bait diet wheel** — Worm, Shrimp, Crab, Squid and Glowfly. Fish only truly want their own diet; match the bait to the zone and hour (Glowfly at night, Crab on the bottom) or watch interest stall at a suspicious "?".
- **Cast, jig, hook** — mouse-aimed angle with a dotted trajectory preview, hold-and-release power charge, then work the lure through the zones with W/S depth, A/D nudge and tap-to-jig attraction. A bite flashes ❗ with a short hook window that shrinks for rarer fish.
- **Tension-and-surge reel fights** — hold to reel and tension climbs; the fish telegraphs a surge (⚠), and reeling through it spikes the line toward snapping. Rest to bleed tension while it runs, watch distance and fish stamina, and land it before the line, the hook or the clock gives out.
- **Tide, weather and hour** — a six-phase day (Dawn to Night) tints the lagoon and wakes the night species; the tide gauge crowds the shallows at low water and lifts deep fish at high; five weathers (Calm, Breeze, Rain, Storm, Fog) multiply bite rates and market prices, so a storm day is bad fishing and great selling.
- **Counted catch, contracts and market** — every landed fish is weighed, valued and counted into the hold with a combo streak bonus; three daily market contracts pay bonus coins for named species; the Tide Market sells the hold, restocks bait packs, and upgrades rod, line, reel and luck charm through five tiers each.
- **The catch ledger** — a 24-slot collection book recording species found, counts and best weights, with undiscovered silhouettes hinting zone and diet.
- **A five-day season** — 180-second days, a 1,500-coin goal, day-end market buy-out, and a final rank from Bait Boy to Tidekeeper of the Lagoon. Keyboard + mouse, pause, synthesized WebAudio blips, no files, no network.

## How to play

`node serve.ts`, then open http://localhost:8080. Click or press ENTER to start. Aim with the mouse (or arrow keys), hold SPACE/mouse to charge the cast, release to throw. Keys 1–5 pick bait. In the water: W/S depth, A/D nudge, tap SPACE to jig, press SPACE the instant ❗ flashes. In the fight: hold to reel, release through surges. B opens the Tide Market (S sells, Q/W/E/R upgrade, 1–5 buy bait), L the ledger, P pause, M mute.

## Files

- `game/index.html` — the page; `game/src/main.js` — the whole game (species/bait/weather data, casting and lure physics, fish behaviour and interest model, tension fight, tide/weather/day cycles, contracts, market, ledger, procedural canvas art, synthesized audio, screenshot staging via `?shot=title|fight|ledger|market`).
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored `vendor/makefun-game.ts`, copied unchanged from the kit).
- `shots.json` — the four screenshot scenes.
