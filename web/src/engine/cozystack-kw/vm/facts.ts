// E5 lab evidence. Object shapes: golden 07-vm.txt and Cozystack v1.8.0
// packages/apps/vm-instance/templates/{virtualmachine,service}.yaml.
import type { Obj } from '../client';
import { registerFacts } from '../ext';
import type { VmFact } from '../lab-types';
import type { VmHistory } from '../kubevirt';
import { guestFacts } from './runtime';

const condition = (o: Obj | undefined, type: string) =>
  (o?.status?.conditions ?? []).some((c: Obj) => c.type === type && c.status === 'True');

/** Join by namespace as well as name: different tenants can order billing. */
export function vmFact(vmi: Obj, vm: Obj | undefined, dvs: Obj[], services: Obj[], history?: VmHistory, pvcs: Obj[] = []): VmFact {
  const ns = vmi.metadata.namespace;
  const name = vmi.metadata.name;
  const volumes: Obj[] = vmi.spec?.volumes ?? [];
  const service = services.find((s) => s.metadata.namespace === ns && s.metadata.name === name && s.spec?.type === 'LoadBalancer');
  return {
    name: String(name).replace(/^vm-instance-/, ''), ns, uid: vmi.metadata.uid,
    phase: vmi.status?.phase ?? 'Pending', ready: condition(vmi, 'Ready'),
    node: vmi.status?.nodeName ?? '', migrations: history?.migrations ?? 0,
    nodesSeen: history?.nodes ?? [], interrupted: history?.interrupted ?? false,
    vmMigrations: history?.vmMigrations ?? history?.migrations ?? 0,
    disks: (vmi.spec?.domain?.devices?.disks ?? []).flatMap((d: Obj) => {
      const volume = volumes.find((v) => v.name === d.name);
      const claim = volume?.dataVolume?.name ?? volume?.persistentVolumeClaim?.claimName;
      if (!claim) return [];
      const dv = dvs.find((v) => v.metadata.namespace === ns && v.metadata.name === claim);
      const pvc = pvcs.find((v) => v.metadata.namespace === ns && v.metadata.name === claim);
      return [{
        name: String(claim).replace(/^vm-disk-/, ''),
        size: pvc?.status?.capacity?.storage ?? pvc?.spec?.resources?.requests?.storage ?? dv?.spec?.storage?.resources?.requests?.storage ?? dv?.spec?.pvc?.resources?.requests?.storage ?? '',
        bus: d.disk?.bus ?? d.cdrom?.bus ?? d.lun?.bus ?? '', optical: !!d.cdrom,
      }];
    }),
    instanceType: vmi.metadata.annotations?.['kubevirt.io/cluster-instancetype-name'] ?? '',
    requestedInstanceType: vm?.spec?.instancetype?.name ?? '',
    restartRequired: condition(vm, 'RestartRequired'),
    memoryRequested: vmi.status?.memory?.guestRequested ?? vmi.spec?.domain?.memory?.guest ?? '',
    memoryCurrent: vmi.status?.memory?.guestCurrent ?? vmi.spec?.domain?.memory?.guest ?? '',
    memoryAtBoot: vmi.status?.memory?.guestAtBoot ?? vmi.spec?.domain?.memory?.guest ?? '',
    externalAddress: service?.status?.loadBalancer?.ingress?.[0]?.ip ?? service?.status?.loadBalancer?.ingress?.[0]?.hostname ?? '',
    externalPorts: (service?.spec?.ports ?? []).map((p: Obj) => ({ port: p.port, targetPort: Number(p.targetPort ?? p.port), protocol: p.protocol ?? 'TCP' })),
    guest: guestFacts(ns, name),
  };
}

registerFacts('e5-vms', async (tab) => {
  const list = async (path: string): Promise<Obj[]> => (await tab.client.get(path)).items ?? [];
  const [vmis, vms, dvs, services, pvcs] = await Promise.all([
    list('/apis/kubevirt.io/v1/virtualmachineinstances'), list('/apis/kubevirt.io/v1/virtualmachines'),
    list('/apis/cdi.kubevirt.io/v1beta1/datavolumes'), list('/api/v1/services'), list('/api/v1/persistentvolumeclaims'),
  ]);
  return { vms: vmis.map((vmi) => vmFact(vmi,
    vms.find((vm) => vm.metadata.namespace === vmi.metadata.namespace && vm.metadata.name === vmi.metadata.name),
    dvs, services, tab.kubevirt.history(vmi.metadata.uid), pvcs)) };
});
