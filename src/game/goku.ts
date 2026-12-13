export const GOKU = {
  ki: { reach: 25, radius: 14, stagger: 0.055, travel: 0.32 },
  beam: { reach: 80, halfHeight: 37, charge: 0.10, duration: 0.60, instinctDuration: 0.80 },
  instinct: { duration: 10, burst: 0.30, burstRadius: 88, afterimage: 0.32 },
  warp: { reach: 35, dash: 8, halfHeight: 91, duration: 0.33 },
} as const;

export interface GokuAfterimage {
  x: number;
  y: number;
  at: number;
  kind: 'warp' | 'dodge';
}
