// Pure logic of the two maps: the stage of a feature at a version, the slice
// of the map at a version (counts per layer), what changed in a version, which
// features replaced which, and the cloud native ecosystem in a given year.

import { VERSIONS } from '../data/versions';
import { FEATURES, LAYERS, featureById, type Feature, type Layer, type Stage } from '../data/features';
import { PROJECTS, type CncfStage, type Project } from '../data/landscape';
import { DATA_DATE } from './axis';

const INDEX = new Map(VERSIONS.map((v, i) => [v.id, i]));

export function vIndex(id: string): number {
  const i = INDEX.get(id);
  if (i === undefined) throw new Error(`unknown version ${id}`);
  return i;
}

/** The stage a feature is in at a version, or undefined before its first stage. */
export function stageAtVersion(f: Feature, version: string): Stage | undefined {
  const at = vIndex(version);
  let cur: Stage | undefined;
  for (const s of f.stages) if (vIndex(s.version) <= at) cur = s.stage;
  return cur;
}

/** True when the feature can be used in that version: it has a stage and is not removed. */
export function existsAt(f: Feature, version: string): boolean {
  const s = stageAtVersion(f, version);
  return s !== undefined && s !== 'removed';
}

export type LiveStage = Exclude<Stage, 'removed'>;
export type StageCounts = Record<LiveStage, number>;

const zero = (): StageCounts => ({ alpha: 0, beta: 0, ga: 0, deprecated: 0 });

export interface Slice {
  version: string;
  total: StageCounts;
  byLayer: Record<Layer, StageCounts>;
}

/** How many features of each layer were in each stage at a version. */
export function sliceAt(version: string, features: Feature[] = FEATURES): Slice {
  const byLayer = Object.fromEntries(LAYERS.map((l) => [l, zero()])) as Record<Layer, StageCounts>;
  const total = zero();
  for (const f of features) {
    const s = stageAtVersion(f, version);
    if (!s || s === 'removed') continue;
    byLayer[f.layer][s]++;
    total[s]++;
  }
  return { version, total, byLayer };
}

export type ChangeKind = 'added' | 'promoted' | 'deprecated' | 'removed';

export interface Change {
  kind: ChangeKind;
  feature: Feature;
  stage: Stage;
  source: string;
}

export const CHANGE_ORDER: ChangeKind[] = ['added', 'promoted', 'deprecated', 'removed'];

/**
 * What happened to features in one version: features that appeared (their
 * first stage, whatever it is), moved to beta or GA, were deprecated or removed.
 */
export function changesIn(version: string, features: Feature[] = FEATURES): Change[] {
  const out: Change[] = [];
  for (const f of features) {
    f.stages.forEach((s, i) => {
      if (s.version !== version) return;
      // Two stages in the same version (beta and GA in v1.0): keep the later one, as the feature ends the version there.
      const next = f.stages[i + 1];
      if (next && next.version === version) return;
      const firstHere = f.stages[0].version === version;
      const kind: ChangeKind = s.stage === 'removed' ? 'removed' : s.stage === 'deprecated' ? 'deprecated' : firstHere ? 'added' : 'promoted';
      out.push({ kind, feature: f, stage: s.stage, source: s.source });
    });
  }
  return out.sort((a, b) => CHANGE_ORDER.indexOf(a.kind) - CHANGE_ORDER.indexOf(b.kind));
}

/** Features that list this one in `replaces`. */
export function replacedBy(id: string, features: Feature[] = FEATURES): Feature[] {
  return features.filter((f) => f.replaces?.includes(id));
}

export interface Replacement {
  from: Feature;
  to: Feature;
}

/** Every replaced → replacing pair whose both ends are in the list. */
export function replacements(features: Feature[] = FEATURES): Replacement[] {
  const ids = new Set(features.map((f) => f.id));
  const out: Replacement[] = [];
  for (const to of features) for (const r of to.replaces ?? []) {
    const from = featureById(r);
    if (from && ids.has(r)) out.push({ from, to });
  }
  return out;
}

/** Projects that list the feature among the Kubernetes features they build on. */
export function projectsUsing(featureId: string): Project[] {
  return PROJECTS.filter((p) => p.features?.includes(featureId));
}

/** The date the landscape reads "in <year>" as: 31 December, or the data date for the current year. */
export function yearCutoff(year: number): string {
  const end = `${year}-12-31`;
  return end > DATA_DATE ? DATA_DATE : end;
}

/** A project's CNCF stage on a date, undefined when it was not (yet) in CNCF. */
export function cncfStageOn(p: Project, date: string): CncfStage | undefined {
  let cur: CncfStage | undefined;
  for (const s of p.cncf) if (s.date <= date) cur = s.stage;
  return cur;
}

export interface Ecosystem {
  year: number;
  date: string;
  projects: { project: Project; stage?: CncfStage }[];
  counts: Record<CncfStage | 'none', number>;
}

/** Which projects existed in a year and at which CNCF stage they were by its end. */
export function ecosystemIn(year: number, projects: Project[] = PROJECTS): Ecosystem {
  const date = yearCutoff(year);
  const counts: Ecosystem['counts'] = { sandbox: 0, incubating: 0, graduated: 0, archived: 0, none: 0 };
  const list: Ecosystem['projects'] = [];
  for (const p of projects) {
    if (p.started > date.slice(0, 7)) continue;
    const stage = cncfStageOn(p, date);
    counts[stage ?? 'none']++;
    list.push(stage ? { project: p, stage } : { project: p });
  }
  return { year, date, projects: list, counts };
}

/** First year any project of the landscape started. */
export function firstProjectYear(projects: Project[] = PROJECTS): number {
  return Math.min(...projects.map((p) => Number(p.started.slice(0, 4))));
}

/** A case- and language-insensitive match on title (both languages) and id. */
export function matchesQuery(f: Feature, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [f.id, f.title.ru, f.title.en].some((x) => x.toLowerCase().includes(s));
}
