// The interactive part of the workshop "Build and break a cloud in 90
// minutes" (#/workshop/build-and-break-a-cloud/run): the workshop shell
// (engine/workshop) with the parts of steps.ts and the Kubernetes stage of
// stage.ts. Heavy parts (kube.wasm, xterm) load only after Start.
//
// Every learner-visible text is a bi(ru, en) pair. The ru side holds the
// English text until a translator replaces it; terminal output and command
// names stay English in both languages.

import { bi, t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { mountWorkshop, secondsBetween } from '../workshop/shell';
import type { Recap, WorkshopDef } from '../workshop/types';
import { cloudStage } from './stage';
import { PARTS, type Part, type StepFacts } from './steps';
import './cloudlab.css';

function recap(done: Map<string, number>): Recap {
  const rows: Recap['rows'] = [];
  const failover = secondsBetween(done, 'kill-primary', 'failover');
  if (failover) rows.push([bi('From power-off to a new primary', 'From power-off to a new primary'), failover]);
  const back = secondsBetween(done, 'nuke', 'flux-back');
  if (back) rows.push([bi('From the nuke to the app back from git', 'From the nuke to the app back from git'), back]);
  const restore = secondsBetween(done, 'nuke', 'restored');
  if (restore) rows.push([bi('From the nuke to the restored database', 'From the nuke to the restored database'), restore]);
  return {
    rows,
    lessons: [
      [bi('Kubernetes is a reconciliation loop', 'Kubernetes is a reconciliation loop'), bi('You deleted a pod and a controller recreated it, because the desired count did not change.', 'You deleted a pod and a controller recreated it, because the desired count did not change.')],
      [bi('A managed database is an operator', 'A managed database is an operator'), bi('CloudNativePG turned one manifest into three instances on three nodes with their Secrets, and promoted a replica when its node died.', 'CloudNativePG turned one manifest into three instances on three nodes with their Secrets, and promoted a replica when its node died.')],
      [bi('Autoscaling is a feedback loop', 'Autoscaling is a feedback loop'), bi('Metrics drove the autoscaler, replicas followed with a delay, pods waited in Pending when the nodes were full, and scaled down after the load.', 'Metrics drove the autoscaler, replicas followed with a delay, pods waited in Pending when the nodes were full, and scaled down after the load.')],
      [bi('State lives in etcd, git and backups', 'State lives in etcd, git and backups'), bi('The nuke emptied etcd of your app. Flux rebuilt the app from git, and only the backup brought the orders back.', 'The nuke emptied etcd of your app. Flux rebuilt the app from git, and only the backup brought the orders back.')],
    ],
  };
}

export const CLOUD_WORKSHOP: WorkshopDef<StepFacts> = {
  landing: {
    title: bi('Build and break a cloud in 90 minutes', 'Build and break a cloud in 90 minutes'),
    intro: bi('You get a real Kubernetes cluster in this browser tab, with three nodes, a database operator, GitOps and autoscaling. You will build a small cloud for the DuckEats app, load it, pull the plug on a node, delete everything, and bring it back. Everything happens in the terminal.', 'You get a real Kubernetes cluster in this browser tab, with three nodes, a database operator, GitOps and autoscaling. You will build a small cloud for the DuckEats app, load it, pull the plug on a node, delete everything, and bring it back. Everything happens in the terminal.'),
    note: bi('The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.', 'The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.'),
    start: bi('Start the lab', 'Start the lab'),
  },
  parts: PARTS,
  stage: () => cloudStage({
    loading: t(bi('Loading Kubernetes…', 'Loading Kubernetes…')),
    nodes: t(bi('Nodes', 'Nodes')),
    smaller: t(bi('Smaller text', 'Smaller text')),
    bigger: t(bi('Bigger text', 'Bigger text')),
    biggerTitle: t(bi('Bigger text (projector)', 'Bigger text (projector)')),
  }),
  typeLabel: bi('Type it into the terminal', 'Type it into the terminal'),
  goalsNote: bi('Goals tick themselves when the cluster shows them. Click a goal for a hint.', 'Goals tick themselves when the cluster shows them. Click a goal for a hint.'),
  recap,
  partKey: 'cloud90.part',
  debugGlobal: '__cloud90Steps',
  describe: 'Build and break a cloud lab',
};

export function mountCloud90(root: HTMLElement): Mounted {
  return mountWorkshop(root, CLOUD_WORKSHOP);
}

export function partById(id: string): Part | undefined {
  return PARTS.find((p) => p.id === id);
}
