// Pure logic of the version comparison on the functionality map: which
// versions the address picks, the stage of every feature in each picked
// version, how a feature changed between neighbouring picked versions, the
// counts per layer and the replacements (PetSet → StatefulSet) that happened
// between the picked versions. The view (compare-view.ts) only draws this.

import { VERSIONS } from '../data/versions';
import { FEATURES, LAYERS, featureById, type Feature, type Layer, type Stage } from '../data/features';
import { replacements, stageAtVersion, vIndex } from './slice';
import { localHref } from '../../../core/router';

/** A feature's state in one version: one of its stages, or absent before its first stage. */
export type Cell = Stage | 'absent';

/** What happened to a feature between two neighbouring picked versions. */
export type Transition = 'appeared' | 'matured' | 'deprecated' | 'removed' | 'restored' | 'passed';

/** 'passed': the feature appeared and was removed between two picked versions (absent → removed). */
export const TRANSITIONS: readonly Transition[] = ['appeared', 'matured', 'deprecated', 'removed', 'restored', 'passed'];

/** The kinds counted per layer: appeared, matured (to beta or GA), deprecated, removed. */
export type CountKind = Exclude<Transition, 'restored' | 'passed'>;
export const COUNT_KINDS: readonly CountKind[] = ['appeared', 'matured', 'deprecated', 'removed'];

export const FIRST = VERSIONS[0].id;
export const LATEST = VERSIONS[VERSIONS.length - 1].id;
/** What the comparison shows when the address picks fewer than two known versions. */
export const DEFAULT_PICK: readonly string[] = [FIRST, LATEST];

/** True when the feature can be used in that state. */
export const isLive = (c: Cell): boolean => c !== 'absent' && c !== 'removed';

const RANK: Record<Cell, number> = { absent: 0, removed: 0, alpha: 1, beta: 2, ga: 3, deprecated: 3 };

/** The feature's state at a version: its stage, or 'absent' before the first one. */
export function cellAt(f: Feature, version: string): Cell {
  return stageAtVersion(f, version) ?? 'absent';
}

/** The change from state a (earlier version) to state b (later version), or undefined when nothing changed. */
export function transition(a: Cell, b: Cell): Transition | undefined {
  if (a === b) return undefined;
  if (!isLive(a) && isLive(b)) return a === 'removed' ? 'restored' : 'appeared';
  if (isLive(a) && !isLive(b)) return 'removed';
  if (a === 'absent' && b === 'removed') return 'passed'; // it came and went between the two
  if (!isLive(a) && !isLive(b)) return undefined;
  if (b === 'deprecated') return 'deprecated';
  if (a === 'deprecated') return 'restored'; // a deprecation withdrawn
  return RANK[b] > RANK[a] ? 'matured' : undefined;
}

/**
 * '0.2', 'v1.36', 'V1.36.3', '1.36.0' → 'v0.2', 'v1.36'; undefined when no
 * minor version of the list matches.
 */
export function normalizeVersion(raw: string): string | undefined {
  const m = /^\s*v?(\d+)\.(\d+)(?:\.\d+)?\s*$/i.exec(raw);
  if (!m) return undefined;
  const id = `v${Number(m[1])}.${Number(m[2])}`;
  return VERSIONS.some((v) => v.id === id) ? id : undefined;
}

/** Known versions, without repeats, oldest first. */
export function sortVersions(ids: Iterable<string>): string[] {
  const known = new Set<string>();
  for (const id of ids) {
    const n = normalizeVersion(id);
    if (n) known.add(n);
  }
  return [...known].sort((a, b) => vIndex(a) - vIndex(b));
}

/**
 * The picked versions from the `v` parameter of the address
 * ('v0.2,v1.36'). Unknown entries are dropped; one known version is paired
 * with the latest (or, when it is the latest, with the first); none gives the
 * default pair, the first and the latest version.
 */
export function parsePick(param: string | undefined): string[] {
  const list = sortVersions((param ?? '').split(/[,\s]+/).filter(Boolean));
  if (list.length >= 2) return list;
  if (list.length === 1) return sortVersions([list[0], list[0] === LATEST ? FIRST : LATEST]);
  return [...DEFAULT_PICK];
}

export interface CompareState {
  versions: string[];
  /** Show only the features whose state differs between the picked versions. */
  diffOnly: boolean;
  /** Feature whose card is open. */
  feature?: string;
}

/** The state of the comparison from the query of its address. */
export function parseCompareQuery(q: Record<string, string>): CompareState {
  const feature = q.feature && featureById(q.feature) ? q.feature : undefined;
  return { versions: parsePick(q.v), diffOnly: q.diff === '1', ...(feature ? { feature } : {}) };
}

/** '/ru/time-machine/compare?v=v0.2,v1.36&diff=1'. Commas stay readable in a shared link. */
export function compareHref(state: { versions: readonly string[]; diffOnly?: boolean; feature?: string }): string {
  const parts = [`v=${sortVersions(state.versions).join(',')}`];
  if (state.diffOnly) parts.push('diff=1');
  if (state.feature) parts.push(`feature=${encodeURIComponent(state.feature)}`);
  return localHref(`#/time-machine/compare?${parts.join('&')}`);
}

export interface Row {
  feature: Feature;
  /** State in each picked version, in the order of the picked versions. */
  cells: Cell[];
  /** transitions[i] is the change from version i to version i + 1. */
  transitions: (Transition | undefined)[];
  /** The state is not the same in every picked version. */
  differs: boolean;
  /** Every kind of change the feature went through between the picked versions. */
  kinds: Set<Transition>;
}

/** One row per feature: its state in every picked version and how it changed. */
export function compareRow(f: Feature, versions: readonly string[]): Row {
  const cells = versions.map((v) => cellAt(f, v));
  const transitions = cells.slice(1).map((c, i) => transition(cells[i], c));
  const kinds = new Set(transitions.filter((x): x is Transition => !!x));
  // A feature that came and went between two picked versions both appeared and was removed.
  if (kinds.has('passed')) { kinds.add('appeared'); kinds.add('removed'); }
  // absent → removed (the feature came and went between two picked versions) differs too.
  const differs = cells.some((c) => c !== cells[0]);
  return { feature: f, cells, transitions, differs, kinds };
}

export type KindCounts = Record<CountKind, number>;
const zero = (): KindCounts => ({ appeared: 0, matured: 0, deprecated: 0, removed: 0 });

export interface LayerCompare {
  layer: Layer;
  rows: Row[];
  /** Features of the layer that went through each kind of change. */
  counts: KindCounts;
  /** Rows whose state differs. */
  differing: number;
}

export interface Comparison {
  versions: string[];
  layers: LayerCompare[];
  counts: KindCounts;
  differing: number;
  /** Features that appeared and were removed between two neighbouring picked versions. */
  passed: number;
  /** Features present (in any state but absent) in at least one picked version. */
  shown: number;
}

/**
 * The comparison of the picked versions, layer by layer. A feature counts
 * once per kind of change, however many neighbouring pairs it changed in.
 * Rows are ordered by the version of their first stage, like the bars of the map.
 */
export function buildComparison(versions: readonly string[], features: readonly Feature[] = FEATURES): Comparison {
  const vs = sortVersions(versions);
  const total = zero();
  let differing = 0;
  let shown = 0;
  let passed = 0;
  const layers = LAYERS.map((layer) => {
    const rows = features
      .filter((f) => f.layer === layer)
      .map((f) => compareRow(f, vs))
      // A feature that existed in none of the picked versions and changed in none of them stays out.
      .filter((r) => r.differs || r.cells.some(isLive))
      .sort((a, b) => vIndex(a.feature.stages[0].version) - vIndex(b.feature.stages[0].version) || a.feature.id.localeCompare(b.feature.id));
    const counts = zero();
    for (const r of rows) for (const k of COUNT_KINDS) if (r.kinds.has(k)) counts[k]++;
    for (const k of COUNT_KINDS) total[k] += counts[k];
    const d = rows.filter((r) => r.differs).length;
    differing += d;
    shown += rows.length;
    passed += rows.filter((r) => r.kinds.has('passed')).length;
    return { layer, rows, counts, differing: d };
  });
  return { versions: vs, layers, counts: total, differing, shown, passed };
}

export interface ReplacementSwap {
  from: Feature;
  to: Feature;
  /** Latest picked version where the old feature works and the new one does not yet. */
  before: string;
  /** Earliest picked version after `before` where the new feature works. */
  after: string;
}

/**
 * Replacements that happened between the picked versions: in a later picked
 * version the new feature works while the old one is deprecated or removed,
 * and the old one was in another state in an earlier picked version (working,
 * or not there yet because it came and went in between). With v1.4 and
 * v1.30: PetSet → StatefulSet, ThirdPartyResource → CustomResourceDefinition,
 * PodSecurityPolicy → Pod Security Admission; with v0.2 and v1.36 the same
 * pairs, although PetSet lived and died between the two.
 */
export function replacementsBetween(versions: readonly string[], features: readonly Feature[] = FEATURES): ReplacementSwap[] {
  const vs = sortVersions(versions);
  const out: ReplacementSwap[] = [];
  for (const { from, to } of replacements([...features])) {
    let found: ReplacementSwap | undefined;
    for (let j = 1; j < vs.length && !found; j++) {
      const fj = cellAt(from, vs[j]);
      if (!isLive(cellAt(to, vs[j])) || (fj !== 'removed' && fj !== 'deprecated')) continue;
      for (let i = j - 1; i >= 0; i--) {
        if (cellAt(from, vs[i]) !== fj) {
          found = { from, to, before: vs[i], after: vs[j] };
          break;
        }
      }
    }
    if (found) out.push(found);
  }
  return out.sort((a, b) => vIndex(a.after) - vIndex(b.after) || a.to.id.localeCompare(b.to.id));
}

/** Quick picks over the version list. */
export interface QuickPick {
  id: 'first-latest' | 'v1-latest' | 'eras' | 'last-year';
  versions: string[];
}

export function quickPicks(): QuickPick[] {
  const eraFirsts: string[] = [];
  let era = '';
  for (const v of VERSIONS) if (v.era !== era) { era = v.era; eraFirsts.push(v.id); }
  return [
    { id: 'first-latest', versions: [FIRST, LATEST] },
    { id: 'v1-latest', versions: ['v1.0', LATEST] },
    { id: 'eras', versions: sortVersions([...eraFirsts, LATEST]) },
    { id: 'last-year', versions: VERSIONS.slice(-4).map((v) => v.id) },
  ];
}
