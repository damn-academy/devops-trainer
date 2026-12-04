// Tasks of lesson 6 «Пускать только подписанное» (deep.image-policy). There is
// no API server in the tab, so the learner plays it: /lab/m10/review-web.json
// is an AdmissionReview that kube-apiserver 1.37.3 sent to a webhook for
// `kubectl run web --image=registry.lab/shop/web:1.4` (managedFields omitted),
// and lab-gate on https://gate.lab answers it the way Kyverno's verifyImages
// or Sigstore's policy-controller would: it resolves the tag, runs `cosign
// verify` with every key in /etc/lab-gate/keys and pins the image to the
// checked digest with a JSONPatch. The same lab-gate answered the real
// apiserver in module-10/real/apiserver-1.37.3.txt.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, has, type DeepGoal } from '../lab';
import { OFFLINE_SIGN, PASSWORD_NOTE, PT, ociMachine, sigLines, sigTypes } from './machine';

const P = 'gate';
const mine13 = (f: Facts) => sigTypes(f, P, 'mine');
export const REVIEW = '/lab/m10/review-web.json';
export const GATE_URL = 'https://gate.lab/validate';

export const POLICY_TASKS: DeepGoal[] = [
  {
    id: 'send',
    prompt: bi(
      `Сыграйте API-сервер: отправьте вебхуку \`${GATE_URL}\` запрос AdmissionReview из файла \`${REVIEW}\` методом POST и посмотрите ответ.`,
      `Play the API server: send the AdmissionReview request from the file \`${REVIEW}\` to the webhook \`${GATE_URL}\` with POST and look at the answer.`,
    ),
    concepts: ['deep.image-policy'],
    reads: [P],
    term: true,
    check: { when: (f) => has(f, P, 'up') && anyOut(f, /"allowed":\s*true/) && anyOut(f, /"patchType":\s*"JSONPatch"/) },
    hints: { H2: bi(`\`curl -s --data @${REVIEW} ${GATE_URL} | jq .\``, `\`curl -s --data @${REVIEW} ${GATE_URL} | jq .\``) },
  },
  {
    id: 'patch',
    prompt: bi(
      'Ответ разрешает под и несёт правку в поле `patch`, закодированную base64. Раскодируйте её и посмотрите, что вебхук меняет в поде.',
      'The answer allows the pod and carries a change in the `patch` field, base64-encoded. Decode it and see what the webhook changes in the pod.',
    ),
    concepts: ['deep.image-policy', 'deep.digest'],
    reads: [P],
    term: true,
    check: { when: (f) => anyOut(f, /"op":\s*"replace"/) && anyOut(f, /\/spec\/containers\/0\/image/) && anyOut(f, /registry\.lab\/shop\/web:1\.4@sha256:[0-9a-f]{64}/) },
    explain: bi(
      'Вебхук проверил подпись того дайджеста, на который тег указывал в момент проверки, и вписал этот дайджест в под. Без этой правки под ушёл бы на узел с тегом, и узел мог бы скачать уже другую, непроверенную сборку: между проверкой и скачиванием проходят секунды или часы, а тег может переехать в любой момент.',
      'The webhook verified the signature of the digest the tag pointed at during the check and wrote that digest into the pod. Without this change the pod would reach the node with the tag, and the node could pull another, unchecked build: seconds or hours pass between the check and the pull, and the tag may move at any moment.',
    ),
  },
  {
    id: 'deny',
    prompt: bi(
      `Сделайте из \`${REVIEW}\` запрос о поде с образом \`registry.lab/shop/web:1.3\`, сохраните его в \`/root/review-1.3.json\` и отправьте вебхуку.`,
      `Make a request about a pod with the image \`registry.lab/shop/web:1.3\` out of \`${REVIEW}\`, save it as \`/root/review-1.3.json\` and send it to the webhook.`,
    ),
    concepts: ['deep.image-policy'],
    reads: [P],
    term: true,
    check: { when: (f) => anyOut(f, /"allowed":\s*false/) && anyOut(f, /shop\/web:1\.3 \(sha256:[0-9a-f]{64}\): no signature made with a trusted key/) },
    hints: { H2: bi(`\`jq '.request.object.spec.containers[0].image = "registry.lab/shop/web:1.3"' ${REVIEW} > /root/review-1.3.json\`, затем \`curl -s --data @/root/review-1.3.json ${GATE_URL} | jq .\``, `\`jq '.request.object.spec.containers[0].image = "registry.lab/shop/web:1.3"' ${REVIEW} > /root/review-1.3.json\`, then \`curl -s --data @/root/review-1.3.json ${GATE_URL} | jq .\``) },
  },
  {
    id: 'admit',
    prompt: bi(
      `Команде нужно выкатить \`1.3\`, а CI её не подписывал. Сделайте так, чтобы вебхук пустил \`1.3\`, не трогая ключ CI: подпишите образ своим ключом \`/root/cosign.key\` и добавьте свой открытый ключ к доверенным ключам вебхука в \`/etc/lab-gate/keys\`. Отправьте запрос о \`1.3\` ещё раз. ${PASSWORD_NOTE.ru}`,
      `The team needs to roll out \`1.3\`, and CI did not sign it. Make the webhook admit \`1.3\` without touching the CI key: sign the image with your key \`/root/cosign.key\` and add your public key to the webhook’s trusted keys in \`/etc/lab-gate/keys\`. Send the request about \`1.3\` again. ${PASSWORD_NOTE.en}`,
    ),
    concepts: ['deep.image-policy', 'deep.cosign'],
    reads: [P],
    term: true,
    check: {
      // The gate's own log: it admitted a pod with 1.3 and pinned it to a digest.
      when: (f) => mine13(f).includes(PT.sign) && has(f, P, 'trusted') && has(f, P, 'admitted13'),
      fail: [
        { if: (f) => !mine13(f).includes(PT.sign), say: bi(`Образ \`1.3\` ещё не подписан вашим ключом. Подпись без журнала прозрачности — с флагами \`${OFFLINE_SIGN}\`.`, `The image \`1.3\` is not signed with your key yet. Sign without a transparency log, with the flags \`${OFFLINE_SIGN}\`.`) },
        { if: (f) => mine13(f).includes(PT.sign) && has(f, P, 'trusted'), say: bi('Подпись и ключ на месте. Отправьте запрос о `1.3` вебхуку ещё раз.', 'The signature and the key are in place. Send the request about `1.3` to the webhook again.') },
        { if: (f) => !has(f, P, 'trusted'), say: bi('Вебхук пока доверяет только ключу CI: положите копию `/root/cosign.pub` в `/etc/lab-gate/keys` с расширением `.pub`.', 'The webhook still trusts only the CI key: put a copy of `/root/cosign.pub` into `/etc/lab-gate/keys` with the `.pub` extension.') },
      ],
    },
    explain: bi(
      'Список доверенных ключей и есть политика: кто может выпустить образ в этот кластер. В Kyverno он записан в правиле `verifyImages`, в policy-controller — в объекте `ClusterImagePolicy`, и меняют его так же, как любой другой объект кластера, через ревью и с правами на запись в эти объекты.',
      'The list of trusted keys is the policy: who may release an image into this cluster. In Kyverno it is written in a `verifyImages` rule, in policy-controller in a `ClusterImagePolicy` object, and it is changed like any other cluster object, through review and with the right to write these objects.',
    ),
  },
];

export const POLICY_LAB = deepLab({
  id: 'image-policy',
  machines: [ociMachine(['web', 'signed', 'keys', 'gate'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        "pgrep -f 'socat.*gate.lab' >/dev/null && echo @up",
        'for k in /etc/lab-gate/keys/*.pub; do [ -s "$k" ] && cmp -s "$k" /root/cosign.pub && echo @trusted; done; true',
        "grep -q '^allow .*registry.lab/shop/web:1.3@sha256' /var/log/lab-gate.log 2>/dev/null && echo @admitted13",
        sigLines('mine', 'shop/web', '$(cat /run/lab-oci/orig-1.3 2>/dev/null)', ['/root/cosign.pub']),
      ].join('\n'),
    },
  ],
  tasks: POLICY_TASKS,
});
