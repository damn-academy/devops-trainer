// CRD validation rules (x-kubernetes-validations) in kube-lite (engine/kube-lite/cel.ts)
// and its use on the snapshot CRDs of external-snapshotter v8.7.0 that
// lesson deep.volume-snapshots installs: the same refusals as the API server.

import { describe, expect, it } from 'vitest';
import { evalRule } from '../src/engine/kube-lite/cel';
import { SNAPSHOT_CRDS } from '../src/blocks/deep/m06/l6-snapshots';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';

describe('evalRule', () => {
  it('evaluates has(), negation, && and ||', () => {
    const rule = '(has(self.a) && !has(self.b)) || (!has(self.a) && has(self.b))';
    expect(evalRule(rule, { a: 'x' })).toBe(true);
    expect(evalRule(rule, { b: 'x' })).toBe(true);
    expect(evalRule(rule, { a: 'x', b: 'y' })).toBe(false);
    expect(evalRule(rule, {})).toBe(false);
  });

  it('compares with oldSelf, sizes and escaped names', () => {
    expect(evalRule('self == oldSelf', 'a', 'a')).toBe(true);
    expect(evalRule('self == oldSelf', 'a', 'b')).toBe(false);
    expect(evalRule('size(self) > 0', '')).toBe(false);
    expect(evalRule('has(self.name) && has(self.__namespace__)', { name: 'n', namespace: 'ns' })).toBe(true);
    expect(evalRule('!has(oldSelf.uid) || (has(self.uid) && self.uid == oldSelf.uid)', { uid: '1' }, {})).toBe(true);
  });

  it('evaluates macros and throws on a syntax error', () => {
    expect(evalRule('self.all(x, x > 0)', [1])).toBe(true);
    expect(evalRule('self.all(x, x > 0)', [1, 0])).toBe(false);
    expect(() => evalRule('self.(', [1])).toThrow();
  });
});

describe('the snapshot CRDs in the simulator', () => {
  it('checks the transition rule of source only on updates, in the API server’s words', async () => {
    const m = await createSimMachine({ hostname: 'laptop', files: [], ext: { k8s: { manifests: SNAPSHOT_CRDS } } });
    const run = async (line: string) => stripAnsi((await m.exec(line)).out);
    await run(`printf 'apiVersion: snapshot.storage.k8s.io/v1\\nkind: VolumeSnapshot\\nmetadata:\\n  name: s\\nspec:\\n  source:\\n    persistentVolumeClaimName: a\\n' > s.yaml`);
    expect(await run('kubectl apply -f s.yaml')).toContain('volumesnapshot.snapshot.storage.k8s.io/s created');
    await run(`printf 'apiVersion: snapshot.storage.k8s.io/v1\\nkind: VolumeSnapshot\\nmetadata:\\n  name: s\\nspec:\\n  source:\\n    persistentVolumeClaimName: b\\n' > s.yaml`);
    expect(await run('kubectl apply -f s.yaml')).toContain('spec.source.persistentVolumeClaimName: Invalid value: "b": persistentVolumeClaimName is immutable');
  });

  it('refuses the wrong snapshot, takes the fixed one and leaves it without status', async () => {
    const m = await createSimMachine({ hostname: 'laptop', files: [], ext: { k8s: { manifests: SNAPSHOT_CRDS } } });
    const run = async (line: string) => stripAnsi((await m.exec(line)).out);
    expect(await run('kubectl explain volumesnapshot.spec')).toMatch(/source\s+<Object>\s+-required-/);
    await run(`printf 'apiVersion: snapshot.storage.k8s.io/v1\\nkind: VolumeSnapshot\\nmetadata:\\n  name: s\\nspec:\\n  source: {}\\n' > s.yaml`);
    expect(await run('kubectl apply -f s.yaml')).toContain('The VolumeSnapshot "s" is invalid: spec.source: Invalid value: exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set');
    await run(`printf 'apiVersion: snapshot.storage.k8s.io/v1\\nkind: VolumeSnapshot\\nmetadata:\\n  name: s\\nspec:\\n  source:\\n    persistentVolumeClaimName: data\\n' > s.yaml`);
    expect(await run('kubectl apply -f s.yaml')).toContain('volumesnapshot.snapshot.storage.k8s.io/s created');
    expect(await run('kubectl get volumesnapshot s -o jsonpath={.status}')).toBe('');
  });
});
