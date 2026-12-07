// Module 7, lesson 6 «Три планки: Pod Security Admission» (text.ru.md,
// Урок 6). Core idea: a namespace's door has a bar at one of three heights.
// Pods that cannot clear it are turned back (enforce), or pass with a remark
// (warn) or with a note in the log book (audit). The bars are module 1's
// container boundaries written as rules: privileged mode and host namespaces
// (baseline), capabilities, no_new_privs, seccomp and non-root (restricted).

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { WEB_POD, WEB_POD_RESTRICTED } from './files';
import { M, src } from './sources';
import { cluster, look, nsLabels, obj, quiz, step, summary, text } from './shared';
import { INTRO } from './intros';

export const PSA_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-psa-deployment',
    bi('В пространстве имён с `pod-security.kubernetes.io/enforce=restricted` команда `kubectl create deployment api --image=trainer/web:1.0` напечатала `deployment.apps/api created` и предупреждение. Через минуту `kubectl get deployment api` показывает `0/1`. Где искать причину?', 'In a namespace with `pod-security.kubernetes.io/enforce=restricted` the command `kubectl create deployment api --image=trainer/web:1.0` printed `deployment.apps/api created` and a warning. A minute later `kubectl get deployment api` shows `0/1`. Where do you look for the cause?'),
    options(
      [bi('В событиях пространства имён: набор реплик пытается создать под, и сервер отклоняет каждую попытку с событием `FailedCreate`.', 'In the namespace’s events: the ReplicaSet tries to create a pod, and the server rejects every attempt with a `FailedCreate` event.'), bi('Pod Security Admission проверяет только поды. Deployment и набор реплик проходят с предупреждением, а отказ получает контроллер, когда создаёт под, и пишет об этом событие.', 'Pod Security Admission checks only pods. The Deployment and the ReplicaSet pass with a warning, and the controller gets the refusal when it creates a pod and writes an event about it.')],
      [bi('В журнале контейнера `kubectl logs`: под запустился и упал.', 'In the container’s log, `kubectl logs`: the pod started and crashed.'), bi('Пода нет вовсе: его не пустило правило допуска, так что и журнала нет.', 'There is no pod at all: the admission rule did not let it in, so there is no log either.')],
      [bi('В описании узла: планировщику не хватило места.', 'In the node’s description: the scheduler ran out of room.'), bi('До планировщика дело не дошло: под не создан, и планировать нечего.', 'It never reached the scheduler: the pod was not created, so there is nothing to schedule.')],
    ),
    ['deep.psa'],
  ),
  {
    id: 'deep.q.m07-psa-label',
    kind: 'fill-command',
    prompt: bi('Включите в пространстве имён `shop` отказ подам, которые не проходят уровень baseline.', 'Switch on, in the namespace `shop`, refusal of pods that do not pass the baseline level.'),
    template: 'kubectl label namespace shop ___',
    answers: ['pod-security.kubernetes.io/enforce=baseline'],
    misconceptions: [
      { match: 'pod-security.kubernetes.io/warn=baseline', why: bi('Режим `warn` только предупреждает, а поды проходят.', 'The `warn` mode only warns, and pods pass.') },
      { match: 'pod-security.kubernetes.io/audit=baseline', why: bi('Режим `audit` только оставляет пометку в журнале аудита.', 'The `audit` mode only leaves a note in the audit log.') },
    ],
    concepts: ['deep.psa'],
  },
];

const PSA = 'pod-security.kubernetes.io';
const pod = (f: Facts | undefined, ns: string, name: string) => obj(f, 'Pod', name, ns);

export const podSecurity: Lesson = {
  id: 'deep.pod-security',
  block: 'deep',
  title: bi('Три планки безопасности: Pod Security Admission', 'Three security levels: Pod Security Admission'),
  summary: bi(
    'Pod Security Admission — встроенное проверяющее правило, которое сверяет поды со стандартами безопасности трёх уровней: privileged без проверок, baseline, который закрывает известные способы выйти из контейнера, и restricted с требованиями к самому контейнеру (не root, `allowPrivilegeEscalation: false`, сброс полномочий, профиль seccomp, тома без доступа к узлу). Уровень задают метками пространства имён в трёх режимах: enforce отклоняет, warn предупреждает, audit пишет в журнал аудита. Работающие поды правило не трогает, а Deployment получает только предупреждение.',
    'Pod Security Admission is a built-in validating rule that checks pods against security standards of three levels: privileged with no checks, baseline against the known ways out of a container, and restricted with requirements on the container itself (not root, `allowPrivilegeEscalation: false`, dropped capabilities, a seccomp profile, volumes without access to the node). The level is set with namespace labels in three modes: enforce rejects, warn warns, audit writes to the audit log. The rule leaves running pods alone, and a Deployment gets only a warning.',
  ),
  introduces: ['deep.psa', 'deep.pss-levels'],
  uses: ['deep.admission', 'deep.capability', 'deep.seccomp', 'deep.no-new-privs', 'deep.shared-kernel', 'deep.pod-spec', 'deep.events', 'deep.replicaset'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.pss, M.psa, M.psaLabels, M.securityContext]),
  sections: [
    text(
      'idea',
      'В первом модуле вы видели, что контейнер — это обычные процессы на [[deep.shared-kernel|общем ядре]] машины, и что стены вокруг них ставит сама среда запуска: отбирает [[deep.capability|полномочия]], включает фильтр [[deep.seccomp|seccomp]] и флаг [[deep.no-new-privs|no_new_privs]]. Манифест пода может эти стены опустить. Под с `privileged: true` получает все полномочия и доступ к устройствам узла, под с `hostPID: true` видит процессы узла, и кто управляет таким подом, тот управляет узлом. Право создавать поды, которое выдаёт RBAC, оказывается правом стать root на узле.\n\nЧтобы этого не случилось, у двери каждого пространства имён ставят планку. Планок три, по высоте. Самая низкая, privileged, пропускает всех. Средняя, baseline, не пускает поды, которые сами опускают стены контейнера. Высокая, restricted, требует ещё и того, чтобы под поднял стены сам: не работал от root, отказался от лишних полномочий и включил seccomp. Ставит планки встроенное правило допуска [[deep.psa|Pod Security Admission]], и ему не нужны ни политики, ни выражения CEL: достаточно метки на пространстве имён.',
      'In module 1 you saw that a container is ordinary processes on the machine’s [[deep.shared-kernel|shared kernel]], and that the runtime itself builds the walls around them: it drops [[deep.capability|capabilities]], switches on the [[deep.seccomp|seccomp]] filter and the [[deep.no-new-privs|no_new_privs]] flag. A pod manifest can take these walls down. A pod with `privileged: true` gets every capability and access to the node’s devices, a pod with `hostPID: true` sees the node’s processes, and whoever controls such a pod controls the node. The right to create pods that RBAC gives turns out to be the right to become root on the node.\n\nTo prevent that, a barrier is set at the door of every namespace. There are three barriers, by height. The lowest, privileged, lets everyone through. The middle one, baseline, stops pods that take the container’s walls down themselves. The high one, restricted, also requires the pod to put the walls up itself: not run as root, give up extra capabilities and switch seccomp on. The barriers are set by the built-in admission rule [[deep.psa|Pod Security Admission]], and it needs no policies and no CEL expressions: a label on the namespace is enough.',
      'hook',
    ),
    text(
      'levels',
      'Что проверяет каждая [[deep.pss-levels|планка]], записано в стандартах безопасности подов. Уровень baseline отклоняет привилегированные контейнеры, общие с узлом пространства имён (`hostNetwork`, `hostPID`, `hostIPC`), тома `hostPath`, порты узла и полномочия сверх стандартного набора среды запуска, например `NET_ADMIN`. Уровень restricted добавляет четыре требования к контейнеру и ограничения для всего пода. Контейнер не должен запускаться от root: `runAsNonRoot: true`, и номер пользователя `runAsUser`, если он задан, не может быть нулём. Он не должен получать новые права при запуске программ: `allowPrivilegeEscalation: false`, и это тот самый флаг no_new_privs из первого модуля. Он должен сбросить все полномочия, `capabilities.drop: ["ALL"]`, вернуть можно только `NET_BIND_SERVICE`. И у него должен быть профиль seccomp `RuntimeDefault` или свой, `Localhost`. Кроме того, под может подключать только тома, которые не смотрят на узел: `configMap`, `secret`, `emptyDir`, `projected`, `downwardAPI`, `persistentVolumeClaim`, тома CSI и эфемерные тома.\n\nМетка пространства имён выбирает уровень для одного из трёх режимов. Режим `enforce` отклоняет нарушающий под. Режим `warn` пропускает его, но kubectl печатает предупреждение. Режим `audit` пропускает под без предупреждения и оставляет пометку в журнале аудита, о котором расскажет последний урок модуля. Режимы ставят независимо: например, `enforce=baseline` и `warn=restricted` не пускают опасное и заранее показывают, что не пройдёт, когда планку поднимут. Каждой метке можно добавить версию стандарта, `pod-security.kubernetes.io/enforce-version=v1.37`, чтобы обновление кластера не поменяло правила без вашего ведома; без неё действует `latest`.',
      'What each [[deep.pss-levels|level]] checks is written in the Pod Security Standards. The baseline level rejects privileged containers, namespaces shared with the node (`hostNetwork`, `hostPID`, `hostIPC`), `hostPath` volumes, host ports and capabilities beyond the runtime’s default set, such as `NET_ADMIN`. The restricted level adds four requirements on the container and limits for the whole pod. The container must not start as root: `runAsNonRoot: true`, and the user number `runAsUser`, if set, cannot be zero. It must not gain new permissions when starting programs: `allowPrivilegeEscalation: false`, which is module 1’s no_new_privs flag. It must drop all capabilities, `capabilities.drop: ["ALL"]`, and may add back only `NET_BIND_SERVICE`. And it must have the seccomp profile `RuntimeDefault` or its own, `Localhost`. Besides, the pod may mount only volumes that do not look into the node: `configMap`, `secret`, `emptyDir`, `projected`, `downwardAPI`, `persistentVolumeClaim`, CSI and ephemeral volumes.\n\nA namespace label chooses the level for one of three modes. The `enforce` mode rejects a violating pod. The `warn` mode lets it through, but kubectl prints a warning. The `audit` mode lets it through silently and leaves a note in the audit log, which the last lesson of the module covers. The modes are set independently: for example, `enforce=baseline` with `warn=restricted` keeps the dangerous out and shows in advance what will not pass when the barrier is raised. Each label can get a version of the standard, `pod-security.kubernetes.io/enforce-version=v1.37`, so that a cluster upgrade does not change the rules behind your back; without it `latest` applies.',
    ),
    step('secure-try', cluster({ namespaces: ['secure'], kubectl: ['kubectl -n secure run before --image=trainer/web:1.0'], files: { 'web.yaml': WEB_POD, 'web-restricted.yaml': WEB_POD_RESTRICTED } }), [
      {
        id: 'label',
        prompt: bi('В пространстве имён `secure` уже работает под `before`. Поставьте этому пространству имён планку restricted в режиме enforce и прочитайте предупреждения. Что стало с подом `before`?', 'The pod `before` already runs in the namespace `secure`. Set the restricted level in enforce mode on this namespace and read the warnings. What happened to the pod `before`?'),
        check: { when: (f) => nsLabels(f, 'secure')[`${PSA}/enforce`] === 'restricted' && !!pod(f, 'secure', 'before'), stdout: /existing pods in namespace "secure" violate the new PodSecurity enforce level "restricted:latest"/ },
        chips: 'kubectl label namespace secure pod-security.kubernetes.io/enforce=restricted',
        concepts: ['deep.psa'],
        real: { images: ['trainer/web:1.0'] },
      },
      {
        id: 'refused',
        prompt: bi('Создайте под из файла `web.yaml` и прочитайте, какие требования он нарушил.', 'Create the pod from `web.yaml` and read which requirements it broke.'),
        check: { when: (f) => !pod(f, 'secure', 'web'), stdout: /pods "web" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false/ },
        chips: 'kubectl apply -f web.yaml',
        concepts: ['deep.pss-levels'],
      },
      {
        id: 'fixed',
        prompt: bi('Сравните `web.yaml` с файлом `web-restricted.yaml` и найдите в нём четыре требования уровня restricted к контейнеру. Создайте под из исправленного файла.', 'Compare `web.yaml` with `web-restricted.yaml` and find in it the restricted level’s four requirements on the container. Create the pod from the fixed file.'),
        check: { when: (f) => !!pod(f, 'secure', 'web') },
        chips: 'diff web.yaml web-restricted.yaml; kubectl apply -f web-restricted.yaml',
        concepts: ['deep.pss-levels', 'deep.no-new-privs', 'deep.seccomp', 'deep.capability'],
        real: { images: ['trainer/web:8080'] },
      },
      {
        id: 'deployment',
        prompt: bi('Создайте в `secure` Deployment `api` из образа `trainer/web:1.0`. Сервер его примет, но готовых подов не будет. Найдите в событиях пространства имён, почему набор реплик не создаёт под.', 'Create in `secure` the Deployment `api` from the image `trainer/web:1.0`. The server accepts it, but there will be no ready pods. Find in the namespace’s events why the ReplicaSet does not create a pod.'),
        check: { when: (f) => !!obj(f, 'Deployment', 'api', 'secure'), stdout: /FailedCreate[\s\S]*is forbidden: violates PodSecurity "restricted:latest"/ },
        chips: 'kubectl -n secure create deployment api --image=trainer/web:1.0; kubectl -n secure get events --field-selector=reason=FailedCreate',
        hints: { H1: bi('События с причиной `FailedCreate` отбирает флаг `--field-selector=reason=FailedCreate`.', 'The flag `--field-selector=reason=FailedCreate` picks the events with the reason `FailedCreate`.') },
        concepts: ['deep.psa'],
        real: { images: ['trainer/web:1.0'] },
      },
    ]),
    text(
      'existing',
      'Опыт показал три свойства правила. Метка не трогает работающие поды: под `before` нарушает restricted, но продолжает работать, а сервер только предупредил о нём. Проверка касается создания подов, а их изменение, кроме пары полей, Kubernetes и так запрещает. Deployment и [[deep.replicaset|набор реплик]] сервер пропускает с предупреждением `would violate`, а отказ получает контроллер, когда создаёт под, поэтому искать причину нужно в [[deep.events|событиях]] `FailedCreate`.\n\nНа живом кластере планку поднимают осторожно. Сначала с `--dry-run=server` смотрят, какие работающие поды не прошли бы новую планку: метка не ставится, а предупреждения приходят. Потом ставят `enforce` на уровень, который проходят все, и `warn` на следующий, исправляют манифесты по предупреждениям и только тогда поднимают `enforce`.',
      'The experiment showed three properties of the rule. A label does not touch running pods: the pod `before` violates restricted but keeps running, and the server only warned about it. The check applies when pods are created; Kubernetes does not allow changing most pod fields afterwards anyway. The server lets Deployments and [[deep.replicaset|ReplicaSets]] through with a `would violate` warning, and the refusal goes to the controller when it creates a pod, so the cause is found in `FailedCreate` [[deep.events|events]].\n\nOn a live cluster the barrier is raised carefully. First `--dry-run=server` shows which running pods would not pass the new level: the label is not set, but the warnings arrive. Then `enforce` is set to a level everyone passes and `warn` to the next one, the manifests are fixed according to the warnings, and only then is `enforce` raised.',
    ),
    step('legacy-try', cluster({ namespaces: ['legacy'], kubectl: ['kubectl -n legacy run old --image=trainer/web:1.0'], manifests: [`apiVersion: v1
kind: Pod
metadata:
  name: root
  namespace: legacy
spec:
  hostNetwork: true
  containers:
  - name: root
    image: trainer/web:1.0
`] }), [
      {
        id: 'preview',
        prompt: bi('В старом пространстве имён `legacy` работают поды `old` и `root`. Не меняя пространство имён, узнайте, какие из них не прошли бы уровни restricted и baseline.', 'The pods `old` and `root` run in the old namespace `legacy`. Without changing the namespace, find out which of them would not pass the restricted and the baseline levels.'),
        check: { when: (f) => !nsLabels(f, 'legacy')[`${PSA}/enforce`], stdout: /violate the new PodSecurity enforce level "baseline:latest"\s+Warning: root: host namespaces/ },
        chips: 'kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=restricted; kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=baseline',
        concepts: ['deep.psa'],
      },
      {
        id: 'staged',
        prompt: bi('Поставьте `legacy` отказ на уровне baseline и предупреждения на уровне restricted.', 'Set on `legacy` refusal at the baseline level and warnings at the restricted level.'),
        check: { when: (f) => nsLabels(f, 'legacy')[`${PSA}/enforce`] === 'baseline' && nsLabels(f, 'legacy')[`${PSA}/warn`] === 'restricted' },
        chips: 'kubectl label namespace legacy pod-security.kubernetes.io/enforce=baseline pod-security.kubernetes.io/warn=restricted',
        concepts: ['deep.psa'],
      },
      {
        id: 'privileged',
        prompt: bi('Попробуйте создать в `legacy` под `priv` из образа `trainer/web:1.0` с привилегированным контейнером и прочитайте отказ.', 'Try to create in `legacy` the pod `priv` from the image `trainer/web:1.0` with a privileged container, and read the refusal.'),
        check: { when: (f) => !pod(f, 'legacy', 'priv'), stdout: /violates PodSecurity "baseline:latest": privileged \(container "priv" must not set securityContext\.privileged=true\)/ },
        chips: `kubectl -n legacy run priv --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"priv","image":"trainer/web:1.0","securityContext":{"privileged":true}}]}}'`,
        concepts: ['deep.pss-levels'],
      },
    ]),
    ...look('look-bars', 'deep.psa-bars', INTRO.bars.intro, INTRO.bars.howto),
    quiz('check', 'deep.q.m07-psa-deployment', 'deep.q.m07-psa-label'),
    summary(
      'Pod Security Admission ставит у пространства имён планку одного из трёх уровней: privileged, baseline или restricted. Baseline не пускает поды, которые сами опускают стены контейнера, restricted требует поднять их: не root, без повышения прав, без лишних полномочий, с seccomp и только с томами, которые не смотрят на узел. Метки задают уровень для режимов enforce, warn и audit; работающие поды не трогаются, а Deployment получает только предупреждение. Режим audit и все правила этого модуля оставляют следы в журнале аудита, которому посвящён последний урок.',
      'Pod Security Admission puts a barrier of one of three levels at a namespace: privileged, baseline or restricted. Baseline keeps out pods that take the container’s walls down themselves, restricted requires putting them up: not root, no privilege escalation, no extra capabilities, seccomp on, and only volumes that do not look into the node. Labels set the level for the enforce, warn and audit modes; running pods are left alone, and a Deployment gets only a warning. The audit mode and every rule of this module leave traces in the audit log, which the last lesson covers.',
    ),
  ],
};
