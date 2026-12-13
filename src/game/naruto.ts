export const NARUTO = {
  rasengan: { reach: 24, massiveReach: 45, radius: 22, charge: 0.04, travel: 0.43, pull: 0.10, blast: 115, burst: 0.25, smoke: 0.15 },
  wind: { reach: 75, charge: 0.14, travel: 0.59, radius: 29, domeStart: 20, domeRadius: 140, blastDuration: 0.25 },
  cloak: { duration: 10, intro: 0.30, burst: 128, guard: 92, tailLife: 0.24 },
  bomb: { charge: 0.12, travel: 0.41, radius: 51, blast: 0.46 },
} as const;

export interface NarutoTailHit {
  x: number;
  y: number;
  at: number;
}
