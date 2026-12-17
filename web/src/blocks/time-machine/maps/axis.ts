// The time axis both maps share. Every minor version gets a column of the
// same width, so the eleven months of v0.x releases are as readable as the
// four-month cadence of v1.x; a calendar date falls inside the column of the
// version that was current that day, at its share of the way to the next
// version. The landscape adds a compressed stretch on the left for projects
// that started before Kubernetes (Mesos, Docker, Prometheus, etcd).

import { VERSIONS, type Era } from '../data/versions';

/** The day the data was gathered: the landscape's "now". */
export const DATA_DATE = '2026-12-13';
/** The right end of the axis: after v1.38, up to the end of 2026. */
export const AXIS_END_DATE = '2027-01-01';

export interface AxisOptions {
  /** Width of one version column, CSS pixels. */
  colW: number;
  /** Start of the stretch before v0.2, 'YYYY-MM'; none on the functionality map. */
  prefixFrom?: string;
  /** Width of one year in that stretch. */
  prefixYearW?: number;
}

export interface Axis {
  colW: number;
  /** Width of the stretch before v0.2 (0 when there is none). */
  prefixW: number;
  /** Total width. */
  width: number;
  /** Left edge of a version's column, by index in VERSIONS. */
  xOfIndex(i: number): number;
  /** Left edge of a version's column, by id ('v1.16'). */
  xOfVersion(id: string): number;
  /** Position of a date 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD'. */
  xOfDate(iso: string): number;
  /** Index of the version column under x, clamped to the axis. */
  indexAtX(x: number): number;
  /** Year starts that fall on the axis. */
  years: { year: number; x: number }[];
  /** Era bands over the version columns. */
  eras: { era: Era; x0: number; x1: number; from: string; to: string }[];
}

const DAY = 86_400_000;

function toTime(iso: string): number {
  const [y, m = '01', d = '01'] = iso.split('-');
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}

export function makeAxis(opts: AxisOptions): Axis {
  const { colW } = opts;
  const first = toTime(VERSIONS[0].date);
  const prefixStart = opts.prefixFrom ? toTime(opts.prefixFrom) : first;
  const yearW = opts.prefixYearW ?? 40;
  const prefixW = opts.prefixFrom ? Math.round(((first - prefixStart) / (365.25 * DAY)) * yearW) : 0;
  const starts = VERSIONS.map((v) => toTime(v.date));
  starts.push(toTime(AXIS_END_DATE));
  const n = VERSIONS.length;
  const width = prefixW + n * colW;
  const xOfIndex = (i: number) => prefixW + Math.max(0, Math.min(n, i)) * colW;
  const index = new Map(VERSIONS.map((v, i) => [v.id, i]));
  const xOfVersion = (id: string) => {
    const i = index.get(id);
    if (i === undefined) throw new Error(`unknown version ${id}`);
    return xOfIndex(i);
  };
  const xOfDate = (iso: string) => {
    const t = toTime(iso);
    if (t < first) {
      if (!prefixW) return 0;
      return Math.max(0, ((t - prefixStart) / (first - prefixStart)) * prefixW);
    }
    if (t >= starts[n]) return width;
    let i = 0;
    while (i < n - 1 && starts[i + 1] <= t) i++;
    return xOfIndex(i) + ((t - starts[i]) / (starts[i + 1] - starts[i])) * colW;
  };
  const indexAtX = (x: number) => Math.max(0, Math.min(n - 1, Math.floor((x - prefixW) / colW)));
  const years: Axis['years'] = [];
  // The first year starts at the left edge even when its January is off the axis.
  for (let y = new Date(prefixStart).getUTCFullYear(); y <= 2026; y++) years.push({ year: y, x: xOfDate(String(y)) });
  const eras: Axis['eras'] = [];
  VERSIONS.forEach((v, i) => {
    const last = eras[eras.length - 1];
    if (last && last.era === v.era) {
      last.x1 = xOfIndex(i + 1);
      last.to = v.id;
    } else eras.push({ era: v.era, x0: xOfIndex(i), x1: xOfIndex(i + 1), from: v.id, to: v.id });
  });
  return { colW, prefixW, width, xOfIndex, xOfVersion, xOfDate, indexAtX, years, eras };
}
