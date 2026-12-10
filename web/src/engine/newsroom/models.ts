// Stylised models of traffic, audience trust and legal risk. They are teaching
// models: the coefficients show the direction of each effect (fresh and first
// beats late, clickbait buys clicks and costs trust, a false claim about a
// person invites a claim), not measured values.

import { between, competitorSchedule, norm, stream } from './world';
import type { Claim } from './claims';
import type { GameState, Scenario, Version } from './types';

export const BASE_INTEREST = 1000;
/** Minutes after which interest in a breaking story halves. */
export const HALF_LIFE = 240;
export const CLICKBAIT = ['шок', 'сенсац', 'вы не поверите', 'ужас', 'срочно!', 'кошмар', 'жесть', 'shock', 'you won’t believe', "you won't believe", 'horror', 'breaking!', 'urgent!', 'nightmare', 'insane'];

export function clickbait(headline: string): boolean {
  const h = norm(headline);
  return CLICKBAIT.some((w) => h.includes(w)) || /!{2,}/.test(headline);
}

/** Readers of one version: freshness × first-mover × headline × trust, with ±10% seeded noise. */
export function versionTraffic(scenario: Scenario, state: GameState, v: Version, index: number, trust: number): number {
  const comp = competitorSchedule(scenario, state.seed, state.difficulty);
  const freshness = Math.pow(0.5, v.at / HALF_LIFE);
  const first = index === 0 ? (v.at < comp[0].at ? 1.5 : comp.every((c) => v.at > c.at) ? 0.8 : 1) : 0.4;
  const headline = (/\d/.test(v.headline) ? 1.1 : 1) * (clickbait(v.headline) ? 1.3 : 1);
  const noise = 0.9 + stream(state.seed, 'traffic', index)() * 0.2;
  return Math.round(BASE_INTEREST * freshness * first * headline * (trust / 50) * noise);
}

/** Readers the competitor gets with the same model at neutral trust. */
export function competitorTraffic(scenario: Scenario, state: GameState): number {
  return competitorSchedule(scenario, state.seed, state.difficulty).reduce(
    (sum, c, i) => sum + Math.round(BASE_INTEREST * Math.pow(0.5, c.at / HALF_LIFE) * (i === 0 ? 1.5 : 0.4)),
    0,
  );
}

export interface LegalRoll {
  sentence: string;
  exposure: Claim['legal'];
  chance: number;
  roll: number;
  claimFiled: boolean;
}

const CHANCE = { none: 0, low: 0.05, medium: 0.25, high: 0.6 } as const;

/** Roll a claim or complaint for every exposed published claim, from the legal stream. */
export function legalRolls(state: GameState, claims: readonly Claim[]): LegalRoll[] {
  return claims
    .filter((c) => c.legal !== 'none')
    .map((c, i) => {
      const roll = between(stream(state.seed, 'legal', i), 1, 100) / 100;
      const chance = CHANCE[c.legal];
      return { sentence: c.sentence, exposure: c.legal, chance, roll, claimFiled: roll <= chance };
    });
}
