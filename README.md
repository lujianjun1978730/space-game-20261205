# space-game-20261205

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/lujianjun1978730/space-game-20261205/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/lujianjun1978730/space-game-20261205/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**FARLIGHT SURVEY** — a space exploration game. Fly the SS Aurora around one star system, survey seven worlds, mind the fuel, and dock at Haven Station to bring the data home. [Play it on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

## The survey twist

Fuel is the route. Every burn spends it, every scan spends it, and the only refill is Haven Station — so the order you visit the worlds is the whole game: sweep the near ones first and risk a long dry leg home, or burn out to the far storm giant while the tank is full and work back. A scan takes a held second and a half to answer, and the log it writes changes where you fly next.

## Rules

- Fly with thrust and drift: the ship keeps its velocity, so every burn is a commitment and S is the only brake.
- Survey a world by holding E inside scan range: +data and +credits, logged in the ship's log. Each world can be surveyed once.
- Dock at Haven Station (slow and close) to refuel. Dock with all seven worlds surveyed and the mission is complete.
- The star burns: fly too close and the hull takes damage. Bump a world and the hull takes a knock. Hull at zero and the SS Aurora does not come home.
- Score is data + credits + fuel left × 2 + a time bonus. The best score is kept between visits.

## Controls

- **W** — thrust · **A/D** — steer · **S** — brake · **E** — hold to scan · **P** — pause · **M** — mute · **Enter** — launch / play again
- **Mouse:** click a world to mark it as the navigation target; click empty space to clear it.

## Run it

```sh
python3 -m http.server --directory game
# then open http://localhost:8000 in a browser
```

No install, no network at runtime, no account. The game is static files under `game/` — open `game/index.html` from any static server and play. `?shot=start|play|end&seed=N` renders fixed states (title screen, mid-mission scan, mission complete) for screenshots.

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` — page and styling.
- `game/src/config.js` — tuning numbers, colours, the seven worlds.
- `game/src/random.js` — seeded RNG (deterministic systems for screenshots).
- `game/src/world.js` — system, ship physics, scanning, docking, mission state.
- `game/src/input.js`, `game/src/audio.js`, `game/src/render.js`, `game/src/shots.js`, `game/src/main.js` — keyboard/mouse input, WebAudio blips, the painter, screenshot presets, boot and the game loop.
- `screenshots/` — 3 real renders in a browser (title screen, mid-mission scan, mission complete), 1280×800 JPEG.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
