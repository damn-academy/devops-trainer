// @vitest-environment jsdom
// Kubernetes Time Machine: the comparison of versions on the functionality
// map. Pure logic (stage at a version, the change between versions, the
// counts per layer, replacements, the address) and the mounted view (rows,
// the "differences only" switch, version boxes, the card, the address it
// keeps), in both languages.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { VERSIONS } from '../src/blocks/time-machine/data/versions';
import { FEATURES, LAYERS, featureById } from '../src/blocks/time-machine/data/features';
import {
  DEFAULT_PICK, FIRST, LATEST, buildComparison, cellAt, compareHref, compareRow, normalizeVersion,
  parseCompareQuery, parsePick, quickPicks, replacementsBetween, sortVersions, transition, type CompareState,
} from '../src/blocks/time-machine/maps/compare';
import { compareSentence, differLine, kindCountsLine, mountCompare } from '../src/blocks/time-machine/maps/compare-view';
import { hashQuery } from '../src/blocks/time-machine/maps/links';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { href, localHref, parseRoute } from '../src/core/router';

const f = (id: string) => featureById(id)!;

describe('stage at a version', () => {
  it('is absent before the first stage and the stage after it', () => {
    expect(cellAt(f('statefulset'), 'v1.4')).toBe('absent');
    expect(cellAt(f('statefulset'), 'v1.5')).toBe('beta');
    expect(cellAt(f('statefulset'), 'v1.9')).toBe('ga');
    expect(cellAt(f('petset'), 'v1.4')).toBe('alpha');
    expect(cellAt(f('petset'), 'v1.30')).toBe('removed');
    expect(cellAt(f('pod-security-policy'), 'v1.21')).toBe('deprecated');
  });
});

describe('change between versions', () => {
  it('names every kind of transition', () => {
    expect(transition('absent', 'alpha')).toBe('appeared');
    expect(transition('absent', 'ga')).toBe('appeared');
    expect(transition('alpha', 'beta')).toBe('matured');
    expect(transition('beta', 'ga')).toBe('matured');
    expect(transition('ga', 'deprecated')).toBe('deprecated');
    expect(transition('deprecated', 'removed')).toBe('removed');
    expect(transition('beta', 'removed')).toBe('removed');
    expect(transition('removed', 'beta')).toBe('restored');
    expect(transition('ga', 'ga')).toBeUndefined();
    // A feature that came and went between two picked versions both appeared and was removed.
    expect(transition('absent', 'removed')).toBe('passed');
    const petset = compareRow(f('petset'), ['v1.2', 'v1.30']);
    expect(petset.differs).toBe(true);
    expect([...petset.kinds].sort()).toEqual(['appeared', 'passed', 'removed']);
  });

  it('builds a row per feature with one transition per neighbouring pair', () => {
    const r = compareRow(f('statefulset'), ['v1.4', 'v1.5', 'v1.9', 'v1.30']);
    expect(r.cells).toEqual(['absent', 'beta', 'ga', 'ga']);
    expect(r.transitions).toEqual(['appeared', 'matured', undefined]);
    expect([...r.kinds].sort()).toEqual(['appeared', 'matured']);
    expect(r.differs).toBe(true);
    const same = compareRow(f('statefulset'), ['v1.30', 'v1.36']);
    expect(same.differs).toBe(false);
    expect(same.kinds.size).toBe(0);
  });

  it('compares v0.2 and v1.36: layers add up, and the rows of a layer are what differs', () => {
    const c = buildComparison(['v1.36', 'v0.2']);
    expect(c.versions).toEqual(['v0.2', 'v1.36']);
    expect(c.layers.map((l) => l.layer)).toEqual([...LAYERS]);
    for (const k of ['appeared', 'matured', 'deprecated', 'removed'] as const) {
      expect(c.layers.reduce((n, l) => n + l.counts[k], 0)).toBe(c.counts[k]);
    }
    expect(c.differing).toBe(c.layers.reduce((n, l) => n + l.differing, 0));
    // Deployment, StatefulSet and CRD did not exist in v0.2 and are GA in v1.36.
    const rows = c.layers.flatMap((l) => l.rows);
    for (const id of ['deployment', 'statefulset', 'crd']) {
      const r = rows.find((x) => x.feature.id === id)!;
      expect(r.cells).toEqual(['absent', 'ga']);
      expect(r.kinds.has('appeared')).toBe(true);
    }
    // kubecfg, the command-line tool of v0.2, is gone by v1.36.
    const kubecfg = rows.find((x) => x.feature.id === 'kubecfg')!;
    expect(kubecfg.cells[1]).toBe('removed');
    expect(kubecfg.kinds.has('removed')).toBe(true);
    expect(c.counts.appeared).toBeGreaterThan(100);
    expect(c.counts.removed).toBeGreaterThan(0);
  });

  it('leaves out features that exist in none of the picked versions and did not change', () => {
    const c = buildComparison(['v1.30', 'v1.31']);
    const ids = c.layers.flatMap((l) => l.rows.map((r) => r.feature.id));
    expect(ids).not.toContain('petset');
    expect(ids).toContain('statefulset');
    // Every feature alive in either version is there.
    const alive = FEATURES.filter((x) => ['v1.30', 'v1.31'].some((v) => !['absent', 'removed'].includes(cellAt(x, v))));
    for (const x of alive) expect(ids).toContain(x.id);
  });

  it('orders rows by their first stage, like the bars of the map', () => {
    const c = buildComparison([FIRST, LATEST]);
    for (const l of c.layers) {
      const idx = l.rows.map((r) => VERSIONS.findIndex((v) => v.id === r.feature.stages[0].version));
      expect(idx).toEqual([...idx].sort((a, b) => a - b));
    }
  });
});

describe('replacements', () => {
  it('shows PetSet → StatefulSet, ThirdPartyResource → CRD and PSP → Pod Security Admission between v1.4 and v1.30', () => {
    const pairs = replacementsBetween(['v1.4', 'v1.30']).map((r) => `${r.from.id}>${r.to.id}`);
    expect(pairs).toContain('petset>statefulset');
    expect(pairs).toContain('thirdpartyresource>crd');
    expect(pairs).toContain('pod-security-policy>pod-security-admission');
    const ps = replacementsBetween(['v1.4', 'v1.30']).find((r) => r.from.id === 'petset')!;
    expect(ps.before).toBe('v1.4');
    expect(ps.after).toBe('v1.30');
  });

  it('shows the main replacements between v0.2 and v1.36, although the old features lived and died in between', () => {
    const pairs = replacementsBetween(['v0.2', 'v1.36']).map((r) => `${r.from.id}>${r.to.id}`);
    for (const p of ['petset>statefulset', 'thirdpartyresource>crd', 'pod-security-policy>pod-security-admission', 'scheduledjob>cronjob', 'api-extensions-v1beta1>api-apps-v1', 'kubecfg>kubectl']) expect(pairs).toContain(p);
  });

  it('does not call a feature replaced while it is neither deprecated nor removed', () => {
    const pairs = replacementsBetween(['v0.2', 'v1.36']).map((r) => `${r.from.id}>${r.to.id}`);
    expect(pairs).not.toContain('replication-controller>deployment');
    expect(pairs).not.toContain('ingress>gateway-api');
  });

  it('shows none when both versions are past the replacement', () => {
    const pairs = replacementsBetween(['v1.30', 'v1.36']).map((r) => r.from.id);
    expect(pairs).not.toContain('petset');
    expect(pairs).not.toContain('pod-security-policy');
  });

  it('finds the step of the replacement among several versions', () => {
    const r = replacementsBetween(['v1.2', 'v1.4', 'v1.9', 'v1.30']).find((x) => x.from.id === 'petset')!;
    expect(r.before).toBe('v1.4');
    expect(r.after).toBe('v1.9');
  });
});

describe('address of the comparison', () => {
  it('normalizes and sorts versions', () => {
    expect(normalizeVersion('0.2')).toBe('v0.2');
    expect(normalizeVersion('V1.36.3')).toBe('v1.36');
    expect(normalizeVersion('v1.99')).toBeUndefined();
    expect(normalizeVersion('latest')).toBeUndefined();
    expect(sortVersions(['v1.36', 'v0.2', 'v1.36', 'v1.10', 'v1.9'])).toEqual(['v0.2', 'v1.9', 'v1.10', 'v1.36']);
  });

  it('parses the picked versions, falling back to two', () => {
    expect(parsePick('v0.2,v1.36')).toEqual(['v0.2', 'v1.36']);
    expect(parsePick('v1.36, v0.2 ,bogus')).toEqual(['v0.2', 'v1.36']);
    expect(parsePick('v1.4')).toEqual(['v1.4', LATEST]);
    expect(parsePick(LATEST)).toEqual([FIRST, LATEST]);
    expect(parsePick('')).toEqual([...DEFAULT_PICK]);
    expect(parsePick(undefined)).toEqual([...DEFAULT_PICK]);
  });

  it('round-trips the state through the address', () => {
    const st: CompareState = { versions: ['v1.36', 'v0.2', 'v1.0'], diffOnly: true, feature: 'crd' };
    const a = compareHref(st);
    expect(a).toBe(localHref('#/time-machine/compare?v=v0.2,v1.0,v1.36&diff=1&feature=crd'));
    expect(parseCompareQuery(hashQuery(a))).toEqual({ versions: ['v0.2', 'v1.0', 'v1.36'], diffOnly: true, feature: 'crd' });
    expect(parseCompareQuery(hashQuery(localHref('#/time-machine/compare?v=v0.2%2Cv1.36&feature=nope')))).toEqual({ versions: ['v0.2', 'v1.36'], diffOnly: false });
  });

  it('routes #/time-machine/compare next to the maps and the versions', () => {
    expect(parseRoute(localHref('#/time-machine/compare?v=v0.2,v1.36'))).toEqual({ name: 'time-machine', page: 'compare' });
    expect(href({ name: 'time-machine', page: 'compare' })).toBe(localHref('#/time-machine/compare'));
    expect(parseRoute(localHref('#/time-machine/v1.36'))).toEqual({ name: 'time-machine', version: 'v1.36' });
  });

  it('offers quick picks of known versions', () => {
    for (const q of quickPicks()) {
      expect(q.versions.length).toBeGreaterThanOrEqual(2);
      expect(sortVersions(q.versions)).toEqual(q.versions);
    }
    expect(quickPicks().find((q) => q.id === 'eras')!.versions).toEqual(['v0.2', 'v0.5', 'v0.10', 'v1.6', LATEST]);
  });
});

describe('the comparison view', () => {
  let host: HTMLElement;
  beforeEach(() => {
    setLang('en');
    host = document.createElement('div');
    document.body.append(host);
  });
  afterEach(() => host.remove());

  it('draws a row per feature with a cell per picked version, and the switch hides equal rows', () => {
    const states: CompareState[] = [];
    const m = mountCompare(host, { versions: ['v0.2', 'v1.36'], onState: (s) => states.push(s) });
    expect(host.querySelectorAll('thead .tmc-vhead').length).toBe(2);
    expect(host.querySelectorAll('tbody[data-layer]').length).toBe(8);
    const row = host.querySelector('tr[data-feature="deployment"]')!;
    expect([...row.querySelectorAll('.tmc-cell')].map((c) => (c as HTMLElement).dataset.stage)).toEqual(['absent', 'ga']);
    expect(row.classList.contains('is-diff')).toBe(true);
    expect(row.textContent).toContain('appeared by v1.36');
    m.setVersions(['v1.30', 'v1.36']);
    const all = host.querySelectorAll('tr.tmc-row').length;
    m.setDiffOnly(true);
    const diff = host.querySelectorAll('tr.tmc-row').length;
    expect(diff).toBeLessThan(all);
    expect(host.querySelectorAll('tr.tmc-row:not(.is-diff)').length).toBe(0);
    expect(states.at(-1)).toEqual({ versions: ['v1.30', 'v1.36'], diffOnly: true });
    m.dispose();
  });

  it('ticks and unticks versions with the boxes, keeping at least one', () => {
    const states: CompareState[] = [];
    const m = mountCompare(host, { versions: ['v0.2', 'v1.36'], onState: (s) => states.push(s) });
    const box = (v: string) => host.querySelector<HTMLInputElement>(`input[data-version="${v}"]`)!;
    expect(box('v0.2').checked).toBe(true);
    // Swapping a version: untick one of two (the table waits), tick another.
    box('v1.36').checked = false;
    box('v1.36').dispatchEvent(new Event('change'));
    expect(states.length).toBe(1);
    expect(box('v0.2').disabled).toBe(true);
    expect((host.querySelector('.tmc-scroll') as HTMLElement).hidden).toBe(true);
    box('v1.36').checked = true;
    box('v1.36').dispatchEvent(new Event('change'));
    expect(states.at(-1)!.versions).toEqual(['v0.2', 'v1.36']);
    box('v1.0').checked = true;
    box('v1.0').dispatchEvent(new Event('change'));
    expect(states.at(-1)!.versions).toEqual(['v0.2', 'v1.0', 'v1.36']);
    expect(host.querySelectorAll('thead .tmc-vhead').length).toBe(3);
    expect(box('v0.2').disabled).toBe(false);
    box('v0.2').checked = false;
    box('v0.2').dispatchEvent(new Event('change'));
    expect(states.at(-1)!.versions).toEqual(['v1.0', 'v1.36']);
    host.querySelector<HTMLButtonElement>('[data-pick="first-latest"]')!.click();
    expect(states.at(-1)!.versions).toEqual([FIRST, LATEST]);
    m.dispose();
  });

  it('links a version column to its page and its slice on the map', () => {
    const m = mountCompare(host, { versions: ['v1.4', 'v1.30'] });
    const th = host.querySelector('th[data-version="v1.4"]')!;
    const hrefs = [...th.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain(localHref('#/time-machine/v1.4'));
    expect(hrefs).toContain(localHref('#/time-machine/map?v=v1.4'));
    m.dispose();
  });

  it('links the two rows of a replacement and lists it', () => {
    const m = mountCompare(host, { versions: ['v1.4', 'v1.30'] });
    expect(host.querySelector('.tmc-swaps li[data-from="petset"][data-to="statefulset"]')).not.toBeNull();
    const petset = host.querySelector('tr[data-feature="petset"]')!;
    expect(petset.classList.contains('is-swap')).toBe(true);
    expect(petset.querySelector('[data-jump="statefulset"]')).not.toBeNull();
    expect(host.querySelector('tr[data-feature="statefulset"] [data-jump="petset"]')).not.toBeNull();
    m.dispose();
  });

  it('opens the card of a feature with its stage in every picked version and keeps it in the address', () => {
    const states: CompareState[] = [];
    const m = mountCompare(host, { versions: ['v0.2', 'v1.36'], onState: (s) => states.push(s) });
    host.querySelector<HTMLButtonElement>('tr[data-feature="crd"] .tmc-fname')!.click();
    const card = host.querySelector('.tmm-card')!;
    expect(card.hasAttribute('hidden')).toBe(false);
    expect(card.textContent).toContain('In the selected versions');
    expect(card.querySelectorAll('.tmm-stages li').length).toBe(f('crd').stages.length);
    expect(states.at(-1)!.feature).toBe('crd');
    m.dispose();
  });

  it('says what happened between the versions in a sentence', () => {
    const c = buildComparison(['v0.2', 'v1.36']);
    const sEn = compareSentence(c.versions, c.counts, c.differing, c.shown);
    expect(sEn).toContain('You are comparing v0.2 (September 2014) and v1.36 (April 2026).');
    expect(sEn).toContain(`${c.counts.appeared} features on the map appeared`);
    const none = compareSentence(['v1.36', 'v1.36'], { appeared: 0, matured: 0, deprecated: 0, removed: 0 }, 0, 140);
    expect(none).toContain('No feature on the map changed stage');
    expect(none).not.toMatch(/\b0 /);
    expect(differLine(1, 13)).toBe('1 of 13 differs');
    setLang('ru');
    const sRu = compareSentence(c.versions, c.counts, c.differing, c.shown);
    expect(sRu).toContain('Выбраны v0.2 (сентябрь 2014) и v1.36 (апрель 2026).');
    expect(kindCountsLine({ appeared: 0, matured: 0, deprecated: 0, removed: 0 })).toBe('без изменений');
    expect(differLine(1, 13)).toBe('различается 1 из 13');
    expect(differLine(0, 30)).toBe('не различается ни одна из 30');
    expect(differLine(17, 17)).toBe('различаются все 17');
    expect(compareSentence(['v1.36', 'v1.37'], { appeared: 0, matured: 2, deprecated: 0, removed: 0 }, 2, 144))
      .toBe('Выбраны v1.36 (апрель 2026) и v1.37 (август 2026). Между ними 2\u00a0возможности перешли в бету или стали общедоступными (GA). Стадии различаются у 2 из 144\u00a0возможностей, которые есть хотя бы в одной из версий.');
  });
});

describe('Russian text of the comparison', () => {
  it('passes the style linter', () => {
    setLang('ru');
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountCompare(host, { versions: ['v1.4', 'v1.30'], feature: 'statefulset' });
    const texts: string[] = [];
    for (const p of host.querySelectorAll('p, li, .tmm-legend-item, .tmc-badge, .tmc-swap, summary, .tmc-layer-counts')) texts.push(p.textContent ?? '');
    m.dispose();
    host.remove();
    const findings = texts.flatMap((s) => lintRuStyle(s).map((x: { sentence: string; rules: string[] }) => `[${x.rules.join(',')}] ${x.sentence}`));
    expect(findings).toEqual([]);
  });
});
