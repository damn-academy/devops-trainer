// The interactive part of the workshop "Build and break a cloud in 90
// minutes" (#/workshop/build-and-break-a-cloud/run): the workshop shell
// (engine/workshop) with the parts of steps.ts and the Kubernetes stage of
// stage.ts. Heavy parts (kube.wasm, xterm) load only after Start.

import { t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { mountWorkshop, secondsBetween } from '../workshop/shell';
import type { Recap, WorkshopDef } from '../workshop/types';
import { cloudStage } from './stage';
import { PARTS, type Part, type StepFacts } from './steps';
import './cloudlab.css';

function recap(done: Map<string, number>): Recap {
  const rows: Recap['rows'] = [];
  const failover = secondsBetween(done, 'kill-primary', 'failover');
  if (failover) rows.push(['From power-off to a new primary', failover]);
  const back = secondsBetween(done, 'nuke', 'flux-back');
  if (back) rows.push(['From the nuke to the app back from git', back]);
  const restore = secondsBetween(done, 'nuke', 'restored');
  if (restore) rows.push(['From the nuke to the restored database', restore]);
  return {
    rows,
    lessons: [
      ['Kubernetes is a reconciliation loop', 'You deleted a pod and a controller recreated it, because the desired count did not change.'],
      ['A managed database is an operator', 'CloudNativePG turned one manifest into three instances on three nodes with their Secrets, and promoted a replica when its node died.'],
      ['Autoscaling is a feedback loop', 'Metrics drove the autoscaler, replicas followed with a delay, pods waited in Pending when the nodes were full, and scaled down after the load.'],
      ['State lives in etcd, git and backups', 'The nuke emptied etcd of your app. Flux rebuilt the app from git, and only the backup brought the orders back.'],
    ],
  };
}

export const CLOUD_WORKSHOP: WorkshopDef<StepFacts> = {
  landing: {
    title: 'Build and break a cloud in 90 minutes',
    intro: 'You get a real Kubernetes cluster in this browser tab, with three nodes, a database operator, GitOps and autoscaling. You will build a small cloud for the DuckEats app, load it, pull the plug on a node, delete everything, and bring it back. Everything happens in the terminal.',
    note: 'The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.',
    start: 'Start the lab',
  },
  parts: PARTS,
  stage: () => cloudStage({
    loading: t('Loading Kubernetes…'),
    nodes: t('Nodes'),
    smaller: t('Smaller text'),
    bigger: t('Bigger text'),
    biggerTitle: t('Bigger text (projector)'),
  }),
  typeLabel: 'Type it into the terminal',
  goalsNote: 'Goals tick themselves when the cluster shows them. Click a goal for a hint.',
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
