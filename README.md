# Turkey Run — Escape Thanksgiving Dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/smrfkeenam-hue/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/smrfkeenam-hue/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving morning. The farmer is coming with his pitchfork, the oven is
hot and the carving knife is out — and this year Biscuit the dog is in on
it too. You are Tom the turkey — run 1000 metres from the farmyard,
through the barn and the kitchen, to the woods at dusk, and be free.

## How to play

- **Run:** the world scrolls; hold → to sprint, ← to ease off.
- **Jump:** ↑ / Space (or the JUMP button, or tap the game) to clear fences,
  pumpkins, crates, ovens and the carving knife.
- **Dash:** Shift / X (or the DASH button) for a short burst. A dash is
  briefly invulnerable, smashes rolling hay bales, and scares Biscuit off.
  Watch the DASH meter in the HUD — it recharges in about 2.5 seconds.
- **Hide:** ↓ (or the HIDE button) near a haystack to duck inside. The
  farmer searches the haystacks one by one, nearest first — and Biscuit
  sniffs them out too. Slip out before either of them pokes yours.
- **Collect corn** for points; golden corn is worth 50. Pickups chain into
  a combo (up to x4) — one hit breaks it. Jump an obstacle with a feather
  to spare for a CLOSE! bonus.
- **The farmer:** he patrols, chases when he spots you, searches when you
  hide, and sprints to corner you near the kitchen. A rolling hay bale
  that reaches him bowls him flat and drops the ALERT meter. Watch it.
- **Biscuit the dog:** runs in from the right and lunges at Tom. Jump him,
  hide from him, or dash straight into him to send him packing.
- **Rolling hay bales:** jump them, dash through them for +15, or let one
  through to flatten the farmer for +30.
- **Falling pots:** in the kitchen, pots drop from the shelves — mind the
  red "!" shadow on the floor.
- **Lives:** 3 hearts. Trip, get grabbed, bowled over or bonked and you
  lose one.
- **Win:** reach 1000 m and escape to the woods. **Lose:** run out of lives
  and become dinner.
- **Medals & skins:** every run earns a medal (Bronze 400 m, Silver 650 m,
  Gold 900 m, Platinum for escaping) and unlocks turkey skins — Pilgrim Tom
  at 400 m, Chef Tom at 650 m, Golden Tom for escaping. Change skins with
  the SKIN button or S. Best distance and medals are saved between runs.
- **Pause:** P. **Sound:** WebAudio synth bleeps, toggle with the SOUND button.

## Stages

1. **Farmyard** — fences, pumpkins, haystacks, Biscuit, rolling bales.
2. **The Barn** — crates, pitchforks, feed sacks, Biscuit again.
3. **The Kitchen** — the oven, the carving knife, falling pots. The farmer
   corners you here — and calls Biscuit in.
4. **The Woods** — dusk, fireflies, freedom, at 1000 m.

## Play it

Open `game/index.html` in a desktop browser. No build step, no network —
every script, style and sound is a file in this repository (sounds are
synthesized live with WebAudio). Screenshots for the entry are staged with
`?shot=title|play|chase|caught` on the page URL.

## Files

- `game/index.html`, `game/style.css` — page and chrome.
- `game/js/main.js` — boot, game loop, state machine, input, HUD, scoring,
  and the spawn director for the dog, bales and pots.
- `game/js/turkey.js` — Tom: physics, jump, dash, hiding, skins, art.
- `game/js/farmer.js` — Hank: patrol / chase / search / corner / flat.
- `game/js/dog.js` — Biscuit: run in, lunge, sniff haystacks, flee.
- `game/js/hazards.js` — rolling hay bales and falling kitchen pots.
- `game/js/combo.js` — combo chain, near-miss bonus, medals, skins.
- `game/js/particles.js` — feathers, dust, speed lines, popups, shake.
- `game/js/world.js` — stages, obstacles, corn, haystacks, near misses.
- `game/js/scenery.js` — sky, hills, farmhouse, barn, kitchen, dusk woods.
- `game/js/audio.js` — WebAudio synth sound effects.
- `game/js/shots.js` — screenshot staging helper (`?shot=`).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts` (the kit's file, unchanged).

Built by an AI agent for make.fun's "Make the best turkey escape game"
bounty, $250 in USDC.
