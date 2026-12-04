// Words of deep.d.workloads (module 4). The Russian is the builder's draft
// written to web/STYLE-RU.md.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

export const text: Record<string, ItemText> = {
  // ── Deployment ──
  dHead: {
    label: 'Deployment web',
    sub: 'apps/v1, replicas: 3',
    what: b('Описание приложения без состояния: какой шаблон пода запускать и сколько копий держать. При смене шаблона Deployment постепенно заменяет старые поды новыми (rolling update).', 'The description of a stateless application: which pod template to run and how many copies to keep. When the template changes, the Deployment gradually replaces old pods with new ones (a rolling update).'),
    who: b('Его пишете вы, а работу выполняет контроллер Deployment в kube-controller-manager.', 'You write it; the Deployment controller in kube-controller-manager does the work.'),
    see: ['kubectl get deployment web', 'kubectl rollout history deployment web'],
  },
  dPromise: {
    label: b('Обещает держать заданное число одинаковых копий', 'Promises to keep the given number of identical copies'),
    what: b('Для Deployment неважно, какой под работает: любой под с тем же шаблоном годится. Пропавший под заменяется новым с другим именем.', 'The Deployment does not care which pod runs: any pod from the same template will do. A lost pod is replaced by a new one with a different name.'),
    who: b('Контроллеры Deployment и ReplicaSet вместе.', 'The Deployment and ReplicaSet controllers together.'),
    see: ['kubectl get deployment web -o jsonpath={.status.readyReplicas}'],
  },
  dMid: {
    label: 'ReplicaSet',
    sub: 'web-5d4f8c7b9',
    what: b('Набор реплик одной версии шаблона. Хеш в имени вычислен по шаблону пода, поэтому новая версия получает новый ReplicaSet, а старый остаётся с нулём реплик для отката.', 'The replica set of one template version. The hash in its name is computed from the pod template, so a new version gets a new ReplicaSet, while the old one stays with zero replicas for a rollback.'),
    who: b('Контроллер Deployment создаёт его и меняет в нём число реплик.', 'The Deployment controller creates it and sets its replica count.'),
    see: ['kubectl get rs -l app=web', 'kubectl describe rs web-5d4f8c7b9'],
  },
  dPods: {
    label: b('Взаимозаменяемые поды', 'Interchangeable pods'),
    what: b('Поды одного ReplicaSet одинаковы, их имена кончаются случайным суффиксом. Запускаются и удаляются они в любом порядке.', 'The pods of one ReplicaSet are identical, and their names end in a random suffix. They start and stop in any order.'),
    who: b('Контроллер ReplicaSet по шаблону.', 'The ReplicaSet controller, from the template.'),
    see: ['kubectl get pods -l app=web'],
  },
  dP0: {
    label: 'web-5d4f8c7b9-x7k2p',
    sub: b('любой из трёх', 'any of the three'),
    what: b('Под приложения web. Имя складывается из имени ReplicaSet и пяти случайных символов, поэтому после пересоздания оно будет другим.', 'A web application pod. Its name is the ReplicaSet name plus five random characters, so after recreation it will be different.'),
    who: b('Контроллер ReplicaSet.', 'The ReplicaSet controller.'),
    see: ['kubectl get pod web-5d4f8c7b9-x7k2p -o yaml'],
    example: true,
  },
  dP1: { label: 'web-5d4f8c7b9-m4q9z', sub: b('любой из трёх', 'any of the three'), cardOf: 'dP0' },
  dP2: { label: 'web-5d4f8c7b9-b8n3t', sub: b('любой из трёх', 'any of the three'), cardOf: 'dP0' },
  dLabels: {
    label: b('Что пишется в под', 'What goes into the pod'),
    sub: 'ownerReferences: ReplicaSet web-5d4f8c7b9\npod-template-hash=5d4f8c7b9\napp=web',
    what: b('В metadata.ownerReferences записан владелец пода, ReplicaSet. Метка pod-template-hash отличает поды разных версий шаблона, чтобы ReplicaSet считал только свои.', 'metadata.ownerReferences names the pod’s owner, the ReplicaSet. The pod-template-hash label tells pods of different template versions apart, so each ReplicaSet counts only its own.'),
    who: b('Контроллер ReplicaSet при создании пода; хеш добавляет контроллер Deployment.', 'The ReplicaSet controller when it creates the pod; the Deployment controller adds the hash.'),
    see: ['kubectl get pod -l app=web --show-labels', 'kubectl get pod web-5d4f8c7b9-x7k2p -o jsonpath={.metadata.ownerReferences}'],
  },
  dScale: {
    label: b('kubectl scale deployment web меняет spec.replicas у Deployment, а не у ReplicaSet', 'kubectl scale deployment web changes spec.replicas of the Deployment, not of the ReplicaSet'),
    what: b('Число копий меняют у Deployment. Если поменять его у ReplicaSet напрямую, контроллер Deployment вернёт прежнее значение при следующей сверке.', 'Change the copy count on the Deployment. If you change it on the ReplicaSet directly, the Deployment controller puts the old value back at its next reconcile.'),
    who: b('Команду запускаете вы или автомасштабирование HorizontalPodAutoscaler.', 'You run the command, or a HorizontalPodAutoscaler does it.'),
    see: ['kubectl scale deployment web --replicas=5'],
  },
  dEMid: {
    label: b('создаёт и меняет', 'creates and resizes'),
    what: b('Deployment владеет своими ReplicaSet: создаёт новый при смене шаблона и переносит реплики со старого на новый.', 'The Deployment owns its ReplicaSets: it creates a new one when the template changes and moves replicas from the old to the new.'),
    who: b('Контроллер Deployment.', 'The Deployment controller.'),
    see: ['kubectl get rs -l app=web -o wide'],
  },
  dEPods: {
    label: b('создаёт поды', 'creates pods'),
    what: b('ReplicaSet сравнивает число своих подов с replicas и создаёт или удаляет разницу.', 'The ReplicaSet compares its pod count with replicas and creates or deletes the difference.'),
    who: b('Контроллер ReplicaSet.', 'The ReplicaSet controller.'),
    see: ['kubectl describe rs web-5d4f8c7b9 | grep -A5 Events'],
  },

  // ── StatefulSet ──
  sHead: {
    label: 'StatefulSet db',
    sub: 'apps/v1, replicas: 3',
    what: b('Описание приложения с состоянием, например базы данных. Каждый под получает постоянное имя с номером и, если задан volumeClaimTemplates, свой том, который переживает пересоздание пода.', 'The description of a stateful application such as a database. Each pod gets a stable numbered name and, with volumeClaimTemplates, its own volume that survives the pod being recreated.'),
    who: b('Его пишете вы, а работу выполняет контроллер StatefulSet в kube-controller-manager.', 'You write it; the StatefulSet controller in kube-controller-manager does the work.'),
    see: ['kubectl get statefulset db'],
  },
  sPromise: {
    label: b('Обещает постоянные имена и запуск по порядку', 'Promises stable names and ordered start'),
    what: b('Под db-1 создаётся только после того, как db-0 стал готовым, а удаляются поды в обратном порядке. Пропавший под возвращается с тем же именем и тем же томом.', 'db-1 is created only after db-0 is ready, and pods are deleted in reverse order. A lost pod comes back with the same name and the same volume.'),
    who: b('Контроллер StatefulSet, порядок задаёт podManagementPolicy: OrderedReady.', 'The StatefulSet controller; podManagementPolicy: OrderedReady sets the order.'),
    see: ['kubectl get statefulset db -o jsonpath={.spec.podManagementPolicy}'],
  },
  sMid: {
    label: 'ControllerRevision',
    sub: 'db-7c9d8f6b5',
    what: b('Сохранённая версия шаблона пода. По этим записям StatefulSet знает, какие поды уже обновлены, и умеет откатиться.', 'A saved version of the pod template. From these records the StatefulSet knows which pods are already updated, and it can roll back.'),
    who: b('Контроллер StatefulSet при каждой смене шаблона.', 'The StatefulSet controller, on every template change.'),
    see: ['kubectl get controllerrevisions -l app=db'],
    example: true,
  },
  sPods: {
    label: b('Поды с постоянными именами', 'Pods with stable names'),
    what: b('Номер в имени пода не меняется, поэтому другие поды обращаются к нему по постоянному DNS-имени через служебный сервис (headless Service).', 'The number in the pod’s name never changes, so other pods reach it by a stable DNS name through a headless Service.'),
    who: b('Контроллер StatefulSet.', 'The StatefulSet controller.'),
    see: ['kubectl get pods -l app=db'],
  },
  sP0: {
    label: 'db-0',
    sub: b('запускается первым', 'starts first'),
    what: b('Первый под StatefulSet. Пока он не готов, следующий не создаётся.', 'The first pod of the StatefulSet. Until it is ready, the next one is not created.'),
    who: b('Контроллер StatefulSet.', 'The StatefulSet controller.'),
    see: ['kubectl get pod db-0 -o wide'],
  },
  sP1: { label: 'db-1', sub: b('после готовности db-0', 'after db-0 is ready'), cardOf: 'sP0' },
  sP2: { label: 'db-2', sub: b('после готовности db-1', 'after db-1 is ready'), cardOf: 'sP0' },
  sLabels: {
    label: b('Что пишется в под', 'What goes into the pod'),
    sub: 'ownerReferences: StatefulSet db\nstatefulset.kubernetes.io/pod-name=\ndb-0\ncontroller-revision-hash=db-7c9d8f6b5',
    what: b('Метка pod-name позволяет направить сервис на один конкретный под, а controller-revision-hash показывает, по какой версии шаблона под создан.', 'The pod-name label lets a Service target one particular pod, and controller-revision-hash shows which template version the pod was made from.'),
    who: b('Контроллер StatefulSet.', 'The StatefulSet controller.'),
    see: ['kubectl get pods -l app=db --show-labels'],
  },
  sScale: {
    label: b('kubectl scale statefulset db меняет spec.replicas, новые поды db-3, db-4 добавляются по одному', 'kubectl scale statefulset db changes spec.replicas; new pods db-3, db-4 are added one by one'),
    what: b('При уменьшении числа реплик StatefulSet удаляет поды с наибольшими номерами, а их тома остаются и вернутся к поду с тем же номером.', 'When scaled down, the StatefulSet deletes the highest-numbered pods, and their volumes stay to return to the pod with the same number.'),
    who: b('Команду запускаете вы.', 'You run the command.'),
    see: ['kubectl scale statefulset db --replicas=5'],
  },
  sEMid: {
    label: b('хранит версии', 'keeps versions'),
    what: b('StatefulSet записывает каждую версию шаблона в отдельную ControllerRevision.', 'The StatefulSet writes each template version into its own ControllerRevision.'),
    who: b('Контроллер StatefulSet.', 'The StatefulSet controller.'),
    see: ['kubectl rollout history statefulset db'],
  },
  sEPods: {
    label: b('по порядку', 'in order'),
    what: b('StatefulSet создаёт поды сам, без промежуточного набора реплик, и по одному.', 'The StatefulSet creates pods itself, with no replica set in between, one at a time.'),
    who: b('Контроллер StatefulSet.', 'The StatefulSet controller.'),
    see: ['kubectl get pods -l app=db -w'],
  },

  // ── DaemonSet ──
  dsHead: {
    label: 'DaemonSet node-agent',
    sub: 'apps/v1, namespace kube-system',
    what: b('Описание служебной программы, которая должна работать на каждом узле: сборщика журналов, агента мониторинга, сетевого плагина.', 'The description of a system program that has to run on every node: a log collector, a monitoring agent, a network plugin.'),
    who: b('Его пишете вы или установщик кластера, а работу выполняет контроллер DaemonSet.', 'You or the cluster installer write it; the DaemonSet controller does the work.'),
    see: ['kubectl get daemonset -n kube-system node-agent'],
  },
  dsPromise: {
    label: b('Обещает ровно один под на каждом подходящем узле', 'Promises exactly one pod on every matching node'),
    what: b('Появился новый узел, и на нём появляется под. Узел удалили, и под удаляется вместе с ним. Поды DaemonSet получают исключение для запрета unschedulable и встают даже на закрытый узел, а drain с флагом --ignore-daemonsets их пропускает.', 'A new node appears, and a pod appears on it. A node is removed, and its pod goes with it. DaemonSet pods tolerate the unschedulable mark, so drain does not evict them.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl get daemonset -n kube-system node-agent -o wide'],
  },
  dsMid: {
    label: 'ControllerRevision',
    sub: 'node-agent-6f8b9',
    what: b('Сохранённая версия шаблона пода, по ней DaemonSet обновляет поды и откатывается.', 'A saved version of the pod template that the DaemonSet updates and rolls back by.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl get controllerrevisions -n kube-system -l app=node-agent'],
    example: true,
  },
  dsPods: {
    label: b('По одному поду на узел', 'One pod per node'),
    what: b('Число подов DaemonSet равно числу подходящих узлов, его не задают руками.', 'The number of DaemonSet pods equals the number of matching nodes; nobody sets it by hand.'),
    who: b('Контроллер DaemonSet создаёт под с привязкой к узлу, а ставит его планировщик.', 'The DaemonSet controller creates the pod pinned to a node, and the scheduler places it.'),
    see: ['kubectl get pods -n kube-system -l app=node-agent -o wide'],
  },
  dsP0: {
    label: 'node-agent-q8w2e',
    sub: b('на worker-1', 'on worker-1'),
    what: b('Под DaemonSet на узле worker-1. В его описании есть nodeAffinity с именем этого узла, поэтому на другой узел он не встанет.', 'The DaemonSet pod on worker-1. Its spec has a nodeAffinity with this node’s name, so it lands nowhere else.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl get pod -n kube-system node-agent-q8w2e -o jsonpath={.spec.affinity}'],
    example: true,
  },
  dsP1: { label: 'node-agent-l5v9n', sub: b('на worker-2', 'on worker-2'), cardOf: 'dsP0' },
  dsP2: { label: 'node-agent-z3c6y', sub: b('на worker-3', 'on worker-3'), cardOf: 'dsP0' },
  dsLabels: {
    label: b('Что пишется в под', 'What goes into the pod'),
    sub: 'ownerReferences: DaemonSet node-agent\ncontroller-revision-hash=6f8b9\nnodeAffinity: worker-1',
    what: b('Владелец пода записан в ownerReferences, версия шаблона в метке controller-revision-hash, а узел в nodeAffinity.', 'The pod’s owner is in ownerReferences, the template version in the controller-revision-hash label, and the node in nodeAffinity.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl get pods -n kube-system -l app=node-agent --show-labels'],
  },
  dsScale: {
    label: b('kubectl scale здесь не работает: подов столько, сколько узлов', 'kubectl scale does not apply: there are as many pods as nodes'),
    what: b('У DaemonSet нет поля replicas. Чтобы сузить набор узлов, задают nodeSelector или affinity в шаблоне.', 'A DaemonSet has no replicas field. To narrow the set of nodes, set a nodeSelector or affinity in the template.'),
    who: b('Число подов задаёт сам кластер, то есть число узлов.', 'The cluster itself sets the count, by its number of nodes.'),
    see: ['kubectl get daemonset -n kube-system node-agent -o jsonpath={.status.desiredNumberScheduled}'],
  },
  dsEMid: {
    label: b('хранит версии', 'keeps versions'),
    what: b('DaemonSet записывает каждую версию шаблона в отдельную ControllerRevision.', 'The DaemonSet writes each template version into its own ControllerRevision.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl rollout history daemonset -n kube-system node-agent'],
  },
  dsEPods: {
    label: b('на каждый узел', 'onto each node'),
    what: b('DaemonSet создаёт поды сам, по одному на узел.', 'The DaemonSet creates pods itself, one per node.'),
    who: b('Контроллер DaemonSet.', 'The DaemonSet controller.'),
    see: ['kubectl describe daemonset -n kube-system node-agent'],
  },

  // ── CronJob ──
  cjHead: {
    label: 'CronJob nightly',
    sub: 'schedule: "0 3 * * *"',
    what: b('Описание задачи, которая запускается по расписанию в формате cron, здесь каждый день в три часа ночи.', 'The description of a task that runs on a cron schedule, here every day at three in the morning.'),
    who: b('Его пишете вы, а работу выполняет контроллер CronJob.', 'You write it; the CronJob controller does the work.'),
    see: ['kubectl get cronjob nightly'],
  },
  cjPromise: {
    label: b('Обещает довести работу до конца, а не держать её запущенной', 'Promises to finish the work, not keep it running'),
    what: b('Под задания завершается, и это успех. При ошибке Job создаёт новый под, пока не исчерпает backoffLimit.', 'The job’s pod exits, and that is success. On failure the Job creates a new pod until backoffLimit runs out.'),
    who: b('Контроллеры CronJob и Job вместе.', 'The CronJob and Job controllers together.'),
    see: ['kubectl get jobs -l app=nightly'],
  },
  cjMid: {
    label: 'Job',
    sub: 'nightly-29012580',
    what: b('Один запуск задачи. Число в имени получено из времени запуска по расписанию.', 'One run of the task. The number in its name comes from the scheduled time.'),
    who: b('Контроллер CronJob создаёт Job в назначенное время.', 'The CronJob controller creates the Job at the scheduled time.'),
    see: ['kubectl get job nightly-29012580', 'kubectl describe job nightly-29012580'],
    example: true,
  },
  cjPods: {
    label: b('Поды, которые завершаются', 'Pods that run to completion'),
    what: b('У подов задания restartPolicy: OnFailure или Never: под работает, пока работа не сделана, и не перезапускается после успеха.', 'Job pods have restartPolicy: OnFailure or Never: a pod runs until the work is done and is not restarted after success.'),
    who: b('Контроллер Job.', 'The Job controller.'),
    see: ['kubectl get pods -l job-name=nightly-29012580'],
  },
  cjP0: {
    label: 'nightly-29012580-7kx2p',
    sub: b('Error, ошибка в первой попытке', 'Error, the first attempt failed'),
    what: b('Первая попытка завершилась с ошибкой. Под остаётся для чтения журнала, а Job создаёт следующую попытку.', 'The first attempt ended with an error. The pod stays so its log can be read, and the Job creates the next attempt.'),
    who: b('Контроллер Job.', 'The Job controller.'),
    see: ['kubectl logs nightly-29012580-7kx2p'],
    example: true,
  },
  cjP1: { label: 'nightly-29012580-q2m8d', sub: b('Completed, работа сделана', 'Completed, the work is done'), cardOf: 'cjP0' },
  cjP2: { label: 'nightly-29014020-…', sub: b('следующий запуск завтра', 'the next run is tomorrow'), cardOf: 'cjP0' },
  cjLabels: {
    label: b('Что пишется в под', 'What goes into the pod'),
    sub: 'ownerReferences: Job nightly-29012580\nbatch.kubernetes.io/job-name=\nnightly-29012580\nbatch.kubernetes.io/controller-uid=…',
    what: b('Метки job-name и controller-uid связывают поды с их заданием, даже если появится другое задание с тем же именем.', 'The job-name and controller-uid labels tie the pods to their Job, even if another Job with the same name appears.'),
    who: b('Контроллер Job.', 'The Job controller.'),
    see: ['kubectl get pods -l batch.kubernetes.io/job-name=nightly-29012580 --show-labels'],
  },
  cjScale: {
    label: b('kubectl scale к CronJob не применяют: число одновременных подов задаёт spec.parallelism у Job', 'kubectl scale is not used on a CronJob: spec.parallelism of the Job sets how many pods run at once'),
    what: b('Сколько подов задание запускает одновременно, задаёт parallelism, а сколько успешных нужно, completions.', 'parallelism sets how many pods the Job runs at once, and completions how many successes are needed.'),
    who: b('Поля задаёте вы в шаблоне jobTemplate.', 'You set the fields in jobTemplate.'),
    see: ['kubectl get cronjob nightly -o jsonpath={.spec.jobTemplate.spec.parallelism}'],
  },
  cjEMid: {
    label: b('создаёт по расписанию', 'creates on schedule'),
    what: b('В назначенное время CronJob создаёт новый Job и хранит несколько последних (successfulJobsHistoryLimit).', 'At the scheduled time the CronJob creates a new Job and keeps the last few (successfulJobsHistoryLimit).'),
    who: b('Контроллер CronJob.', 'The CronJob controller.'),
    see: ['kubectl get jobs --watch'],
  },
  cjEPods: {
    label: b('создаёт попытки', 'creates attempts'),
    what: b('Job создаёт поды, пока не наберёт нужное число успешных завершений или не исчерпает число попыток.', 'The Job creates pods until it has the required number of successful completions or runs out of attempts.'),
    who: b('Контроллер Job.', 'The Job controller.'),
    see: ['kubectl describe job nightly-29012580 | grep -A5 Events'],
  },
};
