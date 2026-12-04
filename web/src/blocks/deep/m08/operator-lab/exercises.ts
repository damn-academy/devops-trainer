// The three exercises of the operator lab: the reconcile loop with status
// (lesson deep.operator-loop), the finalizer that cleans up the DNS record
// (lesson deep.finalizers) and the whole operator checked by the
// perturbation scenario (practice lesson deep.m08.lab-operator). Each has
// the code the learner starts from and a reference solution the tests run.
// Code and comments are in English, like code in any repository.

import { bi, type Bi } from '../../../../core/i18n';
import type { Cluster } from '../../../../engine/kube-lite/cluster';
import { blog, deploymentOf, FINALIZER, ownedBy, readyCondition, zoneRecord, type OperatorSim } from './engine';

export type ExerciseId = 'reconcile' | 'finalizer' | 'full';

export interface Exercise {
  id: ExerciseId;
  starter: string;
  solution: string;
  /** Buttons that change the world, in the order the lesson asks for them. */
  actions: { id: string; label: Bi; run: (c: Cluster) => void; when?: (s: OperatorSim) => boolean }[];
  /** The goal the operator must reach, as a sentence, and its check on the simulator. */
  goal: Bi;
  reached: (s: OperatorSim) => boolean;
  /** The full lab is judged by the scenario, not by a state. */
  scenario?: boolean;
}

const HEAD = `// reconcile(site, k) is called with the current Website every time its key
// leaves the work queue. Read the world with k.get / k.list, change it with
// k.create / k.update / k.delete, write the outcome with k.updateStatus.
// ownerRef(site) builds an owner reference; k.setCondition(site, {...}) sets
// a condition and returns true when something changed.
`;

const DESIRED = `  const ns = site.metadata.namespace;
  const name = site.metadata.name;
  const want = {
    apiVersion: 'apps/v1', kind: 'Deployment',
    metadata: { name, namespace: ns, ownerReferences: [ownerRef(site)] },
    spec: {
      replicas: site.spec.replicas,
      selector: { matchLabels: { 'web.example.com/site': name } },
      template: { metadata: { labels: { 'web.example.com/site': name } },
                  spec: { containers: [{ name: 'web', image: site.spec.image }] } },
    },
  };
  const have = k.get('Deployment', ns, name);
`;

const DEPLOY = `  if (!have) k.create(want);
  else if (have.spec.replicas !== want.spec.replicas) {
    have.spec.replicas = want.spec.replicas;
    k.update(have);
  }
`;

const STATUS = `  const ready = !!have && (have.status && have.status.readyReplicas || 0) === site.spec.replicas;
  const changed = k.setCondition(site, ready
    ? { type: 'Ready', status: 'True', reason: 'Available', message: 'all replicas are ready' }
    : { type: 'Ready', status: 'False', reason: 'Progressing', message: 'waiting for the replicas' });
  if (changed) k.updateStatus(site);
`;

const RECORD = `  const zone = k.get('ConfigMap', 'dns', 'zone');
  const key = ns + '.' + name;
`;

const CLEANUP = `  if (site.metadata.deletionTimestamp) {
    if (zone.data && zone.data[key]) { delete zone.data[key]; k.update(zone); }
    site.metadata.finalizers = (site.metadata.finalizers || []).filter((f) => f !== '${FINALIZER}');
    k.update(site);
    return;
  }
  if (!(site.metadata.finalizers || []).includes('${FINALIZER}')) {
    site.metadata.finalizers = [...(site.metadata.finalizers || []), '${FINALIZER}'];
    k.update(site);
    return;
  }
`;

const WRITE_RECORD = `  if (!zone.data || zone.data[key] !== site.spec.domain) {
    zone.data = Object.assign({}, zone.data, { [key]: site.spec.domain });
    k.update(zone);
  }
`;

const RECONCILE_SOLUTION = `${HEAD}function reconcile(site, k) {
${DESIRED}${DEPLOY}${STATUS}}
`;

const FINALIZER_SOLUTION = `${HEAD}function reconcile(site, k) {
${DESIRED}${RECORD}${CLEANUP}${WRITE_RECORD}${DEPLOY}${STATUS}}
`;

const blogExists = (s: OperatorSim) => !!s.website();

export const EXERCISES: Record<ExerciseId, Exercise> = {
  reconcile: {
    id: 'reconcile',
    starter: `${HEAD}function reconcile(site, k) {
${DESIRED}  // 1. No Deployment yet: create want. It exists but its replicas differ
  //    from site.spec.replicas: change have.spec.replicas and k.update(have).

  // 2. Report: set the Ready condition (True when have.status.readyReplicas
  //    equals site.spec.replicas, False otherwise) and, only if
  //    k.setCondition returned true, write it with k.updateStatus(site).

}
`,
    solution: RECONCILE_SOLUTION,
    actions: [
      { id: 'create', label: bi('Создать Website blog на 2 копии', 'Create Website blog with 2 replicas'), run: (c) => void c.create(blog(2)), when: (s) => !blogExists(s) },
      { id: 'scale', label: bi('Изменить в Website blog число копий на 4', 'Change Website blog to 4 replicas'), run: (c) => void c.patch('Website', 'default', 'blog', { spec: { replicas: 4 } }), when: blogExists },
      { id: 'delete-deploy', label: bi('Удалить Deployment blog вручную', 'Delete Deployment blog by hand'), run: (c) => void c.delete('Deployment', 'default', 'blog'), when: (s) => !!deploymentOf(s) },
    ],
    goal: bi(
      'Website blog просит 4 копии, Deployment blog с владельцем Website держит 4 копии, а в status есть условие Ready для текущего поколения.',
      'Website blog asks for 4 replicas, Deployment blog owned by the Website keeps 4, and status has the Ready condition for the current generation.',
    ),
    reached: (s) => {
      const site = s.website();
      const d = deploymentOf(s);
      return site?.spec.replicas === 4 && d?.spec.replicas === 4 && ownedBy(d, site) && readyCondition(site)?.observedGeneration === site?.metadata.generation;
    },
  },
  finalizer: {
    id: 'finalizer',
    starter: `${HEAD}function reconcile(site, k) {
${DESIRED}${RECORD}  // 1. Being deleted (site.metadata.deletionTimestamp is set): remove the
  //    record zone.data[key] and k.update(zone), then remove
  //    '${FINALIZER}' from site.metadata.finalizers and k.update(site). Return.
  // 2. Not deleted and no finalizer yet: add it, k.update(site), return.

${WRITE_RECORD}${DEPLOY}${STATUS}}
`,
    solution: FINALIZER_SOLUTION,
    actions: [
      { id: 'create', label: bi('Создать Website blog', 'Create Website blog'), run: (c) => void c.create(blog(2)), when: (s) => !blogExists(s) },
      { id: 'delete-site', label: bi('Удалить Website blog', 'Delete Website blog'), run: (c) => void c.delete('Website', 'default', 'blog'), when: blogExists },
    ],
    goal: bi(
      'Website blog создан и удалён: записи blog в зоне DNS больше нет, Deployment удалён вместе с ним, а сам Website исчез, потому что оператор снял свой finalizer.',
      'Website blog was created and deleted: the blog record is gone from the DNS zone, the Deployment went with it, and the Website itself disappeared because the operator removed its finalizer.',
    ),
    reached: (s) => s.c.timeline.some((t) => t.type === 'DELETED' && t.kind === 'Website' && t.name === 'blog') && s.c.timeline.some((t) => t.kind === 'Website' && t.name === 'blog' && t.type === 'MODIFIED') && zoneRecord(s) === undefined && !deploymentOf(s) && s.calls > 0,
  },
  full: {
    id: 'full',
    starter: `${HEAD}// The whole operator: the Deployment owned by the Website, the record
// zone.data[namespace + '.' + name] = site.spec.domain in the ConfigMap
// 'zone' of the namespace 'dns' with the finalizer '${FINALIZER}',
// and the Ready condition. "Run the scenario" checks it.
function reconcile(site, k) {

}
`,
    solution: FINALIZER_SOLUTION,
    actions: [
      { id: 'create', label: bi('Создать Website blog', 'Create Website blog'), run: (c) => void c.create(blog(2)), when: (s) => !blogExists(s) },
      { id: 'scale', label: bi('Изменить в Website blog число копий на 4', 'Change Website blog to 4 replicas'), run: (c) => void c.patch('Website', 'default', 'blog', { spec: { replicas: 4 } }), when: blogExists },
      { id: 'delete-deploy', label: bi('Удалить Deployment blog вручную', 'Delete Deployment blog by hand'), run: (c) => void c.delete('Deployment', 'default', 'blog'), when: (s) => !!deploymentOf(s) },
      { id: 'delete-site', label: bi('Удалить Website blog', 'Delete Website blog'), run: (c) => void c.delete('Website', 'default', 'blog'), when: blogExists },
    ],
    goal: bi('Сценарий проверки проходит целиком: все двенадцать свойств выполнены.', 'The check scenario passes in full: all twelve properties hold.'),
    reached: () => false,
    scenario: true,
  },
};

/** The properties of the scenario, as the widget names them. */
export const PROPERTIES: Record<string, Bi> = {
  owned: bi('Оператор создал Deployment на 2 копии и записал Website его владельцем.', 'The operator created a Deployment with 2 replicas and recorded the Website as its owner.'),
  finalizer: bi('На Website стоит finalizer оператора.', 'The Website carries the operator’s finalizer.'),
  record: bi('В зоне DNS есть запись blog.example.com.', 'The DNS zone has the record blog.example.com.'),
  status: bi('В status есть условие Ready для текущего поколения.', 'Status has the Ready condition for the current generation.'),
  repair: bi('Удалённый вручную Deployment вернулся.', 'The Deployment deleted by hand came back.'),
  follow: bi('Число копий в Deployment выросло до 4 вслед за spec.replicas.', 'The Deployment followed spec.replicas = 4.'),
  generation: bi('observedGeneration в условии сравнялся с новым поколением spec.', 'observedGeneration caught up with the new spec generation.'),
  idle: bi('После перезапуска оператор, которому нечего менять, ничего не записал.', 'After a restart the operator, with nothing to change, wrote nothing.'),
  single: bi('У Website один Deployment, дублей нет.', 'The Website has exactly one Deployment, no duplicates.'),
  gone: bi('Удалённый Website исчез: оператор снял свой finalizer.', 'The deleted Website disappeared: the operator removed its finalizer.'),
  unrecorded: bi('Записи blog в зоне DNS больше нет.', 'The blog record is gone from the DNS zone.'),
  collected: bi('Сборщик мусора удалил Deployment вслед за Website.', 'The garbage collector deleted the Deployment after the Website.'),
};
