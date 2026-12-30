// Module 1, lesson 5 «Когда пакет не готов». Two kinds of waiting on two
// levels: a Package whose dependency packages are not Ready gets Ready=False
// with reason DependenciesNotReady and «One or more dependencies are not
// ready» and no HelmRelease (internal/operator/package_reconciler.go:233–247),
// a HelmRelease whose dependsOn entry is not ready stays Ready=False with
// Flux's «dependency '<ns>/<name>' is not ready». The root of a chain is the
// one HelmRelease whose status is an error of its own. ignoreDependencies
// drops a dependency from the package's wait and from its HelmReleases'
// dependsOn (package_types.go:60–63, package_reconciler.go:602–606, :733–739)
// and does not make the dependency ready. The case: stand-c2-2026-12-24/06,
// a fresh isp-full install with OIDC where Keycloak's database volume waited
// for a storage class and some forty HelmReleases, every *-rd among them,
// waited behind Keycloak; the fix and the recovery about 8 minutes later.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const NOT_READY_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-nr-root',
    bi("Оператор платформы вывел неготовые HelmRelease платформы. Какой из них корень цепочки?\n\n```\n$ kubectl get hr -A | grep -v True\nNAMESPACE        NAME                         READY   STATUS\ncozy-dashboard   dashboard                    False   dependency 'cozy-system/cozystack-api' is not ready\ncozy-keycloak    keycloak                     False   Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']\ncozy-keycloak    keycloak-operator            False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      application-definition-crd   False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      cozystack-api                False   dependency 'cozy-system/cozystack-controller' is not ready\n```", "The platform operator listed the platform’s HelmReleases that are not ready. Which of them is the root of the chain?\n\n```\n$ kubectl get hr -A | grep -v True\nNAMESPACE        NAME                         READY   STATUS\ncozy-dashboard   dashboard                    False   dependency 'cozy-system/cozystack-api' is not ready\ncozy-keycloak    keycloak                     False   Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']\ncozy-keycloak    keycloak-operator            False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      application-definition-crd   False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      cozystack-api                False   dependency 'cozy-system/cozystack-controller' is not ready\n```"),
    options(
      ['cozy-keycloak/keycloak', bi('Только у этого HelmRelease сообщение о собственной ошибке, потому что поды его StatefulSet не запустились. Все остальные пишут о зависимости, то есть сами по себе исправны и ждут.', 'Only this HelmRelease has a message about its own error: the pods of its StatefulSet did not start. All the others write about a dependency: nothing is wrong with them; they wait.')],
      ['cozy-system/cozystack-api', bi('`cozystack-api` пишет о контроллере, то есть ждёт зависимость. Перезапуск его подов ничего не изменит.', '`cozystack-api` writes about the controller, so it waits for a dependency. Restarting its pods changes nothing.')],
      ['cozy-system/application-definition-crd', bi('Этот HelmRelease ждёт Keycloak и задерживает движок, но сам он исправен.', 'This HelmRelease waits for Keycloak and holds up the engine, but it is healthy itself.')],
      ['cozy-dashboard/dashboard', bi('Консоль стоит в конце цепочки и ждёт `cozystack-api`.', 'The console is at the end of the chain and waits for `cozystack-api`.')],
    ),
    ['cozy.dependencies-not-ready'],
  ),
  mcq(
    'cozy.q.c2-nr-ignore',
    bi('Коллега предлагает быстро вернуть каталог, вписав `cozystack.keycloak` и `cozystack.keycloak-operator` в `ignoreDependencies` пакета движка. Что изменится?', 'A colleague suggests bringing the catalog back quickly: put `cozystack.keycloak` and `cozystack.keycloak-operator` into the engine package’s `ignoreDependencies`. What changes?'),
    options(
      [bi('Движок перестанет ждать Keycloak, но Keycloak останется неготовым, и вход через него не заработает', 'The engine stops waiting for Keycloak, but Keycloak stays not ready and sign-in still fails'), bi('Поле убирает зависимость из ожидания пакета и из `dependsOn` его HelmRelease, но не чинит её. Корень цепочки по-прежнему не готов, и всё, что от него зависит, только перестаёт об этом сообщать.', 'The field removes the dependency from the package’s wait and from its HelmReleases’ `dependsOn`, but does not repair it. The root of the chain is still not ready, and whatever rests on it merely stops saying so.')],
      [bi('Keycloak станет готовым, потому что его больше не ждёт ни один пакет', 'Keycloak becomes ready, because no package waits for it any more'), bi('Готовность HelmRelease не зависит от того, кто его ждёт: базе Keycloak по-прежнему нужен том.', 'A HelmRelease’s readiness does not depend on who waits for it: Keycloak’s database still needs a volume.')],
      [bi('Ничего не изменится, потому что оператор Cozystack это поле вовсе не читает', 'Nothing changes, because the Cozystack operator does not read this field at all'), bi('Оператор Cozystack читает поле и пропускает перечисленные зависимости, когда собирает `dependsOn` и решает, ждать ли пакету.', 'The Cozystack operator reads the field and skips the listed dependencies when it builds `dependsOn` and decides whether the package waits.')],
    ),
    ['cozy.dependencies-not-ready', 'cozy.package'],
  ),
  {
    id: 'cozy.q.c2-nr-levels',
    kind: 'match',
    prompt: bi('Сопоставьте сообщение с тем, что оно значит.', 'Match each message with what it means.'),
    pairs: [
      { id: 'pkg', left: 'One or more dependencies are not ready', right: bi('пакет ждёт пакеты-зависимости и ещё не создал свои HelmRelease', 'a package waits for its dependency packages and has not created its HelmReleases yet') },
      { id: 'hr', left: "dependency 'cozy-system/cozystack-controller' is not ready", right: bi('HelmRelease создан и ждёт первую неготовую запись своего `dependsOn`', 'a HelmRelease exists and waits for the first entry of its `dependsOn` that is not ready') },
      { id: 'own', left: 'failed early due to stalled resources', right: bi('чарт этого HelmRelease поставлен, но его ресурсы не запустились, и это корень цепочки', 'this HelmRelease’s chart was installed, but its resources did not start: the root of the chain') },
      { id: 'ok', left: 'reconciliation succeeded, generated 6 helmrelease(s)', right: bi('пакет создал свои HelmRelease, а готовы ли они, видно только в них самих', 'a package created its HelmReleases, and whether they are ready shows only in them') },
    ],
    explain: bi('Сообщения о зависимости говорят только о соседе, и по ним идут дальше по цепочке. Остановиться нужно на сообщении о собственной ошибке.', 'Messages about a dependency speak only of a neighbor, and you follow them further along the chain. You stop at a message about an error of its own.'),
    concepts: ['cozy.dependencies-not-ready', 'cozy.package-helmrelease'],
  },
];

/** stand-c2-2026-12-24/06, snapshot 1, cut. */
const SNAP1 = `$ kubectl get packages
NAME                                        VARIANT          READY   STATUS
cozystack.backup-controller                 default          True    reconciliation succeeded, generated 1 helmrelease(s)
cozystack.backupstrategy-controller         default          False   One or more dependencies are not ready
cozystack.cozystack-basics                  default          False   One or more dependencies are not ready
cozystack.cozystack-engine                  oidc             True    reconciliation succeeded, generated 6 helmrelease(s)
cozystack.etcd-application                  default          False   One or more dependencies are not ready
…`;

/** stand-c2-2026-12-24/06, snapshot 2, cut to one line of each kind. */
const SNAP2 = `$ kubectl get hr -A | grep -v True
NAMESPACE                  NAME                         AGE   READY     STATUS
cozy-dashboard             dashboard                    12m   False     dependency 'cozy-system/cozystack-api' is not ready
cozy-keycloak              keycloak                     12m   False     Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']
cozy-keycloak              keycloak-operator            12m   False     dependency 'cozy-keycloak/keycloak' is not ready
cozy-observability-proxy   observability-proxy          13m   Unknown   Running 'install' action with timeout of 10m0s
cozy-system                application-definition-crd   12m   False     dependency 'cozy-keycloak/keycloak' is not ready
cozy-system                cozystack-api                12m   False     dependency 'cozy-system/cozystack-controller' is not ready
cozy-system                cozystack-controller         12m   False     dependency 'cozy-system/application-definition-crd' is not ready
cozy-system                postgres-rd                  12m   False     dependency 'cozy-system/application-definition-crd' is not ready
cozy-system                tenant-rd                    12m   False     dependency 'cozy-system/ingress-rd' is not ready
…  (45 lines in all)`;

/** stand-c2-2026-12-24/06, the events at 18:45, cut. */
const EVENTS = `$ kubectl get events -n cozy-keycloak --sort-by=.firstTimestamp
Warning   FailedScheduling   keycloak-db-1-initdb-5s2vk   0/3 nodes are available: pod has unbound immediate PersistentVolumeClaims. not found
Normal    FailedBinding      keycloak-db-1                no persistent volumes available for this claim and no storage class is set
Warning   Unhealthy          keycloak-0                   Startup probe failed: Get "http://10.250.0.64:9000/health/ready": dial tcp 10.250.0.64:9000: connect: connection refused
Warning   BackOff            keycloak-0                   Back-off restarting failed container keycloak in pod keycloak-0_cozy-keycloak(416db145-261d-4a9a-8d4d-4a70c2f0cff5)`;

/** stand-c2-2026-12-24/06, after the fix. */
const AFTER = `$ kubectl get pvc,pods -n cozy-keycloak
NAME                                  STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
persistentvolumeclaim/keycloak-db-1   Bound    pvc-52b417bf-c1c0-49ad-b226-3e5759c60804   20Gi       RWO            local          <unset>                 14m
persistentvolumeclaim/keycloak-db-2   Bound    pvc-b2c91ef1-c0cf-41f4-bdb3-5f34637fa81d   20Gi       RWO            local          <unset>                 7m20s

NAME                                     READY   STATUS    RESTARTS        AGE
pod/keycloak-0                           1/1     Running   6 (9m43s ago)   14m
pod/keycloak-1                           1/1     Running   6 (10m ago)     14m
pod/keycloak-db-1                        1/1     Running   0               7m34s
pod/keycloak-db-2                        1/1     Running   0               6m15s
pod/keycloak-operator-7d45b89c76-z2jbn   1/1     Running   0               5m24s

$ kubectl get hr -A --no-headers | awk '{print $4}' | sort | uniq -c   # at 18:53 UTC
      1 False
    100 True`;

export const notReady: Lesson = {
  id: `${BLOCK}.package-not-ready`,
  block: BLOCK,
  title: bi('Как найти корень цепочки, когда пакет не готов', 'How to find the root of the chain when a package is not ready'),
  summary: bi(
    'Ожидание бывает на двух уровнях: пакет с причиной `DependenciesNotReady` ещё не создал HelmRelease, а HelmRelease с сообщением `dependency … is not ready` создан и ждёт. Каждый HelmRelease с сообщением о собственной ошибке — отдельный корень, и чинят корни, а не тех, кто их ждёт, повторяя `kubectl get hr -A | grep -v True`, пока список не опустеет. Поле `ignoreDependencies` ожидание убирает, но корень не чинит.',
    'Waiting happens on two levels: a package with reason `DependenciesNotReady` has not created its HelmReleases yet, while a HelmRelease with the message `dependency … is not ready` exists and waits. Every HelmRelease with a message about its own error is a separate root, and you repair the roots, not the HelmReleases that wait for them, repeating `kubectl get hr -A | grep -v True` until the list is empty. The `ignoreDependencies` field removes the wait but does not repair the root.',
  ),
  introduces: ['cozy.dependencies-not-ready'],
  uses: ['cozy.package', 'cozy.package-helmrelease', 'cozy.cozystack-operator', 'cozy.flux', 'cozy.cloudnative-pg', 'k8s.helm-release', 'k8s.events', 'k8s.pvc', 'k8s.storageclass'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.packageReconciler, S.packageTypes, S.fluxDependsOn, S.storageClassDefault, S.installGuide]),
  sections: [
    text(
      'hook',
      'Через четверть часа после установки новой платформы консоль не открывается, в каталоге нет ни одного вида приложений, а `kubectl get hr -A` показывает больше сорока неготовых HelmRelease. Почти у всех одно и то же сообщение о зависимости, и кажется, что сломалось всё сразу. На деле сломалась одна вещь, и этот урок учит находить её за несколько команд, не перезапуская ничего наугад.',
      'A quarter of an hour after a new platform was installed, the console does not open, the catalog has no application kind at all, and `kubectl get hr -A` shows more than forty HelmReleases that are not ready. Almost all have the same message about a dependency, and it looks as if everything broke at once. In fact one thing broke, and this lesson teaches you to find it in a few commands, without restarting anything at random.',
      'hook',
    ),
    text(
      'two-levels',
      'Ожидание видно на двух уровнях. Пакет, у которого хотя бы один пакет из `dependsOn` варианта не готов или не существует, получает Ready=False с причиной [[cozy.dependencies-not-ready|DependenciesNotReady]] и сообщением «One or more dependencies are not ready». В этом состоянии оператор Cozystack не создаёт его HelmRelease вовсе. Так выглядели пакеты платформы Cozystack 1.8.0 с включённым входом через Keycloak через 45 секунд после установки, когда часть пакетов ещё не успела создать свои HelmRelease:',
      'Waiting shows on two levels. A package for which at least one package of the variant’s `dependsOn` is not ready or does not exist gets Ready=False with reason [[cozy.dependencies-not-ready|DependenciesNotReady]] and the message “One or more dependencies are not ready”. In this state the Cozystack operator does not create its HelmReleases at all. This is how the packages of a Cozystack 1.8.0 platform with sign-in through Keycloak on looked 45 seconds after the install, when some of them had not yet created their HelmReleases:',
    ),
    figure('snap1', SNAP1),
    text(
      'hr-level',
      'Второй уровень — HelmRelease, которые уже созданы и ждут свои `dependsOn`, как вы видели в прошлом уроке. Через 14 минут после установки на той же платформе все пакеты были готовы, а цепочка HelmRelease остановилась. Вот её начало и конец:',
      'The second level is HelmReleases that already exist and wait for their `dependsOn`, as you saw in the previous lesson. Fourteen minutes after the install, on the same platform, every package was ready, while the chain of HelmReleases had stopped. Here are its start and its end:',
    ),
    figure('snap2', SNAP2),
    text(
      'method',
      'Корень цепочки находят так. В выводе выше почти каждая строка говорит «dependency … is not ready», а значит, этот HelmRelease сам исправен и только ждёт соседа. Если отбросить такие строки, остаются две. HelmRelease `observability-proxy` со статусом Unknown ещё ставится и об ошибке не сообщает. У HelmRelease `keycloak` сообщение о собственной ошибке, потому что поды его StatefulSet не запустились. Он и есть корень, и к тому же выводу приводит обратный путь от любой строки: `cozystack-api` ждёт контроллер, контроллер ждёт `application-definition-crd`, а `application-definition-crd` ждёт Keycloak. На этой платформе корень был один, но после неудачной установки их бывает два или три, и корнем бывает и HelmRelease, у которого кончились попытки.',
      'Here is how you find the root of the chain. In the output above almost every line says “dependency … is not ready”, which means the HelmRelease on that line is healthy and only waits for a neighbor. Drop such lines, and two remain. The `observability-proxy` HelmRelease, with status Unknown, is still installing and reports no error. The `keycloak` HelmRelease has a message about its own error: the pods of its StatefulSet did not start. It is the root, and the backward walk from any line leads to the same conclusion: `cozystack-api` waits for the controller, the controller waits for `application-definition-crd`, and `application-definition-crd` waits for Keycloak. On this platform there was one root, but after a failed install there are often two or three, and a HelmRelease that ran out of retries can be a root too.',
    ),
    quiz('check-root', 'cozy.q.c2-nr-root'),
    text(
      'why-keycloak',
      'Дальше причину ищут уже обычными средствами Kubernetes, в пространстве имён корня. Причину объясняют события пространства имён `cozy-keycloak`. База Keycloak — кластер CloudNativePG `keycloak-db`, и его заявка на том не называет класс хранения. Класса по умолчанию на этой платформе ещё не было, поэтому том не создался, поды Keycloak перезапускались без базы, а HelmRelease завершился ошибкой о собственных ресурсах:',
      'From here you look for the cause with ordinary Kubernetes tools, in the root’s namespace. The events in the `cozy-keycloak` namespace explain the cause. Keycloak’s database is the CloudNativePG cluster `keycloak-db`, and its volume claim names no storage class. This platform had no default class yet, so the volume was not created, the Keycloak pods kept restarting without a database, and the HelmRelease failed with an error about its own resources:',
    ),
    figure('events', EVENTS),
    text(
      'fix',
      'При этой установке классы хранения создали позже, чем велит инструкция по установке, где это шаг 3, сразу после пакета платформы. Как только появились классы `local` (по умолчанию) и `replicated`, тома получили класс, Keycloak запустился, и примерно через восемь минут сто HelmRelease из ста одного были готовы. Последний, `vm-disk-rd`, к этому времени ещё ждал CDI, поэтому из двадцати девяти HelmRelease `*-rd` готовы были двадцать восемь, и появились двадцать восемь ApplicationDefinition. Чинить пришлось одну вещь, а остальные сорок с лишним HelmRelease стали готовыми сами, в порядке своих зависимостей.',
      'In this install the storage classes were created later than the install guide says, where this is step 3, right after the platform package. As soon as the classes `local` (default) and `replicated` appeared, the volumes got a class, Keycloak started, and about eight minutes later a hundred of the hundred and one HelmReleases were ready. The last one, `vm-disk-rd`, was still waiting for CDI at that time, so twenty-eight of the twenty-nine `*-rd` HelmReleases were ready, and twenty-eight ApplicationDefinitions appeared. One thing had to be repaired, and the other forty-odd HelmReleases came up by themselves, in the order of their dependencies.',
    ),
    figure('after', AFTER),
    text(
      'ignore',
      'В пакете есть поле `ignoreDependencies`, и соблазн велик: вписать туда пакет, который не готов, и каталог появится. Поле делает то, что обещает его имя. Оператор Cozystack перестаёт ждать перечисленные пакеты и не включает их компоненты в `dependsOn` своих HelmRelease. Но зависимость от этого не становится готовой. Компонент, который ждал Keycloak, поставится без него и будет работать без того, на что рассчитан, а корень останется сломанным. Поле нужно для особых установок, где зависимость поставлена иначе, а платформу им не чинят.',
      'A package has the `ignoreDependencies` field, and the temptation is great: put the package that is not ready into it, and the catalog will appear. The field does what it says: the Cozystack operator stops waiting for the listed packages and leaves their components out of its HelmReleases’ `dependsOn`. But the dependency does not become ready because of that. A component that waited for Keycloak installs without it and runs without what it relies on, while the root stays broken. The field exists for special installations where the dependency is provided otherwise, and it is not a way to repair a platform.',
    ),
    quiz('check-ignore', 'cozy.q.c2-nr-ignore', 'cozy.q.c2-nr-levels'),
    summary(
      'Пакет с причиной `DependenciesNotReady` ждёт пакеты-зависимости и ещё не создал HelmRelease, а HelmRelease с сообщением `dependency … is not ready` создан и ждёт первую неготовую запись своего `dependsOn`. Корень цепочки — HelmRelease с сообщением о собственной ошибке; его находят, отбросив строки о зависимостях или пройдя по цепочке назад, а причину ищут в событиях его пространства имён. На платформе с включённым входом через Keycloak одна база без класса хранения задерживала сорок с лишним HelmRelease и весь каталог. `ignoreDependencies` убирает ожидание, но корень не чинит.',
      'A package with reason `DependenciesNotReady` waits for its dependency packages and has not created its HelmReleases yet, while a HelmRelease with the message `dependency … is not ready` exists and waits for the first entry of its `dependsOn` that is not ready. The root of the chain is the HelmRelease with a message about its own error; you find it by dropping the dependency lines or by walking the chain back, and you look for the cause in the events of its namespace. On the platform with sign-in through Keycloak on, one database without a storage class held up forty-odd HelmReleases and the whole catalog. `ignoreDependencies` removes the wait but does not repair the root.',
    ),
  ],
};
