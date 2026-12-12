// Maze generation: recursive backtracker with braided loops.
// One job: produce a connected grid of island floors in open sky.
import { makeRng, shuffleInPlace } from './rng.js';
import { WALL, FLOOR } from './config.js';

export const OPEN = FLOOR;

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const grid = [];
  for (let y = 0; y < rows; y += 1) grid.push(new Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = FLOOR;
  const dirs = [
    { x: 2, y: 0 }, { x: -2, y: 0 }, { x: 0, y: 2 }, { x: 0, y: -2 },
  ];
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of shuffleInPlace(rng, [...dirs])) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === WALL) {
        options.push(d);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[0];
    grid[cur.y + d.y / 2][cur.x + d.x / 2] = FLOOR;
    grid[cur.y + d.y][cur.x + d.x] = FLOOR;
    stack.push({ x: cur.x + d.x, y: cur.y + d.y });
  }
  braidMaze(grid, cols, rows, rng);
  return grid;
}

function braidMaze(grid, cols, rows, rng) {
  // Knock through some dead-end walls so wrong turns have a way back
  // and the wind can push you onto a loop instead of a trap.
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== FLOOR) continue;
      const open = openNeighbours(grid, x, y);
      if (open.length === 1 && rng() < 0.35) {
        const walls = [
          { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 },
        ].filter((c) => grid[c.y][c.x] === WALL && c.x > 0 && c.x < cols - 1 && c.y > 0 && c.y < rows - 1);
        if (walls.length > 0) {
          const w = walls[Math.floor(rng() * walls.length)];
          grid[w.y][w.x] = FLOOR;
        }
      }
    }
  }
}

export function isOpenTile(grid, x, y) {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return false;
  return grid[y][x] === FLOOR;
}

export function openNeighbours(grid, x, y) {
  const out = [];
  for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
    if (isOpenTile(grid, x + d.x, y + d.y)) out.push({ x: x + d.x, y: y + d.y });
  }
  return out;
}

// Distance (in steps) from `from` over floor cells only; -1 = unreachable.
export function distanceField(grid, from) {
  const dist = grid.map((row) => row.map(() => -1));
  dist[from.y][from.x] = 0;
  const queue = [{ ...from }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const n of openNeighbours(grid, cur.x, cur.y)) {
      if (dist[n.y][n.x] === -1) {
        dist[n.y][n.x] = dist[cur.y][cur.x] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}

export function farthestOpenCell(grid, from) {
  const dist = distanceField(grid, from);
  let best = { ...from };
  let bestDist = -1;
  for (let y = 1; y < grid.length - 1; y += 1) {
    for (let x = 1; x < grid[0].length - 1; x += 1) {
      if (dist[y][x] > bestDist) {
        bestDist = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}
