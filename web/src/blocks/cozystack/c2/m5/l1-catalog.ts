// Module 5, lesson 1 «Что видят клиенты в каталоге». The route from the package
// cozystack.<kind>-application to the HelmRelease <kind>-rd, the
// ApplicationDefinition and the kind in apps.cozystack.io
// (stand-c2-2026-12-24/07: nats-application → nats-rd → applicationdefinition
// nats → natses.apps.cozystack.io); the lists bundles.enabledPackages and
// bundles.disabledPackages, switching off beating switching on
// (packages/core/platform/templates/_helpers.tpl:9–10, :99–101); switching off
// an installed package changes nothing while the Package carries
// helm.sh/resource-policy: keep (07: four minutes, all in place); deleting the
// Package by hand removes the kind within 15 s, and the order already made
// keeps running, invisible to the tenant (07); switching back on recreates it
// in about a minute (07).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c2Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const CATALOG_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-cat-wins',
    bi('Один инженер внёс `cozystack.vm-default-images` в `bundles.enabledPackages`, а другой в тот же день в `bundles.disabledPackages`. Будет ли создан объект Package?', 'One engineer added `cozystack.vm-default-images` to `bundles.enabledPackages`, and another added it to `bundles.disabledPackages` the same day. Is the Package object created?'),
    options(
      [bi('Нет, выключение побеждает включение', 'No, switching off beats switching on'), bi('Шаблон пакета платформы создаёт необязательный пакет, только если он есть в `enabledPackages` и нет в `disabledPackages`.', 'The platform package template creates an optional package only if it is in `enabledPackages` and not in `disabledPackages`.')],
      [bi('Да, включение побеждает', 'Yes, switching on wins'), bi('Всё наоборот, потому что присутствие в `disabledPackages` отменяет включение.', 'The other way round: being in `disabledPackages` cancels switching on.')],
      [bi('Helm откажет и не обновит релиз платформы', 'Helm refuses and does not upgrade the platform release'), bi('Противоречия шаблон не проверяет и пакет не создаёт.', 'The template does not check for a contradiction; it does not create the package.')],
    ),
    ['cozy.bundles'],
  ),
  mcq(
    'cozy.q.c2-cat-keep',
    bi('Платформенная команда внесла `cozystack.nats-application` в `bundles.disabledPackages`, и HelmRelease `cozystack-platform` обновился. Что через четыре минуты покажет `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats`?', 'The platform team added `cozystack.nats-application` to `bundles.disabledPackages`, and the HelmRelease `cozystack-platform` was upgraded. What does `kubectl api-resources --api-group=apps.cozystack.io | grep -i nats` show four minutes later?'),
    options(
      [bi('Строку `natses … NATS`, потому что вид на месте', 'The line `natses … NATS`, because the kind is in place'), bi('На Package стоит аннотация `helm.sh/resource-policy: keep`, поэтому Helm перестал им управлять, но не удалил. Пакет, его HelmRelease и вид остались.', 'The Package carries the annotation `helm.sh/resource-policy: keep`, so Helm stopped managing it but did not delete it. The package, its HelmRelease and the kind stayed.')],
      [bi('Пустой вывод, потому что вид исчез', 'Empty output, because the kind is gone'), bi('Так будет только после того, как объект Package удалят вручную.', 'That happens only after the Package object is deleted by hand.')],
      [bi('Ошибку: API-сервер не отвечает, пока пакет удаляется', 'An error: the API server does not answer while the package is being deleted'), bi('Ничего не удаляется, и API-сервер отвечает как обычно.', 'Nothing is being deleted, and the API server answers as usual.')],
    ),
    ['cozy.keep-policy'],
  ),
  mcq(
    'cozy.q.c2-cat-orphan',
    bi('После выключения NATS платформенная команда удалила объект Package `cozystack.nats-application`, а у Nordline был заказан NATS `events`. Что стало с ним?', 'After switching NATS off, the platform team deleted the Package object `cozystack.nats-application`, while Nordline had ordered a NATS instance `events`. What became of it?'),
    options(
      [bi('Его поды работают, но Nordline больше не видит и не может удалить заказ через API', 'Its pods keep running, but Nordline can no longer see or delete the order through the API'), bi('Вид NATS пропал из `apps.cozystack.io`, а HelmRelease заказа и его поды остались. Убрать их теперь может только платформенная команда, поэтому заказы проверяют до выключения.', 'The kind NATS disappeared from `apps.cozystack.io`, while the order’s HelmReleases and pods stayed. Only the platform team can remove them now, so orders are checked before switching off.')],
      [bi('Он удалился вместе с пакетом', 'It was deleted together with the package'), bi('Удаление пакета убирает вид и описание приложения, но не трогает уже созданные HelmRelease клиентов.', 'Deleting the package removes the kind and the application definition but does not touch customers’ HelmReleases already created.')],
      [bi('Он остался виден Nordline и работает, но новые заказы NATS платформа больше не принимает', 'Nordline still sees it and it keeps working, but the platform no longer accepts new NATS orders'), bi('Вида больше нет, поэтому `kubectl get nats` отвечает «the server doesn’t have a resource type».', 'The kind is gone, so `kubectl get nats` answers “the server doesn’t have a resource type”.')],
    ),
    ['cozy.keep-policy', 'cozy.application-definition'],
  ),
];

/** stand-c2-2026-12-24/07: the route of one kind. */
const ROUTE = `$ kubectl get package cozystack.nats-application; kubectl get applicationdefinition nats; kubectl get hr -n cozy-system nats-rd
NAME                         VARIANT   READY   STATUS
cozystack.nats-application   default   True    reconciliation succeeded, generated 1 helmrelease(s)
NAME   AGE
nats   4m22s
NAME      AGE   READY   STATUS
nats-rd   24m   True    Helm install succeeded for release cozy-system/nats-rd.v1 with chart nats-rd@0.0.0+e4f0d0efaf58`;

/** stand-c2-2026-12-24/07: four minutes after the package went into disabledPackages. */
const KEEP = `$ kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":["cozystack.nats-application"]}}}}}}'
package.cozystack.io/cozystack.cozystack-platform patched

$ kubectl get package cozystack.nats-application -o yaml | head -30
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  annotations:
    helm.sh/resource-policy: keep
    meta.helm.sh/release-name: cozystack-platform
    meta.helm.sh/release-namespace: cozy-system
  creationTimestamp: "2026-12-24T18:30:39Z"

$ kubectl api-resources --api-group=apps.cozystack.io | grep -i nats
natses                              apps.cozystack.io/v1alpha1   true         NATS`;

/** stand-c2-2026-12-24/07: the Package deleted by hand, two minutes later. */
const GONE = `$ kubectl delete package cozystack.nats-application
package.cozystack.io "cozystack.nats-application" deleted

$ kubectl get nats -n tenant-root
error: the server doesn't have a resource type "nats"
[exit code 1]

$ kubectl get hr -n tenant-root; kubectl get pods -n tenant-root | grep nats
NAME                         AGE     READY     STATUS
bucket-cozy-backups          10m     True      Helm install succeeded for release tenant-root/bucket-cozy-backups.v1 with chart bucket@0.0.0+05f500024cc2
bucket-cozy-backups-system   10m     True      Helm upgrade succeeded for release tenant-root/bucket-cozy-backups-system.v3 with chart cozy-bucket@0.0.0+7d1b8358234e
info                         10m     True      Helm install succeeded for release tenant-root/info.v1 with chart info@0.0.0+9292d850349d
nats-events                  8m38s   Unknown   Running 'install' action with timeout of 10m0s
nats-events-system           8m37s   Unknown   Running 'install' action with timeout of 10m0s
tenant-root                  10m     True      Helm install succeeded for release tenant-root/tenant-root.v1 with chart tenant@0.0.0+9aa47a033229
nats-events-0                             2/3     Running   0          8m36s
nats-events-box-76df989779-t9mpx          1/1     Running   0          8m36s`;

export const catalog: Lesson = {
  id: `${BLOCK}.catalog`,
  block: BLOCK,
  title: bi('Что видят клиенты в каталоге и как убрать из него приложение', 'What customers see in the catalog and how to take an application out of it'),
  summary: bi(
    'Вид приложения появляется в каталоге из пакета `*-application` через HelmRelease, ApplicationDefinition и API `apps.cozystack.io`. Списки `enabledPackages` и `disabledPackages` решают, какие пакеты создаёт платформа, но выключение уже установленного пакета ничего не убирает, пока объект Package не удалят вручную, а заказы клиентов этого вида после этого продолжают работать без доступа клиента к ним.',
    'An application kind appears in the catalog from a `*-application` package through a HelmRelease, an ApplicationDefinition and the `apps.cozystack.io` API. The lists `enabledPackages` and `disabledPackages` decide which packages the platform creates, but switching off a package already installed removes nothing until the Package object is deleted by hand, and customers’ orders of that kind keep running afterwards without the customer having access to them.',
  ),
  introduces: ['cozy.bundles', 'cozy.keep-policy'],
  uses: ['cozy.catalog', 'cozy.package', 'cozy.platform-package', 'cozy.application-definition', 'cozy.package-helmrelease', 'cozy.apps-api'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.platformHelpers, S.platformValues, S.appDefs, S.helmKeep]),
  sections: [
    text(
      'hook',
      'Платформенная команда «Веллума» решила больше не предлагать клиентам NATS: специалистов по нему в команде нет, и поддерживать его некому. Задача кажется одной строкой в настройках платформы, но у Nordline уже работает заказанный NATS, и от того, в каком порядке команда всё сделает, зависит, что станет с его заказом. К концу модуля вы будете выключать и включать приложения каталога с учётом заказов клиентов, добавлять типы экземпляров и образы и защищать объекты клиентов от удаления; это проверят лабораторная и тест модуля.',
      'Vellum’s platform team decided to stop offering NATS to customers: nobody on the team knows it, and there is no one to support it. The task looks like one line in the platform settings, but Nordline already runs an ordered NATS, and what becomes of that order depends on the sequence in which the team does things. By the end of the module you will switch catalog applications off and on with the customers’ orders in mind, add instance types and images and protect customers’ objects from deletion; the lab and the module quiz check this.',
      'hook',
    ),
    text(
      'route',
      'В [первом модуле](' + c2Link('appdef-to-pods') + ') вы прошли путь от ApplicationDefinition к подам. Каталог начинается на шаг раньше. Пакет `cozystack.nats-application` ставит в `cozy-system` HelmRelease `nats-rd`, тот создаёт ApplicationDefinition `nats`, а cozystack-api по нему открывает вид `NATS` в `apps.cozystack.io`, который клиент видит в каталоге и заказывает. Карточка в каталоге и вид в API существуют, пока существует этот пакет:',
      'In [the first module](' + c2Link('appdef-to-pods') + ') you followed the path from an ApplicationDefinition to pods. The catalog starts one step earlier. The package `cozystack.nats-application` installs the HelmRelease `nats-rd` in `cozy-system`. That release creates the ApplicationDefinition `nats`, and from it cozystack-api serves the kind `NATS` in `apps.cozystack.io`, which customers see in the catalog and order. The catalog card and the kind in the API last as long as this package does:',
    ),
    figure('route-out', ROUTE),
    text(
      'bundles',
      'Какие пакеты создаёт платформа, решают [[cozy.bundles|списки пакетов]] `bundles.enabledPackages` и `bundles.disabledPackages` пакета платформы. Пакеты из набора варианта создаются, если их нет в `disabledPackages`. Необязательные пакеты, такие как `cozystack.vm-default-images`, создаются, только если они есть в `enabledPackages` и при этом нет в `disabledPackages`. Поэтому пакет, внесённый в оба списка, не создаётся, и выключение побеждает включение.',
      'Which packages the platform creates is decided by the [[cozy.bundles|package lists]] `bundles.enabledPackages` and `bundles.disabledPackages` of the platform package. Packages of the variant’s set are created unless they are in `disabledPackages`. Optional packages such as `cozystack.vm-default-images` are created only if they are in `enabledPackages` and not in `disabledPackages`. So a package in both lists is not created: switching off beats switching on.',
    ),
    quiz('check-bundles', 'cozy.q.c2-cat-wins'),
    text(
      'keep',
      'Для пакета, который уже установлен, выключение ничего не меняет. Каждый объект Package пакет платформы создаёт с [[cozy.keep-policy|аннотацией]] `helm.sh/resource-policy: keep`, и когда пакет пропадает из релиза платформы, Helm перестаёт управлять этим объектом Package, но не удаляет его. На платформе Cozystack 1.8.0 через четыре минуты после выключения NATS пакет, его HelmRelease `nats-rd`, ApplicationDefinition и вид в API были на месте:',
      'For a package that is already installed, switching off changes nothing. The platform package creates every Package object with the [[cozy.keep-policy|annotation]] `helm.sh/resource-policy: keep`, and when the package drops out of the release, Helm stops managing it but does not delete it. On Cozystack 1.8.0, four minutes after NATS was switched off, the package, its HelmRelease `nats-rd`, the ApplicationDefinition and the kind in the API were all in place:',
    ),
    figure('keep-out', KEEP),
    quiz('check-keep', 'cozy.q.c2-cat-keep'),
    text(
      'delete',
      'Вид пропадает из каталога, только когда объект Package удаляют вручную. Через 15\u00a0секунд после этого исчезли ApplicationDefinition и HelmRelease `nats-rd`, и `nats` перестал быть видом API. Заказанный раньше NATS при этом не удалился: его HelmRelease и поды продолжили работать, а клиент больше не может ни увидеть заказ, ни удалить его, потому что вида нет. Если вернуть пакет в каталог, вид появится примерно через минуту, и старый заказ снова станет виден под тем же именем:',
      'The kind leaves the catalog only when the Package object is deleted by hand. Fifteen seconds after that, the ApplicationDefinition and the HelmRelease `nats-rd` disappeared, and `nats` stopped being an API kind. The NATS ordered earlier was not deleted: its HelmReleases and pods kept running, while the customer can no longer see the order or delete it, because the kind is gone. If the package is put back into the catalog, the kind returns in about a minute, and the old order becomes visible again under the same name:',
    ),
    figure('gone', GONE),
    text(
      'before',
      'Отсюда порядок, в котором приложение убирают из каталога. Сначала команда находит все заказы этого вида командой `kubectl get natses.apps.cozystack.io -A` и договаривается с их владельцами, чтобы те перенесли данные и удалили заказы сами. Затем вносит пакет в `disabledPackages`, чтобы обновление релиза платформы не создало его снова. И только потом удаляет объект Package вручную.',
      'Hence the sequence in which an application is taken out of the catalog. First the team finds all orders of this kind with `kubectl get natses.apps.cozystack.io -A` and asks their owners to move their data and delete the orders themselves. Then it adds the package to `disabledPackages`, so that an upgrade of the platform release does not create it again. And only then does it delete the Package object by hand.',
    ),
    quiz('check-delete', 'cozy.q.c2-cat-orphan'),
    summary(
      'Вид приложения приходит в каталог из пакета `*-application` через HelmRelease `<вид>-rd` и ApplicationDefinition. Списки `enabledPackages` и `disabledPackages` решают, какие пакеты создаются, и выключение побеждает включение. Выключение установленного пакета ничего не убирает из-за аннотации `helm.sh/resource-policy: keep`, вид пропадает только после удаления объекта Package вручную, а заказы клиентов этого вида продолжают работать без доступа клиента. Поэтому заказы находят и закрывают до выключения.',
      'An application kind comes into the catalog from a `*-application` package through the HelmRelease `<kind>-rd` and an ApplicationDefinition. The lists `enabledPackages` and `disabledPackages` decide which packages are created, and switching off beats switching on. Switching off an installed package removes nothing because of the annotation `helm.sh/resource-policy: keep`, the kind leaves only after the Package object is deleted by hand, and customers’ orders of that kind keep running without the customer’s access. So orders are found and closed before switching off.',
    ),
  ],
};
