// Game boot and loop: screens, HUD, buttons, animation frames.
// One job: wire the world, input, rendering, minimap and sound together.
import { GAME_NAME, LEVELS, WIND_CYCLE_MS, GUST_MS } from './config.js';
import { createWorld, updateWorld, stepPlayer, applyHint, exploredPercent, displaySeconds, formatTime, findPath, windState, gateOpen } from './world.js';
import { createInput } from './input.js';
import { drawMaze, cellFromPoint, keyLegendText } from './render.js';
import { drawMinimap } from './minimap.js';
import { createAudio } from './audio.js';
import { stageShot, shotLevelIndex } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const isShot = shotName === 'start' || shotName === 'play' || shotName === 'map' || shotName === 'win';

let levelIndex = isShot ? shotLevelIndex(shotName) : 0;
let seedBump = 0;
let world = createWorld(levelIndex);
if (isShot) {
  world = stageShot(world, shotName);
  world.paused = false;
  world.sliding = false;
  world.bumpUntil = 0;
  world.toastUntil = 0;
  if (shotName !== 'win') world.started = true;
}
const audio = createAudio();
let input = null;
let layout = { cell: 32, ox: 0, oy: 0 };
let winOverlayShown = false;
let lastGustState = false;

const canvas = document.getElementById('maze-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');
const hudLevel = document.getElementById('hud-level');
const hudTime = document.getElementById('hud-time');
const hudMoves = document.getElementById('hud-moves');
const hudFeathers = document.getElementById('hud-feathers');
const hudMap = document.getElementById('hud-map');
const hudWind = document.getElementById('hud-wind');
const windBar = document.getElementById('wind-bar-fill');
const levelNote = document.getElementById('level-note');
const keyLegend = document.getElementById('key-legend');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayBody = document.getElementById('overlay-body');
const overlayButton = document.getElementById('overlay-button');
const pauseBadge = document.getElementById('pause-badge');

function attachWorldCallbacks(w) {
  w.onStep = (dest) => {
    if (dest.jumped) audio.jump();
    else audio.step();
  };
  w.onFeather = () => {
    audio.feather();
    if (gateOpen(w)) audio.gate();
  };
  w.onWin = () => audio.win();
  w.onGust = () => audio.gust();
}

function wireInput() {
  input = createInput(world, {
    onMoved: (moved) => { if (moved === false) audio.bump(); },
    onRestart: () => loadLevel(levelIndex, seedBump),
    onNewMaze: () => loadLevel(levelIndex, seedBump + 1),
    onHint: () => { audio.click(); },
    onPause: () => togglePause(),
    onBlockedClick: () => { audio.bump(); },
  });
  attachWorldCallbacks(world);
}
wireInput();

function resizeCanvases() {
  const stage = document.getElementById('stage');
  const rect = stage.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(320, Math.floor(rect.width * dpr));
  canvas.height = Math.max(240, Math.floor(rect.height * dpr));
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  const mapBox = document.getElementById('minimap-box');
  const mapRect = mapBox.getBoundingClientRect();
  minimapCanvas.width = Math.floor(mapRect.width * dpr);
  minimapCanvas.height = Math.floor(mapRect.width * dpr);
  minimapCanvas.style.width = `${mapRect.width}px`;
  minimapCanvas.style.height = `${mapRect.width}px`;
}

function refreshHud() {
  const level = LEVELS[world.levelIndex];
  hudLevel.textContent = `ISLAND ${world.levelIndex + 1} / ${LEVELS.length}`;
  hudTime.textContent = formatTime(displaySeconds(world));
  hudMoves.textContent = String(world.moves);
  hudFeathers.textContent = `${world.collectedFeathers}/${world.totalFeathers} 🪶`;
  hudMap.textContent = `${exploredPercent(world)}%`;
  const wind = windState(world);
  hudWind.textContent = `${wind.dir.arrow} ${wind.dir.name} ${wind.gusting ? 'GUST!' : 'calm'}`;
  hudWind.classList.toggle('gusting', wind.gusting);
  windBar.style.width = `${Math.round((wind.phase / WIND_CYCLE_MS) * 100)}%`;
  windBar.classList.toggle('gusting', wind.gusting);
  levelNote.textContent = `Island ${world.levelIndex + 1}: ${level.note} — ${level.cols}×${level.rows} islands, ${level.feathers} feathers, ${level.jumps} jump gap${level.jumps === 1 ? '' : 's'}, ${level.bridges} rope bridge${level.bridges === 1 ? '' : 's'}.`;
  keyLegend.textContent = keyLegendText(world);
  pauseBadge.style.display = world.paused && !world.won ? 'block' : 'none';
}

function showOverlay(title, body, buttonLabel, onButton) {
  overlayTitle.textContent = title;
  overlayBody.textContent = body;
  overlayButton.textContent = buttonLabel;
  overlay.style.display = 'flex';
  overlayButton.onclick = () => {
    audio.unlock();
    audio.click();
    onButton();
  };
}

function hideOverlay() { overlay.style.display = 'none'; }

function showWinOverlay() {
  const seconds = displaySeconds(world);
  if (world.levelIndex >= LEVELS.length - 1) {
    showOverlay('ALL SKY ISLANDS CROSSED!',
      `You gathered every feather and sailed through all ${LEVELS.length} islands. Final run: ${formatTime(seconds)} · ${world.moves} moves · map ${exploredPercent(world)}% explored. Sail again from Island 1?`,
      'SAIL AGAIN', () => { hideOverlay(); loadLevel(0, 0); });
  } else {
    showOverlay('SKY GATE REACHED!',
      `Island ${world.levelIndex + 1} crossed in ${formatTime(seconds)} · ${world.moves} moves · ${world.collectedFeathers}/${world.totalFeathers} feathers · map ${exploredPercent(world)}% explored. Ready for Island ${world.levelIndex + 2}?`,
      'NEXT ISLAND →', () => { hideOverlay(); loadLevel(world.levelIndex + 1, 0); });
  }
}

function loadLevel(index, bump) {
  levelIndex = index;
  seedBump = bump;
  const seed = LEVELS[index].seed + bump * 1000;
  world = createWorld(index, seed);
  winOverlayShown = false;
  hideOverlay();
  wireInput();
  resizeCanvases();
  refreshHud();
}

function togglePause() {
  if (world.won) return;
  world.paused = !world.paused;
  audio.click();
  refreshHud();
}

document.getElementById('btn-new').addEventListener('click', () => { audio.unlock(); audio.click(); loadLevel(levelIndex, seedBump + 1); });
document.getElementById('btn-hint').addEventListener('click', () => {
  audio.unlock();
  const n = applyHint(world);
  if (n === 0) { world.toast = 'No route found from here.'; world.toastUntil = world.now + 2000; }
  else audio.click();
});
document.getElementById('btn-restart').addEventListener('click', () => { audio.unlock(); audio.click(); loadLevel(levelIndex, seedBump); });
document.getElementById('btn-pause').addEventListener('click', () => { audio.unlock(); togglePause(); });
document.getElementById('btn-sound').addEventListener('click', (e) => {
  audio.unlock();
  const muted = audio.toggleMute();
  e.target.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
});
document.getElementById('btn-next').addEventListener('click', () => {
  audio.unlock(); audio.click();
  loadLevel((levelIndex + 1) % LEVELS.length, 0);
});
document.addEventListener('keydown', (event) => {
  audio.unlock();
  input.handleKey(event);
});
canvas.addEventListener('click', (event) => {
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssX = event.clientX - rect.left;
  const cssY = event.clientY - rect.top;
  // drawMaze works in device pixels; convert the click to that space.
  const cell = cellFromPoint(world, { cell: layout.cell * dpr, ox: layout.ox * dpr, oy: layout.oy * dpr }, cssX * dpr, cssY * dpr);
  input.handleClick(cell);
});

window.addEventListener('resize', resizeCanvases);
resizeCanvases();
refreshHud();

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(100, now - lastNow);
  lastNow = now;
  const wasGusting = windState(world).gusting;
  updateWorld(world, dt, now);
  const gusting = windState(world).gusting;
  if (gusting && !wasGusting && world.started && !world.won) lastGustState = true;
  input.pump(now);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rect = canvas.getBoundingClientRect();
  layout = drawMaze(ctx, world, rect.width, rect.height, now);
  const mapCtx = minimapCanvas.getContext('2d');
  const mapRect = minimapCanvas.getBoundingClientRect();
  mapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMinimap(mapCtx, world, mapRect.width);
  refreshHud();
  if (world.won && !winOverlayShown) {
    winOverlayShown = true;
    showWinOverlay();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.SKY_ISLANDS = {
  gameName: GAME_NAME,
  getWorld: () => world,
  createWorld,
  findPath,
  stepPlayer,
  windState,
  exploredPercent,
  loadLevel: (i, b) => loadLevel(i, b ?? 0),
};
