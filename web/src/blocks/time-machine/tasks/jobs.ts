// Task "jobs": run a nightly backup once and then on a schedule. From a pod
// that is not restarted (v0.2) to Job, ScheduledJob, CronJob and the rules
// that decide whether a failed run is retried (v1.31). The recorded errors
// come from the native drivers of v1.7, v1.20 and v1.24 (AUTHORING.md).

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const KB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const W = (branch: string, path: string) => `https://github.com/kubernetes/website/blob/${branch}/${path}`;

const CMD = '["sh", "-c", "echo backup done"]';

/** The backup pod of 2014 in v1beta1 JSON; the restart policy moved in v0.3. */
const pod = (v02: boolean): TaskFile => ({
  name: 'backup.json',
  body: JSON.stringify({
    id: 'backup',
    kind: 'Pod',
    apiVersion: 'v1beta1',
    labels: { app: 'backup' },
    desiredState: {
      manifest: {
        version: 'v1beta1',
        id: 'backup',
        containers: [{ name: 'backup', image: 'busybox', command: ['sh', '-c', 'echo backup done'] }],
        ...(v02 ? {} : { restartPolicy: { never: {} } }),
      },
      ...(v02 ? { restartpolicy: { type: 'RestartNever' } } : {}),
    },
  }, null, 2) + '\n',
});

const job = (apiVersion: string, extra = ''): TaskFile => ({
  name: 'backup.yaml',
  body: `apiVersion: ${apiVersion}
kind: Job
metadata:
  name: backup
spec:
${extra}  template:
    metadata:
      labels:
        app: backup
    spec:
      restartPolicy: Never
      containers:
      - name: backup
        image: busybox
        command: ${CMD}
`,
});

const cron = (apiVersion: string, kind: string, ttl: boolean): TaskFile => ({
  name: 'schedule.yaml',
  body: `apiVersion: ${apiVersion}
kind: ${kind}
metadata:
  name: backup
spec:
  schedule: "*/1 * * * *"
  jobTemplate:
    metadata:
      labels:
        app: backup
    spec:
${ttl ? '      ttlSecondsAfterFinished: 600\n' : ''}      template:
        metadata:
          labels:
            app: backup
        spec:
          restartPolicy: OnFailure
          containers:
          - name: backup
            image: busybox
            command: ${CMD}
`,
});

const pfp = `  backoffLimit: 3
  podFailurePolicy:
    rules:
    - action: FailJob
      onExitCodes:
        containerName: backup
        operator: In
        values: [42]
    - action: Ignore
      onPodConditions:
      - type: DisruptionTarget
`;

const podGoals = (policy: string, finishes = true): Goal[] => [
  { id: 'exists', text: bi('В кластере есть под backup с меткой app=backup.', 'The cluster has a pod named backup, labelled app=backup.'), check: { type: 'exists', kind: 'Pod', labels: { app: 'backup' } } },
  { id: 'once', text: bi('Политика перезапуска пода не даёт запускать его контейнер повторно.', 'The pod’s restart policy keeps its container from being started again.'), check: { type: 'output', cmd: 'kubecfg -json get pods/backup', matches: policy } },
  // v0.3: the kubelet honours restartPolicy never (pkg/kubelet/kubelet.go), the
  // apiserver reports a pod whose containers stopped as Terminated, read as Succeeded.
  ...finishes ? [{ id: 'finished', text: bi('Копирование завершилось: под backup закончил работу и не запущен заново.', 'The backup finished: the backup pod has completed and was not started again.'), check: { type: 'running', labels: { app: 'backup' }, count: 1, phase: 'Succeeded' } } satisfies Goal] : [],
];

const jobGoals: Goal[] = [
  { id: 'exists', text: bi('В кластере есть Job с именем backup.', 'The cluster has a Job named backup.'), check: { type: 'exists', kind: 'Job', name: 'backup' } },
  { id: 'done', text: bi('Job отметил одно успешное завершение пода.', 'The Job has counted one successful pod.'), check: { type: 'field', kind: 'Job', name: 'backup', namespace: 'default', path: 'status.succeeded', equals: 1 } },
];

const cronGoals = (kind: string): Goal[] => [
  { id: 'schedule', text: bi(`В кластере есть ${kind} с именем backup.`, `The cluster has a ${kind} named backup.`), check: { type: 'exists', kind, name: 'backup' } },
  { id: 'run', text: bi('По расписанию создан Job с меткой app=backup.', 'The schedule has created a Job labelled app=backup.'), check: { type: 'exists', kind: 'Job', labels: { app: 'backup' }, namePattern: '^backup-\\d+$' } },
];

const kubecfgCommands = [
  { cmd: 'kubecfg -c ~/backup.json create pods', goal: 'exists', note: bi('создаёт под из файла', 'creates the pod from the file') },
  { cmd: 'kubecfg list pods', note: bi('показывает поды и их состояние', 'lists the pods and their state') },
  { cmd: 'kubecfg -json get pods/backup', goal: 'once', note: bi('показывает под целиком в JSON, вместе с политикой перезапуска', 'prints the whole pod as JSON, the restart policy included') },
];

const jobCommands = [
  { cmd: 'kubectl create -f ~/backup.yaml', goal: 'exists', note: bi('создаёт Job из манифеста', 'creates the Job from the manifest') },
  { cmd: 'kubectl get jobs', note: bi('показывает Job и сколько его подов завершилось успешно', 'shows the Job and how many of its pods succeeded') },
  { cmd: 'kubectl get pods -a', note: bi('показывает поды вместе с завершёнными: без флага -a kubectl тех лет их скрывал', 'lists the pods, finished ones included: without -a the kubectl of that time hid them') },
];

const cronCommands = [
  { cmd: 'kubectl create -f ~/schedule.yaml', goal: 'schedule', note: bi('создаёт расписание из манифеста', 'creates the schedule from the manifest') },
  { cmd: 'kubectl get jobs', note: bi('показывает Job, созданные по расписанию; первый появляется в начале следующей минуты', 'shows the Jobs the schedule created; the first appears at the start of the next minute') },
];

export const JOBS: Task = {
  id: 'jobs',
  title: bi('Запустить резервное копирование один раз и по расписанию', 'Run a backup once and on a schedule'),
  situation: bi(
    'Каждую ночь базу данных нужно копировать в хранилище, и сейчас это делает скрипт на отдельной машине, о котором все забывают, пока он не перестанет работать. Перенесите задачу в кластер: сначала запустите копирование один раз и убедитесь, что оно завершилось, а потом поставьте его на расписание.',
    'Every night the database has to be copied to storage, and today a script on a separate machine does it, and everyone forgets about the script until it stops working. Move the work into the cluster: first run the backup once and make sure it has finished, then put it on a schedule.',
  ),
  features: ['pod', 'job', 'scheduledjob', 'cronjob', 'ttl-after-finished', 'pod-failure-policy'],
  stops: [
    {
      version: 'v0.2',
      title: bi('Под, который не перезапускают', 'A pod that is not restarted'),
      explain: bi(
        'В 2014 году в Kubernetes нет объекта для разовой работы, поэтому копирование запускают обычным подом. Чтобы контейнер не запускался заново после того, как скрипт завершился, у пода в разделе desiredState задают политику перезапуска restartpolicy с типом RestartNever. В v0.2 API-сервер сохраняет эту политику, но узлу передаёт только manifest со списком контейнеров, и kubelet запускает завершившийся контейнер снова. Сколько раз копирование выполнилось и чем оно кончилось, кластер не запоминает: за подом следит человек.',
        'In 2014 Kubernetes has no object for one-off work, so the backup runs as an ordinary pod. To keep the container from starting again after the script ends, the pod’s desiredState sets the restart policy restartpolicy to type RestartNever. In v0.2 the API server stores this policy but hands the node only the manifest with the list of containers, so the kubelet starts the finished container again. The cluster does not record how many times the backup ran or how it ended: a person watches the pod.',
      ),
      files: [pod(true)],
      commands: kubecfgCommands,
      goals: podGoals('"restartpolicy":\\{"type":"RestartNever"\\}', false),
      easier: bi(
        'По сравнению со скриптом на отдельной машине кластер сам выбирает узел для копирования и запускает на нём контейнер.',
        'Compared with a script on a separate machine, the cluster picks a node for the backup and starts the container there itself.',
      ),
      docs: [
        { label: bi('Поды в документации v0.2', 'Pods in the v0.2 docs'), url: KB('v0.2', 'docs/pods.md') },
        { label: bi('Типы API v1beta1 в v0.2: RestartPolicy', 'v1beta1 API types in v0.2: RestartPolicy'), url: KB('v0.2', 'pkg/api/v1beta1/types.go') },
      ],
    },
    {
      version: 'v0.3',
      title: bi('Политика перезапуска в манифесте контейнеров', 'The restart policy in the container manifest'),
      explain: bi(
        'В v0.3 политика перезапуска переехала в manifest, рядом со списком контейнеров, и стала объектом с одним из полей always, onFailure или never. Поэтому разовый под теперь описывают как restartPolicy: {"never": {}}, а старое поле restartpolicy в desiredState API-сервер больше не читает. Manifest доходит до узла, и kubelet теперь сам не запускает завершившийся контейнер снова, а под получает статус Terminated.',
        'In v0.3 the restart policy moved into manifest, next to the list of containers, and became an object with one of the fields always, onFailure or never. A one-off pod is therefore written as restartPolicy: {"never": {}}, and the API server no longer reads the old restartpolicy field of desiredState. The manifest reaches the node, so the kubelet itself no longer starts a finished container again, and the pod gets the status Terminated.',
      ),
      files: [pod(false)],
      commands: kubecfgCommands,
      goals: podGoals('"restartPolicy":\\{"never":\\{\\}\\}'),
      easier: bi(
        'Политика перезапуска стоит в том же manifest, что и контейнеры, поэтому её видно в шаблоне пода контроллера репликации и в ответе узла.',
        'The restart policy sits in the same manifest as the containers, so it shows in a replication controller’s pod template and in what the node reports.',
      ),
      docs: [
        { label: bi('Типы API v1beta1 в v0.3: ContainerManifest', 'v1beta1 API types in v0.3: ContainerManifest'), url: KB('v0.3', 'pkg/api/v1beta1/types.go') },
        { label: bi('Поды в документации v0.3', 'Pods in the v0.3 docs'), url: KB('v0.3', 'docs/pods.md') },
      ],
    },
    {
      version: 'v1.1',
      title: bi('Job в бета-версии extensions/v1beta1', 'A Job in beta, extensions/v1beta1'),
      explain: bi(
        'В v1.1 появился объект Job в группе extensions/v1beta1. Job создаёт под по шаблону и запускает новый, если прежний завершился с ошибкой, пока заданное число подов (поле completions, по умолчанию один) не завершится успешно. Число успешных завершений Job хранит в status.succeeded, поэтому результат копирования виден в API.',
        'v1.1 added the Job object in the extensions/v1beta1 group. A Job creates a pod from its template and starts a new one when the previous one fails, until the requested number of pods (the completions field, one by default) has succeeded. The Job keeps the number of successful pods in status.succeeded, so the result of the backup is visible in the API.',
      ),
      files: [job('extensions/v1beta1')],
      commands: jobCommands,
      goals: jobGoals,
      easier: bi(
        'Повторять копирование после сбоя и запоминать, что оно удалось, теперь будет контроллер Job, а не человек у консоли.',
        'The Job controller, not a person at the console, now retries the backup after a failure and records that it succeeded.',
      ),
      docs: [
        { label: bi('Jobs в документации v1.1', 'Jobs in the v1.1 docs'), url: KB('v1.1.1', 'docs/user-guide/jobs.md') },
        { label: bi('Типы extensions/v1beta1 в v1.1: JobSpec', 'extensions/v1beta1 types in v1.1: JobSpec'), url: KB('v1.1.1', 'pkg/apis/extensions/v1beta1/types.go') },
      ],
    },
    {
      version: 'v1.2',
      title: bi('Стабильный Job в batch/v1', 'A stable Job in batch/v1'),
      explain: bi(
        'В v1.2 Job стал стабильным в группе batch/v1. API-сервер сам добавляет шаблону пода метку controller-uid с уникальным номером Job и строит по ней селектор, поэтому поды двух разных Job с одинаковыми метками не путаются. В манифесте меняется только apiVersion.',
        'In v1.2 Job became stable in the batch/v1 group. The API server adds a controller-uid label with the Job’s unique id to the pod template and builds the selector from it, so the pods of two Jobs with the same labels are not mixed up. Only apiVersion changes in the manifest.',
      ),
      files: [job('batch/v1')],
      commands: jobCommands,
      goals: jobGoals,
      easier: bi(
        'Селектор подов больше не нужно придумывать и следить за его уникальностью: API-сервер создаёт его сам.',
        'You no longer invent the pod selector and keep it unique: the API server creates it.',
      ),
      docs: [
        { label: bi('Jobs в документации v1.2', 'Jobs in the v1.2 docs'), url: KB('v1.2.0', 'docs/user-guide/jobs.md') },
        { label: bi('Список изменений v1.2', 'The v1.2 changelog'), url: CL(2) },
      ],
    },
    {
      version: 'v1.4',
      title: bi('ScheduledJob: Job по расписанию, альфа-версия', 'ScheduledJob: a Job on a schedule, in alpha'),
      explain: bi(
        'В v1.4 появился объект ScheduledJob в группе batch/v2alpha1: он хранит расписание в формате cron и шаблон Job, а контроллер создаёт по шаблону новый Job в назначенное время. Группа batch/v2alpha1 по умолчанию выключена, и включает её флаг API-сервера --runtime-config=batch/v2alpha1=true. Песочница запускает API-сервер без этого флага, поэтому манифест здесь показан для сравнения, а цели этой остановки в песочнице не отметятся.',
        'v1.4 added the ScheduledJob object in the batch/v2alpha1 group: it holds a cron schedule and a Job template, and its controller creates a new Job from the template at the scheduled time. The batch/v2alpha1 group is off by default and is turned on by the API server flag --runtime-config=batch/v2alpha1=true. The sandbox starts the API server without this flag, so the manifest is shown for comparison and the goals cannot be met in the sandbox.',
      ),
      files: [job('batch/v1'), cron('batch/v2alpha1', 'ScheduledJob', false)],
      commands: cronCommands,
      goals: cronGoals('ScheduledJob'),
      needsFlag: '--runtime-config=batch/v2alpha1=true',
      easier: bi(
        'Расписание хранится в кластере рядом с самой задачей, и отдельная машина с crontab больше не нужна.',
        'The schedule is stored in the cluster next to the work itself, and a separate machine with a crontab is no longer needed.',
      ),
      docs: [
        { label: bi('Scheduled Jobs в документации v1.4', 'Scheduled Jobs in the v1.4 docs'), url: W('release-1.4', 'docs/user-guide/cron-jobs.md') },
        { label: bi('Список изменений v1.4', 'The v1.4 changelog'), url: CL(4) },
      ],
    },
    {
      version: 'v1.5',
      title: bi('ScheduledJob переименован в CronJob', 'ScheduledJob renamed to CronJob'),
      explain: bi(
        'В v1.5 объект ScheduledJob переименовали в CronJob, чтобы название напоминало о формате расписания. Группа осталась прежней, batch/v2alpha1, и по-прежнему включается только флагом --runtime-config=batch/v2alpha1=true, которого у песочницы нет.',
        'In v1.5 the ScheduledJob object was renamed to CronJob so that the name recalls the schedule format. The group stayed batch/v2alpha1 and is still turned on only by the --runtime-config=batch/v2alpha1=true flag, which the sandbox does not set.',
      ),
      files: [job('batch/v1'), cron('batch/v2alpha1', 'CronJob', false)],
      commands: cronCommands,
      goals: cronGoals('CronJob'),
      needsFlag: '--runtime-config=batch/v2alpha1=true',
      easier: bi(
        'Имя объекта совпадает с привычным словом cron, и с этой версии оно больше не меняется.',
        'The object’s name matches the familiar word cron, and it has not changed since.',
      ),
      docs: [
        { label: bi('Cron Jobs в документации v1.5', 'Cron Jobs in the v1.5 docs'), url: W('release-1.5', 'docs/user-guide/cron-jobs.md') },
        { label: bi('Список изменений v1.5', 'The v1.5 changelog'), url: CL(5) },
      ],
    },
    {
      version: 'v1.8',
      title: bi('CronJob в бета-версии, включён по умолчанию', 'CronJob in beta, on by default'),
      explain: bi(
        'В v1.8 CronJob перешёл в группу batch/v1beta1, которая включена по умолчанию, и расписание работает в любом кластере без флагов API-сервера. Первый Job контроллер создаёт в начале следующей минуты, потому что расписание */1 * * * * означает «каждую минуту».',
        'In v1.8 CronJob moved to the batch/v1beta1 group, which is on by default, so a schedule works in any cluster without API server flags. The controller creates the first Job at the start of the next minute, because the schedule "*/1 * * * *" means “every minute”.',
      ),
      files: [job('batch/v1'), cron('batch/v1beta1', 'CronJob', false)],
      commands: cronCommands,
      goals: cronGoals('CronJob'),
      failsBefore: {
        version: 'v1.7',
        cmd: 'kubectl create -f ~/schedule.yaml',
        expect: 'no matches for batch/, Kind=CronJob',
        explain: bi(
          'В v1.7 группы batch/v1beta1 ещё нет, а batch/v2alpha1 выключена, поэтому kubectl не находит в API-сервере ни одной версии объекта CronJob и ничего не создаёт.',
          'v1.7 has no batch/v1beta1 group yet and batch/v2alpha1 is off, so kubectl finds no version of the CronJob object in the API server and creates nothing.',
        ),
      },
      easier: bi(
        'Расписание больше не требует доступа к флагам API-сервера: его создаёт любой пользователь, которому разрешено создавать CronJob.',
        'A schedule no longer needs access to the API server flags: any user allowed to create a CronJob can create one.',
      ),
      docs: [
        { label: bi('CronJob в документации v1.8', 'CronJob in the v1.8 docs'), url: W('release-1.8', 'docs/concepts/workloads/controllers/cron-jobs.md') },
        { label: bi('Список изменений v1.8', 'The v1.8 changelog'), url: CL(8) },
      ],
    },
    {
      version: 'v1.21',
      title: bi('Стабильный CronJob и удаление старых Job', 'A stable CronJob and cleanup of old Jobs'),
      explain: bi(
        'В v1.21 CronJob стал стабильным в группе batch/v1, а поле ttlSecondsAfterFinished в шаблоне Job перешло в бета-версию и включено по умолчанию. Это поле задаёт, сколько секунд завершённый Job хранится в кластере: при значении 600 его удаляют через десять минут вместе с подами. Чтобы не ждать начала минуты, Job можно запустить из расписания сразу командой kubectl create job --from=cronjob/backup.',
        'In v1.21 CronJob became stable in the batch/v1 group, and the ttlSecondsAfterFinished field of the Job template moved to beta and is on by default. The field sets how many seconds a finished Job stays in the cluster: with 600 it is removed after ten minutes together with its pods. To avoid waiting for the next minute, a Job can be started from the schedule at once with kubectl create job --from=cronjob/backup.',
      ),
      files: [job('batch/v1'), cron('batch/v1', 'CronJob', true)],
      commands: [
        ...cronCommands,
        { cmd: 'kubectl create job backup-now --from=cronjob/backup', goal: 'now', note: bi('сразу запускает Job по шаблону расписания', 'starts a Job from the schedule’s template at once') },
      ],
      goals: [
        ...cronGoals('CronJob'),
        { id: 'ttl', text: bi('Завершённые Job расписания удаляются через 600 секунд, то есть через десять минут.', 'The schedule’s finished Jobs are removed after 600 seconds, that is ten minutes.'), check: { type: 'field', kind: 'CronJob', name: 'backup', namespace: 'default', path: 'spec.jobTemplate.spec.ttlSecondsAfterFinished', equals: 600 } },
        { id: 'now', text: bi('Job backup-now, запущенный вручную, завершился успешно.', 'The Job backup-now, started by hand, has succeeded.'), check: { type: 'field', kind: 'Job', name: 'backup-now', namespace: 'default', path: 'status.succeeded', equals: 1 } },
      ],
      failsBefore: {
        version: 'v1.20',
        cmd: 'kubectl create -f ~/schedule.yaml',
        expect: 'no matches for kind "CronJob" in version "batch/v1"',
        explain: bi(
          'В v1.20 CronJob есть только в бета-версии batch/v1beta1, поэтому манифест с apiVersion: batch/v1 kubectl отклоняет: такой версии объекта в API-сервере нет.',
          'In v1.20 CronJob exists only in beta, batch/v1beta1, so kubectl rejects the manifest with apiVersion: batch/v1: the API server has no such version of the object.',
        ),
      },
      easier: bi(
        'Завершённые Job больше не копятся в кластере: их удаляет контроллер по ttlSecondsAfterFinished, а не скрипт уборки.',
        'Finished Jobs no longer pile up in the cluster: a controller removes them by ttlSecondsAfterFinished instead of a cleanup script.',
      ),
      docs: [
        { label: bi('CronJob в документации v1.21', 'CronJob in the v1.21 docs'), url: W('release-1.21', 'content/en/docs/concepts/workloads/controllers/cron-jobs.md') },
        { label: bi('Удаление завершённых Job по TTL в v1.21', 'TTL cleanup of finished Jobs in v1.21'), url: W('release-1.21', 'content/en/docs/concepts/workloads/controllers/ttlafterfinished.md') },
      ],
    },
    {
      version: 'v1.31',
      title: bi('Правила для сбоев: podFailurePolicy', 'Rules for failures: podFailurePolicy'),
      explain: bi(
        'До v1.26 Job повторял любой сбой пода, пока не исчерпает число попыток, заданное полем backoffLimit, даже если повтор бесполезен. В v1.26 поле podFailurePolicy включили по умолчанию в бета-версии, а в v1.31 оно стало стабильным: правило с действием FailJob останавливает весь Job, если контейнер backup завершился с кодом 42, который скрипт возвращает при испорченной копии, а правило Ignore не засчитывает попытку, когда под выселили с узла (условие DisruptionTarget). Для таких правил у пода должна быть политика перезапуска Never.',
        'Before v1.26 a Job retried every pod failure until backoffLimit ran out, even when a retry was pointless. In v1.26 the podFailurePolicy field was turned on by default in beta, and in v1.31 it became stable: a rule with action FailJob stops the whole Job when the backup container exits with code 42, which the script returns for a corrupt copy, and an Ignore rule does not count the attempt when the pod was evicted from its node (the DisruptionTarget condition). These rules need the pod’s restart policy to be Never.',
      ),
      files: [job('batch/v1', pfp)],
      commands: jobCommands.map((c) => c.cmd === 'kubectl get pods -a' ? { cmd: 'kubectl get pods', note: bi('показывает все поды, включая завершённые', 'lists all pods, finished ones included') } : c),
      goals: [
        ...jobGoals,
        { id: 'policy', text: bi('Первое правило podFailurePolicy останавливает Job при коде 42.', 'The first podFailurePolicy rule fails the Job on exit code 42.'), check: { type: 'field', kind: 'Job', name: 'backup', namespace: 'default', path: 'spec.podFailurePolicy.rules.0.action', equals: 'FailJob' } },
      ],
      failsBefore: {
        version: 'v1.24',
        cmd: 'kubectl create -f ~/backup.yaml',
        expect: 'unknown field "podFailurePolicy" in io\\.k8s\\.api\\.batch\\.v1\\.JobSpec',
        explain: bi(
          'В v1.24 у Job нет поля podFailurePolicy: оно появилось в альфа-версии в v1.25. Перед отправкой kubectl сверяет манифест со схемой API-сервера и отказывается создавать Job с незнакомым полем.',
          'In v1.24 a Job has no podFailurePolicy field: it appeared in alpha in v1.25. Before sending, kubectl checks the manifest against the API server’s schema and refuses to create a Job with an unknown field.',
        ),
      },
      easier: bi(
        'Бесполезные повторы больше не тратят время и узлы: Job завершается сразу, когда код выхода говорит, что повтор не поможет.',
        'Pointless retries no longer waste time and nodes: the Job ends at once when the exit code says a retry will not help.',
      ),
      docs: [
        { label: bi('Jobs в документации v1.31: Pod failure policy', 'Jobs in the v1.31 docs: Pod failure policy'), url: W('release-1.31', 'content/en/docs/concepts/workloads/controllers/job.md') },
        { label: bi('Список изменений v1.31', 'The v1.31 changelog'), url: CL(31) },
      ],
    },
  ],
};
