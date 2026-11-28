// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The turkey runs in place near the left while the farm scrolls past it: distance is the
// run's progress from the farmyard to the forest, 0 to 100 percent.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far the turkey must run, in pixels of scrolled world, to escape. */
export const ESCAPE_DISTANCE = 9000;

export const PLAYER = {
  x: 300,
  width: 64,
  height: 58,
  duckHeight: 34,
  /** How fast the turkey runs left and right, in pixels per second. */
  moveSpeed: 420,
  /** The turkey stays between these x positions on the field. The right edge is well left of
   * where obstacles appear, so there is always time to see one coming and jump it. */
  minX: 80,
  maxX: 700,
  /** Gravity and jump take-off speed, in pixels per second. The jump stays up about 1.05 s
   * with a 288 px apex, so a fence, flame or haybale that arrives just after take-off
   * passes underneath while the turkey is still above it. */
  gravity: 2100,
  jumpSpeed: 1100,
  /** Seconds of mercy after a hit, during which nothing can hurt the turkey again. */
  invulnerable: 2.0,
};

export const LIVES = 3;

export const RUN = {
  /** Scroll speed at the farmyard gate, pixels per second. */
  baseSpeed: 260,
  /** Scroll speed at the forest edge. */
  topSpeed: 430,
  /** Points for every metre of ground the turkey covers. */
  pointsPerMetre: 1,
  /** A clean pass over a fence or a flame is worth this many points. */
  dodgePoints: 5,
};

/** The farmer who chases the turkey from the left edge of the screen. */
export const FARMER = {
  width: 78,
  height: 108,
  /** How far left of the screen he starts, in pixels. -40 keeps a sliver of him visible
   * at the left edge, so the player always sees the chase waiting behind them. */
  startX: -40,
  /** How fast he closes in when the turkey is not running right, in pixels per second. */
  approachSpeed: 55,
  /** Extra approach speed while the turkey cowers on the left of the field. */
  farLeftBonus: 40,
  /** How fast he falls behind while the turkey runs right, in pixels per second. */
  retreatSpeed: 90,
  /** How far he is shoved back when he catches the turkey. */
  knockback: 300,
  /** How close he must get before the turkey is caught (measured to the turkey's left edge). */
  catchGap: 26,
  /** While the turkey hides in a haystack he loses the trail this fast. */
  loseTrailSpeed: 260,
  /** The final chase (stage 4): he never falls back. He creeps forward this fast, in
   * pixels per second, no matter what the turkey does — hiding is the only way to shed
   * him. From his usual stage-4 start (≈ −40 px) he reaches ≈ +70 px by the finish,
   * visible and closing, never catching a player who keeps running (a catch needs
   * x ≥ 196). */
  sprintCreep: 20,
};

/** The finish gate scrolls in once the turkey passes this distance, in percent. */
export const GATE_START_PERCENT = 92;

/**
 * Fairness guard for the jump cycle: two obstacles the turkey must jump (fence, flame,
 * haybale — and a haystack, which the turkey jumps unless it ducks to hide) never
 * arrive closer together than this many seconds. The jump stays up 1.05 s and the
 * turkey needs ~0.07 s of rise to clear a flame after landing, so anything under
 * ~0.75 s is a death the player cannot avoid — the turkey lands on top of the next
 * obstacle. The obstacle timer's own jitter (0.85–1.15×) and the uncoordinated haystack
 * timer both produce such gaps; the guard skips the too-close spawn instead. 0.9 s
 * leaves a small margin for frame granularity and the pilot's reaction.
 */
export const MIN_JUMP_GAP_SECONDS = 0.9;

export const KNIFE = {
  width: 34,
  height: 96,
  /** Seconds between the warning glint and the knife leaving the sky. */
  warnSeconds: 0.55,
  fallSpeed: 950,
  interval: 1.5,
  intervalScale: 0.82,
  minInterval: 0.55,
  /** Seconds a stuck knife stays in the ground before it fades. */
  stuckSeconds: 1.1,
};

export const CORN = {
  size: 26,
  points: 10,
  interval: 1.15,
  intervalJitter: 0.7,
};

export const FEATHER = {
  size: 30,
  points: 50,
  /** A golden feather appears about this often, in seconds of play. */
  interval: 16,
};

export const PIE = {
  size: 34,
  /** A pumpkin pie slice appears about this often, in seconds of play. */
  interval: 34,
};

/** Ground obstacles the turkey jumps over. Each has a width, a height and a stage range. */
export const OBSTACLES = {
  fence: { width: 44, height: 62, minStage: 0, weight: 3 },
  flame: { width: 58, height: 74, minStage: 2, weight: 3 },
  haybale: { width: 72, height: 54, minStage: 0, weight: 2 },
  puddle: { width: 120, height: 10, minStage: 0, weight: 1 },
};

/** Haystacks to hide in: duck while inside one and the farmer loses the trail. */
export const HAYSTACK = { width: 96, height: 118, interval: 9 };

/** How many moving things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#171310',
  /** Autumn sky, farmyard gold through kitchen dusk to the forest edge's deep dusk. */
  sky: ['#f6c453', '#f2a65a', '#e07856', '#6b4a7a'],
  ground: ['#b5773a', '#a06a34', '#8a5a2e', '#6b4a2e'],
  grass: ['#7fae4c', '#6f9e42', '#5d8a38', '#4a7a38'],
  player: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#f3e2c7',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerHat: '#6b4a2f',
  farmerShirt: '#3e6b8e',
  farmerOveralls: '#2f4d6d',
  knife: '#d7dce3',
  handle: '#7a4a26',
  corn: '#f2c94c',
  feather: '#ffd94d',
  flame: ['#ff9d2e', '#ff6b1a', '#ffd23e'],
  hay: '#e0b34c',
  panel: '#241a12',
  text: '#fff6e6',
  muted: '#d8c3a5',
  danger: '#ff5a4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
