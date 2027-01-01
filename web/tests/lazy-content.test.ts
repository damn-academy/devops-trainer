// Content pages download only the blocks they show (core/load-plan.ts,
// app/route-needs.ts), and every chunk download is retried (core/retry.ts).
import { describe, expect, it, vi } from 'vitest';
import { routeNeeds } from '../src/app/route-needs';
import { loadPlan } from '../src/core/load-plan';
import { toManifest } from '../src/core/manifest';
import { registry } from '../src/core/registry';
import { withRetry } from '../src/core/retry';
import { parseRoute } from '../src/core/router';

const plan = loadPlan(registry);
const manifest = { ...toManifest(registry), load: plan };

describe('retry', () => {
  it('returns the first success and waits the given pauses between attempts', async () => {
    const waits: number[] = [];
    let calls = 0;
    const value = await withRetry(async () => {
      if (++calls < 3) throw new Error('connection closed');
      return 'ok';
    }, { delays: [10, 20], sleep: async (ms) => void waits.push(ms) });
    expect(value).toBe('ok');
    expect(calls).toBe(3);
    expect(waits).toEqual([10, 20]);
  });

  it('throws the last error once the retries are spent', async () => {
    let calls = 0;
    await expect(withRetry(async () => { throw new Error(`fail ${++calls}`); }, { delays: [1, 1], sleep: async () => {} })).rejects.toThrow('fail 3');
    expect(calls).toBe(3);
  });

  it('does not retry a success', async () => {
    const step = vi.fn(async () => 1);
    await withRetry(step, { sleep: async () => {} });
    expect(step).toHaveBeenCalledTimes(1);
  });
});

describe('route needs', () => {
  const lookup = { lessonBlock: (id: string) => registry.lessons.get(id)?.block };
  const need = (hash: string) => routeNeeds(parseRoute(hash), lookup);

  it('paints the route map, professions, a profession and the course list from the manifest', () => {
    for (const hash of ['#/', '#/professions', '#/profession/devops', '#/courses']) expect(need(hash), hash).toEqual({ kind: 'manifest' });
  });

  it('loads only the block of a course, a block page, a level check and a lesson', () => {
    expect(need('#/course/marketing')).toEqual({ kind: 'blocks', blocks: ['marketing'] });
    expect(need('#/block/linux')).toEqual({ kind: 'blocks', blocks: ['linux'] });
    expect(need('#/block/linux/placement')).toEqual({ kind: 'blocks', blocks: ['linux'] });
    expect(need('#/lesson/linux.streams')).toEqual({ kind: 'blocks', blocks: ['linux'] });
  });

  it('loads what an explainer, exam or lab refers to, and everything for pages across the course', () => {
    expect(need('#/exam/linux.exam.first-day')).toEqual({ kind: 'item', id: 'linux.exam.first-day' });
    for (const hash of ['#/review', '#/settings', '#/sandbox']) expect(need(hash), hash).toEqual({ kind: 'all' });
    expect(need('#/lesson/no.such.lesson')).toEqual({ kind: 'all' });
  });
});

describe('load plan', () => {
  it('names a folder for every block, its own first, and stays small in the manifest', () => {
    for (const b of registry.orderedBlocks(true)) {
      const own = registry.origin.get(`block:${b.id}`)!.match(/blocks\/([^/]+)\//)![1];
      expect(plan.blocks[b.id]?.[0], b.id).toBe(own);
    }
    // Raised from 15,000 when the showcases of the machine, Turing machine and lambda engines added three blocks,
    // to 18,000 for the explainers, exams and labs of csintro modules 1, 5 and 6, to 20,000 for the models,
    // exams and labs of csintro modules 7–10 and csmath modules 0–4, to 24,000 for the explainers, exams, labs,
    // the SQL widget and the mixed exam widget of csintro modules 17–23 together with csmath modules 5–10 and
    // 13–16, to 26,000 for the explainers, exams and logic demos of arch modules 4–6; the manifest as a whole
    // stays under MANIFEST_BUDGET (tests/manifest.test.ts).
    expect(JSON.stringify(plan).length).toBeLessThan(26_000);
  });

  it('keeps a lesson of the Linux block away from unrelated blocks', () => {
    expect(plan.blocks.linux).toContain('linux');
    for (const other of ['kubernetes', 'networks', 'sales', 'finance']) expect(plan.blocks.linux).not.toContain(other);
  });

  it('covers every concept, quiz item, explainer and widget a block refers to', () => {
    for (const b of registry.orderedBlocks(true)) {
      const folders = new Set(plan.blocks[b.id]);
      const text = JSON.stringify(b.lessons.map((id) => registry.lessons.get(id)));
      const mentioned = new Set([...[...text.matchAll(/"([^"\\]{1,120})"/g)].map((m) => m[1]), ...[...text.matchAll(/\[\[([a-z0-9][\w.-]*)/g)].map((m) => m[1])]);
      for (const [kind, map] of [['concept', registry.concepts], ['quiz item', registry.quiz], ['explainer', registry.explainers], ['widget', registry.widgets]] as const) {
        for (const id of map.keys()) {
          if (!mentioned.has(id)) continue;
          const folder = registry.origin.get(`${kind}:${id}`)?.match(/blocks\/([^/]+)\//)?.[1];
          if (folder) expect(folders.has(folder), `${b.id} needs ${kind} ${id} from ${folder}`).toBe(true);
        }
      }
    }
  });

  it('lists the blocks that add terminal commands', () => {
    expect(plan.terminal).toEqual(expect.arrayContaining(['linux', 'git-cicd', 'iac', 'k8s-code', 'monitoring']));
  });

  it('gives the whole course to a page with a widget that reads other courses', () => {
    expect(plan.blocks.career.length).toBe(new Set([...registry.origin.values()].map((f) => f.match(/blocks\/([^/]+)\//)?.[1]).filter(Boolean)).size);
  });
});

describe('partial registry', () => {
  it('fills one block, keeps the others as stubs and ends equal to the full registry', async () => {
    vi.resetModules();
    const fresh = await import('../src/core/registry');
    const { terminalRegistry } = await import('../src/engine/terminal/registry');
    fresh.useManifest(JSON.parse(JSON.stringify(manifest)));
    expect(fresh.blocksLoaded(['linux'])).toBe(false);

    await fresh.loadBlocks(['linux']);
    const r = fresh.registry;
    expect(r.complete).toBe(false);
    expect(fresh.blocksLoaded(['linux'])).toBe(true);
    expect(fresh.blocksLoaded(['k8s-1'])).toBe(false);
    expect(r.lessons.get('linux.streams')!.sections.length).toBeGreaterThan(0);
    const k8sLesson = registry.blocks.get('k8s-1')!.lessons[0];
    expect(r.lessons.get(k8sLesson)!.sections).toEqual([]);
    expect(r.errors).toEqual([]);
    const ids = (x: typeof registry) => x.routeMap().map((i) => (i.kind === 'block' ? i.block.id : i.entry.id));
    expect(ids(r)).toEqual(ids(registry));
    expect(r.orderedLessons().map((l) => l.id)).toEqual(registry.orderedLessons().map((l) => l.id));
    for (const b of registry.orderedBlocks(true)) expect(r.placementCount(b.id), b.id).toBe(registry.placementCount(b.id));

    await fresh.loadRegistry();
    expect(r.complete).toBe(true);
    expect(r.errors).toEqual([]);
    for (const key of ['blocks', 'lessons', 'concepts', 'quiz', 'explainers', 'exams', 'widgets'] as const) expect([...r[key].keys()].sort(), key).toEqual([...registry[key].keys()].sort());
    expect(terminalRegistry.commands.names()).toEqual(registry.terminal.commands.names());
    expect(r.orderedBlocks(true).map((b) => [b.id, b.hours])).toEqual(registry.orderedBlocks(true).map((b) => [b.id, b.hours]));
  });
});
