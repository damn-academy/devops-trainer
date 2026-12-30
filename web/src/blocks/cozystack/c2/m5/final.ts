// Module 5, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/07, 08 and 10.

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
    prompt: bi('Этот Package инженер создал заранее, чтобы платформа загрузила один образ Alpine, а затем внёс пакет в `enabledPackages`. Helm отказался обновлять релиз платформы, потому что счёл этот Package чужим объектом. Найдите строку с ошибкой.', 'An engineer created this Package beforehand so that the platform loads one Alpine image, and then added the package to `enabledPackages`. The platform release upgrade refused because of a foreign object. Find the line with the error.'),
    lang: 'yaml',
    // Helm 3.20.1 checkOwnership (engine helm.ts ownershipConflict): «key "meta.helm.sh/release-namespace" must equal "cozy-system": current value is "default"»; the platform release lives in cozy-system (golden 08).
    code: `apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.vm-default-images
  labels: {app.kubernetes.io/managed-by: Helm}
  annotations:
    meta.helm.sh/release-name: cozystack-platform
    meta.helm.sh/release-namespace: default
    helm.sh/resource-policy: keep
spec:
  variant: default`,
    bug: [8],
    why: {
      8: bi('Релиз платформы `cozystack-platform` установлен в пространство имён `cozy-system`, и Helm принимает объект, только если аннотация называет пространство имён этого релиза, поэтому здесь нужно `meta.helm.sh/release-namespace: cozy-system`.', 'The platform release `cozystack-platform` is installed in the namespace `cozy-system`, and Helm adopts an object only if the annotation names the namespace of this release: `meta.helm.sh/release-namespace: cozy-system` is needed here.'),
      5: bi('Метка `managed-by: Helm` здесь нужна, и она на месте.', 'The label `managed-by: Helm` is needed here, and it is in place.'),
      7: bi('Имя релиза платформы указано верно.', 'The platform release name is right.'),
      9: bi('Аннотация `keep` стоит на всех Package платформы и принятию не мешает.', 'The `keep` annotation sits on every platform Package and does not get in the way of adoption.'),
    },
    concepts: ['cozy.helm-adoption'],
  },
  mcq(
    'cozy.q.c2-m5f-partial',
    bi(`Клиент прислал вывод HelmRelease своей машины. Что ему поправить в заказе?\n\n\`\`\`\n${PARTIAL}\n\`\`\``, `A customer sent the output of their machine’s HelmRelease. What should they fix in the order?\n\n\`\`\`\n${PARTIAL}\n\`\`\``),
    options(
      [bi('Либо убрать `resources.memory` и оставить тип, либо задать `cpu`, `sockets` и `memory` и очистить `instanceType`', 'Either remove `resources.memory` and keep the type, or set `cpu`, `sockets` and `memory` and clear `instanceType`'), bi('KubeVirt не принимает машину, у которой есть и тип, и явный размер, поэтому размер задают одним из двух способов целиком.', 'KubeVirt does not accept a machine that has both a type and an explicit size, so the size is given whole in one of the two ways.')],
      [bi('Попросить платформенную команду добавить на платформу тип экземпляра `u1.medium`', 'Ask the platform team to add the instance type `u1.medium` to the platform'), bi('Тип `u1.medium` на платформе есть, сообщение говорит о сочетании типа и части размера.', 'The type `u1.medium` exists on the platform; the message is about combining a type with part of a size.')],
      [bi('Ничего не менять и подождать, пока HelmRelease сам повторит установку', 'Change nothing and wait until the HelmRelease retries the install on its own schedule'), bi('Повтор не поможет, потому что заказ отклоняет шаблон чарта.', 'A retry does not help, because the chart template rejects the order.')],
    ),
    ['cozy.cluster-instancetype'],
  ),
  {
    id: 'cozy.q.c2-m5f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые убирают NATS из каталога так, чтобы ни один заказ клиента не остался без доступа.', 'Put in order how to take NATS out of the catalog without leaving customers with orders they cannot reach.'),
    steps: [
      { id: 'find', text: bi('Найти заказы командой `kubectl get natses.apps.cozystack.io -A`', 'Find the orders with `kubectl get natses.apps.cozystack.io -A`') },
      { id: 'agree', text: bi('Договориться с владельцами, чтобы они перенесли данные и удалили заказы', 'Agree with the owners that they move their data and delete the orders') },
      { id: 'disable', text: bi('Внести `cozystack.nats-application` в `bundles.disabledPackages`', 'Add `cozystack.nats-application` to `bundles.disabledPackages`') },
      { id: 'delete', text: bi('Удалить объект Package руками', 'Delete the Package object by hand') },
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
      { id: 'u1', text: bi('тип экземпляра `u1.medium` и пресет `u1.medium` дают разный размер', 'the instance type `u1.medium` and the preset `u1.medium` give different sizes'), correct: true, why: bi('Тип даёт 1\u00a0процессор и 4\u00a0ГиБ, пресет 2\u00a0процессора и 8\u00a0ГиБ.', 'The type gives 1\u00a0CPU and 4\u00a0GiB, the preset 2\u00a0CPUs and 8\u00a0GiB.') },
      { id: 'cluster', text: bi('свой тип экземпляра кластера виден во всех тенантах', 'a cluster instance type of your own is visible in every tenant'), correct: true, why: bi('Объект VirtualMachineClusterInstancetype действует на весь кластер.', 'A VirtualMachineClusterInstancetype object holds for the whole cluster.') },
      { id: 'legacy', text: bi('старое имя пресета `small` работает как псевдоним', 'the old preset name `small` works as an alias'), correct: true, why: bi('Старые имена сохранены с прежними значениями, а миграция 39 переписывает их на новые.', 'The old names are kept with their former values, and migration 39 rewrites them to the new ones.') },
      { id: 'api', text: bi('cozystack-api отклоняет заказ машины с несуществующим типом', 'cozystack-api rejects a machine order with an unknown type'), why: bi('Заказ принимается, а отказ появляется в HelmRelease машины.', 'The order is accepted, and the refusal appears in the machine’s HelmRelease.') },
    ],
    concepts: ['cozy.instance-type', 'cozy.resources-preset', 'cozy.cluster-instancetype'],
  },
  mcq(
    'cozy.q.c2-m5f-images',
    bi('Зачем платформенная команда создаёт Package `cozystack.vm-default-images` руками до того, как внести его в `enabledPackages`?', 'Why does the platform team create the Package `cozystack.vm-default-images` by hand before adding it to `enabledPackages`?'),
    options(
      [bi('Чтобы задать свой список образов, которого пакет платформы не передаёт', 'To set a list of images of its own, which the platform package does not pass'), bi('Без этого пакет начнёт загружать все шестнадцать образов, около 320\u00a0ГиБ.', 'Without this the package starts loading all sixteen images, about 320\u00a0GiB.')],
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
  summary: bi('Тест модуля проверяет, как приложение попадает в каталог и уходит из него, как устроены размеры машин и приложений, как задать свой список образов и как защитить объект от удаления.', 'The module quiz checks how an application gets into the catalog and leaves it, how machine and application sizes work, how to set a list of images of your own and how to protect an object from deletion.'),
  introduces: [],
  uses: ['cozy.bundles', 'cozy.keep-policy', 'cozy.cluster-instancetype', 'cozy.helm-adoption', 'cozy.deletion-guardrail'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.platformHelpers, S.instancetypes, S.presets, S.vmDefaultImages, S.noDelete]),
  sections: [
    text(
      'recap',
      'В этом модуле вы вели каталог «Веллума». Вид приложения приходит в каталог из пакета `*-application`, списки `enabledPackages` и `disabledPackages` решают, какие пакеты создаются, а уже установленный пакет из-за аннотации `keep` уходит, только когда его объект Package удаляют руками, поэтому заказы клиентов закрывают заранее. Размер машин задают типами экземпляров KubeVirt, а размер приложений — пресетами `cozy-lib`, и свой размер добавляют объектом VirtualMachineClusterInstancetype. Свой список образов задают через Package, созданный заранее с метаданными релиза платформы, а объект клиента защищают меткой `platform.cozystack.io/no-delete=true`.',
      'In this module you ran Vellum’s catalog. An application kind comes into the catalog from a `*-application` package, the lists `enabledPackages` and `disabledPackages` decide which packages are created, and a package already installed leaves, because of the `keep` annotation, only when its Package object is deleted by hand, so customers’ orders are closed beforehand. Machines are measured by KubeVirt instance types, applications by `cozy-lib` presets, and a size of your own is added as a VirtualMachineClusterInstancetype object. A list of images of your own is set through a Package created beforehand with the platform release’s metadata, and a customer’s object is protected with the label `platform.cozystack.io/no-delete=true`.',
      'review',
    ),
    moduleQuiz(5, M5_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на каталог своей платформы. Есть ли в нём приложения, которые никто в команде не поддерживает? Сколько места занимает коллекция образов и все ли её образы нужны? Какие объекты клиентов стоило бы защитить от удаления? В следующем модуле вы настроите резервные копии, которые нужны на случай, когда защита не помогла.',
      'Before you go on, look at the catalog of your own platform. Does it hold applications nobody on the team supports? How much room does the image collection take, and are all its images needed? Which customer objects would be worth protecting from deletion? In the next module you will set up backups, which are needed for the case when protection did not help.',
      'review',
    ),
  ],
};
