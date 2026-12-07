// K8sSetup.kubectl lines run like the learner's terminal would run them:
// shell quoting ('…', "…"), file paths relative to the learner's home, and
// the velero CLI next to kubectl.

import type { SimMachineApi } from '../../core/types';
import type { Cluster } from './cluster';
import { runKubectl } from './kubectl/index';
import { runVelero } from './velero';

/** Split a command line into words as sh does for quotes and backslashes (no expansion). */
export function shellWords(line: string): string[] {
  const words: string[] = [];
  let cur = '';
  let has = false;
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      else if (ch === '\\' && quote === '"' && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) cur += line[++i];
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      has = true;
    } else if (ch === '\\' && i + 1 < line.length) {
      cur += line[++i];
      has = true;
    } else if (/\s/.test(ch)) {
      if (has || cur) words.push(cur);
      cur = '';
      has = false;
    } else {
      cur += ch;
      has = true;
    }
  }
  if (has || cur) words.push(cur);
  return words;
}

/**
 * Lines run right after the manifests, before the settle time: a line that
 * needs running pods (exec, velero) first lets virtual time pass until the
 * scenario's pods run and its claims are bound (at most two minutes), as a
 * learner would wait before typing it.
 */
function settleFor(c: Cluster): void {
  const busy = () =>
    c.list('Pod').some((p) => !['kube-system'].includes(p.metadata.namespace) && !p.metadata.deletionTimestamp && p.status?.phase !== 'Running' && p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed') ||
    c.list('PersistentVolumeClaim').some((p) => p.status?.phase !== 'Bound' && !p.metadata.annotations?.['volume.kubernetes.io/selected-node'] && c.get('StorageClass', undefined, p.spec?.storageClassName ?? '')?.volumeBindingMode !== 'WaitForFirstConsumer' && !!c.get('StorageClass', undefined, p.spec?.storageClassName ?? ''));
  for (let t = 0; t < 120_000 && busy(); t += 5000) c.advance(5000);
}

/** One setup line: `kubectl …` (the word kubectl may be omitted, as before) or `velero …`. */
export async function runSetupLine(m: SimMachineApi, c: Cluster, line: string, home: string): Promise<void> {
  const words = shellWords(line);
  const abs = (p: string) => (p === '-' || p.startsWith('/') ? p : p.startsWith('~/') ? `${home}/${p.slice(2)}` : `${home}/${p}`);
  if (words[0] === 'velero' || words.includes('exec')) settleFor(c);
  if (words[0] === 'velero') {
    const r = runVelero(c, words.slice(1));
    if (r.code) console.warn('k8s setup velero failed', r.err);
    return;
  }
  const argv = words.slice(words[0] === 'kubectl' ? 1 : 0);
  for (let i = 0; i < argv.length; i++) {
    if ((argv[i] === '-f' || argv[i] === '--filename') && argv[i + 1]) argv[i + 1] = abs(argv[i + 1]);
    else if (/^(--filename|-f)=/.test(argv[i])) argv[i] = argv[i].replace(/=(.*)$/, (_x, p: string) => `=${abs(p)}`);
  }
  await runKubectl(m, c, argv, { quiet: true });
}
