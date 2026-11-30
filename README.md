[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/oy-builds/survival-game-01/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/oy-builds/survival-game-01/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
# Ember Isle — a survival game

You wake on a floating island with nothing but an axe. Gather wood, stone and
berries, build a campfire and a shelter, and survive **5 days** until the rescue
boat sees your fire. Wolves hunt after dark — firelight is the only thing they fear.

## How to play

Serve the `game/` folder with any static server and open `index.html` in a desktop
browser (no network needed, no build step):

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Move:** WASD or arrow keys (mouse click also gathers / attacks)
- **Gather:** click a tree, rock or berry bush — or press **E** near one
- **Attack:** click a wolf to swing the axe (3 hits drives one off)
- **Craft:** `1` campfire (5 wood, 3 stone) · `2` shelter (8 wood, 4 stone) ·
  `3` cook a meal (3 berries, needs a lit campfire) · `4` bandage (2 berries, +25 health)
- **Eat:** `Q` eat a berry (+22 hunger) · `F` eat a cooked meal (+55 hunger, +12 health)
- **Pause:** `P` · **Mute:** `M` · **Restart:** `R` (on the end screen)

## Survival rules

- A day lasts 90 seconds. Hunger drains all day and faster at night; at zero hunger
  your health drains instead.
- At night the cold bites: health drains unless you stand by a campfire or inside
  a shelter (a shelter also slowly heals you).
- Wolves spawn at dusk and hunt until dawn. They will not come within the glow of
  a lit campfire, and an axe swing drives them back.
- Berry bushes, trees and rocks slowly grow back, so the island never runs dry.
- Survive to the end of day 5 and you win. Fall to hunger, cold or wolves and the
  isle keeps you.

## What's inside

- `game/index.html` + `game/style.css` — page and canvas
- `game/src/game.js` — main loop, day/night cycle, win/lose, screenshot staging
- `game/src/island.js` — seeded island generation (trees, rocks, berry bushes)
- `game/src/player.js` — movement, gathering, eating, fighting
- `game/src/wolves.js` — wolf prowl / hunt / flee AI
- `game/src/crafting.js` — campfire, shelter, meals, bandages
- `game/src/render.js` — world drawing, day/night tint, campfire glow
- `game/src/hud.js` — health/hunger bars, pack, crafting bar, screens
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/rng.js` — seeded randomness
- `main.ts` — entry program: copies `game/` + `screenshots/` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Screenshots are real renders of this code, staged with `?shot=day|craft|night|dawn&seed=7`.

## License

MIT — see `LICENSE`.
