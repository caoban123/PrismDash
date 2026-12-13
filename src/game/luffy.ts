import type { Obstacle } from './types';

export const LUFFY = {
  jet: { reach: 25, punchCount: 7, burst: 0.25, hold: 0.07, width: 38 },
  roc: { reach: 70, charge: 0.19, outbound: 0.30, recoil: 0.24, radius: 76, blast: 7.5, linger: 0.37 },
  whip: { reach: 45, radius: 68, height: 150, travel: 0.33 },
  lightning: { charge: 0.15, travel: 0.31, radius: 34, linger: 0.35 },
  gear: { duration: 10, intro: 0.30, bounceReach: 8, jumpMultiplier: 1.28, pulseDuration: 0.32 },
  toon: { squash: 0.12, life: 0.40 },
} as const;

export interface LuffyToonHit {
  obstacle: Obstacle;
  at: number;
  launch: boolean;
}
