// Task "admission": keep privileged containers out of a namespace. From a
// node-wide flag (v0.3) to the SecurityContextDeny plugin, PodSecurityPolicy,
// Pod Security Admission and ValidatingAdmissionPolicy (v1.30). The recorded
// error comes from the native driver of v1.25 (AUTHORING.md).

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const KB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const W = (branch: string, path: string) => `https://github.com/kubernetes/website/blob/${branch}/${path}`;

const podV1beta1: TaskFile = {
  name: 'pod.json',
  body: JSON.stringify({
    id: 'priv',
    kind: 'Pod',
    apiVersion: 'v1beta1',
    labels: { app: 'priv' },
    desiredState: {
      manifest: {
        version: 'v1beta1',
        id: 'priv',
        containers: [{ name: 'shell', image: 'busybox', command: ['sleep', '3600'], privileged: true }],
      },
    },
  }, null, 2) + '\n',
};

const podV1beta3: TaskFile = {
  name: 'pod.json',
  body: JSON.stringify({
    kind: 'Pod',
    apiVersion: 'v1beta3',
    metadata: { name: 'root', labels: { app: 'root' } },
    spec: {
      containers: [{ name: 'shell', image: 'busybox', command: ['sleep', '3600'], securityContext: { runAsUser: 0 } }],
    },
  }, null, 2) + '\n',
};

const psp = (apiVersion: string): TaskFile => ({
  name: 'policy.yaml',
  body: `apiVersion: ${apiVersion}
kind: PodSecurityPolicy
metadata:
  name: restricted
spec:
  privileged: false
  seLinux:
    rule: RunAsAny
  runAsUser:
    rule: MustRunAsNonRoot
  supplementalGroups:
    rule: RunAsAny
  fsGroup:
    rule: RunAsAny
  volumes:
  - configMap
  - secret
  - emptyDir
`,
});

const vap: TaskFile = {
  name: 'policy.yaml',
  body: `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: no-privileged
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "object.spec.containers.all(c, !has(c.securityContext) || !has(c.securityContext.privileged) || c.securityContext.privileged == false)"
    message: "privileged containers are not allowed"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: no-privileged-dev
spec:
  policyName: no-privileged
  validationActions: [Deny]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: dev
`,
};

const podV1: TaskFile = {
  name: 'pod.yaml',
  body: `apiVersion: v1
kind: Pod
metadata:
  name: priv
  namespace: dev
spec:
  containers:
  - name: shell
    image: busybox
    command: ["sleep", "3600"]
    securityContext:
      privileged: true
`,
};

/** The same privileged pod in kube-system: the system components keep their privileges. */
const sysPod: TaskFile = { name: 'system-pod.yaml', body: podV1.body.replace('namespace: dev', 'namespace: kube-system') };
const sysDryRun = 'kubectl create -f ~/system-pod.yaml --dry-run=server';
const sysCmd = { cmd: sysDryRun, goal: 'system', note: bi('проверяет тот же под в пространстве имён kube-system, ничего не создавая', 'checks the same pod in the kube-system namespace without creating anything') };
const sysGoal: Goal = { id: 'system', text: bi('Тот же привилегированный под в kube-system API-сервер принимает: системным компонентам правило не мешает.', 'The API server accepts the same privileged pod in kube-system: the rule does not get in the way of system components.'), check: { type: 'output', cmd: sysDryRun, matches: 'created \\(server dry run\\)' } };

const pspGoals: Goal[] = [
  { id: 'policy', text: bi('В кластере есть PodSecurityPolicy restricted.', 'The cluster has a PodSecurityPolicy named restricted.'), check: { type: 'exists', kind: 'PodSecurityPolicy', name: 'restricted' } },
  { id: 'noprivileged', text: bi('Политика restricted запрещает привилегированные контейнеры.', 'The restricted policy forbids privileged containers.'), check: { type: 'field', kind: 'PodSecurityPolicy', name: 'restricted', path: 'spec.privileged', equals: false } },
];

const pspCommands = [
  { cmd: 'kubectl create -f ~/policy.yaml', goal: 'policy', note: bi('создаёт политику безопасности подов', 'creates the pod security policy') },
  { cmd: 'kubectl get podsecuritypolicies', note: bi('показывает политики и что они разрешают', 'lists the policies and what they allow') },
];

const nsCmd = { cmd: 'kubectl create namespace dev', note: bi('создаёт пространство имён dev', 'creates the dev namespace') };
const dryRun = 'kubectl create -f ~/pod.yaml --dry-run=server';
const dryRunCmd = { cmd: dryRun, note: bi('проверяет привилегированный под в API-сервере, ничего не создавая', 'checks the privileged pod in the API server without creating anything') };

export const ADMISSION: Task = {
  id: 'admission',
  title: bi('Не пустить привилегированные контейнеры', 'Keep privileged containers out'),
  situation: bi(
    'Привилегированный контейнер получает почти полный доступ к узлу, и ошибка или взлом в таком контейнере затрагивает все приложения на этом узле. Разработчики работают в пространстве имён dev, и API-сервер должен отклонять их поды с привилегированными контейнерами, не мешая системным компонентам кластера.',
    'A privileged container gets almost full access to its node, so a bug or a break-in inside it affects every application on that node. Developers work in the dev namespace, and the API server must reject their pods with privileged containers without getting in the way of the cluster’s system components.',
  ),
  features: ['kubelet-allow-privileged', 'security-context', 'security-context-deny', 'pod-security-policy', 'pod-security-admission', 'validating-admission-policy'],
  stops: [
    {
      version: 'v0.3',
      title: bi('Один флаг на весь кластер', 'One flag for the whole cluster'),
      explain: bi(
        'В v0.3 контейнер просит привилегии полем privileged: true, а флаг --allow_privileged у kubelet и API-сервера, по умолчанию выключенный, разрешает или запрещает такие контейнеры сразу на всём узле или во всём кластере. Разрешить привилегии системному агенту и запретить их разработчикам нельзя. Песочница этой эпохи запускает API-сервер с --allow_privileged=true, поэтому привилегированный под в ней создаётся.',
        'In v0.3 a container asks for privileges with privileged: true, and the --allow_privileged flag of the kubelet and the API server, off by default, allows or forbids such containers for a whole node or the whole cluster. Privileges cannot be given to a system agent and denied to developers. The sandbox of this era starts the API server with --allow_privileged=true, so a privileged pod is created there.',
      ),
      files: [podV1beta1],
      commands: [
        { cmd: 'kubecfg -c ~/pod.json create pods', goal: 'created', note: bi('создаёт привилегированный под', 'creates the privileged pod') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды', 'lists the pods') },
      ],
      goals: [
        { id: 'created', text: bi('При --allow_privileged=true привилегированный под priv принят.', 'With --allow_privileged=true the privileged pod priv is accepted.'), check: { type: 'exists', kind: 'Pod', labels: { app: 'priv' } } },
      ],
      easier: bi(
        'Привилегированные контейнеры хотя бы можно запретить флагом, и по умолчанию они запрещены.',
        'Privileged containers can at least be forbidden by a flag, and they are forbidden by default.',
      ),
      docs: [
        { label: bi('Флаги kubelet v0.3: allow_privileged', 'The v0.3 kubelet flags: allow_privileged'), url: KB('v0.3', 'cmd/kubelet/kubelet.go') },
        { label: bi('Типы API v1beta1 в v0.3: Container.Privileged', 'v1beta1 API types in v0.3: Container.Privileged'), url: KB('v0.3', 'pkg/api/v1beta1/types.go') },
      ],
    },
    {
      version: 'v0.17',
      title: bi('Модуль допуска SecurityContextDeny', 'The SecurityContextDeny admission plugin'),
      explain: bi(
        'В v0.17 у контейнера появилось поле securityContext и модуль допуска SecurityContextDeny. Модули допуска (admission plugins) API-сервер выполнял и раньше, с v0.9, а в v0.17 их список задаёт флаг --admission-control. Модуль SecurityContextDeny отклоняет под, если тот задаёт в securityContext пользователя (runAsUser) или метки SELinux. Песочница запускает API-сервер без этого модуля, поэтому под с runAsUser: 0 в ней создаётся, а в кластере с модулем API-сервер ответил бы ошибкой «SecurityContext.RunAsUser is forbidden».',
        'In v0.17 containers got the securityContext field and the SecurityContextDeny admission plugin. The API server had run admission plugins since v0.9; in v0.17 the --admission-control flag lists them. The SecurityContextDeny plugin rejects a pod that sets a user (runAsUser) or SELinux labels in securityContext. The sandbox starts the API server without this plugin, so a pod with runAsUser: 0 is created there, while in a cluster with the plugin the API server would answer “SecurityContext.RunAsUser is forbidden”.',
      ),
      files: [podV1beta3],
      commands: [
        { cmd: 'kubectl create -f ~/pod.json', goal: 'accepted', note: bi('создаёт под, который запускается от root', 'creates a pod that runs as root') },
        { cmd: 'kubectl get pod root -o json', goal: 'accepted', note: bi('показывает под root целиком, вместе с полем runAsUser', 'prints the whole pod root, the runAsUser field included') },
      ],
      goals: [
        { id: 'accepted', text: bi('API-сервер без модуля SecurityContextDeny принял под root с полем securityContext.runAsUser: 0.', 'Without the SecurityContextDeny plugin the API server accepted the pod root with securityContext.runAsUser: 0.'), check: { type: 'output', cmd: 'kubectl get pod root -o json', matches: '"runAsUser": 0' } },
      ],
      easier: bi(
        'Опасные настройки проверяет API-сервер при создании пода, а не узел при запуске контейнера.',
        'Dangerous settings are checked by the API server when the pod is created, not by the node when it starts the container.',
      ),
      docs: [
        { label: bi('Модуль SecurityContextDeny в v0.17', 'The SecurityContextDeny plugin in v0.17'), url: KB('v0.17.0', 'plugin/pkg/admission/securitycontext/scdeny/admission.go') },
        { label: bi('Флаги API-сервера v0.17', 'The v0.17 API server flags'), url: KB('v0.17.0', 'cmd/kube-apiserver/app/server.go') },
      ],
    },
    {
      version: 'v1.3',
      title: bi('PodSecurityPolicy: политика как объект', 'PodSecurityPolicy: a policy as an object'),
      explain: bi(
        'В v1.3 появился объект PodSecurityPolicy в группе extensions/v1beta1: он перечисляет, что разрешено подам, например привилегии, пользователь и виды томов. Разным пользователям можно разрешить разные политики через права доступа. Сам объект в v1.3–v1.5 выключен и включается флагом --runtime-config=extensions/v1beta1/podsecuritypolicy=true, а с v1.6 включён по умолчанию. Политики применяет модуль допуска PodSecurityPolicy, который перечисляют во флаге --admission-control; в песочнице этот модуль выключен, поэтому политика создаётся и читается, но поды не проверяет.',
        'v1.3 added the PodSecurityPolicy object in the extensions/v1beta1 group: it lists what pods are allowed to do, such as privileges, the user and the kinds of volumes. Different users can be allowed different policies through permissions. In v1.3–v1.5 the object itself is off and is turned on by --runtime-config=extensions/v1beta1/podsecuritypolicy=true; from v1.6 it is on by default. The policies are enforced by the PodSecurityPolicy admission plugin, listed in the --admission-control flag; the sandbox runs without this plugin, so the policy is created and read but checks no pods.',
      ),
      files: [psp('extensions/v1beta1')],
      commands: pspCommands,
      goals: pspGoals,
      needsFlag: '--runtime-config=extensions/v1beta1/podsecuritypolicy=true',
      easier: bi(
        'Правила хранятся объектом в API и меняются без перезапуска API-сервера, а системным компонентам можно выдать отдельную, более мягкую политику.',
        'The rules are stored as an API object and change without restarting the API server, and system components can be given a separate, looser policy.',
      ),
      docs: [
        { label: bi('Модули допуска в документации v1.3', 'Admission controllers in the v1.3 docs'), url: KB('v1.3.0', 'docs/admin/admission-controllers.md') },
        { label: bi('Список изменений v1.3', 'The v1.3 changelog'), url: CL(3) },
      ],
    },
    {
      version: 'v1.10',
      title: bi('PodSecurityPolicy в группе policy', 'PodSecurityPolicy in the policy group'),
      explain: bi(
        'В v1.10 PodSecurityPolicy переехала в группу policy/v1beta1, а версия в extensions/v1beta1 объявлена устаревшей. В манифесте меняется только apiVersion. В v1.21 PodSecurityPolicy объявили устаревшей целиком, потому что выбор политики по правам пользователя оказался слишком запутанным, и в v1.25 её удалили.',
        'In v1.10 PodSecurityPolicy moved to the policy/v1beta1 group, and the extensions/v1beta1 version was deprecated. Only apiVersion changes in the manifest. In v1.21 PodSecurityPolicy as a whole was deprecated, because choosing a policy through user permissions proved too confusing, and in v1.25 it was removed.',
      ),
      files: [psp('policy/v1beta1')],
      commands: pspCommands,
      goals: pspGoals,
      easier: bi(
        'Политика лежит в группе policy рядом с остальными политиками кластера.',
        'The policy sits in the policy group next to the cluster’s other policies.',
      ),
      docs: [
        { label: bi('Pod Security Policies в документации v1.10', 'Pod Security Policies in the v1.10 docs'), url: W('release-1.10', 'content/en/docs/concepts/policy/pod-security-policy.md') },
        { label: bi('Список изменений v1.10', 'The v1.10 changelog'), url: CL(10) },
      ],
    },
    {
      version: 'v1.25',
      title: bi('Pod Security Admission: уровень в метке пространства имён', 'Pod Security Admission: a level in a namespace label'),
      explain: bi(
        'В v1.25 PodSecurityPolicy удалили, а встроенный модуль Pod Security Admission стал стабильным и включён по умолчанию. Вместо своих политик он предлагает три заранее заданных уровня: privileged, baseline и restricted. Уровень задают меткой пространства имён pod-security.kubernetes.io/enforce, и уже уровень baseline запрещает привилегированные контейнеры. Проверить под, ничего не создавая, позволяет флаг --dry-run=server.',
        'In v1.25 PodSecurityPolicy was removed, and the built-in Pod Security Admission plugin became stable and is on by default. Instead of your own policies it offers three predefined levels: privileged, baseline and restricted. The level is set with the namespace label pod-security.kubernetes.io/enforce, and the baseline level already forbids privileged containers. The --dry-run=server flag checks a pod without creating anything.',
      ),
      files: [podV1, sysPod],
      commands: [
        { ...nsCmd, goal: 'label' },
        { cmd: 'kubectl label namespace dev pod-security.kubernetes.io/enforce=baseline', goal: 'label', note: bi('включает в пространстве имён dev уровень baseline', 'turns on the baseline level in the dev namespace') },
        { cmd: 'kubectl get namespace dev --show-labels', goal: 'label', note: bi('показывает метки пространства имён dev, среди них уровень Pod Security', 'shows the labels of the dev namespace, the Pod Security level among them') },
        { ...dryRunCmd, goal: 'denied' },
        sysCmd,
      ],
      goals: [
        { id: 'label', text: bi('У пространства имён dev стоит уровень baseline.', 'The dev namespace enforces the baseline level.'), check: { type: 'output', cmd: 'kubectl get namespace dev --show-labels', matches: 'pod-security\\.kubernetes\\.io/enforce=baseline' } },
        { id: 'denied', text: bi('Привилегированный под в пространстве имён dev отклонён по уровню baseline.', 'The privileged pod in the dev namespace is rejected by the baseline level.'), check: { type: 'output', cmd: dryRun, matches: 'violates PodSecurity "baseline' } },
        sysGoal,
      ],
      easier: bi(
        'Защита пространства имён включается одной меткой, без своих политик и без прав на их использование.',
        'Protecting a namespace takes one label, with no policies of your own and no permissions to use them.',
      ),
      docs: [
        { label: bi('Pod Security Admission в документации v1.25', 'Pod Security Admission in the v1.25 docs'), url: W('release-1.25', 'content/en/docs/concepts/security/pod-security-admission.md') },
        { label: bi('Анонс v1.25', 'The v1.25 release announcement'), url: 'https://kubernetes.io/blog/2022/08/23/kubernetes-v1-25-release/' },
      ],
    },
    {
      version: 'v1.30',
      title: bi('ValidatingAdmissionPolicy: своё правило на CEL', 'ValidatingAdmissionPolicy: a rule of your own in CEL'),
      explain: bi(
        'Заранее заданные уровни Pod Security Admission не покрывают правил вашей команды. В v1.30 стала стабильной ValidatingAdmissionPolicy: правило на языке выражений CEL проверяется в самом API-сервере, а объект ValidatingAdmissionPolicyBinding указывает, к каким пространствам имён правило применяется. Раньше для такого правила писали отдельный сервис проверки (admission webhook) и держали его в кластере.',
        'The predefined Pod Security Admission levels do not cover your team’s own rules. In v1.30 ValidatingAdmissionPolicy became stable: a rule in the CEL expression language is checked in the API server itself, and a ValidatingAdmissionPolicyBinding object names the namespaces the rule applies to. Such a rule used to need a separate validating service (an admission webhook) running in the cluster.',
      ),
      files: [vap, podV1, sysPod],
      commands: [
        { ...nsCmd, goal: 'policy' },
        { cmd: 'kubectl create -f ~/policy.yaml', goal: 'policy', note: bi('создаёт правило и его привязку к пространству имён dev', 'creates the rule and its binding to the dev namespace') },
        { ...dryRunCmd, goal: 'denied' },
        sysCmd,
      ],
      goals: [
        { id: 'policy', text: bi('В кластере есть ValidatingAdmissionPolicy no-privileged.', 'The cluster has a ValidatingAdmissionPolicy named no-privileged.'), check: { type: 'exists', kind: 'ValidatingAdmissionPolicy', name: 'no-privileged' } },
        { id: 'binding', text: bi('Привязка no-privileged-dev применяет правило к пространству имён dev.', 'The no-privileged-dev binding applies the rule to the dev namespace.'), check: { type: 'exists', kind: 'ValidatingAdmissionPolicyBinding', name: 'no-privileged-dev' } },
        { id: 'denied', text: bi('Привилегированный под в пространстве имён dev отклонён правилом.', 'The privileged pod in the dev namespace is rejected by the rule.'), check: { type: 'output', cmd: dryRun, matches: 'privileged containers are not allowed' } },
        sysGoal,
      ],
      failsBefore: {
        version: 'v1.25',
        cmd: 'kubectl create -f ~/policy.yaml',
        expect: 'no matches for kind "ValidatingAdmissionPolicy" in version "admissionregistration\\.k8s\\.io/v1"',
        explain: bi(
          'В v1.25 ValidatingAdmissionPolicy ещё нет: она появилась в альфа-версии в v1.26 и стала стабильной в v1.30. kubectl не находит этот вид объекта в API-сервере и ничего не создаёт.',
          'v1.25 has no ValidatingAdmissionPolicy yet: it appeared in alpha in v1.26 and became stable in v1.30. kubectl finds no such kind of object in the API server and creates nothing.',
        ),
      },
      easier: bi(
        'Своё правило допуска больше не требует отдельного сервиса: оно хранится объектом в API и вычисляется в API-сервере.',
        'A rule of your own no longer needs a separate service: it is stored as an API object and evaluated in the API server.',
      ),
      docs: [
        { label: bi('ValidatingAdmissionPolicy в документации v1.30', 'ValidatingAdmissionPolicy in the v1.30 docs'), url: W('release-1.30', 'content/en/docs/reference/access-authn-authz/validating-admission-policy.md') },
        { label: bi('Список изменений v1.30', 'The v1.30 changelog'), url: CL(30) },
      ],
    },
  ],
};
