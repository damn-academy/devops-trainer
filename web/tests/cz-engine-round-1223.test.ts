// @vitest-environment jsdom
// Review round of 23.12.2026 on the Cozystack courses (cozystack/reviews/round-2026-12-23):
// fixes in the platform and the engines, one check per finding.

import { describe, expect, it } from 'vitest';
import { setLang, t } from '../src/core/i18n';
import { registry } from '../src/core/registry';
import type { FillCommandItem } from '../src/core/types';
import { gradeFill } from '../src/engine/quiz/grade';

describe('ЗАД-5/1: explanations of fill-command misconceptions are shown', () => {
  it('a pattern written for the answer alone matches the answer, not only the whole line', async () => {
    setLang('en');
    const item = { id: 'x', kind: 'fill-command', prompt: 'p', template: 'kubectl patch x -p \'{"spec":{"___":3}}\'', answers: ['minReplicas'], misconceptions: [{ match: '^maxReplicas$', why: { ru: 'верх', en: 'upper bound' } }] } as unknown as FillCommandItem;
    const g = await gradeFill(item, 'maxReplicas');
    expect(g.correct).toBe(false);
    expect(g.feedback.map((f) => t(f))).toContain('upper bound');
    expect((await gradeFill(item, 'minReplicas')).correct).toBe(true);
  });

  it('every literal pattern `^word$` of a Cozystack fill-command item shows its explanation', async () => {
    setLang('en');
    let checked = 0;
    for (const item of registry.quiz.values()) {
      if (item.kind !== 'fill-command' || !item.id.startsWith('cozy.') || !item.template) continue;
      for (const m of item.misconceptions ?? []) {
        const lit = /^\^([\w.-]+)\$$/.exec(m.match);
        if (!lit) continue;
        const g = await gradeFill(item, lit[1].replace(/\\/g, ''));
        expect(g.feedback.map((f) => t(f)), `${item.id}: ${m.match}`).toContain(t(m.why));
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(5);
  });
});

describe('ЗАД-11/1: kubectl explain reads resource types in any case', () => {
  it('accepts an explain answer typed in another case, and keeps case elsewhere', async () => {
    const explain = { id: 'e', kind: 'fill-command', prompt: 'p', template: 'kubectl explain ___', answers: ['postgres.spec'] } as unknown as FillCommandItem;
    expect((await gradeFill(explain, 'POSTGRES.spec')).correct).toBe(true);
    // Field names are case-sensitive (review round 24.12.2026, ЗАД-11/1).
    expect((await gradeFill(explain, 'postgres.Spec')).correct).toBe(false);
    const get = { id: 'g', kind: 'fill-command', prompt: 'p', template: 'kubectl get ___', answers: ['postgres orders'] } as unknown as FillCommandItem;
    expect((await gradeFill(get, 'postgres Orders')).correct).toBe(false);
  });
});

describe('ПРА-6/2: kubectl apply with several -f', () => {
  it('sends every file of the home directory to kubectl in one stream', async () => {
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const calls: { args: string[]; stdin?: string }[] = [];
    const kubectl = async (args: string[], stdin?: string) => { calls.push({ args, stdin }); return { code: 0, stdout: 'vmdisk.apps.cozystack.io/d2 created\nvminstance.apps.cozystack.io/v2 created\n', stderr: '' }; };
    const files = { 'd2.yaml': 'kind: VMDisk\nmetadata:\n  name: d2\n', 'v2.yaml': 'kind: VMInstance\nmetadata:\n  name: v2\n' };
    const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
    const shell = new CozyShell({ kubectl } as never, admin as never, splitArgs, { files: () => files });
    const r = await shell.exec('kubectl apply -f d2.yaml -f v2.yaml');
    expect(r.exit).toBe(0);
    const apply = calls.find((c) => c.args[0] === 'apply')!;
    expect(apply.args.filter((a) => a === '-f')).toHaveLength(1);
    expect(apply.stdin).toContain('name: d2');
    expect(apply.stdin).toContain('---\nkind: VMInstance');
    const missing = await shell.exec('kubectl apply -f d2.yaml -f nope.yaml');
    expect(missing.out).toContain('error: the path "nope.yaml" does not exist');
  });
});

describe('ПРА-5/1: a line that only prints its words is not a typed command', () => {
  it('echo of a command is not on record, the command itself and echo into a pipe are', async () => {
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const { newRecorder } = await import('../src/engine/cozystack-kw/record');
    const record = newRecorder();
    const kubectl = async () => ({ code: 0, stdout: 'NAME STATUS\nsrv1 Ready\n', stderr: '' });
    const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
    const shell = new CozyShell({ kubectl } as never, admin as never, splitArgs, { record });
    await shell.exec('echo get nodes srv1 srv2 srv3');
    await shell.exec('printf "describe node Allocatable"');
    expect(record.typed).toHaveLength(0);
    await shell.exec('kubectl get nodes');
    await shell.exec('echo x | kubectl apply -f -');
    expect(record.typed.map((t) => t.line)).toEqual(['kubectl get nodes', 'echo x | kubectl apply -f -']);
  });
});
