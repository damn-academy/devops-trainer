// The minor versions of Kubernetes the Time Machine covers, v0.2 (the first
// public tag) to v1.37. This is the minimal list the version picker needs;
// the richer file with highlights and their sources (feat/time-machine-data)
// replaces it with the same shape.
//
// Sources: tag dates are the dates of the tags in github.com/kubernetes/kubernetes
// (design/k8s-time-machine/DESIGN.ru.md, "Таблица версий"); the CLI and the
// API versions were read from each tag's tree (cmd/kubecfg, cmd/kubectl,
// cmd/apiserver/apiserver.go and pkg/master/master.go). Links follow the
// rule of the design: docs/ in the tag up to v1.3, the release-1.N branch of
// kubernetes/website for v1.4–v1.32, the v1-NN.docs.kubernetes.io archives
// for v1.33–v1.36 and kubernetes.io for v1.37; release notes are the GitHub
// release of the tag up to v1.1 and CHANGELOG/CHANGELOG-1.N.md from v1.2.

import type { Bi } from '../../../core/i18n';

/** How the harness and the nodes are built for a version (DESIGN.ru.md, "Эпохи обвязки"). */
export type Era = 'A' | 'B' | 'C' | 'D';
export type Cli = 'kubecfg' | 'kubectl';

export interface Highlight {
  text: Bi;
  /** A primary source: the CHANGELOG, a KEP, a release post. */
  source: string;
}

export interface TMVersion {
  /** 'v0.4', 'v1.37': the minor version, the address of its page. */
  id: string;
  /** The git tag the sandbox is built from: 'v0.4', 'v1.5.0'. */
  tag: string;
  /** YYYY-MM-DD of the tag. */
  date: string;
  era: Era;
  /** The command-line tools of the version; the first is the one the sandbox offers first. */
  cli: Cli[];
  /** The versions of the core API the apiserver serves by default. */
  apiVersions: string[];
  highlights: Highlight[];
  links: { docs: string; releaseNotes: string; blog?: string };
}

const GH = 'https://github.com/kubernetes/kubernetes';

/** [id, tag, date] in order. */
const TAGS: [string, string, string][] = [
  ['v0.2', 'v0.2', '2014-09-08'], ['v0.3', 'v0.3', '2014-09-19'], ['v0.4', 'v0.4', '2014-10-15'],
  ['v0.5', 'v0.5', '2014-11-17'], ['v0.6', 'v0.6.0', '2014-12-01'], ['v0.7', 'v0.7.0', '2014-12-15'],
  ['v0.8', 'v0.8.0', '2015-01-07'], ['v0.9', 'v0.9.0', '2015-01-23'], ['v0.10', 'v0.10.0', '2015-02-03'],
  ['v0.11', 'v0.11.0', '2015-02-17'], ['v0.12', 'v0.12.0', '2015-03-02'], ['v0.13', 'v0.13.0', '2015-03-16'],
  ['v0.14', 'v0.14.0', '2015-03-30'], ['v0.15', 'v0.15.0', '2015-04-13'], ['v0.16', 'v0.16.0', '2015-04-28'],
  ['v0.17', 'v0.17.0', '2015-05-11'], ['v0.18', 'v0.18.0', '2015-05-29'], ['v0.19', 'v0.19.0', '2015-06-10'],
  ['v0.20', 'v0.20.0', '2015-06-25'], ['v0.21', 'v0.21.0', '2015-07-07'], ['v1.0', 'v1.0.0', '2015-07-10'],
  ['v1.1', 'v1.1.0', '2015-09-25'], ['v1.2', 'v1.2.0', '2016-03-16'], ['v1.3', 'v1.3.0', '2016-07-01'],
  ['v1.4', 'v1.4.0', '2016-09-26'], ['v1.5', 'v1.5.0', '2016-12-12'], ['v1.6', 'v1.6.0', '2017-03-28'],
  ['v1.7', 'v1.7.0', '2017-06-30'], ['v1.8', 'v1.8.0', '2017-09-28'], ['v1.9', 'v1.9.0', '2017-12-15'],
  ['v1.10', 'v1.10.0', '2018-03-26'], ['v1.11', 'v1.11.0', '2018-06-27'], ['v1.12', 'v1.12.0', '2018-09-27'],
  ['v1.13', 'v1.13.0', '2018-12-03'], ['v1.14', 'v1.14.0', '2019-03-25'], ['v1.15', 'v1.15.0', '2019-06-19'],
  ['v1.16', 'v1.16.0', '2019-09-18'], ['v1.17', 'v1.17.0', '2019-12-07'], ['v1.18', 'v1.18.0', '2020-03-25'],
  ['v1.19', 'v1.19.0', '2020-08-26'], ['v1.20', 'v1.20.0', '2020-12-08'], ['v1.21', 'v1.21.0', '2021-04-08'],
  ['v1.22', 'v1.22.0', '2021-08-04'], ['v1.23', 'v1.23.0', '2021-12-07'], ['v1.24', 'v1.24.0', '2022-05-03'],
  ['v1.25', 'v1.25.0', '2022-08-23'], ['v1.26', 'v1.26.0', '2022-12-08'], ['v1.27', 'v1.27.0', '2023-04-11'],
  ['v1.28', 'v1.28.0', '2023-08-15'], ['v1.29', 'v1.29.0', '2023-12-13'], ['v1.30', 'v1.30.0', '2024-04-17'],
  ['v1.31', 'v1.31.0', '2024-08-13'], ['v1.32', 'v1.32.0', '2024-12-11'], ['v1.33', 'v1.33.0', '2025-04-23'],
  ['v1.34', 'v1.34.0', '2025-08-27'], ['v1.35', 'v1.35.0', '2025-12-17'], ['v1.36', 'v1.36.0', '2026-04-22'],
  ['v1.37', 'v1.37.0', '2026-08-26'],
];

/** [major, minor] of 'v1.5'. */
export function versionNumber(id: string): [number, number] {
  const m = /^v(\d+)\.(\d+)/.exec(id);
  if (!m) throw new Error(`not a version: ${id}`);
  return [Number(m[1]), Number(m[2])];
}

/** Negative when a is older than b. */
export function compareVersions(a: string, b: string): number {
  const [x1, y1] = versionNumber(a);
  const [x2, y2] = versionNumber(b);
  return x1 - x2 || y1 - y2;
}

export function eraOf(id: string): Era {
  if (compareVersions(id, 'v0.4') <= 0) return 'A';
  if (compareVersions(id, 'v0.9') <= 0) return 'B';
  if (compareVersions(id, 'v1.5') <= 0) return 'C';
  return 'D';
}

function cliOf(id: string): Cli[] {
  if (compareVersions(id, 'v0.4') <= 0) return ['kubecfg'];
  // kubectl arrived in v0.5; cmd/kubecfg is still in the v0.10.0 tree and gone in v0.11.0.
  if (compareVersions(id, 'v0.10') <= 0) return ['kubectl', 'kubecfg'];
  return ['kubectl'];
}

function apiVersionsOf(id: string): string[] {
  const at = (v: string) => compareVersions(id, v);
  if (at('v0.2') <= 0) return ['v1beta1'];
  if (at('v0.8') <= 0) return ['v1beta1', 'v1beta2'];
  if (at('v0.15') <= 0) return ['v1beta1', 'v1beta2', 'v1beta3'];
  // v1 is in the tree from v0.16 but switched on by default only from v0.19 (cmd/kube-apiserver/app/server.go).
  if (at('v0.18') <= 0) return ['v1beta1', 'v1beta2', 'v1beta3'];
  if (at('v1.0') <= 0) return ['v1beta3', 'v1'];
  return ['v1'];
}

function linksOf(id: string, tag: string): TMVersion['links'] {
  const [major, minor] = versionNumber(id);
  const v1 = major === 1;
  const docs = !v1 || minor <= 3 ? `${GH}/tree/${tag}/docs`
    : minor <= 32 ? `https://github.com/kubernetes/website/tree/release-1.${minor}`
      : minor <= 36 ? `https://v1-${minor}.docs.kubernetes.io/docs/home/`
        : 'https://kubernetes.io/docs/home/';
  const releaseNotes = !v1 || minor <= 1 ? `${GH}/releases/tag/${tag}` : `${GH}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
  return { docs, releaseNotes };
}

export const VERSIONS: TMVersion[] = TAGS.map(([id, tag, date]) => ({
  id, tag, date, era: eraOf(id), cli: cliOf(id), apiVersions: apiVersionsOf(id), highlights: [], links: linksOf(id, tag),
}));

export function versionById(id: string): TMVersion | undefined {
  return VERSIONS.find((v) => v.id === id);
}
