import type { Obstacle } from './types';

export const MARIO = {
  fire: { reach: 26, radius: 13, delay: 0.065, travel: 0.56, drop: 0.18, coinEnergy: 4, coinLife: 0.56 },
  shell: { reach: 75, radius: 18, charge: 0.09, travel: 0.61, dive: 0.22, blast: 8, wave: 0.38 },
  star: { duration: 10, intro: 0.25, shellScale: 2.5, speed: 1.10 },
  launch: { speed: 450, gravity: 1500, life: 1.15 },
} as const;

export interface MarioLaunch {
  obstacle: Obstacle;
  at: number;
  vx: number;
  spin: number;
}

export function marioFireBounce(t: number, count: number): number {
  return Math.max(0, (t - MARIO.fire.drop) / (1 - MARIO.fire.drop)) * Math.max(1, count - 1);
}

export function marioShellStops(target: Obstacle): boolean {
  return target.kind === 'overhead_beam' || target.kind === 'block' ||
    target.kind === 'triple_spike' || target.kind === 'tall_spike';
}
