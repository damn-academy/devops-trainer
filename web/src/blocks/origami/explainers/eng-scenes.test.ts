// @vitest-environment jsdom
// Module 17: every living model of origami in engineering. Generic checks
// (captions, cards, layout on a desktop and a phone, motion on every step,
// mounting in both languages, the Russian style linter) and the facts each
// model computes.
import { describe, expect, it } from 'vitest';
import { setLang, type Bi } from '../../../core/i18n';
import { lintRuStyle } from '../../../../scripts/lint-ru-style.mjs';
import { dragWithoutControl, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { KINDS, diff, outside, place } from '../../../engine/scene';
import { ENG_EXPLAINERS, ENG_SCENES } from './eng-index';
import { defaults } from './eng-kit';

const scenarios = (s: Scene<any>) => {
  const d = defaults(s);
  const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
  for (const k of s.knobs.filter((x) => !x.hidden)) {
    const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100, Math.round(((k.min ?? 0) + (k.max ?? 100)) / 2)];
    for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
  }
  for (const a of s.actions ?? []) if (a.when?.(d) ?? true) out.push({ p: a.apply(d), b: new Set() });
  for (const b of s.breaks ?? []) out.push({ p: d, b: new Set([b.id]) });
  return out;
};

describe('module-17 living models', () => {
  it('are registered once each for the origami course', () => {
    const ids = ENG_EXPLAINERS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of ENG_EXPLAINERS) expect(e.block).toBe('origami');
    expect(ids.every((id) => id.startsWith('origami.x.eng-'))).toBe(true);
  });

  for (const s of ENG_SCENES as Scene<any>[]) {
    it(`${s.id}: captions in both languages, cards for every focus, a stop on every break`, () => {
      for (const { p, b } of scenarios(s)) {
        const frames: Frame<any>[] = s.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${s.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 45 * f.caption[lang].length, `${s.id} ${f.id} ${lang} too long (${f.caption[lang].length})`).toBeLessThanOrEqual(17000);
            expect(f.caption[lang]).not.toMatch(/NaN|undefined|Infinity|\{\w+\}/);
          }
          if (f.focus) expect(s.cards[f.focus], `${s.id} ${f.id} focus ${f.focus}`).toBeDefined();
        }
        if (b.size) expect(frames.some((f) => f.stop), `${s.id} ${[...b]}`).toBe(true);
      }
    });

    it(`${s.id}: every frame keeps its objects inside the drawing on a desktop and a phone, with cards`, () => {
      for (const { p, b } of scenarios(s)) {
        for (const f of s.run(p, b)) {
          for (const narrow of [false, true]) {
            const objs = s.objects!(f, { narrow, animate: false, focus: f.focus, p });
            const keys = objs.map((o) => o.key);
            expect(keys.filter((k, i) => keys.indexOf(k) !== i), `${s.id} ${f.id} duplicate keys`).toEqual([]);
            expect(outside(place(objs, KINDS), KINDS, s.size(narrow), 2), `${s.id} ${f.id} narrow=${narrow} ${JSON.stringify(p)}`).toEqual([]);
            for (const o of objs) if (o.card) expect(s.cards[o.card], `${s.id} ${f.id} card ${o.card}`).toBeDefined();
            for (const o of objs) expect(JSON.stringify(o), `${s.id} ${f.id} ${o.key}`).not.toMatch(/NaN|null/);
            expect(dragWithoutControl(s, f, p, narrow), `${s.id} ${f.id} drag`).toEqual([]);
          }
        }
      }
    });

    it(`${s.id}: from the defaults every step moves something on the drawing`, () => {
      const p = defaults(s);
      const frames = s.run(p, new Set());
      expect(frames.length).toBeGreaterThanOrEqual(5);
      for (let i = 1; i < frames.length; i++) {
        const view = (f: Frame<any>) => place(s.objects!(f, { narrow: false, animate: true, focus: f.focus, p }), KINDS);
        const moves = diff(view(frames[i - 1]), view(frames[i]), KINDS).filter((c) => c.motions.some((m) => m !== 'none'));
        expect(moves.length, `${s.id}: nothing moves from ${frames[i - 1].id} to ${frames[i].id}`).toBeGreaterThan(0);
      }
    });

    it(`${s.id}: mounts and steps through every frame in both languages`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        const host = document.createElement('div');
        document.body.append(host);
        let done = 0;
        const reg = ENG_EXPLAINERS.find((e) => e.id === s.id)!;
        const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} } as never);
        const total = s.run(defaults(s), new Set()).length;
        for (let i = 0; i < total + 1; i++) {
          for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(s.cards[node.getAttribute('data-card')!], `${s.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          expect(host.querySelector('.dx-caption')?.textContent?.length ?? 0).toBeGreaterThan(20);
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        for (const btn of Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-knobs button'))) {
          if (!btn.isConnected) continue;
          btn.click();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
        }
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions, cards, knobs and asks pass the style linter', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of ENG_SCENES as Scene<any>[]) {
      for (const { p, b } of scenarios(s)) for (const f of s.run(p, b)) { lint(`${s.id}/${f.id}`, f.caption.ru); lint(`${s.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
      if (s.done) lint(`${s.id}/done`, (s.done as Bi).ru);
    }
    expect([...new Set(findings)]).toEqual([]);
  });
});
