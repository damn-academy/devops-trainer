// The status the Cozystack package operator (internal/operator,
// package_reconciler.go and packagesource_reconciler.go) writes on the
// platform's PackageSources and Packages. The tab applies those objects from
// the bundle and has no operator, so the status is written once at boot, the
// way transcript 01 shows it on a healthy 1.8.0 platform: a PackageSource
// lists its variants and generates one artifact per component of every
// variant; a Package generates one HelmRelease per installed component
// (one with `install`) of its variant.

import type { Kube, Obj } from './client';

const condition = (message: string) => ({
  type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message, lastTransitionTime: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
});

const SOURCES = '/apis/cozystack.io/v1alpha1/packagesources';
const PACKAGES = '/apis/cozystack.io/v1alpha1/packages';

/** The status of a PackageSource: its variant names and the artifacts of all variants. */
export function sourceStatus(src: Obj): Obj {
  const variants: Obj[] = src.spec?.variants ?? [];
  const artifacts = variants.reduce((n, v) => n + (v.components ?? []).length, 0);
  return { variants: variants.map((v) => v.name).join(','), conditions: [condition(`reconciliation succeeded, generated ${artifacts} artifact(s)`)] };
}

/** The status of a Package: the HelmReleases of its variant's installed components. */
export function packageStatus(pkg: Obj, src: Obj | undefined): Obj {
  const variant = (src?.spec?.variants ?? []).find((v: Obj) => v.name === (pkg.spec?.variant ?? 'default'));
  // The platform Package has no PackageSource among the platform's own; it renders one release (transcript 01).
  const releases = variant ? (variant.components ?? []).filter((c: Obj) => c.install).length : 1;
  return { conditions: [condition(`reconciliation succeeded, generated ${releases} helmrelease(s)`)] };
}

export async function packageStatuses(client: Kube): Promise<void> {
  const [sources, packages] = await Promise.all([client.get(SOURCES), client.get(PACKAGES)]);
  const byName = new Map<string, Obj>((sources.items ?? []).map((s: Obj) => [s.metadata.name, s]));
  for (const s of sources.items ?? []) await client.merge(`${SOURCES}/${s.metadata.name}/status`, { status: sourceStatus(s) });
  for (const p of packages.items ?? []) await client.merge(`${PACKAGES}/${p.metadata.name}/status`, { status: packageStatus(p, byName.get(p.metadata.name)) });
}
