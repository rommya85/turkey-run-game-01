// The three stages of the escape, from the farmyard to the kitchen to the forest edge.
// Distance is 0 to 100 percent of ESCAPE_DISTANCE; each stage names itself, tints the sky
// and ground, and changes what spawns and how fast the world scrolls.
import { ESCAPE_DISTANCE } from './config.js';

export const STAGES = [
  {
    name: 'The Farmyard',
    tip: 'Jump the fences — Space or click!',
    from: 0,
    to: 33,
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
    from: 33,
    to: 66,
    sky: 1,
    obstacleInterval: 1.25,
    spawns: { fence: 3, haybale: 3, puddle: 1, flame: 0 },
    knifeEvery: 1.7,
  },
  {
    name: 'The Kitchen',
    tip: 'Mind the oven flames — and the knives!',
    from: 66,
    to: 100,
    sky: 2,
    obstacleInterval: 1.0,
    spawns: { fence: 2, haybale: 2, puddle: 0, flame: 3 },
    knifeEvery: 1.3,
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
