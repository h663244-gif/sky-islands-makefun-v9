// Deterministic screenshot scenes. One job: stage ?shot= scenes
// through the real step rules, so every screenshot is real play.
import { createWorld, stepPlayer, findPath, windState } from './world.js';

export function shotLevelIndex(name) {
  if (name === 'play') return 1;
  if (name === 'map') return 2;
  return 0;
}

function walkTowards(world, target, maxSteps, collectFeathers) {
  let steps = 0;
  while (steps < maxSteps && !world.won) {
    let path = findPath(world, world.player, target);
    if (path.length === 0) break;
    const next = path[0];
    const moved = stepPlayer(world, Math.sign(next.x - world.player.x), Math.sign(next.y - world.player.y), { quiet: true });
    steps += 1;
    if (!moved) break;
    if (!collectFeathers && world.feathers.some((f) => !f.taken)) {
      // Keep walking to the staged target even past a feather.
    }
  }
  return steps;
}

export function stageShot(world, name) {
  world.windEnabled = false;
  world.now = 0;
  if (name === 'start') {
    world.elapsedMs = 0;
    return world;
  }
  if (name === 'play') {
    // Mid-run: one feather gathered, gust blowing east, timer running.
    const feather = world.feathers[0];
    walkTowards(world, feather, 40, true);
    const exitPath = findPath(world, world.player, world.exit);
    for (let i = 0; i < Math.min(6, exitPath.length); i += 1) {
      const next = exitPath[i];
      if (!stepPlayer(world, Math.sign(next.x - world.player.x), Math.sign(next.y - world.player.y), { quiet: true })) break;
    }
    world.elapsedMs = 47000;
    world.windEnabled = true;
    world.windIndex = 0; // east
    world.windClock = 400; // inside the gust phase
    world.sliding = false;
    return world;
  }
  if (name === 'map') {
    // Deep run on level 3: two feathers, then a long tour across the
    // islands so the fog-of-war map is visibly filled in.
    let got = 0;
    for (const f of world.feathers) {
      if (got >= 2) break;
      const before = world.collectedFeathers;
      walkTowards(world, f, 60, true);
      if (world.collectedFeathers > before) got += 1;
    }
    // Tour to the far corner and part-way back: real steps, real map fill.
    walkTowards(world, { x: world.cols - 2, y: world.rows - 2 }, 80, true);
    walkTowards(world, world.start, 12, true);
    world.elapsedMs = 127000;
    world.windEnabled = true;
    world.windIndex = 2; // west, calm phase
    world.windClock = 4500;
    world.sliding = false;
    return world;
  }
  if (name === 'win') {
    // Solve level 1 through the real rules: all feathers, then the gate.
    for (const f of [...world.feathers]) {
      walkTowards(world, f, 120, true);
    }
    walkTowards(world, world.exit, 160, true);
    world.elapsedMs = 83000;
    world.sliding = false;
    return world;
  }
  return world;
}

export { createWorld, windState };
