import type { Obstacle } from './types';

export const GOJO = {
  blue: { reach: 25, travel: 0.25, radius: 62, pull: 0.12 },
  red: { reach: 45, travel: 0.13, wave: 0.28, radius: 94, launch: 0.48 },
  purple: { reach: 80, charge: 0.15, travel: 0.71, poweredTravel: 0.55, radius: 83 },
  domain: { duration: 10, intro: 0.35, guard: 86, freeze: 0.10 },
} as const;

export interface GojoDistortion {
  target: Obstacle;
  artwork: Obstacle;
  at: number;
  playerX: number;
  x: number;
  y: number;
  mode: 'pull' | 'freeze' | 'launch';
}
