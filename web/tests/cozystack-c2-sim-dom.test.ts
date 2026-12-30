// @vitest-environment jsdom
// The simulator labs of C2 modules 7 and 8 in a DOM: the stages mount, draw
// the model, take the learner's input through their controls, keep it across
// a reload (localStorage) and report completion once every goal is done.

import { beforeEach, expect, it } from 'vitest';
import { STORM_PARTS, stormStage } from '../src/blocks/cozystack/c2/sim/alert-storm';
import { BACKGROUND, STORM } from '../src/blocks/cozystack/c2/sim/alert-storm-data';
import { CAPACITY_PARTS, capacityStage } from '../src/blocks/cozystack/c2/sim/capacity';

beforeEach(() => localStorage.clear());

const ids = (parts: { goals: { id: string }[] }[]) => parts.flatMap((p) => p.goals.map((g) => g.id));

it('draws the alert storm and sorts alerts with the bulk bar', async () => {
  const stage = stormStage(() => {}, ids(STORM_PARTS));
  const root = stage.mount();
  document.body.append(root);
  await stage.attached();
  expect(root.querySelectorAll('.csim-row')).toHaveLength(STORM.length);
  expect(root.textContent).toContain('HelmReleaseSuspended');
  // Set the background aside.
  const bgButtons = [...root.querySelectorAll<HTMLButtonElement>('table.csim-table tbody tr button')];
  expect(bgButtons.length).toBe(BACKGROUND.length);
  bgButtons[0].click();
  // Tick the first two alerts and put them into cause 1.
  const boxes = [...root.querySelectorAll<HTMLInputElement>('.csim-row input[type=checkbox]')];
  boxes[0].click();
  root.querySelectorAll<HTMLInputElement>('.csim-row input[type=checkbox]')[1].click();
  const bar = root.querySelector<HTMLElement>('.csim-bulk')!;
  expect(bar.hidden).toBe(false);
  const [group] = [...bar.querySelectorAll<HTMLSelectElement>('select')];
  group.value = '1';
  bar.querySelector<HTMLButtonElement>('button.primary')!.click();
  const f = await stage.facts(new Map());
  expect(f.s.group).toEqual({ a01: 1, a02: 1 });
  expect(f.s.bg).toHaveLength(1);
  stage.dispose();
  // A reload keeps the sorting.
  const again = stormStage(() => {}, ids(STORM_PARTS));
  expect((await again.facts(new Map())).s.group).toEqual({ a01: 1, a02: 1 });
});

it('completes the alert storm once every goal is in done, and restores done after a reload', async () => {
  let completed = 0;
  const all = ids(STORM_PARTS);
  const stage = stormStage(() => completed++, all);
  document.body.append(stage.mount());
  await stage.attached();
  const done = new Map(all.map((g, i) => [g, i] as [string, number]));
  await stage.facts(done);
  await stage.facts(done);
  expect(completed).toBe(1);
  const again = stormStage(() => completed++, all);
  const restored = await again.facts(new Map());
  expect([...restored.done.keys()].sort()).toEqual([...all].sort());
});

it('draws the capacity model and takes the learner numbers', async () => {
  const stage = capacityStage(() => {}, ids(CAPACITY_PARTS));
  const root = stage.mount();
  document.body.append(root);
  await stage.attached();
  expect(root.querySelectorAll('.csim-node')).toHaveLength(6);
  const input = root.querySelector<HTMLInputElement>('.csim-field input')!;
  input.value = '4';
  input.dispatchEvent(new Event('input'));
  expect((await stage.facts(new Map())).s.cpuRequest).toBe('4');
  // Freeing a node shows where its pods go.
  const drain = [...root.querySelectorAll<HTMLSelectElement>('select')].find((s) => s.getAttribute('aria-label')?.match(/node|узел/i))!;
  drain.value = 'srv2';
  drain.dispatchEvent(new Event('change'));
  expect(root.textContent).toMatch(/srv2/);
  expect(root.querySelector('.csim-node[data-drained]')).not.toBeNull();
  // Adding nodes draws them.
  const radio = root.querySelector<HTMLInputElement>('input[name=csim-decision][value=nodes]')!;
  radio.checked = true;
  radio.dispatchEvent(new Event('change'));
  expect(root.querySelectorAll('.csim-node')).toHaveLength(7);
  // Reducing the customer's quota starts from the quota of part 2 and shows what the tenant then holds.
  for (const [label, v] of [[/CPUs \(limit\)|Процессоры \(лимит\)/, '44'], [/^(Memory, GiB|Память, ГиБ)$/, '176']] as const) {
    const f = [...root.querySelectorAll<HTMLInputElement>('.csim-field input')].find((i) => label.test(i.getAttribute('aria-label') ?? ''))!;
    f.value = v;
    f.dispatchEvent(new Event('input'));
  }
  const smaller = root.querySelector<HTMLInputElement>('input[name=csim-decision][value=smaller]')!;
  smaller.checked = true;
  smaller.dispatchEvent(new Event('change'));
  expect((await stage.facts(new Map())).s).toMatchObject({ smallCpu: '44', smallMemory: '176' });
  const mem = [...root.querySelectorAll<HTMLInputElement>('.csim-field input')].find((i) => /^(new memory quota, GiB|новая квота памяти, ГиБ)$/.test(i.getAttribute('aria-label') ?? ''))!;
  mem.value = '64';
  mem.dispatchEvent(new Event('input'));
  mem.dispatchEvent(new Event('change'));
  expect(root.querySelector('.csim-effect')?.textContent).toMatch(/\b3\b/);
  expect(root.querySelector('.csim-quota')?.textContent).toMatch(/64/);
});

it('keeps the capacity fields in place when a number is entered, so the next click is not lost (СХЕ-7/2)', async () => {
  const stage = capacityStage(() => {}, ids(CAPACITY_PARTS));
  const root = stage.mount();
  document.body.append(root);
  await stage.attached();
  const fields = [...root.querySelectorAll<HTMLInputElement>('.csim-field input')];
  const [a, b] = [fields[3], fields[4]];
  a.value = '190';
  a.dispatchEvent(new Event('input'));
  a.dispatchEvent(new Event('change'));
  expect(b.isConnected).toBe(true);
  b.focus();
  b.value = '176';
  b.dispatchEvent(new Event('input'));
  expect((await stage.facts(new Map())).s).toMatchObject({ quotaCpu: '190', quotaMemory: '176' });
  // Freeing a node empties its bar, and the customer's machines show a shortage.
  const drain = [...root.querySelectorAll<HTMLSelectElement>('select')].find((x) => /node|узел/i.test(x.getAttribute('aria-label') ?? ''))!;
  drain.value = 'srv2';
  drain.dispatchEvent(new Event('change'));
  expect(b.isConnected).toBe(true);
  const freed = root.querySelector('.csim-node[data-drained]')!;
  expect([...freed.querySelectorAll<HTMLElement>('.csim-bar span')].every((x) => /width:0%/.test(x.getAttribute('style') ?? ''))).toBe(true);
  const alt = [...root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')][0];
  alt.checked = true;
  alt.dispatchEvent(new Event('change'));
  expect(root.querySelector('.csim-planline .csim-bad')?.textContent).toMatch(/altair-/);
  stage.dispose();
});

it('moves the alert stream on with the shift clock and keeps the focused control', async () => {
  const stage = stormStage(() => {}, ids(STORM_PARTS));
  const root = stage.mount();
  document.body.append(root);
  await stage.attached();
  const act = root.querySelector<HTMLSelectElement>('[data-k="act-a10"]')!;
  act.focus();
  act.value = 'fix';
  act.dispatchEvent(new Event('change'));
  expect((document.activeElement as HTMLElement).getAttribute('data-k')).toBe('act-a10');
  for (let i = 0; i < 2; i++) root.querySelector<HTMLButtonElement>('[data-k="wait"]')!.click();
  expect(root.querySelector('.csim-shift')!.textContent).toMatch(/keycloak/);
  const row = [...root.querySelectorAll<HTMLElement>('.csim-row')].find((r) => r.querySelector('[data-k="act-a10"]'))!;
  expect(row.getAttribute('data-st')).toBe('resolved');
  stage.dispose();
});
