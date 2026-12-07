// The operator lab of module 8 on the simulator: the reference solutions
// reach their goals and pass the perturbation scenario, the starters do not,
// and the typical mistakes of the lessons fail the property they break.

import { describe, expect, it } from 'vitest';
import { blog, OperatorSim, scenario } from '../src/blocks/deep/m08/operator-lab/engine';
import { EXERCISES } from '../src/blocks/deep/m08/operator-lab/exercises';

async function play(id: 'reconcile' | 'finalizer', code: string) {
  const ex = EXERCISES[id];
  const s = new OperatorSim();
  for (const a of ex.actions) {
    s.act(a.id, a.run);
    await s.settle(code);
  }
  return { s, ok: ex.reached(s) };
}

describe('deep, module 8: the operator lab', () => {
  it('reaches the goal of the reconcile exercise with its solution, not with its starter', async () => {
    expect((await play('reconcile', EXERCISES.reconcile.solution)).ok).toBe(true);
    expect((await play('reconcile', EXERCISES.reconcile.starter)).ok).toBe(false);
  });

  it('reaches the goal of the finalizer exercise with its solution, not with its starter', async () => {
    expect((await play('finalizer', EXERCISES.finalizer.solution)).ok).toBe(true);
    expect((await play('finalizer', EXERCISES.finalizer.starter)).ok).toBe(false);
  });

  it('dedups keys in the work queue: three changes of one Website before the worker runs give one key', async () => {
    const s = new OperatorSim();
    s.act('create', (c) => c.create(blog(2)));
    s.act('scale', (c) => c.patch('Website', 'default', 'blog', { spec: { replicas: 3 } }));
    s.act('scale', (c) => c.patch('Website', 'default', 'blog', { spec: { replicas: 4 } }));
    expect(s.queue).toEqual(['default/blog']);
  });

  it('puts a key back with a growing pause when reconcile throws', async () => {
    const s = new OperatorSim();
    s.act('create', (c) => c.create(blog(2)));
    await s.step('function reconcile() { throw new Error("the DNS provider does not answer"); }');
    expect(s.later.get('default/blog')).toMatchObject({ failures: 1 });
    for (let i = 0; i < 3; i++) await s.step('function reconcile() { throw new Error("again"); }');
    // Pauses of 1, 2 and 4 seconds: after three more steps the third failure waits four.
    expect(s.later.get('default/blog')!.failures).toBe(3);
    expect(s.later.get('default/blog')!.at - s.tick).toBe(4);
  });

  it('passes the whole scenario with the reference solution', async () => {
    const props = await scenario(EXERCISES.full.solution);
    expect(props.filter((p) => !p.ok).map((p) => p.id)).toEqual([]);
    expect(props).toHaveLength(12);
  });

  it('fails the scenario where a typical mistake breaks it', async () => {
    const noOwner = EXERCISES.full.solution.replace('ownerReferences: [ownerRef(site)] ', '');
    const p1 = await scenario(noOwner);
    expect(p1.find((p) => p.id === 'collected')?.ok).toBe(false);
    // Writing status on every pass with a fresh message never settles: every pass writes.
    const noisy = EXERCISES.full.solution.replace("message: 'all replicas are ready'", "message: 'checked ' + Math.random()").replace("message: 'waiting for the replicas'", "message: 'checked ' + Math.random()");
    const p2 = await scenario(noisy);
    expect(p2.find((p) => p.id === 'idle')?.ok).toBe(false);
    // Without the finalizer the record outlives the Website.
    const noFinalizer = EXERCISES.full.solution.replace(/  if \(!\(site\.metadata\.finalizers[\s\S]*?return;\n  \}\n/, '');
    const p3 = await scenario(noFinalizer);
    expect(p3.find((p) => p.id === 'unrecorded')?.ok).toBe(false);
  });
});
