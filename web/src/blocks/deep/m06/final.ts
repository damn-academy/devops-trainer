// The last lesson of module 6: the module quiz (4–6 items, at least two
// types, an application item) and the way to the module exam deep.exam.m06.
// The items mix the lessons of the module.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { V, srcs } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m06-restore-bug',
    kind: 'bugfind',
    prompt: bi('Эта заявка должна получить данные из снимка `db-snap`, а остаётся в Pending. Щёлкните по строке с ошибкой.', 'This claim should get its data from the snapshot `db-snap`, but it stays Pending. Click the line with the mistake.'),
    lang: 'yaml',
    code: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-restored
spec:
  storageClassName: csi-hostpath-sc
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi
  dataSource:
    apiGroup: snapshot.storage.k8s.io
    kind: PersistentVolumeClaim
    name: db-snap`,
    bug: [13],
    why: {
      6: bi('Класс должен быть того же драйвера, что снимал снимок, и `csi-hostpath-sc` им подходит.', 'The class has to belong to the driver that took the snapshot, and `csi-hostpath-sc` does.'),
      10: bi('Размер не меньше размера снимка, так можно.', 'The size is not smaller than the snapshot’s, which is fine.'),
      13: bi('Источник — снимок, поэтому `kind: VolumeSnapshot`. С `kind: PersistentVolumeClaim` провизионер ищет заявку `db-snap`, чтобы скопировать её, не находит и пишет событие `ProvisioningFailed` с текстом `claim in dataSource not bound or invalid`, а заявка остаётся в Pending.', 'The source is a snapshot, so `kind: VolumeSnapshot`. With `kind: PersistentVolumeClaim` the provisioner looks for a claim `db-snap` to copy, does not find it and writes the event `ProvisioningFailed` with `claim in dataSource not bound or invalid`, and the claim stays Pending.'),
    },
    concepts: ['deep.volume-snapshot'],
  },
  {
    id: 'deep.q.m06-mapping',
    kind: 'fill-command',
    prompt: bi('Проверьте копию `shop-daily`, восстановив пространство имён `shop` под именем `shop-test`, чтобы не задеть работающий магазин.', 'Test the backup `shop-daily` by restoring the namespace `shop` under the name `shop-test`, so as not to touch the running shop.'),
    template: 'velero restore create --from-backup shop-daily ___',
    answers: ['--namespace-mappings shop:shop-test', '--namespace-mappings=shop:shop-test'],
    misconceptions: [{ match: '--include-namespaces shop-test', why: bi('В копии нет пространства имён `shop-test`: этот флаг выбирает, что восстанавливать, а не куда.', 'The backup has no namespace `shop-test`: this flag chooses what to restore, not where.') }],
    concepts: ['deep.velero'],
  },
  {
    id: 'deep.q.m06-wffc-order',
    kind: 'order',
    prompt: bi('Для класса с `WaitForFirstConsumer` создали заявку и под, который её использует. Расставьте события по порядку.', 'A class with `WaitForFirstConsumer`; a claim and a pod using it are created. Put the events in order.'),
    steps: [
      { id: 'wait', text: bi('заявка ждёт в Pending с событием WaitForFirstConsumer', 'the claim waits in Pending with the event WaitForFirstConsumer') },
      { id: 'node', text: bi('планировщик выбирает узел и пишет его в аннотацию заявки selected-node', 'the scheduler chooses a node and writes it into the claim’s selected-node annotation') },
      { id: 'create', text: bi('провизионер вызывает CreateVolume для этого узла', 'the provisioner calls CreateVolume for that node') },
      { id: 'bind', text: bi('заявка привязывается к новому PV, под привязывается к узлу', 'the claim is bound to the new PV, the pod is bound to the node') },
      { id: 'mount', text: bi('kubelet просит драйвер смонтировать диск в каталог пода', 'the kubelet asks the driver to mount the disk into the pod’s directory') },
    ],
    concepts: ['deep.wffc', 'deep.csi'],
  },
  {
    id: 'deep.q.m06-where-data',
    kind: 'match',
    prompt: bi('Под удалили и создали заново. Что стало с данными в каждом томе?', 'A pod was deleted and created again. What happened to the data in each volume?'),
    pairs: [
      { id: 'layer', left: bi('файл в слое контейнера', 'a file in the container’s layer'), right: bi('пропал вместе с контейнером', 'gone together with the container') },
      { id: 'empty', left: bi('emptyDir', 'emptyDir'), right: bi('пропал вместе с подом', 'gone together with the pod') },
      { id: 'host', left: bi('hostPath', 'hostPath'), right: bi('на месте, если под снова попал на тот же узел', 'in place if the pod landed on the same node again') },
      { id: 'pvc', left: bi('заявка PVC', 'a PVC claim'), right: bi('на месте на любом узле, где диск можно подключить', 'in place on any node where the disk can be attached') },
    ],
    concepts: ['deep.pod-dir', 'deep.hostpath', 'deep.pvc'],
  },
  mcq(
    'deep.q.m06-snap-backup',
    bi(
      'Команда снимает снимки всех томов каждую ночь и считает их резервными копиями. Какой сбой эти снимки не переживут?',
      'A team takes snapshots of all volumes every night and calls them backups. Which failure will those snapshots not survive?',
    ),
    options(
      [bi('Потеря кластера Ceph, на котором лежат и диски, и снимки.', 'The loss of the Ceph cluster that holds both the disks and the snapshots.'), bi('Снимок хранится в той же системе хранения, что и диск. Копия должна лежать отдельно, например в хранилище объектов Velero.', 'A snapshot is kept in the same storage system as the disk. A backup must lie apart, for example in Velero’s object store.')],
      [bi('Случайное удаление строк в базе в середине дня.', 'Rows accidentally deleted from the database in the middle of the day.'), bi('Ночной снимок вернёт базу на состояние ночи, это он умеет.', 'The night’s snapshot brings the database back to the night’s state; that it can do.')],
      [bi('Неудачное обновление схемы базы.', 'A failed upgrade of the database schema.'), bi('Из снимка до обновления можно создать новую заявку и вернуться к нему.', 'A new claim can be created from the snapshot before the upgrade, and that is the way back.')],
    ),
    ['deep.volume-snapshot', 'deep.velero'],
  ),
];

export const final: Lesson = {
  id: 'deep.m06.final',
  block: 'deep',
  title: bi('Итоги модуля 6: проверка и экзамен', 'Module 6 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка в конце модуля спрашивает, как связаны между собой тома пода, заявки, классы хранения, драйвер CSI, снимки и резервные копии. Экзамен после неё проверяет, умеете ли вы давать приложениям диски и возвращать данные после аварии.',
    'The module quiz checks how pod volumes, claims, classes, the CSI driver, snapshots and backups fit together, and the exam checks that you can give applications disks and get data back after a disaster.',
  ),
  introduces: [],
  uses: ['deep.pvc', 'deep.wffc', 'deep.volume-snapshot', 'deep.velero', 'deep.hostpath'],
  tier: 'core',
  minutes: 10,
  sources: srcs([V.pv, V.snapshots, V.velero, V.topology]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Проверка состоит из пяти вопросов по всему модулю и занимает около десяти минут. В первом вопросе нужно найти ошибку в манифесте, во втором дописать команду Velero, а остальные три спрашивают, как механизмы модуля работают вместе: в каком порядке выделяется диск, что происходит с данными разных томов и от каких сбоев защищает снимок.',
        'Five questions on the whole module, about ten minutes. Two of them ask you to find a mistake in a manifest or complete a command; the rest ask how the module’s mechanisms work together.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.exam.m06). Он занимает около 45 минут и состоит из шести карточек: пять задач решаются на свежих кластерах, а шестая карточка — вопрос о снимках etcd. В задачах нужно восстановить магазин из копии Velero, запустить под, который ждёт диск, откатить базу к снимку и увеличить заявку, а способ решения последней задачи в уроках не показывали, и его придётся найти в документации. Открыты документация Kubernetes, `kubectl explain` и `velero --help`. Экзамен засчитан, если вы набрали не меньше 70 % баллов и решили обязательную задачу с восстановлением из копии. Пересдать экзамен можно через сутки, и задачи в пересдаче будут другими.',
        '[The module exam](#/exam/deep.exam.m06) has five tasks on fresh clusters and one question. The tasks are to restore the shop from a Velero backup, start a pod waiting for its disk, roll a database back to a snapshot, grow a claim, and solve a task whose method you will find in the documentation because the lessons did not show it; the question is about etcd snapshots. The Kubernetes documentation, `kubectl explain` and `velero --help` are open. The exam passes at 70% of the points if the required restore task is solved; a retake is possible after a day, and it gets other tasks.',
      ),
    },
  ],
};
