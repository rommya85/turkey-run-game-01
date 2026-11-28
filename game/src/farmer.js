// The farmer who chases the turkey from the left edge. He is not a scripted animation: he
// has three states, and the player's speed decides which one he is in.
//   chase  — the turkey is not running right or it got hurt, so he closes in.
//   fallBack — the turkey runs right or hides, so he loses ground.
//   search — the turkey is ducked inside a haystack: he stops, looks around, and loses the
//            trail fast. Hiding is the only way to push him far back once he is close.
// He catches the turkey when his hand gets within FARMER.catchGap of it.
//
// The final chase (stage 4): with `sprinting` set he never falls back. He creeps forward
// at FARMER.sprintCreep no matter what the turkey does — hiding is the only way to shed
// him, and a catch still knocks him back. From his usual stage-4 start he reaches the
// turkey's neighbourhood by the finish without ever catching a player who keeps running.
import { FARMER, FIELD } from './config.js';

export const FARMER_CHASE = 0;
export const FARMER_FALLBACK = 1;
export const FARMER_SEARCH = 2;

export function createFarmer() {
  const farmer = {
    x: FARMER.startX,
    width: FARMER.width,
    height: FARMER.height,
    state: FARMER_CHASE,
    /** Seconds until his "!" alert fades. */
    alert: 0,
    /** How close he is, 0 (far away) to 1 (about to catch the turkey). */
    closeness: 0,
  };

  function reset() {
    farmer.x = FARMER.startX;
    farmer.state = FARMER_CHASE;
    farmer.alert = 0;
    farmer.closeness = 0;
  }

  /**
   * Advance one step. `playerX` is the turkey's left edge, `movingRight` is whether the
   * player is running right, `hiding` is whether it ducks inside a haystack, `speed` is
   * the world's scroll speed, `sprinting` is whether the final chase is on (stage 4):
   * then he creeps forward instead of falling back. Returns true when he catches the
   * turkey.
   */
  function step(dt, playerX, movingRight, hiding, speed, sprinting) {
    if (sprinting) {
      // The final chase: no retreat, no rest. He closes in at a fixed creep — the only
      // escape is to hide, which still makes him lose the trail fast.
      farmer.state = hiding ? FARMER_SEARCH : FARMER_CHASE;
      if (hiding) farmer.x -= FARMER.loseTrailSpeed * dt;
      else farmer.x += FARMER.sprintCreep * dt;
    } else {
      if (hiding) farmer.state = FARMER_SEARCH;
      else if (movingRight) farmer.state = FARMER_FALLBACK;
      else farmer.state = FARMER_CHASE;

      if (farmer.state === FARMER_SEARCH) farmer.x -= FARMER.loseTrailSpeed * dt;
      else if (farmer.state === FARMER_FALLBACK) farmer.x -= FARMER.retreatSpeed * dt;
      else farmer.x += (FARMER.approachSpeed + (playerX < 400 ? FARMER.farLeftBonus : 0)) * dt;
    }

    if (farmer.x < FARMER.startX) farmer.x = FARMER.startX;
    const maxX = playerX - FARMER.catchGap - farmer.width;
    if (farmer.x > maxX) farmer.x = maxX;

    farmer.closeness = Math.max(0, Math.min(1, 1 - (playerX - farmer.x - farmer.width) / 420));
    if (farmer.closeness > 0.6) farmer.alert = Math.max(farmer.alert, 0.5);
    if (farmer.alert > 0) farmer.alert = Math.max(0, farmer.alert - dt);
    return farmer.x + farmer.width >= playerX - FARMER.catchGap;
  }

  /** Shove him back after a catch, so the turkey gets a second chance. */
  function knockback() {
    farmer.x -= FARMER.knockback;
    if (farmer.x < FARMER.startX) farmer.x = FARMER.startX;
    farmer.alert = 0;
  }

  return { farmer, reset, step, knockback };
}
