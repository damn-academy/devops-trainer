// Checks every living model of module 7 passes (shared by a.test.ts and b.test.ts):
// captions fit the reading time, breaks stop with a tool message, asks resolve
// to one of their options, every element has a card, the mount steps through
// to the end in both languages and both widths, and Russian texts pass the
// style linter.
import { expect, it } from 'vitest';
import { setLang } from '../../../../core/i18n';
import { lintRuStyle } from '../../../../../scripts/lint-ru-style.mjs';
import { register, type Frame, type Params, type Scene } from '../../explainers/kit';

export const defaults = (sc: Scene<any>, extra: Params = {}): Params => ({ ...Object.fromEntries(sc.knobs.map((k) => [k.id, k.default])), ...extra });

export function scenarios(sc: Scene<any>, extra: Params = {}): { p: Params; b: Set<string> }[] {
  const d = defaults(sc, extra);
  const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
  for (const k of sc.knobs.filter((x) => !x.hidden)) {
    const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
    for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
  }
  // every pair of choice knobs, so combinations are covered too
  const choices = sc.knobs.filter((x) => !x.hidden && x.kind === 'choice');
  for (let i = 0; i < choices.length; i++) for (let j = i + 1; j < choices.length; j++)
    for (const a of choices[i].options!) for (const b of choices[j].options!) out.push({ p: { ...d, [choices[i].id]: a.id, [choices[j].id]: b.id }, b: new Set() });
  for (const a of sc.actions ?? []) {
    const once = a.apply({ ...d });
    out.push({ p: once, b: new Set() });
    for (const a2 of sc.actions ?? []) out.push({ p: a2.apply({ ...once }), b: new Set() });
  }
  for (const b of sc.breaks ?? []) out.push({ p: d, b: new Set([b.id]) });
  return out;
}

export function commonChecks(sc: Scene<any>, extra: Params = {}, more: { p: Params; b: Set<string> }[] = []): void {
  const all = () => [...scenarios(sc, extra), ...more];
  it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
    for (const { p, b } of all()) {
      const frames: Frame<any>[] = sc.run(p, b);
      expect(frames.length).toBeGreaterThan(0);
      const ids = frames.map((f) => f.id);
      expect(new Set(ids).size, `${sc.id} duplicate frame ids ${ids}`).toBe(ids.length);
      for (const f of frames) {
        for (const lang of ['ru', 'en'] as const) {
          expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
          expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long: ${f.caption[lang]}`).toBeLessThanOrEqual(22000);
        }
        if (f.stop) expect(f.stop.tool.trim().length).toBeGreaterThan(10);
      }
      if (b.size) expect(frames.some((f) => f.stop), `${sc.id} ${[...b]}`).toBe(true);
    }
  });

  it(`${sc.id}: every ask resolves to one of its options`, () => {
    for (const a of sc.asks ?? []) for (const { p, b } of all()) expect(a.options.map((o) => o.id)).toContain(a.resolve(sc.run(p, b), p));
  });

  it(`${sc.id}: mounts, steps through every frame, every element has a card`, () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      for (const narrow of [false, true]) {
        const host = document.createElement('div');
        if (narrow) Object.defineProperty(host, 'clientWidth', { value: 360 });
        document.body.append(host);
        let done = 0;
        const m = register(sc).mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {}, params: extra });
        const total = sc.run(defaults(sc, extra), new Set()).length;
        for (let i = 0; i < total + 1; i++) {
          for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        // every action button and every break draws without errors
        for (const b of Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-knobs button'))) b.click();
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
        m.dispose();
        host.remove();
      }
    }
    setLang('ru');
  });

  it(`${sc.id}: every card is complete in both languages`, () => {
    for (const [id, c] of Object.entries(sc.cards)) {
      for (const lang of ['ru', 'en'] as const) {
        expect(c.what[lang].length, `${id} what ${lang}`).toBeGreaterThan(20);
        expect(c.who[lang].length, `${id} who ${lang}`).toBeGreaterThan(10);
      }
    }
  });

  it(`${sc.id}: Russian texts pass the style linter`, () => {
    const texts = [
      ...all().flatMap(({ p, b }) => sc.run(p, b).flatMap((f: Frame<any>) => [f.caption.ru, f.stop?.note.ru ?? ''])),
      sc.title.ru, sc.summary.ru,
      ...Object.values(sc.cards).flatMap((c) => [c.what.ru, c.who.ru]),
      ...(sc.asks ?? []).flatMap((a) => [a.prompt.ru, a.why.ru, ...a.options.map((o) => o.text.ru)]),
      ...sc.knobs.flatMap((k) => [k.label.ru, ...(k.options ?? []).map((o) => o.label.ru)]),
      ...(sc.breaks ?? []).map((b) => b.label.ru),
      ...(sc.actions ?? []).map((a) => a.label.ru),
    ];
    const findings: string[] = [];
    for (const s of texts) for (const x of lintRuStyle(s)) findings.push(`[${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
}
