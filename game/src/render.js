// Main maze canvas drawing: sky, drifting clouds, floating islands,
// jump pads, rope bridges, feathers, the Sky Gate and the sailor.
// One job: how the world looks.
import { PALETTE, WALL, FLOOR, GAP, PAD, PLATE, BRIDGE, WIND_DIRS, SLIDE_MS } from './config.js';
import { tileAt, bridgeActive, gateOpen, windState } from './world.js';

let clouds = [];
function ensureClouds(seedBase, w, h) {
  if (clouds.length > 0 && clouds[0].seed === seedBase) return;
  let s = seedBase || 7;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  clouds = [];
  for (let i = 0; i < 14; i += 1) {
    clouds.push({ seed: seedBase, x: rand() * w, y: rand() * h, r: 22 + rand() * 42, speed: 4 + rand() * 10 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawMaze(ctx, world, canvasW, canvasH, now) {
  const wind = windState(world);
  const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Sun.
  ctx.fillStyle = '#fff7c4';
  ctx.beginPath();
  ctx.arc(canvasW - 56, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,247,196,0.35)';
  ctx.beginPath();
  ctx.arc(canvasW - 56, 44, 46, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, pushed by the wind.
  ensureClouds(world.level.seed, canvasW, canvasH);
  const drift = wind.gusting ? 2.2 : 0.7;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of clouds) {
    const cx = ((c.x + (now / 1000) * c.speed * drift * (wind.dir.x || 0.25) + canvasW * 2) % (canvasW + 160)) - 80;
    const cy = c.y + Math.sin((now / 1400) + c.r) * 5 + (wind.dir.y * (now / 4000) * 4) % 20;
    ctx.beginPath();
    ctx.arc(cx, cy, c.r * 0.55, 0, Math.PI * 2);
    ctx.arc(cx + c.r * 0.5, cy - 8, c.r * 0.45, 0, Math.PI * 2);
    ctx.arc(cx - c.r * 0.5, cy + 4, c.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const cell = Math.min(canvasW / world.cols, canvasH / world.rows);
  const ox = (canvasW - cell * world.cols) / 2;
  const oy = (canvasH - cell * world.rows) / 2;
  const active = bridgeActive(world);

  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const t = tileAt(world, x, y);
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (t === WALL) continue;
      // Island shadow in the sky below the tile.
      ctx.fillStyle = 'rgba(70,110,150,0.25)';
      roundRect(ctx, px + 2, py + 5, cell - 2, cell - 2, cell * 0.22);
      ctx.fill();
      if (t === GAP) {
        // A swirling hole in the clouds: cross only by jumping.
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(px + cell / 2, py + cell / 2, cell * 0.38, cell * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7ec8f2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.26, now / 500, now / 500 + 4.2);
        ctx.stroke();
        continue;
      }
      if (t === BRIDGE) {
        ctx.fillStyle = active ? PALETTE.bridgePlank : 'rgba(165,113,61,0.35)';
        for (let i = 0; i < 3; i += 1) {
          const bx = px + 3 + i * ((cell - 6) / 3);
          ctx.fillRect(bx, py + cell * 0.3, (cell - 6) / 3 - 2, cell * 0.4);
        }
        ctx.strokeStyle = active ? PALETTE.bridgeRope : 'rgba(107,74,38,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 2, py + cell * 0.22);
        ctx.lineTo(px + cell - 2, py + cell * 0.22);
        ctx.moveTo(px + 2, py + cell * 0.78);
        ctx.lineTo(px + cell - 2, py + cell * 0.78);
        ctx.stroke();
        if (!active) {
          ctx.fillStyle = '#5d7ea6';
          ctx.font = `bold ${Math.max(10, cell * 0.34)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', px + cell / 2, py + cell / 2);
        }
        continue;
      }
      // Island floor: grass top, earth side.
      ctx.fillStyle = PALETTE.islandSide;
      roundRect(ctx, px + 1, py + 3, cell - 2, cell - 2, cell * 0.22);
      ctx.fill();
      ctx.fillStyle = PALETTE.islandTop;
      roundRect(ctx, px + 1, py + 1, cell - 2, cell * 0.62, cell * 0.2);
      ctx.fill();
      ctx.fillStyle = PALETTE.islandEdge;
      ctx.fillRect(px + 3, py + cell * 0.62, cell - 6, 2);

      if (t === PAD) {
        ctx.fillStyle = PALETTE.padRing;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.pad;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(10, cell * 0.4)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⇈', px + cell / 2, py + cell / 2);
      }
      if (t === PLATE) {
        const pressed = active;
        ctx.fillStyle = pressed ? PALETTE.platePressed : PALETTE.plate;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2 + (pressed ? 2 : 0), cell * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8a5f28';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(9, cell * 0.3)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('●', px + cell / 2, py + cell / 2);
      }
    }
  }

  // Hint route.
  if (world.hintPath.length > 0 && now < world.hintUntil) {
    ctx.strokeStyle = PALETTE.hint;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(ox + (world.player.x + 0.5) * cell, oy + (world.player.y + 0.5) * cell);
    for (const c of world.hintPath) ctx.lineTo(ox + (c.x + 0.5) * cell, oy + (c.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Feathers.
  for (const f of world.feathers) {
    if (f.taken) continue;
    const px = ox + (f.x + 0.5) * cell;
    const py = oy + (f.y + 0.5) * cell;
    const bob = Math.sin(now / 300 + f.x) * 2;
    ctx.fillStyle = PALETTE.featherGlow;
    ctx.beginPath();
    ctx.arc(px, py + bob, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(px, py + bob, cell * 0.13, cell * 0.28, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py + bob - cell * 0.26);
    ctx.lineTo(px + cell * 0.12, py + bob + cell * 0.24);
    ctx.stroke();
  }

  // Sky Gate exit.
  {
    const px = ox + (world.exit.x + 0.5) * cell;
    const py = oy + (world.exit.y + 0.5) * cell;
    const open = gateOpen(world);
    const glow = open ? 0.75 + Math.sin(now / 250) * 0.25 : 0.35;
    ctx.fillStyle = open ? `rgba(47,214,122,${glow})` : `rgba(247,183,49,${glow})`;
    ctx.beginPath();
    ctx.arc(px, py, cell * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = open ? PALETTE.gateOpen : PALETTE.gate;
    ctx.fillRect(px - cell * 0.3, py - cell * 0.3, cell * 0.12, cell * 0.62);
    ctx.fillRect(px + cell * 0.18, py - cell * 0.3, cell * 0.12, cell * 0.62);
    ctx.fillRect(px - cell * 0.3, py - cell * 0.38, cell * 0.6, cell * 0.12);
    ctx.fillStyle = '#3a2c12';
    ctx.font = `bold ${Math.max(9, cell * 0.28)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(open ? 'OPEN' : 'EXIT', px, py + cell * 0.02);
    if (!open) {
      ctx.font = `${Math.max(10, cell * 0.3)}px sans-serif`;
      ctx.fillText('🔒', px, py - cell * 0.52);
    }
  }

  // Gust arrows sweeping across the maze.
  if (wind.gusting) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    const dir = wind.dir;
    for (let i = 0; i < 5; i += 1) {
      const t = ((now / 14 + i * 170) % (canvasW + 200)) - 100;
      const yy = 60 + i * ((canvasH - 120) / 4);
      const ax = dir.x !== 0 ? t : canvasW * 0.15 + i * 90;
      const ay = dir.y !== 0 ? ((now / 14 + i * 170) % (canvasH + 200)) - 100 : yy;
      ctx.font = `bold ${Math.max(18, cell * 0.55)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dir.arrow, ax, ay);
    }
    ctx.fillStyle = '#0b4a73';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`GUST ${dir.arrow} ${dir.name} — hold on!`, 14, 26);
  }

  // Player: a sky sailor with a scarf streaming in the wind.
  {
    let sx = world.player.x;
    let sy = world.player.y;
    if (world.sliding) {
      const t = Math.min(1, Math.max(0, (now - world.slideFrom) / SLIDE_MS));
      const eased = 1 - (1 - t) * (1 - t);
      sx = world.previous.x + (world.player.x - world.previous.x) * eased;
      sy = world.previous.y + (world.player.y - world.previous.y) * eased;
    }
    const px = ox + (sx + 0.5) * cell;
    const py = oy + (sy + 0.5) * cell;
    const bump = now < world.bumpUntil ? Math.sin(now / 30) * 1.5 : 0;
    // Scarf streams downwind.
    ctx.strokeStyle = PALETTE.playerScarf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px - wind.dir.x * 4, py - cell * 0.18);
    ctx.lineTo(px - wind.dir.x * cell * 0.42, py - cell * 0.18 - wind.dir.y * cell * 0.42 + Math.sin(now / 160) * 3);
    ctx.stroke();
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(px + bump, py, cell * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Kite hat / face.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px + bump - cell * 0.1, py - cell * 0.08, cell * 0.06, 0, Math.PI * 2);
    ctx.arc(px + bump + cell * 0.1, py - cell * 0.08, cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(px + bump - cell * 0.1, py - cell * 0.08, cell * 0.03, 0, Math.PI * 2);
    ctx.arc(px + bump + cell * 0.1, py - cell * 0.08, cell * 0.03, 0, Math.PI * 2);
    ctx.fill();
  }

  // Start flag.
  {
    const px = ox + (world.start.x + 0.5) * cell;
    const py = oy + (world.start.y + 0.5) * cell;
    ctx.strokeStyle = '#33475b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - cell * 0.3, py + cell * 0.3);
    ctx.lineTo(px - cell * 0.3, py - cell * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#2e86ff';
    ctx.beginPath();
    ctx.moveTo(px - cell * 0.3, py - cell * 0.3);
    ctx.lineTo(px - cell * 0.05, py - cell * 0.2);
    ctx.lineTo(px - cell * 0.3, py - cell * 0.1);
    ctx.closePath();
    ctx.fill();
  }

  // Toast.
  if (world.toast && now < world.toastUntil) {
    ctx.font = 'bold 16px sans-serif';
    const tw = ctx.measureText(world.toast).width + 24;
    ctx.fillStyle = 'rgba(11,58,90,0.88)';
    roundRect(ctx, (canvasW - tw) / 2, canvasH - 38, tw, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.toast, canvasW / 2, canvasH - 23);
  }
  return { cell, ox, oy };
}

export function cellFromPoint(world, layout, px, py) {
  const gx = Math.floor((px - layout.ox) / layout.cell);
  const gy = Math.floor((py - layout.oy) / layout.cell);
  if (gx < 0 || gx >= world.cols || gy < 0 || gy >= world.rows) return null;
  return { x: gx, y: gy };
}

export function keyLegendText(world) {
  const wind = windState(world);
  return `Wind ${wind.dir.arrow} ${wind.dir.name} · ${wind.gusting ? 'GUSTING' : 'calm'} · ⇈ jump pad · ● plate opens the rope bridge · 🪶 feathers open the gate`;
}
export { WIND_DIRS };
