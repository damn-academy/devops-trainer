// The final lesson of module 3, deep.m03.final: the module quiz (design/10
// §4.1: 4–6 items of at least two types, an application item), the module's
// documentation task and the link to the module exam (exam.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { deployment, podUids } from './lab-common';
import { M, src } from './sources';
import { cluster, text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m03-chain-order',
    kind: 'order',
    prompt: bi('Вы применили новый Deployment `shop`. Расставьте по порядку, что происходит в кластере, пока не запустятся контейнеры.', 'You applied a new Deployment `shop`. Put in order what happens in the cluster until the containers start.'),
    steps: [
      { id: 'store', text: bi('API-сервер записывает Deployment в etcd', 'the API server writes the Deployment into etcd') },
      { id: 'rs', text: bi('контроллер Deployment создаёт набор реплик', 'the Deployment controller creates a ReplicaSet') },
      { id: 'pods', text: bi('контроллер наборов реплик создаёт поды', 'the ReplicaSet controller creates the pods') },
      { id: 'bind', text: bi('планировщик записывает в каждый под имя узла', 'the scheduler writes a node name into every pod') },
      { id: 'run', text: bi('kubelet выбранного узла запускает контейнеры', 'the kubelet of the chosen node starts the containers') },
    ],
    concepts: ['deep.deployment', 'deep.scheduler'],
  },
  {
    id: 'deep.q.m03-who-writes',
    kind: 'match',
    prompt: bi('Сопоставьте поле объекта с тем, кто его пишет.', 'Match each field of an object with who writes it.'),
    pairs: [
      { id: 'spec', left: '`spec.replicas`', right: bi('автор объекта', 'the object’s author') },
      { id: 'rv', left: '`metadata.resourceVersion`', right: bi('API-сервер', 'the API server') },
      { id: 'node', left: '`spec.nodeName`', right: bi('планировщик', 'the scheduler') },
      { id: 'owner', left: '`metadata.ownerReferences`', right: bi('контроллер, создавший объект', 'the controller that created the object') },
    ],
    concepts: ['deep.spec-status', 'deep.owner-reference'],
  },
  {
    id: 'deep.q.m03-orphan-cmd',
    kind: 'fill-command',
    prompt: bi('Удалите Deployment `shop` так, чтобы его набор реплик и поды остались работать.', 'Delete the Deployment `shop` so that its ReplicaSet and pods keep running.'),
    template: 'kubectl delete deployment shop ___',
    answers: ['--cascade=orphan', '--cascade orphan'],
    misconceptions: [
      { match: '--cascade=foreground', why: bi('При `foreground` сборщик мусора удаляет детей первыми, а владельца после них.', 'With `foreground` the garbage collector deletes the children first and the owner after them.') },
      { match: '--cascade=background', why: bi('`background` — способ по умолчанию: дети удаляются следом за владельцем.', '`background` is the default: the children are deleted after the owner.') },
    ],
    concepts: ['deep.gc'],
  },
  mcq(
    'deep.q.m03-two-etcd',
    bi('Для надёжности к одному участнику etcd добавили второй. Как изменилась устойчивость кластера к отказу машины?', 'For reliability a second etcd member was added to one. How did the cluster’s tolerance of a machine failure change?'),
    options(
      [bi('Стала хуже: машин, способных остановить запись, стало две.', 'It got worse: there are now two machines that can stop writes.'), bi('Большинство из двух — два, поэтому кластер из двух участников не переживает ни одного отказа. Устойчивость к одному отказу дают три участника.', 'A majority of two is two, so a cluster of two members survives no failure. Tolerance of one failure takes three members.')],
      [bi('Стала лучше: теперь кластер переживает отказ любого одного участника, потому что у каждой записи есть вторая копия.', 'It got better: the cluster now survives the failure of any one member, because every write has a second copy.'), bi('Оставшийся один участник из двух — не большинство, и записи он принимать не станет.', 'The one remaining member of two is not a majority, and it does not accept writes.')],
      [bi('Не изменилась: кластер по-прежнему останавливает запись при отказе любой из машин, как и с одним участником.', 'It did not change: the cluster still stops writes when any machine fails, just as with one member.'), bi('Изменилась к худшему: раньше запись останавливал отказ одной машины, теперь — любой из двух.', 'It changed for the worse: before, the failure of one machine stopped writes; now that of either of two does.')],
    ),
    ['deep.quorum'],
  ),
  mcq(
    'deep.q.m03-ns-delete',
    bi('Вы удалили пространство имён Kubernetes `shop`. Что стало с процессами контейнеров его подов на узлах?', 'You deleted the Kubernetes namespace `shop`. What happened to the container processes of its pods on the nodes?'),
    options(
      [bi('Они завершились: удаление папки удаляет объекты в ней, а kubelet останавливает контейнеры удалённых подов.', 'They exited: deleting the folder deletes the objects in it, and the kubelet stops the containers of the deleted pods.'), bi('Пространство имён Kubernetes действует через объекты API. Процессы остановил kubelet, когда увидел, что объектов подов больше нет.', 'A Kubernetes namespace acts through API objects. The kubelet stopped the processes when it saw that the pod objects were gone.')],
      [bi('Ничего: пространство имён Kubernetes с процессами не связано.', 'Nothing: a Kubernetes namespace has no link to processes.'), bi('Напрямую не связано, но удаление папки удаляет поды, а за удалёнными подами kubelet останавливает контейнеры.', 'Not directly, but deleting the folder deletes the pods, and the kubelet stops the containers of deleted pods.')],
      [bi('Ядро уничтожило пространства имён процессов вместе с папкой Kubernetes, и все процессы в них завершились аварийно.', 'The kernel destroyed the processes’ namespaces together with the Kubernetes folder, and all processes in them crashed.'), bi('Пространство имён Kubernetes в ядро не попадает. Контейнеры остановил kubelet обычным порядком, сигналом TERM.', 'A Kubernetes namespace never reaches the kernel. The kubelet stopped the containers the ordinary way, with TERM.')],
    ),
    ['deep.k8s-namespace'],
  ),
];

const REPORT = deployment('report', 2);

export const final: Lesson = {
  id: 'deep.m03.final',
  block: 'deep',
  title: bi('Итоги модуля 3: проверка и экзамен', 'Module 3 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка из пяти вопросов занимает около десяти минут и повторяет главное из модуля: путь бланка от kubectl до контейнера, кто какое поле пишет, работу сборщика мусора, кворум etcd и пространства имён Kubernetes. После вопросов идёт задание по справке kubectl, а за ним урок ведёт к экзамену модуля.',
    'A five-question quiz of about ten minutes that goes over the main points of the module: a form’s path from kubectl to a container, who writes which field, the garbage collector, the etcd quorum and Kubernetes namespaces. After the questions comes a task with the kubectl help, and then the lesson leads to the module exam.',
  ),
  introduces: [],
  uses: ['deep.api-object', 'deep.spec-status', 'deep.gc', 'deep.quorum', 'deep.k8s-namespace', 'deep.scheduler'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.objects, M.gc, M.etcdFaq]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'docs',
      kind: 'docs',
      step: 'exit',
      mode: 'find',
      prompt: bi('Найдите в справке `kubectl delete`, какие значения принимает флаг, который выбирает, что сборщик мусора сделает с детьми удаляемого объекта. Затем удалите Deployment `report` так, чтобы его поды остались.', 'Find in the `kubectl delete` help which values the flag takes that chooses what the garbage collector does with the children of the deleted object. Then delete the Deployment `report` so that its pods stay.'),
      ref: { page: 'help/kubectl-delete', anchor: 'OPTIONS', line: '--cascade' },
      terminal: {
        setup: cluster({ manifests: [REPORT] }),
        task: {
          id: 'orphan',
          prompt: bi('Deployment `report` удалён, а два его пода продолжают работать.', 'The Deployment `report` is deleted, and its two pods keep running.'),
          check: { when: (f, start) => !(f as unknown as { k8s: { objects: { kind: string; metadata?: { name?: string } }[] } }).k8s.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'report') && podUids(f, 'report').split(',').filter(Boolean).length === 2 && (!start || podUids(f, 'report') === podUids(start, 'report')) },
          concepts: ['deep.gc'],
          real: { images: ['trainer/web:1.0'] },
        },
      },
    },
    text(
      'exam',
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.exam.m03). Экзамен рассчитан на 45 минут и состоит из шести карточек из трекера, причём у пяти из них свой кластер. Экзамен засчитан, если решены оба обязательных задания и набрано не меньше 70 процентов. Одна карточка требует того, чего в курсе не было, и решается по документации: на экзамене открыты справка kubectl, `kubectl explain` и страницы kubernetes.io. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the quiz is passed, go on to the [module exam](#/exam/deep.exam.m03). The exam takes 45 minutes and has six cards from the tracker, five of them with a cluster of their own. The exam is passed when both mandatory tasks are solved and the total reaches 70 percent. One card asks for something the course did not show and is solved with the documentation: the kubectl help, `kubectl explain` and the kubernetes.io pages are open during the exam. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};

