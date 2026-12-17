// lab-upgrade-quota judges only what happened after its own preset change:
// the terminal history of the course platform spans the earlier labs, and the
// namespace's events keep refusals from them (review 10-marina, lab 3).
import { describe, expect, it } from 'vitest';
import { upgradeQuota } from '../src/blocks/cozystack/c1/labs/upgrade-quota';
import type { CozyFacts, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const goal = (id: string) => upgradeQuota.parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const PATCH = `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'`;
const EVENTS = 'kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp';
const refusal = (age: string) => `${age}   Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5250m, limited: limits.cpu=6`;
const typed = (at: number, line: string, out: string) => ({ at, line, out, exit: 0, who: 'academy-admin' });

function facts(lines: ReturnType<typeof typed>[], done: [string, number][]): CozyStepFacts {
  const c = { typed: lines, apps: [{ kind: 'Postgres', name: 'orders', ns: 'tenant-academy', deleting: false, spec: { resourcesPreset: 't1.small' } }] } as unknown as CozyFacts;
  return { c, done: new Map(done), now: lines.at(-1)?.at ?? 0 };
}

describe('lab-upgrade-quota goals', () => {
  it('does not count a preflight refusal read before this lab’s preset change', () => {
    // An earlier lab: a patch of orders and a refusal read 20 minutes before this lab.
    const earlier = [typed(1_000, PATCH, 'postgres.apps.cozystack.io/orders patched'), typed(60_000, EVENTS, refusal('40s'))];
    const now = [...earlier, typed(1_300_000, PATCH, 'postgres.apps.cozystack.io/orders patched')];
    expect(goal('read-event').check(facts(now, [['patched', 1_302_000]]))).toBe(false);
    // The old refusal is still in the list, 21 minutes old, right after the new patch.
    const stale = [...now, typed(1_310_000, EVENTS, refusal('21m'))];
    expect(goal('read-event').check(facts(stale, [['patched', 1_302_000]]))).toBe(false);
    // A refusal that happened after the patch, at the bottom of the sorted list.
    const fresh = [...now, typed(1_400_000, EVENTS, `${refusal('21m')}\n${refusal('12s')}`)];
    expect(goal('read-event').check(facts(fresh, [['patched', 1_302_000]]))).toBe(true);
  });
  it('needs the goal `patched` of this lab before it counts anything', () => {
    const lines = [typed(1_000, PATCH, 'postgres.apps.cozystack.io/orders patched'), typed(30_000, EVENTS, refusal('10s'))];
    expect(goal('read-event').check(facts(lines, []))).toBe(false);
    expect(goal('read-event').check(facts(lines, [['patched', 2_000]]))).toBe(true);
  });
});
