// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 46,
  height: 34,
  speed: 430,
  fireInterval: 0.16,
  rapidFireInterval: 0.08,
  invulnerable: 2,
  bulletSpeed: 780,
  minY: 380,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Enemy kinds: shape, speed, hit points, score, and the first wave they appear in. */
export const ENEMY = {
  drifter: { hp: 1, speed: 110, score: 50, radius: 20, firstWave: 1 },
  weaver: { hp: 1, speed: 150, score: 100, radius: 18, firstWave: 2 },
  kamikaze: { hp: 1, speed: 200, score: 150, radius: 16, firstWave: 3 },
  tank: { hp: 3, speed: 70, score: 300, radius: 28, firstWave: 4 },
};

export const BULLET = {
  enemySpeed: 260,
  enemyInterval: 1.6,
};

export const POWERUP = {
  dropChance: 0.14,
  lifeChance: 0.08,
  fallSpeed: 120,
  spreadSeconds: 12,
  rapidSeconds: 10,
  shieldSeconds: 15,
};

/** Combo: kills chained inside this window raise the multiplier, capped at x8. */
export const COMBO = { window: 2.5, max: 8 };

/** Waves: spawn pacing, wave-clear bonus, and how many enemies may be live at once. */
export const WAVE = { spawnInterval: 0.85, clearBonus: 500, maxActive: 14 };

export const PALETTE = {
  backdrop: '#070312',
  nebula1: '#1a0b2e',
  nebula2: '#0b1e3a',
  grid: '#1d1440',
  player: '#37f6ff',
  playerGlow: '#00e5ff',
  bullet: '#ffe95e',
  enemyBullet: '#ff4d6d',
  drifter: '#ff5da2',
  weaver: '#ff9f1c',
  kamikaze: '#ff3b30',
  tank: '#b967ff',
  star: '#ffffff',
  powerSpread: '#37f6ff',
  powerRapid: '#ffe95e',
  powerShield: '#7dff6a',
  powerLife: '#ff5da2',
  panel: '#14082b',
  text: '#f2f0ff',
  muted: '#9a8fc7',
  danger: '#ff3b30',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-surge.best';
