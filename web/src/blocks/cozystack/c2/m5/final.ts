// Module 5, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/07, 08 and 10; the adoption of a Package made by hand
// follows stand-c2-2026-12-30/02.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** stand-c2-2026-12-24/08: the HelmRelease of a machine with a partial size. */
const PARTIAL = `$ kubectl get hr -n tenant-root vm-instance-partial -o jsonpath='{.status.conditions[?(@.type=="Ready")].status} {.status.conditions[?(@.type=="Ready")].message}{"\\n"}'
False Helm install failed for release tenant-root/vm-instance-partial with chart vm-instance@0.0.0+7a8ac962c5cb: execution error at (vm-instance/templates/vm.yaml:5:21): instanceType "u1.medium" cannot be combined with a resources block that sizes the VM only in part. Sizing came from resources.memory, but not from resources.cpu, resources.sockets. resources.cpu and resources.sockets size the VM only when both are set to whole numbers. KubeVirt rejects a VirtualMachine that carries an instancetype matcher together with explicit domain cpu or memory, so either give resources.cpu, resources.sockets and resources.memory values that all size the VM, or clear resources.memory and let the instance type size it.`;

export const M5_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m5f-bug',
    kind: 'bugfind',
    prompt: bi('Вчера коллега убрал NATS из каталога, а утром, чтобы клиент снова видел свой брокер, создал Package `cozystack.nats-application` вручную. Вид NATS вернулся, но релиз `cozystack-platform` этот Package не ведёт. Найдите в значениях платформы строку, из-за которой так получилось.', 'Yesterday a colleague took NATS out of the catalog, and this morning, so that the customer sees its broker again, the colleague created the Package `cozystack.nats-application` by hand. The kind NATS is back, but the release `cozystack-platform` does not manage this Package. Find the line in the platform’s values that causes this.'),
    lang: 'yaml',
    // _helpers.tpl:9–29: a package in disabledPackages is not rendered, so a Package made by hand stays out of the
    // release; once the line goes, helm-controller v1.5.0 (Helm v4.1.1) adopts the object without metadata, with no
    // «invalid ownership metadata» error (stand-c2-2026-12-30/02-helm-adopts-hand-made-object.txt).
    code: `apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.cozystack-platform
spec:
  components:
    platform:
      values:
        bundles:
          enabledPackages:
          - cozystack.vm-default-images
          disabledPackages:
          - cozystack.nats-application`,
    bug: [13],
    why: {
      13: bi('Пока пакет есть в `disabledPackages`, чарт платформы его не создаёт, и Package, созданный вручную, остаётся вне релиза. Если убрать эту строку, релиз платформы примет Package в свой состав без ошибки, допишет на него свои метки и аннотации, и включение пакета будет храниться в значениях платформы.', 'While the package is in `disabledPackages`, the platform chart does not render it, and the Package made by hand stays outside the release. Remove this line, and the platform release adopts the Package without an error, writes its labels and annotations onto it, and the package stays switched on in the platform’s values.'),
      4: bi('Значения платформы хранятся в Package `cozystack.cozystack-platform`, и имя указано верно.', 'The platform’s values live in the Package `cozystack.cozystack-platform`, and the name is right.'),
      11: bi('Коллекция образов включена отдельно и к NATS отношения не имеет.', 'The image collection is switched on separately and has nothing to do with NATS.'),
      12: bi('Сам список выключенных пакетов нужен, ошибка в одном его элементе.', 'The list of switched-off packages itself is needed; the error is in one of its entries.'),
    },
    concepts: ['cozy.helm-adoption', 'cozy.bundles'],
  },
  mcq(
    'cozy.q.c2-m5f-partial',
    bi(`Клиент прислал вывод HelmRelease своей машины. Что ему поправить в заказе?\n\n\`\`\`\n${PARTIAL}\n\`\`\``, `A customer sent the output of their machine’s HelmRelease. What should they fix in the order?\n\n\`\`\`\n${PARTIAL}\n\`\`\``),
    options(
      [bi('Либо убрать `resources.memory` и оставить тип, либо задать `cpu`, `sockets` и `memory` и очистить `instanceType`', 'Either remove `resources.memory` and keep the type, or set `cpu`, `sockets` and `memory` and clear `instanceType`'), bi('KubeVirt не принимает машину, у которой есть и тип, и явный размер, поэтому размер задают одним из двух способов целиком.', 'KubeVirt does not accept a machine that has both a type and an explicit size, so the size comes entirely from one of the two: the type or `resources`.')],
      [bi('Попросить платформенную команду добавить на платформу тип экземпляра `u1.medium`', 'Ask the platform team to add the instance type `u1.medium` to the platform'), bi('Тип `u1.medium` на платформе есть, сообщение говорит о сочетании типа и части размера.', 'The type `u1.medium` exists on the platform; the message is about combining a type with part of a size.')],
      [bi('Ничего не менять и подождать, пока HelmRelease сам повторит установку', 'Change nothing and wait until the HelmRelease retries the install on its own'), bi('Повтор не поможет, потому что заказ отклоняет шаблон чарта.', 'A retry does not help, because the chart template rejects the order.')],
    ),
    ['cozy.cluster-instancetype'],
  ),
  {
    id: 'cozy.q.c2-m5f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые убирают NATS из каталога так, чтобы ни один заказ клиента не остался без доступа.', 'Put in order the steps that take NATS out of the catalog so that no customer is left with an order they cannot reach.'),
    steps: [
      { id: 'find', text: bi('Найти заказы командой `kubectl get natses.apps.cozystack.io -A`', 'Find the orders with `kubectl get natses.apps.cozystack.io -A`') },
      { id: 'agree', text: bi('Договориться с владельцами, чтобы они перенесли данные и удалили заказы', 'Ask the owners to move their data and delete the orders') },
      { id: 'disable', text: bi('Внести `cozystack.nats-application` в `bundles.disabledPackages`', 'Add `cozystack.nats-application` to `bundles.disabledPackages`') },
      { id: 'delete', text: bi('Удалить объект Package вручную', 'Delete the Package object by hand') },
      { id: 'check', text: bi('Проверить, что вида NATS нет в `apps.cozystack.io`', 'Check that the kind NATS is gone from `apps.cozystack.io`') },
    ],
    explain: bi('Пакет в `disabledPackages` не даёт релизу платформы создать его снова, а удаление Package убирает вид. Заказы, оставшиеся к этому моменту, продолжат работать без доступа клиента.', 'The package in `disabledPackages` keeps the platform release from creating it again, and deleting the Package removes the kind. Orders left by then keep running without the customer’s access.'),
    concepts: ['cozy.bundles', 'cozy.keep-policy'],
  },
  {
    id: 'cozy.q.c2-m5f-match',
    kind: 'match',
    prompt: bi('Сопоставьте действие с тем, что платформа Cozystack 1.8.0 показала после него.', 'Match each action with what Cozystack 1.8.0 showed after it.'),
    pairs: [
      { id: 'disable', left: bi('NATS внесли в `disabledPackages`', 'NATS added to `disabledPackages`'), right: bi('через четыре минуты всё на месте', 'everything in place four minutes later') },
      { id: 'delete', left: bi('удалили Package NATS', 'the NATS Package deleted'), right: bi('вида нет через 15\u00a0секунд, поды заказа работают', 'the kind gone within 15\u00a0seconds, the order’s pods running') },
      { id: 'type', left: bi('добавили тип `x1.medium`', 'the type `x1.medium` added'), right: bi('машина сразу ссылается на него', 'a machine refers to it at once') },
      { id: 'image', left: bi('диск из отсутствующего образа', 'a disk from a missing image'), right: bi('HelmRelease называет пакет, который нужно включить', 'the HelmRelease names the package to enable') },
    ],
    explain: bi('Каталог меняется не всегда сразу и не всегда целиком, поэтому после каждого изменения смотрят на сами объекты.', 'The catalog does not always change at once or as a whole, so after every change you look at the objects themselves.'),
    concepts: ['cozy.keep-policy', 'cozy.cluster-instancetype', 'cozy.vm-image-collection'],
  },
  {
    id: 'cozy.q.c2-m5f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая защитит Postgres `shop` клиента Nordline от удаления.', 'Complete the command that protects Nordline’s Postgres `shop` from deletion.'),
    template: 'kubectl label postgres shop -n tenant-vellum-nordline ___',
    answers: ['platform.cozystack.io/no-delete=true'],
    misconceptions: [
      { match: 'no-delete-', why: bi('Минус в конце снимает метку, а не ставит её.', 'A trailing minus removes the label instead of setting it.') },
      { match: '^\\s*apps\\.cozystack\\.io-', why: bi('С префиксом `apps.cozystack.io-` метка видна на HelmRelease, а ставят её на объект приложения без префикса.', 'With the `apps.cozystack.io-` prefix the label shows on the HelmRelease, while it is set on the application object without the prefix.') },
    ],
    explain: bi('После этого удаление базы отклонит политика `cozystack-no-delete-guardrail`, пока метку не снимут.', 'After this the policy `cozystack-no-delete-guardrail` rejects deleting the database until the label is removed.'),
    concepts: ['cozy.deletion-guardrail', 'cozy.no-delete-label'],
  },
  {
    id: 'cozy.q.c2-m5f-sizes',
    kind: 'multi',
    prompt: bi('Какие утверждения о размерах на платформе Cozystack 1.8.0 верны?', 'Which statements about sizes on the Cozystack 1.8.0 platform are true?'),
    options: [
      { id: 'u1', text: bi('тип экземпляра `u1.medium` и пресет `u1.medium` дают разный размер', 'the instance type `u1.medium` and the preset `u1.medium` give different sizes'), correct: true, why: bi('Тип даёт 1\u00a0процессор и 4\u00a0ГиБ, пресет — 2\u00a0процессора и 8\u00a0ГиБ.', 'The type gives 1\u00a0CPU and 4\u00a0GiB, the preset 2\u00a0CPUs and 8\u00a0GiB.') },
      { id: 'cluster', text: bi('свой тип экземпляра кластера виден во всех тенантах', 'a custom cluster instance type is visible in every tenant'), correct: true, why: bi('Объект VirtualMachineClusterInstancetype действует на весь кластер.', 'A VirtualMachineClusterInstancetype object holds for the whole cluster.') },
      { id: 'legacy', text: bi('старое имя пресета `small` работает как псевдоним', 'the old preset name `small` works as an alias'), correct: true, why: bi('Старые имена сохранены с прежними значениями, а миграция 39 переписывает их на новые.', 'The old names are kept with their former values, and migration 39 rewrites them to the new ones.') },
      { id: 'api', text: bi('cozystack-api отклоняет заказ машины с несуществующим типом', 'cozystack-api rejects a machine order with an unknown type'), why: bi('Заказ принимается, а отказ появляется в HelmRelease машины.', 'The order is accepted, and the refusal appears in the machine’s HelmRelease.') },
    ],
    concepts: ['cozy.instance-type', 'cozy.resources-preset', 'cozy.cluster-instancetype'],
  },
  mcq(
    'cozy.q.c2-m5f-images',
    bi('Зачем платформенная команда создаёт Package `cozystack.vm-default-images` вручную до того, как внести его в `enabledPackages`?', 'Why does the platform team create the Package `cozystack.vm-default-images` by hand before adding it to `enabledPackages`?'),
    options(
      [bi('Чтобы задать свой список образов, которого пакет платформы не передаёт', 'To set a custom image list, which the platform package cannot pass'), bi('Без этого пакет начнёт загружать все шестнадцать образов, около 320\u00a0ГиБ.', 'Without this the package starts loading all sixteen images, about 320\u00a0GiB.')],
      [bi('Без ручного Package пакет из `enabledPackages` вообще не включится на платформе', 'Without a hand-made Package, a package listed in `enabledPackages` does not switch on at all'), bi('Включится, но со списком по умолчанию.', 'It does switch on, but with the default list.')],
      [bi('Чтобы защитить образы от удаления', 'To protect the images from deletion'), bi('От удаления защищает метка `no-delete`, а не способ создания пакета.', 'Deletion is guarded by the `no-delete` label, not by how the package is created.')],
    ),
    ['cozy.helm-adoption', 'cozy.vm-image-collection'],
  ),
];

export const m5Final: Lesson = {
  id: `${BLOCK}.m5-final`,
  block: BLOCK,
  title: finalTitle(5),
  summary: bi('Тест модуля проверяет, как приложение попадает в каталог и уходит из него, как устроены размеры машин и приложений, как задать свой список образов и как защитить объект от удаления.', 'The module quiz checks how an application gets into the catalog and leaves it, how machine and application sizes work, how to set a custom image list and how to protect an object from deletion.'),
  introduces: [],
  uses: ['cozy.bundles', 'cozy.keep-policy', 'cozy.cluster-instancetype', 'cozy.helm-adoption', 'cozy.deletion-guardrail'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.platformHelpers, S.instancetypes, S.presets, S.vmDefaultImages, S.noDelete]),
  sections: [
    text(
      'recap',
      'В этом модуле вы вели каталог «Веллума». Вид приложения приходит в каталог из пакета `*-application`, списки `enabledPackages` и `disabledPackages` решают, какие пакеты создаются, а уже установленный пакет из-за аннотации `keep` уходит, только когда его объект Package удаляют вручную, поэтому заказы клиентов закрывают заранее. Размер машин задают типами экземпляров KubeVirt, а размер приложений — пресетами `cozy-lib`, и свой размер добавляют объектом VirtualMachineClusterInstancetype. Свой список образов задают через Package, созданный до включения пакета, который релиз платформы принимает в свой состав, а объект клиента защищают меткой `platform.cozystack.io/no-delete=true`.',
      'In this module you ran Vellum’s catalog. An application kind comes into the catalog from a `*-application` package, the lists `enabledPackages` and `disabledPackages` decide which packages are created, and a package already installed leaves, because of the `keep` annotation, only when its Package object is deleted by hand, so customers’ orders are closed beforehand. Machines are measured by KubeVirt instance types, applications by `cozy-lib` presets, and a custom size is added as a VirtualMachineClusterInstancetype object. A custom image list is set through a Package created before the package is switched on, which the platform release adopts, and a customer’s object is protected with the label `platform.cozystack.io/no-delete=true`.',
      'review',
    ),
    moduleQuiz(5, M5_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на каталог своей платформы. Есть ли в нём приложения, которые никто в команде не поддерживает? Сколько места занимает коллекция образов и все ли её образы нужны? Какие объекты клиентов стоило бы защитить от удаления? В следующем модуле вы настроите резервные копии, которые нужны на случай, когда защита не помогла.',
      'Before you go on, look at the catalog of your own platform. Does it hold applications nobody on the team supports? How much room does the image collection take, and are all its images needed? Which customer objects would be worth protecting from deletion? In the next module you will set up backups for the times when protection fails.',
      'review',
    ),
  ],
};
