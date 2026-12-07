// A real cluster handed to the next exercise (real-reset.ts) with custom
// kinds: a CRD is applied and established before objects of its kind, and
// the reset lifts the finalizers of the objects of the exercise's CRDs and
// deletes those CRDs, leaving the CRDs the cluster came with.

import { describe, expect, it } from 'vitest';
import { applySetup, clearExercises, type AdminKubectl } from '../src/engine/kube-lite/real-reset';
import { CRD_V1, HELD } from '../src/blocks/deep/m08/files';

const empty = JSON.stringify({ items: [] });

describe('real reset with custom kinds', () => {
  it('applies CRDs first, waits for them to be established, then the rest', async () => {
    const calls: string[] = [];
    const admin: AdminKubectl = async (line, stdin) => {
      calls.push(stdin ? `${line} <<${stdin.includes('CustomResourceDefinition') ? 'crd' : 'objects'}` : line);
      return { stdout: '', stderr: '', code: 0 };
    };
    await applySetup(admin, { manifests: [HELD('blog'), CRD_V1] });
    expect(calls).toEqual([
      'apply -f - <<crd',
      'wait --for=condition=Established customresourcedefinitions.apiextensions.k8s.io/websites.web.example.com --timeout=30s',
      'apply -f - <<objects',
    ]);
  });

  it('lifts finalizers and deletes only the exercise’s CRDs', async () => {
    const calls: string[] = [];
    const admin: AdminKubectl = async (line) => {
      calls.push(line);
      if (line.startsWith('get customresourcedefinitions')) return { stdout: JSON.stringify({ items: [...(calls.some((c) => c.startsWith('delete customresource')) ? [] : [{ kind: 'CustomResourceDefinition', metadata: { name: 'websites.web.example.com' } }]), { kind: 'CustomResourceDefinition', metadata: { name: 'ciliumnetworkpolicies.cilium.io' } }] }), stderr: '', code: 0 };
      if (line.startsWith('get websites.web.example.com')) return { stdout: JSON.stringify({ items: [{ metadata: { name: 'blog', namespace: 'shop', finalizers: ['web.example.com/dns-record'] } }, { metadata: { name: 'free', namespace: 'default' } }] }), stderr: '', code: 0 };
      return { stdout: empty, stderr: '', code: 0 };
    };
    await clearExercises(admin, new Set(['CustomResourceDefinition/ciliumnetworkpolicies.cilium.io']));
    expect(calls).toContain('patch websites.web.example.com blog -n shop --type=merge -p \'{"metadata":{"finalizers":null}}\'');
    expect(calls.some((c) => c.startsWith('patch websites.web.example.com free'))).toBe(false);
    expect(calls).toContain('delete customresourcedefinitions.apiextensions.k8s.io/websites.web.example.com --wait=false --ignore-not-found');
    expect(calls.some((c) => c.includes('cilium') && c.startsWith('delete'))).toBe(false);
  });
});
