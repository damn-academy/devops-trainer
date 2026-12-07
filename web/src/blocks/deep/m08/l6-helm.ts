// Module 8, lesson 6 «Инструкция или управляющий: Helm и оператор, приёмы
// операторов». Core idea: Helm renders manifests from a chart and applies
// them when someone runs it, then leaves; it does not see drift and knows
// nothing of the application's life. An operator runs in the cluster and
// keeps the state all the time. The patterns that make an operator safe:
// level-triggered reconcile, idempotence, one owner per object or field,
// leader election, status with conditions; capability levels. Helm itself is
// taught in the course Kubernetes (k8s-1.helm); here only the comparison.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { HELM_SIM_ONLY } from '../../kubernetes/real-engine';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, quiz, simOnly, step, summary, text } from './shared';

export const HELM_ONLY = simOnly(
  'Команды helm в кластере во вкладке нет, потому что в браузере работает только kubectl, а учебный репозиторий чартов есть только в симуляторе, поэтому задание проверяется в симуляторе.',
  HELM_SIM_ONLY.en,
  true,
);

export const HELM_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m08-helm-drift',
    bi('Сайт установлен Helm с `replicaCount=2`. Ночью кто-то выполнил `kubectl scale deployment web --replicas=0`. Что будет утром?', 'The site was installed by Helm with `replicaCount=2`. At night someone ran `kubectl scale deployment web --replicas=0`. What is there in the morning?'),
    options(
      [bi('Ноль копий: Helm в кластере не работает и разницу не видит до следующего `helm upgrade`.', 'Zero copies: Helm does not run in the cluster and does not see the difference until the next `helm upgrade`.'), bi('Helm — программа, которую запускает человек или конвейер. Между запусками за состоянием никто не следит; оператор вернул бы две копии через секунды.', 'Helm is a program a person or a pipeline runs. Between runs nobody watches the state; an operator would bring two copies back within seconds.')],
      [bi('Две копии: Helm заметит разницу и вернёт их.', 'Two copies: Helm notices the difference and restores them.'), bi('У Helm нет процесса в кластере, который бы это заметил.', 'Helm has no process in the cluster that could notice it.')],
      [bi('Ноль копий, и `helm upgrade --reuse-values` тоже их не вернёт.', 'Zero copies, and `helm upgrade --reuse-values` will not restore them either.'), bi('Upgrade снова собирает манифесты из шаблонов, применяет их с `replicas: 2` и возвращает копии.', 'An upgrade applies the rendered manifests with `replicas: 2` again and restores the copies.')],
    ),
    ['deep.helm', 'deep.operator'],
  ),
  mcq(
    'deep.q.m08-two-owners',
    bi('Оператор Website создаёт Deployment `blog` с двумя копиями, а скрипт команды раз в минуту выполняет `kubectl scale deployment blog --replicas=4`. Что увидит команда?', 'The Website operator creates Deployment `blog` with two replicas, and a team script runs `kubectl scale deployment blog --replicas=4` once a minute. What will the team see?'),
    options(
      [bi('Число копий будет прыгать: скрипт ставит четыре, оператор возвращает две.', 'The replica count will jump: the script sets four, the operator sets two back.'), bi('У поля два хозяина, и оператор управляется по уровню: на каждое изменение своего Deployment он возвращает желаемое. Правило: у каждого объекта или поля один владелец, и кто им владеет, видно в managedFields. Команде нужно либо менять `spec.replicas` у Website, либо договориться, что оператор это поле не трогает.', 'The field has two owners, and the operator is level-triggered: on every change of its Deployment it puts the desired state back. The rule: each object or field has one owner, and managedFields shows who owns it. The team must either change `spec.replicas` of the Website or agree that the operator leaves this field alone.')],
      [bi('Победит скрипт: его правки новее.', 'The script wins: its edits are newer.'), bi('Оператор получит событие об изменении своего Deployment и вернёт два.', 'The operator gets an event about its Deployment changing and puts two back.')],
      [bi('API-сервер не даст второму менять поле.', 'The API server will not let the second one change the field.'), bi('Обычная правка перезаписывает поле без вопросов; конфликт владельцев полей ловит только применение на сервере, и то с подсказкой, а не запретом навсегда.', 'An ordinary edit overwrites the field without questions; a field-owner conflict is caught only by server-side apply, and even then as a hint, not a permanent ban.')],
    ),
    ['deep.operator'],
  ),
];

export const operatorVsHelm: Lesson = {
  id: 'deep.operator-vs-helm',
  block: 'deep',
  title: bi('Инструкция или управляющий: Helm, оператор и приёмы операторов', 'Instructions or a caretaker: Helm, operators and operator patterns'),
  summary: bi(
    'Helm собирает манифесты из чарта и применяет их, когда его запускают, а потом уходит: отклонения от желаемого он не видит до следующего запуска. Оператор работает в кластере и держит состояние всё время, а ещё умеет то, чего не опишешь манифестами: резервные копии, обновления схемы, переключение главной копии. Надёжный оператор управляется по уровню, даёт один результат при повторах, делит объекты и поля с другими без споров, работает одной копией за раз и отчитывается в status.',
    'Helm assembles manifests from a chart and applies them when it is run, then leaves: it does not see drift from the desired state until the next run. An operator runs in the cluster and keeps the state all the time, and it can also do what manifests cannot describe: backups, schema upgrades, switching the primary copy. A reliable operator is level-triggered and idempotent, shares objects and fields with others without fights, works as one copy at a time and reports in status.',
  ),
  introduces: ['deep.helm'],
  uses: ['deep.operator', 'deep.crd', 'deep.condition', 'deep.work-queue', 'deep.managed-fields', 'deep.ssa', 'deep.lease', 'deep.leader-election', 'deep.deployment', 'deep.configmap'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Kubernetes 1.37 (the kube-lite simulator with its Helm 3); upgrade after kubectl scale checked with Helm 3.19.0 and 4.0.1',
  sources: src([M.helm, M.helmCharts, M.helmCrds, M.operator, M.capability, M.ruOperator]),
  sections: [
    text(
      'idea',
      'Мебель можно получить двумя способами. Можно купить шкаф с инструкцией: вы один раз собираете его по картинкам, и дальше он стоит сам. Если дверца отвалилась, инструкция об этом не узнает, пока вы снова не откроете инструкцию. А можно нанять управляющего домом, который каждый день обходит квартиры, подкручивает дверцы и знает, когда пора менять трубы.\n\n[[deep.helm|Helm]] — это инструкция. Он берёт шаблоны из чарта, подставляет значения, отправляет готовые манифесты в API и записывает ревизию релиза. После этого он завершается. Если вы проходили курс Kubernetes, Helm вам знаком по уроку [«Как Helm собирает манифесты в пакет»](#/lesson/k8s-1.helm), а здесь нам важно сравнение. Оператор — управляющий: он работает в кластере, получает события и возвращает кластер к желаемому, когда тот отклонился.',
      'You can get furniture in two ways. You can buy a flat-pack wardrobe with assembly instructions: you assemble it once from the pictures, and then it just stands. If a door falls off, the instructions do not learn about it until you open them again. Or you can hire a caretaker who walks through the flats every day, tightens the doors and knows when the pipes are due for replacement.\n\n[[deep.helm|Helm]] is the instructions. It takes the templates from a chart, fills in the values, sends the finished manifests to the API and records a release revision. After that it exits. If you took the Kubernetes course, you know Helm from the lesson [“Helm: manifests as a package”](#/lesson/k8s-1.helm); here we need the comparison. An operator is the caretaker: it runs in the cluster, receives events and brings the cluster back to the desired state when it drifts.',
      'hook',
    ),
    step('helm-try', cluster(), [
      {
        id: 'install',
        prompt: bi('Подключите учебный репозиторий `training` по адресу `https://charts.example.test` и установите из него чарт `podinfo` релизом `web` с двумя копиями.', 'Add the training repository `training` at `https://charts.example.test` and install the `podinfo` chart from it as the release `web` with two replicas.'),
        check: { when: "k8s.objects[kind=Deployment][metadata.name=web].spec.replicas=2 && k8s.objects[kind=Secret][metadata.name='sh.helm.release.v1.web.v1']#=1" },
        chips: 'helm repo add training https://charts.example.test && helm install web training/podinfo --set replicaCount=2',
        concepts: ['deep.helm'],
        real: HELM_ONLY,
      },
      {
        id: 'drift',
        prompt: bi('Сыграйте ночного коллегу: уберите все копии Deployment `web` командой kubectl, мимо Helm. Подождите и убедитесь, что копии не вернулись.', 'Play the night colleague: remove all replicas of Deployment `web` with kubectl, bypassing Helm. Wait and make sure the replicas did not come back.'),
        check: { when: "k8s.objects[kind=Deployment][metadata.name=web].spec.replicas=0 && k8s.objects[kind=Secret][metadata.name='sh.helm.release.v1.web.v2']#=0" },
        chips: 'kubectl scale deployment web --replicas=0 && cluster ff 1m && kubectl get deployment web',
        hints: { H1: bi('Ждать минуту не обязательно: команда тренажёра `cluster ff 1m` перематывает время симулятора на минуту вперёд.', 'There is no need to wait a whole minute: the trainer’s command `cluster ff 1m` moves the simulator’s clock a minute forward.') },
        concepts: ['deep.helm'],
        real: HELM_ONLY,
      },
      {
        id: 'upgrade',
        prompt: bi('Верните копии так, как это сделал бы конвейер: новой ревизией релиза `web` с теми же значениями. Deployment снова держит две копии, а у релиза вторая ревизия.', 'Bring the replicas back the way a pipeline would: with a new revision of the release `web` with the same values. The Deployment keeps two replicas again, and the release has a second revision.'),
        check: { when: "k8s.objects[kind=Deployment][metadata.name=web].spec.replicas=2 && k8s.objects[kind=Secret][metadata.name='sh.helm.release.v1.web.v2']#=1" },
        chips: 'helm upgrade web training/podinfo --reuse-values && helm history web',
        hints: { H1: bi('`helm upgrade` с флагом `--reuse-values` берёт значения прошлой ревизии и снова применяет манифесты, собранные из шаблонов.', '`helm upgrade` with `--reuse-values` takes the values of the previous revision and applies the rendered manifests again.') },
        concepts: ['deep.helm'],
        real: HELM_ONLY,
      },
    ]),
    text(
      'when',
      'Тренажёр моделирует Helm 3: при `helm upgrade` он сравнивает прошлый манифест, новый и живой объект и возвращает поле, изменённое мимо него. Helm 4 применяет манифесты на стороне сервера и забирает поле у того, кто изменил его в обход Helm, поэтому итог тот же: мы проверили `helm upgrade --reuse-values` после `kubectl scale` на Helm 3.19 и 4.0, и оба вернули две копии без ошибки.\n\nИз этого не следует, что Helm хуже. Это разные инструменты для разных задач, и их часто используют вместе: сам оператор с его CRD, правами и Deployment устанавливают чартом, а дальше он ведёт свои объекты. Helm подходит, когда приложению хватает манифестов: его запускают Deployment, Service и ConfigMap, а обновление — это новая версия образа. Оператор нужен, когда у приложения есть жизнь после установки: резервные копии по расписанию, переключение главной копии базы при отказе, обновление схемы данных в правильном порядке, внешние ресурсы, которые надо убрать.\n\nУ Helm с CRD есть известная особенность. Файлы из каталога `crds/` чарта [Helm устанавливает только при первой установке](https://helm.sh/docs/chart_best_practices/custom_resource_definitions/): при `helm upgrade` они не обновляются, а при `helm uninstall` не удаляются. Поэтому новую схему CRD при обновлении оператора применяют отдельным шагом или кладут CRD в шаблоны и понимают последствия.',
      'The trainer models Helm 3: on `helm upgrade` it compares the previous manifest, the new one and the live object and puts back a field changed behind its back. Helm 4 applies manifests on the server side and takes the field over from whoever changed it bypassing Helm, so the result is the same: we checked `helm upgrade --reuse-values` after `kubectl scale` with Helm 3.19 and 4.0, and both brought two replicas back without an error.\n\nThis does not make Helm worse. They are different tools for different jobs, and they are often used together: the operator itself with its CRD, permissions and Deployment is installed with a chart, and from then on it runs its objects. Helm fits when manifests are enough for the application: a Deployment, a Service and a ConfigMap run it, and an upgrade is a new image version. An operator is needed when the application has a life after installation: scheduled backups, switching the primary database copy on a failure, upgrading the data schema in the right order, external resources that must be removed.\n\nHelm has a well-known quirk with CRDs. [Helm installs the files of a chart’s `crds/` directory only on the first install](https://helm.sh/docs/chart_best_practices/custom_resource_definitions/): `helm upgrade` does not update them, and `helm uninstall` does not delete them. So the new CRD schema of an operator upgrade is applied as a separate step, or the CRD is put into the templates with its consequences understood.',
    ),
    text(
      'patterns',
      'Опыт операторов сложился в несколько приёмов, и каждый вы уже встречали в модуле. Reconcile управляется по уровню, а не реагирует на отдельные события: пропущенное событие не страшно, потому что следующий вызов увидит разницу. Он даёт один результат при повторах и не пишет без изменений, иначе оператор попадает в горячий цикл и будит сам себя без конца. У каждого объекта и каждого поля [[deep.managed-fields|один хозяин]]: два контроллера, которые правят одно поле, будут перетягивать его вечно. Из нескольких копий оператора работает одна, [[deep.leader-election|лидер по аренде Lease]], а остальные ждут; в controller-runtime это включается одним параметром `LeaderElection`. И оператор отчитывается в `status.conditions` с `observedGeneration`, чтобы и люди, и `kubectl wait`, и другие программы знали, что уже сделано.\n\nOperator Framework делит операторы на [пять уровней возможностей](https://sdk.operatorframework.io/docs/overview/operator-capabilities/): установка, обновления без простоя, полный жизненный цикл с резервными копиями и восстановлением, наблюдаемость с метриками и тревогами и автопилот, который сам масштабирует и чинит. Наш оператор Website стоит на первой ступени, и этого достаточно, чтобы понять устройство остальных.',
      'Operator experience has settled into a few patterns, and you have met each of them in this module. Reconcile is level-triggered instead of reacting to single events: a missed event does no harm, because the next call sees the difference. It is idempotent and does not write without a change, or the operator falls into a hot loop and keeps triggering itself. Each object and each field has [[deep.managed-fields|one owner]]: two controllers editing one field will pull it back and forth forever. Of several copies of an operator one works, [[deep.leader-election|the leader by a Lease]], and the others wait; in controller-runtime this is switched on with one option, `LeaderElection`. And the operator reports in `status.conditions` with `observedGeneration`, so that people, `kubectl wait` and other programs know what has been done.\n\nThe Operator Framework divides operators into [five capability levels](https://sdk.operatorframework.io/docs/overview/operator-capabilities/): installation, upgrades without downtime, the full lifecycle with backups and restore, observability with metrics and alerts and, finally, autopilot that scales and heals by itself. Our Website operator stands on the first level, and that is enough to understand how the others are built.',
    ),
    figure(
      'compare',
      `
                      Helm                                  оператор
  где работает        на ноутбуке или в конвейере           в кластере, всё время
  когда действует     когда его запустили                   на каждое изменение и по таймеру
  отклонение          не видит до следующего upgrade        возвращает за секунды
  знает о приложении  шаблоны и значения                    логику: копии, обновления, отказы
  история             ревизии релиза в Secret               status и события объекта
`,
      `
                      Helm                                  operator
  where it runs       on a laptop or in a pipeline          in the cluster, all the time
  when it acts        when someone runs it                  on every change and on a timer
  drift               unseen until the next upgrade         undone within seconds
  knows of the app    templates and values                  logic: backups, upgrades, failures
  history             release revisions in Secrets          the object's status and events
`,
    ),
    quiz('check', 'deep.q.m08-helm-drift', 'deep.q.m08-two-owners'),
    summary(
      'Helm — инструкция: он собирает манифесты из шаблонов, применяет их и завершается, поэтому отклонение остаётся до следующего запуска. Оператор — управляющий, который работает в кластере и держит состояние всё время, а также ведёт жизнь приложения после установки. Надёжный оператор управляется по уровню, даёт один результат при повторах, не делит поля с другими хозяевами, работает одной копией по аренде Lease и отчитывается условиями.',
      'Helm is instructions: it renders manifests, applies them and leaves, so drift stays until the next run. An operator is a caretaker that runs in the cluster and keeps the state all the time, and also runs the application’s life after installation. A reliable operator is level-triggered, idempotent, does not share fields with other owners, works as one copy by a Lease and reports with conditions.',
    ),
  ],
};
