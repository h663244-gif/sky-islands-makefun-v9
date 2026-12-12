// Fog-of-war minimap. One job: the map that fills in as you explore.
// Unexplored islands stay dark sky; walked islands light up; the
// Sky Gate glows once it has been glimpsed.
import { WALL, GAP, BRIDGE } from './config.js';
import { tileAt, cellKey, gateOpen } from './world.js';

export function drawMinimap(ctx, world, size) {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#0b2a44';
  ctx.fillRect(0, 0, size, size);
  const cell = size / Math.max(world.cols, world.rows);
  const ox = (size - cell * world.cols) / 2;
  const oy = (size - cell * world.rows) / 2;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const t = tileAt(world, x, y);
      if (t === WALL) continue;
      const seen = world.visited.has(cellKey(x, y));
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (!seen) {
        ctx.fillStyle = '#16324d';
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      ctx.fillStyle = t === GAP ? '#3f6d94' : t === BRIDGE ? '#a5713d' : '#8fd07a';
      ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
    }
  }
  for (const f of world.feathers) {
    if (f.taken) continue;
    if (!world.visited.has(cellKey(f.x, f.y))) continue;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(ox + (f.x + 0.5) * cell, oy + (f.y + 0.5) * cell, Math.max(2, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.visited.has(cellKey(world.exit.x, world.exit.y)) || gateOpen(world)) {
    ctx.fillStyle = gateOpen(world) ? '#2fd67a' : '#f7b731';
    ctx.fillRect(ox + world.exit.x * cell, oy + world.exit.y * cell, cell, cell);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(ox + world.exit.x * cell + 0.5, oy + world.exit.y * cell + 0.5, cell - 1, cell - 1);
  }
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(ox + (world.player.x + 0.5) * cell, oy + (world.player.y + 0.5) * cell, Math.max(2.5, cell * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();
}
