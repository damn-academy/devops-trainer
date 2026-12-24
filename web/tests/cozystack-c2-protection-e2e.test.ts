// Course C2, engine work item 6 (C2-DESIGN.ru.md «Защита от удаления»): the
// no-delete guardrail of Cozystack v1.8.0 on the real kube.wasm and cozy.wasm
// under Node. Each assertion quotes the line of
// goldens/1.8.0/stand-c2-2026-12-24/10-deletion-protection.txt it reproduces.
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-protection-e2e.test.ts --maxWorkers=1

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-protection-e2e', 30 * 60_000);

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const DENIED = "ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)";

describe.skipIf(!enabled)('C2: deletion protection in the tab', () => {
  let tab: CozystackTab;
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('LOG\n' + log.slice(-200).join('\n'));
  });
  const k = async (...args: string[]) => {
    const r = await tab.kubectl(args);
    return { ...r, out: r.stdout + r.stderr };
  };
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  };

  it('boots with the policy, its binding and the labels of a fresh platform', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' }, cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => log.push(l), stepMs: 300,
    });
    // golden 10: «{"matchPolicy":"Equivalent","namespaceSelector":{},"objectSelector":{},"resourceRules":[{"apiGroups":["*"],"apiVersions":["*"],"operations":["DELETE"],"resources":["*/*"],"scope":"*"}]}»
    const pol = await k('get', 'validatingadmissionpolicy', 'cozystack-no-delete-guardrail', '-o', 'jsonpath={.spec.matchConstraints}');
    expect(JSON.parse(pol.stdout)).toEqual({ matchPolicy: 'Equivalent', namespaceSelector: {}, objectSelector: {}, resourceRules: [{ apiGroups: ['*'], apiVersions: ['*'], operations: ['DELETE'], resources: ['*/*'], scope: '*' }] });
    // golden 10: «cozystack-no-delete-guardrail  cozystack-no-delete-guardrail  [Deny]  map[platform.cozystack.io/no-delete:true]»
    const bind = await k('get', 'validatingadmissionpolicybinding', '-o', 'custom-columns=NAME:.metadata.name,POLICY:.spec.policyName,ACTIONS:.spec.validationActions,SELECTOR:.spec.matchResources.objectSelector.matchLabels');
    expect(bind.out).toMatch(/cozystack-no-delete-guardrail\s+cozystack-no-delete-guardrail\s+\[Deny\]\s+map\[platform\.cozystack\.io\/no-delete:true\]/);
    // golden 10: «cozy-system Active» and «tenant-root Active» carry the label
    const ns = await k('get', 'ns', '-l', 'platform.cozystack.io/no-delete=true', '-o', 'name');
    expect(ns.stdout.trim().split('\n').sort()).toEqual(['namespace/cozy-system', 'namespace/tenant-root']);
    // golden 10: «tenant-root tenant-root … True Helm install succeeded …»
    expect((await k('get', 'hr', '-A', '-l', 'platform.cozystack.io/no-delete=true', '-o', 'name')).stdout.trim()).toBe('helmrelease.helm.toolkit.fluxcd.io/tenant-root');
    // golden 10: «kubectl get crd -l platform.cozystack.io/no-delete=true --no-headers | wc -l» → 2 (packages, packagesources)
    expect((await k('get', 'crd', '-l', 'platform.cozystack.io/no-delete=true', '-o', 'name')).stdout.trim().split('\n').sort()).toEqual(['customresourcedefinition.apiextensions.k8s.io/packages.cozystack.io', 'customresourcedefinition.apiextensions.k8s.io/packagesources.cozystack.io']);
  }, 400_000);

  it('refuses to delete protected platform objects', async () => {
    // golden 10: «The namespaces "tenant-root" is invalid: : ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' … denied request: Deletion blocked: …»
    const ns = await k('delete', 'ns', 'tenant-root', '--dry-run=server');
    expect(ns.code).toBe(1);
    expect(ns.out).toContain(`The namespaces "tenant-root" is invalid: : ${DENIED}`);
    // golden 10: «The customresourcedefinitions "packages.cozystack.io" is invalid: : ValidatingAdmissionPolicy …»
    expect((await k('delete', 'crd', 'packages.cozystack.io', '--dry-run=server')).out).toContain(`The customresourcedefinitions "packages.cozystack.io" is invalid: : ${DENIED}`);
    // golden 10: «The helmreleases "tenant-root" is invalid: : ValidatingAdmissionPolicy …»
    expect((await k('delete', 'hr', '-n', 'tenant-root', 'tenant-root', '--dry-run=server')).out).toContain(`The helmreleases "tenant-root" is invalid: : ${DENIED}`);
  }, 120_000);

  it('protects a customer application with the label, and lets it go once the label is removed', async () => {
    const order = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/vmdisks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMDisk', metadata: { name: 'blank' }, spec: { storage: '1Gi', source: {} } }) });
    expect(order.status, await order.text()).toBe(201);
    await until('vm-disk-blank release', async () => (await k('get', 'hr', '-n', 'tenant-root', 'vm-disk-blank')).code === 0, 120_000);
    // golden 10: «kubectl label vmdisk -n tenant-root blank platform.cozystack.io/no-delete=true» → «vmdisk.apps.cozystack.io/blank labeled»
    expect((await k('label', 'vmdisk', '-n', 'tenant-root', 'blank', 'platform.cozystack.io/no-delete=true')).out).toContain('vmdisk.apps.cozystack.io/blank labeled');
    // golden 10: on the HelmRelease «apps.cozystack.io-platform.cozystack.io/no-delete=true»
    await until('label on the release', async () => (await k('get', 'hr', '-n', 'tenant-root', 'vm-disk-blank', '--show-labels')).out.includes('apps.cozystack.io-platform.cozystack.io/no-delete=true'), 60_000);
    // golden 10: «The vmdisks "blank" is invalid: : ValidatingAdmissionPolicy …» for a dry run and for a real delete
    const dry = await k('delete', 'vmdisk', '-n', 'tenant-root', 'blank', '--dry-run=server');
    expect(dry.out).toContain(`The vmdisks "blank" is invalid: : ${DENIED}`);
    const real = await k('delete', 'vmdisk', '-n', 'tenant-root', 'blank', '--wait=false');
    expect(real.code).toBe(1);
    expect(real.out).toContain(`The vmdisks "blank" is invalid: : ${DENIED}`);
    // golden 10: the label on the app's HelmRelease protects the release itself
    expect((await k('label', 'hr', '-n', 'tenant-root', 'vm-disk-blank', 'platform.cozystack.io/no-delete=true', '--overwrite')).code).toBe(0);
    expect((await k('delete', 'hr', '-n', 'tenant-root', 'vm-disk-blank', '--dry-run=server')).out).toContain(`The helmreleases "vm-disk-blank" is invalid: : ${DENIED}`);
    // golden 10: «kubectl label hr -n tenant-root vm-disk-blank platform.cozystack.io/no-delete-» → «… unlabeled»
    expect((await k('label', 'hr', '-n', 'tenant-root', 'vm-disk-blank', 'platform.cozystack.io/no-delete-')).out).toContain('helmrelease.helm.toolkit.fluxcd.io/vm-disk-blank unlabeled');
    // golden 10: «kubectl label vmdisk -n tenant-root blank platform.cozystack.io/no-delete-» → «vmdisk.apps.cozystack.io/blank unlabeled»
    expect((await k('label', 'vmdisk', '-n', 'tenant-root', 'blank', 'platform.cozystack.io/no-delete-')).out).toContain('vmdisk.apps.cozystack.io/blank unlabeled');
    // golden 10: «vmdisk.apps.cozystack.io "blank" deleted from tenant-root namespace» and «blank is gone»
    expect((await k('delete', 'vmdisk', '-n', 'tenant-root', 'blank', '--wait=false')).out).toContain('vmdisk.apps.cozystack.io "blank" deleted');
    await until('blank is gone', async () => (await k('get', 'vmdisk', '-n', 'tenant-root', 'blank')).out.includes('NotFound'), 120_000);
  }, 400_000);
});
