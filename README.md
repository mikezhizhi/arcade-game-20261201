# Starfall Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mikezhizhi/arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mikezhizhi/arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original 2D arcade game, built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Pilot a salvage skiff under a falling sky: catch star-shards in your cargo net, blast void mines with your harpoon, chain catches into a combo multiplier, and survive wave after wave.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit http://localhost:8080). No build step, no network requests — every file the game loads lives under `game/`.

- **Move** — Arrow keys / WASD, or steer with the mouse
- **Fire the harpoon** — Space, or click (destroys mines for +25)
- **Catch shards** — small +10, big +30, gold +100; every 5 catches in a row raises the combo multiplier, up to x5
- **Don't drop a shard** — a shard that hits the scrapyard floor resets your combo
- **Power-ups** — Magnet (M) pulls shards toward you for 8s, Shield (S) eats one mine hit
- **Pause** — `P` · **Mute** — `M` · **Instant restart** — `R`

## The run

- **Waves**: each wave rains more shards, faster, with more mines; clearing a wave pays a bonus and the next one comes harder.
- **Lives**: 3 hearts, shown top-left. A mine that reaches the skiff costs one; the shield saves you once.
- **Score** sits at the top, with the wave number and salvage credits at the top-right; game over shows the final score, the wave reached, shards salvaged, mines destroyed and best combo.

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job (`config.js`, `random.js`, `input.js`, `audio.js`, `entities.js`, `world.js`, `render.js`, `shots.js`, `main.js`)
- `main.ts` — the Node 22 program that hands the game, its screenshots and its dossier in
- `screenshots/` — 4 screenshots taken from the game's own code in a desktop browser
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
