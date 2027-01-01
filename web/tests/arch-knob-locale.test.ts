// @vitest-environment jsdom
// The knobs of the arch models show their values with the decimal mark of the
// page language: «0,45 В» and «×8,0» in Russian, "0.45 V" and "×8.0" in
// English (wave 2 found «0.45 В» in the Russian version). Every explainer of
// the course is mounted in both languages and every range knob is read.
import { afterAll, describe, expect, it } from 'vitest';
import arch from '../src/blocks/arch';
import { setLang } from '../src/core/i18n';
import type { ExplainerCtx } from '../src/core/types';

const ctx: ExplainerCtx = { level: 'beginner', onComplete: () => undefined, record: () => undefined, openDoc: () => undefined };

function knobValues(id: string): string[] {
  const reg = (arch.explainers ?? []).find((e) => e.id === id)!;
  const el = document.createElement('div');
  document.body.append(el);
  const m = reg.mount(el, ctx);
  const vals = [...el.querySelectorAll('.dx-knob-val')].map((o) => o.textContent ?? '');
  m.dispose();
  el.remove();
  return vals;
}

const ids = (arch.explainers ?? []).map((e) => e.id);

describe('arch knobs by locale', () => {
  afterAll(() => setLang('ru'));

  it('the course has explainers with range knobs', () => {
    setLang('ru');
    expect(ids.flatMap((id) => knobValues(id)).length).toBeGreaterThan(5);
  });

  it.each(ids)('%s shows a decimal comma in Russian and a point in English', (id) => {
    setLang('ru');
    for (const v of knobValues(id)) expect(v, v).not.toMatch(/\d\.\d/);
    setLang('en');
    for (const v of knobValues(id)) expect(v, v).not.toMatch(/\d,\d/);
  }, 60_000);

  it('the inverter input reads 0,30 В in Russian and 0.30 V in English', () => {
    const inv = ids.find((id) => /inverter/.test(id));
    expect(inv).toBeTruthy();
    setLang('ru');
    expect(knobValues(inv!)).toContain('0,30 В');
    setLang('en');
    expect(knobValues(inv!)).toContain('0.30 V');
  });
});
