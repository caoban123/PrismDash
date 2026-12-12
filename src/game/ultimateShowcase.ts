export const ULTIMATE_SHOWCASE = {
  gojo: { reach: 78, initialRadius: 56 / 24, radius: 10, charge: 0.32 },
  'plumber-hero': { reach: 27, radius: 5, charge: 0.32 },
  'steve-miner': { reach: 18, radius: 7, charge: 0.32 },
  vegeta: { reach: 78, radius: 3, charge: 0.65 },
} as const;

export type ShowcaseMaterial = 'void' | 'star' | 'embers' | 'meteor' | 'shards' | 'flash';

export function isUltimateShowcase(skinId: string): skinId is keyof typeof ULTIMATE_SHOWCASE {
  return Object.hasOwn(ULTIMATE_SHOWCASE, skinId);
}
