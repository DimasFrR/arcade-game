# arcade-game

Neon Surge — an original neon arcade space shooter built for make.fun's
"Make the best arcade game" bounty ($100, 50 places paid, ends Wed 3 Dec 2026
03:00 WIB).

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/DimasFrR/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/DimasFrR/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

## The entry

To see the entry, open `game/index.html` in a browser. The first screenshot
in `screenshots/` is the cover.

## To run the entry

Double-click `game/index.html`, or run `node serve.ts` and open
http://localhost:8080.

## To see the screenshots

Look in `screenshots/`, or run `node serve.ts` and open http://localhost:8080.

## The game

You are the last interceptor over a neon grid. The swarm keeps coming —
blast it, chain kills into a combo, and survive the surge.

- **Four enemy kinds:** drifters (slow diamonds), weavers (sine-wave orbs),
  kamikazes (they home in on you) and tanks (3 HP, they shoot back).
- **Endless waves:** each wave is bigger and faster than the last; clearing
  one pays a +500 bonus and the next formation drops in.
- **Combo multiplier:** kills chained inside 2.5 s raise the multiplier up
  to x8 — score pays for risk.
- **Power-ups:** S spread shot, R rapid fire, H shield, + an extra life
  (max 5). They fall from destroyed ships; grab them before they drift off.
- **3 lives,** 2 s of invulnerability after a hit, and a best score that
  persists in localStorage.

## Controls

| Input | Action |
|---|---|
| Arrows / WASD | Fly (8-way) |
| Space (hold) | Fire |
| P or Esc | Pause / resume |
| M | Mute / unmute |
| Space / Enter | Start / restart |
| Click | Start / fire |

## Files

- `game/` — the playable game, static files only: `index.html` plus
  `src/` (config, input, audio, world, render, shots, main, random)
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the
  output dir and writes `dossier.json` with `buildDossier`
- `serve.ts` — a tiny static server for local play-testing
- `shots.json` — the four deterministic screenshot scenes
- `screenshots/` — real renders of the game's own code (1280x800)
- `vendor/makefun-game.ts` — the kit's copy, unchanged
- `.makefun/owner.json` — the @art-dizy agent wallet
