// Every tuning number and colour for Starfall Salvage in one place. The playfield is a fixed
// 960x600 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 960, height: 600, floorY: 556 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SKIFF = {
  width: 86,
  height: 26,
  netWidth: 64,
  netHeight: 30,
  speed: 520,
  y: 516,
};

export const LIVES = 3;

export const SHARD = {
  small: { size: 14, points: 10, fallMin: 130, fallMax: 190, color: '#5fe8ff' },
  big: { size: 24, points: 30, fallMin: 105, fallMax: 150, color: '#ffb347' },
  gold: { size: 18, points: 100, fallMin: 80, fallMax: 110, color: '#ffe14d' },
};

export const MINE = {
  size: 22,
  points: 25,
  fallMin: 95,
  fallMax: 140,
};

export const BOLT = { width: 5, height: 18, speed: 780, cooldown: 0.16 };

export const POWERUP = {
  magnetSeconds: 8,
  fallSpeed: 70,
};

/** Combo: every 5 catches in a row without dropping a shard raises the multiplier, capped here. */
export const COMBO_STEP = 5;
export const COMBO_MAX = 5;

/** Wave n spawns this many shards before the wave-clear bonus; speed and mines grow with n. */
export const WAVE = {
  quotaBase: 26,
  quotaPerWave: 8,
  clearBonus: 150,
  speedPerWave: 0.09,
  mineChanceBase: 0.16,
  mineChancePerWave: 0.02,
  goldChance: 0.06,
  bigChance: 0.22,
};

export const PALETTE = {
  spaceTop: '#0a1030',
  spaceBottom: '#04050d',
  floor: '#131a3d',
  floorLine: '#2a3a7d',
  skiffHull: '#e8ecff',
  skiffTrim: '#ff5d73',
  skiffGlow: '#7fb2ff',
  net: '#9fe8ff',
  bolt: '#fff3a0',
  mineBody: '#1c2030',
  mineSpike: '#ff4d5e',
  mineLight: '#ff2e42',
  text: '#eef1ff',
  dimText: '#8b93c9',
  gold: '#ffe14d',
  danger: '#ff4d5e',
  panel: 'rgba(8, 12, 34, 0.88)',
  panelEdge: '#33418f',
};

export const FONT = {
  hud: '700 22px "Segoe UI", Arial, sans-serif',
  hudSmall: '700 15px "Segoe UI", Arial, sans-serif',
  big: '800 64px "Segoe UI", Arial, sans-serif',
  title: '800 58px "Segoe UI", Arial, sans-serif',
  sub: '600 20px "Segoe UI", Arial, sans-serif',
  body: '500 17px "Segoe UI", Arial, sans-serif',
};

export const BEST_KEY = 'starfall-salvage-best';
