// deep.d.csi — who takes part in giving a pod a CSI disk. On the left the API
// objects (and kube-controller-manager, which creates VolumeAttachment), in
// the middle the controller pod of the driver with its sidecars, on the right
// a node: kubelet, node-driver-registrar, the node plugin and the three
// places one filesystem is visible (globalmount, the pod's volume directory,
// the container's /data). Every edge is one watch or one CSI call.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './csi.text';

const L = { x: 24, w: 210 };
const M = { x: 340, w: 190 };
const R = { x: 900, w: 270 };

const items: Item[] = [
  // the control plane: API objects
  { id: 'cp', kind: 'group', x: 10, y: 10, w: 238, h: 760, tone: 'k8s' },
  { id: 'pvc', x: L.x, y: 50, w: L.w, h: 60, tone: 'k8s', mono: true },
  { id: 'pv', x: L.x, y: 140, w: L.w, h: 60, tone: 'store', mono: true },
  { id: 'va', x: L.x, y: 255, w: L.w, h: 60, tone: 'k8s', mono: true },
  { id: 'adc', x: L.x, y: 370, w: L.w, h: 70, tone: 'process', mono: true },
  { id: 'sc', x: L.x, y: 480, w: L.w, h: 60, tone: 'k8s', mono: true },
  { id: 'csidriver', x: L.x, y: 580, w: L.w, h: 60, tone: 'k8s', mono: true },
  { id: 'csinode', x: L.x, y: 690, w: L.w, h: 60, tone: 'k8s', mono: true },

  // the controller part of the driver
  { id: 'ctrl', kind: 'group', x: 320, y: 10, w: 530, h: 580, tone: 'process' },
  { id: 'provisioner', x: M.x, y: 50, w: M.w, h: 150, tone: 'process', mono: true },
  { id: 'attacher', x: M.x, y: 250, w: M.w, h: 70, tone: 'process', mono: true },
  { id: 'resizer', x: M.x, y: 370, w: M.w, h: 70, tone: 'process', mono: true },
  { id: 'snapshotter', x: M.x, y: 490, w: M.w, h: 70, tone: 'process', mono: true },
  { id: 'driverC', x: 715, y: 50, w: 115, h: 510, tone: 'store' },
  // the sample driver runs both parts in one pod (StatefulSet csi-hostpathplugin)
  { id: 'onePod', kind: 'note', x: 330, y: 606, w: 510, h: 54, tone: 'process', monoSub: true },

  // the node
  { id: 'node', kind: 'group', x: 880, y: 10, w: 310, h: 770, tone: 'kernel' },
  { id: 'registrar', x: R.x, y: 50, w: R.w, h: 56, tone: 'process', mono: true },
  { id: 'kubelet', x: R.x, y: 160, w: R.w, h: 60, tone: 'k8s', mono: true },
  { id: 'nodePlugin', x: R.x, y: 320, w: R.w, h: 70, tone: 'store' },
  { id: 'globalmount', x: R.x, y: 460, w: R.w, h: 64, tone: 'store', mono: true },
  { id: 'podDir', x: R.x, y: 580, w: R.w, h: 64, tone: 'store' },
  { id: 'container', x: R.x, y: 700, w: R.w, h: 64, tone: 'process' },

  // watches and calls of the controller part
  { id: 'eWatchPvc', kind: 'edge', from: 'pvc', to: 'provisioner', tone: 'k8s' },
  { id: 'eMakePv', kind: 'edge', from: 'provisioner', to: 'pv', tone: 'store' },
  { id: 'eCreate', kind: 'edge', from: 'provisioner', to: 'driverC', mono: true, tone: 'store' },
  { id: 'eMakeVa', kind: 'edge', from: 'adc', to: 'va', tone: 'k8s' },
  { id: 'eWatchVa', kind: 'edge', from: 'va', to: 'attacher', tone: 'k8s' },
  { id: 'ePublishC', kind: 'edge', from: 'attacher', to: 'driverC', mono: true, tone: 'store' },
  { id: 'eExpand', kind: 'edge', from: 'resizer', to: 'driverC', mono: true, tone: 'store' },
  { id: 'eSnap', kind: 'edge', from: 'snapshotter', to: 'driverC', mono: true, tone: 'store' },

  // the node side
  { id: 'eRegister', kind: 'edge', from: 'registrar', to: 'kubelet', tone: 'k8s' },
  { id: 'eStage', kind: 'edge', from: 'kubelet', to: 'nodePlugin', fromAt: [980, 220], toAt: [980, 320], labelAt: [980, 250], mono: true, tone: 'store' },
  { id: 'ePublishN', kind: 'edge', from: 'kubelet', to: 'nodePlugin', fromAt: [1090, 220], toAt: [1090, 320], labelAt: [1090, 290], mono: true, tone: 'store' },
  { id: 'eMount', kind: 'edge', from: 'nodePlugin', to: 'globalmount', tone: 'store' },
  { id: 'eBind', kind: 'edge', from: 'globalmount', to: 'podDir', tone: 'store' },
  { id: 'eData', kind: 'edge', from: 'podDir', to: 'container', tone: 'store' },
  { id: 'eCsiNode', kind: 'edge', from: 'kubelet', to: 'csinode', fromAt: [900, 205], via: [[865, 205], [865, 720]], toAt: [234, 720], labelAt: [560, 720], tone: 'k8s' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.csi',
  title: { ru: 'Драйвер CSI изнутри: кто что вызывает', en: 'A CSI driver from the inside: who calls what' },
  summary: {
    ru: 'Слева объекты API и kube-controller-manager, посередине под контроллерной части драйвера с вспомогательными контейнерами, справа узел с kubelet, узловым плагином и тремя каталогами, где видна одна и та же файловая система. Читайте сверху вниз: заявка, CreateVolume, VolumeAttachment и ControllerPublishVolume, затем NodeStageVolume и NodePublishVolume на узле. Подпись на линии называет вызов CSI или то, за каким объектом следит программа.',
    en: 'On the left are the API objects and kube-controller-manager, in the middle the controller pod of the driver with its sidecars, on the right a node with the kubelet, the node plugin and three directories where the same filesystem is visible. Read top to bottom: the claim, CreateVolume, VolumeAttachment and ControllerPublishVolume, then NodeStageVolume and NodePublishVolume on the node. The label on a line names the CSI call or the object a program watches.',
  },
  width: 1200,
  height: 790,
  items,
  text,
  concepts: ['deep.csi', 'deep.csi-controller', 'deep.csi-node', 'deep.csi-sidecar', 'deep.volume-attachment', 'deep.node-stage'],
};
