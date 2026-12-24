// Module 4, the final lesson: a recap and the module test (the way of an
// order, the conditions, the doors and the diagnosis, with a bug hunt in a
// Postgres manifest).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../m3/shared';

export const M4_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m4f-path',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги заказа базы Postgres от команды `kubectl apply` до работающих экземпляров.', 'Arrange the steps of a Postgres order from `kubectl apply` to running instances.'),
    steps: [
      { id: 'api', text: bi('сервер `cozystack-api` проверяет права и схему и принимает объект Postgres', '`cozystack-api` checks permissions and the schema and accepts the Postgres object') },
      { id: 'hr', text: bi('появляется HelmRelease `postgres-<имя>`', 'the `postgres-<name>` HelmRelease appears') },
      { id: 'helm', text: bi('контроллер Helm из Flux устанавливает чарт `postgres` и создаёт объект Cluster', 'Flux’s Helm controller installs the `postgres` chart and creates the Cluster object') },
      { id: 'cnpg', text: bi('оператор CloudNativePG создаёт поды экземпляров, тома и Service', 'the CloudNativePG operator creates the instance pods, volumes and Services') },
      { id: 'ready', text: bi('WorkloadMonitor видит работающие экземпляры, и `WorkloadsReady` становится True', 'the WorkloadMonitor sees working instances, and `WorkloadsReady` becomes True') },
    ],
    explain: bi('Каждый шаг выполняет своя программа, и на каждом заказ может остановиться; порядок диагностики проходит эту цепочку в обратную сторону.', 'Each step is done by its own program, and the order may stop at any of them; the order of diagnosis walks this chain backwards.'),
    concepts: ['cozy.application', 'cozy.cloudnative-pg'],
  } as QuizItem,
  {
    id: 'cozy.q.m4f-bug',
    kind: 'bugfind',
    prompt: bi('Сотрудник академии отправил этот манифест, а базы в тенанте academy так и не появилось. Найдите строку с ошибкой.', 'An academy employee sent this manifest, and no database appeared in the academy tenant. Find the line with the error.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: academy
spec:
  replicas: 1
  size: 5Gi`,
    bug: [5],
    why: {
      5: bi('Пространство имён тенанта academy называется `tenant-academy`. Пространства `academy` нет, и API отклонит запрос.', 'The namespace of the academy tenant is `tenant-academy`. There is no `academy` namespace, and the API rejects the request.'),
      2: bi('Здесь всё верно: вид приложения Postgres пишется с заглавной буквы.', 'This line is right: the application kind Postgres is capitalized.'),
      8: bi('Здесь всё верно: размер тома задают так же, как в PVC.', 'This line is right: the volume size is written the same way as in a PVC.'),
    },
    concepts: ['cozy.application', 'cozy.tenant-namespace'],
  },
  {
    id: 'cozy.q.m4f-who',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, кто его создаёт.', 'Match each object with who creates it.'),
    pairs: [
      { id: 'hr', left: bi('HelmRelease postgres-orders', 'HelmRelease postgres-orders'), right: 'cozystack-api' },
      { id: 'cluster', left: bi('Cluster postgres-orders', 'Cluster postgres-orders'), right: bi('контроллер Helm из Flux', 'Flux’s Helm controller') },
      { id: 'pod', left: bi('под postgres-orders-1', 'pod postgres-orders-1'), right: bi('оператор CloudNativePG', 'the CloudNativePG operator') },
      { id: 'app', left: bi('объект Postgres orders', 'Postgres object orders'), right: bi('пользователь через консоль, kubectl или Terraform', 'a user through the console, kubectl or Terraform') },
    ],
    explain: bi('Пользователь создаёт только объект приложения, всё остальное платформа достраивает по цепочке.', 'A user creates only the application object; the platform builds everything else along the chain.'),
    concepts: ['cozy.application', 'cozy.three-doors'],
  },
  {
    id: 'cozy.q.m4f-doors',
    kind: 'multi',
    prompt: bi('Что верно для трёх дверей к API Cozystack: консоли, kubectl и Terraform?', 'Which is true of the three doors to the Cozystack API: the console, kubectl and Terraform?'),
    options: [
      { id: 'same', text: bi('все три отправляют один и тот же объект в `apps.cozystack.io`', 'all three send the same object to `apps.cozystack.io`'), correct: true, why: bi('Дальше путь заказа у них общий.', 'From there, the order takes the same path.') },
      { id: 'rbac', text: bi('права проверяются одинаково, кто бы ни заказывал', 'permissions are checked the same way whoever orders'), correct: true, why: bi('Все три двери идут через `cozystack-api` и RBAC тенанта.', 'All three doors go through `cozystack-api` and the tenant’s RBAC.') },
      { id: 'mf', text: bi('отличить, через какую дверь заказали, можно по `managedFields[].manager`', 'which door was used can be told by `managedFields[].manager`'), why: bi('У объекта приложения нет `managedFields`: `cozystack-api` собирает его из HelmRelease при каждом чтении и не запоминает, через какую дверь пришёл заказ. Лабораторные знают это только потому, что вкладка записывает запросы.', 'An application object has no `managedFields`: `cozystack-api` builds it from the HelmRelease on every read and does not remember which door the order came through. The labs know it only because the tab records the requests.') },
      { id: 'hidden', text: bi('базу, заказанную через Terraform, не видно в консоли', 'a database ordered with Terraform does not show in the console'), why: bi('Консоль читает тот же API и видит все приложения тенанта.', 'The console reads the same API and sees all the tenant’s applications.') },
      { id: 'hr', text: bi('Terraform создаёт HelmRelease напрямую', 'Terraform creates the HelmRelease directly'), why: bi('Terraform отправляет объект Postgres, а HelmRelease создаёт `cozystack-api`.', 'Terraform sends the Postgres object, and `cozystack-api` creates the HelmRelease.') },
    ],
    concepts: ['cozy.three-doors'],
  },
  mcq(
    'cozy.q.m4f-ro',
    bi('Отчёты академии только читают данные из базы `orders`, и их нужно увести с основного экземпляра. К какому Service подключать отчёты?', 'The academy’s reports only read data from the `orders` database, and they should be kept off the primary. Which Service should the reports connect to?'),
    options(
      ['postgres-orders-ro', bi('`-ro` указывает только на реплики, и основной экземпляр остаётся для записи.', '`-ro` points only to the replicas, and the primary stays for writes.')],
      ['postgres-orders-rw', bi('`-rw` указывает на основной экземпляр, а его нагрузку и нужно снять.', '`-rw` points to the primary, whose load is what should be taken off.')],
      ['postgres-orders-r', bi('`-r` указывает на любой экземпляр, включая основной.', '`-r` points to any instance, the primary included.')],
    ),
    ['cozy.cloudnative-pg'],
  ),
  mcq(
    'cozy.q.m4f-conditions',
    bi('У базы `orders` после изменения размера условия такие: `Ready=Unknown`, `Released=False` с причиной UpgradeFailed, `WorkloadsReady=True`. Что это значит?', 'After a size change the `orders` database has these conditions: `Ready=Unknown`, `Released=False` with reason UpgradeFailed, `WorkloadsReady=True`. What does it mean?'),
    options(
      [bi('База работает, а обновление чарта не прошло, и HelmRelease его повторяет', 'The database is running, while the failed chart upgrade is retried by the HelmRelease'), bi('Released говорит об обновлении, WorkloadsReady — о работе экземпляров; искать причину нужно в событиях заданий и в квотах.', 'Released describes the upgrade, WorkloadsReady the instances’ work; look for the cause in the jobs’ events and the quotas.')],
      [bi('База не работает, и данные нужно восстанавливать из резервной копии', 'The database does not work, and the data must be restored from a backup'), bi('WorkloadsReady=True: экземпляры работают.', 'WorkloadsReady=True: the instances are running.')],
      [bi('Всё в порядке, консоль показывает устаревшее состояние', 'Everything is fine; the console shows a stale state'), bi('Released=False значит, что последнее обновление завершилось ошибкой.', 'Released=False means the last upgrade failed.')],
    ),
    ['cozy.app-conditions', 'cozy.workload-monitor', 'cozy.app-diagnosis'],
  ),
];

export const m4Final: Lesson = {
  id: 'cozystack-fundamentals.m4-final',
  block: BLOCK,
  title: finalTitle(4),
  summary: bi('Тест модуля проверяет, как вместе работают путь заказа, условия приложения, три двери к API и порядок диагностики.', 'The module quiz checks how the order path, the application conditions, the three doors to the API and the order of diagnosis work together.'),
  introduces: [],
  uses: ['cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'cozy.three-doors', 'cozy.workload-monitor', 'cozy.app-diagnosis', 'cozy.tenant-namespace'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.api, S.postgres]),
  sections: [
    text(
      'recap',
      'В этом модуле вы заказали базу данных и прошли за заказом весь путь. Приложение Cozystack — объект API `apps.cozystack.io`, который сервер `cozystack-api` хранит как HelmRelease; контроллер Helm из Flux ставит чарт, а оператор CloudNativePG создаёт экземпляры, тома и Service. Условия Ready и Released говорят об установке чарта, а WorkloadsReady, которое вычисляет WorkloadMonitor, говорит о том, работает ли база. Консоль, kubectl и Terraform отправляют один и тот же объект, а если приложение не готово, причину ищут сверху вниз: условия, HelmRelease, объекты чарта и их события, поды, квоты и общие сервисы. Тест ниже проверяет всё это вместе; в следующем модуле вы закажете виртуальную машину.',
      'In this module you ordered a database and followed the order along its whole path. A Cozystack application is an object of the `apps.cozystack.io` API that `cozystack-api` keeps as a HelmRelease; Flux’s Helm controller installs the chart, and the CloudNativePG operator creates the instances, volumes and Services. The Ready and Released conditions describe the chart install, while WorkloadsReady, computed by the WorkloadMonitor, says whether the database is running. The console, kubectl and Terraform send the same object, and when an application is not ready, you look for the cause from the top down: the conditions, the HelmRelease, the chart’s objects and their events, the pods, the quotas and the shared services. The quiz below checks all of this together; in the next module you will order a virtual machine.',
      'review',
    ),
    moduleQuiz(4, M4_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, приложите модуль к своей работе и ответьте себе на три вопроса:\n\n1. Какую базу данных ваша команда ждала дольше всего и через сколько рук прошла заявка на неё? Какие из этих шагов в Cozystack выполнили бы `cozystack-api`, контроллер Helm и оператор?\n2. Через какую дверь заказывала бы базы ваша команда: через консоль, через kubectl или через Terraform в своём репозитории, и почему?\n3. Вспомните последний случай, когда сервис «завис» после изменения настроек. С какого шага порядка диагностики вы начали бы его разбирать и какие команды выполнили бы первыми?',
      'Before you go on, apply the module to your own work and answer three questions for yourself:\n\n1. Which database did your team wait for longest, and how many hands did the request pass through? Which of those steps would `cozystack-api`, the Helm controller and the operator take over in Cozystack?\n2. Which door would your team use to order databases: the console, kubectl or Terraform in its repository, and why?\n3. Recall the last time a service got stuck after a settings change. At which step of the order of diagnosis would you start, and which commands would you run first?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
  ],
};
