// Lesson 6 «Пускать только подписанное: политика допуска образов»
// (deep.image-policy). Portions: where the check must happen (admission);
// the cheap first line, a ValidatingAdmissionPolicy that wants our registry
// and a digest, tried on the real kube-apiserver 1.37 in the tab (kube.wasm,
// or the kube-lite simulator, which matches its recorded answers); the signature
// check needs a webhook, played here by lab-gate; the learner sends the
// recorded AdmissionReview, decodes the pinning patch, gets a denial and
// makes the gate trust a second key; then Kyverno and policy-controller as
// they are written on a real cluster, and the traps (failurePolicy, the
// Deployment that is created while its pods are refused). The webhook's lab
// machine has no API server, so the answers of an API server calling lab-gate
// are recorded output.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { figure, mcq, more, options, quiz, step, text } from '../shared';
import { M, src } from './sources';
import { POLICY_LAB } from './tasks-policy';
import { cluster, obj, step as kstep } from '../m07/shared';
import { FILES, VAP_YAML } from './files';

export const POLICY_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m10-vap-enough',
    bi('Почему для проверки подписи образа не хватает ValidatingAdmissionPolicy?', 'Why is a ValidatingAdmissionPolicy not enough to check an image signature?'),
    options(
      bi('Выражение CEL видит только сам запрос, а за подписью нужно сходить в реестр и проверить её криптографически.', 'A CEL expression sees only the request itself, while the signature has to be fetched from the registry and checked cryptographically.'),
      [bi('ValidatingAdmissionPolicy не умеет работать с подами.', 'A ValidatingAdmissionPolicy cannot work with pods.'), bi('Поды она проверяет, как и любые объекты. Ей недоступно другое: сеть и данные вне запроса.', 'It checks pods like any objects. What it lacks is the network and data outside the request.')],
      [bi('ValidatingAdmissionPolicy срабатывает уже после того, как под запущен.', 'A ValidatingAdmissionPolicy fires after the pod has started.'), bi('Она срабатывает при записи объекта, до того как он попадёт в etcd и на узел.', 'It fires when the object is written, before it reaches etcd and the node.')],
    ),
    ['deep.image-policy'],
  ),
  mcq(
    'deep.q.m10-deployment',
    bi('С включённой политикой подписи `kubectl create deployment api --image=registry.lab/shop/web:1.3` (образ не подписан) ответил `deployment.apps/api created`. Что будет дальше?', 'With the signature policy on, `kubectl create deployment api --image=registry.lab/shop/web:1.3` (the image is unsigned) answered `deployment.apps/api created`. What happens next?'),
    options(
      bi('Поды не появятся: контроллер ReplicaSet получит отказ при создании каждого пода, и причину покажут события ReplicaSet.', 'No pods appear: the ReplicaSet controller is refused on every pod it creates, and the ReplicaSet’s events show the reason.'),
      [bi('Поды запустятся: проверка уже пропустила Deployment.', 'The pods start: the check has already let the Deployment through.'), bi('Политика в этом примере проверяет только поды, а Deployment — другой объект. Каждый под, который создаст контроллер, пройдёт через ту же проверку и получит отказ.', 'The policy in this example checks only pods, and a Deployment is another object. Every pod the controller creates goes through the same check and is refused.')],
    ),
    ['deep.image-policy'],
  ),
];




/** The digest of shop/web:1.4 in the step; the API server does not look it up, the policy reads only the text. */
export const WEB14 = 'registry.lab/shop/web:1.4@sha256:22bc60ca54a319176d4818fe8dd2454fd0d32fe085fac9ee6f7755f2d27d44fb';
const DENIED = /ValidatingAdmissionPolicy 'images-by-digest' with binding 'images-by-digest-shop' denied request: images must come from registry\.lab and be pinned by a digest/;

const VAP_STEP = kstep(
  'try-vap',
  cluster({ namespaces: ['shop'], files: { 'images-by-digest.yaml': FILES['images-by-digest.yaml'] } }),
  [
    {
      id: 'vap-apply',
      prompt: bi('Примените политику и её привязку к пространству имён `shop` из файла `images-by-digest.yaml`.', 'Apply the policy and its binding to the namespace `shop` from the file `images-by-digest.yaml`.'),
      check: { when: (f) => !!obj(f, 'ValidatingAdmissionPolicy', 'images-by-digest') && !!obj(f, 'ValidatingAdmissionPolicyBinding', 'images-by-digest-shop') },
      concepts: ['deep.image-policy'],
    },
    {
      id: 'vap-deny',
      prompt: bi(
        'Попробуйте создать в `shop` под `web` из образа `registry.lab/shop/web:1.4`, названного тегом, и прочитайте ответ API-сервера.',
        'Try to create the pod `web` in `shop` from the image `registry.lab/shop/web:1.4`, named by its tag, and read the API server’s answer.',
      ),
      check: { when: (f) => !obj(f, 'Pod', 'web', 'shop'), stdout: DENIED },
      concepts: ['deep.image-policy', 'deep.digest'],
    },
    {
      id: 'vap-pinned',
      prompt: bi(
        `Проверьте, пропустит ли политика тот же образ, названный дайджестом: \`${WEB14}\`. Чтобы узел не пытался скачать образ из реестра, которого в этом кластере нет, спросите API-сервер без создания пода, с флагом \`--dry-run=server\`.`,
        `Check whether the policy admits the same image named by its digest: \`${WEB14}\`. So that the node does not try to pull the image from a registry this cluster lacks, ask the API server without creating the pod, with the flag \`--dry-run=server\`.`,
      ),
      check: { when: () => true, stdout: /pod\/\S+ created \(server dry run\)/ },
      concepts: ['deep.image-policy', 'deep.digest'],
    },
  ],
  bi(
    'Это настоящий API-сервер Kubernetes 1.37 в браузере (или его модель, если браузер его не тянет). Реестра `registry.lab` в этом кластере нет, и он не нужен: политика читает только текст ссылки на образ.',
    'This is a real Kubernetes 1.37 API server in the browser (or its model, if the browser cannot run it). This cluster has no registry `registry.lab`, and it does not need one: the policy reads only the text of the image reference.',
  ),
);

// Recorded from kube-apiserver 1.37.3 with lab-gate as a MutatingWebhookConfiguration in front of the policy.
const GATE_OUT = `$ kubectl -n shop run web --image=registry.lab/shop/web:1.4
pod/web created
$ kubectl -n shop get pod web -o jsonpath='{.spec.containers[0].image}'
registry.lab/shop/web:1.4@sha256:1a502dcd…c307652

$ kubectl -n shop run old --image=registry.lab/shop/web:1.3
Error from server: admission webhook "images.gate.lab" denied the request: image registry.lab/shop/web:1.3 (sha256:88ee1842…450d66): no signature made with a trusted key

$ kubectl -n shop create deployment api --image=registry.lab/shop/web:1.3
deployment.apps/api created

$ kubectl -n shop run web3 --image=registry.lab/shop/web:1.4@sha256:1a502dcd…c307652     # the webhook is down
Error from server (InternalError): Internal error occurred: failed calling webhook "images.gate.lab": failed to call webhook: Post "https://gate.lab/validate?timeout=15s": dial tcp 127.0.0.2:443: connect: connection refused`;

const KYVERNO_YAML = `apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: signed-images
spec:
  webhookConfiguration:
    failurePolicy: Fail
  rules:
  - name: shop-images-signed-by-ci
    match:
      any:
      - resources:
          kinds: [Pod]
    verifyImages:
    - imageReferences: ["registry.lab/shop/*"]
      mutateDigest: true
      attestors:
      - entries:
        - keys:
            publicKeys: |-
              -----BEGIN PUBLIC KEY-----
              …содержимое ci.pub…
              -----END PUBLIC KEY-----
            rekor:
              ignoreTlog: true`;

export const imagePolicy: Lesson = {
  id: 'deep.image-policy',
  block: 'deep',
  title: bi('Пускать только подписанное: политика допуска образов', 'Admitting only what is signed: an image admission policy'),
  summary: bi(
    'Подпись полезна, только если её проверяют до запуска пода. Дешёвая первая линия — ValidatingAdmissionPolicy, которая требует образы из своего реестра и с дайджестом. Подпись проверяет вебхук: он превращает тег в дайджест, проверяет подпись этого дайджеста доверенными ключами и вписывает дайджест в под, чтобы узел скачал проверенный образ. Kyverno и policy-controller делают это на настоящем кластере, а failurePolicy решает, что будет, если вебхук недоступен.',
    'A signature is useful only if it is checked before the pod starts. The cheap first line is a ValidatingAdmissionPolicy that requires images from your own registry and with a digest. A webhook checks the signature: it turns the tag into a digest, verifies that digest’s signature with trusted keys and writes the digest into the pod, so that the node pulls the checked image. Kyverno and policy-controller do this on a real cluster, and failurePolicy decides what happens when the webhook is unavailable.',
  ),
  introduces: ['deep.image-policy'],
  uses: ['deep.cosign', 'deep.digest', 'deep.registry', 'deep.pod', 'deep.kubelet', 'deep.admission', 'deep.vap', 'deep.cel', 'deep.webhook', 'deep.failure-policy'],
  tier: 'core',
  minutes: 35,
  sources: src([M.vap, M.webhooks, M.kyverno, M.policyController, M.cosignVerify]),
  sections: [
    text(
      'hook',
      'Образы подписаны, SBOM прикреплён, но кластер об этом пока не знает: `kubectl run` с любым образом из любого реестра создаёт под, и kubelet его запускает. Подпись, которую никто не проверяет, ничего не защищает. Проверить её нужно в том месте, через которое проходит каждый под по пути на узел, то есть при записи объекта в API-сервер.',
      'The images are signed and the SBOM is attached, but the cluster does not know about it yet: `kubectl run` with any image from any registry creates a pod, and kubelet starts it. A signature nobody checks protects nothing. It has to be checked at the place every pod passes on its way to a node, that is, when the object is written to the API server.',
      'hook',
    ),
    text(
      'where',
      'Такое место — [[deep.admission|контроль допуска]] (admission). Прежде чем сохранить объект в etcd, API-сервер передаёт его встроенным политикам и внешним вебхукам, и любой из них может отказать или поправить объект. [[deep.image-policy|Политика допуска образов]] обычно состоит из двух слоёв. Первый — проверки, которым хватает самого запроса: реестр в имени образа, наличие дайджеста. Второй — проверка подписи, для которой надо сходить в реестр, скачать подписи и проверить их криптографически.\n\nПервый слой пишут на ValidatingAdmissionPolicy: это выражение на языке CEL, которое API-сервер вычисляет сам, без внешних сервисов. Ниже приведена такая политика. В следующем шаге вы привяжете её к пространству имён `shop` на настоящем API-сервере в браузере и посмотрите, что он ответит на под с тегом и на под с дайджестом.',
      'That place is [[deep.admission|admission control]]. Before it stores an object in etcd, the API server passes it to built-in policies and external webhooks, and any of them can refuse or amend the object. An [[deep.image-policy|image admission policy]] usually has two layers. The first is checks for which the request itself is enough: the registry in the image name, the presence of a digest. The second is the signature check, which needs a trip to the registry to fetch the signatures and check them cryptographically.\n\nThe first layer is written as a ValidatingAdmissionPolicy: a CEL expression that the API server evaluates itself, without external services. Here is such a policy. In the next step you bind it to the namespace `shop` on a real API server in the browser and see what it answers to a pod with a tag and to a pod with a digest.',
    ),
    figure('vap-yaml', VAP_YAML, VAP_YAML),
    VAP_STEP,
    text(
      'webhook',
      'Такая политика не даёт запустить образ из чужого реестра и требует дайджест, но подпись она проверить не может: [[deep.cel|CEL]] не ходит в сеть. Для этого API-сервер вызывает [[deep.webhook|вебхук]]: отправляет по HTTPS запрос AdmissionReview, в котором лежит весь под, и ждёт ответа `allowed: true` или `allowed: false`. Вебхук изменения (mutating) может ещё и поправить под: вернуть правку JSONPatch, и API-сервер применит её до проверочных политик.\n\nВ учебной машине API-сервера нет, поэтому API-сервер сыграете вы. Вебхук `lab-gate` работает на `https://gate.lab` и делает то же, что Kyverno или policy-controller: берёт образ из пода, превращает тег в дайджест, проверяет подпись этого дайджеста каждым доверенным ключом из `/etc/lab-gate/keys` и вписывает дайджест в под. Запрос в файле `/lab/m10/review-web.json` записан с настоящего kube-apiserver, когда тот вызывал этот же вебхук.',
      'Such a policy keeps out images from foreign registries and requires a digest, but it cannot check a signature: [[deep.cel|CEL]] does not reach the network. For that the API server calls a [[deep.webhook|webhook]]: it sends an AdmissionReview request over HTTPS with the whole pod inside and waits for the answer `allowed: true` or `allowed: false`. A mutating webhook can also amend the pod: return a JSONPatch change, which the API server applies before the validating policies.\n\nThe lab machine has no API server, so you will play it. The webhook `lab-gate` runs at `https://gate.lab` and does the same as Kyverno or policy-controller: it takes the image from the pod, turns the tag into a digest, verifies that digest’s signature with every trusted key in `/etc/lab-gate/keys` and writes the digest into the pod. The request in the file `/lab/m10/review-web.json` was recorded from a real kube-apiserver when it called this very webhook.',
    ),
    step('try-send', POLICY_LAB, ['send'], {
      intro: bi(
        'В учебной машине работают реестр `registry.lab` с подписанным `shop/web:1.4` и неподписанным `1.3` и вебхук `lab-gate`, который доверяет ключу CI. Ваша пара ключей лежит в файлах `/root/cosign.key` и `/root/cosign.pub`.',
        'The lab machine runs the registry `registry.lab` with the signed `shop/web:1.4` and the unsigned `1.3`, and the webhook `lab-gate`, which trusts the CI key. Your key pair is `/root/cosign.key` and `/root/cosign.pub`.',
      ),
    }),
    step('try-patch', POLICY_LAB, ['patch']),
    step('try-deny', POLICY_LAB, ['deny']),
    text(
      'real',
      'На кластере вебхук ставят перед проверочной политикой: API-сервер сначала вызывает вебхуки изменения, потом проверочные политики, поэтому под с тегом успевает получить дайджест до того, как политика «только с дайджестом» его увидит. Вот что ответил kube-apiserver 1.37.3, когда `lab-gate` был подключён объектом MutatingWebhookConfiguration.',
      'On a cluster the webhook goes in front of the validating policy: the API server calls the mutating webhooks first and the validating policies afterwards, so a pod with a tag gets its digest before the “digest only” policy sees it. Here is what kube-apiserver 1.37.3 answered when `lab-gate` was attached through a MutatingWebhookConfiguration.',
    ),
    figure('gate-out', GATE_OUT, GATE_OUT),
    text(
      'traps',
      'В этой записи видны две ловушки. Первая — Deployment с неподписанным образом создаётся без ошибки, потому что политика смотрит на поды, а Deployment — другой объект. Подов при этом не будет: контроллер ReplicaSet получит отказ на каждый под, и искать причину надо в `kubectl describe rs`. Kyverno по умолчанию дописывает свои правила и на Deployment, StatefulSet и другие контроллеры, чтобы отказ пришёл сразу.\n\nВторая — `failurePolicy: Fail`. Если вебхук недоступен, API-сервер отказывает любому поду в пространствах имён, на которые настроен вебхук, даже с правильным образом. С `Ignore` поды пройдут без проверки, и политика молча перестанет работать. Для проверки подписей выбирают `Fail`, а сам вебхук запускают в нескольких репликах и не распространяют на `kube-system`, чтобы он мог перезапуститься.',
      'Two traps show in this record. The first is that a Deployment with an unsigned image is created without an error, because the policy looks at pods and a Deployment is another object. There will be no pods, though: the ReplicaSet controller is refused on every pod, and the reason is found with `kubectl describe rs`. Kyverno by default extends its rules to Deployments, StatefulSets and other controllers, so that the refusal comes at once.\n\nThe second is `failurePolicy: Fail`. If the webhook is unavailable, the API server refuses every pod in the namespaces the webhook covers, even one with a correct image. With `Ignore` pods pass unchecked, and the policy silently stops working. For signature checks `Fail` is the choice, and the webhook itself runs in several replicas and is not applied to `kube-system`, so that it can restart.',
    ),
    step('try-admit', POLICY_LAB, ['admit']),
    text(
      'kyverno',
      'На настоящем кластере вебхук не пишут сами, а ставят готовый. В Kyverno правило `verifyImages` перечисляет, к каким образам оно относится и кто должен их подписать: открытые ключи или, для подписи без ключа, личность и издателя сертификата. Флаг `mutateDigest: true` вписывает дайджест в под, как `lab-gate`. В Sigstore policy-controller то же записывают объектом `ClusterImagePolicy` и включают проверку меткой `policy.sigstore.dev/include=true` на пространстве имён. Ниже — правило Kyverno, которое делает то же, что `lab-gate` в этом уроке.',
      'On a real cluster nobody writes the webhook; a ready-made one is installed. In Kyverno a `verifyImages` rule lists which images it covers and who must have signed them: public keys or, for keyless signatures, the certificate’s identity and issuer. The `mutateDigest: true` flag writes the digest into the pod, as `lab-gate` does. In Sigstore policy-controller the same is written as a `ClusterImagePolicy` object, and checking is switched on with the label `policy.sigstore.dev/include=true` on a namespace. Below is a Kyverno rule that does what `lab-gate` does in this lesson.',
    ),
    figure('kyverno-yaml', KYVERNO_YAML, KYVERNO_YAML.replace('…содержимое ci.pub…', '…the content of ci.pub…')),
    quiz('quiz-policy', 'deep.q.m10-vap-enough', 'deep.q.m10-deployment'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Подпись полезна, только если её проверяют до запуска пода. Дешёвая первая линия — ValidatingAdmissionPolicy, которая требует образы из своего реестра и с дайджестом. Подпись проверяет вебхук: он превращает тег в дайджест, проверяет подпись этого дайджеста доверенными ключами и вписывает дайджест в под, чтобы узел скачал проверенный образ. Kyverno и policy-controller делают это на настоящем кластере, а failurePolicy решает, что будет, если вебхук недоступен.',
        'A signature is useful only if it is checked before the pod starts. The cheap first line is a ValidatingAdmissionPolicy that requires images from your own registry and with a digest. A webhook checks the signature: it turns the tag into a digest, verifies that digest’s signature with trusted keys and writes the digest into the pod, so that the node pulls the checked image. Kyverno and policy-controller do this on a real cluster, and failurePolicy decides what happens when the webhook is unavailable.',
      ),
    },
    ...more(
      text(
        'kubelet',
        'Проверка при допуске защищает от новых подов, но не от того, что уже лежит на узле. Если на узле есть образ с тем же именем, а `imagePullPolicy` равен `IfNotPresent`, kubelet возьмёт его из кэша. Ссылка по дайджесту закрывает и это: в кэше узла образ тоже записан по дайджесту, и подменить его можно, только имея права root на узле.',
        'The admission check protects against new pods, but not against what already lies on the node. If the node has an image with the same name and `imagePullPolicy` is `IfNotPresent`, kubelet takes it from the cache. A reference by digest closes this too: the node’s cache also keeps the image by digest, and swapping it takes root rights on the node.',
      ),
      text(
        'attest-policy',
        'Kyverno и policy-controller проверяют не только подписи, но и аттестации: в правиле указывают тип утверждения и условие на его содержимое. Так можно потребовать, чтобы у образа был SBOM, подписанный CI, или чтобы запись о происхождении называла общий сборщик и ветку main.',
        'Kyverno and policy-controller check not only signatures but also attestations: a rule names the statement type and a condition on its content. This way you can require that the image has an SBOM signed by CI, or that its provenance record names the shared builder and the main branch.',
      ),
    ),
  ],
};
