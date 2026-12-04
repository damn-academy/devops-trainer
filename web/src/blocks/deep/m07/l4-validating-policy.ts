// Module 7, lesson 4 «Правила кластера: ValidatingAdmissionPolicy на CEL»
// (text.ru.md, Урок 4). Core idea: after "who" and "may", the window looks at
// the form itself and applies the office's own rules ("no more than five
// replicas", "images only from our registry"). The server runs such rules
// itself: a policy holds CEL expressions, a binding switches it on for some
// namespaces with Deny, Warn or Audit. Errors in an expression are found at
// creation (syntax) or at check time (a missing field) and then failurePolicy
// decides.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { BIG_DEPLOYMENT, REGISTRY_SKELETON, REPLICAS_LIMIT, REPLICAS_LIMIT_WARN, TEAM_LABEL_BROKEN } from './files';
import { M, src } from './sources';
import { cluster, figure, look, obj, quiz, step, summary, text } from './shared';
import { INTRO } from './intros';

export const VAP_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-no-such-key',
    bi('Политика с выражением `object.metadata.labels.team != \'\'` и `failurePolicy: Fail` отклоняет Deployment без метки `team` с сообщением `resulted in error: no such key: team`, а не своим текстом «has no team label». Как исправить выражение?', 'A policy with the expression `object.metadata.labels.team != \'\'` and `failurePolicy: Fail` rejects a Deployment without the label `team` with the message `resulted in error: no such key: team` instead of its own text “has no team label”. How do you fix the expression?'),
    options(
      [bi('Проверить наличие поля: `has(object.metadata.labels.team)`.', 'Check that the field exists: `has(object.metadata.labels.team)`.'), bi('Обращение к отсутствующему ключу в CEL — ошибка вычисления, и при `failurePolicy: Fail` запрос отклоняется с текстом ошибки. Функция `has()` возвращает false без ошибки, и тогда сервер печатает сообщение политики. Пустую метку она пропустит, поэтому строгая проверка добавляет `&& object.metadata.labels.team != \'\'`.', 'Reading a missing key in CEL is an evaluation error, and with `failurePolicy: Fail` the request is rejected with the error’s text. The `has()` function returns false without an error, and then the server prints the policy’s message. It lets an empty label through, so a strict check adds `&& object.metadata.labels.team != \'\'`.')],
      [bi('Поставить политике `failurePolicy: Ignore`, чтобы ошибка вычисления больше не останавливала создание Deployment.', 'Set `failurePolicy: Ignore` on the policy so that the evaluation error no longer stops Deployments from being created.'), bi('Тогда Deployment без метки пройдут вовсе: ошибка вычисления при `Ignore` пропускает запрос.', 'Then Deployments without the label get through altogether: an evaluation error with `Ignore` lets the request pass.')],
      [bi('Заменить `!=` на `==`.', 'Replace `!=` with `==`.'), bi('Ошибка возникает при чтении ключа, до сравнения, поэтому знак сравнения ничего не меняет.', 'The error happens when the key is read, before the comparison, so the operator changes nothing.')],
    ),
    ['deep.cel', 'deep.failure-policy'],
  ),
  mcq(
    'deep.q.m07-warn',
    bi('Привязка политики «не больше пяти реплик» стоит в режиме `validationActions: [Warn, Audit]`. Что будет с `kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7`?', 'The binding of the policy “no more than five replicas” is in the mode `validationActions: [Warn, Audit]`. What happens to `kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7`?'),
    options(
      [bi('Deployment создастся, kubectl напечатает предупреждение с сообщением политики, а в журнал аудита попадёт пометка о нарушении.', 'The Deployment is created, kubectl prints a warning with the policy’s message, and the audit log gets a note of the violation.'), bi('`Warn` и `Audit` не отклоняют запрос: так политику пробуют на работающем кластере, прежде чем включить `Deny`.', '`Warn` and `Audit` do not reject the request: that is how a policy is tried on a working cluster before `Deny` is switched on.')],
      [bi('Сервер отклонит запрос, потому что выражение ложно.', 'The server rejects the request because the expression is false.'), bi('Отклоняет только действие `Deny`. В этой привязке его нет.', 'Only the `Deny` action rejects. This binding does not have it.')],
      [bi('Deployment создастся без предупреждения: нарушение видно только в журнале аудита.', 'The Deployment is created silently: warnings are visible only in the audit log.'), bi('`Warn` возвращает предупреждение клиенту, и kubectl печатает его строкой `Warning:`.', '`Warn` returns a warning to the client, and kubectl prints it as a `Warning:` line.')],
    ),
    ['deep.vap'],
  ),
];

const NS = ['shop', 'blog'];
const SMALL = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: small
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: small
  template:
    metadata:
      labels:
        app: small
    spec:
      containers:
      - name: web
        image: trainer/web:1.0
`;

const IMG = { images: ['trainer/web:1.0'] };
const vap = (f: Facts | undefined, name: string) => obj(f, 'ValidatingAdmissionPolicy', name);
const vapb = (f: Facts | undefined, name: string) => obj(f, 'ValidatingAdmissionPolicyBinding', name);
const expr = (f: Facts | undefined, name: string): string => (vap(f, name)?.spec?.validations ?? []).map((v: { expression: string }) => v.expression).join(' ');
const actions = (f: Facts | undefined, name: string): string[] => vapb(f, name)?.spec?.validationActions ?? [];
const deploy = (f: Facts | undefined, ns: string, name: string) => obj(f, 'Deployment', name, ns);

export const validatingPolicy: Lesson = {
  id: 'deep.validating-policy',
  block: 'deep',
  title: bi('Правила кластера: ValidatingAdmissionPolicy на языке CEL', 'The cluster’s rules: ValidatingAdmissionPolicy in CEL'),
  summary: bi(
    'После проверки прав запрос попадает к правилам допуска, которые смотрят на сам объект. ValidatingAdmissionPolicy — проверяющее правило, которое API-сервер выполняет сам: политика описывает, к каким запросам она относится и какие выражения на языке CEL должны быть истинны, а привязка включает её в выбранных пространствах имён с действием Deny, Warn или Audit. Синтаксическую ошибку сервер находит при создании политики, а обращение к отсутствующему полю — при проверке, и тогда решает `failurePolicy`.',
    'After the permission check a request reaches the admission rules, which look at the object itself. A ValidatingAdmissionPolicy is a validating rule the API server runs itself: the policy says which requests it applies to and which CEL expressions must be true, and a binding switches it on in chosen namespaces with the action Deny, Warn or Audit. The server finds a syntax error when the policy is created, and a reference to a missing field when an object is checked, and then `failurePolicy` decides.',
  ),
  introduces: ['deep.admission', 'deep.vap', 'deep.cel', 'deep.failure-policy'],
  uses: ['deep.rbac', 'deep.authn', 'deep.deployment', 'deep.label', 'deep.selector', 'deep.manifest', 'deep.etcd'],
  tier: 'core',
  minutes: 55,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.admission, M.vap, M.cel, M.celSpec]),
  sections: [
    text(
      'idea',
      'Человека узнали и права проверили, но сотрудник у окна ещё не прочитал само заявление. У каждой конторы есть свои правила: заявления без подписи начальника отдела не принимают, а на сумму больше лимита нужна отдельная форма. Сотрудник проверяет бланк по этим правилам и отклоняет его, даже если у вас есть право подавать такие заявления.\n\nУ кластера тоже бывают свои правила, которых нет в схеме Kubernetes. Платформенная команда хочет, чтобы в пространстве имён `shop` никто не запускал больше пяти реплик, чтобы образы брались только из реестра компании `registry.lab` и чтобы у каждого [[deep.deployment|Deployment]] была метка с названием команды-владельца. RBAC здесь не поможет: он решает, можно ли вам создавать Deployment вообще, а не какой Deployment можно создать. Такие правила проверяет [[deep.admission|контроль допуска]], участок пути запроса после проверки прав и до записи в etcd.',
      'The person has been recognised and the permission checked, but the clerk at the desk has not read the application itself yet. Every office has its own rules: applications without the head of department’s signature are not accepted, and sums above a limit need a separate form. The clerk checks the form against these rules and rejects it even if you have permission to file such applications.\n\nA cluster has its own rules too, which the Kubernetes schema does not contain. The platform team wants nobody to run more than five replicas in the namespace `shop`, images to come only from the company registry `registry.lab`, and every [[deep.deployment|Deployment]] to carry a label with the owning team’s name. RBAC does not help here: it decides whether you may create Deployments at all, not which Deployment you may create. Such rules are checked by [[deep.admission|admission control]], the part of a request’s path after the permission check and before the write to etcd.',
      'hook',
    ),
    figure(
      'chain',
      `
  кто вы ──▶ что вам можно ──▶ ┌ контроль допуска ─────────────────────────────────────┐ ──▶ etcd
  (уроки 1–2)  (урок 3)        │ изменяющие правила ──▶ проверка схемы ──▶ проверяющие │
                               │   (урок 5)                                (этот урок) │
                               └───────────────────────────────────────────────────────┘`,
      `
  who ──▶ what you may ──▶ ┌ admission control ───────────────────────────────────────┐ ──▶ etcd
  (lessons 1–2) (lesson 3) │ mutating rules ──▶ schema check ──▶ validating rules     │
                           │   (lesson 5)                          (this lesson)      │
                           └──────────────────────────────────────────────────────────┘`,
    ),
    text(
      'policy',
      'Правила допуска бывают двух видов. Изменяющие дописывают объект: им посвящён следующий урок. Проверяющие только смотрят на готовый объект и пропускают его или отклоняют. Действуют те и другие на создание, изменение и удаление объектов, а на чтение не действуют.\n\nРаньше проверяющее правило требовало отдельной программы, которой сервер отправлял каждый объект по сети. Теперь сервер выполняет его сам, если правило записано объектом [[deep.vap|ValidatingAdmissionPolicy]]. Политика состоит из двух частей. Поле `matchConstraints` говорит, к каким запросам она относится: какие группы API, ресурсы и операции. Список `validations` перечисляет выражения, которые должны быть истинны, и сообщения на случай, если какое-то ложно. Сама по себе политика ничего не проверяет. Включает её отдельный объект, ValidatingAdmissionPolicyBinding: он выбирает пространства имён и решает, что делать с нарушением. Действие `Deny` отклоняет запрос, `Warn` пропускает его с предупреждением, а `Audit` пропускает с пометкой в журнале аудита, о котором расскажет последний урок модуля.\n\nВыражения пишут на [[deep.cel|языке CEL]]. Переменная `object` в нём — объект запроса, как его увидит [[deep.etcd|etcd]], и поля читаются через точку: `object.spec.replicas <= 5`. Пространство имён привязка выбирает [[deep.selector|селектором]] по [[deep.label|метке]] `kubernetes.io/metadata.name`. Эту метку API-сервер ставит каждому пространству имён сам, и её значение всегда равно имени, поэтому привязку к одному пространству имён пишут селектором по ней. Вот политика «не больше пяти реплик» с привязкой к `shop`.',
      'Admission rules come in two kinds. Mutating rules add to the object: the next lesson is about them. Validating rules only look at the finished object and let it through or reject it. Both act on creating, changing and deleting objects, not on reads.\n\nA validating rule used to need a separate program to which the server sent every object over the network. Now the server runs it itself if the rule is written as a [[deep.vap|ValidatingAdmissionPolicy]] object. A policy has two parts. The `matchConstraints` field says which requests it applies to: which API groups, resources and operations. The `validations` list gives the expressions that must be true, and the messages for when one is false. A policy on its own checks nothing. A separate object, the ValidatingAdmissionPolicyBinding, switches it on: it chooses the namespaces and decides what to do with a violation. The `Deny` action rejects the request, `Warn` lets it through with a warning, and `Audit` lets it through with a note in the audit log, which the last lesson of the module covers.\n\nExpressions are written in [[deep.cel|CEL]]. The variable `object` in it is the request’s object as [[deep.etcd|etcd]] will see it, and fields are read with dots: `object.spec.replicas <= 5`. A binding picks namespaces with a [[deep.selector|selector]] on the [[deep.label|label]] `kubernetes.io/metadata.name`. The API server puts this label on every namespace by itself, and its value always equals the name, so a binding to one namespace is written as a selector on it. Here is the policy “no more than five replicas” with a binding to `shop`.',
    ),
    figure('replicas-limit', REPLICAS_LIMIT.trim()),
    step('limit-try', cluster({ namespaces: NS, manifests: [SMALL], files: { 'replicas-limit.yaml': REPLICAS_LIMIT, 'big.yaml': BIG_DEPLOYMENT } }), [
      {
        id: 'apply',
        prompt: bi('Примените политику из файла `replicas-limit.yaml` и посмотрите на списки политик и привязок.', 'Apply the policy from `replicas-limit.yaml` and look at the lists of policies and bindings.'),
        check: { when: (f) => !!vap(f, 'replicas-limit') && actions(f, 'replicas-limit-shop').includes('Deny') },
        chips: 'kubectl apply -f replicas-limit.yaml; kubectl get validatingadmissionpolicies,validatingadmissionpolicybindings',
        concepts: ['deep.vap'],
      },
      {
        id: 'deny',
        prompt: bi('Попробуйте создать в `shop` Deployment `big` из образа `trainer/web:1.0` с семью репликами и прочитайте, кто и с каким сообщением отклонил запрос.', 'Try to create in `shop` the Deployment `big` from the image `trainer/web:1.0` with seven replicas, and read who rejected the request and with what message.'),
        check: { when: (f) => !deploy(f, 'shop', 'big'), stdout: /ValidatingAdmissionPolicy 'replicas-limit' with binding 'replicas-limit-shop' denied request: no more than 5 replicas/ },
        chips: 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7',
        concepts: ['deep.vap'],
        real: IMG,
      },
      {
        id: 'blog',
        prompt: bi('Создайте такой же Deployment `big` в пространстве имён `blog`. Почему здесь сервер его пропустил?', 'Create the same Deployment `big` in the namespace `blog`. Why did the server let it through here?'),
        check: { when: (f) => !!deploy(f, 'blog', 'big') },
        chips: 'kubectl -n blog create deployment big --image=trainer/web:1.0 --replicas=7',
        concepts: ['deep.vap'],
        real: IMG,
      },
      {
        id: 'scale',
        prompt: bi('В `shop` уже работает Deployment `small` с двумя репликами. Попробуйте увеличить его до восьми реплик командой `kubectl patch`, а потом до шести командой `kubectl scale`. Сравните ответы.', 'The Deployment `small` with two replicas already runs in `shop`. Try to raise it to eight replicas with `kubectl patch`, then to six with `kubectl scale`. Compare the answers.'),
        check: { when: (f) => deploy(f, 'shop', 'small')?.spec?.replicas === 6 },
        chips: `kubectl -n shop patch deployment small -p '{"spec":{"replicas":8}}'; kubectl -n shop scale deployment small --replicas=6`,
        concepts: ['deep.vap'],
        real: IMG,
      },
    ]),
    text(
      'scale',
      'В `blog` Deployment прошёл, потому что привязка `replicas-limit-shop` выбирает только `shop`, а без привязки политика в пространстве имён не действует.\n\nПоследний опыт показал дыру в политике. Команда `kubectl patch` меняет сам Deployment, ресурс `deployments`, и политика её остановила. Команда `kubectl scale` меняет то же поле через другой адрес, подресурс `deployments/scale`, а правило политики перечисляет только `deployments`, поэтому запрос до политики не дошёл. Чтобы закрыть дыру, в `resources` добавляют `deployments/scale` и пишут для него своё выражение, потому что у подресурса другой вид объекта: в нём есть `spec.replicas`, но нет шаблона пода. Проверять, через какие адреса меняется поле, нужно для каждой политики.',
      'In `blog` the Deployment got through because the binding `replicas-limit-shop` selects only `shop`, and without a binding the policy does not act in a namespace.\n\nThe last experiment showed a hole in the policy. `kubectl patch` changes the Deployment itself, the resource `deployments`, and the policy stopped it. `kubectl scale` changes the same field through another path, the subresource `deployments/scale`, and the policy’s rule lists only `deployments`, so the request never reached the policy. To close the hole, `deployments/scale` is added to `resources` with its own expression, because the subresource has another kind of object: it has `spec.replicas` but no pod template. For every policy it is worth checking through which paths the field can be changed.',
    ),
    text(
      'cel',
      'В выражениях CEL кроме `object` доступен `request` со сведениями о запросе: кто прислал (`request.userInfo.username`), какая операция, в каком пространстве имён. Строки сравнивают методами `startsWith`, `endsWith`, `contains` и `matches`, а списки проверяют целиком макросами: `object.spec.containers.all(c, c.image.startsWith(\'registry.lab/\'))` истинно, когда условие выполнено для каждого контейнера, а `exists` — когда хотя бы для одного. Выражение не может зациклиться и не ходит в сеть, поэтому сервер выполняет его за доли миллисекунды.\n\nОшибки в CEL бывают двух видов. Синтаксическую ошибку, например незакрытую скобку, сервер находит, когда вы создаёте политику, и отказывается её сохранить, показывая место ошибки. Обращение к полю, которого нет в объекте, находится только при проверке конкретного объекта: выражение `object.metadata.labels.team != \'\'` на Deployment без метки `team` завершается ошибкой `no such key: team`. Что делать с запросом в этом случае, решает поле [[deep.failure-policy|`failurePolicy`]] политики: `Fail`, значение по умолчанию, отклоняет запрос с текстом ошибки, а `Ignore` пропускает его. Наличие поля проверяют функцией `has()`: `has(object.metadata.labels.team)` возвращает false без ошибки. Пустую метку `team: ""` она при этом пропустит, а у объекта без меток вообще нет и поля `labels`, поэтому надёжная проверка выглядит так: `has(object.metadata.labels) && has(object.metadata.labels.team) && object.metadata.labels.team != \'\'`.\n\nФайлы в тренажёре правят редактором `edit`. Команда `edit registry.yaml` печатает файл с номерами строк, команда вида `:13 новый текст` заменяет тринадцатую строку, `:p` печатает файл ещё раз, а `:wq` сохраняет его и закрывает редактор.',
      'Besides `object`, CEL expressions can use `request` with facts about the request: who sent it (`request.userInfo.username`), which operation, in which namespace. Strings are compared with the methods `startsWith`, `endsWith`, `contains` and `matches`, and lists are checked as a whole with macros: `object.spec.containers.all(c, c.image.startsWith(\'registry.lab/\'))` is true when the condition holds for every container, and `exists` when it holds for at least one. An expression cannot loop and does not go to the network, so the server runs it in a fraction of a millisecond.\n\nCEL errors come in two kinds. The server finds a syntax error, such as an unclosed bracket, when you create the policy, and refuses to store it, showing where the error is. A reference to a field the object lacks is found only when a particular object is checked: the expression `object.metadata.labels.team != \'\'` on a Deployment without the label `team` ends with the error `no such key: team`. What to do with the request then is decided by the policy’s [[deep.failure-policy|`failurePolicy`]] field: `Fail`, the default, rejects the request with the error’s text, and `Ignore` lets it through. Whether a field exists is checked with the `has()` function: `has(object.metadata.labels.team)` returns false without an error. It still lets an empty label `team: ""` through, and an object with no labels at all lacks the `labels` field too, so a reliable check reads `has(object.metadata.labels) && has(object.metadata.labels.team) && object.metadata.labels.team != \'\'`.\n\nFiles in the trainer are edited with the `edit` editor. `edit registry.yaml` prints the file with line numbers, a command like `:13 new text` replaces line thirteen, `:p` prints the file again, and `:wq` saves it and closes the editor.',
    ),
    step('cel-try', cluster({ namespaces: NS, files: { 'registry.yaml': REGISTRY_SKELETON, 'team-label.yaml': TEAM_LABEL_BROKEN } }), [
      {
        id: 'registry',
        prompt: bi('В файле `registry.yaml` заготовка политики «образы только из `registry.lab`», привязанная к `shop`, но её выражение пока `"true"`. Впишите выражение, примените политику и убедитесь, что под `hub` из образа `nginx:1.29` в `shop` не создаётся, а сервер называет политику `our-registry`.', 'The file `registry.yaml` holds a draft policy “images only from `registry.lab`”, bound to `shop`, but its expression is still `"true"`. Write the expression, apply the policy and make sure the pod `hub` from the image `nginx:1.29` is not created in `shop`, with the server naming the policy `our-registry`.'),
        check: { when: (f) => /registry\.lab\//.test(expr(f, 'our-registry')) && !obj(f, 'Pod', 'hub', 'shop'), stdout: /ValidatingAdmissionPolicy 'our-registry' with binding 'our-registry-shop' denied request: images must come from registry\.lab/ },
        chips: 'edit registry.yaml; kubectl apply -f registry.yaml; kubectl -n shop run hub --image=nginx:1.29',
        hints: {
          H1: bi('Условие должно выполняться для каждого контейнера пода: макрос `all` над `object.spec.containers`, а для строки образа метод `startsWith`.', 'The condition must hold for every container of the pod: the `all` macro over `object.spec.containers`, and the `startsWith` method for the image string.'),
          H2: bi('В редакторе `edit` строку с выражением заменяет команда `:13   - expression: "object.spec.containers.all(c, c.image.startsWith(\'registry.lab/\'))"`, а `:wq` сохраняет файл.', 'In the `edit` editor the command `:13   - expression: "object.spec.containers.all(c, c.image.startsWith(\'registry.lab/\'))"` replaces the line with the expression, and `:wq` saves the file.'),
        },
        concepts: ['deep.cel', 'deep.vap'],
      },
      {
        id: 'lab',
        prompt: bi('Создайте в `shop` под `lab` из образа `registry.lab/trainer/web:1.0`: политика должна его пропустить.', 'Create in `shop` the pod `lab` from the image `registry.lab/trainer/web:1.0`: the policy must let it through.'),
        check: { when: (f) => !!obj(f, 'Pod', 'lab', 'shop') },
        chips: 'kubectl -n shop run lab --image=registry.lab/trainer/web:1.0',
        concepts: ['deep.vap'],
      },
      {
        id: 'team',
        prompt: bi('Коллега написал политику `team-label` из файла `team-label.yaml`. Примените её и попробуйте создать в `shop` Deployment `nolabel` из образа `registry.lab/trainer/web:1.0`. Сервер отклонит запрос с ошибкой вычисления, а не с сообщением коллеги. Исправьте выражение так, чтобы отказ приходил с текстом `has no team label`.', 'A colleague wrote the policy `team-label` in `team-label.yaml`. Apply it and try to create in `shop` the Deployment `nolabel` from the image `registry.lab/trainer/web:1.0`. The server rejects the request with an evaluation error rather than the colleague’s message. Fix the expression so that the refusal comes with the text `has no team label`.'),
        check: { when: (f) => /has\(/.test(expr(f, 'team-label')) && !deploy(f, 'shop', 'nolabel'), stdout: /deployment nolabel has no team label/ },
        chips: 'kubectl apply -f team-label.yaml; kubectl -n shop create deployment nolabel --image=registry.lab/trainer/web:1.0; edit team-label.yaml',
        hints: { H1: bi('Выражение должно не читать метку, а спрашивать, есть ли она: `has(object.metadata.labels.team)`. Строка выражения в файле тринадцатая.', 'The expression must not read the label but ask whether it exists: `has(object.metadata.labels.team)`. The expression is on line thirteen of the file.') },
        concepts: ['deep.cel', 'deep.failure-policy'],
      },
    ]),
    text(
      'warn',
      'Включать новую политику сразу с `Deny` на работающем кластере опасно: она может отклонить то, о чём вы не подумали, например выкладку соседней команды посреди ночи. Поэтому политику сначала привязывают с действиями `Warn` и `Audit`. Нарушители проходят, но kubectl печатает предупреждение, а в журнале аудита остаётся пометка, и через неделю по журналу видно, кого политика остановила бы. Только потом действие меняют на `Deny`. Проверить объект по всем правилам, ничего не записывая, можно знакомым флагом `--dry-run=server`: он проходит всю цепочку допуска.',
      'Switching a new policy on with `Deny` straight away on a working cluster is dangerous: it may reject something you did not think of, such as a neighbouring team’s rollout in the middle of the night. So a policy is first bound with the actions `Warn` and `Audit`. Violators get through, but kubectl prints a warning and the audit log keeps a note, and a week later the log shows whom the policy would have stopped. Only then is the action changed to `Deny`. The familiar `--dry-run=server` flag checks an object against every rule without writing anything: it goes through the whole admission chain.',
    ),
    step('warn-try', cluster({ namespaces: NS, manifests: [REPLICAS_LIMIT], files: { 'replicas-limit.yaml': REPLICAS_LIMIT, 'replicas-limit-warn.yaml': REPLICAS_LIMIT_WARN } }), [
      {
        id: 'warn',
        prompt: bi('Переведите привязку `replicas-limit-shop` на действия `Warn` и `Audit` (готовый файл — `replicas-limit-warn.yaml`) и создайте в `shop` Deployment `big` из образа `trainer/web:1.0` с семью репликами. Найдите в ответе предупреждение.', 'Switch the binding `replicas-limit-shop` to the actions `Warn` and `Audit` (a ready file is `replicas-limit-warn.yaml`) and create in `shop` the Deployment `big` from the image `trainer/web:1.0` with seven replicas. Find the warning in the answer.'),
        check: { when: (f) => !!deploy(f, 'shop', 'big') && actions(f, 'replicas-limit-shop').includes('Warn') && !actions(f, 'replicas-limit-shop').includes('Deny'), stdout: /Warning: Validation failed for ValidatingAdmissionPolicy 'replicas-limit' with binding 'replicas-limit-shop': no more than 5 replicas/ },
        chips: 'kubectl apply -f replicas-limit-warn.yaml; kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7',
        concepts: ['deep.vap'],
        real: IMG,
      },
    ]),
    ...look('look-sieve', 'deep.stamp-sieve', INTRO.sieveVap.intro, INTRO.sieveVap.howto, { part: 'vap' }),
    quiz('check', 'deep.q.m07-no-such-key', 'deep.q.m07-warn'),
    summary(
      'Контроль допуска применяет к объекту правила кластера после проверки прав и до записи в etcd. ValidatingAdmissionPolicy описывает, к каким запросам относится, и выражения CEL, которые должны быть истинны; привязка включает её в пространствах имён с действием Deny, Warn или Audit. Синтаксис CEL проверяется при создании политики, отсутствующее поле — при проверке объекта, и тогда решает `failurePolicy`. Правило на `deployments` не видит подресурс `deployments/scale`. В следующем уроке разберём правила, которые не проверяют, а дописывают объект.',
      'Admission control applies the cluster’s rules to an object after the permission check and before the write to etcd. A ValidatingAdmissionPolicy describes which requests it applies to and the CEL expressions that must be true; a binding switches it on in namespaces with the action Deny, Warn or Audit. CEL syntax is checked when the policy is created, a missing field when an object is checked, and then `failurePolicy` decides. A rule on `deployments` does not see the subresource `deployments/scale`. The next lesson covers rules that do not check but add to the object.',
    ),
  ],
};
