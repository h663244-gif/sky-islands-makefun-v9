[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/sky-islands-makefun-v9/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/sky-islands-makefun-v9/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Sky Islands

Sail between floating islands on the wind. Gather sky feathers, leap cloud
gaps on jump pads, stand on pressure plates to raise rope bridges — and
reach the golden Sky Gate, which opens only when every feather is gathered.

## How to play

- The maze is fully visible: grass-topped floating islands in open sky.
  The golden gate marked EXIT is the way out, locked until all feathers
  are collected.
- The live sky map in the right-hand panel starts dark and fills in only
  where you have flown (fog of war). The gate glows on the map once glimpsed.
- Your run is timed and counted from your first step: time, moves,
  feathers and map percentage are always visible in the top bar.
- Wind gusts blow on a visible cycle (arrow, name and cycle bar in the
  header, arrows sweeping the maze). During a gust you are pushed one
  island sideways every beat — a wrong turn can cost you the route.
- Jump pads (⇈) launch you over a one-tile cloud gap in the direction
  you stepped onto them. A gap cannot be walked into directly.
- Pressure plates (●) raise rope bridges only while you stand on the
  plate — or on the bridge itself. Step off anywhere else and the
  planks vanish.
- A wrong turn costs time: dead ends are announced, and the Hint button
  shows the route for +5 seconds.
- Levels get harder for a reason: bigger island mazes, more feathers,
  more jump gaps and rope bridges, and stronger gusts on later islands.

## Controls

- Arrow keys or WASD: move one island (smooth slide).
- Click any reachable island: the sailor walks the shortest route there.
- R: restart the island. N: new sky (new seed). H: hint. P: pause.
- Buttons: New Sky, Hint, Restart, Pause, Sound on/off, Next.

## Features

- 6 levels, seeded recursive-backtracker island mazes with braided loops.
- Wind gusts on a visible cycle that push the player sideways.
- Jump pads over cloud gaps, pressure plates and rope bridges.
- Collectible sky feathers that unlock the Sky Gate exit.
- Fog-of-war minimap, HUD timer / move / feather / map counters.
- Click-to-walk pathfinding, dead-end and locked-gate feedback, pause.
- WebAudio oscillator sounds only — no audio files, no network requests.
- Deterministic screenshot scenes via `?shot=start|play|map|win`.

## How to run

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080/ in the browser. No build step.

## How the screenshots were taken

Each screenshot is a real render of this game's own code in headless
Chrome at 1280×720, driven over the Chrome DevTools Protocol by a capture
script that loads `game/index.html?shot=...` for each scene, waits for the
game to draw, and saves the viewport as a JPEG. The scenes stage a fresh
seeded world and play the real rules forward (scripted moves through the
same step function real play uses), so each frame is what real play looks
like. No screenshot was edited or composited.

## How to run main.ts locally

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the kit's `buildDossier` library.

## Structure

- `game/index.html` — page, layout, HUD, panels and buttons.
- `game/src/config.js` — levels, palette and tuning.
- `game/src/rng.js` — seeded random numbers.
- `game/src/maze.js` — maze generation (recursive backtracker + braid).
- `game/src/world.js` — rules: feathers, gate, wind, pads, plates, bridges, win.
- `game/src/input.js` — keyboard, click-to-walk and buttons.
- `game/src/render.js` — main maze canvas drawing.
- `game/src/minimap.js` — fog-of-war map drawing.
- `game/src/audio.js` — WebAudio oscillator sounds.
- `game/src/shots.js` — deterministic `?shot=` scenes.
- `game/src/main.js` — boot, game loop and screen wiring.
- `main.ts` — hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
