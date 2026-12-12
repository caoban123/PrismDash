export const LUFFY = {
  jet: { reach: 16, gearReach: 22, charge: 0.07, duration: 0.43, strikeEnd: 0.54 },
  haki: { charge: 0.42, drop: 0.28, fistRadius: 58, waveRadius: 32, waveDuration: 0.39 },
  gear: { duration: 7, bounceReach: 8, jumpMultiplier: 1.28, pulseDuration: 0.32 },
} as const;

export function elasticJetProgress(t: number): number {
  if (t < 0.49) {
    const outbound = Math.max(0, t / 0.49);
    return 1 - (1 - outbound) ** 2;
  }
  if (t < LUFFY.jet.strikeEnd) return 1;
  return 1 - ((t - LUFFY.jet.strikeEnd) / (1 - LUFFY.jet.strikeEnd)) ** 1.35;
}
