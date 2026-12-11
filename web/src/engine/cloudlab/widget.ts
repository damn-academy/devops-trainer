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
  if (failover) rows.push([bi("От выключения узла до нового основного экземпляра", 'From power-off to a new primary'), failover]);
  const back = secondsBetween(done, 'nuke', 'flux-back');
  if (back) rows.push([bi("От nuke до возвращения приложения из git", 'From the nuke to the app back from git'), back]);
  const restore = secondsBetween(done, 'nuke', 'restored');
  if (restore) rows.push([bi("От nuke до восстановленной базы", 'From the nuke to the restored database'), restore]);
  return {
    rows,
    lessons: [
      [bi("Kubernetes — это цикл согласования", 'Kubernetes is a reconciliation loop'), bi("Вы удалили под, и контроллер создал его заново, потому что желаемое число подов не изменилось.", 'You deleted a pod and a controller recreated it, because the desired count did not change.')],
      [bi("Управляемая база данных — это оператор", 'A managed database is an operator'), bi("CloudNativePG превратил один манифест в три экземпляра базы на трёх узлах вместе с их объектами Secret, а когда узел основного экземпляра отключился, назначил основным одну из реплик.", 'CloudNativePG turned one manifest into three instances on three nodes with their Secrets, and promoted a replica when its node died.')],
      [bi("Автомасштабирование — это цикл с обратной связью", 'Autoscaling is a feedback loop'), bi("HPA менял число реплик по метрикам, реплики появлялись с задержкой, новые поды ждали в состоянии Pending, пока на узлах не было места, а после нагрузки их число снова уменьшилось.", 'Metrics drove the autoscaler, replicas followed with a delay, pods waited in Pending when the nodes were full, and scaled down after the load.')],
      [bi("Состояние хранится в etcd, в git и в резервных копиях", 'State lives in etcd, git and backups'), bi("Команда nuke удалила из etcd все объекты вашего приложения. Flux собрал приложение заново из git, а заказы вернула только резервная копия.", 'The nuke emptied etcd of your app. Flux rebuilt the app from git, and only the backup brought the orders back.')],
    ],
  };
}

export const CLOUD_WORKSHOP: WorkshopDef<StepFacts> = {
  landing: {
    title: bi("Построить и сломать облако за 90 минут", 'Build and break a cloud in 90 minutes'),
    intro: bi("В этой вкладке браузера работает настоящий кластер Kubernetes с тремя узлами, оператором баз данных, GitOps и автомасштабированием. Вы построите маленькое облако для приложения DuckEats, нагрузите его, выключите один из узлов, удалите всё и восстановите обратно. Вся работа идёт в терминале.", 'You get a real Kubernetes cluster in this browser tab, with three nodes, a database operator, GitOps and autoscaling. You will build a small cloud for the DuckEats app, load it, pull the plug on a node, delete everything, and bring it back. Everything happens in the terminal.'),
    note: bi("При первом запуске лаборатория загружает около 25 МБ и занимает около 1,5 ГБ памяти, поэтому закройте другие тяжёлые вкладки. После этого она работает и без интернета. Удобнее всего проходить её в браузере на ноутбуке.", 'The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.'),
    start: bi("Запустить лабораторию", 'Start the lab'),
  },
  parts: PARTS,
  stage: () => cloudStage({
    loading: t(bi("Kubernetes загружается…", 'Loading Kubernetes…')),
    nodes: t(bi("Узлы", 'Nodes')),
    smaller: t(bi("Текст мельче", 'Smaller text')),
    bigger: t(bi("Текст крупнее", 'Bigger text')),
    biggerTitle: t(bi("Текст крупнее (для проектора)", 'Bigger text (projector)')),
  }),
  typeLabel: bi("Набрать в терминале", 'Type it into the terminal'),
  goalsNote: bi("Цели отмечаются сами, когда кластер приходит в нужное состояние. Щёлкните по цели, чтобы увидеть подсказку.", 'Goals tick themselves when the cluster shows them. Click a goal for a hint.'),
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
