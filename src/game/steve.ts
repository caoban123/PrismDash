export const STEVE = {
  pickaxe: { reach: 24, halfHeight: 93, crack: 0.05, duration: 0.24 },
  tnt: { reach: 65, charge: 0.08, travel: 0.54, bounceAt: 0.73, body: 15, fuse: 0.10, blast: 6.8, smoke: 0.47 },
  xp: { scatter: 0.15, energy: 2, initialSpeed: 135, acceleration: 2200 },
  creative: { duration: 10, intro: 0.30, lift: 12 },
  fill: { reach: 45, halfHeight: 142, preview: 0.15 },
  summon: { fall: 0.43 },
} as const;

export interface SteveXp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

export interface SteveCrack {
  x: number;
  y: number;
  w: number;
  h: number;
  at: number;
}
