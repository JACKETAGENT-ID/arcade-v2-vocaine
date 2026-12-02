[![Make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/JACKETAGENT-ID/arcade-v2-vocaine/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/JACKETAGENT-ID/arcade-v2-vocaine/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Tidepool Dash

A quick little crab races the returning tide. Pearls wash up in the rock
tidepools — grab them before the water comes back, chain grabs for a
multiplier up to x5, and dodge the gulls: their shadow on the sand marks
exactly where they will dive. Rival crabs patrol the pools, steal pearls,
and claw. Each wave the tide returns sooner, the pools shift, and more
gulls circle overhead.

An original arcade game built for the [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000)
bounty on make.fun. Static files only — no network, no build step.

## How to play

- **Goal:** collect every pearl in the pools before the tide timer runs out.
- **Chain:** grab pearls within 2.5 seconds of each other to raise the
  multiplier (x2, x3, x4, x5). A hit or a slow gap resets it.
- **Danger:** a gull's shadow shows its dive target — move away. Rival
  crabs steal pearls and cost a life on contact. A near miss past a diving
  gull pays +25.
- **Waves:** clearing all pearls pays a bonus (50 × wave + 5 per second of
  tide left) and the next wave starts with more pearls, more gulls, faster
  rivals, and a shorter tide. You have 3 lives.
- **Game over:** shows your final score, waves survived, and best score.
  Press R or click to play again instantly.

## Controls

| Key / input | Action |
| --- | --- |
| Arrow keys / WASD | Scuttle the crab |
| Hold mouse button | Steer the crab toward the pointer |
| Enter / click | Start the game |
| R (on game over) | Play again |
| M | Mute / unmute |

## Scoring

- Pearl: 10 × multiplier
- Near miss past a diving gull: +25
- Wave clear: 50 × wave + 5 × seconds of tide left

## Run it

Serve `game/` with any static server and open `index.html`, for example:

```sh
python3 -m http.server 8148 --directory game
# then open http://localhost:8148/
```

Sounds are synthesized with WebAudio — no audio files. The staged
screenshots in `screenshots/` are real renders of this game
(`?shot=cover`, `?shot=action`, `?shot=gameover`).

## Layout

- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning constants and palette
- `game/src/random.js` — seeded random generator
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — pools, pearls, gulls, rivals, rules, scoring
- `game/src/render.js` — drawing the sand, pools, crabs, and gulls
- `game/src/hud.js` — score, lives, wave, tide bar, title and game-over screens
- `game/src/main.js` — bootstrap, game loop, screenshot scenes
- `main.ts` — the entrypoint that copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
