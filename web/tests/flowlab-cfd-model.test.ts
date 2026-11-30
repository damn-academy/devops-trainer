// @vitest-environment jsdom
// The CFD live model of methodology.little: the readings it draws at the day
// cursor (WIP vertically, cycle time horizontally, Little's law), the WIP-limit
// knob and the "tester is ill" break.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { mountCfdModel } from '../src/engine/flowlab/cfd-live';
import { edges, flatDone, readAt, runCfd, widest } from '../src/engine/flowlab/cfd-model';

const ctx = () => {
  const c = { done: 0 };
  return { c, w: { level: 'beginner' as const, complete: () => void c.done++, record: () => {}, openDoc: () => {} } };
};
const text = (el: Element, sel: string) => el.querySelector(sel)?.textContent ?? '';

describe('CFD model numbers', () => {
  it('limits make WIP and cycle time smaller, and Little’s law agrees with the chart in a stable flow', () => {
    const at = (wip: 'off' | 'loose' | 'tight') => readAt(edges(runCfd({ wip, ill: false })), 10);
    const off = at('off');
    const loose = at('loose');
    const tight = at('tight');
    expect(off.wip).toBeGreaterThan(loose.wip);
    expect(loose.wip).toBeGreaterThan(tight.wip);
    expect(off.cycle!).toBeGreaterThan(tight.cycle!);
    expect(Math.abs(loose.little! - loose.cycle!)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(tight.little! - tight.cycle!)).toBeLessThanOrEqual(0.5);
  });
  it('the ill tester widens Testing and flattens Done when there are no limits', () => {
    const run = runCfd({ wip: 'off', ill: true });
    const e = edges(run);
    expect(widest(run, e, 8, 15).stage).toBe('test');
    const f = flatDone(e)!;
    expect(f[0]).toBeLessThanOrEqual(8);
    expect(f[1]).toBe(15);
  });
});

describe('CFD live model widget', () => {
  it('draws WIP and cycle time at the cursor and updates them as the cursor moves', () => {
    setLang('en');
    const el = document.createElement('div');
    const { w } = ctx();
    const m = mountCfdModel(el, { day: 10 }, w);
    const r10 = readAt(edges(runCfd({ wip: 'loose', ill: false })), 10);
    expect(text(el, '.cm-wip-label')).toBe(`WIP = ${r10.wip}`);
    expect(text(el, '.cm-cycle-label')).toBe(`cycle time ≈ ${r10.cycle} days`);
    expect(text(el, '.cm-little')).toContain(`average WIP ${r10.wipAvg} / throughput ${r10.throughput}`);
    const day = el.querySelector<HTMLInputElement>('input.cm-day')!;
    day.value = '14';
    day.dispatchEvent(new Event('input'));
    const r14 = readAt(edges(runCfd({ wip: 'loose', ill: false })), 14);
    expect(text(el, '.cm-wip-label')).toBe(`WIP = ${r14.wip}`);
    expect(text(el, '.cm-cursor-label')).toBe('day 14');
    expect(text(el, '.cm-day-out')).toBe('day 14 of 15');
    m.dispose();
  });

  it('the WIP-limit knob and the break re-run the model and say what changed', () => {
    setLang('en');
    const el = document.createElement('div');
    const { c, w } = ctx();
    mountCfdModel(el, { day: 10 }, w);
    const before = text(el, '.cm-wip-label');
    const tight = el.querySelector<HTMLInputElement>('input[type=radio][value=tight]')!;
    tight.checked = true;
    tight.dispatchEvent(new Event('change'));
    const r = readAt(edges(runCfd({ wip: 'tight', ill: false })), 10);
    expect(text(el, '.cm-wip-label')).toBe(`WIP = ${r.wip}`);
    expect(text(el, '.cm-wip-label')).not.toBe(before);
    expect(text(el, '.cm-delta')).toMatch(/^Limits: people \+ 1\. On day 10, WIP \d+ → \d+/);
    expect(text(el, '.cm-limits')).toBe('Analysis 2 · Dev 3 · Test 2');

    const off = el.querySelector<HTMLInputElement>('input[type=radio][value=off]')!;
    off.checked = true;
    off.dispatchEvent(new Event('change'));
    const ill = el.querySelector<HTMLInputElement>('.break-toggle input')!;
    ill.checked = true;
    ill.dispatchEvent(new Event('change'));
    expect(text(el, '.cm-delta')).toContain('The Test band widens');
    expect(text(el, '.cm-delta')).toContain('The top of Done stays at');
    // Moving the cursor and turning a knob completes the section.
    const day = el.querySelector<HTMLInputElement>('input.cm-day')!;
    day.value = '15';
    day.dispatchEvent(new Event('input'));
    expect(c.done).toBe(1);
    expect(text(el, '.cm-little')).toContain('Not one card finished');
  });

  it('steps highlight their element; the last two switch the model into the broken state and back', () => {
    setLang('en');
    const el = document.createElement('div');
    const { c, w } = ctx();
    mountCfdModel(el, {}, w);
    const steps = el.querySelectorAll<HTMLButtonElement>('.cm-step');
    expect(steps.length).toBe(5);
    steps[1].click();
    expect(el.querySelector('.cfd-model')!.getAttribute('data-step')).toBe('1');
    expect(text(el, '.cm-caption')).toContain('WIP =');
    steps[3].click();
    expect(el.querySelector<HTMLInputElement>('.break-toggle input')!.checked).toBe(true);
    expect(el.querySelector('.fl-band.hl')!.getAttribute('data-stage')).toBe('test');
    steps[4].click();
    expect(el.querySelector('.cm-flat-line')).not.toBeNull();
    expect(text(el, '.cm-caption')).toMatch(/From day \d+ to day 15 the top of Done is flat/);
    expect(c.done).toBe(1);
    steps[0].click();
    expect(el.querySelector<HTMLInputElement>('.break-toggle input')!.checked).toBe(false);
    expect(el.querySelector<HTMLInputElement>('input[type=radio][value=loose]')!.checked).toBe(true);
    expect(text(el, '.cm-day-out')).toBe('day 10 of 15');
  });

  it('clicking a reading opens its card', () => {
    setLang('en');
    const el = document.createElement('div');
    mountCfdModel(el, { day: 10 }, ctx().w);
    (el.querySelector('.cm-wip') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el.querySelector<HTMLElement>('.cm-card')!.hidden).toBe(false);
    expect(text(el, '.cm-card strong')).toBe('WIP is the vertical distance');
    (el.querySelector('.cm-band-label[data-stage=test], .cm-band-label[data-stage=dev]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(text(el, '.cm-card strong')).toMatch(/^(Test|Dev): \d+ cards?$/);
  });

  it('speaks Russian', () => {
    setLang('ru');
    const el = document.createElement('div');
    mountCfdModel(el, { day: 10 }, ctx().w);
    expect(text(el, '.cm-cycle-label')).toMatch(/^время цикла ≈ \d+(,\d)? дн/);
    expect(text(el, '.cm-day-out')).toBe('10-й день из 15');
    setLang('en');
  });
});
