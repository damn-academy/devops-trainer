import { validateScenario } from './world';
import type { Scenario } from './types';

const scenarios = new Map<string, Scenario>();

/** Register scenarios; a scenario with broken references fails loudly at load time. */
export function registerNewsScenarios(list: readonly Scenario[]): void {
  for (const s of list) {
    const errors = validateScenario(s);
    if (errors.length) throw new Error(`Invalid newsroom scenario ${s.id}: ${errors.join('; ')}`);
    if (scenarios.has(s.id) && scenarios.get(s.id) !== s) throw new Error(`Duplicate newsroom scenario: ${s.id}`);
    scenarios.set(s.id, s);
  }
}

export function getNewsScenario(id: string): Scenario | undefined {
  return scenarios.get(id);
}
