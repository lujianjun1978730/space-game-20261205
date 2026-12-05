// Every tuning number, colour and world in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const CENTER = { x: 640, y: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const STAR = { radius: 46, name: 'Solace' };

export const SHIP = {
  name: 'SS Aurora',
  radius: 11,
  thrust: 150,
  turn: 3.6,
  maxSpeed: 280,
  brake: 3.0,
};

export const FUEL = {
  max: 100,
  thrustDrain: 4,
  brakeDrain: 3,
  scanCost: 6,
  refuelRate: 25,
};

export const HULL = { max: 100, planetHit: 1, starDrain: 12, invulnerable: 3 };

export const SCAN = { range: 118, time: 1.2 };

export const STATION = { name: 'Haven Station', orbit: 118, dockRange: 58, dockSpeed: 45 };

/** Seven worlds, each with its own colour, terrain and survey value. */
export const PLANETS = [
  { name: 'Cinder', terrain: 'lava plains', color: '#e85d3d', dark: '#7a2413', radius: 30, orbit: 152, dataMin: 120, dataMax: 150 },
  { name: 'Pelagia', terrain: 'ocean world', color: '#3d8fe8', dark: '#123f7a', radius: 26, orbit: 186, dataMin: 130, dataMax: 160 },
  { name: 'Thistle', terrain: 'garden world', color: '#58c96b', dark: '#1d5c2e', radius: 24, orbit: 218, dataMin: 140, dataMax: 170 },
  { name: 'Sirocco', terrain: 'desert world', color: '#e0b45c', dark: '#7a5a1d', radius: 28, orbit: 250, dataMin: 120, dataMax: 150 },
  { name: 'Glacia', terrain: 'ice world', color: '#a8d8e8', dark: '#3d6a7a', radius: 22, orbit: 282, dataMin: 130, dataMax: 160 },
  { name: 'Tempest', terrain: 'storm giant', color: '#9a6ee8', dark: '#452a7a', radius: 40, orbit: 314, dataMin: 150, dataMax: 180, ring: true },
  { name: 'Vesper', terrain: 'barren rock', color: '#9a9a92', dark: '#4a4a44', radius: 20, orbit: 336, dataMin: 110, dataMax: 140 },
];

export const PALETTE = {
  backdrop: '#05070f',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelEdge: '#2a3a5c',
  text: '#eef1f5',
  muted: '#8b93a3',
  fuel: '#f28c2e',
  hull: '#58c96b',
  data: '#5cc8f2',
  credits: '#f2c94c',
  warn: '#e5534b',
  scan: '#5cc8f2',
  nav: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'farlight-survey.best';
