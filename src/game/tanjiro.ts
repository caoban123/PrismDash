import type { Obstacle } from './types';

export const TANJIRO = {
  wheel: { reach: 24, sunReach: 40, radius: 43, sunRadius: 75, charge: 0.08, travel: 0.43, wake: 0.39 },
  dragon: { reach: 75, charge: 0.15, sunCharge: 0.10, travel: 0.69, radius: 49, height: 76, amplitude: 48, splash: 0.38 },
  mark: { duration: 10, intro: 0.30, burst: 125, detect: 120, guard: 63 },
  thread: { warning: 0.08, sever: 0.13 },
} as const;

export interface TanjiroThread {
  target: Obstacle;
  at: number;
  fire: boolean;
  mode: 'wheel' | 'guard';
  severedAt?: number;
}
