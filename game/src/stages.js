// The four stages of the escape, from the farmyard to the kitchen to the forest edge.
// Distance is 0 to 100 percent of ESCAPE_DISTANCE; each stage names itself, tints the sky
// and ground, and changes what spawns and how fast the world scrolls. The last stage is
// the final chase: the farmer stops falling back and sprints, and the forest gate is in
// sight — the run's climax, not just a faster version of the start.
import { ESCAPE_DISTANCE } from './config.js';

export const STAGES = [
  {
    name: 'The Farmyard',
    tip: 'Jump the fences — Space or click!',
    from: 0,
    to: 25,
    sky: 0,
    /** Seconds between ground obstacles. */
    obstacleInterval: 1.5,
    /** Which obstacles can appear here, as weights. */
    spawns: { fence: 3, haybale: 2, puddle: 1, flame: 0 },
    knifeEvery: 2.2,
  },
  {
    name: 'The Barn',
    tip: 'Duck in a haystack to lose the farmer!',
    from: 25,
    to: 50,
    sky: 1,
    obstacleInterval: 1.25,
    spawns: { fence: 3, haybale: 3, puddle: 1, flame: 0 },
    knifeEvery: 1.7,
  },
  {
    name: 'The Kitchen',
    tip: 'Mind the oven flames — and the knives!',
    from: 50,
    to: 75,
    sky: 2,
    obstacleInterval: 1.0,
    spawns: { fence: 2, haybale: 2, puddle: 0, flame: 3 },
    knifeEvery: 1.3,
  },
  {
    name: 'The Forest Edge',
    tip: 'Final chase — don\'t stop running!',
    from: 75,
    to: 100,
    sky: 3,
    // Same obstacle spacing as the Kitchen (1.0 s): at the stage-4 scroll speed two
    // obstacles closer than one jump cycle (~1.05 s airborne) make an unavoidable
    // double-jump trap, and the autopilot proved it (seed 2 died at 87%, the live
    // playthrough at 98%). The finale is harder because of the chase, not because of
    // bullet-hell density.
    obstacleInterval: 1.0,
    spawns: { fence: 3, haybale: 2, puddle: 0, flame: 3 },
    knifeEvery: 1.2,
  },
];

/** The stage the turkey is in at this distance, 0 to 100 percent. */
export function stageAt(distancePercent) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distancePercent >= STAGES[i].from) return i;
  }
  return 0;
}

/** Distance in percent for a distance in scrolled pixels. */
export function distancePercent(distancePx) {
  return Math.min(100, (distancePx / ESCAPE_DISTANCE) * 100);
}

/** True while the run is in its final chase (the last stage). */
export function isFinalChase(distancePercent) {
  return distancePercent >= STAGES[STAGES.length - 1].from;
}
