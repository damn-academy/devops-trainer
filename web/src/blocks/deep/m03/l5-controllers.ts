// Module 3, lesson 5 «Термостаты: контроллеры и цикл согласования»
// (text-1.ru.md, Урок 5). Core idea: a controller is a thermostat for one kind
// of objects: it compares the wish with the world and takes a step, whatever
// the reason for the difference. Then the chain Deployment → ReplicaSet →
// pods and a stopped kube-controller-manager (simulator: the tab cannot stop
// its own control plane).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, look, quiz, REAL_CP, SHARED_CP, simOnly, step, summary, text } from './shared';

export const CONTROLLERS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-level',
    bi('kube-controller-manager перезапускался минуту, и за это время из набора реплик на три пода удалили два пода. События об удалении контроллер пропустил. Что будет после запуска?', 'kube-controller-manager was restarting for a minute, and meanwhile two pods were deleted from a ReplicaSet of three. The controller missed the deletion events. What happens after it starts?'),
    options(
      [bi('Контроллер увидит один под вместо трёх и создаст два.', 'The controller sees one pod instead of three and creates two.'), bi('Контроллер сравнивает состояния целиком, а не пересчитывает события. Поэтому пропущенное событие ничего не меняет: разницу контроллер увидит при первом же проходе цикла.', 'The controller compares whole states rather than counting events. A missed event does not matter: the difference is visible on the very first round.')],
      [bi('Ничего: события пропущены, и контроллер о них не узнает.', 'Nothing: the events were missed, and the controller never learns of them.'), bi('Так работала бы система, управляемая событиями. Контроллеры Kubernetes управляются по уровню: они смотрят на то, что есть сейчас, а не на историю событий.', 'That is how an event-driven system would behave. Kubernetes controllers are level-triggered: they look at what is there now.')],
      [bi('API-сервер заметит, что контроллер не работает, и сам досоздаст недостающие поды по шаблону набора реплик.', 'The API server notices that the controller is down and creates the missing pods itself from the ReplicaSet’s template.'), bi('API-сервер только хранит объекты и ничего не исполняет. Поды создаёт контроллер набора реплик.', 'The API server only stores objects and carries out nothing. The ReplicaSet controller creates the pods.')],
    ),
    ['deep.reconcile'],
  ),
  mcq(
    'deep.q.m03-chain',
    bi('Вы создали Deployment `shop` на три реплики. Кто создаёт объекты подов?', 'You created the Deployment `shop` with three replicas. Who creates the pod objects?'),
    options(
      [bi('Контроллер наборов реплик, по набору, который создал контроллер Deployment.', 'The ReplicaSet controller, from the ReplicaSet that the Deployment controller created.'), bi('Контроллер Deployment заводит набор реплик, а поды по нему создаёт контроллер наборов реплик. Каждый видит только свой уровень.', 'The Deployment controller makes a ReplicaSet, and the ReplicaSet controller creates the pods from it. Each sees only its own level.')],
      [bi('Контроллер Deployment: он читает шаблон пода из Deployment и сразу создаёт все три пода сам.', 'The Deployment controller: it reads the pod template from the Deployment and creates all three pods at once itself.'), bi('Контроллер Deployment подов не создаёт: он управляет наборами реплик, и это позволяет ему держать старый и новый наборы во время обновления.', 'The Deployment controller creates no pods: it manages ReplicaSets, which lets it keep the old and the new ReplicaSet during an update.')],
      [bi('kubectl, когда отправляет Deployment.', 'kubectl, when it sends the Deployment.'), bi('kubectl отправляет один объект Deployment и на этом заканчивает. Остальное делают контроллеры уже после записи.', 'kubectl sends one Deployment object and is done. The rest is done by controllers after the write.')],
    ),
    ['deep.deployment', 'deep.replicaset'],
  ),
];

const SHOP = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      containers:
        - name: web
          image: trainer/web:1.0
`;

const IMG = { images: ['trainer/web:1.0'] };
const STOP = simOnly(
  'Control plane во вкладке нельзя остановить по частям, поэтому остановку kube-controller-manager показывает симулятор командой `cluster stop`. ' + REAL_CP[0],
  'The control plane in the tab cannot be stopped piece by piece, so the simulator shows a stopped kube-controller-manager with the `cluster stop` command. ' + REAL_CP[1],
  SHARED_CP,
);

export const controllers: Lesson = {
  id: 'deep.controllers',
  block: 'deep',
  title: bi('Термостаты: контроллеры и цикл согласования', 'Thermostats: controllers and the reconcile loop'),
  summary: bi(
    'Контроллер — программа, которая по кругу сравнивает spec объектов своего вида с тем, что есть, и делает шаг к желаемому, как термостат. Он смотрит на состояние целиком, а не на события, поэтому пропущенное событие ничего не ломает. Встроенные контроллеры работают в kube-controller-manager. Deployment и ReplicaSet — цепочка: контроллер Deployment заводит набор реплик, контроллер наборов реплик создаёт поды.',
    'A controller is a program that keeps comparing the spec of its kind of objects with what is there and takes a step towards the desired state, like a thermostat. It looks at the whole state, not at events, so a missed event breaks nothing. The built-in controllers run in kube-controller-manager. Deployment and ReplicaSet form a chain: the Deployment controller makes a ReplicaSet, the ReplicaSet controller creates the pods.',
  ),
  introduces: ['deep.k8s-controller', 'deep.reconcile', 'deep.kcm', 'deep.replicaset', 'deep.deployment'],
  uses: ['deep.spec-status', 'deep.watch', 'deep.selector', 'deep.apiserver', 'deep.events'],
  tier: 'core',
  minutes: 44,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.controllers, M.replicaset, M.deployment], [M.ruControllers, M.ruDeployment, M.replicaset]),
  sections: [
    text(
      'idea',
      'Бланки лежат в картотеке, но кто их исполняет? Вспомните термостат в комнате. Вы ставите на нём 21 градус. Термостат смотрит на градусник, видит 18 и включает обогреватель. Через полчаса видит 21 и выключает. Если кто-то открыл окно, термостат не знает, что случилось и почему: он видит 19 вместо 21 и снова включает обогреватель. Ему всё равно, сколько раз и по какой причине комната остывала, он сравнивает две цифры и делает следующий шаг.\n\nВ Kubernetes такой термостат называется [[deep.k8s-controller|контроллером]]. Он следит за объектами одного вида: желаемое берёт из `spec`, фактическое — из мира, и делает шаг, чтобы одно приблизилось к другому. Эта работа по кругу называется [[deep.reconcile|циклом согласования]] (reconcile). Слово «контроллер» здесь означает такую программу, с контроллерами контрольных групп из первого модуля у неё общее только название.',
      'The forms lie in the filing cabinet, but who carries them out? Think of the thermostat in a room. You set it to 21 degrees. The thermostat looks at the thermometer, sees 18 and switches the heater on. Half an hour later it sees 21 and switches it off. If someone opened the window, the thermostat does not know what happened or why: it sees 19 instead of 21 and switches the heater on again. It does not care how many times or why the room cooled down; it compares two numbers and takes the next step.\n\nIn Kubernetes such a thermostat is called a [[deep.k8s-controller|controller]]. It looks after the objects of one kind: it takes the desired state from `spec`, the actual one from the world, and takes a step to bring one closer to the other. This work in a circle is called the [[deep.reconcile|reconcile loop]]. The word “controller” here means such a program; it shares only its name with the cgroup controllers of module 1.',
      'hook',
    ),
    figure(
      'loop',
      `
        ┌──────────────► прочитать желаемое (spec)
        │                        │
   ждать изменения        прочитать, что есть
        ▲                        │
        │                        ▼
        └──── сделать один шаг ◄── сравнить
`,
      `
        ┌──────────────► read the desired state (spec)
        │                        │
   wait for a change      read what is there
        ▲                        │
        │                        ▼
        └──── take one step ◄── compare
`,
    ),
    step('thermostat', cluster({ files: { 'shop.yaml': SHOP } }), [
      {
        id: 'apply',
        prompt: bi('Передайте кластеру Deployment из файла `shop.yaml` и выведите все три уровня, которые из него выросли: Deployment, наборы реплик и поды.', 'Hand the Deployment from `shop.yaml` to the cluster and list all three levels that grew from it: the Deployment, the ReplicaSets and the pods.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1', stdout: /replicaset\.apps\/shop-/ },
        chips: 'kubectl get deploy,rs,pods',
        concepts: ['deep.deployment', 'deep.replicaset'],
        real: IMG,
      },
      {
        id: 'kill',
        prompt: bi('Откройте окно в комнате: удалите любой под магазина и посмотрите, как контроллер снова доводит число подов до трёх. У нового пода будет новое имя.', 'Open the window in the room: delete any of the shop’s pods and watch the controller bring the number of pods back to three. The new pod will have a new name.'),
        check: {
          when: 'k8s.timeline[type=DELETED][kind=Pod]#>=1 && k8s.pods[labels.app=shop][ready=true]#=3',
          fail: [{ if: 'k8s.timeline[type=DELETED][kind=Pod]#=0', say: bi('Пока не удалён ни один под. Имена подов покажет `kubectl get pods`.', 'No pod has been deleted yet. `kubectl get pods` shows the pod names.') }],
        },
        chips: 'kubectl delete pod <name>',
        concepts: ['deep.reconcile'],
        real: IMG,
      },
      {
        id: 'events',
        prompt: bi('Найдите следы работы контроллера в событиях кластера: запись о том, что набор реплик создал под.', 'Find the controller’s traces in the cluster’s events: the record that the ReplicaSet created a pod.'),
        check: { stdout: /SuccessfulCreate/ },
        chips: 'kubectl get events',
        concepts: ['deep.k8s-controller'],
        real: IMG,
      },
    ]),
    text(
      'chain',
      'Посмотрите ещё раз на три уровня из первого шага. Вы создали один объект, Deployment, а под ним появился набор реплик, а под набором — поды. Это цепочка термостатов. [[deep.deployment|Контроллер Deployment]] следит за Deployment и для его шаблона пода заводит [[deep.replicaset|набор реплик]] (ReplicaSet). Контроллер наборов реплик следит за наборами: считает поды, подходящие под селектор набора, и создаёт недостающие или удаляет лишние. Никто из них не командует другому, каждый пишет бланк для следующего и занимается только своим уровнем.\n\nЗачем два уровня, если хватило бы одного? Набор реплик умеет только держать число подов. Если поменять шаблон, контроллер Deployment заводит для нового шаблона второй набор реплик и по шагам переводит реплики из старого в новый: так идёт обновление без остановки. Как именно он это делает, разбирает четвёртый модуль.\n\nВсе встроенные термостаты — наборов реплик, Deployment, пространств имён, узлов, сборщика мусора и ещё несколько десятков — работают в одном процессе, [[deep.kcm|kube-controller-manager]]. Модель ниже показывает цепочку и то, что случится, если этот процесс остановить.',
      'Look again at the three levels of the first step. You created one object, a Deployment, and a ReplicaSet appeared under it, and pods under the ReplicaSet. This is a chain of thermostats. The [[deep.deployment|Deployment controller]] looks after Deployments and makes a [[deep.replicaset|ReplicaSet]] for the pod template. The ReplicaSet controller looks after ReplicaSets: it counts the pods that match the ReplicaSet’s selector and creates the missing ones or deletes the surplus. Neither gives orders to the other; each writes a form for the next one and minds only its own level.\n\nWhy two levels, when one would do? A ReplicaSet can only keep the number of pods. If the template changes, the Deployment controller makes a second ReplicaSet for the new template and moves replicas from the old one to the new one step by step: that is an update without downtime. How exactly it does this is the topic of module 4.\n\nAll the built-in thermostats — for ReplicaSets, Deployments, namespaces, nodes, the garbage collector and a few dozen more — run in one process, [[deep.kcm|kube-controller-manager]]. The model below shows the chain and what happens if that process stops.',
    ),
    ...look(
      'look-loops',
      'deep.loops',
      bi(
        'Модель показывает три уровня друг под другом: Deployment `shop`, его набор реплик и поды. У Deployment и у набора реплик есть термостат из двух чисел, «хочу» и «есть», и «есть» краснеет, пока числа расходятся. Сначала пройдите показ до конца и посмотрите, как одна запись Deployment превращается в три пода. Потом удалите под и проследите, у кого первым разойдутся числа и кто это исправит. Затем поменяйте число реплик и образ. Напоследок остановите kube-controller-manager и повторите те же действия.',
        'The model shows three levels one under another: the Deployment `shop`, its ReplicaSet and the pods. The Deployment and the ReplicaSet each have a thermostat of two numbers, “want” and “have”, and “have” turns red while the numbers differ. First go through the walkthrough to the end and see one Deployment record turn into three pods. Then delete a pod and follow whose numbers diverge first and who fixes it. Next change the number of replicas and the image. Finally stop kube-controller-manager and repeat the same actions.',
      ),
      bi('Кнопки в группе «Действия» меняют кластер так же, как команды kubectl: «Удалить один под», «Записать replicas: 4» и «Сменить образ на 1.1». Переключатель «Остановить kube-controller-manager» моделирует остановленный процесс контроллеров. Щелчок по прямоугольнику открывает карточку с объяснением и командой, которой то же видно на кластере, а «Начать сначала» убирает все ваши действия.', 'The buttons in the Actions group change the cluster the way kubectl commands do: “Delete one pod”, “Set replicas: 4” and “Change the image to 1.1”. The “Stop kube-controller-manager” switch models a stopped controller process. Click a box to open a card with an explanation and the command that shows the same on a cluster; “Start over” removes all your actions.'),
    ),
    step('stopped', cluster({ manifests: [SHOP] }), [
      {
        id: 'stop',
        prompt: bi('Остановите kube-controller-manager командой `cluster stop kube-controller-manager` и поменяйте число реплик `shop` на пять. Убедитесь, что `spec` изменился, а подов осталось три: бланк принят, а исполнять его некому.', 'Stop kube-controller-manager with `cluster stop kube-controller-manager` and change the number of replicas of `shop` to five. Make sure that `spec` has changed and there are still three pods: the form is accepted, and there is nobody to carry it out.'),
        check: {
          when: "k8s.components['controller-manager']=false && k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=5 && k8s.pods[labels.app=shop]#=3",
          fail: [{ if: "k8s.components['controller-manager']=true && k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=5", say: bi('kube-controller-manager ещё работает, и он сразу исполнил новый заказ. Остановите его, верните три реплики и повторите.', 'kube-controller-manager is still running, and it carried out the new order at once. Stop it, set three replicas back and try again.') }],
        },
        chips: 'kubectl scale deployment shop --replicas=5',
        concepts: ['deep.kcm'],
        real: STOP,
      },
      {
        id: 'start',
        prompt: bi('Запустите kube-controller-manager снова командой `cluster start kube-controller-manager` и посмотрите, как цепочка за один проход догоняет заказ: подов становится пять.', 'Start kube-controller-manager again with `cluster start kube-controller-manager` and watch the chain catch up with the order in one pass: there are five pods now.'),
        check: { when: "k8s.components['controller-manager']=true && k8s.pods[labels.app=shop]#=5" },
        chips: 'cluster start kube-controller-manager',
        concepts: ['deep.reconcile'],
        real: STOP,
      },
    ]),
    quiz('check', 'deep.q.m03-level', 'deep.q.m03-chain'),
    summary(
      'Контроллер — термостат для объектов одного вида: сравнивает `spec` с миром и делает шаг, не разбирая, почему возникла разница. Встроенные контроллеры работают в kube-controller-manager, и без него кластер принимает бланки, но не исполняет их. Deployment и ReplicaSet — цепочка контроллеров, где каждый пишет бланк для следующего. В следующем уроке посмотрим, как объекты цепочки связаны друг с другом и кто убирает их после удаления.',
      'A controller is a thermostat for one kind of objects: it compares `spec` with the world and takes a step without asking why the difference arose. The built-in controllers run in kube-controller-manager, and without it the cluster accepts forms but does not carry them out. Deployment and ReplicaSet are a chain of controllers in which each writes a form for the next. In the next lesson we look at how the objects of the chain are tied to each other and who cleans them up after deletion.',
    ),
  ],
};
