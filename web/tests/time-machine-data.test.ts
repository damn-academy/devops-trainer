// Kubernetes Time Machine data: versions, features, projects and task stops
// hold together. Every stage cites a source and sits on a known minor version
// in the order alpha ≤ beta ≤ ga ≤ deprecated ≤ removed; ids are unique; every
// cross-reference (replaces, tasks, projects, features) resolves; every
// bilingual string has both languages; the Russian text passes the heuristic
// style linter of STYLE-RU.md.

import { describe, expect, it } from 'vitest';
import type { Bi } from '../src/core/i18n';
import { SERVED_APIS, VERSIONS, compareVersions, servedApiVersions, versionById } from '../src/blocks/time-machine/data/versions';
import { FEATURES, LAYERS, STAGES, featureById, stageAt } from '../src/blocks/time-machine/data/features';
import { PROJECTS, projectById } from '../src/blocks/time-machine/data/landscape';
import { TASK_IDS, TASK_STOPS } from '../src/blocks/time-machine/data/tasks-stops';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

const TASKS = new Set<string>(TASK_IDS);
const isUrl = (s: string) => /^https:\/\/\S+$/.test(s);
const versionIdx = (id: string) => VERSIONS.findIndex((v) => v.id === id);

/** Every Bi reachable from a value, with a path for the failure message. */
function collectBi(value: unknown, path: string, out: { path: string; bi: Bi }[]) {
  if (!value || typeof value !== 'object') return;
  const o = value as Record<string, unknown>;
  if ('ru' in o && 'en' in o && Object.keys(o).length === 2) {
    out.push({ path, bi: o as unknown as Bi });
    return;
  }
  for (const [k, v] of Object.entries(o)) collectBi(v, `${path}.${k}`, out);
}

const ALL_BI: { path: string; bi: Bi }[] = [];
collectBi(VERSIONS, 'versions', ALL_BI);
collectBi(FEATURES, 'features', ALL_BI);
collectBi(PROJECTS, 'projects', ALL_BI);
collectBi(TASK_STOPS, 'tasks', ALL_BI);

function expectUnique(ids: string[], what: string) {
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  expect(dup, `duplicate ${what} ids`).toEqual([]);
}

describe('versions', () => {
  it('lists the 59 minor versions v0.2…v0.21 and v1.0…v1.38 in order', () => {
    expect(VERSIONS).toHaveLength(59);
    expect(VERSIONS[0].id).toBe('v0.2');
    expect(VERSIONS[19].id).toBe('v0.21');
    expect(VERSIONS[20].id).toBe('v1.0');
    expect(VERSIONS[57].id).toBe('v1.37');
    expect(VERSIONS[58].id).toBe('v1.38');
    expectUnique(VERSIONS.map((v) => v.id), 'version');
    for (let i = 1; i < VERSIONS.length; i++) {
      expect(compareVersions(VERSIONS[i - 1].id, VERSIONS[i].id)).toBeLessThan(0);
      expect(VERSIONS[i - 1].date <= VERSIONS[i].date, `${VERSIONS[i].id} date`).toBe(true);
    }
  });

  it('gives every version a date, an era, 2–4 sourced highlights and links', () => {
    for (const v of VERSIONS) {
      expect(v.date, v.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['A', 'B', 'C', 'D']).toContain(v.era);
      expect(v.highlights.length, v.id).toBeGreaterThanOrEqual(2);
      expect(v.highlights.length, v.id).toBeLessThanOrEqual(4);
      for (const h of v.highlights) expect(isUrl(h.source), `${v.id} highlight source`).toBe(true);
      expect(isUrl(v.links.docs), `${v.id} docs`).toBe(true);
      expect(isUrl(v.links.releaseNotes), `${v.id} release notes`).toBe(true);
      expect(isUrl(v.links.tag), `${v.id} tag`).toBe(true);
      if (v.links.blog) expect(isUrl(v.links.blog), `${v.id} blog`).toBe(true);
      if (!v.eraVerified) expect(v.eraNote, `${v.id} needs a note on its unverified era`).toBeDefined();
    }
  });

  it('keeps eras in order and served API versions on known minors', () => {
    const eras = VERSIONS.map((v) => v.era).join('');
    expect(eras).toMatch(/^A+B+C+D+$/);
    for (const api of SERVED_APIS) {
      expect(versionById(api.from), `${api.apiVersion} from`).toBeDefined();
      if (api.removed) {
        expect(versionById(api.removed), `${api.apiVersion} removed`).toBeDefined();
        expect(compareVersions(api.from, api.removed)).toBeLessThan(0);
      }
      for (const s of api.sources) expect(isUrl(s)).toBe(true);
    }
    expect(servedApiVersions('v1.9')).toContain('apps/v1');
    expect(servedApiVersions('v1.21')).toContain('extensions/v1beta1');
    expect(servedApiVersions('v1.22')).not.toContain('extensions/v1beta1');
    expect(servedApiVersions('v0.18')).toContain('v1beta1');
    expect(servedApiVersions('v0.19')).not.toContain('v1beta1');
  });
});

describe('features', () => {
  it('has at least 90 features on all eight layers with unique ids', () => {
    expect(FEATURES.length).toBeGreaterThanOrEqual(90);
    expectUnique(FEATURES.map((f) => f.id), 'feature');
    for (const layer of LAYERS) expect(FEATURES.some((f) => f.layer === layer), layer).toBe(true);
  });

  it('cites a source for every stage, on a known version, in stage and version order', () => {
    for (const f of FEATURES) {
      expect(f.stages.length, f.id).toBeGreaterThan(0);
      let prev = -1;
      let prevStage = -1;
      for (const s of f.stages) {
        expect(isUrl(s.source), `${f.id} ${s.stage} source`).toBe(true);
        const idx = versionIdx(s.version);
        expect(idx, `${f.id} ${s.stage} version ${s.version}`).toBeGreaterThanOrEqual(0);
        expect(idx, `${f.id} ${s.stage} goes back in time`).toBeGreaterThanOrEqual(prev);
        const st = STAGES.indexOf(s.stage);
        expect(st, `${f.id} stage order`).toBeGreaterThan(prevStage);
        prev = idx;
        prevStage = st;
      }
      if (f.kep) expect(isUrl(f.kep), `${f.id} kep`).toBe(true);
    }
  });

  it('resolves replaces, tasks and projects', () => {
    for (const f of FEATURES) {
      for (const r of f.replaces ?? []) expect(featureById(r), `${f.id} replaces ${r}`).toBeDefined();
      for (const t of f.tasks ?? []) expect(TASKS.has(t), `${f.id} task ${t}`).toBe(true);
      for (const p of f.projects ?? []) expect(projectById(p), `${f.id} project ${p}`).toBeDefined();
    }
  });

  it('reports the stage at a version', () => {
    const deployment = featureById('deployment')!;
    expect(stageAt(deployment, versionIdx, 'v1.0')).toBeUndefined();
    expect(stageAt(deployment, versionIdx, 'v1.2')).toBe('beta');
    expect(stageAt(deployment, versionIdx, 'v1.30')).toBe('ga');
    expect(stageAt(featureById('pod-security-policy')!, versionIdx, 'v1.25')).toBe('removed');
  });
});

describe('landscape', () => {
  it('has the design projects with unique ids, dates and sources', () => {
    expect(PROJECTS.length).toBeGreaterThanOrEqual(33);
    expectUnique(PROJECTS.map((p) => p.id), 'project');
    for (const id of ['helm', 'prometheus', 'istio', 'argo', 'flux', 'cilium', 'kubevirt', 'crossplane', 'cozystack']) {
      expect(projectById(id), id).toBeDefined();
    }
    for (const p of PROJECTS) {
      expect(p.started, p.id).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      expect(isUrl(p.url), `${p.id} url`).toBe(true);
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      for (const s of p.sources) expect(isUrl(s), `${p.id} source ${s}`).toBe(true);
      let prev = '';
      for (const c of p.cncf) {
        expect(c.date, `${p.id} ${c.stage}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(isUrl(c.source), `${p.id} ${c.stage} source`).toBe(true);
        expect(c.date >= prev, `${p.id} CNCF stages in date order`).toBe(true);
        prev = c.date;
      }
    }
  });

  it('describes Cozystack as a platform for building clouds in the CNCF Sandbox', () => {
    const cozy = projectById('cozystack')!;
    expect(cozy.cncf.map((c) => c.stage)).toContain('sandbox');
    expect(cozy.added.ru).toMatch(/[Пп]латформа для построения облаков/);
    expect(cozy.added.en).toMatch(/platform for building clouds/);
  });

  it('resolves features and tasks', () => {
    for (const p of PROJECTS) {
      for (const f of p.features ?? []) expect(featureById(f), `${p.id} feature ${f}`).toBeDefined();
      for (const t of p.tasks ?? []) expect(TASKS.has(t), `${p.id} task ${t}`).toBe(true);
    }
  });
});

describe('task stops', () => {
  it('covers the ten tasks with sourced stops on known versions in time order', () => {
    expect(TASK_STOPS.map((t) => t.id).sort()).toEqual([...TASK_IDS].sort());
    for (const t of TASK_STOPS) {
      expect(t.stops.length, t.id).toBeGreaterThanOrEqual(3);
      let prev = -1;
      for (const s of t.stops) {
        const idx = versionIdx(s.version);
        expect(idx, `${t.id} ${s.version}`).toBeGreaterThanOrEqual(0);
        expect(idx, `${t.id} ${s.version} order`).toBeGreaterThan(prev);
        prev = idx;
        expect(isUrl(s.source), `${t.id} ${s.version} source`).toBe(true);
        expect(s.api || s.command || s.features.length > 0, `${t.id} ${s.version} names nothing`).toBeTruthy();
        for (const f of s.features) expect(featureById(f), `${t.id} ${s.version} feature ${f}`).toBeDefined();
      }
    }
  });

  it('agrees with the feature map on the key stops', () => {
    const at = (task: string, v: string) => TASK_STOPS.find((t) => t.id === task)!.stops.find((s) => s.version === v);
    expect(at('replicas', 'v1.9')?.api).toEqual({ kind: 'Deployment', apiVersion: 'apps/v1' });
    expect(at('extend', 'v1.16')?.api?.apiVersion).toBe('apiextensions.k8s.io/v1');
    expect(stageAt(featureById('crd')!, versionIdx, 'v1.16')).toBe('ga');
    expect(stageAt(featureById('pod-security-admission')!, versionIdx, 'v1.25')).toBe('ga');
  });
});

describe('bilingual strings', () => {
  it('found the strings to check', () => {
    expect(ALL_BI.length).toBeGreaterThan(500);
  });

  it('has both languages in every string', () => {
    for (const { path, bi } of ALL_BI) {
      expect(bi.ru.trim(), `${path}.ru`).not.toBe('');
      expect(bi.en.trim(), `${path}.en`).not.toBe('');
      // Proper names (ThirdPartyResource, CoreDNS) are the same in both languages.
      if (bi.ru !== bi.en) expect(/[а-яё]/i.test(bi.ru), `${path}.ru is not Russian`).toBe(true);
      expect(/[а-яё]/i.test(bi.en), `${path}.en has Cyrillic`).toBe(false);
    }
  });

  it('passes the Russian style linter', () => {
    const findings = ALL_BI.flatMap(({ path, bi }) => lintRuStyle(bi.ru).map((f: { sentence: string; rules: string[] }) => `${path}: [${f.rules.join(',')}] ${f.sentence}`));
    expect(findings).toEqual([]);
  });
});
