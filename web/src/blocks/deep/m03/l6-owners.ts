// Module 3, lesson 6 «Бирки владельцев: ownerReferences и сборщик мусора»
// (text-1.ru.md, Урок 6). Core idea: every object made by a controller wears
// a tag with its owner's name and number; when the owner leaves, the garbage
// collector clears out everything tagged with it, unless you cut the tags
// first (orphan), and a new owner with the same selector adopts the orphans.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, look, quiz, step, summary, text } from './shared';

export const OWNERS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-orphan',
    bi('Вы удалили Deployment командой `kubectl delete deployment shop --cascade=orphan`. Что стало с его подами?', 'You deleted a Deployment with `kubectl delete deployment shop --cascade=orphan`. What happened to its pods?'),
    options(
      [bi('Они продолжают работать: набор реплик и поды остались, только без ссылки на владельца-Deployment.', 'They keep running: the ReplicaSet and the pods stayed, only without a reference to the owning Deployment.'), bi('При `orphan` сборщик мусора не удаляет детей, а убирает из них ссылку на исчезнувшего владельца. Набор реплик продолжает держать свои поды.', 'With `orphan` the garbage collector does not delete the children; it removes the reference to the vanished owner from them. The ReplicaSet keeps holding its pods.')],
      [bi('Они удалены вместе с Deployment.', 'They are deleted together with the Deployment.'), bi('Так работает удаление по умолчанию, `background`. Флаг `orphan` его отменяет.', 'That is the default deletion, `background`. The `orphan` flag cancels it.')],
      [bi('Они остались, но перестали работать как приложение: без Deployment удалённый под больше никто не создаёт заново.', 'They stayed but stopped working as an application: without the Deployment nobody recreates a deleted pod any more.'), bi('Набор реплик остался и продолжает следить за подами, поэтому удалённый под он заменит, как и раньше.', 'The ReplicaSet stayed and keeps looking after the pods, so it will replace a deleted pod just as before.')],
    ),
    ['deep.gc'],
  ),
  mcq(
    'deep.q.m03-adopt',
    bi('После удаления с `--cascade=orphan` вы снова применили тот же `shop.yaml`. Что сделает новый Deployment?', 'After deleting with `--cascade=orphan` you applied the same `shop.yaml` again. What does the new Deployment do?'),
    options(
      [bi('Заберёт себе оставшийся набор реплик: шаблон тот же, поды не пересоздаются.', 'It adopts the remaining ReplicaSet: the template is the same, and the pods are not recreated.'), bi('Контроллер ищет наборы реплик по селектору и находит набор без владельца с тем же шаблоном. Он ставит в него ссылку на себя, и поды сохраняют свои имена.', 'The controller looks for ReplicaSets by selector and finds one without an owner and with the same template. It puts a reference to itself into it, and the pods keep their names.')],
      [bi('Создаст новый набор реплик и новые поды, а старые останутся сиротами.', 'It creates a new ReplicaSet and new pods, while the old ones stay orphans.'), bi('Контроллер сначала ищет подходящие объекты по селектору и забирает себе сирот. Новый набор он завёл бы только для другого шаблона.', 'The controller first looks for matching objects by selector and adopts orphans. It would make a new ReplicaSet only for a different template.')],
      [bi('Откажется создаваться: API-сервер не примет Deployment, пока в пространстве имён остаются сироты с теми же метками.', 'It refuses to be created: the API server does not accept the Deployment while orphans with the same labels remain in the namespace.'), bi('API-сервер не проверяет сирот при создании объекта. Связи между объектами устанавливают контроллеры уже после записи.', 'The API server does not check for orphans when an object is created. Controllers establish the links between objects after the write.')],
    ),
    ['deep.owner-reference'],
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

export const owners: Lesson = {
  id: 'deep.owners',
  block: 'deep',
  title: bi('Бирки владельцев: ownerReferences и сборщик мусора', 'Owner tags: ownerReferences and the garbage collector'),
  summary: bi(
    'Каждый объект, созданный контроллером, носит в metadata.ownerReferences ссылку на владельца: вид, имя и uid. По этим ссылкам сборщик мусора удаляет детей исчезнувшего владельца. Флаг --cascade выбирает способ: background удаляет владельца сразу, а детей следом, foreground ждёт, пока уйдут дети, orphan оставляет детей и убирает из них ссылку. Новый владелец с тем же селектором забирает сирот себе.',
    'Every object a controller creates carries a reference to its owner in metadata.ownerReferences: the kind, the name and the uid. Following these references, the garbage collector deletes the children of a vanished owner. The --cascade flag picks the way: background deletes the owner at once and the children after it, foreground waits until the children are gone, orphan keeps the children and removes the reference from them. A new owner with the same selector adopts the orphans.',
  ),
  introduces: ['deep.owner-reference', 'deep.gc'],
  uses: ['deep.deployment', 'deep.replicaset', 'deep.selector', 'deep.k8s-controller', 'deep.kcm'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.owners, M.gc]),
  sections: [
    text(
      'idea',
      'В прошлом уроке вы удаляли поды, а контроллер их восстанавливал. А что будет, если удалить сам Deployment? Kubectl отправит один запрос `DELETE` на один объект, но исчезнут и набор реплик, и поды. Кто их удалил?\n\nПредставьте общежитие, где на каждой вещи висит бирка с номером комнаты хозяина. Когда жилец выезжает, комендант обходит этаж и выносит всё с биркой его комнаты. Самому жильцу не нужно помнить, где лежат его вещи. Если жилец хочет оставить вещи соседям, он перед отъездом срезает бирки, и комендант их не тронет. А новый жилец той же комнаты может повесить на ничейные вещи свои бирки.\n\nВ Kubernetes бирка называется [[deep.owner-reference|ownerReferences]]: в `metadata` пода записан вид, имя и `uid` набора реплик, а в наборе реплик — его Deployment. Комендант — [[deep.gc|сборщик мусора]], ещё один контроллер в kube-controller-manager.',
      'In the last lesson you deleted pods and the controller restored them. What happens if you delete the Deployment itself? kubectl sends one `DELETE` request for one object, yet the ReplicaSet and the pods disappear too. Who deleted them?\n\nPicture a dormitory where every thing carries a tag with its owner’s room number. When a resident moves out, the warden walks the floor and carries out everything tagged with that room. The resident does not have to remember where their things are. If a resident wants to leave things to the neighbours, they cut off the tags before leaving, and the warden does not touch them. And the next resident of the same room can hang their own tags on the ownerless things.\n\nIn Kubernetes the tag is called [[deep.owner-reference|ownerReferences]]: a pod’s `metadata` records the kind, the name and the `uid` of its ReplicaSet, and the ReplicaSet’s records its Deployment. The warden is the [[deep.gc|garbage collector]], one more controller in kube-controller-manager.',
      'hook',
    ),
    step('tags', cluster({ files: { 'shop.yaml': SHOP }, manifests: [SHOP] }), [
      {
        id: 'ref',
        prompt: bi('Выведите любой под магазина в YAML и найдите его бирку: раздел `ownerReferences`, вид и имя владельца.', 'Print any of the shop’s pods as YAML and find its tag: the `ownerReferences` section, the owner’s kind and name.'),
        check: { stdout: /ownerReferences:[\s\S]*kind: ReplicaSet[\s\S]*name: shop-/ },
        chips: 'kubectl get pods -l app=shop -o yaml',
        concepts: ['deep.owner-reference'],
        real: IMG,
      },
      {
        id: 'orphan',
        prompt: bi('Удалите Deployment `shop` так, чтобы набор реплик и поды остались работать без владельца.', 'Delete the Deployment `shop` so that the ReplicaSet and the pods stay running without an owner.'),
        check: {
          when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=0 && k8s.objects[kind=ReplicaSet][metadata.labels.app=shop]#=1 && k8s.pods[labels.app=shop]#=3',
          fail: [{ if: 'k8s.objects[kind=Deployment][metadata.name=shop]#=0 && k8s.pods[labels.app=shop]#<3', say: bi('Сборщик мусора убрал детей вместе с владельцем. Примените `shop.yaml` заново, дождитесь трёх подов и удалите Deployment с флагом `--cascade=orphan`.', 'The garbage collector removed the children together with the owner. Apply `shop.yaml` again, wait for three pods and delete the Deployment with `--cascade=orphan`.') }],
        },
        chips: 'kubectl delete deployment shop --cascade=orphan',
        concepts: ['deep.gc'],
        real: IMG,
      },
      {
        id: 'adopt',
        prompt: bi('Примените `shop.yaml` снова и проверьте, что новый Deployment забрал себе прежний набор реплик: имена подов не изменились, новых подов не появилось.', 'Apply `shop.yaml` again and check that the new Deployment has adopted the old ReplicaSet: the pod names have not changed and no new pods have appeared.'),
        check: {
          when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1 && k8s.objects[kind=ReplicaSet][metadata.labels.app=shop]#=1 && k8s.objects[kind=ReplicaSet][metadata.labels.app=shop].metadata.ownerReferences[kind=Deployment]#=1 && k8s.timeline[type=DELETED][kind=Deployment][name=shop]#>=1 && k8s.timeline[type=DELETED][kind=Pod]#=0',
          fail: [{ if: 'k8s.timeline[type=DELETED][kind=Pod]#>=1', say: bi('По дороге были удалены поды, и проверить усыновление уже нельзя. Верните терминал к началу кнопкой «Сбросить машину» и пройдите шаги снова.', 'Pods were deleted on the way, so the adoption can no longer be checked. Return the terminal to its start with “Reset machine” and go through the tasks again.') }],
        },
        chips: 'kubectl apply -f shop.yaml',
        concepts: ['deep.owner-reference'],
        real: IMG,
      },
      {
        id: 'cascade',
        prompt: bi('Теперь удалите Deployment обычным способом и убедитесь, что сборщик мусора убрал и набор реплик, и поды.', 'Now delete the Deployment the ordinary way and make sure the garbage collector removed both the ReplicaSet and the pods.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=0 && k8s.objects[kind=ReplicaSet][metadata.labels.app=shop]#=0 && k8s.pods[labels.app=shop]#=0' },
        chips: 'kubectl delete deployment shop',
        concepts: ['deep.gc'],
        real: IMG,
      },
    ]),
    text(
      'ways',
      'У коменданта три способа выселения, и выбирает их флаг `--cascade` команды `kubectl delete`. При `background`, способе по умолчанию, владелец исчезает сразу, а дети удаляются следом, уровень за уровнем: сначала набор реплик, потом его поды. При `foreground` владелец остаётся на месте с отметкой времени удаления, пока сборщик мусора не уберёт всех детей, и только потом уходит сам; так видно, что удаление ещё идёт. При `orphan` дети остаются, а сборщик мусора срезает с них бирку.\n\nУсыновление, которое вы видели на третьем шаге, — работа не сборщика мусора, а контроллера Deployment. Он ищет наборы реплик по селектору, а не по бирке, и набор без владельца с тем же шаблоном забирает себе. Тем же путём контроллер наборов реплик забирает поды-сироты с подходящими метками. Отсюда практическое правило: метки подов разных приложений не должны совпадать, иначе один контроллер заберёт себе чужие поды. Модель ниже показывает все три способа на одной цепочке.',
      'The warden has three ways of clearing out, and the `--cascade` flag of `kubectl delete` picks one. With `background`, the default, the owner disappears at once and the children are deleted after it, level by level: first the ReplicaSet, then its pods. With `foreground` the owner stays in place with a deletion time until the garbage collector has removed all the children, and only then goes itself; this shows that the deletion is still in progress. With `orphan` the children stay, and the garbage collector cuts the tag off them.\n\nThe adoption you saw in the third task is the work not of the garbage collector but of the Deployment controller. It looks for ReplicaSets by selector, not by tag, and adopts an ownerless ReplicaSet with the same template. In the same way the ReplicaSet controller adopts orphan pods with matching labels. Hence a practical rule: the pod labels of different applications must not coincide, or one controller will adopt another’s pods. The model below shows all three ways on one chain.',
    ),
    ...look(
      'look-threads',
      'deep.owner-threads',
      bi(
        'Модель показывает Deployment наверху, его набор реплик и три пода, подвешенные к владельцам на нитях; на каждой нити записан `uid` владельца. Выберите способ удаления `background` и удалите Deployment: посмотрите, кто на самом деле удаляет поды и в каком порядке. Потом повторите с `foreground` и сравните, когда исчезает сам владелец. Затем удалите с `orphan` и создайте Deployment заново: посмотрите, к кому привяжутся нити.',
        'The model shows the Deployment at the top, its ReplicaSet and three pods hanging from their owners on threads; each thread carries the owner’s `uid`. Pick the `background` method and delete the Deployment: see who actually deletes the pods and in what order. Then repeat with `foreground` and compare when the owner itself disappears. Next delete with `orphan` and create the Deployment again: see where the threads attach.',
      ),
      bi('Параметр «Как удалять» соответствует флагу `--cascade` команды `kubectl delete`. Кнопка «Удалить Deployment» отправляет запрос на удаление, а в режиме `orphan` после неё появляется кнопка «Создать Deployment заново». Переключатель «Остановить сборщик мусора» моделирует неработающий kube-controller-manager. Под схемой выводятся ссылки `ownerReferences` на текущем шаге, а щелчок по нити или объекту открывает карточку.', 'The “How to delete” parameter matches the `--cascade` flag of `kubectl delete`. The “Delete the Deployment” button sends the delete request, and in `orphan` mode it is followed by a “Create the Deployment again” button. The “Stop the garbage collector” switch models a kube-controller-manager that is down. Under the drawing are the `ownerReferences` at the current step; click a thread or an object to open its card.'),
    ),
    quiz('check', 'deep.q.m03-orphan', 'deep.q.m03-adopt'),
    summary(
      'Объект, созданный контроллером, носит бирку `ownerReferences` с видом, именем и `uid` владельца. Сборщик мусора по биркам удаляет детей исчезнувшего владельца, а флаг `--cascade` выбирает способ: `background`, `foreground` или `orphan`. Контроллеры ищут подопечных по селектору и забирают себе сирот с подходящими метками. В следующем уроке посмотрим на исполнителя, который не создаёт объекты, а только дописывает в под одно поле: на планировщик.',
      'An object a controller creates carries the `ownerReferences` tag with its owner’s kind, name and `uid`. Following the tags, the garbage collector deletes the children of a vanished owner, and the `--cascade` flag picks the way: `background`, `foreground` or `orphan`. Controllers look for what they look after by selector and adopt orphans with matching labels. In the next lesson we look at a worker that creates no objects and only fills in one field of a pod: the scheduler.',
    ),
  ],
};
