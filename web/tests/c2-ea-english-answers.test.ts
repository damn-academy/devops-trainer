// @vitest-environment jsdom
// The English page of C2 (r09a, r09b, r09c of 29.12.2026): the answer fields
// take right English answers as their Russian twins do, the placeholders and the
// bugfind record are shown in the page's language. Each case fails on the code
// before the fix.

import { afterEach, describe, expect, it } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { NOTE_POINTS } from '../src/blocks/cozystack/c2/labs/capstone';
import { field, resetFields, submit, type FieldSpec } from '../src/blocks/cozystack/c2/labs/field';
import { M11_QUIZ } from '../src/blocks/cozystack/c2/m11';
import { setLang, t } from '../src/core/i18n';
import { lintQuizItem, type LintIssue } from '../src/core/lint';
import type { BugfindItem } from '../src/core/types';
import type { CozyFacts, CozyPart, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const NORDLINE = 'tenant-vellum-nordline';
const facts = (c: Partial<CozyFacts>): CozyStepFacts => ({ c: { typed: [], tenants: [], apps: [], nodes: [], ...c } as unknown as CozyFacts, done: new Map(), now: 0, since: 0 });
const spec = (lab: string, key: string): FieldSpec => {
  const w = C2_LABS[lab].parts.flatMap((p: CozyPart) => p.body).find((b) => (b as { field?: { key: string } }).field?.key === key) as unknown as { field: { spec: FieldSpec } } | undefined;
  expect(w, key).toBeTruthy();
  return w!.field.spec;
};
const CYR = /[а-яё]/i;

afterEach(() => { resetFields(); setLang('ru'); });

describe('offboard: why the machine backup does not outlive the tenant (r09a ENG-4/1)', () => {
  const s = () => spec('c2.offboard', 'c2-offboard-why');
  it('takes the English forms the course teaches', () => {
    expect(submit('c2-offboard-why', s(), 'The Backup object lives in the namespace tenant-vellum-pilot-dev and goes with the tenant', null)).toBe(true);
    expect(submit('c2-offboard-why', s(), 'The Backup object lives in the tenant’s namespace, which disappears with the tenant', null)).toBe(true);
    expect(submit('c2-offboard-why', s(), 'the copy sits in the tenant namespace and is destroyed with it', null)).toBe(true);
  });
  it('still asks for the namespace and the backup', () => {
    expect(submit('c2-offboard-why', s(), 'because the tenant goes away', null)).toBe(false);
    expect(submit('c2-offboard-why', s(), 'объекты Backup лежат в пространстве имён тенанта и удаляются вместе с ним', null)).toBe(true);
  });
});

describe('restore-deleted: why the first restore failed (r09b ENG-4/1)', () => {
  const f = facts({ restoreJobs: [{ namespace: NORDLINE, name: 'shop-back', backup: 'shop-1', target: 'shop', recoveryTime: '', phase: 'Failed', message: `target Postgres application not found: ${NORDLINE}/shop (deploy it before requesting a copy restore)` }] as never });
  it.each(['the target database was removed', 'the target shop no longer exists', 'the target application is absent'])('takes “%s”', (answer) => {
    expect(submit('c2-restore-reason', spec('c2.restore-deleted', 'c2-restore-reason'), answer, f)).toBe(true);
  });
  it('still asks for the target', () => {
    expect(submit('c2-restore-reason', spec('c2.restore-deleted', 'c2-restore-reason'), 'it was removed', f)).toBe(false);
  });
});

describe('capstone: the handover note about the freed node (r09c ENG-4/2)', () => {
  const node = NOTE_POINTS[NOTE_POINTS.length - 1];
  it('takes the wording of the task itself and plain English', () => {
    expect(node.test('srv2 is back into service.')).toBe(true);
    expect(node.test('srv2 takes pods again.')).toBe(true);
    expect(node.test('srv2 is uncordoned.')).toBe(true);
  });
  it('still needs the node and its state', () => {
    expect(node.test('srv2 was drained.')).toBe(false);
    // v09-13 Н-3 (30.12.2026): a bare «again» also fits a node that failed again.
    expect(node.test('srv2 failed again.')).toBe(false);
  });
});

describe('answer fields show their placeholder in the page language (r09a ENG-8/1, r09b ENG-8/1)', () => {
  it.each([['c2.offboard', 'c2-offboard-why'], ['c2.restore-deleted', 'c2-restore-reason']])('%s %s', (lab, key) => {
    const s = spec(lab, key);
    expect(typeof s.placeholder).toBe('object');
    setLang('en');
    const ctx = { subscribe: () => undefined } as unknown as Parameters<ReturnType<typeof field>['widget']>[0];
    const el = field(key, { ru: '?', en: '?' }, s).widget(ctx) as HTMLElement;
    const ph = el.querySelector('input')!.getAttribute('placeholder')!;
    expect(ph).not.toMatch(CYR);
    expect(ph).toBe(t(s.placeholder, 'en'));
  });
});

describe('m11 bugfind record in English (r09c ENG-8/1)', () => {
  const item = M11_QUIZ.find((q) => q.id === 'cozy.q.c2-m11f-bug') as BugfindItem;
  it('has an English record with the same line numbers', () => {
    expect(typeof item.code).toBe('object');
    const ru = t(item.code, 'ru').split('\n');
    const en = t(item.code, 'en').split('\n');
    expect(en).toHaveLength(ru.length);
    expect(en.join('\n')).not.toMatch(CYR);
    expect(en[item.bug[0] - 1]).toMatch(/to blame/);
    const issues: LintIssue[] = [];
    lintQuizItem(item, item.id, issues);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
  });
});
