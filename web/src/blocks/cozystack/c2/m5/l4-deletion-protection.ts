// Module 5, lesson 4 «Защита от удаления». One ValidatingAdmissionPolicy,
// cozystack-no-delete-guardrail, matching every DELETE, with a binding (Deny)
// selecting objects labelled platform.cozystack.io/no-delete=true
// (packages/core/platform/templates/deletion-protection.yaml:28–62;
// stand-c2-2026-12-24/10). Protected on a fresh platform: the namespaces
// cozy-system and tenant-root, the HelmRelease tenant-root and two CRDs,
// packages and packagesources, not all 32 cozystack.io CRDs
// (cozystack-basics/templates/tenant-root.yaml:7, :27, internal/crdinstall/install.go:92;
// 10). The label on a customer's application blocks both a server dry run and
// a real delete, shows on the application's HelmRelease as
// apps.cozystack.io-platform.cozystack.io/no-delete=true, and removing it lets
// the delete through (10). No separate protection field for applications in
// 1.8.0 (10).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c2Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const GUARD_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-guard-default',
    kind: 'multi',
    prompt: bi('Что на свежей платформе Cozystack 1.8.0 защищено меткой `platform.cozystack.io/no-delete=true`?', 'What carries the label `platform.cozystack.io/no-delete=true` on a fresh Cozystack 1.8.0 platform?'),
    options: [
      { id: 'ns', text: bi('пространства имён `cozy-system` и `tenant-root`', 'the namespaces `cozy-system` and `tenant-root`'), correct: true, why: bi('Метку на них ставит платформа при установке.', 'The platform puts the label on them at install time.') },
      { id: 'hr', text: bi('HelmRelease `tenant-root`', 'the HelmRelease `tenant-root`'), correct: true, why: bi('Удаление этого HelmRelease удалило бы корневой тенант со всеми потомками, поэтому он защищён.', 'Deleting this HelmRelease would delete the root tenant with all its descendants, so it is protected.') },
      { id: 'crd', text: bi('CRD `packages.cozystack.io` и `packagesources.cozystack.io`', 'the CRDs `packages.cozystack.io` and `packagesources.cozystack.io`'), correct: true, why: bi('Эти два CRD ставит сам оператор Cozystack, и он же ставит на них метку.', 'The Cozystack operator installs these two CRDs itself and puts the label on them.') },
      { id: 'all-crd', text: bi('все 32\u00a0CRD группы `cozystack.io`', 'all 32\u00a0CRDs of the `cozystack.io` group'), why: bi('На остальных тридцати CRD метки нет: на платформе Cozystack 1.8.0 их было 32, а с меткой два.', 'The other thirty CRDs carry no label: Cozystack 1.8.0 had 32 of them, two with the label.') },
      { id: 'apps', text: bi('приложения клиентов', 'customers’ applications'), why: bi('Приложения защищают вручную, ставя ту же метку на объект приложения.', 'Applications are protected by hand, by putting the same label on the application object.') },
    ],
    concepts: ['cozy.deletion-guardrail'],
  },
  mcq(
    'cozy.q.c2-guard-app',
    bi('Платформенная команда поставила метку `platform.cozystack.io/no-delete=true` на Postgres `shop` клиента Nordline. Администратор Nordline отправляет `kubectl delete postgres shop`. Что произойдёт?', 'The platform team put the label `platform.cozystack.io/no-delete=true` on Nordline’s Postgres `shop`. Nordline’s administrator sends `kubectl delete postgres shop`. What happens?'),
    options(
      [bi('Удаление будет отклонено с подсказкой, как снять метку', 'The deletion is rejected with a hint on how to remove the label'), bi('Политика действует на любые объекты, включая приложения, и отклоняет и пробный, и настоящий запрос. Через API приложений удалить базу можно, только сняв метку, а снять её администратор Nordline может сам.', 'The policy applies to any object, applications included, and rejects both a dry run and a real request. Through the applications API the database can be deleted only after removing the label, and Nordline’s administrator can remove it themselves.')],
      [bi('Удаление пройдёт, потому что политика защищает только объекты платформы', 'The deletion goes through, because the policy protects only platform objects'), bi('Политика выбирает объекты по метке, а не по владельцу. На платформе Cozystack 1.8.0 так не удалился диск клиента.', 'The policy selects objects by the label, not by owner. On Cozystack 1.8.0 the policy refused to delete a customer’s disk that had the label.')],
      [bi('Отклонён будет только пробный запрос `--dry-run=server`', 'Only the `--dry-run=server` request is rejected'), bi('Настоящее удаление политика отклоняет точно так же, как пробное.', 'The policy rejects a real deletion exactly as it rejects a dry run.')],
    ),
    ['cozy.deletion-guardrail', 'cozy.no-delete-label'],
  ),
];

/** stand-c2-2026-12-24/10: the policy and its binding. */
const POLICY = `$ kubectl get validatingadmissionpolicy cozystack-no-delete-guardrail -o jsonpath='{.spec.matchConstraints}{"\\n"}{.spec.validations}{"\\n"}'
{"matchPolicy":"Equivalent","namespaceSelector":{},"objectSelector":{},"resourceRules":[{"apiGroups":["*"],"apiVersions":["*"],"operations":["DELETE"],"resources":["*/*"],"scope":"*"}]}
[{"expression":"false","message":"Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label \\u003ckind\\u003e \\u003cname\\u003e --namespace \\u003cns\\u003e platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)"}]

$ kubectl get validatingadmissionpolicybinding -o custom-columns=NAME:.metadata.name,POLICY:.spec.policyName,ACTIONS:.spec.validationActions,SELECTOR:.spec.matchResources.objectSelector.matchLabels | grep -i no-delete
cozystack-no-delete-guardrail                   cozystack-no-delete-guardrail                   [Deny]    map[platform.cozystack.io/no-delete:true]

$ kubectl get ns -l platform.cozystack.io/no-delete=true
NAME          STATUS   AGE
cozy-system   Active   40m
tenant-root   Active   18m

$ kubectl get hr -A -l platform.cozystack.io/no-delete=true
NAMESPACE     NAME          AGE   READY   STATUS
tenant-root   tenant-root   18m   True    Helm install succeeded for release tenant-root/tenant-root.v1 with chart tenant@0.0.0+9aa47a033229

$ kubectl get crd -l platform.cozystack.io/no-delete=true --no-headers | wc -l
2

$ kubectl get crd --no-headers | grep -c cozystack.io
32`;

/** stand-c2-2026-12-24/10: the label on a customer's disk, a real delete, then the label removed. */
const APP = `$ kubectl label vmdisk -n tenant-root blank platform.cozystack.io/no-delete=true
vmdisk.apps.cozystack.io/blank labeled

$ kubectl get hr -n tenant-root vm-disk-blank --show-labels | tr ',' '\\n' | grep -i no-delete
vm-disk-blank   5m35s   Unknown   Running 'upgrade' action with timeout of 10m0s   apps.cozystack.io-platform.cozystack.io/no-delete=true

$ kubectl delete vmdisk -n tenant-root blank --wait=false
The vmdisks "blank" is invalid: : ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)
[exit code 1]

$ kubectl label vmdisk -n tenant-root blank platform.cozystack.io/no-delete-
vmdisk.apps.cozystack.io/blank unlabeled

$ kubectl delete vmdisk -n tenant-root blank --wait=false
vmdisk.apps.cozystack.io "blank" deleted from tenant-root namespace`;

export const deletionProtection: Lesson = {
  id: `${BLOCK}.deletion-protection`,
  block: BLOCK,
  title: bi('Как платформа защищает объекты от удаления и как защитить объект клиента', 'Deletion protection, and how to protect a customer’s object'),
  summary: bi(
    'Защиту от удаления в Cozystack 1.8.0 даёт одна политика `cozystack-no-delete-guardrail`, которая отклоняет удаление любого объекта с меткой `platform.cozystack.io/no-delete=true`. По умолчанию метка стоит на корневых пространствах имён, HelmRelease `tenant-root`, двух CRD и других объектах самой платформы, а приложение клиента защищают той же меткой на объекте приложения.',
    'Deletion protection in Cozystack 1.8.0 comes from one policy, `cozystack-no-delete-guardrail`, which rejects deleting any object labeled `platform.cozystack.io/no-delete=true`. By default the label is carried by the root namespaces, the HelmRelease `tenant-root`, two CRDs and other objects of the platform itself, and a customer’s application is protected with the same label on the application object.',
  ),
  introduces: ['cozy.deletion-guardrail'],
  uses: ['cozy.no-delete-label', 'cozy.root-tenant', 'cozy.application', 'cozy.package'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.noDelete, S.vap]),
  sections: [
    text(
      'hook',
      'После истории с удалённой базой Nordline просит защитить его основную базу `shop` от удаления, а руководитель платформенной команды спрашивает, что на платформе защищено и без просьб. Ответ на оба вопроса даёт одна политика допуска.',
      'After the incident with the deleted database, Nordline asks the platform team to protect its main database `shop` from deletion, and the head of the platform team asks what on the platform is protected without anyone asking. One admission policy answers both questions.',
      'hook',
    ),
    text(
      'policy',
      'В [уроке об отключении клиента](' + c2Link('offboarding') + ') метка `platform.cozystack.io/no-delete=true` мешала удалить базу клиента. За ней стоит [[cozy.deletion-guardrail|политика защиты от удаления]], [[deep.vap|ValidatingAdmissionPolicy]] `cozystack-no-delete-guardrail`. Она проверяет любое удаление любого объекта, а её привязка с действием Deny выбирает только объекты с этой меткой. На свежей платформе метка стоит на пространствах имён `cozy-system` и `tenant-root`, на HelmRelease `tenant-root` и на двух CRD, которые ставит сам оператор Cozystack, `packages.cozystack.io` и `packagesources.cozystack.io`. На остальных тридцати CRD группы `cozystack.io` метки нет. Кроме того, по шаблонам платформы она стоит на ConfigMap `cozy-system/cozystack-version`, на источнике Flux `cozy-system/cozystack-packages`, на самой политике и её привязке, на трёх ClusterIssuer cert-manager и на LinstorCluster `linstorcluster`. В выводе ниже проверены только пространства имён, HelmRelease и CRD:',
      'In [the lesson on offboarding](' + c2Link('offboarding') + ') the label `platform.cozystack.io/no-delete=true` stood in the way of deleting the customer’s database. Behind it is the [[cozy.deletion-guardrail|deletion guardrail]], the [[deep.vap|ValidatingAdmissionPolicy]] `cozystack-no-delete-guardrail`. It checks every deletion of every object, while its binding with the Deny action selects only objects with this label. On a fresh platform the label is carried by the namespaces `cozy-system` and `tenant-root`, the HelmRelease `tenant-root` and two CRDs that the Cozystack operator installs itself, `packages.cozystack.io` and `packagesources.cozystack.io`. The other thirty CRDs of the `cozystack.io` group carry no label. The platform’s templates also put the label on the ConfigMap `cozy-system/cozystack-version`, the Flux source `cozy-system/cozystack-packages`, the policy itself and its binding, three cert-manager ClusterIssuers and the LinstorCluster `linstorcluster`. The output below checks only namespaces, HelmReleases and CRDs:',
    ),
    figure('policy-out', POLICY),
    quiz('check-default', 'cozy.q.c2-guard-default'),
    text(
      'app',
      'Отдельного флага защиты для приложений в 1.8.0 нет, но та же метка работает на объекте приложения. Платформенная команда ставит её на Postgres или диск клиента, и удаление отклоняется и пробным запросом `--dry-run=server`, и настоящим. На HelmRelease приложения метка видна как `apps.cozystack.io-platform.cozystack.io/no-delete=true`, потому что метки приложения переходят в HelmRelease с префиксом. Привязка политики выбирает объекты по точному ключу метки и HelmRelease с префиксом не видит, поэтому прямое удаление HelmRelease приложения политика не остановит. И сама метка защищает от случайного удаления, а не от человека с правами: роли тенанта дают его администратору все действия над приложениями, и он может снять её сам. Сообщение об отказе само называет команду, которая снимает метку, и после неё удаление проходит:',
      'There is no separate protection flag for applications in 1.8.0, but the same label works on the application object. The platform team puts it on a customer’s Postgres or disk, and the deletion is rejected both as a `--dry-run=server` request and as a real one. On the application’s HelmRelease the label shows as `apps.cozystack.io-platform.cozystack.io/no-delete=true`, because an application’s labels pass to the HelmRelease with a prefix. The policy’s binding selects objects by the exact label key and does not see the HelmRelease with the prefix, so the policy does not stop a direct deletion of the application’s HelmRelease. And the label itself guards against accidental deletion, not against someone who has the permissions: the tenant roles give the customer’s administrator every action on applications, and they can remove it themselves. The refusal message names the command that removes the label, and once you run it the deletion goes through:',
    ),
    figure('app-out', APP),
    quiz('check-app', 'cozy.q.c2-guard-app'),
    summary(
      'Политика `cozystack-no-delete-guardrail` отклоняет удаление любого объекта с меткой `platform.cozystack.io/no-delete=true`, и пробное, и настоящее. По умолчанию метка стоит среди прочего на пространствах имён `cozy-system` и `tenant-root`, на HelmRelease `tenant-root` и на CRD `packages` и `packagesources`. Приложение клиента защищают той же меткой на объекте приложения, и через API приложений удалить его можно, только сняв метку командой из сообщения об отказе. Метка защищает от случайного удаления, а не от человека с правами: администратор клиента может снять её сам.',
      'The policy `cozystack-no-delete-guardrail` rejects deleting any object labeled `platform.cozystack.io/no-delete=true`, both a dry run and a real deletion. By default the label is carried, among others, by the namespaces `cozy-system` and `tenant-root`, the HelmRelease `tenant-root` and the CRDs `packages` and `packagesources`. A customer’s application is protected with the same label on the application object, and through the applications API it can be deleted only after removing the label with the command from the refusal message. The label guards against accidental deletion, not against someone who has the permissions: the customer’s administrator can remove it themselves.',
    ),
  ],
};
