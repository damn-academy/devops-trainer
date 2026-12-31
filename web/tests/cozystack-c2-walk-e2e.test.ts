// The C2 walk, part 1: the labs of the course platform in course order on ONE
// platform, as a learner who takes the course from module 1 to module 10 keeps
// one saved platform (C1 has the same walk, cozystack-c1-walk-e2e). Each
// single-lab end-to-end test boots a fresh platform; a learner in the browser
// carries the platform from lab to lab, and the browser recheck of 30.12.2026
// (reviews/C2/round-2026-12-29/v05-practice-recheck) found what only that
// shows: the lab of module 10 prepared for 35 minutes after module 6 and failed
// (ПРА-1/1), the lab of module 3 did not start after module 10 (Н-3), and the
// quota goal of module 10 ticked at 20Gi while the move was still refused
// (Н-4). The lab bodies are those of the single-lab files (BODIES_A, BODIES_B);
// every preparation must finish within PREPARE_LIMIT, and the learner's reached
// goals are kept between labs, as the stage keeps them in the session. At the
// end the learner comes back to module 3 without having solved it on this
// platform (the recheck's path: modules 6 and 10 first), and its disk ticket
// must prepare and close. The labs on platforms of their own (c2.tickets,
// the capstone, the exam) are not here: part 2, cozystack-c2-walk-tickets-e2e,
// walks the ticket queue on its own platform with the restarts of tickets 4 and 8.
//
//   COZYSTACK_KW=/w/kw HEAVY_TEST_TIMEOUT_MS=14400000 COZYSTACK_LAB_LOG=/w/c2walk.log \
//     npx vitest run tests/cozystack-c2-walk-e2e.test.ts --maxWorkers=1

import './cozystack-c2-walk-env';
import { writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import { enabled, harness, type Harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';
import { BODIES_A } from './cozystack-c2-labs-a-e2e.test';
import { BODIES_B } from './cozystack-c2-labs-b-e2e.test';

hardTimeout('cozystack-c2-walk-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 4 * 60 * 60_000));

/** How long a lab's preparation may take on the carried platform (a fresh one takes two to five minutes). */
export const PREPARE_LIMIT = 15 * 60_000;

/** The labs of the course platform in the order of the course (modules 1, 2, 3, 4, 5, 6, 9, 10). */
const ORDER = ['c2.trace-app', 'c2.stuck-package', 'c2.tenant-tree', 'c2.offboard', 'c2.quota-tickets', 'c2.onboard-team', 'c2.catalog', 'c2.backup-policy', 'c2.restore-deleted', 'c2.cluster-upgrade', 'c2.drain-vms'];

/** Fails when `p` takes longer than `ms`; the promise itself goes on (the walk stops trusting the platform then). */
async function within<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${what} took longer than ${ms / 60_000} minutes`)), ms); });
  try { return await Promise.race([p, late]); } finally { clearTimeout(timer); }
}

/**
 * The learner's prepare on the carried platform: each lab's preparation is timed and limited, and the goals a lab
 * reached are saved for the next preparations, as the stage saves them (session.goals → LabSetup.reached).
 */
function timed(h: Harness): { goals: Record<string, [string, number][]>; prepared: string[] } {
  const home = h.home as Harness['home'] & { goals?: Record<string, [string, number][]> };
  const goals = (home.goals ??= {});
  const prepared: string[] = [];
  const start = h.start.bind(h);
  h.start = async (which) => {
    const id = typeof which === 'string' ? which : which.id;
    const t0 = Date.now();
    const lab = await within(start(which), PREPARE_LIMIT, `the preparation of ${id}`);
    const line = `PREPARED ${id} in ${Math.round((Date.now() - t0) / 1000)} s`;
    prepared.push(line);
    h.log.push(line);
    console.log(line);
    return lab;
  };
  return { goals, prepared };
}

const allGoals = (lab: CozyLab, at: number): [string, number][] => lab.parts.flatMap((p) => p.goals.map((g) => [g.id, at] as [string, number]));

describe.skipIf(!enabled)('C2 walk on the course platform', () => {
  const h = harness('c2 walk');
  let saved: ReturnType<typeof timed>;
  let live: ReturnType<typeof setInterval> | undefined;
  beforeAll(async () => {
    await h.boot();
    saved = timed(h);
    const file = process.env.COZYSTACK_LAB_LOG;
    if (file) live = setInterval(() => { try { writeFileSync(file, h.log.join('\n')); } catch { /* the next tick retries */ } }, 15_000);
  }, 300_000);
  afterAll(() => {
    clearInterval(live);
    console.log(saved?.prepared.join('\n'));
    h.stop();
  });

  for (const id of ORDER) {
    const b = BODIES_A.get(id) ?? BODIES_B.get(id);
    it(`${id}: prepares within the limit on the carried platform and closes on the intended path`, async () => {
      expect(b, id).toBeTruthy();
      await b!.body(h);
      const { C2_LABS } = await import('../src/blocks/cozystack/c2/labs');
      saved.goals[id] = allGoals(C2_LABS[id], h.record.clock());
    }, b ? b.timeout + PREPARE_LIMIT : 60_000);
  }

  // The recheck's path: a learner who did modules 6 and 10 first opens module 3. Its tickets were not solved on
  // this platform, so its preparation builds them again among what modules 6 to 10 left in Nordline and Orders.
  it('c2.quota-tickets again, not yet solved on this platform: prepares among what modules 6–10 left, and its disk ticket closes', async () => {
    delete saved.goals['c2.quota-tickets'];
    const lab = await h.start('c2.quota-tickets');
    // ПРА-2/1 on the carried platform: the importer of legacy meets the quota after the learner opened the lab.
    await h.until('the importer refusal', async () => /ErrExceededQuota/.test((await h.run('kubectl get events -n tenant-vellum-nordline --sort-by=.lastTimestamp')).out), 600_000);
    expect(await h.holds(lab, 'disk-loaded')).toBe(false);
    // The harness keeps the goals of the first visit, so the goals are judged afresh here.
    await h.until('disk-found', async () => h.holds(lab, 'disk-found'), 120_000);
    const cpu = Number((await h.run("kubectl get tenants.apps.cozystack.io -n tenant-vellum nordline -o jsonpath='{.spec.resourceQuotas.cpu}'")).out.trim());
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"${cpu + 1}"}}}'`)).code).toBe(0);
    await h.until('disk-loaded', async () => h.holds(lab, 'disk-loaded'), 900_000);
    // Н-5: the platform's kubectl and API server are v1.37.2 (kube.wasm), not «v0.0.0-master» with a parse error.
    const v = await h.run('kubectl version');
    expect(v.code).toBe(0);
    expect(v.out).toMatch(/^Client Version: v1\.37\.2\nServer Version: v1\.37\.2$/m);
  }, PREPARE_LIMIT + 30 * 60_000);
});
