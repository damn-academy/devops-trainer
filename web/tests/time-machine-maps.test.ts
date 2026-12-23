// @vitest-environment jsdom
// Kubernetes Time Machine maps: the slice logic (stage of a feature at a
// version, what changed in a version, the ecosystem in a year), the layout
// (bars inside the axis, no overlaps in a row, lanes stacked without
// overlap) and the links the cards lead to.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { VERSIONS } from '../src/blocks/time-machine/data/versions';
import { FEATURES, LAYERS, featureById } from '../src/blocks/time-machine/data/features';
import { PROJECTS, projectById } from '../src/blocks/time-machine/data/landscape';
import { DATA_DATE, makeAxis } from '../src/blocks/time-machine/maps/axis';
import { changesIn, ecosystemIn, existsAt, replacements, sliceAt, stageAtVersion, yearCutoff } from '../src/blocks/time-machine/maps/slice';
import { estimateLabel, layoutFeatureMap, layoutLandscape, type Bar } from '../src/blocks/time-machine/maps/layout';
import { hashQuery, landscapeHref, mapHref } from '../src/blocks/time-machine/maps/links';
import { mountFeatureMap, sliceSentence } from '../src/blocks/time-machine/maps/feature-map';
import { ecosystemSentence, landscapeFeatures, mountLandscape } from '../src/blocks/time-machine/maps/landscape';
import { CATEGORY_TITLES, LAYER_TITLES, TASK_TITLES } from '../src/blocks/time-machine/maps/labels';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { href, localHref, parseRoute } from '../src/core/router';

const f = (id: string) => featureById(id)!;

describe('slice logic', () => {
  it('gives the stage of a feature at a version', () => {
    expect(stageAtVersion(f('statefulset'), 'v1.4')).toBeUndefined();
    expect(stageAtVersion(f('statefulset'), 'v1.5')).toBe('beta');
    expect(stageAtVersion(f('statefulset'), 'v1.8')).toBe('beta');
    expect(stageAtVersion(f('statefulset'), 'v1.9')).toBe('ga');
    expect(stageAtVersion(f('petset'), 'v1.4')).toBe('alpha');
    expect(stageAtVersion(f('petset'), 'v1.5')).toBe('removed');
    expect(existsAt(f('petset'), 'v1.4')).toBe(true);
    expect(existsAt(f('petset'), 'v1.5')).toBe(false);
    expect(stageAtVersion(f('pod-security-policy'), 'v1.21')).toBe('deprecated');
  });

  it('counts the slice per layer, and the layers add up to the total', () => {
    for (const v of ['v0.2', 'v1.0', 'v1.16', 'v1.37']) {
      const s = sliceAt(v);
      const alive = FEATURES.filter((x) => existsAt(x, v)).length;
      const sum = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0);
      expect(sum(s.total), v).toBe(alive);
      expect(LAYERS.reduce((a, l) => a + sum(s.byLayer[l]), 0), v).toBe(alive);
    }
    expect(sliceAt('v1.16').byLayer.workloads.ga).toBeGreaterThan(sliceAt('v1.0').byLayer.workloads.ga);
  });

  it('lists what changed in a version', () => {
    const v15 = changesIn('v1.5');
    expect(v15.find((c) => c.feature.id === 'statefulset')?.kind).toBe('added');
    expect(v15.find((c) => c.feature.id === 'petset')?.kind).toBe('removed');
    expect(changesIn('v1.9').find((c) => c.feature.id === 'deployment')?.kind).toBe('promoted');
    expect(changesIn('v1.21').find((c) => c.feature.id === 'pod-security-policy')?.kind).toBe('deprecated');
    for (const v of VERSIONS) {
      for (const c of changesIn(v.id)) expect(c.feature.stages.some((s) => s.version === v.id && s.stage === c.stage)).toBe(true);
    }
    // Every stage of every feature shows up in exactly one version's list (two stages in one version count once).
    const total = VERSIONS.reduce((a, v) => a + changesIn(v.id).length, 0);
    const expected = FEATURES.reduce((a, x) => a + new Set(x.stages.map((s) => s.version)).size, 0);
    expect(total).toBe(expected);
  });

  it('finds the replacement pairs', () => {
    const pairs = replacements().map((r) => `${r.from.id}>${r.to.id}`);
    expect(pairs).toContain('petset>statefulset');
    expect(pairs).toContain('thirdpartyresource>crd');
    expect(pairs).toContain('pod-security-policy>pod-security-admission');
  });

  it('describes the ecosystem in a year', () => {
    const e18 = ecosystemIn(2018);
    expect(e18.date).toBe('2018-12-31');
    const st = (id: string) => e18.projects.find((p) => p.project.id === id);
    expect(st('prometheus')?.stage).toBe('graduated');
    expect(st('helm')?.stage).toBe('incubating');
    expect(st('cozystack')).toBeUndefined();
    const sum = Object.values(e18.counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(e18.projects.length);
    const now = ecosystemIn(2026);
    expect(now.date).toBe(DATA_DATE);
    expect(yearCutoff(2026)).toBe(DATA_DATE);
    expect(now.projects.length).toBe(PROJECTS.filter((p) => p.started <= DATA_DATE.slice(0, 7)).length);
    expect(ecosystemIn(2012).projects.map((p) => p.project.id)).toContain('mesos');
  });
});

describe('axis', () => {
  it('places versions in equal columns and dates inside their version', () => {
    const a = makeAxis({ colW: 24 });
    expect(a.width).toBe(VERSIONS.length * 24);
    VERSIONS.forEach((v, i) => {
      expect(a.xOfVersion(v.id)).toBe(i * 24);
      expect(a.xOfDate(v.date)).toBeCloseTo(i * 24, 5);
    });
    expect(a.xOfDate('2010-01')).toBe(0);
    expect(a.xOfDate('2030-01')).toBe(a.width);
    expect(a.eras.map((e) => e.era).join('')).toBe('ABCD');
  });

  it('adds a stretch before v0.2 on the landscape', () => {
    const a = makeAxis({ colW: 24, prefixFrom: '2011-01', prefixYearW: 40 });
    expect(a.prefixW).toBeGreaterThan(100);
    expect(a.xOfDate('2011-01')).toBe(0);
    expect(a.xOfDate('2013-03')).toBeGreaterThan(0);
    expect(a.xOfDate('2013-03')).toBeLessThan(a.prefixW);
    expect(a.years[0]).toEqual({ year: 2011, x: 0 });
  });
});

function checkRows<S extends string, T>(bars: Bar<S, T>[], width: number, what: string) {
  for (const b of bars) {
    expect(b.x0, `${what} ${b.id} start`).toBeGreaterThanOrEqual(0);
    expect(b.x1, `${what} ${b.id} end`).toBeLessThanOrEqual(width);
    expect(b.extent[0], `${what} ${b.id} label start`).toBeGreaterThanOrEqual(0);
    expect(b.extent[1], `${what} ${b.id} label end`).toBeLessThanOrEqual(width);
    for (const s of b.segments) {
      expect(s.x0).toBeGreaterThanOrEqual(b.x0);
      expect(s.x1).toBeLessThanOrEqual(b.x1);
      expect(s.x1).toBeGreaterThan(s.x0);
    }
  }
  const rows = new Map<number, Bar<S, T>[]>();
  for (const b of bars) rows.set(b.row, [...(rows.get(b.row) ?? []), b]);
  for (const [row, list] of rows) {
    const sorted = [...list].sort((a, b) => a.extent[0] - b.extent[0]);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].extent[0], `${what} row ${row}: ${sorted[i - 1].id} overlaps ${sorted[i].id}`).toBeGreaterThan(sorted[i - 1].extent[1]);
    }
  }
}

describe('layout', () => {
  for (const lang of ['ru', 'en'] as const) {
    it(`keeps every feature bar inside the axis and apart from its neighbours (${lang})`, () => {
      const axis = makeAxis({ colW: 22 });
      const L = layoutFeatureMap({ features: FEATURES, axis, label: (x) => x.title[lang] });
      expect(L.lanes.map((l) => l.key)).toEqual([...LAYERS]);
      expect(L.lanes.reduce((a, l) => a + l.bars.length, 0)).toBe(FEATURES.length);
      for (const lane of L.lanes) {
        checkRows(lane.bars, axis.width, lane.key);
        for (const b of lane.bars) {
          expect(b.y).toBeGreaterThanOrEqual(lane.y);
          expect(b.y).toBeLessThan(lane.y + lane.h);
        }
      }
      for (let i = 1; i < L.lanes.length; i++) expect(L.lanes[i].y).toBeGreaterThanOrEqual(L.lanes[i - 1].y + L.lanes[i - 1].h);
      expect(L.arcs.length).toBe(replacements().length);
      for (const a of L.arcs) expect(a.d).toMatch(/^M[\d.]+,[\d.]+ C/);
    });
  }

  it('shrinks collapsed lanes and drops their arcs', () => {
    const axis = makeAxis({ colW: 24 });
    const all = layoutFeatureMap({ features: FEATURES, axis, label: (x) => x.title.en });
    const folded = layoutFeatureMap({ features: FEATURES, axis, label: (x) => x.title.en, collapsed: new Set(['workloads']) });
    expect(folded.height).toBeLessThan(all.height);
    expect(folded.arcs.some((a) => a.to.id === 'statefulset')).toBe(false);
    expect(all.arcs.some((a) => a.to.id === 'statefulset' && a.from.id === 'petset')).toBe(true);
  });

  it('cuts a removed feature off at its removal', () => {
    const axis = makeAxis({ colW: 24 });
    const L = layoutFeatureMap({ features: FEATURES, axis, label: (x) => x.title.en });
    const petset = L.lanes.flatMap((l) => l.bars).find((b) => b.id === 'petset')!;
    expect(petset.endX).toBe(axis.xOfVersion('v1.5'));
    expect(petset.segments.map((s) => s.stage)).toEqual(['alpha']);
    const psp = L.lanes.flatMap((l) => l.bars).find((b) => b.id === 'pod-security-policy')!;
    expect(psp.segments.map((s) => s.stage)).toEqual(['beta', 'deprecated']);
  });

  it('lays the landscape out the same way, with the features lane at the bottom', () => {
    const axis = makeAxis({ colW: 24, prefixFrom: '2011-01' });
    const L = layoutLandscape({ projects: PROJECTS, features: landscapeFeatures(), axis, featureLabel: (x) => x.title.ru });
    expect(L.lanes.reduce((a, l) => a + l.bars.length, 0)).toBe(PROJECTS.length);
    for (const lane of L.lanes) checkRows(lane.bars, axis.width, lane.key);
    checkRows(L.featureLane.bars, axis.width, 'features');
    expect(L.featureLane.y).toBeGreaterThan(L.projectsHeight);
    const ids = new Set(L.featureLane.bars.map((b) => b.id));
    for (const id of ['crd', 'csi', 'cri']) expect(ids.has(id)).toBe(true);
    const rook = L.lanes.flatMap((l) => l.bars).find((b) => b.id === 'rook')!;
    expect(rook.segments.map((s) => s.stage)).toEqual(['none', 'sandbox', 'incubating', 'graduated']);
  });

  it('estimates label width from its length', () => {
    expect(estimateLabel('StatefulSet')).toBeGreaterThan(estimateLabel('Job'));
  });
});

describe('links', () => {
  it('builds and reads the map addresses', () => {
    expect(mapHref({ feature: 'crd' })).toBe(localHref('#/time-machine/map?feature=crd'));
    expect(mapHref()).toBe(localHref('#/time-machine/map'));
    expect(landscapeHref({ project: 'rook', year: 2018 })).toBe(localHref('#/time-machine/landscape?project=rook&year=2018'));
    expect(hashQuery(localHref('#/time-machine/map?feature=crd&v=v1.16'))).toEqual({ feature: 'crd', v: 'v1.16' });
    expect(hashQuery(localHref('#/time-machine/map'))).toEqual({});
  });

  it('routes the map addresses to the two pages, next to the version pages', () => {
    expect(parseRoute(localHref('#/time-machine/map?feature=crd&v=v1.16'))).toEqual({ name: 'time-machine', page: 'map' });
    expect(parseRoute(localHref('#/time-machine/landscape?project=rook'))).toEqual({ name: 'time-machine', page: 'landscape' });
    expect(parseRoute(localHref('#/time-machine/v1.5'))).toEqual({ name: 'time-machine', version: 'v1.5' });
    expect(parseRoute(localHref('#/time-machine'))).toEqual({ name: 'time-machine' });
    expect(href({ name: 'time-machine', page: 'map' })).toBe(mapHref());
    expect(href({ name: 'time-machine', page: 'landscape' })).toBe(landscapeHref());
  });
});

describe('cards', () => {
  let host: HTMLElement;
  beforeEach(() => {
    setLang('en');
    host = document.createElement('div');
    document.body.append(host);
  });
  afterEach(() => {
    host.remove();
    setLang('ru');
  });

  const card = () => host.querySelector('.tmm-card') as HTMLElement;
  const hrefs = () => [...card().querySelectorAll('a')].map((a) => a.getAttribute('href')!);

  it('opens a feature card with its stages, sources, replacements and projects', () => {
    const m = mountFeatureMap(host, { feature: 'statefulset', version: 'v1.16', phone: false });
    expect(card().hidden).toBe(false);
    expect(card().querySelector('.tmm-card-title')!.textContent).toBe('StatefulSet');
    const sf = f('statefulset');
    for (const s of sf.stages) {
      expect(hrefs()).toContain(localHref(`#/time-machine/${s.version}`));
      expect(hrefs()).toContain(s.source);
    }
    expect(card().querySelector('[data-feature="petset"]')).not.toBeNull();
    for (const p of sf.projects ?? []) expect(hrefs()).toContain(localHref(`#/time-machine/landscape?project=${p}`));
    // Task names link to the task pages.
    for (const id of sf.tasks ?? []) {
      expect(card().textContent).toContain(TASK_TITLES[id].en);
      expect(hrefs()).toContain(localHref(`#/time-machine/task/${id}`));
    }
    // The replaced feature opens its own card, which links back.
    (card().querySelector('[data-feature="petset"]') as HTMLElement).click();
    expect(card().querySelector('.tmm-card-title')!.textContent).toBe(f('petset').title.en);
    expect(card().querySelector('[data-feature="statefulset"]')).not.toBeNull();
    m.dispose();
  });

  it('links task names when task pages are switched on', () => {
    const m = mountFeatureMap(host, { feature: 'statefulset', taskLinks: true, phone: false });
    for (const id of f('statefulset').tasks ?? []) expect(hrefs()).toContain(localHref(`#/time-machine/task/${id}`));
    m.dispose();
  });

  it('moves the cursor, counts the slice and lists the changes', () => {
    const states: string[] = [];
    const m = mountFeatureMap(host, { version: 'v1.5', phone: false, onState: (s) => states.push(s.version) });
    const changes = host.querySelector('.tmm-changes')!;
    expect(changes.textContent).toContain('What changed in v1.5');
    expect(changes.querySelector('[data-kind="removed"] [data-feature="petset"]')).not.toBeNull();
    expect(host.querySelector('.tmm-slice')!.textContent).toBe(sliceSentence('v1.5'));
    m.setVersion('v1.16');
    expect(states.at(-1)).toBe('v1.16');
    const workloads = host.querySelector('.tmm-lane-label[data-layer="workloads"] .tmm-lane-counts')!;
    expect(workloads.textContent).toContain(`GA ${sliceAt('v1.16').byLayer.workloads.ga}`);
    const petsetBar = host.querySelector('.tmm-bar[data-id="petset"]')!;
    expect(petsetBar.classList.contains('is-off')).toBe(true);
    expect(host.querySelector('.tmm-bar[data-id="statefulset"]')!.classList.contains('is-off')).toBe(false);
    m.dispose();
  });

  it('filters by name and by layer, and collapses lanes', () => {
    const m = mountFeatureMap(host, { phone: false });
    const search = host.querySelector('.tmm-search') as HTMLInputElement;
    search.value = 'statefulset';
    search.dispatchEvent(new Event('input'));
    const found = [...host.querySelectorAll('.tmm-bar')].map((b) => (b as SVGElement).dataset.id);
    expect(found).toContain('statefulset');
    expect(found).toEqual(FEATURES.filter((x) => /statefulset/i.test(`${x.id} ${x.title.ru} ${x.title.en}`)).map((x) => x.id).filter((id) => found.includes(id)));
    expect(found.length).toBe(FEATURES.filter((x) => /statefulset/i.test(`${x.id} ${x.title.ru} ${x.title.en}`)).length);
    search.value = '';
    search.dispatchEvent(new Event('input'));
    const sel = host.querySelector('.tmm-layer-sel') as HTMLSelectElement;
    sel.value = 'security';
    sel.dispatchEvent(new Event('change'));
    const ids = [...host.querySelectorAll('.tmm-bar')].map((b) => (b as SVGElement).dataset.id!);
    expect(ids.length).toBe(FEATURES.filter((x) => x.layer === 'security').length);
    sel.value = '';
    sel.dispatchEvent(new Event('change'));
    (host.querySelector('.tmm-lane-toggle[data-layer="workloads"]') as HTMLElement).click();
    expect(host.querySelector('.tmm-bar[data-id="statefulset"]')).toBeNull();
    expect(host.querySelector('.tmm-histo[data-layer="workloads"]')).not.toBeNull();
    m.dispose();
  });

  it('starts a phone with lanes collapsed except the one in use', () => {
    const m = mountFeatureMap(host, { phone: true, feature: 'network-policy' });
    expect(host.querySelector('.tmm-phone')).not.toBeNull();
    const expanded = [...host.querySelectorAll('.tmm-lane-toggle[aria-expanded="true"]')].map((b) => (b as HTMLElement).dataset.layer);
    expect(expanded).toEqual([f('network-policy').layer]);
    m.dispose();
  });

  it('opens a project card with CNCF stages, features on the map and the project URL', () => {
    const m = mountLandscape(host, { project: 'rook', year: 2019, phone: false });
    const rook = projectById('rook')!;
    expect(card().querySelector('.tmm-card-title')!.textContent).toBe('Rook');
    for (const fid of rook.features ?? []) expect(hrefs()).toContain(localHref(`#/time-machine/map?feature=${fid}`));
    for (const c of rook.cncf) expect(hrefs()).toContain(c.source);
    expect(hrefs()).toContain(rook.url);
    expect(card().textContent).toContain('Incubating');
    // Lines run from Rook to each feature it builds on.
    expect(host.querySelectorAll('.tmm-links .tmm-link-line').length).toBe(rook.features!.length);
    m.dispose();
  });

  it('opens a feature of the bottom lane with the projects that build on it', () => {
    const m = mountLandscape(host, { phone: false });
    (host.querySelector('.tmm-bar[data-kind="feature"][data-id="crd"]') as unknown as { dispatchEvent(e: Event): void }).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(hrefs()).toContain(localHref('#/time-machine/map?feature=crd'));
    const users = PROJECTS.filter((p) => p.features?.includes('crd'));
    expect(card().querySelectorAll('[data-project]').length).toBe(users.length);
    expect(host.querySelectorAll('.tmm-links .tmm-link-line').length).toBe(users.length);
    m.dispose();
  });

  it('shows the ecosystem of the chosen year', () => {
    const states: number[] = [];
    const m = mountLandscape(host, { year: 2016, phone: false, onState: (s) => states.push(s.year) });
    const eco = host.querySelector('.tmm-eco')!;
    expect(eco.textContent).toContain('The ecosystem in 2016');
    expect(eco.querySelector('[data-project="cozystack"]')).toBeNull();
    m.setYear(2024);
    expect(states.at(-1)).toBe(2024);
    expect(host.querySelector('.tmm-eco [data-project="cozystack"]')).not.toBeNull();
    expect(host.querySelector('.tmm-bar[data-id="cozystack"]')!.classList.contains('is-off')).toBe(false);
    m.setYear(2020);
    expect(host.querySelector('.tmm-bar[data-id="cozystack"]')!.classList.contains('is-off')).toBe(true);
    m.dispose();
  });
});

describe('Russian text of the maps', () => {
  it('passes the style linter in labels, sentences and cards', () => {
    setLang('ru');
    const texts: string[] = [
      ...Object.values(LAYER_TITLES).map((b) => b.ru),
      ...Object.values(CATEGORY_TITLES).map((b) => b.ru),
      ...Object.values(TASK_TITLES).map((b) => b.ru),
      ...['v1.0', 'v1.16', 'v1.37'].map(sliceSentence),
      ...[2014, 2018, 2026].map(ecosystemSentence),
    ];
    const host = document.createElement('div');
    document.body.append(host);
    const m = mountFeatureMap(host, { feature: 'statefulset', phone: false });
    for (const p of host.querySelectorAll('p, li, .tmm-legend-item')) texts.push(p.textContent ?? '');
    m.dispose();
    const l = mountLandscape(host, { project: 'rook', phone: false });
    for (const p of host.querySelectorAll('p, li, .tmm-legend-item')) texts.push(p.textContent ?? '');
    l.dispose();
    host.remove();
    const findings = texts.flatMap((s) => lintRuStyle(s).map((x: { sentence: string; rules: string[] }) => `[${x.rules.join(',')}] ${x.sentence}`));
    expect(findings).toEqual([]);
  });
});
