// Module 1, the final lesson: a recap and the module test. Items mix the
// theory lessons and both labs; outputs are those of stand-c2-2026-12-24/06
// and 07 and transcripts/01 and 03, with other names where an item checks
// reading rather than recall.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** stand-c2-2026-12-24/06, snapshot 1 (30 seconds after apply), cut. */
const CHAIN = `$ kubectl get hr -A | grep -v True
NAMESPACE           NAME                   AGE   READY   STATUS
cozy-cert-manager   cert-manager           16s   False   dependency 'cozy-cert-manager/cert-manager-crds' is not ready
cozy-cert-manager   cert-manager-crds      16s   False   dependency 'cozy-cilium/cilium' is not ready
cozy-cilium         cilium                 27s   False   dependency 'cozy-gateway-api/gateway-api-crds' is not ready
cozy-cilium         cilium-networkpolicy   27s   False   dependency 'cozy-cilium/cilium' is not ready
cozy-gateway-api    gateway-api-crds       30s   False   could not get Source object: ExternalArtifact.source.toolkit.fluxcd.io "cozystack-gateway-api-crds-default-gateway-api-crds" not found`;

export const M1_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m1f-root',
    bi(`Оператор платформы вывел неготовые HelmRelease платформы. С какого из них начинать разбор?\n\n\`\`\`\n${CHAIN}\n\`\`\``, `The platform operator listed the platform’s HelmReleases that are not ready. Which of them do you start with?\n\n\`\`\`\n${CHAIN}\n\`\`\``),
    options(
      ['cozy-gateway-api/gateway-api-crds', bi('Только у `gateway-api-crds` сообщение о собственной ошибке, потому что его источник чарта ещё не создан, а у всех остальных HelmRelease сообщения о зависимостях. На свежей установке оператор Cozystack создаёт этот источник за секунды, поэтому через минуту стоит посмотреть ещё раз.', 'Only `gateway-api-crds` has a message about its own error: its chart source has not been created yet. All the others report a dependency. On a fresh install the Cozystack operator creates this source within seconds, so it is worth looking again a minute later.')],
      ['cozy-cilium/cilium', bi('Cilium ждёт `gateway-api-crds`, и за ним стоит почти вся платформа, но сам он исправен.', 'Cilium waits for `gateway-api-crds`, and almost the whole platform waits behind it, but Cilium itself is healthy.')],
      ['cozy-cert-manager/cert-manager-crds', bi('Этот HelmRelease ждёт Cilium, то есть сам исправен.', 'This HelmRelease waits for Cilium, so it is healthy itself.')],
    ),
    ['cozy.dependencies-not-ready'],
  ),
  {
    id: 'cozy.q.c2-m1f-labels',
    kind: 'fill-command',
    prompt: bi('В пространстве имён `cozy-system` есть HelmRelease `bucket-rd`, и нужно узнать, какой пакет его создал. Допишите команду.', 'The `cozy-system` namespace has a HelmRelease `bucket-rd`, and you need to know which package created it. Complete the command.'),
    template: 'kubectl get hr -n cozy-system bucket-rd ___',
    answers: ['--show-labels', '-o yaml', '-oyaml', '-o json', "-o jsonpath='{.metadata.labels}'", '-o jsonpath={.metadata.labels}', "-o jsonpath='{.metadata.labels.cozystack\\.io/package}'"],
    misconceptions: [
      { match: '-o\\s*wide', why: bi('Широкий вывод добавляет столбцы состояния, но меток в нём нет. Пакет записан в метке `cozystack.io/package`.', 'The wide output adds status columns, but no labels. The package is recorded in the label `cozystack.io/package`.') },
    ],
    explain: bi('Оператор Cozystack ставит на каждый созданный HelmRelease метку `cozystack.io/package` с именем пакета, здесь `cozystack.bucket-application`. Её видно в `--show-labels` или в полном выводе объекта.', 'The Cozystack operator puts the label `cozystack.io/package` with the package name, here `cozystack.bucket-application`, on every HelmRelease it creates. It shows in `--show-labels` or in the object’s full output.'),
    concepts: ['cozy.package-helmrelease'],
  },
  {
    id: 'cozy.q.c2-m1f-path',
    kind: 'order',
    prompt: bi('Команда «Заказы» пишет, что её база `orders` пропала из консоли. Расставьте шаги разбора в том порядке, в каком оператор платформы идёт по пути заказа сверху вниз.', 'The Orders team writes that its database `orders` disappeared from the console. Put the steps in the order in which the platform operator walks the order’s path from the top down.'),
    steps: [
      { id: 'pkg', text: bi('Проверить, что пакет `cozystack.postgres-application` готов и ApplicationDefinition `postgres` на месте', 'Check that the package `cozystack.postgres-application` is ready and the ApplicationDefinition `postgres` is in place') },
      { id: 'app', text: bi('Найти объект Postgres `orders` в пространстве имён тенанта', 'Find the Postgres object `orders` in the tenant’s namespace') },
      { id: 'hr', text: bi('Посмотреть состояние HelmRelease `postgres-orders`', 'Look at the state of the HelmRelease `postgres-orders`') },
      { id: 'cluster', text: bi('Посмотреть объект Cluster и его поды', 'Look at the Cluster object and its pods') },
    ],
    explain: bi('Без ApplicationDefinition вида нет в API, и консоль не покажет ни одного объекта Postgres, даже если базы работают. Поэтому сначала проверяют платформу, а уже потом звенья одного заказа.', 'Without the ApplicationDefinition the kind is not in the API, and the console shows no Postgres object, even if the databases run. So you check the platform first, and only then the links of one order.'),
    concepts: ['cozy.application-definition', 'cozy.release-prefix'],
  },
  mcq(
    'cozy.q.c2-m1f-keep',
    bi('Оператор платформы поменял вариант пакета платформы, и пакет `cozystack.nats-application` пропал из набора. Что станет с объектом Package и экземплярами NATS у клиентов?', 'The platform operator changed the platform package’s variant, and the package `cozystack.nats-application` dropped out of the set. What happens to the Package object and to the customers’ NATS instances?'),
    options(
      [bi('Package останется благодаря аннотации `helm.sh/resource-policy: keep`, и экземпляры NATS у клиентов продолжат работать', 'The Package stays thanks to the annotation `helm.sh/resource-policy: keep`, and the customers’ NATS instances keep running'), bi('Helm не удаляет объект с этой аннотацией, когда тот пропадает из чарта. Удалить пакет оператор платформы может только вручную, после того как убедится, что вид больше никому не нужен.', 'Helm does not delete an object with this annotation when it drops out of the chart. The platform operator can delete the package only by hand, after making sure nobody needs the kind any more.')],
      [bi('Package удалится, когда пропадёт из чарта, а с ним и все экземпляры NATS у клиентов', 'The Package is deleted once it drops out of the chart, and with it every NATS instance of the customers'), bi('От этого и защищает аннотация keep, которую шаблон пакета платформы ставит на каждый Package.', 'This is what the keep annotation, which the platform package template puts on every Package, protects against.')],
      [bi('Package удалится, а экземпляры NATS продолжат работать, но уже без ApplicationDefinition', 'The Package is deleted, and the NATS instances keep running but without an ApplicationDefinition'), bi('Package не удаляется вовсе, поэтому ApplicationDefinition тоже остаётся.', 'The Package is not deleted at all, so the ApplicationDefinition stays too.')],
    ),
    ['cozy.platform-package'],
  ),
  {
    id: 'cozy.q.c2-m1f-bug',
    kind: 'bugfind',
    prompt: bi('Чтобы платформа быстрее стала доступна, коллега поправил пакет движка так, как показано ниже. Каталог появился, но вход через Keycloak не работает. Найдите строку, из-за которой корень цепочки так и остался сломанным.', 'To make the platform available sooner, a colleague edited the engine package as shown below. The catalog appeared, but sign-in through Keycloak does not work. Find the line that left the root of the chain broken.'),
    lang: 'yaml',
    code: `apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.cozystack-engine
spec:
  variant: oidc
  ignoreDependencies:
    - cozystack.keycloak
    - cozystack.keycloak-operator`,
    bug: [7, 8],
    why: {
      7: bi('`ignoreDependencies` убирает Keycloak из ожидания движка, но не чинит его: база Keycloak так и не получила том. Нужно было создать класс хранения по умолчанию.', '`ignoreDependencies` removes Keycloak from the engine’s wait but does not repair it: Keycloak’s database still has no volume. A default storage class was needed.'),
      8: bi('Эта строка только убирает корень цепочки, Keycloak, из ожидания движка, а сам Keycloak от неё готовым не стал.', 'This line only removes the root of the chain, Keycloak, from the engine’s wait, and Keycloak itself did not become ready because of it.'),
      6: bi('Вариант `oidc` правильный, потому что вход через Keycloak включён в пакете платформы.', 'The `oidc` variant is right: sign-in through Keycloak is on in the platform package.'),
      9: bi('Оператор Keycloak ждёт сам Keycloak и тоже не готов, но корень цепочки стоит строкой выше.', 'The Keycloak operator waits for Keycloak itself and is not ready either, but the root of the chain is the line above.'),
    },
    concepts: ['cozy.dependencies-not-ready'],
  },
  {
    id: 'cozy.q.c2-m1f-match',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, кто его создаёт.', 'Match each object with who creates it.'),
    pairs: [
      { id: 'pkg', left: bi('Package `cozystack.postgres-application`', 'The Package `cozystack.postgres-application`'), right: bi('чарт пакета платформы по варианту и `enabledPackages`', 'the platform package chart, by the variant and `enabledPackages`') },
      { id: 'rd', left: bi('HelmRelease `postgres-rd` в `cozy-system`', 'The HelmRelease `postgres-rd` in `cozy-system`'), right: bi('оператор Cozystack по компоненту с разделом `install`', 'the Cozystack operator, from a component with an `install` section') },
      { id: 'order', left: bi('HelmRelease `postgres-orders` в пространстве имён тенанта', 'The HelmRelease `postgres-orders` in the tenant’s namespace'), right: bi('cozystack-api по объекту Postgres команды', 'cozystack-api, from the team’s Postgres object') },
      { id: 'pods', left: bi('Поды `postgres-orders-1` и `-2`', 'The pods `postgres-orders-1` and `-2`'), right: bi('оператор CloudNativePG по объекту Cluster', 'the CloudNativePG operator, from the Cluster object') },
    ],
    explain: bi('Каждое звено создаёт следующее, и, зная создателя объекта, оператор платформы знает, где искать причину, если объекта нет.', 'Each link creates the next one, and knowing who creates an object, the platform operator knows where to look for the cause when the object is missing.'),
    concepts: ['cozy.platform-package', 'cozy.package-helmrelease', 'cozy.release-prefix'],
  },
];

export const m1Final: Lesson = {
  id: `${BLOCK}.m1-final`,
  block: BLOCK,
  title: finalTitle(1),
  summary: bi('Тест модуля проверяет, как пакеты становятся HelmRelease, как заказ проходит путь от ApplicationDefinition до подов и как найти корень цепочки неготовых HelmRelease.', 'The module quiz checks how packages become HelmReleases, how an order travels from the ApplicationDefinition to the pods and how to find the root of a chain of HelmReleases that are not ready.'),
  introduces: [],
  uses: ['cozy.platform-package', 'cozy.package-helmrelease', 'cozy.release-prefix', 'cozy.dependencies-not-ready', 'cozy.application-definition', 'cozy.package'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.packageReconciler, S.platformHelpers, S.appRest, S.fluxDependsOn]),
  sections: [
    text(
      'recap',
      'В этом модуле вы разобрали, из чего собрана платформа. Пакет платформы по своему варианту и спискам `enabledPackages` и `disabledPackages` создаёт объекты Package с аннотацией `helm.sh/resource-policy: keep`, поэтому пакет, выпавший из набора, остаётся в кластере. Оператор Cozystack по каждому компоненту варианта с разделом `install` создаёт HelmRelease, ставит на него метку `cozystack.io/package` и собирает его `dependsOn` из зависимостей компонента и всех компонентов пакетов, от которых зависит вариант. Пакет вида приложения ставит ApplicationDefinition, а cozystack-api по этому описанию превращает заказ команды в HelmRelease с префиксом вида, например `postgres-orders`. Когда платформа не готова, корнем оказывается каждый HelmRelease с сообщением о собственной ошибке, а все остальные только ждут, и `ignoreDependencies` корень не чинит. Обращение команды «Заказы», с которого начался модуль, разбирают по тому же пути: если вида Postgres нет в консоли, а `kubectl api-resources --api-group=apps.cozystack.io` его не показывает, цепочка оборвалась на звене каталога. Так бывает, когда пакет `cozystack.postgres-application` внесли в `disabledPackages` и удалили его объект Package: вид уходит из API и из консоли, а уже заказанные базы продолжают работать. Как выключают пакет так, чтобы ничьи заказы не остались без вида, вы разберёте в модуле 5.',
      'In this module you looked at what the platform is built from. The platform package, by its variant and the lists `enabledPackages` and `disabledPackages`, creates Package objects with the annotation `helm.sh/resource-policy: keep`, so a package that drops out of the set stays in the cluster. The Cozystack operator creates a HelmRelease for every component of the variant with an `install` section, labels it `cozystack.io/package` and builds its `dependsOn` from the component’s dependencies and every component of the packages the variant depends on. An application kind’s package installs the ApplicationDefinition, and from it cozystack-api turns a team’s order into a HelmRelease with the kind’s prefix, such as `postgres-orders`. When the platform is not ready, every HelmRelease with a message about its own error is a root, all the others only wait, and `ignoreDependencies` does not repair the root. The Orders team’s ticket that opened the module follows the same path: if the Postgres kind is missing from the console and `kubectl api-resources --api-group=apps.cozystack.io` does not show it, the chain broke at the catalog link. That happens when the package `cozystack.postgres-application` was put into `disabledPackages` and its Package object deleted: the kind leaves the API and the console, while the databases already ordered keep running. How to switch a package off so that no order is left without a kind is covered in module 5.',
      'review',
    ),
    moduleQuiz(1, M1_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, проверьте пройденное на своей платформе. Какой вариант пакета платформы у вас стоит и какие пакеты вы добавили или убрали списками? Сколько HelmRelease выводит у вас `kubectl get hr -A | grep -v True` прямо сейчас и у какого из них сообщение о собственной ошибке? В следующем модуле вы построите дерево тенантов для компании и для внешнего клиента.',
      'Before you go on, apply the module to your own platform. Which variant of the platform package do you run, and which packages did you add or remove with the lists? How many HelmReleases does `kubectl get hr -A | grep -v True` print for you right now, and which of them has a message about its own error? In the next module you will build a tenant tree for a company and for an external customer.',
      'review',
    ),
  ],
};
