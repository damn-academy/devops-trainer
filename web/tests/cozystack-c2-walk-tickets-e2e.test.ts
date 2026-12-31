// The C2 walk, part 2: the lab c2.tickets on a platform of its own, as the
// stage runs it (CozyLab.platform 'own'), with the whole queue in its order on
// one queue runner instead of three groups that each start on a fresh
// platform (cozystack-c2-tickets-e2e). Each ticket must arrive within
// ARRIVE_LIMIT once the one before it is closed, and the learner starts two
// tickets again with «Start the ticket again» after a wrong path, as the
// browser recheck of 30.12.2026 did: ticket 4 after the customer's database was
// deleted must come back broken, not solved (Н-2), and ticket 8 after its node
// group was deleted must be prepared again in reasonable time; before
// 30.12.2026 its preparation waited half an hour for a node group the chart
// refused and began again without end (Н-1).
//
//   COZYSTACK_KW=/w/kw HEAVY_TEST_TIMEOUT_MS=14400000 COZYSTACK_LAB_LOG=/w/c2walk-tickets.log \
//     npx vitest run tests/cozystack-c2-walk-tickets-e2e.test.ts --maxWorkers=1

import './cozystack-c2-walk-env';
import { writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { QUEUE } from '../src/blocks/cozystack/c2/labs/tickets-lab';
import { enabled, harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';
import { queue, STEPS } from './cozystack-c2-tickets-e2e.test';

hardTimeout('cozystack-c2-walk-tickets-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 4 * 60 * 60_000));

/** How long a ticket may take to arrive once the one before it is closed, or once it was started again. */
const ARRIVE_LIMIT = 20 * 60_000;
const NORDLINE = 'tenant-vellum-nordline';
const DEV = `${NORDLINE}-dev`;

describe.skipIf(!enabled)('C2 walk: the ticket queue on its own platform', () => {
  const h = harness('c2 walk tickets');
  let live: ReturnType<typeof setInterval> | undefined;
  beforeAll(async () => {
    await h.boot();
    const file = process.env.COZYSTACK_LAB_LOG;
    if (file) live = setInterval(() => { try { writeFileSync(file, h.log.join('\n')); } catch { /* the next tick retries */ } }, 15_000);
  }, 300_000);
  afterAll(() => { clearInterval(live); h.stop(); });

  it('every ticket arrives within the limit and closes; tickets 4 and 8 started again come back broken', async () => {
    const lab = await h.start('c2.tickets');
    const q = queue(h, lab, 0);
    const arrivals: string[] = [];
    const arrive = async (part: string) => {
      const t0 = Date.now();
      await q.arrive(part, ARRIVE_LIMIT);
      arrivals.push(`ARRIVED ${part} in ${Math.round((Date.now() - t0) / 1000)} s`);
      h.log.push(arrivals[arrivals.length - 1]);
    };
    for (const part of QUEUE) {
      await arrive(part);
      if (part === 't4-import') {
        // Wrong path: the customer's database deleted, the disk imports on the room it freed.
        const who = h.home.identity;
        h.as('vellum-super-admin');
        expect((await h.run(`kubectl delete postgreses.apps.cozystack.io -n ${DEV} catalog`)).code).toBe(0);
        await h.until('the lost hint', async () => /could not be brought back/.test(await q.why(part)), 120_000);
        // DataVolumes are the platform's to read (tenant roles of 1.8.0).
        h.as('platform-admin');
        await h.until('the disk imported on the freed room', async () => /Succeeded/.test((await h.run(`kubectl get dv -n ${DEV} vm-disk-legacy`)).out), 900_000);
        q.restart();
        await arrive(part);
        // Н-2: the ticket comes back broken: the database is there, the quota is back at 2 and the disk does not load.
        // Soft checks: a ticket that came back solved is reported, and the walk goes on to ticket 8 (Н-1).
        const broken = [
          !/Succeeded/.test((await h.run(`kubectl get dv -n ${DEV} vm-disk-legacy`)).out),
          (await h.run(`kubectl get tenants.apps.cozystack.io -n ${NORDLINE} dev -o jsonpath='{.spec.resourceQuotas.cpu}'`)).out.trim() === '2',
          /^catalog\s/m.test((await h.run(`kubectl get postgreses.apps.cozystack.io -n ${DEV} catalog`)).out),
          !(await q.holds(part)),
        ];
        expect.soft(broken, 'Н-2: ticket 4 started again comes back broken (disk not loaded, dev cpu 2, catalog there, goal open)').toEqual([true, true, true, true]);
        h.as(who);
        if (broken.includes(false)) { h.log.push('Н-2: ticket 4 came back solved; its steps are skipped'); continue; }
      }
      if (part === 't8-pool') {
        // Wrong path: the node group deleted to be ordered again; the learner starts the ticket again instead.
        h.as('platform-admin');
        expect((await h.run(`kubectl delete kubernetesnodes -n ${NORDLINE} front-workers`)).code).toBe(0);
        q.restart();
        await arrive(part);
        expect(q.failed()).toBeNull();
      }
      await STEPS[part](h, lab, q);
    }
    console.log(arrivals.join('\n'));
  }, 4 * 60 * 60_000);
});
