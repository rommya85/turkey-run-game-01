// The game's rules and state, with no drawing and no browser in it: the turkey's run, the
// farmer's chase, the obstacles and knives and corn, spawning, collisions, score, lives,
// distance and stages. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (sounds, particles, screens) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  CORN, ESCAPE_DISTANCE, FEATHER, FIELD, FARMER, HAYSTACK, KNIFE, LIVES,
  MIN_JUMP_GAP_SECONDS, OBSTACLES, PIE, PLAYER, POOL_SIZE, RUN,
} from './config.js';
import { distancePercent, stageAt, STAGES } from './stages.js';

export const KIND_FENCE = 0;
export const KIND_FLAME = 1;
export const KIND_HAYBALE = 2;
export const KIND_PUDDLE = 3;
export const KIND_HAYSTACK = 4;
export const KIND_KNIFE = 5;
export const KIND_CORN = 6;
export const KIND_FEATHER = 7;
export const KIND_PIE = 8;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_STAGE = 16;
export const EVENT_FEATHER = 32;
export const EVENT_PIE = 64;
export const EVENT_CAUGHT = 128;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random, farmer) {
  const player = {
    x: PLAYER.x,
    y: FIELD.groundY - PLAYER.height,
    vy: 0,
    width: PLAYER.width,
    height: PLAYER.height,
    onGround: true,
    ducking: false,
    invulnerable: 0,
    /** Squash-and-stretch amount, 1 is normal; the renderer reads it. */
    squash: 1,
    /** True while the turkey stands in a puddle. */
    inPuddle: false,
    /** True while the turkey ducks inside a haystack. */
    hiding: false,
  };
  const obstacles = [];
  const knives = [];
  const pickups = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false, phase: 0 });
    knives.push({ active: false, state: 'warn', x: 0, y: 0, width: KNIFE.width, height: KNIFE.height, speed: 0, warnTimer: 0, stuckTimer: 0 });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
  }
  const state = {
    player,
    obstacles,
    knives,
    pickups,
    score: 0,
    lives: LIVES,
    distance: 0,
    stage: 0,
    scrollSpeed: RUN.baseSpeed,
    banner: '',
    bannerTimer: 0,
    elapsed: 0,
    obstacleTimer: 1.2,
    knifeTimer: KNIFE.interval,
    cornTimer: 0.8,
    featherTimer: FEATHER.interval,
    pieTimer: PIE.interval,
    haystackTimer: HAYSTACK.interval,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.ducking = false;
    player.invulnerable = 0;
    player.squash = 1;
    player.inPuddle = false;
    player.hiding = false;
    for (const o of obstacles) o.active = false;
    for (const k of knives) k.active = false;
    for (const p of pickups) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.stage = 0;
    state.scrollSpeed = RUN.baseSpeed;
    state.banner = '';
    state.bannerTimer = 0;
    state.elapsed = 0;
    state.obstacleTimer = 1.2;
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = 0.8;
    state.featherTimer = FEATHER.interval;
    state.pieTimer = PIE.interval;
    state.haystackTimer = HAYSTACK.interval;
    farmer.reset();
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function pickObstacleKind(stage) {
    const spawns = STAGES[stage].spawns;
    const kinds = [];
    if (spawns.fence > 0) kinds.push(['fence', spawns.fence]);
    if (spawns.haybale > 0) kinds.push(['haybale', spawns.haybale]);
    if (spawns.puddle > 0) kinds.push(['puddle', spawns.puddle]);
    if (spawns.flame > 0) kinds.push(['flame', spawns.flame]);
    let total = 0;
    for (const [, weight] of kinds) total += weight;
    let roll = random() * total;
    for (const [name, weight] of kinds) {
      roll -= weight;
      if (roll <= 0) return name;
    }
    return kinds[0][0];
  }

  /**
   * The jump-cycle guard: a new obstacle (or haystack, which the turkey jumps unless it
   * ducks to hide) never spawns closer behind another jumpable obstacle than the turkey
   * needs to land and jump again. Returns false when the spawn must be skipped — the
   * timer still advances, so the next spawn comes at the normal cadence.
   */
  function spacingClear() {
    const minGap = MIN_JUMP_GAP_SECONDS * state.scrollSpeed;
    const spawnX = FIELD.width + 40;
    for (const o of obstacles) {
      if (!o.active || o.kind === KIND_PUDDLE) continue;
      if (spawnX - o.x < minGap) return false;
    }
    return true;
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (item === null) return;
    if (!spacingClear()) return;
    const name = pickObstacleKind(state.stage);
    const def = OBSTACLES[name];
    item.active = true;
    item.kind = name === 'fence' ? KIND_FENCE : name === 'flame' ? KIND_FLAME : name === 'haybale' ? KIND_HAYBALE : KIND_PUDDLE;
    item.width = def.width;
    item.height = def.height;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - def.height;
    item.passed = false;
    item.phase = random() * Math.PI * 2;
  }

  function spawnHaystack() {
    const item = free(obstacles);
    if (item === null) return;
    if (!spacingClear()) return;
    item.active = true;
    item.kind = KIND_HAYSTACK;
    item.width = HAYSTACK.width;
    item.height = HAYSTACK.height;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - HAYSTACK.height;
    item.passed = false;
    item.phase = 0;
  }

  function spawnKnife() {
    const item = free(knives);
    if (item === null) return;
    item.active = true;
    item.state = 'warn';
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    // The blade lands 130–450 px to either side of the turkey, never right on top of it:
    // a knife that starts above the turkey's head is a hit the player cannot see coming.
    const centre = player.x + PLAYER.width / 2;
    const direction = random() < 0.5 ? -1 : 1;
    const offset = 130 + random() * 320;
    item.x = Math.min(FIELD.width - 60, Math.max(20, centre + direction * offset - KNIFE.width / 2));
    item.y = -KNIFE.height;
    item.speed = KNIFE.fallSpeed;
    item.warnTimer = KNIFE.warnSeconds;
    item.stuckTimer = 0;
  }

  function spawnPickup(kind, heightAboveGround) {
    const item = free(pickups);
    if (item === null) return;
    const size = kind === KIND_CORN ? CORN.size : kind === KIND_FEATHER ? FEATHER.size : PIE.size;
    item.active = true;
    item.kind = kind;
    item.width = size;
    item.height = size;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - heightAboveGround - size;
    item.bob = random() * Math.PI * 2;
  }

  function hurt(events) {
    if (player.invulnerable > 0) return events;
    player.invulnerable = PLAYER.invulnerable;
    state.lives -= 1;
    events |= EVENT_HIT;
    if (state.lives <= 0) events |= EVENT_OVER;
    return events;
  }

  /**
   * One fixed step. `controls` is { run: -1|0|1, jump: boolean, duck: boolean }.
   * With `harmless` set (the title screen's backdrop) things move but nothing touches the
   * player, nothing scores and the farmer never catches anyone.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;

    const percent = distancePercent(state.distance);
    const stage = stageAt(percent);
    if (stage !== state.stage) {
      state.stage = stage;
      state.banner = STAGES[stage].name;
      state.bannerTimer = 2.2;
      events |= EVENT_STAGE;
    }
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

    // The world's scroll speed: faster as the turkey nears the forest, slower while it
    // wades through a puddle. The turkey's own left-right run is separate from this.
    const base = RUN.baseSpeed + (RUN.topSpeed - RUN.baseSpeed) * (percent / 100);
    let speed = base;
    if (player.inPuddle) speed *= 0.7;
    state.scrollSpeed = speed;
    if (!harmless) {
      state.distance += speed * dt;
      state.score += (speed * dt) / 50;
    }

    // The turkey runs left and right, jumps with gravity, and ducks to shrink its hitbox.
    player.x = Math.min(PLAYER.maxX, Math.max(PLAYER.minX, player.x + controls.run * PLAYER.moveSpeed * dt));
    player.ducking = controls.duck && player.onGround;
    player.height = player.ducking ? PLAYER.duckHeight : PLAYER.height;
    if (controls.jump && player.onGround) {
      player.vy = -PLAYER.jumpSpeed;
      player.onGround = false;
      player.squash = 1.25;
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - player.height) {
      if (!player.onGround && player.vy > 500) player.squash = 0.8;
      player.y = FIELD.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
    }
    player.squash += (1 - player.squash) * Math.min(1, dt * 10);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Spawning, on the stage's own clocks.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += STAGES[state.stage].obstacleInterval * (0.85 + random() * 0.3);
    }
    state.haystackTimer -= dt;
    if (state.haystackTimer <= 0) {
      spawnHaystack();
      state.haystackTimer += HAYSTACK.interval * (0.8 + random() * 0.4);
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer += STAGES[state.stage].knifeEvery * (0.85 + random() * 0.3);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnPickup(KIND_CORN, random() < 0.45 ? 130 : 0);
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      spawnPickup(KIND_FEATHER, 150);
      state.featherTimer += FEATHER.interval;
    }
    state.pieTimer -= dt;
    if (state.pieTimer <= 0) {
      spawnPickup(KIND_PIE, 0);
      state.pieTimer += PIE.interval;
    }

    // Everything scrolls left with the world.
    for (const o of obstacles) {
      if (!o.active) continue;
      o.x -= speed * dt;
      o.phase += dt * 3;
      if (o.x + o.width < -40) o.active = false;
    }
    for (const p of pickups) {
      if (!p.active) continue;
      p.x -= speed * dt;
      p.bob += dt * 4;
      if (p.x + p.width < -40) p.active = false;
    }
    for (const k of knives) {
      if (!k.active) continue;
      if (k.state === 'warn') {
        k.warnTimer -= dt;
        if (k.warnTimer <= 0) k.state = 'fall';
      } else if (k.state === 'fall') {
        k.y += k.speed * dt;
        if (k.y >= FIELD.groundY - k.height) {
          k.y = FIELD.groundY - k.height;
          k.state = 'stuck';
          k.stuckTimer = KNIFE.stuckSeconds;
        }
      } else {
        k.stuckTimer -= dt;
        if (k.stuckTimer <= 0) k.active = false;
      }
    }

    if (harmless) return events;

    // The farmer: he chases when the turkey is not running right, falls back when it runs
    // right, and loses the trail while it hides ducked inside a haystack.
    player.hiding = false;
    player.inPuddle = false;
    for (const o of obstacles) {
      if (!o.active) continue;
      if (o.kind === KIND_HAYSTACK && player.ducking && overlaps(player, o)) player.hiding = true;
      if (o.kind === KIND_PUDDLE && overlaps(player, o)) player.inPuddle = true;
    }
    const movingRight = controls.run > 0;
    // In the last stage the final chase is on: the farmer sprints and never falls back.
    const sprinting = state.stage === STAGES.length - 1;
    if (farmer.step(dt, player.x, movingRight, player.hiding, speed, sprinting)) {
      events |= EVENT_CAUGHT;
      events = hurt(events);
      farmer.knockback();
      if (events & EVENT_OVER) return events;
    }

    // Hazards and pickups. The player's hitbox is inset a little from its drawn body, so a
    // landing that only grazes a fence's corner does not cost a life.
    const playerBox = { x: player.x + 8, y: player.y + 6, width: player.width - 16, height: player.height - 8 };
    for (const o of obstacles) {
      if (!o.active) continue;
      if (o.kind === KIND_PUDDLE || o.kind === KIND_HAYSTACK) continue;
      if (!o.passed && o.x + o.width < player.x) {
        o.passed = true;
        state.score += RUN.dodgePoints;
      }
      if (overlaps(playerBox, o)) {
        o.active = false;
        events = hurt(events);
        if (events & EVENT_OVER) return events;
      }
    }
    for (const k of knives) {
      if (!k.active || k.state === 'warn') continue;
      const knifeBox = { x: k.x + 8, y: k.y + 10, width: k.width - 16, height: k.height - 10 };
      if (overlaps(playerBox, knifeBox)) {
        k.active = false;
        events = hurt(events);
        if (events & EVENT_OVER) return events;
      }
    }
    for (const p of pickups) {
      if (!p.active) continue;
      if (!overlaps(playerBox, p)) continue;
      p.active = false;
      if (p.kind === KIND_CORN) {
        state.score += CORN.points;
        events |= EVENT_CORN;
      } else if (p.kind === KIND_FEATHER) {
        state.score += FEATHER.points;
        events |= EVENT_FEATHER;
      } else {
        state.lives = Math.min(LIVES, state.lives + 1);
        events |= EVENT_PIE;
      }
    }

    if (state.distance >= ESCAPE_DISTANCE) events |= EVENT_WIN;
    return events;
  }

  reset();
  return { state, reset, step };
}
