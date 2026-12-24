// Module 11, the final lesson: a recap and the module test (the way of a
// commit into the cluster, the objects of Flux and what each does, a Flux
// status line with a wrong path, a bug hunt in a Kustomization without prune,
// the command that pauses reconciliation, an urgent change during an outage).
// The status line follows the columns of `flux get kustomizations` and the
// message kustomize-controller writes when the path is missing.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, finalTitle, lesson, mcq, moduleQuiz, options, src, text } from '../m10/shared';

const PATH_ERR = `$ flux get kustomizations
NAME        REVISION              SUSPENDED   READY   MESSAGE
front-apps  main@sha1:4c1d9e2a    False       False   kustomization path not found: stat /tmp/kustomization-2715489573/frontt: no such file or directory
platform    main@sha1:4c1d9e2a    False       True    Applied revision: main@sha1:4c1d9e2a`;

export const M11_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m11f-path',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит после того, как вы поменяли в репозитории число подов Deployment `web` и выполнили `git push`.', 'Arrange in order what happens after you changed the number of pods of Deployment `web` in the repository and ran `git push`.'),
    steps: [
      { id: 'push', text: bi('коммит появляется в ветке `main` на Git-сервере', 'the commit appears in the `main` branch on the Git server') },
      { id: 'source', text: bi('source-controller по GitRepository скачивает новую версию ветки', 'source-controller downloads the branch’s new revision for the GitRepository') },
      { id: 'apply', text: bi('kustomize-controller по Kustomization применяет папку `front` из этой версии', 'kustomize-controller applies the `front` directory of that revision for the Kustomization') },
      { id: 'deploy', text: bi('контроллер Deployment создаёт недостающий под', 'the Deployment controller creates the missing pod') },
      { id: 'ready', text: bi('Kustomization становится Ready с новой версией в REVISION', 'the Kustomization becomes Ready with the new revision in REVISION') },
    ],
    explain: bi('Flux не получает коммит сам: GitRepository скачивает ветку раз в интервал, а Kustomization с `wait: true` считается готовой, только когда новый под заработал.', 'Flux does not receive the commit by itself: the GitRepository downloads the branch once per interval, and a Kustomization with `wait: true` counts as ready only once the new pod is running.'),
    concepts: ['cozy.git-repository', 'cozy.flux-kustomization'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m11f-who',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, что он делает.', 'Match each object with what it does.'),
    pairs: [
      { id: 'gr', left: bi('GitRepository `team`', 'GitRepository `team`'), right: bi('раз в интервал скачивает ветку из репозитория', 'downloads the branch from the repository once per interval') },
      { id: 'ks', left: bi('Kustomization `front-apps`', 'Kustomization `front-apps`'), right: bi('применяет папку и возвращает из Git прежние значения полей, поменянных в обход Git', 'applies a directory and restores what was changed outside Git') },
      { id: 'secret', left: bi('Secret `academy-kubeconfig`', 'Secret `academy-kubeconfig`'), right: bi('даёт Flux права учётной записи `flux` уровня `admin` в тенанте academy', 'gives Flux the permissions of the `flux` account at the `admin` level in the academy tenant') },
      { id: 'anno', left: bi('аннотация `kustomize.toolkit.fluxcd.io/prune: disabled`', 'the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`'), right: bi('оставляет объект, даже когда его файл исчез из Git', 'keeps an object even when its file has left Git') },
    ],
    explain: bi('Источник и применение в Flux разделены: один объект скачивает, другой применяет, а Secret с kubeconfig решает, куда и с какими правами.', 'Flux separates the source from the apply: one object downloads, another applies, and the Secret with a kubeconfig decides where and with which permissions.'),
    concepts: ['cozy.git-repository', 'cozy.flux-kustomization', 'cozy.platform-from-git'],
  },
  mcq(
    'cozy.q.c1-m11f-status',
    bi(
      `После утреннего коммита фронтенд перестал обновляться. Что случилось, если состояние Flux в кластере \`front\` выглядит так?\n\n\`\`\`\n${PATH_ERR}\n\`\`\``,
      `After a morning commit the frontend stopped updating. What happened, if Flux’s state in the \`front\` cluster looks like this?\n\n\`\`\`\n${PATH_ERR}\n\`\`\``,
    ),
    options(
      [bi('В `path` у `front-apps` опечатка, и папки `frontt` в репозитории нет', 'The `path` of `front-apps` has a typo, and there is no `frontt` directory in the repository'), bi('Версия репозитория скачана, и Kustomization `platform` её применила, а `front-apps` не нашла в ней своей папки. Кластер остаётся в последнем применённом состоянии, пока путь не исправят.', 'The repository revision was downloaded, and the `platform` Kustomization applied it, while `front-apps` did not find its directory in it. The cluster stays in its last applied state until the path is fixed.')],
      [bi('Git-сервер недоступен, и Flux не скачал новую версию репозитория', 'The Git server is unreachable, and Flux did not download the new revision of the repository'), bi('Обе Kustomization видят одну и ту же версию `main@sha1:4c1d9e2a`, и `platform` её применила, значит версия скачана.', 'Both Kustomizations see the same revision `main@sha1:4c1d9e2a`, and `platform` applied it, so the revision was downloaded.')],
      [bi('Сверка `front-apps` приостановлена командой `flux suspend`', 'The reconciliation of `front-apps` was suspended with `flux suspend`'), bi('В столбце SUSPENDED у `front-apps` стоит False.', 'The SUSPENDED column of `front-apps` says False.')],
      [bi('У Flux нет прав в кластере `front`', 'Flux has no permissions in the `front` cluster'), bi('Сообщение говорит о файловой системе: папки нет в скачанной версии, а до обращения к API-серверу дело не дошло.', 'The message is about the file system: the directory is missing from the downloaded revision, and Flux never got as far as the API server.')],
    ),
    ['cozy.flux-kustomization'],
  ),
  {
    id: 'cozy.q.c1-m11f-bug',
    kind: 'bugfind',
    prompt: bi('Команда удалила из репозитория файл базы `audit` и отправила коммит, но приложение Postgres `audit` так и осталось в тенанте academy. Вот Kustomization, которая применяет папку `platform`. Найдите строку, из-за которой база осталась.', 'The team deleted the file of database `audit` from the repository and pushed the commit, but the Postgres application `audit` stayed in the academy tenant. Here is the Kustomization that applies the `platform` directory. Find the line that made the database stay.'),
    lang: 'yaml',
    code: `apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: platform
  namespace: flux-system
spec:
  interval: 1m
  path: ./platform
  prune: false
  targetNamespace: tenant-academy
  kubeConfig:
    secretRef:
      name: academy-kubeconfig
  sourceRef:
    kind: GitRepository
    name: team`,
    bug: [9],
    why: {
      9: bi('С `prune: false` Flux не удаляет объекты, файлы которых исчезли из Git, поэтому база осталась. Чтобы Git описывал тенант целиком, нужно `prune: true`.', 'With `prune: false` Flux does not delete objects whose files left Git, so the database stayed. For Git to describe the whole tenant, `prune: true` is needed.'),
      10: bi('Здесь всё верно, потому что приложения тенанта работают в пространстве имён `tenant-academy`.', 'This line is right, because the tenant’s applications run in the `tenant-academy` namespace.'),
      13: bi('Здесь всё верно, потому что Secret с kubeconfig учётной записи `flux` лежит в том же пространстве имён, что и Kustomization.', 'This line is right, because the Secret with the kubeconfig of the `flux` account is in the same namespace as the Kustomization.'),
      8: bi('Здесь всё верно, потому что папка `platform` и есть та, из которой удалили файл.', 'This line is right, because `platform` is the directory the file was deleted from.'),
    },
    concepts: ['cozy.flux-kustomization', 'cozy.platform-from-git'],
  },
  {
    id: 'cozy.q.c1-m11f-suspend',
    kind: 'fill-command',
    prompt: bi('Во время сбоя нужно срочно поменять фронтенд прямо в кластере, и Flux не должен вернуть правку, пока вы её не внесли в Git. Допишите команду.', 'During an outage you have to change the frontend right in the cluster at once, and Flux must not undo the change until you have put it into Git. Complete the command.'),
    template: 'flux ___ kustomization front-apps',
    answers: ['suspend'],
    misconceptions: [
      { match: 'stop', why: bi('Такой команды у Flux нет, а сверку приостанавливает `suspend` и возобновляет `resume`.', 'Flux has no such command: `suspend` pauses the reconciliation and `resume` resumes it.') },
      { match: 'delete', why: bi('Удаление Kustomization с `prune: true` удалит и все объекты, которые она создала, то есть сам фронтенд.', 'Deleting a Kustomization with `prune: true` deletes every object it created as well, that is, the frontend itself.') },
      { match: 'pause', why: bi('Команда называется `suspend`; слово pause встречается у Deployment, а не у Flux.', 'The command is `suspend`; the word pause belongs to Deployments, not to Flux.') },
    ],
    concepts: ['cozy.flux-kustomization'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m11f-true',
    kind: 'multi',
    prompt: bi('Что верно для заказов платформы, которые Flux применяет из кластера front по kubeconfig учётной записи `flux`, привязанной к роли `cozy:tenant:admin`?', 'Which is true of platform orders that Flux applies from the front cluster with the kubeconfig of the `flux` account, bound to the `cozy:tenant:admin` role? Select all that apply.'),
    options: [
      { id: 'path', text: bi('заказ проходит через cozystack-api с той же проверкой прав и схемы, что и заказ из консоли', 'the order goes through cozystack-api with the same permissions and schema check as an order from the console'), correct: true, why: bi('Для платформы Flux остаётся ещё одним клиентом API `apps.cozystack.io`.', 'For the platform Flux is one more client of the `apps.cozystack.io` API.') },
      { id: 'labels', text: bi('Flux удаляет приложение, когда его файл исчез из Git, если у Kustomization включён `prune`', 'Flux deletes the application when its file leaves Git, if the Kustomization has `prune` on'), correct: true, why: bi('Flux помнит созданные объекты в статусе Kustomization, а Cozystack сохраняет метки приложения, по которым Flux убеждается, что объект его.', 'Flux remembers the objects it created in the Kustomization status, and Cozystack keeps the application’s labels, by which Flux makes sure the object is its own.') },
      { id: 'tenant', text: bi('Flux может создать дочерний тенант', 'Flux can create a child tenant'), why: bi('Дочерние тенанты создаёт только уровень `super-admin`, а у `flux` роль `cozy:tenant:admin`.', 'Only the `super-admin` access level creates child tenants, while `flux` has the `cozy:tenant:admin` role.') },
      { id: 'front', text: bi('база `audit` работает внутри кластера front, потому что Flux установлен там', 'the `audit` database runs inside the front cluster, because Flux is installed there'), why: bi('Flux только отправляет заказ в API платформы, а база работает в пространстве имён `tenant-academy`, как любое приложение тенанта.', 'Flux only sends the order to the platform’s API, and the database runs in the `tenant-academy` namespace, like any application of the tenant.') },
    ],
    concepts: ['cozy.platform-from-git'],
  },
];

export const m11Final = lesson({
  slug: 'm11-final',
  title: finalTitle(11),
  summary: bi('Тест модуля проверяет, как вместе работают GitRepository и Kustomization, откат ручной правки к значению из Git, удаление по `prune` и заказы платформы из Git.', 'The quiz below checks the whole module together: GitRepository and Kustomization, how a manual change is reverted to the value in Git, pruning, and platform orders from Git.'),
  introduces: [],
  uses: ['cozy.gitops', 'cozy.git-repository', 'cozy.flux-kustomization', 'cozy.platform-from-git', 'cozy.flux', 'cozy.access-level'],
  minutes: 15,
  sources: src([S.gitRepository, S.kustomization, S.fluxRemote, S.fluxInstall]),
  sections: [
    text(
      'recap',
      'В этом модуле репозиторий команды стал единственным местом, где записано, что работает в кластере `front` и в тенанте academy. Flux в кластере тенанта скачивает ветку объектом GitRepository и применяет её папки объектами Kustomization, а раз в интервал применяет их снова, поэтому правка в обход Git действует только до следующей сверки. Срочную правку делают через `flux suspend`, коммит и `flux resume`, а по столбцу REVISION видно, какая версия репозитория сейчас применена. Kustomization с kubeconfig учётной записи `flux`, которую платформенная команда привязала к роли `cozy:tenant:admin`, заказывает приложения платформы с правами уровня `admin`, а `prune: true` удаляет приложение, когда его файл исчезает из Git, поэтому ценные базы помечают аннотацией, которая это запрещает. В следующем модуле вы научитесь видеть, что происходит с приложениями команды, и находить причину, когда они не работают.',
      'In this module the team’s repository became the only place that records what runs in the `front` cluster and in the academy tenant. Flux in the tenant cluster downloads the branch with a GitRepository and applies its directories with Kustomizations, and once per interval it applies them again, so a change made outside Git lasts only until the next reconciliation. An urgent change goes through `flux suspend`, a commit and `flux resume`, and the REVISION column shows which revision of the repository is applied now. A Kustomization with the kubeconfig of the `flux` account, which the platform team bound to the `cozy:tenant:admin` role, orders platform applications with the permissions of the `admin` level, and `prune: true` deletes an application when its file leaves Git, so valuable databases carry an annotation that forbids it. In the next module you will learn to see what happens to the team’s applications and to find the cause when they do not work.',
      'review',
    ),
    moduleQuiz(11, M11_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Посмотрите, где сейчас записано, что работает у вашей команды. Если часть заказов существует только в кластере, перенесите один из них в репозиторий, подключите к нему Kustomization и убедитесь, что ручная правка возвращается к значению из Git. Перед этим решите, какие объекты нельзя удалять при чистке, и заранее пометьте их аннотацией.',
      'Now apply this to your own work. Look at where your team’s running services are written down today. If some orders exist only in the cluster, move one of them into a repository, connect a Kustomization to it and make sure a manual change is reverted to the value in Git. Before that, decide which objects must never be pruned and mark them with the annotation in advance.',
      'exit',
    ),
  ],
});
