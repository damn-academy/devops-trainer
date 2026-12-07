// Module 8, lesson 5 «Защёлка на удалении: finalizer». Core idea: the
// garbage collector cleans up only inside the cluster and only by owner
// references within one namespace; a record outside the cluster (here a DNS
// zone) is the operator's to remove, and a finalizer holds the object until
// it has. Delete then only stamps deletionTimestamp; the object goes when
// the finalizers list is empty; a namespace with such an object hangs in
// Terminating with conditions that name the finalizer.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { find } from './common';
import { CRD_DOMAIN, HELD } from './files';
import { M, src } from './sources';
import { cluster, figure, look, quiz, step, summary, text } from './shared';

export const FINALIZER_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m08-delete-order',
    kind: 'order',
    prompt: bi('Вы удаляете Website `blog`, на котором стоит finalizer оператора. Расставьте по порядку, что происходит дальше.', 'You delete Website `blog`, which carries the operator’s finalizer. Put in order what happens next.'),
    steps: [
      { id: 'stamp', text: bi('API-сервер ставит `deletionTimestamp`, а объект остаётся', 'the API server sets `deletionTimestamp`, and the object stays') },
      { id: 'event', text: bi('оператор получает ключ `default/blog` и видит отметку об удалении', 'the operator gets the key `default/blog` and sees the deletion mark') },
      { id: 'clean', text: bi('оператор удаляет запись у провайдера DNS', 'the operator removes the record at the DNS provider') },
      { id: 'lift', text: bi('оператор убирает свой finalizer из `metadata.finalizers`', 'the operator removes its finalizer from `metadata.finalizers`') },
      { id: 'gone', text: bi('API-сервер удаляет Website окончательно', 'the API server deletes the Website for good') },
      { id: 'gc', text: bi('сборщик мусора удаляет Deployment, у которого не осталось владельца', 'the garbage collector deletes the Deployment that has no owner left') },
    ],
    concepts: ['deep.finalizer'],
  },
  mcq(
    'deep.q.m08-why-finalizer',
    bi('Оператор хранит запись DNS сайта в ConfigMap в пространстве имён `dns` и ставит ей ownerReference на Website из пространства имён `shop`. Что произойдёт?', 'An operator keeps a site’s DNS record in a ConfigMap in the namespace `dns` and gives it an ownerReference to a Website in the namespace `shop`. What happens?'),
    options(
      [bi('Сборщик мусора удалит этот ConfigMap почти сразу с событием `OwnerRefInvalidNamespace`.', 'The garbage collector deletes that ConfigMap almost at once with the `OwnerRefInvalidNamespace` event.'), bi('Владелец объекта в пространстве имён должен быть в том же пространстве имён. Ссылку в чужое сборщик считает ссылкой на несуществующий объект, поэтому уборку за пределами пространства имён делают через finalizer.', 'The owner of a namespaced object must be in the same namespace. The collector treats a reference into another one as pointing to an object that does not exist, so cleanup outside the namespace is done with a finalizer.')],
      [bi('Всё сработает: при удалении Website сборщик мусора найдёт и удалит этот ConfigMap в пространстве `dns`.', 'It works: when the Website is deleted, the garbage collector finds and deletes this ConfigMap in the namespace `dns` too.'), bi('Ссылки на владельца между пространствами имён не действуют; на кластере 1.37 такой ConfigMap исчезает сразу.', 'Owner references across namespaces do not work; on a 1.37 cluster such a ConfigMap disappears at once.')],
      [bi('API-сервер откажет в создании ConfigMap.', 'The API server refuses to create the ConfigMap.'), bi('Сервер такую ссылку принимает: он не проверяет, в каком пространстве имён находится владелец. Разбирается с ней сборщик мусора уже после записи.', 'The server accepts such a reference: it does not check where the owner lives. The garbage collector deals with it after the write.')],
    ),
    ['deep.finalizer'],
  ),
];

export const finalizers: Lesson = {
  id: 'deep.finalizers',
  block: 'deep',
  title: bi('Защёлка на удалении: finalizer', 'Holding back deletion: finalizers'),
  summary: bi(
    'Сборщик мусора убирает только объекты кластера и только по ссылкам на владельца внутри одного пространства имён. То, что лежит снаружи, убирает оператор, а finalizer не даёт удалить объект, пока он этого не сделал: удаление лишь ставит deletionTimestamp, и объект исчезает, когда список finalizers опустеет. Пространство имён с таким объектом остаётся в Terminating, и его условия называют finalizer.',
    'The garbage collector removes only cluster objects and only by owner references within one namespace. What lies outside is removed by the operator, and a finalizer keeps the object from being deleted until it has done so: a delete only sets deletionTimestamp, and the object disappears once the finalizers list is empty. A namespace with such an object stays in Terminating, and its conditions name the finalizer.',
  ),
  introduces: ['deep.finalizer'],
  uses: ['deep.operator', 'deep.custom-resource', 'deep.work-queue', 'deep.owner-reference', 'deep.gc', 'deep.k8s-namespace', 'deep.configmap', 'deep.events'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator; answers checked on kube-apiserver and kube-controller-manager 1.37.2)',
  sources: src([M.finalizers, M.owners, M.nsDelete, M.kubebuilder]),
  sections: [
    text(
      'idea',
      'Когда сайт закрывают, мало выбросить его дело из картотеки. Сайту выдали домен у внешнего регистратора, и если о нём забыть, домен будет указывать в пустоту, а кто-нибудь однажды займёт освободившийся адрес. Поэтому на обложку дела вешают защёлку с надписью «сначала снять домен». Пока защёлка закрыта, дело можно пометить к уничтожению, но выбросить нельзя. Управляющий видит пометку, идёт к регистратору, снимает домен и только после этого открывает свою защёлку.\n\nВ Kubernetes такая защёлка — [[deep.finalizer|finalizer]], строка в поле `metadata.finalizers`. Такую защёлку вы уже видели в шестом модуле: заявку на том, которой пользовался работающий под, держала запись `kubernetes.io/pvc-protection`, и контроллер снимал её, только когда под исчезал. Внутри кластера уборку делает [[deep.gc|сборщик мусора]] по [[deep.owner-reference|ссылкам на владельца]], но он видит только объекты кластера, а ссылку на владельца из другого пространства имён не принимает. Запись у провайдера DNS, бакет в облаке, база в чужой системе — всё это может убрать только оператор, и finalizer даёт ему эту возможность.',
      'When a site is closed down, it is not enough to throw its file out of the cabinet. The site was given a domain at an outside registrar, and if it is forgotten, the domain will point into the void, and someday someone will take the freed address. So a latch is hung on the file’s cover saying “first release the domain”. While the latch is closed, the file can be marked for destruction but not thrown away. The manager sees the mark, goes to the registrar, releases the domain and only then opens the latch.\n\nIn Kubernetes such a latch is a [[deep.finalizer|finalizer]], a string in the `metadata.finalizers` field. You already saw such a latch in module 6: a claim used by a running pod was held by the entry `kubernetes.io/pvc-protection`, and a controller removed it only once the pod was gone. Inside the cluster the [[deep.gc|garbage collector]] cleans up by [[deep.owner-reference|owner references]], but it sees only cluster objects, and it does not accept an owner reference into another namespace. A record at the DNS provider, a bucket in a cloud, a database in another system can only be removed by the operator, and a finalizer gives it the chance.',
      'hook',
    ),
    text(
      'why-not-owner',
      'Почему нельзя обойтись ссылкой на владельца, если запись DNS хранится как объект в кластере, например в ConfigMap `zone` пространства имён `dns`? Потому что владелец объекта из пространства имён должен лежать в том же пространстве имён или быть объектом всего кластера. На кластере 1.37 ConfigMap со ссылкой на Website из другого пространства имён сборщик мусора удаляет почти сразу и оставляет событие:\n\n```\nWarning  OwnerRefInvalidNamespace  configmap/blog-record  ownerRef [web.example.com/v1/Website, namespace: dns, name: blog, uid: …] does not exist in namespace "dns"\n```\n\nСборщик ищет владельца в пространстве имён самого объекта, не находит и считает объект сиротой. Значит, запись за пределами пространства имён сайта убирает оператор, а finalizer гарантирует, что он успеет.',
      'Why not just use an owner reference if the DNS record is kept as an object in the cluster, say in the ConfigMap `zone` of the namespace `dns`? Because the owner of a namespaced object must be in the same namespace or be a cluster-wide object. On a 1.37 cluster the garbage collector deletes a ConfigMap with a reference to a Website from another namespace almost at once and leaves an event:\n\n```\nWarning  OwnerRefInvalidNamespace  configmap/blog-record  ownerRef [web.example.com/v1/Website, namespace: dns, name: blog, uid: …] does not exist in namespace "dns"\n```\n\nThe collector looks for the owner in the object’s own namespace, does not find it and treats the object as an orphan. So the record outside the site’s namespace is removed by the operator, and a finalizer makes sure it has the time.',
    ),
    ...look(
      'look-gate',
      'deep.finalizer-gate',
      bi(
        'Модель показывает удаление Website, у которого есть запись в зоне DNS снаружи кластера. В рамке пространство имён shop с Website и его Deployment, справа оператор и зона DNS, а finalizer нарисован защёлкой на Website. Удалите Website с защёлкой и найдите шаг, на котором объект уже помечен, но ещё не исчез. Потом снимите защёлку и посмотрите, что останется в зоне DNS. Напоследок остановите оператор и удалите всё пространство имён.',
        'The model shows the deletion of a Website that has a record in the DNS zone outside the cluster. The frame is the namespace shop with the Website and its Deployment; on the right are the operator and the DNS zone, and the finalizer is drawn as a latch on the Website. Delete the Website with the latch and find the step at which the object is already marked but not yet gone. Then remove the latch and see what stays in the DNS zone. Finally stop the operator and delete the whole namespace.',
      ),
      bi('Шаги переключаются кнопками над схемой или идут сами по кнопке «Проиграть». Флажок «Оператор ставит finalizer» снимает и вешает защёлку, переключатель «Что удаляем» выбирает Website или всё пространство имён. Флажок в группе «Сломать» останавливает оператор, и модель показывает настоящий ответ кластера. Щелчок по блоку открывает карточку с командой.', 'The buttons above the diagram switch the steps, or “Play” runs them. The “The operator sets a finalizer” checkbox hangs and removes the latch, the “What to delete” switch picks the Website or the whole namespace. The checkbox under “Break it” stops the operator, and the model shows the real answer of the cluster. A click on a block opens a card with a command.'),
    ),
    text(
      'rules',
      'Правила у finalizer простые. Удаление объекта, у которого список `finalizers` не пуст, только ставит `metadata.deletionTimestamp`: объект виден в `kubectl get`, его можно читать и даже править, но новые finalizer добавить нельзя. Как только последний finalizer убран, сервер удаляет объект сам. Убирает finalizer тот, кто его поставил, после своей уборки. В операторе это ветка reconcile: если `deletionTimestamp` задан, убрать внешнее, снять свой finalizer и больше ничего не делать. Если не задан, а finalizer ещё не стоит, поставить его до того, как создавать что-то снаружи.',
      'The rules of finalizers are simple. Deleting an object whose `finalizers` list is not empty only sets `metadata.deletionTimestamp`: the object is visible in `kubectl get`, it can be read and even edited, but no new finalizers can be added. As soon as the last finalizer is removed, the server deletes the object itself. Whoever set a finalizer removes it after their cleanup. In an operator this is a branch of reconcile: if `deletionTimestamp` is set, remove what is outside, remove its own finalizer and do nothing else. If it is not set and the finalizer is not there yet, set it before creating anything outside.',
    ),
    step('fin-try', cluster({ manifests: [CRD_DOMAIN, HELD('blog')] }), [
      {
        id: 'mark',
        prompt: bi('Удалите Website `blog`, не дожидаясь конца удаления. Объект остался, но у него появился `deletionTimestamp`.', 'Delete Website `blog` without waiting for the deletion to finish. The object is still there, but it now has a `deletionTimestamp`.'),
        check: { when: (f) => !!find(f, 'Website', 'blog')?.metadata?.deletionTimestamp },
        chips: "kubectl delete website blog --wait=false && kubectl get website blog -o jsonpath='{.metadata.deletionTimestamp} {.metadata.finalizers}'",
        hints: { H1: bi('Флаг `--wait=false` возвращает управление сразу после запроса на удаление, не дожидаясь, пока объект исчезнет.', 'The `--wait=false` flag returns right after the delete request without waiting for the object to disappear.') },
        concepts: ['deep.finalizer'],
      },
      {
        id: 'no-new',
        prompt: bi('Попробуйте повесить на помеченный объект второй finalizer `web.example.com/backup` и прочитайте отказ сервера.', 'Try to hang a second finalizer `web.example.com/backup` on the marked object and read the server’s refusal.'),
        check: { stdout: /no new finalizers can be added if the object is being deleted/ },
        chips: `kubectl patch website blog --type=json -p '[{"op":"add","path":"/metadata/finalizers/-","value":"web.example.com/backup"}]'`,
        concepts: ['deep.finalizer'],
      },
      {
        id: 'release',
        prompt: bi('Оператора в этом кластере нет. Сыграйте его роль: запись DNS считаем убранной, снимите finalizer, и Website `blog` исчезнет.', 'There is no operator in this cluster. Act as the operator: consider the DNS record removed, remove the finalizer, and Website `blog` disappears.'),
        check: { when: 'k8s.objects[kind=Website][metadata.name=blog]#=0' },
        chips: `kubectl patch website blog --type=merge -p '{"metadata":{"finalizers":null}}'`,
        hints: { H1: bi('Finalizer — элемент списка `metadata.finalizers`. Обнулите список правкой `kubectl patch` типа merge.', 'A finalizer is an item of the `metadata.finalizers` list. Set the list to null with a merge `kubectl patch`.') },
        concepts: ['deep.finalizer'],
      },
    ]),
    text(
      'namespace',
      'Такой же finalizer может задержать целое пространство имён. Когда вы удаляете пространство имён, контроллер пространств имён удаляет всё, что в нём лежит, и ждёт. Объекты с finalizer остаются помеченными, и пространство имён остаётся в Terminating. Причину контроллер пишет в `status.conditions`: условие `NamespaceContentRemaining` перечисляет, каких объектов сколько осталось, а `NamespaceFinalizersRemaining` называет finalizer. Это первое, что стоит прочитать, когда `kubectl delete namespace` не заканчивается. Правильный выход — вернуть оператор, который снимет свой finalizer после уборки. Снять его руками можно, но тогда и внешнюю запись придётся убрать руками.',
      'The same finalizer can hold up a whole namespace. When you delete a namespace, the namespace controller deletes everything in it and waits. Objects with a finalizer stay marked, and the namespace stays in Terminating. It writes the reason into its `status.conditions`: the `NamespaceContentRemaining` condition lists which objects remain and how many, and `NamespaceFinalizersRemaining` names the finalizer. This is the first thing to read when `kubectl delete namespace` does not finish. The right way out is to bring the operator back, which removes its finalizer after the cleanup. You can remove it by hand, but then you have to remove the external record by hand too.',
    ),
    figure(
      'ns-stuck',
      `
$ kubectl get ns shop -o jsonpath='{range .status.conditions[*]}{.type}: {.message}{"\\n"}{end}'
NamespaceContentRemaining: Some resources are remaining: websites.web.example.com has 1 resource instances
NamespaceFinalizersRemaining: Some content in the namespace has finalizers remaining: web.example.com/dns-record in 1 resource instances
`,
    ),
    text(
      'lab-intro',
      'Теперь допишите эту ветку в своём операторе. В лаборатории провайдера DNS изображает ConfigMap `zone` в пространстве имён `dns`. Ссылку на владельца ей поставить нельзя, как вы видели выше, поэтому для оператора она такой же внешний ресурс, как настоящий провайдер. Reconcile в лаборатории уже создаёт Deployment, пишет запись в зону DNS и отчитывается; не хватает finalizer. Сначала запустите оператор без изменений, создайте и удалите Website и посмотрите, что запись осталась в зоне. Потом добавьте установку и снятие finalizer, начните заново и добейтесь цели.',
      'Now add this branch to your operator. In the lab the DNS provider is played by the ConfigMap `zone` in the namespace `dns`. It cannot get an owner reference, as you saw above, so to the operator it is as external a resource as a real provider. Reconcile in the lab already creates the Deployment, writes the record into the DNS zone and reports; the finalizer is missing. First run the operator unchanged, create and delete the Website and see that the record stays in the zone. Then add setting and removing the finalizer, start over and reach the goal.',
    ),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'deep.operator-lab', props: { exercise: 'finalizer' } },
    quiz('check', 'deep.q.m08-delete-order', 'deep.q.m08-why-finalizer'),
    summary(
      'Сборщик мусора убирает только объекты кластера по ссылкам на владельца внутри одного пространства имён, а то, что снаружи, убирает оператор. Finalizer задерживает удаление: сервер ставит deletionTimestamp и ждёт, пока список finalizers опустеет, а новых finalizer на помеченный объект повесить нельзя. Застрявшее пространство имён называет причину в условиях NamespaceContentRemaining и NamespaceFinalizersRemaining.',
      'The garbage collector removes only cluster objects by owner references within one namespace, and what is outside is removed by the operator. A finalizer delays the delete: the server sets deletionTimestamp and waits until the finalizers list is empty, and no new finalizers can be hung on a marked object. A stuck namespace names the reason in its NamespaceContentRemaining and NamespaceFinalizersRemaining conditions.',
    ),
  ],
};
