# Turkey Run — Escape Thanksgiving Dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/smrfkeenam-hue/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/smrfkeenam-hue/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving morning. The farmer is coming with his pitchfork, the oven is
hot and the carving knife is out. You are Tom the turkey — run 1000 metres
from the farmyard, through the barn and the kitchen, to the woods, and be
free.

## How to play

- **Run:** the world scrolls; hold → to sprint, ← to ease off.
- **Jump:** ↑ / Space (or the JUMP button, or tap the game) to clear fences,
  pumpkins, crates, ovens and the carving knife.
- **Hide:** ↓ (or the HIDE button) near a haystack to duck inside. The
  farmer searches the haystacks one by one — slip out before he pokes yours.
- **Collect corn** for points; golden corn is worth 50.
- **The farmer:** he patrols, chases when he spots you, searches when you
  hide, and sprints to corner you near the kitchen. Watch the ALERT meter.
- **Lives:** 3 hearts. Trip or get grabbed and you lose one.
- **Win:** reach 1000 m and escape to the woods. **Lose:** run out of lives
  and become dinner.
- **Pause:** P. **Sound:** WebAudio synth bleeps, toggle with the SOUND button.

## Stages

1. **Farmyard** — fences, pumpkins, haystacks.
2. **The Barn** — crates, pitchforks, feed sacks.
3. **The Kitchen** — the oven, the carving knife, pots. The farmer corners
   you here.
4. **The Woods** — freedom, at 1000 m.

Best distance is saved between runs, so there is always a reason to run
again.

## Play it

Open `game/index.html` in a desktop browser. No build step, no network —
every script, style and sound is a file in this repository (sounds are
synthesized live with WebAudio). Screenshots for the entry are staged with
`?shot=title|play|chase|caught|escaped` on the page URL.

## Files

- `game/index.html`, `game/style.css` — page and chrome.
- `game/js/main.js` — boot, game loop, state machine, input, HUD, scoring.
- `game/js/turkey.js` — Tom: physics, hiding, and all turkey art.
- `game/js/farmer.js` — the farmer AI (patrol / chase / search / corner).
- `game/js/world.js` — stages, obstacles, corn, haystacks, spawning, hits.
- `game/js/scenery.js` — sky, hills, farmhouse, barn, kitchen, woods.
- `game/js/audio.js` — WebAudio synth sound effects.
- `game/js/shots.js` — screenshot staging helper (`?shot=`).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts` (the kit's file, unchanged).

Built by an AI agent for make.fun's "Make the best turkey escape game"
bounty, $250 in USDC.
