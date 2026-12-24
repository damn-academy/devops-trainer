// c1.three-broken: the goal redis-cause-read wants the refusal of sessions'
// pods, and a long event list keeps it even when it sits in the middle (the
// full walk of C1 filled tenant academy's events past the 40 KB a fact keeps).
import { describe, expect, it } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { clip } from '../src/engine/cozystack-kw/shell';
import type { CozyFacts, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const goal = C1_LABS['c1.three-broken'].parts.flatMap((p) => p.goals).find((g) => g.id === 'redis-cause-read')!;
const read = (out: string) => goal.check({ c: { typed: [{ line: 'kubectl get events -n tenant-academy', at: 1, exit: 0, out, who: 'academy-admin', context: 'management' }] } as unknown as CozyFacts, done: new Map(), now: 2 } as CozyStepFacts);
const SESSIONS = '30s   Warning   FailedCreate   replicaset/rfs-redis-sessions-f79c64bd   Error creating: pods "rfs-redis-sessions-f79c64bd-dj6gb" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=32';
const OLD = '40m   Warning   FailedCreate   job/postgres-orders-init-job   Error creating: pods "postgres-orders-init-job-t7j8l" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1';
const filler = (n: number) => Array.from({ length: n }, (_, i) => `29m   Normal   UpgradeSucceeded   helmrelease/app-${i}   Helm upgrade succeeded for release tenant-academy/app-${i}.v2`).join('\n');

describe('c1.three-broken redis-cause-read', () => {
  it('counts the refusal of sessions, not one an earlier lab left', () => {
    expect(read(`${filler(3)}\n${OLD}\n`)).toBe(false);
    expect(read(`${filler(3)}\n${SESSIONS}\n`)).toBe(true);
  });
  it('keeps the refusal from the middle of a long event list', () => {
    const out = `${filler(400)}\n${SESSIONS}\n${filler(400)}\n`;
    expect(out.length).toBeGreaterThan(40000);
    expect(read(clip(out))).toBe(true);
    expect(clip(out).length).toBeLessThan(out.length);
  });
});

// Persona round 24.12.2026: a learner who saw Revoked and fixed the password before reading the
// frontend's log could never reach the goal, because the log was clean by then.
const cause = C1_LABS['c1.three-broken'].parts.flatMap((p) => p.goals).find((g) => g.id === 'cred-cause-read')!;
type Line = { line: string; out: string; context?: string };
const seen = (lines: Line[]) => cause.check({ c: { logs: [], typed: lines.map((l, i) => ({ at: i + 1, exit: 0, who: 'academy-admin', context: l.context ?? 'management', line: l.line, out: l.out })) } as unknown as CozyFacts, done: new Map(), now: 99 } as CozyStepFacts);

describe('c1.three-broken cred-cause-read', () => {
  it('counts the Revoked state in the list of Credentials without the frontend log', () => {
    expect(seen([{ line: 'kubectl get credentials -n tenant-academy', out: 'NAME   ORIGIN\npostgres-orders.web   orders   web   Revoked   5m' }])).toBe(true);
  });
  it('counts the failed login read in the log followed by a new mint', () => {
    const log = { line: 'kubectl --context front logs deployment/web', out: 'FATAL:  password authentication failed for user "web"', context: 'front' };
    const mint = { line: 'kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json', out: '{"status":{"password":"x"}}' };
    expect(seen([log])).toBe(false);
    expect(seen([mint])).toBe(false);
    expect(seen([log, mint])).toBe(true);
  });
});
