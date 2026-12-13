// The interactive part of the workshop "Kubernetes in 90 minutes"
// (#/workshop/kubernetes-in-90-minutes/run): the workshop shell
// (engine/workshop) with the introduction and parts of steps.ts and the
// Kubernetes stage of stage.ts. Heavy parts (kube.wasm, xterm) load only
// after Start.
//
// Every learner-visible text is a bi(ru, en) pair; terminal output and
// command names stay English in both languages.

import { bi, t } from '../../core/i18n';
import { productById } from '../../core/products';
import type { Mounted } from '../../core/types';
import { manifest } from '../workshop/manifest';
import { mountWorkshop, secondsBetween } from '../workshop/shell';
import type { Recap, WorkshopDef, WorkshopWidget } from '../workshop/types';
import { ANNOTATED, annotatedFile } from './annotations';
import { explain, LAB_ONLY } from './explain';
import { cloudStage } from './stage';
import { INTRO, PARTS, type Part, type StepFacts } from './steps';
import './cloudlab.css';

function recap(done: Map<string, number>): Recap {
  const rows: Recap['rows'] = [];
  const failover = secondsBetween(done, 'kill-primary', 'failover');
  if (failover) rows.push([bi("От выключения узла до нового основного экземпляра", 'From power-off to a new primary'), failover]);
  const back = secondsBetween(done, 'nuke', 'flux-back');
  if (back) rows.push([bi("От nuke до возвращения приложения из git", 'From the nuke until the app was back from git'), back]);
  const restore = secondsBetween(done, 'nuke', 'restored');
  if (restore) rows.push([bi("От nuke до восстановленной базы", 'From the nuke to the restored database'), restore]);
  return {
    rows,
    lessons: [
      [bi("Kubernetes — это reconcile loop", 'Kubernetes is a reconcile loop'), bi("Вы удалили под, и контроллер создал его заново, потому что желаемое число подов не изменилось. Циклу было всё равно, пришло это число из команды или из файла.", 'You deleted a pod and a controller recreated it, because the desired count did not change. The loop did not care whether that count came from a command or a file.')],
      [bi("Управляемая база данных — это оператор", 'A managed database is an operator'), bi("CloudNativePG превратил одно описание в три экземпляра базы на трёх узлах вместе с их объектами Secret, а когда узел основного экземпляра отключился, назначил основным одну из реплик.", 'CloudNativePG turned one description into three database instances on three nodes, together with their Secrets, and when the primary’s node went down, it promoted one of the replicas.')],
      [bi("Автомасштабирование — это цикл с обратной связью", 'Autoscaling is a feedback loop'), bi("HPA менял число реплик по метрикам, реплики появлялись с задержкой, новые поды ждали в состоянии Pending, пока на узлах не было места, а когда нагрузка прекратилась, число реплик снова уменьшилось.", 'Metrics drove the autoscaler, replicas followed with a delay, new pods waited in Pending while the nodes were full, and the replica count dropped again once the load ended.')],
      [bi("Состояние хранится в etcd, в git и в резервных копиях", 'State lives in etcd, git and backups'), bi("Команда nuke удалила из etcd все объекты вашего приложения. Flux собрал приложение заново из git, а заказы вернула только резервная копия.", 'The nuke command deleted every object of your app from etcd. Flux rebuilt the app from git, and only the backup brought the orders back.')],
    ],
  };
}

const product = productById('kubernetes-in-90-minutes');

/** Each annotated file opens in the drawer when the learner prints it with cat. */
const FILES: Record<string, { title: ReturnType<typeof bi>; widget: WorkshopWidget }> = Object.fromEntries(Object.keys(ANNOTATED).map((name) => [name, {
  title: bi(`${name}, строка за строкой`, `${name}, line by line`),
  widget: manifest({ id: `drawer-${name}`, title: bi(`${name}, строка за строкой`, `${name}, line by line`), files: [annotatedFile(name)], open: true }),
}]));

export const CLOUD_WORKSHOP: WorkshopDef<StepFacts> = {
  landing: {
    title: bi("Kubernetes за 90 минут: namespaces, reconcile loop, операторы, автомасштабирование и GitOps", 'Kubernetes in 90 minutes: namespaces, the reconcile loop, operators, autoscaling and GitOps'),
    intro: bi("Воркшоп идёт на живом кластере Kubernetes, который работает в этой вкладке браузера: три узла, оператор баз данных, GitOps и автомасштабирование. Вы построите маленькое облако для приложения DuckEats, нагрузите его, выключите один из узлов, удалите всё и восстановите. Работать вы будете в терминале, и к каждой команде и каждой строке YAML есть объяснение.", 'The workshop runs on a live Kubernetes cluster inside this browser tab, with three nodes, a database operator, GitOps and autoscaling. You build a small cloud for the DuckEats app, load it, power off a node, delete everything and bring it back. Everything happens in the terminal, and every command and every line of YAML comes with an explanation.'),
    learn: product?.workshop?.learn,
    learnTitle: bi("Что вы узнаете", 'What you will learn'),
    planTitle: bi("Как устроены 90 минут", 'How the 90 minutes go'),
    note: bi("При первом запуске лаборатория загружает около 25 МБ и занимает около 1,5 ГБ памяти, поэтому закройте другие тяжёлые вкладки. После этого она работает и без интернета. Удобнее всего проходить её в браузере на ноутбуке.", 'The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.'),
    start: bi("Запустить лабораторию", 'Start the lab'),
  },
  intro: INTRO,
  parts: PARTS,
  labCommands: { badge: bi("лаб", 'lab'), commands: LAB_ONLY },
  explain,
  files: FILES,
  stage: () => cloudStage({
    loading: t(bi("Kubernetes загружается…", 'Loading Kubernetes…')),
    nodes: t(bi("Узлы", 'Nodes')),
    smaller: t(bi("Текст мельче", 'Smaller text')),
    bigger: t(bi("Текст крупнее", 'Bigger text')),
    biggerTitle: t(bi("Текст крупнее (для проектора)", 'Bigger text (projector)')),
    newTerminal: t(bi("+ Терминал", '+ Terminal')),
    newTerminalTitle: t(bi("Открыть ещё один терминал (Ctrl+B, затем c). Ctrl+B и цифра переключают терминалы, Ctrl+B и x закрывают текущий.", 'Open another terminal (Ctrl+B, then c). Ctrl+B and a digit switch terminals; Ctrl+B and x closes the current one.')),
    terminal: t(bi("Терминал {n}", 'Terminal {n}')),
    closeTerminal: t(bi("Закрыть терминал", 'Close the terminal')),
    watchHint: t(bi("Ctrl+C — остановить наблюдение", 'Ctrl+C: stop watching')),
    lastMessage: t(bi("Лаборатория:", 'Lab:')),
  }),
  typeLabel: bi("Набрать в терминале", 'Type it into the terminal'),
  goalsNote: bi("Цели отмечаются сами, когда кластер приходит в нужное состояние. Щёлкните по цели, чтобы увидеть подсказку.", 'Each goal is ticked off automatically when the cluster reaches the required state. Click a goal to see a hint.'),
  recap,
  partKey: 'cloud90.part',
  debugGlobal: '__cloud90Steps',
  describe: 'Kubernetes in 90 minutes lab',
};

export function mountCloud90(root: HTMLElement): Mounted {
  return mountWorkshop(root, CLOUD_WORKSHOP);
}

export function partById(id: string): Part | undefined {
  return PARTS.find((p) => p.id === id);
}
