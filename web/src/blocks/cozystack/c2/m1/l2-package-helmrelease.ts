// Module 1, lesson 2 «От пакета к HelmRelease». cozystack-operator creates one
// Flux HelmRelease per component that has an install section, named by
// releaseName in the component's namespace, labelled cozystack.io/package
// (and cozystack.io/privileged for privileged components), with values merged
// over the PackageSource defaults (internal/operator/package_reconciler.go:250–381,
// labels :309–311); spec.dependsOn gets the component's own dependsOn inside
// the variant and every installed component of each package in the variant's
// dependsOn (buildDependsOn, :554–655). A Package is Ready with
// ReconciliationSucceeded once its HelmReleases are created (:434), so a ready
// Package says nothing about its HelmReleases being installed (stand-c2 06,
// snapshot 1: cozystack.cert-manager True while its three HelmReleases wait).
// The dependsOn lists below are those of stand-c2-2026-12-24/06 after the fix.
// The living model «Цепочка пакетов» (explainers/chain.ts).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, look, mcq, options, quiz, S, src, summary, text } from '../shared';

export const HR_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-hr-variant-deps',
    bi('В варианте `oidc` у пакета движка в `dependsOn` записаны `cozystack.networking`, `cozystack.cert-manager`, `cozystack.keycloak` и `cozystack.keycloak-operator`. Что окажется в поле `spec.dependsOn` HelmRelease `application-definition-crd`, у компонента которого своих зависимостей нет?', 'In the `oidc` variant the engine package lists `cozystack.networking`, `cozystack.cert-manager`, `cozystack.keycloak` and `cozystack.keycloak-operator` in `dependsOn`. What ends up in the `spec.dependsOn` field of the `application-definition-crd` HelmRelease, whose component has no dependencies of its own?'),
    options(
      [bi('Все восемь HelmRelease этих четырёх пакетов, от Cilium и Kube-OVN до Keycloak и его оператора', 'All eight HelmReleases of these four packages, from Cilium and Kube-OVN to Keycloak and its operator'), bi('Зависимость варианта оператор Cozystack раскрывает в список всех установленных компонентов пакета-зависимости и добавляет его к каждому HelmRelease варианта. На платформе Cozystack 1.8.0 с включённым входом через Keycloak у `application-definition-crd` так набралось восемь записей.', 'The Cozystack operator expands a variant dependency into the list of every installed component of the dependency package and adds that list to each HelmRelease of the variant. On a Cozystack 1.8.0 platform with sign-in through Keycloak on this gave `application-definition-crd` eight entries.')],
      [bi('Пустой список, потому что у самого компонента `application-definition-crd` зависимостей нет', 'An empty list, because the `application-definition-crd` component itself has no dependencies'), bi('К собственным зависимостям компонента оператор Cozystack добавляет зависимости варианта, и они достаются каждому компоненту.', 'To the component’s own dependencies the Cozystack operator adds the variant’s, and every component gets them.')],
      [bi('Четыре записи с именами пакетов `cozystack.networking`, `cozystack.cert-manager` и остальных', 'Four entries with the package names `cozystack.networking`, `cozystack.cert-manager` and the rest'), bi('Flux ничего не знает о пакетах Cozystack: в `dependsOn` HelmRelease стоят только другие HelmRelease с пространством имён.', 'Flux knows nothing of Cozystack packages: a HelmRelease’s `dependsOn` holds only other HelmReleases with their namespace.')],
    ),
    ['cozy.package-helmrelease', 'cozy.variant'],
  ),
  mcq(
    'cozy.q.c2-hr-pkg-ready',
    bi('Через минуту после установки оператор платформы видит, что пакет `cozystack.cert-manager` в состоянии Ready=True со статусом «reconciliation succeeded, generated 3 helmrelease(s)». Можно ли считать, что cert-manager работает?', 'A minute after the install the platform operator sees the package `cozystack.cert-manager` with Ready=True and the status “reconciliation succeeded, generated 3 helmrelease(s)”. Can they assume that cert-manager is working?'),
    options(
      [bi('Нет, потому что Ready пакета значит лишь, что его HelmRelease созданы, а об установке говорят они сами', 'No: a package’s Ready only means its HelmReleases were created; whether the install worked shows only in the HelmReleases'), bi('На платформе Cozystack 1.8.0 пакет cert-manager был Ready в ту же минуту, когда все три его HelmRelease ждали Cilium. Состояние компонентов читают командой `kubectl get hr -n cozy-cert-manager`.', 'On Cozystack 1.8.0 the cert-manager package was Ready in the same minute in which all three of its HelmReleases waited for Cilium. The components’ state is read with `kubectl get hr -n cozy-cert-manager`.')],
      [bi('Да, оператор Cozystack ставит Ready, только когда поставились все компоненты пакета', 'Yes: the Cozystack operator sets Ready only when every component of the package has been installed'), bi('Условие Ready пакета ставит оператор Cozystack сразу после того, как создал HelmRelease, не дожидаясь установки чартов.', 'The Cozystack operator sets the package’s Ready condition right after it created the HelmReleases, without waiting for the charts to install.')],
      [bi('Да, если в статусе написано число HelmRelease больше нуля и нет ошибок', 'Yes, if the status names a number of HelmReleases above zero and no errors'), bi('Число в статусе говорит только, сколько HelmRelease создано, а не сколько из них установлено.', 'The number in the status says only how many HelmReleases were created, not how many of them were installed.')],
    ),
    ['cozy.package-helmrelease', 'cozy.package'],
  ),
  mcq(
    'cozy.q.c2-hr-first',
    bi("У HelmRelease `cozystack-api` в `spec.dependsOn` первым стоит `cozystack-controller`, затем `application-definition-crd`, сеть, cert-manager и Keycloak. Не готовы и контроллер, и Keycloak. Что напишет Flux в статусе `cozystack-api`?", "The `cozystack-api` HelmRelease lists `cozystack-controller` first in `spec.dependsOn`, then `application-definition-crd`, the network, cert-manager and Keycloak. Neither the controller nor Keycloak is ready. What will Flux write in the status of `cozystack-api`?"),
    options(
      ["dependency 'cozy-system/cozystack-controller' is not ready", bi('Flux называет первую неготовую запись в порядке списка. Поэтому сообщение показывает ближайшее звено цепочки, а не её корень.', 'Flux names the first entry that is not ready, in list order. So the message shows the nearest link of the chain, not its root.')],
      ["dependency 'cozy-keycloak/keycloak' is not ready", bi('Keycloak стоит в списке дальше контроллера, и Flux до него не доходит.', 'Keycloak comes later in the list than the controller, and Flux does not get to it.')],
      [bi('Список всех неготовых зависимостей через запятую, начиная с Keycloak', 'A comma-separated list of every dependency that is not ready, Keycloak first'), bi('Flux пишет одну зависимость, первую неготовую, поэтому корень приходится искать по цепочке.', 'Flux writes one dependency, the first one not ready, so the root has to be found along the chain.')],
    ),
    ['cozy.package-helmrelease'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-hr-which-package',
    bi('Дежурный нашёл на платформе HelmRelease, которого не знает, и хочет понять, какой пакет его поставил. Где это видно?', 'The engineer on duty found a HelmRelease they do not know and wants to learn which package installed it. Where does that show?'),
    options(
      [bi('В метке `cozystack.io/package` этого HelmRelease', 'In the label `cozystack.io/package` of that HelmRelease'), bi('Оператор Cozystack ставит эту метку с именем пакета на каждый HelmRelease, который создаёт, поэтому её показывает `--show-labels`.', 'The Cozystack operator puts this label with the package’s name on every HelmRelease it creates, so `--show-labels` shows it.')],
      [bi('В имени HelmRelease, которое совпадает с именем пакета', 'In the HelmRelease’s name, which matches the package’s name'), bi('Имя HelmRelease берётся из `releaseName` компонента и с именем пакета обычно не совпадает.', 'The HelmRelease’s name comes from the component’s `releaseName` and usually differs from the package’s name.')],
      [bi('В пространстве имён, где лежит HelmRelease', 'In the namespace the HelmRelease lives in'), bi('Пространство имён задаёт раздел `install` компонента, и в одном пространстве имён бывают HelmRelease разных пакетов.', 'The namespace is set by the component’s `install` section, and one namespace can hold HelmReleases of different packages.')],
      [bi('В поле `spec.dependsOn` этого HelmRelease', 'In the field `spec.dependsOn` of that HelmRelease'), bi('Поле перечисляет HelmRelease, которых он ждёт, а не пакет, который его создал.', 'The field lists the HelmReleases it waits for, not the package that created it.')],
    ),
    ['cozy.package-helmrelease', 'cozy.package'],
  ),
];

/** stand-c2-2026-12-24/06, after the fix. */
const DEPENDS = `$ kubectl get hr -n cozy-system application-definition-crd -o jsonpath={.spec.dependsOn}
[{"name":"cilium","namespace":"cozy-cilium"},{"name":"cilium-networkpolicy","namespace":"cozy-cilium"},{"name":"kubeovn","namespace":"cozy-kubeovn"},{"name":"cert-manager-crds","namespace":"cozy-cert-manager"},{"name":"cert-manager","namespace":"cozy-cert-manager"},{"name":"cert-manager-issuers","namespace":"cozy-cert-manager"},{"name":"keycloak","namespace":"cozy-keycloak"},{"name":"keycloak-operator","namespace":"cozy-keycloak"}]

$ kubectl get hr -n cozy-system cozystack-api -o jsonpath={.spec.dependsOn}
[{"name":"cozystack-controller","namespace":"cozy-system"},{"name":"application-definition-crd","namespace":"cozy-system"},{"name":"cilium","namespace":"cozy-cilium"},{"name":"cilium-networkpolicy","namespace":"cozy-cilium"},{"name":"kubeovn","namespace":"cozy-kubeovn"},{"name":"cert-manager-crds","namespace":"cozy-cert-manager"},{"name":"cert-manager","namespace":"cozy-cert-manager"},{"name":"cert-manager-issuers","namespace":"cozy-cert-manager"},{"name":"keycloak","namespace":"cozy-keycloak"},{"name":"keycloak-operator","namespace":"cozy-keycloak"}]`;

/** stand-c2-2026-12-24/06, snapshot 1 (45 seconds after apply), cut to cert-manager. */
const READY_BUT = `$ kubectl get packages cozystack.cert-manager
NAME                     VARIANT   READY   STATUS
cozystack.cert-manager   default   True    reconciliation succeeded, generated 3 helmrelease(s)

$ kubectl get hr -n cozy-cert-manager
NAME                   AGE   READY   STATUS
cert-manager           16s   False   dependency 'cozy-cert-manager/cert-manager-crds' is not ready
cert-manager-crds      16s   False   dependency 'cozy-cilium/cilium' is not ready
cert-manager-issuers   16s   False   dependency 'cozy-cert-manager/cert-manager' is not ready`;

export const packageHelmRelease: Lesson = {
  id: `${BLOCK}.package-helmrelease`,
  block: BLOCK,
  title: bi('Как пакет становится HelmRelease', 'How a package becomes HelmReleases'),
  summary: bi(
    'Оператор Cozystack создаёт по HelmRelease на каждый компонент варианта, ставит на него метку `cozystack.io/package` с именем пакета и заполняет `dependsOn` из зависимостей компонента и варианта. Flux ставит HelmRelease, только когда готовы все его зависимости, а до тех пор называет первую неготовую. Ready пакета значит лишь, что HelmRelease созданы.',
    'The Cozystack operator creates a HelmRelease for every component of the variant, labels it `cozystack.io/package` with the package name and fills `dependsOn` from the component’s and the variant’s dependencies. Flux installs a HelmRelease only when all its dependencies are ready, and until then names the first one that is not. A package’s Ready means only that its HelmReleases were created.',
  ),
  introduces: ['cozy.package-helmrelease'],
  uses: ['cozy.package', 'cozy.package-source', 'cozy.variant', 'cozy.platform-package', 'cozy.cozystack-operator', 'cozy.flux', 'k8s.helm-release', 'k8s.label'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.packageReconciler, S.packageSourceTypes, S.helmRelease, S.fluxDependsOn]),
  sections: [
    text(
      'hook',
      'В выводе `kubectl get hr -A` на платформе больше сотни HelmRelease, и когда что-то не готово, первым делом нужно понять, кто этот HelmRelease создал, что он ждёт и почему. На все три вопроса отвечает сам объект HelmRelease, если знать, как его собирает оператор Cozystack. Этот урок разбирает сборку, а живая модель в конце показывает, как зависимости складываются в цепочку и что происходит, когда одно звено не становится готовым.',
      'The output of `kubectl get hr -A` on the platform lists more than a hundred HelmReleases, and when something is not ready, the first thing to learn is who created that HelmRelease, what it waits for and why. The HelmRelease object itself answers all three questions if you know how the Cozystack operator builds it. This lesson walks through the build, and the living model at the end shows how the dependencies form a chain and what happens when one link does not become ready.',
      'hook',
    ),
    text(
      'one-per-component',
      'Оператор Cozystack (`cozystack-operator`) читает пакет, находит его источник и выбранный вариант и по каждому компоненту варианта, у которого есть раздел `install`, создаёт [[cozy.package-helmrelease|HelmRelease компонента]]. Имя HelmRelease берётся из `releaseName`, пространство имён — из `namespace` того же раздела, значения — из источника, поверх которых накладываются значения, заданные в пакете. На каждый такой HelmRelease оператор Cozystack ставит метку `cozystack.io/package` с именем пакета, а на компоненты, которым нужны особые права, ещё и метку `cozystack.io/privileged`. Поэтому, увидев незнакомый HelmRelease, оператор платформы находит его пакет одной командой `kubectl get hr -n <пространство имён> <имя> --show-labels`.',
      'The Cozystack operator (`cozystack-operator`) reads a package, finds its source and the chosen variant, and for every component of the variant that has an `install` section it creates a [[cozy.package-helmrelease|component HelmRelease]]. The HelmRelease name comes from `releaseName`, the namespace from `namespace` of the same section, the values from the source, with the values set in the package laid over them. On every such HelmRelease the Cozystack operator puts the label `cozystack.io/package` with the package name, and on components that need special privileges also the label `cozystack.io/privileged`. So when a platform operator meets an unfamiliar HelmRelease, one command, `kubectl get hr -n <namespace> <name> --show-labels`, finds its package.',
    ),
    quiz('check-which-package', 'cozy.q.c2-hr-which-package'),
    text(
      'depends',
      'Поле `spec.dependsOn` оператор Cozystack собирает из двух частей. Первая часть — зависимости самого компонента внутри варианта: `cozystack-api` в источнике движка ждёт `cozystack-controller` и `application-definition-crd`. Вторую часть составляют зависимости варианта. Каждый пакет из `dependsOn` варианта оператор Cozystack раскрывает в список всех его установленных компонентов и добавляет этот список к каждому HelmRelease варианта. Так у `application-definition-crd`, компонента без собственных зависимостей, набирается восемь записей из четырёх пакетов:',
      'The Cozystack operator builds the `spec.dependsOn` field from two parts. The first is the component’s own dependencies inside the variant: in the engine’s source, `cozystack-api` waits for `cozystack-controller` and `application-definition-crd`. The second is the variant’s dependencies. Each package in the variant’s `dependsOn` is expanded into the list of all its installed components, and that list is added to each HelmRelease of the variant. This is how `application-definition-crd`, a component with no dependencies of its own, collects eight entries from four packages:',
    ),
    figure('depends-out', DEPENDS),
    quiz('check-deps', 'cozy.q.c2-hr-variant-deps'),
    text(
      'flux-waits',
      'Дальше работает Flux. Его контроллер Helm не ставит HelmRelease, пока хотя бы одна запись `dependsOn` не готова, оставляет его в состоянии Ready=False и пишет в статус сообщение `dependency \'<пространство имён>/<имя>\' is not ready`. В сообщении всегда одна зависимость, первая неготовая в порядке списка. У `cozystack-api` первым стоит контроллер, поэтому, что бы ни сломалось дальше по цепочке, `cozystack-api` будет говорить о контроллере.',
      'Then Flux takes over. Its Helm controller does not install a HelmRelease while at least one `dependsOn` entry is not ready, keeps it at Ready=False and writes the message `dependency \'<namespace>/<name>\' is not ready` into its status. The message always names one dependency, the first one not ready in list order. For `cozystack-api` the controller comes first, so whatever breaks further down the chain, `cozystack-api` will speak of the controller.',
    ),
    quiz('check-first', 'cozy.q.c2-hr-first'),
    text(
      'pkg-ready',
      'Условие Ready есть и у пакета, но значит оно другое. Оператор Cozystack ставит пакету Ready=True с причиной ReconciliationSucceeded, как только создал его HelmRelease, и не ждёт, пока чарты поставятся. Вот пакет cert-manager через 45\u00a0секунд после установки: пакет готов, а все три его HelmRelease ещё ждут.',
      'A package has a Ready condition too, but it means something else. The Cozystack operator gives a package Ready=True with reason ReconciliationSucceeded as soon as it has created its HelmReleases, and does not wait for the charts to install. Here is the cert-manager package 45 seconds after the install: the package is ready, while all three of its HelmReleases still wait.',
    ),
    figure('ready-but', READY_BUT),
    quiz('check-pkg-ready', 'cozy.q.c2-hr-pkg-ready'),
    ...look(
      'chain',
      'cozy.x.c2-package-chain',
      bi(
        'Модель показывает свежую установку Cozystack 1.8.0 с включённым входом через Keycloak. Каждая костяшка домино изображает один HelmRelease: сверху сеть и cert-manager, посередине оператор CloudNativePG, Keycloak и оператор Keycloak, снизу движок Cozystack и HelmRelease видов каталога. Нити между костяшками изображают записи `dependsOn`, и правая или нижняя костяшка ждёт ту, к которой тянется нить. Стоящая зелёная костяшка изображает готовый HelmRelease, наклонённая жёлтая ждёт зависимость, а красная упала сама и пишет собственную ошибку.',
        'The model shows a fresh install of Cozystack 1.8.0 with sign-in through Keycloak on. Each domino stands for one HelmRelease: the network and cert-manager on top, the CloudNativePG operator, Keycloak and the Keycloak operator in the middle, the Cozystack engine and the catalog-kind HelmReleases at the bottom. The threads between the dominoes stand for `dependsOn` entries, and the right or lower domino waits for the one its thread leads to. A standing green domino is a ready HelmRelease, a leaning yellow one waits for a dependency, and a red one fell by itself and reports its own error.',
      ),
      bi(
        'Нажмите «Проиграть», и костяшки встанут в том порядке, в каком их ставит Flux. Затем в разделе «Сломать» уроните одну: уберите класс хранения по умолчанию или источник чарта `gateway-api-crds`. Схема остановится там, где остановилась платформа, и покажет вывод `kubectl get hr -A`. После поломки с классом хранения нажмите «Создать классы хранения local и replicated» и проследите, в каком порядке HelmRelease цепочки снова становятся готовыми. Переключатель входа через Keycloak меняет вариант движка. Щелчок по костяшке открывает её карточку со списком зависимостей.',
        'Press “Play”, and the dominoes stand up in the order Flux installs them. Then under “Break it” drop one: take away the default storage class or the chart source of `gateway-api-crds`. The diagram stops where the platform stopped and shows the output of `kubectl get hr -A`. After the storage-class break press “Create the storage classes local and replicated” and watch the order in which the chain stands back up. The Keycloak sign-in switch changes the engine’s variant. A click on a domino opens its card with its dependencies.',
      ),
      bi('Красная костяшка с собственной ошибкой и есть то, что вы будете искать в лабораторной «Пакет, который не даёт платформе запуститься»: сообщения всех остальных говорят только о соседе.', 'The red domino with an error of its own is what you will be looking for in the lab “The package that keeps the platform from starting”: the messages of all the others speak only of a neighbor.'),
    ),
    summary(
      'Оператор Cozystack создаёт HelmRelease на каждый компонент варианта с разделом `install`, ставит на него метку `cozystack.io/package` и собирает `dependsOn` из зависимостей компонента и из всех компонентов пакетов, от которых зависит вариант. Flux не ставит HelmRelease, пока его зависимости не готовы, и называет в статусе первую неготовую из списка. Ready пакета ставится, когда его HelmRelease созданы, поэтому о работе компонентов говорят только сами HelmRelease.',
      'The Cozystack operator creates a HelmRelease for every component of the variant with an `install` section, labels it `cozystack.io/package` and builds `dependsOn` from the component’s dependencies and from every component of the packages the variant depends on. Flux does not install a HelmRelease until its dependencies are ready, and names the first one not ready in its status. A package’s Ready is set once its HelmReleases are created, so only the HelmReleases themselves tell whether the components work.',
    ),
  ],
};
