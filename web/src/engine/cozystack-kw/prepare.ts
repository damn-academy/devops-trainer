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
  p.files = { ...Object.fromEntries(Object.entries(lab.files ?? {}).map(([k, v]) => [k, t(v)])), ...p.files };
  p.identity = lab.identity;
}
