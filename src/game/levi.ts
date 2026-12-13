import type { Obstacle } from './types';

export const LEVI = {
  spin: { reach: 24, duration: 0.25, radius: 59 },
  crescent: { reach: 45, duration: 0.36, radius: 44 },
  blitz: { reach: 70, maxTargets: 6, travel: 0.20, invulnerable: 0.25, breakAt: 0.29, fade: 0.25 },
  awakening: { duration: 10, intro: 0.30, burst: 91, counterReach: 4, counterHeight: 70 },
} as const;

export interface LeviBlitz {
  at: number;
  powered: boolean;
  targets: Obstacle[];
  route: Array<{ x: number; y: number }>;
  shattered: boolean;
}
