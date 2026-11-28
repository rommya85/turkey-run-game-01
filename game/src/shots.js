// The screenshot scenes behind ?shot=start|play|end|win. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (jump when an obstacle is close, sidestep a falling knife, duck in a haystack when the
// farmer is near, chase corn when it is safe), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { ESCAPE_DISTANCE, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, KIND_FENCE, KIND_FLAME, KIND_HAYBALE, KIND_HAYSTACK } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot reacts: the play scene's pilot looks well ahead
 * and keeps all its lives; the end scene's looks only a moment ahead, so it trips on a fence
 * once the farmer closes in, as a hurried player does.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.22;

/** The nearest ground obstacle ahead of the turkey, or null. */
function nearestObstacle(state) {
  let found = null;
  for (const o of state.obstacles) {
    if (!o.active) continue;
    if (o.kind !== KIND_FENCE && o.kind !== KIND_FLAME && o.kind !== KIND_HAYBALE && o.kind !== KIND_HAYSTACK) continue;
    if (o.x + o.width < state.player.x) continue;
    if (found === null || o.x < found.x) found = o;
  }
  return found;
}

/** A knife whose landing spot is near the turkey, warned or already falling, or null. */
function threateningKnife(state) {
  const centre = state.player.x + state.player.width / 2;
  for (const k of state.knives) {
    if (!k.active || (k.state !== 'warn' && k.state !== 'fall')) continue;
    if (Math.abs(k.x + k.width / 2 - centre) < 130) return k;
  }
  return null;
}

/** The lowest corn on screen, or null. */
function lowestCorn(state) {
  let corn = null;
  for (const p of state.pickups) {
    if (!p.active) continue;
    if (corn === null || p.y > corn.y) corn = p;
  }
  return corn;
}

function autopilot(state, farmer, horizon) {
  const player = state.player;
  const centre = player.x + player.width / 2;
  const obstacle = nearestObstacle(state);
  let jump = false;
  let duck = false;

  // The default is to keep running right: that is what keeps the farmer behind. The pilot
  // only ever stops or moves left to sidestep a knife or to hide in a haystack.
  let run = 1;

  // A falling knife: step away from where it lands.
  const knife = threateningKnife(state);
  if (knife !== null) {
    run = knife.x + knife.width / 2 < centre ? 1 : -1;
  }

  // An obstacle ahead: jump it, unless it is a haystack, the farmer is near and we are
  // already inside it — then duck and let him lose the trail. The jump stays up about
  // 1.05 s, so it starts when the obstacle is about 0.38 s away — early enough to be
  // above it when it arrives, late enough to still be up when it passes. Ducking early,
  // before the haystack covers the turkey, would leave it standing still in an
  // obstacle's path. The end scene's pilot reacts far too late, which is why it trips.
  if (obstacle !== null) {
    const gap = obstacle.x - (player.x + player.width);
    if (obstacle.kind === KIND_HAYSTACK && farmer.farmer.closeness > 0.4 && gap < 0 && gap > -96) {
      duck = true; // hide in the haystack while he is near
      run = 0;
    } else if (gap < state.scrollSpeed * (horizon >= 0.5 ? 0.38 : horizon) && gap > -10 && player.onGround) {
      jump = true;
    }
  }

  // Chase the lowest corn when nothing is threatening us, but only to the right: moving
  // left for corn lets the farmer close in. High corn is skipped: jumping for it while
  // an obstacle approaches would land the turkey on the obstacle.
  const corn = lowestCorn(state);
  if (corn !== null && knife === null && obstacle === null && player.onGround) {
    const target = corn.x + corn.width / 2;
    if (target > centre + 40) run = 1;
  }
  return { run, jump, duck };
}

/**
 * Set `world` to the named scene (start, play, end or win; any other name is start) and
 * return the screen to draw over it and the best score to show. `trace`, when given, is
 * called with (frame, events, state) after every step, for tests that want to see why a
 * scene ended the way it did.
 */
export function stageShot(name, world, farmer, trace) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'win') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { run: 0, jump: false, duck: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'win') {
    // Start almost at the forest with the score of a good run behind it, then run the last
    // stretch for real.
    world.state.distance = ESCAPE_DISTANCE * 0.94;
    world.state.score = 420;
    for (let i = 0; i < 600 / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, farmer, HORIZON_PLAY), false) & EVENT_WIN) break;
    }
    return { screen: SCREEN_WIN, best: Math.floor(world.state.score) };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, farmer, horizon), false);
    if (trace) trace(i, events, world.state);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
