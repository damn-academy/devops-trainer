// Lab c2.stuck-package «Пакет, который не даёт платформе запуститься» (module 1, lesson
// cozystack-platform-operator.lab-stuck-package; C2-DESIGN «Модуль 1»). The
// start state comes from the engine (platform-components.ts
// STUCK_KEYCLOAK_PREPARE, golden stand-c2-2026-12-24/06): the platform signs
// people in through Keycloak, the cluster has no default storage class, the
// Keycloak database gets no volume, the HelmRelease cozy-keycloak/keycloak
// fails early on its StatefulSet, and keycloak-operator,
// application-definition-crd, cozystack-controller, cozystack-api and every
// *-rd release wait behind it with «dependency '…' is not ready». Goals: the
// root release named in the step field; the cause read in the events of the
// claim keycloak-db-1 («no persistent volumes available for this claim and no
// storage class is set»); after the repair (a default storage class) every
// release of the platform is Ready. Wrong paths: restarting cozystack-api, or
// ignoreDependencies on a Package (package_types.go: it only skips the wait).

import { bi, t } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { STUCK_KEYCLOAK_PREPARE } from '../../../../engine/cozystack-kw/platform-components';
import { kubectlCalls, readsEvents, readsResource } from '../../labs/cmd';
import { field, filled } from './field';
import { getJson } from './vellum';

const ID = 'c2.stuck-package';
const isTrue = (c: CozyFacts, ns: string, name: string) => c.releases.find((r) => r.ns === ns && r.name === name)?.ready?.status === 'True';
/** Releases of the platform itself (namespaces cozy-*) that are not Ready. */
const notReady = (c: CozyFacts) => c.releases.filter((r) => r.ns.startsWith('cozy-') && r.ready?.status !== 'True');
/** The learner restarted cozystack-api (rollout restart, or deleted its pods). */
const restartedApi = (c: CozyFacts) => c.typed.some((x) => /cozystack-api/.test(x.line) && kubectlCalls(x.line).some((k) => (k.verb === 'rollout' && k.args[0] === 'restart') || (k.verb === 'delete' && readsResource(k, ['pod', 'pods', 'po'], ['delete']))));
/** The learner set ignoreDependencies on a Package. */
const ignoredDeps = (c: CozyFacts) => c.typed.some((x) => /ignoreDependencies/.test(x.line) && x.exit === 0);
/** The learner read the cause: the claim keycloak-db-1 without a storage class. */
const sawCause = (c: CozyFacts) => c.typed.some((x) => kubectlCalls(x.line).some((k) => readsEvents(k) || readsResource(k, ['pvc', 'persistentvolumeclaim', 'persistentvolumeclaims', 'pod', 'pods', 'po']))
  && /no storage class is set|no persistent volumes available for this claim/.test(x.out));

const ROOT = field('c2-stuck-root', bi('С какого HelmRelease начинается цепочка ожидания? Впишите его как `<пространство имён>/<имя>`.', 'Which HelmRelease does the waiting chain start with? Type it as `<namespace>/<name>`.'), {
  placeholder: bi('<пространство имён>/<имя>', '<namespace>/<name>'),
  accept: (v) => v.toLowerCase().replace(/^(hr|helmrelease)\//, '') === 'cozy-keycloak/keycloak',
  right: bi('На этой платформе только у `cozy-keycloak/keycloak` сообщение о собственной ошибке: Helm не дождался StatefulSet `keycloak`. Остальные HelmRelease ждут его по цепочке `dependsOn`.', 'On this platform only `cozy-keycloak/keycloak` has a message about its own error: Helm gave up waiting for the StatefulSet `keycloak`. The other HelmReleases wait for it along the `dependsOn` chain.'),
  wrong: (v) => bi(
    `У \`${v}\` сообщение, скорее всего, говорит о зависимости: «dependency '…' is not ready». Пройдите по названной зависимости дальше и найдите HelmRelease, сообщение которого говорит о его собственной ошибке, а не о другом HelmRelease.`,
    `The message of \`${v}\` most likely speaks of a dependency: “dependency '…' is not ready”. Follow the named dependency further and find the HelmRelease whose message is about its own error rather than about another HelmRelease.`,
  ),
});

const wrongPath = (f: CozyStepFacts) => {
  if (ignoredDeps(f.c)) return bi('`ignoreDependencies` только убирает ожидание: пакет перестаёт ждать Keycloak, но Keycloak от этого не становится готовым, и всё, что ему нужно, по-прежнему не работает. Уберите ключ и найдите, почему не готов сам Keycloak.', '`ignoreDependencies` only removes the wait: the package stops waiting for Keycloak, but Keycloak does not become ready because of that, and everything that needs it still does not work. Remove the key and find why Keycloak itself is not ready.');
  if (restartedApi(f.c)) return bi('Перезапуск `cozystack-api` ничего не меняет: его HelmRelease говорит «dependency \'cozy-system/cozystack-controller\' is not ready», то есть он ждёт, а не сломан. Идите по цепочке зависимостей вниз до HelmRelease с сообщением о собственной ошибке.', 'Restarting `cozystack-api` changes nothing: its HelmRelease says “dependency \'cozy-system/cozystack-controller\' is not ready”, so it is waiting, not broken. Follow the dependency chain down to the HelmRelease with a message about its own error.');
  return undefined;
};

export const stuckPackage: CozyLab = {
  id: ID,
  title: bi('Пакет, который не даёт платформе запуститься', 'The package that keeps the platform from starting'),
  intro: bi(
    'На платформе с включённым входом через Keycloak консоль не открывается, а каталог пуст. Вы находите корневой HelmRelease цепочки ожидания, причину в событиях его пространства имён, устраняете её и дожидаетесь, пока все HelmRelease платформы станут готовы.',
    'On a platform with sign-in through Keycloak on, the console does not open and the catalog is empty. You find the root HelmRelease of the waiting chain and the cause in the events of its namespace, remove the cause and wait until every HelmRelease of the platform is ready.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  async setup(s) {
    if (s.reached.includes('fixed')) return;
    const hr = await getJson(s, 'hr', '-n', 'cozy-keycloak', 'keycloak');
    const ready = (hr?.status?.conditions ?? []).find((c: { type: string }) => c.type === 'Ready');
    // Already stuck (a reopened lab), or already repaired by the learner: the platform is left as it is.
    if (ready && (ready.status === 'True' || /failed early due to stalled resources/.test(ready.message ?? ''))) return;
    for (const step of STUCK_KEYCLOAK_PREPARE) {
      if ('kubectl' in step) {
        const r = await s.kubectl(step.kubectl);
        if (r.code !== 0 && step.required) throw new Error(r.stderr || r.stdout);
        continue;
      }
      const { args, match, timeoutSec } = step.wait;
      s.say(t(bi('Keycloak устанавливается без тома для базы', 'Keycloak is being installed without a volume for its database')));
      await s.until(bi('HelmRelease keycloak останавливается с ошибкой', 'the keycloak HelmRelease stops with an error'), async () => new RegExp(match).test((await s.kubectl(args)).stdout), (timeoutSec ?? 600) * 1000);
    }
  },
  sample: {
    command: 'kubectl get hr -A | grep -v True',
    output: "NAMESPACE        NAME                         AGE   READY   STATUS\ncozy-keycloak    keycloak                     12m   False   Helm upgrade failed for release cozy-keycloak/keycloak with chart cozy-keycloak@0.0.0+4c67e0f165c9: failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']\ncozy-keycloak    keycloak-operator            12m   False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      application-definition-crd   12m   False   dependency 'cozy-keycloak/keycloak' is not ready\ncozy-system      cozystack-api                12m   False   dependency 'cozy-system/cozystack-controller' is not ready",
  },
  parts: [
    {
      id: 'root',
      title: bi('Корень цепочки', 'The root of the chain'),
      minutes: '0–15',
      body: [
        bi(
          'Платформу «Веллума» только что установили с включённым входом через Keycloak, и через четверть часа консоль не открывается, а `kubectl get applicationdefinitions` ничего не выводит. Вы работаете в роли администратора кластера. Выведите HelmRelease, которые не готовы, командой `kubectl get hr -A | grep -v True` и прочтите столбец STATUS. Почти у всех там написано, какую зависимость они ждут. Пройдите по этим зависимостям вниз и найдите HelmRelease, у которого сообщение говорит о его собственной ошибке. Впишите его в поле.',
          'Vellum’s platform has just been installed with sign-in through Keycloak, and a quarter of an hour later the console does not open, while `kubectl get applicationdefinitions` prints nothing. You work in the cluster administrator role. List the HelmReleases that are not ready with `kubectl get hr -A | grep -v True` and read the STATUS column. Almost all of them say which dependency they wait for. Follow these dependencies down and find the HelmRelease whose message speaks of its own error. Type it into the field.',
        ),
        ROOT,
      ],
      goals: [
        {
          id: 'root',
          text: bi('Назван корневой HelmRelease цепочки', 'The root HelmRelease of the chain is named'),
          hint: bi('Сообщение «dependency \'cozy-keycloak/keycloak\' is not ready» стоит у многих HelmRelease. Прочтите статус самого `keycloak` командой `kubectl get hr -n cozy-keycloak`.', 'The message “dependency \'cozy-keycloak/keycloak\' is not ready” appears on many HelmReleases. Read the status of `keycloak` itself with `kubectl get hr -n cozy-keycloak`.'),
          why: wrongPath,
          check: () => filled('c2-stuck-root'),
        },
      ],
    },
    {
      id: 'cause',
      title: bi('Причина', 'The cause'),
      minutes: '15–25',
      body: [
        bi(
          'Helm сообщает, что поды StatefulSet `keycloak` не запустились, но не говорит почему. Причину ищут в событиях пространства имён `cozy-keycloak`: команда `kubectl get events -n cozy-keycloak --sort-by=.lastTimestamp` покажет, что происходит с подами Keycloak и с базой `keycloak-db`, которую для Keycloak создаёт оператор CloudNativePG. Найдите событие, которое объясняет остальные, и посмотрите, в каком состоянии заявка на том `keycloak-db-1`.',
          'Helm reports that the pods of the StatefulSet `keycloak` did not start but does not say why. Look for the cause in the events of the namespace `cozy-keycloak`: `kubectl get events -n cozy-keycloak --sort-by=.lastTimestamp` shows what happens to the Keycloak pods and to the database `keycloak-db`, which the CloudNativePG operator creates for Keycloak. Find the event that explains the others and look at the state of the volume claim `keycloak-db-1`.',
        ),
      ],
      goals: [
        {
          id: 'cause',
          text: bi('Найдено, почему база Keycloak не получила том', 'You found why the Keycloak database got no volume'),
          hint: bi('Наберите `kubectl get events -n cozy-keycloak --field-selector involvedObject.name=keycloak-db-1` или `kubectl describe pvc -n cozy-keycloak keycloak-db-1`.', 'Type `kubectl get events -n cozy-keycloak --field-selector involvedObject.name=keycloak-db-1` or `kubectl describe pvc -n cozy-keycloak keycloak-db-1`.'),
          why: wrongPath,
          check: (f) => sawCause(f.c),
        },
      ],
    },
    {
      id: 'fix',
      title: bi('Устранение причины', 'Removing the cause'),
      minutes: '25–40',
      body: [
        bi(
          'Заявка `keycloak-db-1` не называет класс хранения и ждёт класса по умолчанию, а такого класса на платформе нет. Классы `local` и `replicated` на ней есть, но ни один не помечен аннотацией `storageclass.kubernetes.io/is-default-class: "true"`. Сделайте класс `local` классом по умолчанию и проследите, как HelmRelease цепочки становятся готовыми: сначала заявка получит том, затем запустятся база и Keycloak, а за ними HelmRelease по порядку зависимостей. Цель засчитывается, когда готовы все HelmRelease платформы; на это уходит несколько минут.',
          'The claim `keycloak-db-1` names no storage class and waits for a default class, and the platform has none. It has the classes `local` and `replicated`, but neither carries the annotation `storageclass.kubernetes.io/is-default-class: "true"`. Make `local` the default class and watch the HelmReleases of the chain become ready: first the claim gets a volume, then the database and Keycloak start, and after them the HelmReleases in the order of their dependencies. The goal counts once every HelmRelease of the platform is ready; that takes a few minutes.',
        ),
      ],
      goals: [
        {
          id: 'fixed',
          text: bi('Keycloak готов, и все HelmRelease платформы готовы', 'Keycloak is ready, and every HelmRelease of the platform is ready'),
          hint: bi('Пометьте класс `local` аннотацией класса по умолчанию и следите за HelmRelease, пока все они не станут готовы.', 'Mark the class `local` with the default-class annotation and watch the HelmReleases until all of them are ready.'),
          why: (f) => {
            const w = wrongPath(f);
            if (w) return w;
            const left = notReady(f.c);
            return left.length && isTrue(f.c, 'cozy-keycloak', 'keycloak')
              ? bi(`Keycloak уже готов, и HelmRelease цепочки становятся готовыми по очереди. Ещё не готово HelmRelease: ${left.length}, первый из них — \`${left[0].ns}/${left[0].name}\`.`, `Keycloak is ready, and the HelmReleases of the chain are becoming ready: ${left.length} ${left.length === 1 ? 'is' : 'are'} not ready yet, the first of them \`${left[0].ns}/${left[0].name}\`.`)
              : undefined;
          },
          check: (f) => f.done.has('root') && isTrue(f.c, 'cozy-keycloak', 'keycloak') && f.c.releases.some((r) => r.ns.startsWith('cozy-')) && notReady(f.c).length === 0,
        },
      ],
    },
  ],
};
