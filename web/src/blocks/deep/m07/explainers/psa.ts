// deep.psa-bars — Pod Security Admission as three bars of increasing height on
// a namespace's door: privileged (no checks), baseline (known privilege
// escalations), restricted (baseline plus module 1's no_new_privs, dropped
// capabilities, non-root and seccomp). The namespace labels enforce, warn and
// audit each pick a level. Sample pods walk up one by one; the bar a pod
// cannot clear lights the field that stopped it. enforce refuses with the
// recorded text, warn admits with a warning, audit admits and annotates the
// audit event. Labelling a namespace with running violators only warns; a
// Deployment is never refused, its ReplicaSet bumps into the bar instead.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, mover, rect, text, type Frame, type Params, type Scene } from '../../explainers/kit';
import { PSA_LABEL_BASELINE, PSA_LABEL_RESTRICTED, psaFailedCreate, psaRefused, psaWarning, restrictedDetails } from './msg';

export type Level = 'none' | 'privileged' | 'baseline' | 'restricted';
type PodId = 'another' | 'web' | 'priv' | 'caps' | 'host' | 'old' | 'root';

interface Pod { id: PodId; special: string | null; ready: boolean; cmd: string }
export const PODS: Record<PodId, Pod> = {
  another: { id: 'another', special: null, ready: false, cmd: 'kubectl -n legacy run another --image=trainer/web:1.0' },
  web: { id: 'web', special: null, ready: true, cmd: 'kubectl apply -f web-restricted.yaml' },
  priv: { id: 'priv', special: 'privileged: true', ready: false, cmd: `kubectl -n legacy run priv --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"priv","image":"trainer/web:1.0","securityContext":{"privileged":true}}]}}'` },
  caps: { id: 'caps', special: 'capabilities.add: [NET_ADMIN]', ready: false, cmd: `kubectl -n legacy run caps --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"caps","image":"trainer/web:1.0","securityContext":{"capabilities":{"add":["NET_ADMIN"]}}}]}}'` },
  host: { id: 'host', special: 'hostPID: true', ready: false, cmd: `kubectl -n legacy run host --image=trainer/web:1.0 --overrides='{"spec":{"hostPID":true}}'` },
  old: { id: 'old', special: null, ready: false, cmd: 'kubectl -n legacy run old --image=trainer/web:1.0' },
  root: { id: 'root', special: 'hostNetwork: true', ready: false, cmd: `kubectl -n legacy run root --image=trainer/web:1.0 --overrides='{"spec":{"hostNetwork":true}}'` },
};
const NEW: PodId[] = ['another', 'web', 'priv', 'caps', 'host'];
const RUNNING: PodId[] = ['old', 'root'];

const BASELINE_DETAIL: Partial<Record<PodId, string>> = {
  priv: 'privileged (container "priv" must not set securityContext.privileged=true)',
  caps: 'non-default capabilities (container "caps" must not include "NET_ADMIN" in securityContext.capabilities.add)',
  host: 'host namespaces (hostPID=true)',
  root: 'host namespaces (hostNetwork=true)',
};

/**
 * The details PodSecurity prints for a pod at a level. Baseline texts are recorded
 * (priv, caps, host); restricted ones are recorded for plain pods. For the others the
 * order follows pod-security-admission/policy/registry.go (baseline checks first, then
 * restricted, each sorted by id), and the restricted capabilities check replaces the
 * baseline one (check_capabilities_restricted.go).
 */
export function details(pod: PodId, level: Level): string | null {
  const p = PODS[pod];
  if (level === 'none' || level === 'privileged' || p.ready) return null;
  if (level === 'baseline') return BASELINE_DETAIL[pod] ?? null;
  if (pod === 'caps') return restrictedDetails('caps').replace('capabilities.drop=["ALL"])', 'capabilities.drop=["ALL"]; container "caps" must not include "NET_ADMIN" in securityContext.capabilities.add)');
  const base = BASELINE_DETAIL[pod];
  return `${base ? `${base}, ` : ''}${restrictedDetails(pod)}`;
}
/** Which fields of the pod stop it at a level (lit on the bar and in the pod card). */
export function fieldsAt(pod: PodId, level: Level): string[] {
  const p = PODS[pod];
  if (level === 'none' || level === 'privileged' || p.ready) return [];
  const out = p.special ? [p.special.split(':')[0]] : [];
  if (level === 'baseline') return out;
  return [...out, 'allowPrivilegeEscalation', 'capabilities.drop', 'runAsNonRoot', 'seccompProfile'];
}

type Fate = 'wait' | 'refused' | 'warned' | 'admitted' | 'running';
interface S {
  pod: PodId | null;
  fates: Record<PodId, Fate>;
  /** Pods inside the namespace (running). */
  inside: PodId[];
  term: string | null;
  audit: string | null;
  deploy: 'none' | 'created' | 'failing' | 'ok';
}

const lv = (p: Params, k: string) => String(p[k] ?? 'none') as Level;

function run(p: Params): Frame<S>[] {
  const E = lv(p, 'enforce'), W = lv(p, 'warn'), A = lv(p, 'audit');
  const frames: Frame<S>[] = [];
  const fates = Object.fromEntries([...NEW.map((x) => [x, 'wait']), ...RUNNING.map((x) => [x, 'running'])]) as Record<PodId, Fate>;
  const base: S = { pod: null, fates, inside: [...RUNNING], term: null, audit: null, deploy: 'none' };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, term: null, audit: null, ...patch }, stop });
  };
  const labels = [E !== 'none' ? `enforce=${E}` : null, W !== 'none' ? `warn=${W}` : null, A !== 'none' ? `audit=${A}` : null].filter(Boolean).join(', ');
  const lb = labels ? { ru: `Метки (${labels})`, en: `The labels (${labels})` } : { ru: 'Метки, которых пока нет,', en: 'The labels, absent so far,' };
  push('door', bi(`Вход в legacy охраняют три планки: privileged без проверок, baseline, который закрывает известные способы захватить узел, и restricted с требованиями первого модуля сверх baseline. ${lb.ru} решают, что делает каждая планка.`,
    `Three barriers guard the namespace legacy: privileged with no checks, baseline against the known ways to seize the node, and restricted, which adds module 1’s requirements to baseline. ${lb.en} decide what each barrier does.`),
  'door', {});

  if (E === 'restricted' || E === 'baseline') {
    push('label', bi(`В legacy уже работают поды old и root, а root подключён к сети узла (hostNetwork). Метка enforce=${E} их не останавливает: сервер только предупреждает, какие работающие поды нарушают новый уровень. Проверка касается лишь новых подов.`,
      `The pods old and root are already running in legacy, and root is on the node’s network (hostNetwork). The label enforce=${E} does not stop them: the server only warns which running pods break the new level. The check applies to new pods only.`),
    'running', { term: E === 'restricted' ? PSA_LABEL_RESTRICTED : PSA_LABEL_BASELINE });
  }

  const inside = [...RUNNING];
  for (const id of NEW) {
    const pod = PODS[id];
    const refuse = details(id, E);
    const whatBi = pod.ready ? bi('под web, в котором заданы все поля restricted', 'the pod web with every restricted field set')
      : pod.special ? bi(`под ${id} с полем ${pod.special}`, `the pod ${id} with ${pod.special}`)
        : bi(`обычный под ${id} из образа trainer/web:1.0`, `the plain pod ${id} from the image trainer/web:1.0`);
    if (refuse) {
      fates[id] = 'refused';
      push(id, bi(`К двери подходит ${whatBi.ru}. Планку ${E} он не берёт, а на ней стоит метка enforce, поэтому сервер отказывает и называет каждое нарушенное требование. Пода нет ни в etcd, ни на узле.`,
        `Up comes ${whatBi.en}. It cannot clear the ${E} barrier, and that barrier carries the enforce label, so the server refuses and names every broken requirement. The pod is neither in etcd nor on a node.`),
      'pod', { pod: id, fates: { ...fates }, inside: [...inside], term: `$ ${pod.cmd}\n${psaRefused(id, E, refuse)}` },
      { tool: `$ ${pod.cmd}\n${psaRefused(id, E, refuse)}`,
        note: bi(`Каждое требование в скобках называет поле, которое нужно задать или убрать. Под проходит, когда в его securityContext все эти поля исправлены${E === 'restricted' ? ', как в манифесте web-restricted.yaml' : ''}.`,
          `Each requirement in parentheses names the field to set or remove. The pod passes once all of them are fixed in its securityContext${E === 'restricted' ? ', as in the manifest web-restricted.yaml' : ''}.`) });
      continue;
    }
    const warn = details(id, W);
    const aud = details(id, A);
    fates[id] = warn || aud ? 'warned' : 'admitted';
    inside.push(id);
    const out = [`$ ${pod.cmd}`, ...(warn ? [psaWarning(W, warn)] : []), `pod/${id} created`].join('\n');
    const cap: Bi = warn
      ? bi(`К двери подходит ${whatBi.ru}. Планку enforce он берёт, а планку ${W} с меткой warn нет. Сервер под пропускает, но kubectl печатает предупреждение со списком нарушений: так команду готовят к будущему ужесточению.`,
        `Up comes ${whatBi.en}. It clears the enforce barrier but not the ${W} barrier with the warn label. The server admits the pod, but kubectl prints a warning listing the violations: this is how a team is prepared for a stricter level.`)
      : aud
        ? bi(`К двери подходит ${whatBi.ru}. Планку enforce он берёт, а планку ${A} с меткой audit нет. Под проходит без предупреждения, а нарушение записывается в журнал аудита в аннотацию pod-security.kubernetes.io/audit-violations.`,
          `Up comes ${whatBi.en}. It clears the enforce barrier but not the ${A} barrier with the audit label. The pod passes silently, and the violation is written to the audit log in the annotation pod-security.kubernetes.io/audit-violations.`)
        : pod.ready
          ? bi('К двери подходит под web из манифеста web-restricted.yaml: он не запускается от root, запрещает повышать права (no_new_privs из первого модуля), сбрасывает все capabilities и включает профиль seccomp RuntimeDefault. Он берёт все три планки.',
            'Up comes the pod web from the manifest web-restricted.yaml: it does not run as root, forbids gaining privileges (module 1’s no_new_privs), drops every capability and turns on the seccomp profile RuntimeDefault. It clears all three barriers.')
          : bi(`К двери подходит ${whatBi.ru}. Все планки, на которых стоят метки, он берёт, и сервер пропускает его без замечаний.`,
            `Up comes ${whatBi.en}. It clears every barrier that carries a label, and the server admits it without remarks.`);
    push(id, cap, 'pod', { pod: id, fates: { ...fates }, inside: [...inside], term: out,
      audit: aud ? `pod-security.kubernetes.io/audit-violations: ${psaWarning(A, aud).replace('Warning: ', '')}` : null });
  }

  if (p.events === 'deploy') {
    const tmplWarn = details('another', E) ?? details('another', W);
    const level = details('another', E) ? E : W;
    push('deploy', bi('Вы создаёте Deployment api из обычного образа. Deployment — не под, и PodSecurity его не останавливает, даже если шаблон пода нарушает enforce: сервер только предупреждает, что поды по этому шаблону не пройдут.',
      'You create the Deployment api from the plain image. A Deployment is not a pod, so PodSecurity never stops it, even when the pod template breaks enforce: the server only warns that pods from this template will not pass.'),
    'deploy', { pod: null, deploy: 'created', term: ['$ kubectl -n legacy create deployment api --image=trainer/web:1.0', ...(tmplWarn ? [psaWarning(level, restrictedDetails('web'))] : []), 'deployment.apps/api created'].join('\n') });
    if (E === 'restricted') {
      push('rs', bi('Контроллер ReplicaSet пытается создать под api по шаблону, и этот под упирается в планку restricted. Отказ получает контроллер, а не вы: у Deployment остаётся ноль готовых подов, и причина видна только в событиях FailedCreate.',
        'The ReplicaSet controller tries to create an api pod from the template, and that pod bumps into the restricted level. The controller gets the refusal, not you: the Deployment hangs with zero ready pods, and the reason shows only in FailedCreate events.'),
      'rs', { deploy: 'failing', term: null },
      { tool: psaFailedCreate('restricted'),
        note: bi('Если Deployment создан, а подов нет, смотрите события ReplicaSet. Сообщение то же, что при отказе пода, только получил его контроллер.',
          'When a Deployment exists but has no pods, look at the ReplicaSet’s events. The message is the same as for a refused pod, only the controller received it.') });
    } else {
      push('rs', bi('Контроллер ReplicaSet создаёт под api по шаблону. Планку enforce этот под берёт, поэтому он появляется в пространстве имён, а предупреждение о более строгом уровне осталось в выводе kubectl create.',
        'The ReplicaSet controller creates an api pod from the template. The pod clears the enforce barrier, so it appears in the namespace, and the warning about the stricter level stayed in the output of kubectl create.'),
      'rs', { deploy: 'ok', term: null });
    }
  }
  return frames;
}

// ── Drawing ──────────────────────────────────────────────────────────────

const BARS: { level: Level; hgt: number }[] = [{ level: 'privileged', hgt: 6 }, { level: 'baseline', hgt: 58 }, { level: 'restricted', hgt: 112 }];

function podLines(id: PodId): { k: string; v: string }[] {
  const p = PODS[id];
  const r = p.ready;
  return [
    ...(p.special ? [{ k: p.special.split(':')[0], v: p.special.split(': ')[1] }] : []),
    { k: 'allowPrivilegeEscalation', v: r ? 'false' : '—' },
    { k: 'capabilities.drop', v: r ? '[ALL]' : '—' },
    { k: 'runAsNonRoot', v: r ? 'true' : '—' },
    { k: 'seccompProfile', v: r ? 'RuntimeDefault' : '—' },
  ];
}

const FATE_CLS: Record<Fate, string> = { wait: 'chip', refused: 'box-err', warned: 'box-warn', admitted: 'box-ok', running: 'box' };

export const psaScene: Scene<S> = {
  id: 'deep.psa-bars',
  title: bi('Три планки Pod Security на двери пространства имён', 'Three Pod Security barriers on a namespace’s door'),
  summary: bi(
    'Посередине дверь пространства имён legacy с тремя планками растущей высоты: privileged, baseline и restricted. Над планкой видно, какая метка пространства имён к ней относится: enforce отказывает, warn предупреждает, audit пишет в журнал. Слева очередь подов, вверху карточка пода с его полями безопасности. Поле, которое не даёт взять планку, подсвечено красным. Справа поды, которые работают внутри.',
    'In the middle is the door of the namespace legacy with three barriers of growing height: privileged, baseline and restricted. Above each barrier you see which namespace label applies to it: enforce refuses, warn warns, audit writes to the log. On the left is the queue of pods, at the top the pod card with its security fields. A field that keeps the pod from clearing a barrier is highlighted red. On the right are the pods running inside.'),
  legend: [
    { cls: 'sw-ok', text: bi('планку взял или под допущен', 'bar cleared or pod admitted') },
    { cls: 'sw-env', text: bi('нарушение, о котором только предупредили или записали в аудит', 'a violation that was only warned about or audited') },
    { cls: 'sw-err', text: bi('отказ по метке enforce', 'a refusal by the enforce label') },
  ],
  knobs: [
    { id: 'enforce', label: bi('Метка enforce: какой уровень отказывает', 'The enforce label: which level refuses'), kind: 'choice', default: 'baseline', group: bi('Метки пространства имён legacy', 'Labels of the namespace legacy'), options: [
      { id: 'none', label: bi('нет', 'none') }, { id: 'privileged', label: bi('privileged', 'privileged') }, { id: 'baseline', label: bi('baseline', 'baseline') }, { id: 'restricted', label: bi('restricted', 'restricted') }] },
    { id: 'warn', label: bi('Метка warn: о каком уровне предупреждать', 'The warn label: which level to warn about'), kind: 'choice', default: 'restricted', group: bi('Метки пространства имён legacy', 'Labels of the namespace legacy'), options: [
      { id: 'none', label: bi('нет', 'none') }, { id: 'baseline', label: bi('baseline', 'baseline') }, { id: 'restricted', label: bi('restricted', 'restricted') }] },
    { id: 'audit', label: bi('Метка audit: что записывать в журнал аудита', 'The audit label: what to write to the audit log'), kind: 'choice', default: 'none', group: bi('Метки пространства имён legacy', 'Labels of the namespace legacy'), options: [
      { id: 'none', label: bi('нет', 'none') }, { id: 'baseline', label: bi('baseline', 'baseline') }, { id: 'restricted', label: bi('restricted', 'restricted') }] },
    { id: 'events', label: bi('События', 'Events'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'deploy', label: bi('Создать Deployment api из обычного образа', 'Create the Deployment api from the plain image'), apply: (p) => ({ ...p, events: 'deploy' }), when: (p) => p.events !== 'deploy' },
  ],
  asks: [
    {
      id: 'running',
      prompt: bi('В legacy работают поды old и root, и оба нарушают restricted. Вы ставите метку enforce=restricted. Что станет с этими подами?', 'The pods old and root run in legacy, and both break restricted. You set the label enforce=restricted. What happens to these pods?'),
      options: [
        { id: 'stopped', text: bi('Сервер удалит их, раз они нарушают уровень', 'The server deletes them, since they break the level') },
        { id: 'kept', text: bi('Они продолжат работать, а сервер предупредит о нарушении', 'They keep running, and the server warns about the violation') },
        { id: 'refused', text: bi('Сервер не даст поставить метку, пока они работают', 'The server refuses the label while they run') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'enforce' && c.value === 'restricted',
      resolve: (f) => ((f[0].state as S).inside.includes('old') && f.some((x) => x.id === 'label') ? 'kept' : 'stopped'),
      why: bi('PodSecurity проверяет поды при создании, а работающие не трогает. При смене метки сервер только перечисляет нарушителей, и чинить их приходится вам.', 'PodSecurity checks pods when they are created and leaves running ones alone. When the label changes, the server only lists the violators, and fixing them is up to you.'),
    },
    {
      id: 'deploy',
      prompt: bi('В legacy стоит enforce=restricted. Вы создаёте Deployment api, в шаблоне пода которого нет securityContext. Что ответит сервер на kubectl create deployment?', 'legacy has enforce=restricted. You create the Deployment api from a plain pod without a securityContext. What will the server answer to kubectl create deployment?'),
      options: [
        { id: 'refused', text: bi('Откажет так же, как отказал поду', 'It refuses, as it refused the pod') },
        { id: 'created', text: bi('Создаст Deployment с предупреждением, а поды не появятся', 'It creates the Deployment with a warning, and no pods appear') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'deploy' && p.enforce === 'restricted',
      resolve: (f) => (f.some((x) => (x.state as S).deploy === 'failing') ? 'created' : 'refused'),
      why: bi('PodSecurity отказывает только подам, а для Deployment, Job и других владельцев шаблона лишь предупреждает. Отказ получает контроллер ReplicaSet, когда пытается создать под.', 'PodSecurity refuses only pods; for Deployments, Jobs and other template owners it only warns. The ReplicaSet controller gets the refusal when it tries to create a pod.'),
    },
    {
      id: 'caps',
      prompt: bi('В legacy стоит enforce=baseline. Под caps добавляет контейнеру capability NET_ADMIN, а в остальном обычный. Пустит ли его сервер?', 'legacy has enforce=baseline. The pod caps adds the capability NET_ADMIN to its container and is otherwise plain. Will the server admit it?'),
      options: [
        { id: 'yes', text: bi('Пустит, потому что baseline не требует сбрасывать capabilities', 'Yes, because baseline does not require dropping capabilities') },
        { id: 'no', text: bi('Не пустит, потому что NET_ADMIN не входит в набор по умолчанию', 'No, because NET_ADMIN is not in the default set') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'caps' && p.enforce === 'baseline',
      resolve: (f) => (f.find((x) => x.id === 'caps')?.stop ? 'no' : 'yes'),
      why: bi('Baseline не заставляет сбрасывать capabilities, но запрещает добавлять те, что сверх набора по умолчанию. NET_ADMIN позволяет менять сеть узла, поэтому сервер отказывает.', 'Baseline does not make you drop capabilities, but it forbids adding any beyond the default set. NET_ADMIN lets a container change the node’s network, so the server refuses.'),
    },
  ],
  cards: {
    door: { title: bi('Пространство имён legacy', 'The namespace legacy'), what: bi('Пространство имён, на котором три метки вида pod-security.kubernetes.io/<режим>=<уровень> включают проверку Pod Security. Других объектов для неё не нужно.', 'A namespace on which three labels of the form pod-security.kubernetes.io/<mode>=<level> turn on the Pod Security check. It needs no other objects.'), who: bi('Метки ставит администратор командой kubectl label namespace.', 'An administrator sets the labels with kubectl label namespace.'), see: 'kubectl get namespace legacy --show-labels' },
    'bar-privileged': { title: 'privileged', what: bi('На этом уровне ограничений нет, и под может всё, что позволяет узел. Его оставляют для системных пространств имён, где работают агенты узла.', 'The level with no restrictions: a pod may do whatever the node allows. It is kept for system namespaces where node agents run.'), who: bi('Действует по умолчанию, если меток нет.', 'It applies by default when there are no labels.'), see: 'kubectl label namespace legacy pod-security.kubernetes.io/enforce=privileged' },
    'bar-baseline': { title: 'baseline', what: bi('Запрещает известные способы получить права узла: privileged-контейнеры, общие с узлом пространства имён hostNetwork, hostPID и hostIPC, тома hostPath, порты узла и capabilities сверх набора по умолчанию, например NET_ADMIN.', 'Forbids the known ways to gain the node’s rights: privileged containers, the node’s namespaces hostNetwork, hostPID and hostIPC, hostPath volumes, host ports and capabilities beyond the default set, such as NET_ADMIN.'), who: bi('Подходит большинству приложений без изменений манифеста.', 'Most applications meet it without changing their manifest.'), see: 'kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=baseline' },
    'bar-restricted': { title: 'restricted', what: bi('Baseline и ещё четыре требования из первого модуля: runAsNonRoot (и runAsUser не 0), allowPrivilegeEscalation=false (это no_new_privs), сброс всех capabilities с разрешением вернуть только NET_BIND_SERVICE и профиль seccomp RuntimeDefault или Localhost. Тома допускаются только те, что не смотрят на узел: configMap, secret, emptyDir, projected, downwardAPI, persistentVolumeClaim, CSI и эфемерные.', 'Baseline plus four requirements from module 1: runAsNonRoot (and runAsUser not 0), allowPrivilegeEscalation=false (that is no_new_privs), dropping every capability with only NET_BIND_SERVICE allowed back, and the seccomp profile RuntimeDefault or Localhost. Only volumes that do not look into the node are allowed: configMap, secret, emptyDir, projected, downwardAPI, persistentVolumeClaim, CSI and ephemeral.'), who: bi('Требует securityContext в манифесте, как в web-restricted.yaml.', 'It needs a securityContext in the manifest, as in web-restricted.yaml.'), see: 'kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=restricted' },
    pod: { title: bi('Карточка пода', 'The pod card'), what: bi('Поля securityContext, которые проверяет PodSecurity. Прочерк значит, что поле не задано; красным подсвечено поле, которое не даёт взять планку с меткой enforce или warn.', 'The securityContext fields PodSecurity checks. A dash means the field is not set; red marks a field that keeps the pod from clearing a barrier with the enforce or warn label.'), who: bi('Поля пишет автор манифеста.', 'The manifest author writes the fields.'), see: 'kubectl explain pod.spec.containers.securityContext' },
    queue: { title: bi('Очередь подов', 'The pod queue'), what: bi('Поды, которые вы создаёте по очереди. Команда каждого видна в выводе под схемой.', 'The pods you create one after another. Each one’s command is in the output under the diagram.'), who: bi('Создаёте вы командами kubectl run и kubectl apply.', 'You create them with kubectl run and kubectl apply.'), see: 'kubectl -n legacy get pods' },
    running: { title: bi('Работающие поды', 'Running pods'), what: bi('Поды внутри пространства имён. Новая метка enforce их не останавливает, а лишь вызывает предупреждение со списком нарушений.', 'Pods inside the namespace. A new enforce label does not stop them; it only brings a warning listing the violations.'), who: bi('Их запустил kubelet после того, как сервер их допустил.', 'kubelet started them after the server admitted them.'), see: 'kubectl -n legacy get pods' },
    deploy: { title: bi('Deployment api и его ReplicaSet', 'The Deployment api and its ReplicaSet'), what: bi('PodSecurity не отказывает Deployment, а только предупреждает. Поды создаёт контроллер ReplicaSet, и отказ получает он; причина видна в событиях FailedCreate.', 'PodSecurity does not refuse a Deployment, it only warns. The ReplicaSet controller creates the pods and gets the refusal; the reason is in the FailedCreate events.'), who: bi('Deployment создаёте вы, ReplicaSet создаёт контроллер Deployment.', 'You create the Deployment; the Deployment controller creates the ReplicaSet.'), see: 'kubectl -n legacy get events --field-selector=reason=FailedCreate' },
  },
  size: (n) => (n ? { w: 380, h: 700 } : { w: 800, h: 430 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const E = lv(v.p, 'enforce'), W = lv(v.p, 'warn'), A = lv(v.p, 'audit');
    const cur = st.pod;
    // Pod card.
    const [px, py] = n ? [8, 8] : [196, 10];
    const pw = n ? 364 : 300;
    const lit = new Set(cur ? [...(st.fates[cur] === 'refused' ? fieldsAt(cur, E) : []), ...(st.fates[cur] === 'warned' ? [...fieldsAt(cur, W), ...fieldsAt(cur, A)] : [])] : []);
    const pl = cur ? podLines(cur) : [];
    const pkids: SVGElement[] = [rect(0, 0, pw, 26 + Math.max(4, pl.length) * 15, cur ? FATE_CLS[st.fates[cur]] : 'chip', 6),
      text(8, 16, cur ? `Pod ${cur} · trainer/web:1.0` : t(bi('под ещё не подошёл', 'no pod has reached the door yet')), 'dx-mono dx-small')];
    pl.forEach((l, i) => {
      if (lit.has(l.k)) pkids.push(rect(4, 22 + i * 15, pw - 8, 14, st.fates[cur!] === 'refused' ? 'box-err' : 'box-warn', 2));
      pkids.push(text(10, 33 + i * 15, `${l.k}: ${l.v}`, 'dx-mono dx-small'));
    });
    g.append(el('pod', psaScene, '', mover(cur && v.animate ? [n ? px : 20, py + 40] : undefined, [px, py], v, ...pkids)));
    // Queue (wide only).
    if (!n) {
      g.append(el('queue', psaScene, '', rect(16, 10, 164, 26 + NEW.length * 30, 'box-ns', 6), text(26, 26, t(bi('очередь', 'queue')), 'dx-small dx-muted'),
        ...NEW.flatMap((id, i) => [rect(26, 36 + i * 30, 144, 24, FATE_CLS[st.fates[id]], 4), text(34, 52 + i * 30, id, 'dx-mono dx-small'),
          text(162, 52 + i * 30, st.fates[id] === 'refused' ? '✕' : st.fates[id] === 'wait' ? '·' : '✓', 'dx-small', 0, 'end')])));
    }
    // The bars.
    const groundY = n ? 330 : 330;
    const bx = (i: number) => (n ? 30 + i * 112 : 210 + i * 96);
    g.append(el('door', psaScene, '', rect(n ? 8 : 196, n ? 170 : 150, n ? 364 : 300, n ? 200 : 220, 'box-ns', 8),
      text(n ? 16 : 204, n ? 186 : 166, t(bi('дверь пространства имён legacy', 'the door of the namespace legacy')), 'dx-small dx-muted')));
    BARS.forEach((b, i) => {
      const modes = [E === b.level ? 'enforce' : null, W === b.level ? 'warn' : null, A === b.level ? 'audit' : null].filter(Boolean) as string[];
      const fail = cur && b.level !== 'privileged' ? fieldsAt(cur, b.level).length > 0 : false;
      const cls = !cur ? 'box' : !fail ? 'box-ok' : modes.includes('enforce') ? 'box-err' : modes.length ? 'box-warn' : 'box';
      const x = bx(i);
      const kids: SVGElement[] = [rect(x, groundY - b.hgt, 76, b.hgt, cls, 3), text(x + 38, groundY + 16, b.level, 'dx-mono dx-small', 0, 'middle')];
      modes.forEach((m, j) => kids.push(rect(x, groundY - b.hgt - 20 - j * 18, 76, 16, m === 'enforce' ? 'box-kernel' : 'chip', 3), text(x + 38, groundY - b.hgt - 8 - j * 18, m, 'dx-mono dx-small', 0, 'middle')));
      if (cur && fail && b.level !== 'privileged') {
        const why = fieldsAt(cur, b.level)[0];
        kids.push(text(x + 38, groundY - 6, why.length > 12 ? why.slice(0, 11) + '…' : why, 'dx-mono m07-tiny', 0, 'middle'));
      }
      g.append(el(`bar-${b.level}`, psaScene, '', ...kids));
    });
    // Inside the namespace.
    const [ix, iy, iw] = n ? [8, 390, 364] : [520, 10, 264];
    const pods = [...st.inside, ...(st.deploy === 'ok' ? ['api-7f98bcb695-ctdrf'] : [])];
    const ih = 40 + pods.length * 28 + (st.deploy !== 'none' ? 56 : 0);
    g.append(el('running', psaScene, '', rect(ix, iy, iw, Math.max(ih, n ? 120 : 410), 'box-ns', 8),
      text(ix + 10, iy + 18, t(bi('внутри legacy работают', 'running inside legacy')), 'dx-small dx-muted'),
      ...pods.flatMap((id, i) => {
        const pid = id as PodId;
        const warnRun = RUNNING.includes(pid) && fieldsAt(pid, E).length > 0;
        const cls = st.fates[pid] === 'warned' || warnRun ? 'box-warn' : 'box-ok';
        return [rect(ix + 10, iy + 30 + i * 28, iw - 20, 22, cls, 4), text(ix + 18, iy + 45 + i * 28, `pod/${id}${PODS[pid]?.special ? ` · ${PODS[pid].special.split(':')[0]}` : ''}`, 'dx-mono dx-small')];
      })));
    if (st.deploy !== 'none') {
      const dy = iy + 40 + pods.length * 28;
      g.append(el('deploy', psaScene, st.deploy === 'failing' ? 'dx-shake' : '', rect(ix + 10, dy, iw - 20, 46, st.deploy === 'failing' ? 'box-err' : 'box-ok', 4),
        text(ix + 18, dy + 17, 'deployment.apps/api  0/1', 'dx-mono dx-small'),
        text(ix + 18, dy + 34, st.deploy === 'failing' ? 'replicaset/api-7f98bcb695: FailedCreate' : 'replicaset/api-7f98bcb695', 'dx-mono dx-small dx-muted')));
    }
  },
  below(f) {
    const parts = [f.state.term, f.state.audit ? `${t(bi('# журнал аудита, аннотация события', '# audit log, event annotation'))}\n${f.state.audit}` : null].filter(Boolean);
    return parts.length ? h('div.dx-below', {}, h('pre.dx-term', {}, parts.join('\n\n'))) : null;
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const refused = next.filter((x) => x.stop && NEW.includes(x.id as PodId)).length;
    if (c.id === 'enforce') return bi(`Метка enforce теперь ${p1.enforce}, и из пяти новых подов сервер не пускает ${refused}.`, `The enforce label is now ${p1.enforce}, and the server refuses ${refused} of the five new pods.`);
    if (c.id === 'warn') return bi(`Метка warn теперь ${p1.warn}: она не меняет, кого пускают, а только добавляет предупреждения.`, `The warn label is now ${p1.warn}: it does not change who is admitted, it only adds warnings.`);
    return bi(`Метка audit теперь ${p1.audit}: нарушители проходят без предупреждения, а нарушение попадает в журнал аудита.`, `The audit label is now ${p1.audit}: violators pass silently, and the violation goes to the audit log.`);
  },
};
