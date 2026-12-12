// Sky Islands: levels, palette and tuning. One job: the numbers.
// Six floating-island mazes, each bigger than the last, with more
// feathers to gather, more jump gaps and more rope bridges.
export const GAME_NAME = 'Sky Islands';
export const GAME_TAGLINE = 'Ride the wind between floating islands, gather sky feathers, and open the Sky Gate.';

export const LEVELS = [
  { cols: 11, rows: 11, seed: 1201, feathers: 3, jumps: 1, bridges: 0, note: 'Calm skies — learn the wind' },
  { cols: 13, rows: 13, seed: 1202, feathers: 3, jumps: 1, bridges: 1, note: 'First rope bridge and jump gap' },
  { cols: 15, rows: 15, seed: 1203, feathers: 4, jumps: 2, bridges: 1, note: 'Stronger gusts, longer crossings' },
  { cols: 17, rows: 17, seed: 1204, feathers: 4, jumps: 2, bridges: 2, note: 'Two bridges, shifting wind' },
  { cols: 19, rows: 19, seed: 1205, feathers: 5, jumps: 3, bridges: 2, note: 'High islands, hard gusts' },
  { cols: 21, rows: 21, seed: 1206, feathers: 5, jumps: 3, bridges: 2, note: 'The Sky Gate at the edge of the world' },
];

// Tile codes in world.grid.
export const WALL = 0;
export const FLOOR = 1;
export const GAP = 2;
export const PAD = 3;
export const PLATE = 4;
export const BRIDGE = 5;

export const WIND_CYCLE_MS = 6000;
export const GUST_MS = 2600;
export const GUST_PUSH_MS = 900;
export const WIND_DIRS = [
  { x: 1, y: 0, arrow: '→', name: 'EAST' },
  { x: 0, y: 1, arrow: '↓', name: 'SOUTH' },
  { x: -1, y: 0, arrow: '←', name: 'WEST' },
  { x: 0, y: -1, arrow: '↑', name: 'NORTH' },
];
export const HINT_SECONDS_COST = 5;
export const SLIDE_MS = 140;

export const PALETTE = {
  skyTop: '#7ec8f2',
  skyBottom: '#e8f7ff',
  islandTop: '#8fd07a',
  islandSide: '#7a5a3c',
  islandEdge: '#5d432c',
  wallCloud: '#ffffff',
  pad: '#ff9f2e',
  padRing: '#fff3d6',
  plate: '#c98f4e',
  platePressed: '#e8b34b',
  bridgePlank: '#a5713d',
  bridgeRope: '#6b4a26',
  feather: '#ffd23f',
  featherGlow: '#fff6c9',
  gate: '#f7b731',
  gateOpen: '#2fd67a',
  player: '#ff5d5d',
  playerScarf: '#2e86ff',
  hint: '#ffffff',
};
