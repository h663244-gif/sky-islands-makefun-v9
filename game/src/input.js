// Keyboard + mouse input. One job: turn keys and clicks into steps.
// Arrow keys / WASD move one island; clicking a reachable island
// walks the shortest rule-aware route there, one step at a time.
import { stepPlayer, findPath, applyHint } from './world.js';

export function createInput(world, hooks) {
  let queue = [];
  let queueTimer = 0;
  const api = {
    queue,
    clearQueue() { queue = []; api.queue = queue; },
    enqueuePath(path) {
      queue = [...path];
      api.queue = queue;
    },
    pump(now) {
      if (queue.length === 0) return;
      if (now - queueTimer < 110) return;
      queueTimer = now;
      const next = queue[0];
      const dx = Math.sign(next.x - world.player.x);
      const dy = Math.sign(next.y - world.player.y);
      // A pad jump lands 2+ cells away: stepPlayer takes the direction.
      const before = `${world.player.x},${world.player.y}`;
      const moved = stepPlayer(world, dx, dy);
      queue.shift();
      if (!moved && `${world.player.x},${world.player.y}` === before) queue = [];
      api.queue = queue;
      if (moved) hooks.onMoved?.();
    },
    handleKey(event) {
      const key = event.key.toLowerCase();
      const dirs = {
        arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 },
        arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
        arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
        arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 },
      };
      if (dirs[key]) {
        event.preventDefault();
        queue = [];
        api.queue = queue;
        const moved = stepPlayer(world, dirs[key].x, dirs[key].y);
        hooks.onMoved?.(moved);
        return true;
      }
      if (key === 'r') { hooks.onRestart?.(); return true; }
      if (key === 'n') { hooks.onNewMaze?.(); return true; }
      if (key === 'h') { applyHint(world); hooks.onHint?.(); return true; }
      if (key === 'p') { hooks.onPause?.(); return true; }
      return false;
    },
    handleClick(cell) {
      if (!cell) return;
      const path = findPath(world, world.player, cell);
      if (path.length === 0) {
        hooks.onBlockedClick?.();
        return;
      }
      api.enqueuePath(path);
    },
  };
  return api;
}
