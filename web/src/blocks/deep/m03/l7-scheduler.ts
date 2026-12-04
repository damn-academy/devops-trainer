// Module 3, lesson 7 «Распорядитель зала: планировщик пишет nodeName»
// (text-1.ru.md, Урок 7). Core idea: the scheduler is the maître d' who only
// writes a table number on the guest's card; the waiter of that table (the
// kubelet) does the serving. How the table is chosen is module 4.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, howto, quiz, realOnly, step, summary, text } from './shared';

export const SCHEDULER_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-pending',
    bi('Под висит в состоянии Pending, поле `spec.nodeName` пустое, в событиях пода нет ни одной записи от планировщика. Что проверить первым?', 'A pod hangs in Pending, `spec.nodeName` is empty, and the pod’s events have no record from the scheduler. What do you check first?'),
    options(
      [bi('Работает ли планировщик и совпадает ли `spec.schedulerName` пода с его именем.', 'Whether the scheduler is running and whether the pod’s `spec.schedulerName` matches its name.'), bi('Планировщик, который увидел под и не нашёл узла, пишет событие FailedScheduling. Если событий нет, под не видел никто: планировщик не работает или под ждёт другого планировщика.', 'A scheduler that saw the pod and found no node writes a FailedScheduling event. If there are no events, nobody saw the pod: the scheduler is not running, or the pod waits for another scheduler.')],
      [bi('Хватает ли на узлах памяти и процессора для запросов `resources.requests` этого пода.', 'Whether the nodes have enough memory and CPU for this pod’s `resources.requests`.'), bi('Нехватку ресурсов планировщик описал бы в событии FailedScheduling. Раз событий нет, до подбора узла дело не дошло.', 'The scheduler would describe a lack of resources in a FailedScheduling event. Since there are no events, it never got as far as picking a node.')],
      [bi('Скачан ли образ на узел.', 'Whether the image has been pulled to the node.'), bi('Образ скачивает kubelet уже после того, как под получил узел. Пока `nodeName` пуст, ни один kubelet под не видит.', 'The kubelet pulls the image after the pod has got a node. While `nodeName` is empty, no kubelet sees the pod.')],
    ),
    ['deep.scheduler'],
  ),
];

const pod = (name: string, extra: string) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
${extra}  containers:
    - name: web
      image: trainer/web:1.0
`;
const LONELY = pod('lonely', '  schedulerName: my-scheduler\n');
const PINNED = pod('pinned', '  nodeName: NODE\n');
const BINDING = `apiVersion: v1
kind: Binding
metadata:
  name: lonely
target:
  apiVersion: v1
  kind: Node
  name: NODE
`;

const IMG = { images: ['trainer/web:1.0'] };
const BIND = realOnly(
  'Симулятор не принимает объекты Binding, которыми планировщик записывает узел в под, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'The simulator does not accept the Binding objects the scheduler uses to write a node into a pod, so the task is checked only on the real cluster in the tab.',
);

const k8s = (f: Facts) => (f as unknown as { k8s?: K8sFacts }).k8s;
const onRealNode = (name: string) => (f: Facts) => {
  const p = k8s(f)?.pods.find((x) => x.name === name);
  return !!p && (k8s(f)?.nodes ?? []).some((n) => n.name === p.node);
};

export const schedulerBind: Lesson = {
  id: 'deep.scheduler-bind',
  block: 'deep',
  title: bi('Распорядитель зала: планировщик пишет nodeName', 'The maître d’: the scheduler writes nodeName'),
  summary: bi(
    'Планировщик (kube-scheduler) следит за подами с пустым полем spec.nodeName, выбирает каждому узел и записывает его имя в под запросом Binding. Больше он ничего не делает: контейнеры запускает kubelet того узла, чьё имя появилось в поде. Под, который ждёт другого планировщика, остаётся в Pending, а под с заранее заполненным nodeName планировщик не трогает.',
    'The scheduler (kube-scheduler) watches pods with an empty spec.nodeName, picks a node for each and writes its name into the pod with a Binding request. It does nothing else: the containers are started by the kubelet of the node whose name appeared in the pod. A pod that waits for another scheduler stays Pending, and the scheduler leaves alone a pod whose nodeName is filled in beforehand.',
  ),
  introduces: ['deep.scheduler'],
  uses: ['deep.k8s-controller', 'deep.watch', 'deep.spec-status', 'deep.apiserver', 'deep.events', 'deep.pod-phase'],
  tier: 'core',
  minutes: 24,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.scheduler, M.assignPod]),
  sections: [
    text(
      'idea',
      'Контроллеры создают поды, но в бланке нового пода не написано, на какой машине он будет работать. Представьте ресторан. Гости приходят и ждут у входа. Распорядитель зала смотрит на каждого нового гостя, выбирает свободный стол и пишет его номер на карточке гостя. Еду гость получает не от распорядителя, а от официанта того стола, номер которого написан на карточке. Распорядитель никого не кормит, он только рассаживает.\n\nВ Kubernetes распорядитель — [[deep.scheduler|планировщик]] (kube-scheduler), карточка гостя — под, номер стола — поле `spec.nodeName`, а официант — kubelet узла. Планировщик через watch видит поды с пустым `nodeName`, выбирает узел и записывает его имя особым запросом, привязкой (Binding). Как он выбирает узел, разбирает четвёртый модуль, а в этом уроке важно другое: кроме этой записи планировщик ничего не делает.',
      'Controllers create pods, but a new pod’s form does not say on which machine it will run. Picture a restaurant. Guests arrive and wait at the entrance. The maître d’ looks at every new guest, picks a free table and writes its number on the guest’s card. The guest gets food not from the maître d’ but from the waiter of the table written on the card. The maître d’ feeds nobody; he only seats people.\n\nIn Kubernetes the maître d’ is the [[deep.scheduler|scheduler]] (kube-scheduler), the guest’s card is the pod, the table number is the `spec.nodeName` field, and the waiter is the node’s kubelet. Through a watch the scheduler sees pods with an empty `nodeName`, picks a node and writes its name with a special request, a Binding. How it picks the node is the topic of module 4; what matters in this lesson is that apart from this write the scheduler does nothing.',
      'hook',
    ),
    howto(
      'seat-how',
      'В домашнем каталоге лежат три файла. `lonely.yaml` описывает под, который просит планировщик с именем `my-scheduler`, которого в кластере нет. `pinned.yaml` описывает под с заранее заполненным `nodeName`, а `binding.yaml` — привязку пода `lonely` к узлу. Вместо `NODE` в двух последних файлах нужно подставить имя узла из `kubectl get nodes`, например командой `sed -i "s/NODE/имя-узла/" pinned.yaml`.',
      'The home directory holds three files. `lonely.yaml` describes a pod that asks for a scheduler named `my-scheduler`, which the cluster does not have. `pinned.yaml` describes a pod with `nodeName` filled in beforehand, and `binding.yaml` a binding of the pod `lonely` to a node. In the last two files `NODE` has to be replaced with a node name from `kubectl get nodes`, for example with `sed -i "s/NODE/node-name/" pinned.yaml`.',
    ),
    step('seat', cluster({ files: { 'lonely.yaml': LONELY, 'pinned.yaml': PINNED, 'binding.yaml': BINDING } }), [
      {
        id: 'lonely',
        prompt: bi('Создайте под из `lonely.yaml` и убедитесь, что он остаётся в Pending с пустым узлом: распорядитель `my-scheduler` в зал не пришёл, а штатный планировщик чужих гостей не рассаживает.', 'Create the pod from `lonely.yaml` and make sure it stays Pending with an empty node: the maître d’ `my-scheduler` has not come, and the default scheduler does not seat other schedulers’ guests.'),
        check: { when: "k8s.pods[name=lonely][phase=Pending][node='']#=1" },
        chips: 'kubectl apply -f lonely.yaml',
        concepts: ['deep.scheduler'],
        real: IMG,
      },
      {
        id: 'pinned',
        prompt: bi('Подставьте в `pinned.yaml` имя настоящего узла и создайте под. Посмотрите командой `kubectl get pod pinned -o wide`, что под сразу получил узел без всякого планировщика.', 'Put a real node’s name into `pinned.yaml` and create the pod. See with `kubectl get pod pinned -o wide` that the pod got its node at once, without any scheduler.'),
        check: {
          when: onRealNode('pinned'),
          fail: [{ if: "k8s.pods[name=pinned][node=NODE]#=1", say: bi('В поле `nodeName` осталось слово `NODE`, а узла с таким именем нет. Удалите под, подставьте имя из `kubectl get nodes` и создайте его снова.', 'The `nodeName` field still says `NODE`, and there is no node with that name. Delete the pod, put in a name from `kubectl get nodes` and create it again.') }],
        },
        chips: 'kubectl apply -f pinned.yaml',
        concepts: ['deep.scheduler'],
        real: IMG,
      },
      {
        id: 'bind',
        prompt: bi('Поработайте распорядителем сами: подставьте имя узла в `binding.yaml` и создайте привязку командой `kubectl create -f binding.yaml`. Под `lonely` получит узел, и его контейнер запустит kubelet.', 'Be the maître d’ yourself: put a node name into `binding.yaml` and create the binding with `kubectl create -f binding.yaml`. The pod `lonely` gets a node, and the kubelet starts its container.'),
        check: { when: onRealNode('lonely') },
        chips: 'kubectl create -f binding.yaml',
        concepts: ['deep.scheduler'],
        real: { ...BIND, images: ['trainer/web:1.0'] },
      },
    ]),
    text(
      'after',
      'Последний шаг показал всю работу планировщика целиком: одна запись в один под. После неё за дело берётся kubelet узла: он тоже следит за подами через watch, но только за теми, у которых в `nodeName` стоит его имя, и запускает их контейнеры так, как вы делали это в первом модуле. В рабочем кластере планировщик пишет об этом событие `Scheduled` с текстом `Successfully assigned default/<под> to <узел>`, а если узла не нашлось, событие `FailedScheduling` с причиной ([[deep.events|события]] разбирал второй модуль).\n\nОтсюда простой порядок разбора пода, который висит в фазе [[deep.pod-phase|Pending]]. Если `nodeName` пуст и событий от планировщика нет, планировщик пода не видел: он не работает, или под ждёт другого планировщика. Если `nodeName` пуст, а в событиях есть `FailedScheduling`, планировщик не нашёл подходящего узла, и причина написана в самом событии. Например, `0/3 nodes are available: 3 Insufficient cpu` значит, что под просит в `resources.requests` больше процессора, чем свободно на любом из трёх узлов. Если же `nodeName` заполнен, планировщик свою работу сделал, и дальше смотрят на kubelet и образ.',
      'The last task showed the scheduler’s whole job: one write into one pod. After it the node’s kubelet takes over: it also watches pods, but only those whose `nodeName` holds its name, and starts their containers the way you did it in module 1. In a production cluster the scheduler records a `Scheduled` event with the text `Successfully assigned default/<pod> to <node>`, and if no node was found, a `FailedScheduling` [[deep.events|event]] with the reason (module 2 covered events).\n\nThis gives a simple order for examining a pod that hangs in the [[deep.pod-phase|Pending]] phase. An empty `nodeName` and no events: the scheduler has not seen the pod, either because it is not running or because the pod waits for another scheduler. An empty `nodeName` and `FailedScheduling`: the scheduler found no node, and the reason is in the event. For example, `0/3 nodes are available: 3 Insufficient cpu` means that the pod asks in `resources.requests` for more CPU than is free on any of the three nodes. A filled-in `nodeName`: the scheduler has done its part, and you look at the kubelet and the image next.',
    ),
    quiz('check', 'deep.q.m03-pending'),
    summary(
      'Планировщик — распорядитель зала: он видит поды с пустым `nodeName`, выбирает узел и записывает его имя привязкой. Контейнеры запускает kubelet выбранного узла. Под, который просит другой планировщик, ждёт в Pending, под с готовым `nodeName` планировщик пропускает. В следующем уроке посмотрим, как участники control plane договариваются, кто из нескольких копий работает: на аренды.',
      'The scheduler is the maître d’: it sees pods with an empty `nodeName`, picks a node and writes its name with a binding. The kubelet of the chosen node starts the containers. A pod that asks for another scheduler waits in Pending, and the scheduler skips a pod with `nodeName` already set. In the next lesson we look at how the participants of the control plane agree which of several copies works: at leases.',
    ),
  ],
};
