import type { ObstacleKind } from './types';

export const SUKUNA = {
  slash: { reach: 24, halfHeight: 103, recovery: 0.12, fragmentSlide: 0.10, fragmentLife: 0.32 },
  world: { reach: 48, halfHeight: 235 },
  fuga: { reach: 76, charge: 0.15, travel: 0.45, radius: 31, domainRadius: 53, column: 5, domainColumn: 8, height: 1400, burn: 0.76 },
  domain: { duration: 10, intro: 0.35, radius: 6, halfHeight: 115 },
} as const;

export type SukunaCutPattern = 'down' | 'up' | 'cross' | 'world';

export interface SukunaCut {
  x: number;
  y: number;
  w: number;
  h: number;
  at: number;
  kind: ObstacleKind;
  pattern: SukunaCutPattern;
}
