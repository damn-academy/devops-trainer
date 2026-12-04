// Finalizers in the simulator, as kube-apiserver 1.37 and the namespace
// controller behave (recorded in ~/projects/damn-academy/deep/module-08/real/):
// DELETE marks an object that has finalizers instead of removing it, the
// object goes when its last finalizer is removed, no finalizer can be added
// to an object being deleted, and a Terminating namespace waits for such
// objects with the conditions the namespace controller writes. A custom kind
// is served at the storage version of its CRD.

import { describe, expect, it } from 'vitest';
import { createSimMachine, stripAnsi, type SimMachine } from '../src/engine/terminal/shell';

const CRD = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: websites.web.example.com
spec:
  group: web.example.com
  names: {kind: Website, plural: websites, singular: website, shortNames: [ws]}
  scope: Namespaced
  versions:
    - name: v1alpha1
      served: true
      storage: false
      schema: {openAPIV3Schema: {type: object, x-kubernetes-preserve-unknown-fields: true}}
    - name: v1
      served: true
      storage: true
      schema: {openAPIV3Schema: {type: object, x-kubernetes-preserve-unknown-fields: true}}
`;
const SHOP = `apiVersion: web.example.com/v1
kind: Website
metadata:
  name: shop
  finalizers: [web.example.com/dns-record]
spec:
  image: trainer/web:1.0
`;

const sh = async (m: SimMachine, line: string) => stripAnsi((await m.exec(line)).out);

async function machine() {
  return createSimMachine({ hostname: 'laptop', files: [{ path: '~/crd.yaml', content: CRD }, { path: '~/shop.yaml', content: SHOP }], ext: { k8s: {} } } as never);
}

describe('kube-lite: finalizers', () => {
  it('serves a custom kind at the storage version of its CRD', async () => {
    const m = await machine();
    await sh(m, 'kubectl apply -f crd.yaml');
    expect(await sh(m, 'kubectl apply -f shop.yaml')).toContain('website.web.example.com/shop created');
    expect(await sh(m, "kubectl get crd websites.web.example.com -o jsonpath='{.status.storedVersions}'")).toContain('v1');
  });

  it('marks an object with finalizers on delete and removes it with its last finalizer', async () => {
    const m = await machine();
    await sh(m, 'kubectl apply -f crd.yaml');
    await sh(m, 'kubectl apply -f shop.yaml');
    await sh(m, 'kubectl delete website shop --wait=false');
    expect(await sh(m, "kubectl get website shop -o jsonpath='{.metadata.finalizers}'")).toContain('web.example.com/dns-record');
    expect(await sh(m, "kubectl get website shop -o jsonpath='{.metadata.deletionTimestamp}'")).toMatch(/^\d{4}-/);
    expect(await sh(m, `kubectl patch website shop --type=merge -p '{"metadata":{"finalizers":["web.example.com/other"]}}'`)).toContain('no new finalizers can be added if the object is being deleted');
    await sh(m, `kubectl patch website shop --type=merge -p '{"metadata":{"finalizers":null}}'`);
    expect(await sh(m, 'kubectl get website shop')).toContain('NotFound');
  });

  it('keeps a Terminating namespace while an object in it holds a finalizer, with the controller’s conditions', async () => {
    const m = await machine();
    await sh(m, 'kubectl apply -f crd.yaml');
    await sh(m, 'kubectl create namespace old');
    await sh(m, 'kubectl apply -n old -f shop.yaml');
    await sh(m, 'kubectl create -n old configmap settings --from-literal=a=1');
    await sh(m, 'kubectl delete namespace old --wait=false');
    expect(await sh(m, 'kubectl get namespace old')).toContain('Terminating');
    const yaml = await sh(m, 'kubectl get namespace old -o yaml');
    expect(yaml).toContain('Some content in the namespace has finalizers remaining: web.example.com/dns-record in 1 resource instances');
    expect(yaml).toContain('websites.web.example.com has 1 resource instances');
    expect(await sh(m, 'kubectl get -n old configmaps')).not.toContain('settings');
    await sh(m, `kubectl patch -n old website shop --type=merge -p '{"metadata":{"finalizers":null}}'`);
    expect(await sh(m, 'kubectl get namespace old')).toContain('NotFound');
  });
});
