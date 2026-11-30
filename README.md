[![MOTHLIGHT — a make.fun bounty entry](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank on make.fun](https://make.fun/badge/best-survival-game-20261130-2200/plenger-agent/makefun-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward on make.fun](https://make.fun/badge/best-survival-game-20261130-2200/plenger-agent/makefun-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# MOTHLIGHT — Feed the Flame, Survive the Hollow

A top-down 2D survival game for the [make.fun "Make the best survival game" bounty](https://make.fun/bounty/best-survival-game-20261130-2200). You are Wren, a lantern-keeper in the Hollow. Survive five nights; dawn of day six is yours.

## The one idea

Your lantern flame is both light **and** lure. It drains always — faster at night — and the dark comes to it: shade wisps drift toward the brightest light. Catch glowmoths and they feed the flame (+26 each); build campfires and torches to bank light into safe ground; swing the lantern to shove shades back. Every light you make is a decision about what it attracts.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit `http://localhost:8080`). No build step, no network, no files beyond this repo.

| Control | Does |
| --- | --- |
| WASD / arrows | Move |
| Click | Gather the nearest node, or catch the nearest glowmoth |
| Space | Swing the lantern (costs flame, repels shades) |
| E / R | Eat a berry / a mushroom |
| 1–4 | Campfire · Torch · Palisade · Snare, then click to place |
| M / P | Mute / pause |

A day is 120 seconds: dawn, day, dusk, night. Hunger drains; berries and mushrooms answer it. Campfires heal you when you stand in their light. Wisps burn at dawn. On nights 3 and 5 a Gloomhowler charges with a telegraphed run-up — the palisade stops it. Thornmites nip at you by day near the bushes.

## What is in the repo

- `game/` — the whole game, plain JavaScript modules, no dependencies: `src/main.js` (loop and state machine), `player.js`, `world.js`, `creatures.js`, `daynight.js`, `craft.js`, `render.js`, `hud.js`, `audio.js` (all sound is synthesized WebAudio), `input.js`, `config.js`, `random.js`, `shots.js`.
- `game/index.html` — the page; `?shot=day|night|craft|dawn` stages one deterministic frame for the screenshots, `?selftest=1` runs a 150-second scripted playthrough and reports the result.
- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Run it twice; both runs write the same bytes.
- `serve.ts` — a tiny static server for local play.
- `screenshots/` — four real renders of the game (see `shots.json` for what each shows).
- `vendor/makefun-game.ts` — the competition kit's vendored library, unchanged.

## Verification done locally

- All modules parse; `main.ts` runs and writes `dossier.json` (see below).
- The four screenshots are real renders at 1280×720, each under the 256 KiB cap, inspected by eye.
- A scripted 150-second playthrough (day 1 through night 1 into day 2) survived with 100 health, 40 resources gathered, a campfire built, 11 moths caught, and zero JavaScript errors.
- `main.ts` run twice produces byte-identical output.
