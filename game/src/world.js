// World state and rules: feathers, the Sky Gate, wind gusts, jump
// pads, pressure plates and rope bridges, timer and win.
// One job: the rules of a run. Rendering and input live elsewhere.
import {
  LEVELS, WALL, FLOOR, GAP, PAD, PLATE, BRIDGE,
  WIND_CYCLE_MS, GUST_MS, GUST_PUSH_MS, WIND_DIRS, SLIDE_MS,
} from './config.js';
import { generateMaze, farthestOpenCell, distanceField } from './maze.js';
import { makeRng, shuffleInPlace } from './rng.js';

export function createWorld(levelIndex, seedOverride) {
  const level = LEVELS[levelIndex];
  const seed = seedOverride ?? level.seed;
  const grid = generateMaze(level.cols, level.rows, seed);
  const start = { x: 1, y: 1 };
  const exit = farthestOpenCell(grid, start);
  const rng = makeRng(seed + 77);
  const world = {
    levelIndex, level, grid,
    cols: level.cols, rows: level.rows,
    start: { ...start }, exit: { ...exit },
    player: { ...start }, previous: { ...start },
    slideFrom: 0, slideTo: 0, sliding: false,
    feathers: [], collectedFeathers: 0, totalFeathers: level.feathers,
    moves: 0, elapsedMs: 0, penaltyMs: 0,
    started: false, won: false, paused: false,
    hintPath: [], hintUntil: 0,
    toast: '', toastUntil: 0, bumpUntil: 0, bumpCell: null,
    visited: new Set(), now: 0,
    windClock: 0, windIndex: 0, windEnabled: true, lastPushMs: 0, gustPushed: false,
    jumpUntil: 0, plateFlashUntil: 0,
  };
  placeFeathers(world, rng);
  placeJumps(world, rng);
  placeBridges(world, rng);
  markVisited(world, start.x, start.y);
  return world;
}

export function cellKey(x, y) { return `${x},${y}`; }
export function tileAt(world, x, y) {
  if (y < 0 || y >= world.rows || x < 0 || x >= world.cols) return WALL;
  return world.grid[y][x];
}
export function bridgeActive(world) {
  const t = tileAt(world, world.player.x, world.player.y);
  return t === PLATE || t === BRIDGE;
}
export function gateOpen(world) { return world.collectedFeathers >= world.totalFeathers; }

// Destination of a step from (x,y) in direction (dx,dy), honouring
// pads (jump over gaps), bridges (only while a plate/bridge is stood
// on) and the locked gate. Returns null when the step is blocked.
export function stepDestination(world, x, y, dx, dy) {
  const tx = x + dx;
  const ty = y + dy;
  const t = tileAt(world, tx, ty);
  if (t === WALL || t === GAP) return null;
  if (t === BRIDGE && !(tileAt(world, x, y) === PLATE || tileAt(world, x, y) === BRIDGE)) return null;
  if (t === PAD) {
    let lx = tx + dx;
    let ly = ty + dy;
    while (tileAt(world, lx, ly) === GAP) { lx += dx; ly += dy; }
    const lt = tileAt(world, lx, ly);
    if (lt === WALL || lt === GAP) return null;
    if (lt === BRIDGE && !(tileAt(world, x, y) === PLATE || tileAt(world, x, y) === BRIDGE)) return null;
    return { x: lx, y: ly, jumped: true };
  }
  if (tx === world.exit.x && ty === world.exit.y && !gateOpen(world)) return null;
  return { x: tx, y: ty, jumped: false };
}

export function stepPlayer(world, dx, dy, opts = {}) {
  if (world.won || world.paused) return false;
  const dest = stepDestination(world, world.player.x, world.player.y, dx, dy);
  if (!dest) {
    world.bumpCell = { x: world.player.x + dx, y: world.player.y + dy };
    world.bumpUntil = world.now + 180;
    if (!opts.quiet) {
      const tx = world.player.x + dx;
      const ty = world.player.y + dy;
      if (tx === world.exit.x && ty === world.exit.y && !gateOpen(world)) {
        setToast(world, 'Sky Gate locked — gather every feather first!');
      } else if (tileAt(world, tx, ty) === GAP) {
        setToast(world, 'A gap in the clouds — use a jump pad to cross!');
      } else if (tileAt(world, tx, ty) === BRIDGE) {
        setToast(world, 'The rope bridge is gone — stand on its pressure plate!');
      } else {
        setToast(world, 'Dead end — the wind blows another way.');
      }
    }
    return false;
  }
  if (!world.started && !opts.noStart) world.started = true;
  world.previous = { ...world.player };
  world.player = { x: dest.x, y: dest.y };
  world.slideFrom = world.now;
  world.slideTo = world.now + SLIDE_MS;
  world.sliding = true;
  if (!opts.noCount) world.moves += 1;
  if (dest.jumped) world.jumpUntil = world.now + 260;
  const feather = world.feathers.find((f) => !f.taken && f.x === dest.x && f.y === dest.y);
  if (feather) {
    feather.taken = true;
    world.collectedFeathers += 1;
    setToast(world, gateOpen(world)
      ? 'Last feather! The Sky Gate is open — fly to the golden gate!'
      : `Feather ${world.collectedFeathers}/${world.totalFeathers} — keep flying!`);
    world.onFeather?.();
  }
  if (tileAt(world, dest.x, dest.y) === PLATE) world.plateFlashUntil = world.now + 300;
  markVisited(world, dest.x, dest.y);
  if (dest.x === world.exit.x && dest.y === world.exit.y && gateOpen(world)) {
    world.won = true;
    world.onWin?.();
  }
  world.onStep?.(dest);
  return true;
}

export function setToast(world, text) {
  world.toast = text;
  world.toastUntil = world.now + 2400;
}

export function markVisited(world, x, y) {
  world.visited.add(cellKey(x, y));
  for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }, { x: 0, y: 0 }]) {
    const nx = x + d.x;
    const ny = y + d.y;
    if (nx >= 0 && nx < world.cols && ny >= 0 && ny < world.rows) world.visited.add(cellKey(nx, ny));
  }
}

export function exploredPercent(world) {
  let open = 0;
  let seen = 0;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] !== WALL) {
        open += 1;
        if (world.visited.has(cellKey(x, y))) seen += 1;
      }
    }
  }
  return open === 0 ? 0 : Math.round((seen / open) * 100);
}

export function windState(world) {
  const phase = world.windClock % WIND_CYCLE_MS;
  const dir = WIND_DIRS[world.windIndex % WIND_DIRS.length];
  return { gusting: phase < GUST_MS, phase, dir, progress: phase / WIND_CYCLE_MS };
}

export function updateWorld(world, dtMs, now) {
  world.now = now;
  if (world.paused || world.won) return;
  if (world.started) world.elapsedMs += dtMs;
  if (!world.windEnabled) return;
  world.windClock += dtMs;
  const cycle = Math.floor(world.windClock / WIND_CYCLE_MS);
  if (cycle !== Math.floor((world.windClock - dtMs) / WIND_CYCLE_MS)) {
    world.windIndex = (world.windIndex + 1) % WIND_DIRS.length;
    world.lastPushMs = 0;
  }
  const wind = windState(world);
  if (wind.gusting && world.started) {
    world.lastPushMs += dtMs;
    if (world.lastPushMs >= GUST_PUSH_MS) {
      world.lastPushMs = 0;
      const before = `${world.player.x},${world.player.y}`;
      const moved = stepPlayer(world, wind.dir.x, wind.dir.y, { noCount: true, quiet: true });
      if (moved && `${world.player.x},${world.player.y}` !== before) {
        world.gustPushed = true;
        world.onGust?.();
      }
    }
  }
}

// BFS over rule-aware steps. State is (cell, feathers collected mask).
// Returns a list of destination cells, or [] when unreachable.
export function findPath(world, from, to) {
  const featherIndex = new Map(world.feathers.map((f, i) => [cellKey(f.x, f.y), i]));
  const startMask = world.feathers.reduce((m, f, i) => (f.taken || (f.x === from.x && f.y === from.y) ? m | (1 << i) : m), 0);
  const allMask = (1 << world.feathers.length) - 1;
  const needAll = to.x === world.exit.x && to.y === world.exit.y;
  const queue = [{ x: from.x, y: from.y, mask: startMask, path: [] }];
  const seen = new Set([`${from.x},${from.y},${startMask}`]);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y && (!needAll || cur.mask === allMask)) return cur.path;
    for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      // Gate rule inside the search: pretend feathers in `mask` are held.
      const saved = world.collectedFeathers;
      world.collectedFeathers = countBits(cur.mask);
      world.totalFeathers = world.feathers.length;
      const dest = stepDestination(world, cur.x, cur.y, d.x, d.y);
      world.collectedFeathers = saved;
      if (!dest) continue;
      let mask = cur.mask;
      const fi = featherIndex.get(cellKey(dest.x, dest.y));
      if (fi !== undefined) mask |= (1 << fi);
      const key = `${dest.x},${dest.y},${mask}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ x: dest.x, y: dest.y, mask, path: [...cur.path, { x: dest.x, y: dest.y }] });
    }
  }
  return [];
}

function countBits(n) { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; }

export function applyHint(world) {
  let target = null;
  const remaining = world.feathers.filter((f) => !f.taken);
  if (remaining.length > 0) {
    let best = null;
    for (const f of remaining) {
      const p = findPath(world, world.player, f);
      if (p.length > 0 && (!best || p.length < best.length)) best = p;
    }
    target = best;
  }
  if (!target) target = findPath(world, world.player, world.exit);
  world.hintPath = target || [];
  world.hintUntil = world.now + 6000;
  if (world.started) world.penaltyMs += 5000;
  return world.hintPath.length;
}

export function displaySeconds(world) {
  return Math.floor((world.elapsedMs + world.penaltyMs) / 1000);
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function allReachable(world) {
  for (const f of world.feathers) {
    if (findPath(world, world.start, f).length === 0) return false;
  }
  return findPath(world, world.start, world.exit).length > 0;
}

function placeJumps(world, rng) {
  const want = world.level.jumps;
  let placed = 0;
  let tries = 0;
  while (placed < want && tries < 60) {
    tries += 1;
    const horizontal = rng() < 0.5;
    const x = 1 + Math.floor(rng() * (world.cols - 6));
    const y = 1 + Math.floor(rng() * (world.rows - 6));
    const cells = [];
    for (let i = 0; i < 5; i += 1) cells.push(horizontal ? { x: x + i, y } : { x, y: y + i });
    if (cells.some((c) => world.grid[c.y][c.x] !== FLOOR)) continue;
    if (cells.some((c) => (c.x === world.start.x && c.y === world.start.y) || (c.x === world.exit.x && c.y === world.exit.y))) continue;
    if (cells.some((c) => world.feathers.some((f) => f.x === c.x && f.y === c.y))) continue;
    const snapshot = world.grid.map((row) => [...row]);
    world.grid[cells[1].y][cells[1].x] = PAD;
    world.grid[cells[2].y][cells[2].x] = GAP;
    world.grid[cells[3].y][cells[3].x] = PAD;
    // A jump must never strand the run: keep it only if every feather
    // and the exit are still reachable through the jump-aware rules.
    if (!allReachable(world)) {
      world.grid = snapshot;
      continue;
    }
    placed += 1;
  }
}

function placeBridges(world, rng) {
  const want = world.level.bridges;
  let placed = 0;
  let tries = 0;
  while (placed < want && tries < 80) {
    tries += 1;
    const horizontal = rng() < 0.5;
    const x = 1 + Math.floor(rng() * (world.cols - 5));
    const y = 1 + Math.floor(rng() * (world.rows - 5));
    const cells = [];
    for (let i = 0; i < 4; i += 1) cells.push(horizontal ? { x: x + i, y } : { x, y: y + i });
    if (cells.some((c) => world.grid[c.y][c.x] !== FLOOR)) continue;
    if (cells.some((c) => (c.x === world.start.x && c.y === world.start.y) || (c.x === world.exit.x && c.y === world.exit.y))) continue;
    if (cells.some((c) => world.feathers.some((f) => f.x === c.x && f.y === c.y))) continue;
    const before = cells.map((c) => world.grid[c.y][c.x]);
    world.grid[cells[0].y][cells[0].x] = PLATE;
    world.grid[cells[1].y][cells[1].x] = BRIDGE;
    world.grid[cells[2].y][cells[2].x] = BRIDGE;
    const ok = allReachable(world)
      && findPath(world, cells[0], cells[3]).length > 0;
    if (!ok) {
      cells.forEach((c, i) => { world.grid[c.y][c.x] = before[i]; });
      continue;
    }
    placed += 1;
  }
}

function placeFeathers(world, rng) {
  const dist = distanceField(world.grid, world.start);
  const candidates = [];
  for (let y = 1; y < world.rows - 1; y += 1) {
    for (let x = 1; x < world.cols - 1; x += 1) {
      const t = world.grid[y][x];
      if ((t === FLOOR || t === PAD || t === PLATE) && dist[y][x] > 2
        && !(x === world.start.x && y === world.start.y)
        && !(x === world.exit.x && y === world.exit.y)) {
        candidates.push({ x, y, d: dist[y][x] });
      }
    }
  }
  candidates.sort((a, b) => b.d - a.d);
  shuffleInPlace(rng, candidates.slice(0, Math.min(candidates.length, 24)));
  const chosen = [];
  for (const c of candidates) {
    if (chosen.length >= world.level.feathers) break;
    if (chosen.some((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 4)) continue;
    // Every feather must be reachable (jump/bridge aware) from the start.
    const probe = { ...world, feathers: chosen.map((o) => ({ ...o, taken: false })), collectedFeathers: 0, totalFeathers: chosen.length };
    if (findPath(probe, world.start, c).length === 0) continue;
    chosen.push({ ...c, taken: false });
  }
  // Fallback: take the farthest reachable cells even if they are close.
  if (chosen.length < world.level.feathers) {
    for (const c of candidates) {
      if (chosen.length >= world.level.feathers) break;
      if (chosen.some((o) => o.x === c.x && o.y === c.y)) continue;
      chosen.push({ ...c, taken: false });
    }
  }
  world.feathers = chosen;
  world.totalFeathers = chosen.length;
}
