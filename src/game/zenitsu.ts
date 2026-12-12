export const ZENITSU = {
  flash: { reach: 10, counterReach: 14, charge: 0.06, duration: 0.18, radius: 17 },
  dragon: { reach: 34, charge: 0.32, durationPerCut: 0.18, gap: 0.025, radius: 17 },
  form: { duration: 6, dodgeReach: 3, dodgeDuration: 0.12 },
} as const;

export type ZenitsuStep = 'flash' | 'dragon' | 'dodge' | 'counter';

export interface ZenitsuTrace {
  mode: ZenitsuStep;
  leg: number;
  started: number;
  updated: number;
  points: { x: number; y: number }[];
}
