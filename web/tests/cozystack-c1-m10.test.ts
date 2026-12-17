// @vitest-environment jsdom
// Module 10 of «Cozystack для команд приложений» (exposing services): the
// module shape, and the living model «Путь запроса»: a stop with the real
// answer on every break, every prediction resolving to its expected option, a
// card for every drawn element in both layouts, stepping through every frame
// in both languages, clean Russian captions.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M10_CONCEPTS, M10_EXPLAINERS, M10_LESSONS, M10_MODULE, M10_QUIZ } from '../src/blocks/cozystack/c1/m10';
import { requestScene, type ReqState } from '../src/blocks/cozystack/c1/m10/explainers/request';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.front-https', 'c1.db-external'] as const;

checkModule('C1 module 10', M10_LESSONS, M10_CONCEPTS, M10_QUIZ, { 'cozystack-app-teams.lab-front-https': 'c1.front-https', 'cozystack-app-teams.lab-db-external': 'c1.db-external' }, 'cozystack-app-teams.m10-final', PENDING_C1_LABS);

it('lists the module 10 lessons in order with the minutes of the design', () => {
  expect(M10_MODULE.lessons).toEqual(['cozystack-app-teams.request-path', 'cozystack-app-teams.lab-front-https', 'cozystack-app-teams.own-address', 'cozystack-app-teams.lab-db-external', 'cozystack-app-teams.m10-final']);
  expect(M10_MODULE.title.ru).toBe('Модуль 10. Публикация наружу');
  expect(M10_LESSONS.map((l) => l.minutes)).toEqual([20, 35, 15, 25, 15]);
});

it('names the objects as the 1.8.0 charts do', () => {
  const all = JSON.stringify(M10_LESSONS);
  for (const name of ['kubernetes-front-ingress-nginx', 'ssl-passthrough', '30001', 'node-role.kubernetes.io/ingress-nginx', 'cert-manager.io/cluster-issuer', 'postgres-<имя>-external-write', 'host all all all reject', 'namespace.cozystack.io/host', 'whitelistHTTP']) expect(all, name).toContain(name);
});

describe('the model «Путь запроса»', () => {
  const scene = requestScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const cases: [Record<string, unknown>, Set<string>][] = [
    [{}, new Set<string>()],
    [{ scheme: 'http' }, new Set<string>()],
    [{ replicas: 1 }, new Set<string>()],
    [{ replicas: 3 }, new Set<string>()],
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{}, new Set([b])]),
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{ scheme: 'http' }, new Set([b])]),
  ];

  it('is registered in the course block', () => {
    expect(M10_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.request-path', 'cozystack-app-teams']]);
  });

  it('gets 200 when everything works, over https and over http after the redirect', () => {
    expect(run({}, new Set()).at(-1)!.state.code).toBe('200');
    const http = run({ scheme: 'http' }, new Set());
    expect(http.some((f) => f.state.curl.includes('308'))).toBe(true);
    expect(http.at(-1)!.state.code).toBe('200');
  });

  it('tells the two certificate errors apart only with -k, and prints the http run as curl -L', () => {
    const noRule = run({}, new Set(['wronghost'])).at(-1)!.state;
    expect(noRule.plainCode).toBe('tls');
    expect(noRule.curl.join('\n')).toMatch(/curl: \(60\)[\s\S]*curl -k[\s\S]*404/);
    const noCert = run({}, new Set(['nocert'])).at(-1)!.state;
    expect(noCert.curl.join('\n')).toMatch(/curl: \(60\)[\s\S]*curl -k[\s\S]*200/);
    const http = run({ scheme: 'http' }, new Set()).at(-1)!.state;
    expect(http.curl.join('\n')).toMatch(/308[\s\S]*curl -L -sS[^\n]*http:\/\/[\s\S]*200$/);
    // the stop block prints curl, so the output under the diagram is not repeated
    const stop = run({}, new Set(['nopods'])).find((f) => f.stop)!;
    expect(scene.below!(stop, defaults as never, {} as never, [], 0)).toBeNull();
  });

  it('stops each break where the real system stops it, with its answer', () => {
    const want: Record<string, [string, string]> = { nopods: ['route', '503'], nocert: ['fingress', 'tls'], wronghost: ['tingress', '404'], lbmode: ['tingress', '404'] };
    for (const b of breaks) {
      const frames = run({}, new Set([b]));
      const stop = frames.find((f) => f.stop)!;
      expect(stop, b).toBeTruthy();
      expect([stop.state.stop, stop.state.code], b).toEqual(want[b]);
      expect(frames.at(-1), b).toBe(stop);
    }
  });

  it('stops with a tool message on every break, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames: Frame<ReqState>[] = run(p, b);
      expect(frames.length).toBeGreaterThan(3);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 45 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      if (b.size) expect(frames.some((f) => f.stop && f.stop.tool), [...b].join()).toBe(true);
    }
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, string> = { nopods: '503', lbmode: '404', nocert: 'tls', wronghost: 'tls' };
    // the panel «Как пользоваться схемой» promises a prediction before every break
    expect((scene.asks ?? []).map((a) => a.id).sort()).toEqual([...breaks].sort());
    for (const a of scene.asks ?? []) {
      const r = a.resolve(run({}, new Set([a.id])), defaults as never);
      expect(a.options.map((o) => o.id), a.id).toContain(r);
      expect(r, a.id).toBe(expected[a.id]);
    }
  });

  it('gives every drawn element a card, in both layouts', () => {
    for (const [p, b] of cases) for (const narrow of [false, true]) for (const f of run(p, b)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      scene.draw!(g, f, { narrow, p: { ...defaults, ...p }, animate: false } as never);
      for (const node of Array.from(g.querySelectorAll('[data-card]'))) expect(scene.cards[node.getAttribute('data-card')!], `${f.id} → ${node.getAttribute('data-card')}`).toBeDefined();
    }
  });

  it('mounts and steps through every frame in both languages', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const m = M10_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
      const total = run({}, new Set()).length;
      for (let i = 0; i < total + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(scene.cards[node.getAttribute('data-card')!]).toBeDefined();
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      expect(done).toBe(1);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });

  it('Russian captions, cards, knobs and predictions have no style findings', () => {
    const texts: [string, string][] = [];
    for (const [p, b] of cases) for (const f of run(p, b)) {
      texts.push([f.id, f.caption.ru]);
      if (f.stop?.note) texts.push([`${f.id} note`, f.stop.note.ru]);
    }
    for (const [id, c] of Object.entries(scene.cards)) { texts.push([`card ${id}`, c.what.ru]); texts.push([`card ${id} who`, c.who.ru]); }
    for (const a of scene.asks ?? []) { texts.push([`ask ${a.id}`, a.prompt.ru]); texts.push([`ask ${a.id} why`, a.why.ru]); }
    texts.push(['summary', scene.summary.ru]);
    const findings: string[] = [];
    for (const [id, ru] of texts) for (const x of lintRuStyle(ru.replace(/`[^`]*`/g, 'код'))) findings.push(`${id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
