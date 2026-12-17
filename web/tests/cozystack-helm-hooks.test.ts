import { describe, expect, it } from 'vitest';
import { orderedHooks } from '../src/engine/cozystack-kw/helm';

const hook = (kind: string, name: string, weight?: string) =>
  `apiVersion: v1\nkind: ${kind}\nmetadata:\n  name: ${name}\n  annotations:\n    helm.sh/hook: post-install,post-upgrade\n${weight === undefined ? '' : `    helm.sh/hook-weight: ${weight}\n`}`;

describe('Helm hook order', () => {
  it('runs the postgres chart post hooks by weight, then by name, as Helm 3 does', () => {
    // packages/apps/postgres/templates: collation-repair.yaml (weights 0 and 1), init-job.yaml (weight -5).
    const set = [
      hook('Job', 'postgres-reports-collation-repair-start', '"1"'),
      hook('Role', 'postgres-reports-collation-repair-start', '"0"'),
      hook('Job', 'postgres-reports-init-job', '"-5"'),
      hook('ServiceAccount', 'postgres-reports-collation-repair-start', '"0"'),
      hook('ConfigMap', 'a-unweighted'),
    ];
    expect(orderedHooks(set).map((d) => `${/^kind: (\S+)/m.exec(d)![1]}/${/^  name: (\S+)/m.exec(d)![1]}`)).toEqual([
      'Job/postgres-reports-init-job',
      'ConfigMap/a-unweighted',
      'Role/postgres-reports-collation-repair-start',
      'ServiceAccount/postgres-reports-collation-repair-start',
      'Job/postgres-reports-collation-repair-start',
    ]);
    expect(set[0]).toContain('collation-repair-start');
  });
});
