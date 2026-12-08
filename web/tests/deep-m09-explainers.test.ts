// @vitest-environment jsdom
// Module 9 of the deep course: the five living models and the node diagram.
import { describe, expect, it } from 'vitest';
import { setLang, type Bi } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { dragWithoutControl, type Frame, type Params, type Scene } from '../src/blocks/deep/explainers/kit';
import { KINDS, diff, outside, place } from '../src/engine/scene';
import { M09_EXPLAINERS, M09_SCENES } from '../src/blocks/deep/m09/explainers';
import { M09_INTROS } from '../src/blocks/deep/m09/explainers/intros';
import { M09_DIAGRAMS, M09_DIAGRAM_SPECS } from '../src/blocks/deep/m09/diagrams';
import { ropes, kubeletRange, COMPS, type Versions, type Comp } from '../src/blocks/deep/m09/explainers/skew';
import { run as heartbeat, getNodes, markedAt, LEASE, RENEW } from '../src/blocks/deep/m09/explainers/heartbeat';
import { run as snapshot } from '../src/blocks/deep/m09/explainers/snapshot';
import { run as certs, dateOf } from '../src/blocks/deep/m09/explainers/certs';
import { run as replace, peak } from '../src/blocks/deep/m09/explainers/replace';
import { cardFor, mountDiagram, nodeText } from '../src/blocks/deep/diagrams/engine/render';
import { isEdge, type NodeItem } from '../src/blocks/deep/diagrams/engine/types';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));
const sc = (id: string): Scene<any> => (M09_SCENES as Scene<any>[]).find((s) => s.id === id)!;
const at = (v: Partial<Versions>): Versions => ({ ...(Object.fromEntries(COMPS.map((c) => [c, 37])) as Versions), ...v });
const ok = (v: Versions, comp: Comp) => ropes(v).filter((r) => r.a === comp || r.b === comp).every((r) => r.ok);

describe('version skew rules', () => {
  it('kubelet: not newer than the apiserver, at most three older', () => {
    expect(ok(at({ 'kl-w1': 38 }), 'kl-w1')).toBe(false);
    expect(ok(at({ 'kl-w1': 34, 'kp-w1': 34 }), 'kl-w1')).toBe(true);
    expect(ok(at({ 'kl-w1': 33, 'kp-w1': 34 }), 'kl-w1')).toBe(false);
    expect(kubeletRange(37)).toEqual([34, 37]);
  });
  it('controller-manager: at most one older', () => {
    expect(ok(at({ kcm: 36 }), 'kcm')).toBe(true);
    expect(ok(at({ kcm: 35 }), 'kcm')).toBe(false);
    expect(ok(at({ kcm: 38 }), 'kcm')).toBe(false);
  });
  it('kubectl: within one either way', () => {
    expect(ok(at({ kubectl: 38 }), 'kubectl')).toBe(true);
    expect(ok(at({ kubectl: 36 }), 'kubectl')).toBe(true);
    expect(ok(at({ kubectl: 39 }), 'kubectl')).toBe(false);
  });
  it('HA apiservers within one; kube-proxy within three of its kubelet', () => {
    expect(ropes(at({ 'api-a': 38, 'api-b': 36 })).find((r) => r.id === 'ha')!.ok).toBe(false);
    expect(ropes(at({ 'api-b': 36, kcm: 36, sched: 36, 'kl-cp': 36, 'kl-w1': 36, 'kp-w1': 36, 'kl-w2': 36 })).every((r) => r.ok)).toBe(true);
    expect(ropes(at({ 'kl-w1': 34, 'kp-w1': 37 })).find((r) => r.id === 'kp-kl')!.ok).toBe(true);
  });
  it('the scripted order keeps every rope; the breaks tear one', () => {
    const s = sc('deep.x.m09-skew');
    for (const f of s.run({ ...defaults(s), phase: 1 }, new Set())) expect(f.state.ropes.every((r: { ok: boolean }) => r.ok), f.id).toBe(true);
    for (const b of ['nodesfirst', 'skip']) expect(s.run(defaults(s), new Set([b])).at(-1)!.state.ropes.some((r: { ok: boolean }) => !r.ok)).toBe(true);
  });
});

describe('module-9 facts', () => {
  it('heartbeat: Ready at 30 s, NotReady at 60 s; without the controller it stays Ready', () => {
    const s = sc('deep.x.m09-heartbeat');
    const f = heartbeat({ ...defaults(s), phase: 1 }, new Set());
    const last = (sec: number) => [...f].reverse().find((x) => x.state.t <= sec)!;
    expect(last(30).state.nodes[2].ready).toBe('True');
    expect(last(60).state.nodes[2].ready).toBe('Unknown');
    expect(markedAt(0)).toBeGreaterThan(50);
    expect(getNodes(f.at(-1)!.state)).toContain('worker-2 NotReady');
    expect(f.find((x) => x.id === 'evict')!.state.t).toBe(markedAt(0) + 300);
    const nokcm = heartbeat({ ...defaults(s), phase: 1 }, new Set(['nokcm']));
    expect(nokcm.at(-1)!.state.nodes.every((n) => n.ready === 'True')).toBe(true);
  });
  it('snapshot: after-backup is gone, shop is back, the volume claim is Lost', () => {
    const s = sc('deep.x.m09-snapshot');
    const objs = snapshot({ ...defaults(s), phase: 2 }, new Set()).at(-1)!.state.objs;
    expect(objs.some((o) => o.id === 'ns-after')).toBe(false);
    expect(objs.some((o) => o.id === 'ns-shop')).toBe(true);
    const vol = snapshot({ ...defaults(s), phase: 2, volume: true }, new Set()).at(-1)!;
    expect(vol.state.objs.find((o) => o.id === 'pvc')!.note).toBe('lost');
  });
  it('certs: untouched, kubectl fails on 02.03.2027; an upgrade on the way keeps it working', () => {
    const s = sc('deep.x.m09-certs');
    expect(dateOf(12)).toBe('02.03.2027');
    const f = certs(defaults(s), new Set());
    const expired = f.find((x) => x.id === 'expired')!;
    expect(expired.state.broken).toBe('kubectl');
    expect(expired.stop!.tool).toContain('x509: certificate has expired or is not yet valid');
    // the default story goes on: the certificates are renewed the next day and kubectl works again
    expect(f.at(-1)!.state.broken).toBeUndefined();
    expect(certs({ ...defaults(s), months: 15, upAt: 6 }, new Set()).at(-1)!.state.broken).toBeUndefined();
    expect(certs({ ...defaults(s), months: 15, renewAt: 6 }, new Set(['norestart'])).at(-1)!.state.broken).toBe('mem');
    expect(certs({ ...defaults(s), months: 15, upAt: 6, rotate: false }, new Set()).at(-1)!.state.broken).toBe('kubelet');
  });
  it('replace: four machines at the busiest moment with maxSurge 1, three with maxSurge 0', () => {
    const s = sc('deep.x.m09-replace');
    expect(peak(replace({ ...defaults(s), phase: 1 }, new Set()))).toBe(4);
    expect(peak(replace({ ...defaults(s), phase: 1, strategy: 'unavail' }, new Set()))).toBe(3);
    const stuck = replace({ ...defaults(s), phase: 1 }, new Set(['badimage'])).at(-1)!;
    expect(stuck.state.machines.filter((m) => m.ver === '1.36' && m.st === 'running')).toHaveLength(3);
  });
});

describe('every module-9 model', () => {
  const scenarios = (s: Scene<any>) => {
    const d = defaults(s);
    const out: { p: Params; b: Set<string> }[] = [];
    const hidden = s.knobs.filter((k) => k.hidden);
    // every reachable state: the defaults, then each action applied in turn
    const reach: Params[] = [d];
    for (let i = 0; i < 8; i++) {
      const p = reach.at(-1)!;
      const next = (s.actions ?? []).find((a) => a.id !== 'reset' && a.id !== 'free' && (a.when?.(p) ?? true));
      if (!next) break;
      reach.push(next.apply(p));
    }
    for (const a of s.actions ?? []) if (a.when?.(d) ?? true) reach.push(a.apply(d));
    for (const p of reach) {
      out.push({ p, b: new Set() });
      for (const k of s.knobs.filter((x) => !x.hidden)) {
        const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
        for (const v of values) out.push({ p: { ...p, [k.id]: v }, b: new Set() });
      }
      for (const b of s.breaks ?? []) out.push({ p, b: new Set([b.id]) });
    }
    void hidden;
    return out;
  };

  it('is registered once each, with intros, and the diagram too', () => {
    expect(M09_EXPLAINERS.map((e) => e.id)).toEqual(['deep.x.m09-heartbeat', 'deep.x.m09-skew', 'deep.x.m09-snapshot', 'deep.x.m09-certs', 'deep.x.m09-replace']);
    expect(M09_DIAGRAMS.map((d) => d.id)).toEqual(['deep.d.m09-node']);
    for (const id of [...M09_EXPLAINERS, ...M09_DIAGRAMS].map((e) => e.id)) {
      const x = M09_INTROS[id];
      expect(x, id).toBeDefined();
      for (const l of ['ru', 'en'] as const) { expect(x.intro[l].length).toBeGreaterThan(60); expect(x.howto[l].length).toBeGreaterThan(60); }
    }
  });

  for (const s of M09_SCENES as Scene<any>[]) {
    it(`${s.id}: captions in both languages fit the reading time; every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(s)) {
        const frames: Frame<any>[] = s.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${s.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 65 * f.caption[lang].length, `${s.id} ${f.id} ${lang} too long (${f.caption[lang].length})`).toBeLessThanOrEqual(22000);
            expect(f.caption[lang], `${s.id} ${f.id} ${lang} placeholder`).not.toMatch(/\{\w+\}/);
          }
          if (f.focus) expect(s.cards[f.focus], `${s.id} ${f.id} focus ${f.focus}`).toBeDefined();
        }
        // a break that changes the run must end it with a tool message naming the failure
        const changed = b.size && JSON.stringify(s.run(p, new Set()).map((f) => f.state)) !== JSON.stringify(frames.map((f) => f.state));
        const idle = s.id !== 'deep.x.m09-skew' && Number(p.phase ?? 0) === 0 && Number(p.months ?? 0) === 0;
        if (changed && !idle) expect(frames.some((f) => f.stop), `${s.id} ${[...b]} ${JSON.stringify(p)}`).toBe(true);
      }
    });

    it(`${s.id}: mounts, steps through every frame in both languages, every element has a card`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        const host = document.createElement('div');
        document.body.append(host);
        let done = 0;
        const reg = M09_EXPLAINERS.find((e) => e.id === s.id)!;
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
        // actions and breaks render too, with every frame they produce
        for (let round = 0; round < 6; round++) {
          for (const btn of Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-knobs button'))) {
            if (!btn.isConnected) continue;
            btn.click();
            const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
            if (opt) opt.click();
            for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(s.cards[node.getAttribute('data-card')!], `${s.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          }
        }
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions, cards, knobs, asks and intros pass the style linter', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    const ru = (b: Bi | string) => (typeof b === 'string' ? b : b.ru);
    for (const s of M09_SCENES as Scene<any>[]) {
      for (const { p, b } of scenarios(s)) for (const f of s.run(p, b)) { lint(`${s.id}/${f.id}`, f.caption.ru); lint(`${s.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
      for (const k of s.knobs) lint(`${s.id}/knob ${k.id}`, k.label.ru);
    }
    for (const [id, x] of Object.entries(M09_INTROS)) { lint(`${id}/intro`, x.intro.ru); lint(`${id}/howto`, x.howto.ru); }
    for (const spec of M09_DIAGRAM_SPECS) for (const [id, tx] of Object.entries(spec.text)) { lint(`${spec.id}/${id}`, tx.what?.ru); lint(`${spec.id}/${id}`, tx.who?.ru); void ru; }
    expect([...new Set(findings)]).toEqual([]);
  });
});

describe('deep.d.m09-node', () => {
  const spec = M09_DIAGRAM_SPECS[0];
  const nodes = new Map(spec.items.filter((i) => !isEdge(i)).map((i) => [i.id, i as NodeItem]));
  const both = (b: Bi | string | undefined) => (typeof b === 'string' ? b.trim().length > 0 : !!b && b.ru.trim().length > 0 && b.en.trim().length > 0);
  const str = (b: Bi | string | undefined, l: 'ru' | 'en') => (typeof b === 'string' ? b : b?.[l] ?? '');

  it('every element has a label and a full card; no orphan texts; edges join nodes', () => {
    const problems: string[] = [];
    const ids = spec.items.map((i) => i.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    for (const it of spec.items) {
      const c = cardFor(spec, it.id);
      if (!c || !both(c.label)) problems.push(`${it.id}: label`);
      if (!c || !both(c.what) || !both(c.who) || !c.see?.length) problems.push(`${it.id}: card`);
      if (isEdge(it) && (!nodes.has(it.from) || !nodes.has(it.to))) problems.push(`${it.id}: ends`);
    }
    for (const key of Object.keys(spec.text)) if (!ids.includes(key)) problems.push(`${key}: orphan`);
    expect(problems).toEqual([]);
  });

  it('keeps every node inside the figure and every label inside its node', () => {
    const problems: string[] = [];
    for (const n of nodes.values()) {
      if (n.x < 0 || n.y < 0 || n.x + n.w > spec.width || n.y + n.h > spec.height) problems.push(`${n.id}: outside`);
      const tx = spec.text[n.id];
      for (const l of ['ru', 'en'] as const) {
        const { maxL, maxS, lLines, sLines, blockH } = nodeText(n, str(tx.label, l), str(tx.sub, l));
        const long = [...lLines.filter((x) => x.length > maxL), ...sLines.filter((x) => x.length > maxS)];
        if (long.length) problems.push(`${n.id} [${l}]: too wide: ${long.join(' | ')}`);
        if ((n.kind ?? 'box') !== 'group' && blockH + 6 > n.h) problems.push(`${n.id} [${l}]: too tall`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('mounts: every element is drawn, focusable and opens its card', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      const m = mountDiagram(host, spec);
      for (const it of spec.items) {
        const els = host.querySelectorAll(`[data-id="${it.id}"]`);
        expect(els.length, it.id).toBeGreaterThan(0);
      }
      host.querySelector('.dg-item[tabindex="0"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect((host.querySelector('.dg-card') as HTMLElement).hidden).toBe(false);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });
});

describe('module-9 models on the scene engine', () => {
  const states = (s: Scene<any>) => {
    const d = defaults(s);
    const reach: Params[] = [d];
    for (let i = 0; i < 8; i++) {
      const p = reach.at(-1)!;
      const next = (s.actions ?? []).find((a) => a.id !== 'reset' && a.id !== 'free' && (a.when?.(p) ?? true));
      if (!next) break;
      reach.push(next.apply(p));
    }
    for (const a of s.actions ?? []) if (a.when?.(d) ?? true) reach.push(a.apply(d));
    const out: { p: Params; b: Set<string> }[] = [];
    for (const p of reach) {
      out.push({ p, b: new Set() });
      for (const k of s.knobs.filter((x) => !x.hidden)) {
        const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
        for (const v of values) out.push({ p: { ...p, [k.id]: v }, b: new Set() });
      }
      for (const b of s.breaks ?? []) out.push({ p, b: new Set([b.id]) });
    }
    return out;
  };

  it('the lease facts: renewal every 10 s is a quarter of the 40 s lease', () => {
    expect(LEASE).toBe(40);
    expect(RENEW).toBe(LEASE / 4);
  });

  for (const s of M09_SCENES as Scene<any>[]) {
    it(`${s.id}: every frame names unique objects that stay inside the drawing on a desktop and a phone, with cards and with a control for every drag`, () => {
      expect(typeof s.objects).toBe('function');
      for (const { p, b } of states(s)) {
        for (const f of s.run(p, b)) {
          for (const narrow of [false, true]) {
            const objs = s.objects!(f, { narrow, animate: false, focus: f.focus, p });
            const keys = objs.map((o) => o.key);
            expect(keys.filter((k, i) => keys.indexOf(k) !== i), `${s.id} ${f.id} duplicate keys`).toEqual([]);
            expect(outside(place(objs, KINDS), KINDS, s.size(narrow), 2), `${s.id} ${f.id} narrow=${narrow}`).toEqual([]);
            for (const o of objs) if (o.card) expect(s.cards[o.card], `${s.id} ${f.id} card ${o.card}`).toBeDefined();
            expect(dragWithoutControl(s, f, p, narrow), `${s.id} ${f.id} drag`).toEqual([]);
          }
        }
      }
    });
  }
});

describe('module-9 scenes play the whole story from the default state', () => {
  const MAIN: Record<string, string[]> = {
    'deep.x.m09-heartbeat': ['start', 'watcher', 'stop', 't20', 't40', 'notready', 'evict', 'replace', 'back'],
    'deep.x.m09-certs': ['install', 'd3', 'd6', 'expired', 'renew-all', 'restart-pods', 'copy-conf', 'd15'],
    'deep.x.m09-skew': ['o-start', 'o-api-a', 'o-api-b', 'o-cp', 'o-cp-1', 'o-worker-1', 'o-worker-2', 'o-done'],
    'deep.x.m09-snapshot': ['start', 'clock', 'snap', 'delete', 'after', 'stop-api', 'unpack', 'switch', 'api-up', 'result'],
    'deep.x.m09-replace': ['start', 'kcp', 'kcp-done', 'bump', 'new0', 'ready0', 'drain0', 'rest', 'done', 'sick', 'mhc', 'refill', 'healed'],
  };
  for (const s of M09_SCENES as Scene<any>[]) {
    it(`${s.id}: Play from the defaults walks the main story, and every step moves something on the drawing`, () => {
      const p = defaults(s);
      const frames = s.run(p, new Set());
      expect(frames.length, s.id).toBeGreaterThanOrEqual(6);
      const ids = frames.map((f) => f.id);
      for (const id of MAIN[s.id]) expect(ids, `${s.id} ${id}`).toContain(id);
      for (let i = 1; i < frames.length; i++) {
        const view = (f: Frame<any>) => place(s.objects!(f, { narrow: false, animate: true, focus: f.focus, p }), KINDS);
        const moves = diff(view(frames[i - 1]), view(frames[i]), KINDS).filter((c) => c.motions.some((m) => m !== 'none'));
        expect(moves.length, `${s.id}: nothing moves from ${frames[i - 1].id} to ${frames[i].id}`).toBeGreaterThan(0);
      }
    });
  }
});
