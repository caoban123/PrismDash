export const JINWOO = {
  knives: { reach: 24, duration: 0.15, radius: 104, soulTravel: 0.31, soulEnergy: 4 },
  authority: { reach: 70, charge: 0.18, travel: 0.42, radius: 138, crush: 0.10 },
  legion: { duration: 10, intro: 0.30, beamCharge: 0.14, beamDuration: 0.64, beamRadius: 96 },
  igris: { x: 120, radius: 49 },
  beru: { x: 200, radius: 62 },
} as const;

export interface ShadowMinion {
  kind: 'igris' | 'beru';
  x: number;
  y: number;
  radius: number;
  strike?: { x: number; y: number; at: number };
}

export interface ShadowSample {
  x: number;
  y: number;
  at: number;
}
