// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { setLang } from '../../../../core/i18n';
import { lintRuStyle } from '../../../../../scripts/lint-ru-style.mjs';
import type { Frame, Params, Scene } from '../../explainers/kit';
import { explainersM06 } from './index';
import { topologyScene, run as topoRun, FAIL_MSG, WAIT_MSG } from './topology';
import { flashScene, run as flashRun, restoreFrom } from './flash';
import { backupScene, run as backupRun, outcome, type Vol } from './backup';
import { spec as csiSpec } from '../../diagrams/csi';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));

describe('deep.m06-topology model', () => {
  const d = defaults(topologyScene);
  it('Immediate creates the disk in zone eu-1a before any pod and leaves the pod Pending with the scheduler message', () => {
    const claim = topoRun({ ...d, phase: 1 });
    expect(claim.at(-1)!.state.disk).toEqual({ zone: 0, node: null });
    expect(claim.at(-1)!.state.claim).toBe('bound');
    const f = topoRun({ ...d, phase: 2 });
    const end = f.at(-1)!;
    expect(end.state.pod).toEqual({ node: null, pending: true });
    expect(end.stop!.tool).toContain(FAIL_MSG);
    expect(FAIL_MSG).toContain("2 node(s) didn't match PersistentVolume's node affinity, 2 node(s) didn't match Pod's node affinity/selector");
    expect(topologyScene.asks![1].resolve(f, d)).toBe('pending');
  });
  it('WaitForFirstConsumer keeps the claim waiting until the pod, then provisions next to the chosen node', () => {
    const claim = topoRun({ ...d, mode: 'wffc', phase: 1 });
    expect(claim.at(-1)!.state.disk).toBeNull();
    expect(claim.at(-1)!.state.claimEvents.join('\n')).toContain(WAIT_MSG);
    expect(topologyScene.asks![0].resolve(claim, d)).toBe('later');
    const f = topoRun({ ...d, mode: 'wffc', phase: 2 });
    const ids = f.map((x) => x.id);
    expect(ids.indexOf('w-select')).toBeLessThan(ids.indexOf('w-provision'));
    expect(ids.indexOf('w-provision')).toBeLessThan(ids.indexOf('w-run'));
    expect(f.find((x) => x.id === 'w-select')!.state.selected).toBe(2);
    expect(f.find((x) => x.id === 'w-provision')!.state.disk).toEqual({ zone: 1, node: null });
    expect(f.at(-1)!.state.pod).toEqual({ node: 2, pending: false });
    expect(f.at(-1)!.state.disk).toEqual({ zone: 1, node: 2 });
    expect(f.some((x) => x.stop)).toBe(false);
  });
});

describe('deep.m06-flash model', () => {
  const d = defaults(flashScene);
  it('replays log records the table lacks and flags rows the log lacks', () => {
    expect(restoreFrom(4, 5)).toEqual({ replayed: [5], missing: [] });
    expect(restoreFrom(7, 5)).toEqual({ replayed: [], missing: [6, 7] });
  });
  it('separate snapshots, log first: the table frame is newer and the check fails', () => {
    for (const gap of [1, 2, 3]) {
      const f = flashRun({ ...d, gap });
      const end = f.at(-1)!;
      expect(end.state.shots.log!.n).toBe(5);
      expect(end.state.shots.data!.n).toBe(5 + gap);
      expect(end.state.restored!.missing).toHaveLength(gap);
      expect(end.stop!.tool).toContain('no log record');
      expect(flashScene.asks![0].resolve(f, d)).toBe('no');
    }
  });
  it('separate snapshots, data first: the log is ahead and recovery makes it whole', () => {
    const f = flashRun({ ...d, first: 'data' });
    expect(f.at(-1)!.state.restored!.missing).toEqual([]);
    expect(f.at(-1)!.state.restored!.replayed).toEqual([5, 6, 7]);
  });
  it('a group snapshot freezes both volumes at one instant and the check passes', () => {
    const f = flashRun({ ...d, how: 'group' });
    const s = f.at(-1)!.state;
    expect(s.shots.data!.sec).toBe(s.shots.log!.sec);
    expect(s.restored!.replayed).toEqual([5]);
    expect(s.restored!.missing).toEqual([]);
    expect(f.find((x) => x.id === 'snap1')!.state.flash).toBe('both');
    expect(f.some((x) => x.id === 'snap2')).toBe(false);
  });
});

describe('deep.m06-backup model', () => {
  const d = defaults(backupScene);
  const all = (vol: Vol, disaster = 'ns') => backupRun({ ...d, vol, disaster, phase: 3 });
  it('objects always go to the store, volume data only when asked, a plain snapshot only as a reference', () => {
    expect(backupRun({ ...d, vol: 'none', phase: 1 }).at(-1)!.state.store).toEqual({ objs: true, vol: null });
    expect(backupRun({ ...d, vol: 'fs', phase: 1 }).at(-1)!.state.store.vol).toBe('files');
    expect(backupRun({ ...d, vol: 'csi', phase: 1 }).at(-1)!.state.store.vol).toBe('ref');
    expect(backupRun({ ...d, vol: 'move', phase: 1 }).at(-1)!.state.store.vol).toBe('data');
    expect(backupRun({ ...d, vol: 'move', phase: 1 }).at(-1)!.state.snap).toBe(false);
  });
  it('prints real velero lines', () => {
    const lines = all('fs').at(-1)!.state.lines.join('\n');
    expect(lines).toContain('Backup request "shop-full" submitted successfully.');
    expect(lines).toContain('Phase:  Completed');
    expect(lines).toContain('Pod Volume Backups - kopia (specify --details for more information):');
    expect(lines).toMatch(/Restore request "shop-full-\d{14}" submitted successfully\./);
    expect(all('move').at(-1)!.state.lines.join('\n')).toContain('Data Movement: included, specify --details for more information');
  });
  it('restores files exactly when the backup or a surviving snapshot holds them', () => {
    for (const vol of ['none', 'fs', 'csi', 'move'] as Vol[]) {
      for (const dis of ['ns', 'cluster'] as const) {
        const f = all(vol, dis);
        const s = f.at(-1)!.state;
        const o = outcome(vol, dis);
        expect(s.objs).toBe('back');
        expect(s.disk).toBe(o === 'both' ? 'full' : o === 'empty' ? 'empty' : 'wait');
        expect(backupScene.asks![1].resolve(f, d)).toBe(o);
      }
    }
    expect(outcome('csi', 'ns')).toBe('both');
    expect(outcome('csi', 'cluster')).toBe('pending');
  });
  it('a namespace deletion under Delete takes the disk but not a Velero snapshot', () => {
    const f = backupRun({ ...d, vol: 'csi', phase: 2 });
    expect(f.at(-1)!.state.disk).toBe('none');
    expect(f.at(-1)!.state.snap).toBe(true);
  });
});

const scenes: Scene<any>[] = [topologyScene, flashScene, backupScene];

describe('every module-6 model', () => {
  const scenarios = (sc: Scene<any>) => {
    const d = defaults(sc);
    const out: { p: Params; b: Set<string> }[] = [];
    const phases = sc.knobs.some((k) => k.id === 'phase') ? [0, 1, 2, 3] : [0];
    for (const phase of phases) {
      const base = { ...d, ...(phases.length > 1 ? { phase } : {}) };
      out.push({ p: base, b: new Set() });
      for (const k of sc.knobs.filter((x) => !x.hidden)) {
        const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
        for (const v of values) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
      }
    }
    if (sc === backupScene) for (const vol of ['none', 'fs', 'csi', 'move']) out.push({ p: { ...d, vol, disaster: 'cluster', phase: 3 }, b: new Set() });
    return out;
  };

  it('is registered once each', () => {
    expect(explainersM06.map((e) => e.id)).toEqual(['deep.m06-topology', 'deep.m06-flash', 'deep.m06-backup']);
  });

  for (const sc of scenes) {
    it(`${sc.id}: captions fit the reading time and have no placeholders`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(1);
        expect(new Set(frames.map((f) => f.id)).size).toBe(frames.length);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long (${f.caption[lang].length})`).toBeLessThanOrEqual(22000);
            expect(f.caption[lang], `${sc.id} ${f.id} ${lang} placeholder`).not.toMatch(/\{\w+\}/);
          }
        }
      }
    });

    it(`${sc.id}: mounts, steps through every frame, every element has a card, actions run`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        const host = document.createElement('div');
        document.body.append(host);
        let done = 0;
        const reg = explainersM06.find((e) => e.id === sc.id)!;
        const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
        const total = sc.run(defaults(sc), new Set()).length;
        const cardsOk = () => { for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined(); };
        for (let i = 0; i < total + 1; i++) {
          cardsOk();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        // press every action in turn, answering predictions, and walk the new frames
        for (let round = 0; round < 4; round++) {
          const b = Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-knobs button')).find((x) => !/Начать|Удалить|Start|Delete/.test(x.textContent ?? ''));
          if (!b) break;
          b.click();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          for (let i = 0; i < 12; i++) {
            const o = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
            if (o) o.click();
            host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
            cardsOk();
          }
        }
        for (const node of Array.from(host.querySelectorAll<SVGElement>('[data-card]'))) node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(host.querySelector('.dx-card')).toBeTruthy();
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions, cards, knobs and asks pass the style linter', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const sc of scenes) {
      for (const { p, b } of scenarios(sc)) for (const f of sc.run(p, b)) { lint(`${sc.id}/${f.id}`, f.caption.ru); lint(`${sc.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(sc.id, sc.summary.ru);
      for (const [id, c] of Object.entries(sc.cards)) { lint(`${sc.id}/card ${id}`, c.what.ru); lint(`${sc.id}/card ${id}`, c.who.ru); }
      for (const a of sc.asks ?? []) { lint(`${sc.id}/ask ${a.id}`, a.prompt.ru); lint(`${sc.id}/ask ${a.id}`, a.why.ru); }
    }
    expect([...new Set(findings)]).toEqual([]);
  });

  it('the CSI diagram’s Russian summary and cards pass the style linter', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    lint('summary', csiSpec.summary.ru);
    for (const [id, c] of Object.entries(csiSpec.text)) { lint(`${id}/what`, c.what?.ru); lint(`${id}/who`, c.who?.ru); }
    expect([...new Set(findings)]).toEqual([]);
  });
});
