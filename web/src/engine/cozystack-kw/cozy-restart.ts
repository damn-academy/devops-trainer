// cozystack-controller's ApplicationDefinition controller
// (internal/controller/applicationdefinition_controller.go, v1.8.0):
// cozystack-api reads the ApplicationDefinitions once, at start, so when
// they change the controller waits five quiet seconds (Debounce), hashes the
// definitions (name, spec and the release.cozystack.io/* annotations) and,
// when the hash differs from the annotation cozystack.io/config-hash of the
// cozystack-api Deployment's pod template, writes the new hash there, which
// rolls the Deployment. In the tab cozystack-api is the program in
// cozy.wasm, so the roll is a restart of that program (platform.ts
// restartCozy); the annotation is written too where the Deployment exists.
// This is how a kind leaves apps.cozystack.io after its Package is deleted
// and comes back after the Package is created again (goldens/1.8.0/
// stand-c2-2026-12-24/07-bundles-disable-enable.txt).

import { apiPath, type Kube, type Obj } from './client';

const DEFS = '/apis/cozystack.io/v1alpha1/applicationdefinitions';
export const DEBOUNCE_MS = 5000;

/** computeConfigHash: the sorted definitions' name, spec and release.cozystack.io/* annotations. */
export async function definitionsHash(defs: Obj[]): Promise<string> {
  const sorted = [...defs].sort((a, b) => (a.metadata.name < b.metadata.name ? -1 : a.metadata.name > b.metadata.name ? 1 : 0));
  const views = sorted.map((d) => {
    const ann = Object.fromEntries(Object.entries(d.metadata.annotations ?? {}).filter(([k]) => k.startsWith('release.cozystack.io/')));
    return { name: d.metadata.name, spec: d.spec, ...(Object.keys(ann).length ? { annotations: ann } : {}) };
  });
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(views)));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function startDefinitionWatch(client: Kube, restart: () => Promise<void>, log: (s: string) => void = () => {}): { stop(): void } {
  const defs = new Map<string, Obj>();
  let applied: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let rolling = Promise.resolve();
  let stopped = false;
  const settle = () => {
    rolling = rolling.then(async () => {
      if (stopped) return;
      const hash = await definitionsHash([...defs.values()]);
      if (applied === undefined) { applied = hash; return; }
      if (hash === applied) return;
      applied = hash;
      const dep = await client.getOr(apiPath('apps/v1', 'deployments', 'cozy-system', 'cozystack-api')).catch(() => undefined);
      if (dep) await client.merge(apiPath('apps/v1', 'deployments', 'cozy-system', 'cozystack-api'), { spec: { template: { metadata: { annotations: { 'cozystack.io/config-hash': hash } } } } }).catch(() => {});
      log(`ApplicationDefinitions changed (${defs.size}): restarting cozystack-api`);
      await restart().catch((e) => log(`cozystack-api restart: ${String(e)}`));
    });
  };
  const touch = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(settle, DEBOUNCE_MS);
  };
  // The first list is the definitions the running cozystack-api started with.
  void client.get(DEFS).then((list) => {
    for (const d of list.items ?? []) defs.set(d.metadata.name, d);
    settle();
  }).catch(() => {});
  const stopInformer = client.informer(DEFS, (type, d) => {
    const before = defs.get(d.metadata.name);
    if (type === 'DELETED') defs.delete(d.metadata.name);
    else defs.set(d.metadata.name, d);
    if (type === 'DELETED' || !before || before.metadata.generation !== d.metadata.generation || JSON.stringify(before.metadata.annotations ?? {}) !== JSON.stringify(d.metadata.annotations ?? {})) touch();
  });
  return { stop() { stopped = true; if (timer) clearTimeout(timer); stopInformer(); } };
}
