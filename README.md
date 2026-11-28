# Turkey Run — Escape Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rommya85/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rommya85/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming — and you are the dinner. **Turkey Run** is a complete, original
turkey escape game that plays offline in a desktop browser from its own files: outrun the
farmer, jump the fences and oven flames, dodge the falling carving knives, hide ducked
inside haystacks to lose the farmer's trail, and reach the forest to escape.

## How to play

- **← / A** — run left (the farmer closes in while you don't run right)
- **→ / D** — run right (the farmer falls behind)
- **Space / ↑ / W / click** — jump
- **↓ / S** — duck / hide inside a haystack
- **P** — pause, **M** — mute

Run 100% of the way to the forest to win. You have 3 lives: a knife, a fence, a flame or
the farmer's hands each cost one. Corn is +10, a golden feather +50, a pumpkin pie slice
+1 life. Three stages grow harder: **The Farmyard** → **The Barn** → **The Kitchen**.

## What is in this entry

- `game/index.html` + `game/src/*.js` — the whole game, plain ES modules, no library, no
  network request. One file per job: `config` (tuning), `world` (rules), `farmer` (the
  chaser AI), `stages` (farmyard → barn → kitchen), `render` (canvas art), `particles`
  (dust, feathers, sparkles), `audio` (synthesised WebAudio sounds, no audio files),
  `input`, `shots` (the screenshot autopilot), `main` (boot and loop).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 4 real renders of the game itself: title, play, caught, escaped.

## Play it locally

```bash
python3 -m http.server 8080
# open http://localhost:8080/game/index.html
```

Test hooks for automated play: `window.render_game_to_text()` returns the game state as
JSON, and `window.advanceTime(ms)` steps the world forward deterministically.
