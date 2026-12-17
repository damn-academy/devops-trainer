// Brings the shared platform to a lab's starting state (stage.ts, and the
// end-to-end test of the labs): the lab's manifests, its home files and its
// identity. No DOM here, so the test runs it under Node.

import type { CozyLab, IdentityId } from './lab-types';
import { t } from '../../core/i18n';
import type { CozystackTab } from './platform';

export interface LabHome {
  tab: CozystackTab;
  files: Record<string, string>;
  identity: IdentityId;
  /** Environment variables of the terminal that a lab's setup gave (PGPASSWORD of a minted user). */
  env?: Record<string, string>;
}

/** The namespace a manifest names in its metadata (the first one). */
function namespaceOf(doc: string): string | undefined {
  return /^metadata:\s*\n(?:\s+.*\n)*?\s+namespace:\s*(\S+)/m.exec(doc)?.[1]?.replace(/["']/g, '');
}

/**
 * Brings the platform to the lab's starting state: each manifest is created
 * as the platform administrator unless its object exists (kubectl create;
 * AlreadyExists is fine), after the namespace it names exists.
 */
export async function prepareLab(p: LabHome, lab: CozyLab, say: (s: string) => void = () => {}): Promise<void> {
  for (const m of lab.prepare ?? []) {
    const ns = namespaceOf(m);
    if (ns) {
      for (let i = 0; i < 240; i++) {
        if (await p.tab.client.getOr(`/api/v1/namespaces/${ns}`)) break;
        if (i % 10 === 0) say(ns);
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(['create', '-f', '-'], m);
      if (r.code === 0 || /AlreadyExists|already exists/.test(r.stderr)) break;
      // An application whose namespace was just created may meet a cache that does not know it yet.
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  if (lab.setup) {
    const { configurePostgres, databaseFor } = await import('./psql');
    await lab.setup({
      kubectl: (args, stdin) => p.tab.kubectl(args, stdin),
      sql: async (cluster, sql) => {
        // The roles and schemas of the order's users and databases, as psql sets them up on login.
        const [ns, name] = cluster.split('/');
        const values = (await p.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${name}`))?.spec?.values;
        if (values) await configurePostgres(cluster, values);
        const r = await (await databaseFor(cluster)).exec(sql);
        return (r.at(-1)?.rows ?? []) as Record<string, unknown>[];
      },
      until: async (what, fn, timeoutMs = 300_000) => {
        const end = Date.now() + timeoutMs;
        for (let i = 0; !(await fn()); i++) {
          if (Date.now() > end) throw new Error(`prepare ${lab.id}: timed out waiting for ${what}`);
          if (i % 10 === 0) say(what);
          await new Promise((r) => setTimeout(r, 500));
        }
      },
      say,
      setEnv: (name, value) => { p.env = { ...p.env, [name]: value }; },
      setFile: (name, content) => { if (p.files[name] === undefined) p.files[name] = t(content); },
    });
  }
  p.files = { ...Object.fromEntries(Object.entries(lab.files ?? {}).map(([k, v]) => [k, t(v)])), ...p.files };
  p.identity = lab.identity;
}
