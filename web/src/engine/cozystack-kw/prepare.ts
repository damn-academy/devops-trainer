// Brings the shared platform to a lab's starting state (stage.ts, and the
// end-to-end test of the labs): the lab's manifests, its home files and its
// identity. No DOM here, so the test runs it under Node.

import type { CozyLab, IdentityId, PrepareStep } from './lab-types';
import { t } from '../../core/i18n';
import type { CozystackTab } from './platform';

export interface LabHome {
  tab: CozystackTab;
  files: Record<string, string>;
  identity: IdentityId;
}

/** The namespace a manifest names in its metadata (the first one). */
function namespaceOf(doc: string): string | undefined {
  return /^metadata:\s*\n(?:\s+.*\n)*?\s+namespace:\s*(\S+)/m.exec(doc)?.[1]?.replace(/["']/g, '');
}

/**
 * Brings the platform to the lab's starting state: each manifest is created
 * as the platform administrator unless its object exists (kubectl create;
 * AlreadyExists is fine), after the namespace it names exists; the steps
 * (lab-types.ts PrepareStep) run in their place in the list.
 */
export async function prepareLab(p: LabHome, lab: CozyLab, say: (s: string) => void = () => {}): Promise<void> {
  // Patches first: they set objects that exist from boot, which the manifests may rely on.
  for (const x of lab.preparePatches ?? []) {
    const args = ['patch', x.resource, x.name, ...(x.namespace ? ['-n', x.namespace] : []), '--type', 'merge', '-p', JSON.stringify(x.patch)];
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(args);
      if (r.code === 0) break;
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  for (const m of lab.prepare ?? []) {
    if (typeof m !== 'string') { await step(p, lab, m, say); continue; }
    const ns = namespaceOf(m);
    if (ns) await namespace(p, ns, say);
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(['create', '-f', '-'], m);
      if (r.code === 0 || /AlreadyExists|already exists/.test(r.stderr)) break;
      // An application whose namespace was just created may meet a cache that does not know it yet.
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  p.files = { ...Object.fromEntries(Object.entries(lab.files ?? {}).map(([k, v]) => [k, t(v)])), ...p.files };
  p.identity = lab.identity;
}

async function namespace(p: LabHome, ns: string, say: (s: string) => void): Promise<void> {
  for (let i = 0; i < 240; i++) {
    if (await p.tab.client.getOr(`/api/v1/namespaces/${ns}`)) return;
    if (i % 10 === 0) say(ns);
    await new Promise((r) => setTimeout(r, 500));
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function step(p: LabHome, lab: CozyLab, s: PrepareStep, say: (s: string) => void): Promise<void> {
  if ('kubectl' in s) {
    const ns = s.kubectl[s.kubectl.indexOf('-n') + 1];
    if (s.kubectl.includes('-n') && ns) await namespace(p, ns, say);
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(s.kubectl, s.stdin);
      if (r.code === 0) return;
      if (attempt > 20) {
        if (s.required) throw new Error(`prepare ${lab.id}: kubectl ${s.kubectl.join(' ')}: ${r.stderr || r.stdout}`);
        say(`kubectl ${s.kubectl[0]}: ${r.stderr.trim()}`);
        return;
      }
      await sleep(1000);
    }
  }
  if ('wait' in s) {
    const re = new RegExp(s.wait.match, 'm');
    const end = Date.now() + (s.wait.timeoutSec ?? 300) * 1000;
    for (let i = 0; ; i++) {
      const r = await p.tab.kubectl(['get', ...s.wait.args]);
      if (r.code === 0 && re.test(r.stdout)) return;
      if (Date.now() > end) throw new Error(`prepare ${lab.id}: waited for ${s.wait.args.join(' ')} =~ ${s.wait.match}: ${(r.stderr || r.stdout).trim()}`);
      if (i % 10 === 0) say(s.wait.args.join(' '));
      await sleep(1000);
    }
  }
  const [ns, cluster] = s.sql.cluster.split('/');
  for (let i = 0; ; i++) {
    const r = await p.tab.kubectl(['get', 'clusters.postgresql.cnpg.io', cluster, '-n', ns, '-o', 'jsonpath={.status.readyInstances}']);
    if (r.code === 0 && Number(r.stdout) > 0) break;
    if (i > 600) throw new Error(`prepare ${lab.id}: Postgres ${s.sql.cluster} is not ready`);
    if (i % 10 === 0) say(s.sql.cluster);
    await sleep(1000);
  }
  const { databaseFor } = await import('./psql');
  await (await databaseFor(s.sql.cluster)).exec(s.sql.sql);
}
