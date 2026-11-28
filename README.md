# Turkey Run — Escape Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rommya85/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rommya85/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming — and you are the dinner. **Turkey Run** is a complete, original
turkey escape game that plays offline in a desktop browser from its own files: outrun the
farmer, jump the fences and oven flames, dodge the falling carving knives, hide ducked
inside haystacks to lose the farmer's trail, and reach the forest to escape. The run
ends in a **final chase**: in the last stage the farmer stops falling back and sprints,
and a forest gate scrolls into view — cross it to escape.

## How to play

- **← / A** — run left (the farmer closes in while you don't run right)
- **→ / D** — run right (the farmer falls behind)
- **Space / ↑ / W / click** — jump
- **↓ / S** — duck / hide inside a haystack
- **P** — pause, **M** — mute

Run 100% of the way to the forest to win. You have 3 lives: a knife, a fence, a flame or
the farmer's hands each cost one. Corn is +10, a golden feather +50, a pumpkin pie slice
+1 life. Four stages grow harder: **The Farmyard** → **The Barn** → **The Kitchen** →
**The Forest Edge**, where the final chase begins — the farmer sprints and never falls
back, so keep running right or duck in a haystack to lose him, and cross the forest gate.

## What is in this entry

- `game/index.html` + `game/src/*.js` — the whole game, plain ES modules, no library, no
  network request. One file per job: `config` (tuning), `world` (rules), `farmer` (the
  chaser AI, with its final-chase sprint), `stages` (farmyard → barn → kitchen →
  forest edge), `render` (canvas art, finish gate, final-chase HUD), `particles`
  (dust, feathers, sparkles), `audio` (synthesised WebAudio sounds, no audio files,
  including the final chase's heartbeat), `input`, `shots` (the screenshot autopilot),
  `main` (boot and loop).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 3 real renders of the game itself: title, the final chase in play,
  escaped.

## Play it locally

```bash
python3 -m http.server 8080
# open http://localhost:8080/game/index.html
```

Test hooks for automated play: `window.render_game_to_text()` returns the game state as
JSON, and `window.advanceTime(ms)` steps the world forward deterministically.
