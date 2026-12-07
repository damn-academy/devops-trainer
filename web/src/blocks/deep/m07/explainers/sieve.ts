// deep.stamp-sieve — admission after the authorization desk, drawn as a conveyor.
// Six sample objects (Deployments with different replica counts and
// namespaces, pods with images from registry.lab and Docker Hub, with and
// without the label team) pass the stations in the real order: the stamp
// (MutatingAdmissionPolicy writes fields, the new lines light up), the schema
// check, the sieve (ValidatingAdmissionPolicy evaluates a CEL expression per
// sample) and, in part 'all', the outside clerk (a validating webhook called
// over the network). Survivors are written to etcd. Every answer under the
// drawing is the recorded text of kube-apiserver 1.37.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, line, mover, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';
import { NO_SUCH_KEY, VAP_TYPO, WEBHOOK_GONE, created, vapAuditAnnotation, vapDenied, vapWarning } from './msg';

type Kind = 'deployment' | 'pod';
export interface Sample { id: string; kind: Kind; name: string; ns: string; replicas?: number; image: string; labels: Record<string, string>; cmd: string }

export const SAMPLES: Sample[] = [
  { id: 'd-small', kind: 'deployment', name: 'small', ns: 'shop', replicas: 2, image: 'trainer/web:1.0', labels: { app: 'small' }, cmd: 'kubectl -n shop create deployment small --image=trainer/web:1.0 --replicas=2' },
  { id: 'd-big', kind: 'deployment', name: 'big', ns: 'shop', replicas: 7, image: 'trainer/web:1.0', labels: { app: 'big' }, cmd: 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7' },
  { id: 'd-blog', kind: 'deployment', name: 'big', ns: 'blog', replicas: 7, image: 'trainer/web:1.0', labels: { app: 'big' }, cmd: 'kubectl -n blog create deployment big --image=trainer/web:1.0 --replicas=7' },
  { id: 'p-lab', kind: 'pod', name: 'lab', ns: 'shop', image: 'registry.lab/web:1.0', labels: { run: 'lab' }, cmd: 'kubectl -n shop run lab --image=registry.lab/web:1.0' },
  { id: 'p-hub', kind: 'pod', name: 'hub', ns: 'shop', image: 'nginx:1.29', labels: { run: 'hub' }, cmd: 'kubectl -n shop run hub --image=nginx:1.29' },
  { id: 'p-other', kind: 'pod', name: 'other', ns: 'shop', image: 'trainer/web:1.0', labels: { run: 'other', team: 'blog' }, cmd: 'kubectl -n shop run other --image=trainer/web:1.0 --labels=team=blog' },
];

export type ExprId = 'replicas' | 'registry' | 'teamNe' | 'teamHas' | 'needTeam';
interface Expr { id: ExprId; cel: string; kind: Kind; policy: string; message: (s: Sample) => string; label: Bi }
export const EXPRS: Record<ExprId, Expr> = {
  replicas: { id: 'replicas', cel: 'object.spec.replicas <= 5', kind: 'deployment', policy: 'replicas-limit', message: () => 'no more than 5 replicas', label: bi('не больше пяти реплик', 'at most five replicas') },
  registry: { id: 'registry', cel: "object.spec.containers.all(c, c.image.startsWith('registry.lab/'))", kind: 'pod', policy: 'our-registry', message: () => 'images must come from registry.lab', label: bi('образы только из registry.lab', 'images only from registry.lab') },
  teamNe: { id: 'teamNe', cel: "object.metadata.labels.team != ''", kind: 'deployment', policy: 'team-label', message: (s) => `deployment ${s.name} has no team label`, label: bi("метка team не пустая (labels.team != '')", "the team label is not empty (labels.team != '')") },
  teamHas: { id: 'teamHas', cel: 'has(object.metadata.labels.team)', kind: 'deployment', policy: 'team-label', message: (s) => `deployment ${s.name} has no team label`, label: bi('метка team есть (has)', 'the team label exists (has)') },
  needTeam: { id: 'needTeam', cel: "has(object.metadata.labels) && 'team' in object.metadata.labels", kind: 'pod', policy: 'need-team', message: () => 'pods need a team label', label: bi('у пода есть метка team', 'the pod has a team label') },
};

type Verdict = 'skip' | 'true' | 'false' | 'error';
/** Evaluates the CEL expression of the sieve for one (already stamped) sample. */
export function evaluate(e: ExprId, s: Sample): Verdict {
  const x = EXPRS[e];
  if (x.kind !== s.kind) return 'skip';
  switch (e) {
    case 'replicas': return (s.replicas ?? 1) <= 5 ? 'true' : 'false';
    case 'registry': return s.image.startsWith('registry.lab/') ? 'true' : 'false';
    case 'teamNe': return 'team' in s.labels ? (s.labels.team !== '' ? 'true' : 'false') : 'error';
    default: return 'team' in s.labels ? 'true' : 'false';
  }
}

/** The stamp: MutatingAdmissionPolicy team-stamp sets team=shop on new pods in shop (it overrides team=blog, recorded). */
export function stamp(s: Sample, on: boolean): { s: Sample; added: string[] } {
  if (!on || s.kind !== 'pod' || s.ns !== 'shop') return { s, added: [] };
  return { s: { ...s, labels: { ...s.labels, team: 'shop' } }, added: ['team'] };
}

type Fate = 'pending' | 'skip' | 'pass' | 'warn' | 'audit' | 'denied' | 'webhook' | 'stored';
interface Item { s: Sample; added: string[]; verdict: Verdict | null; fate: Fate; out: string | null }
type Station = 'belt' | 'stamp' | 'schema' | 'sieve' | 'webhook' | 'etcd';
interface S {
  items: Item[];
  at: Station;
  /** Lines of the terminal under the drawing. */
  term: string[];
  audit: string[];
}

export type Part = 'vap' | 'all';

/** The sieve's expression: part 'vap' offers the four presets of its lesson, part 'all' adds need-team. */
export const exprOf = (p: Params): ExprId => (p.part === 'all' ? p.exprAll : p.expr) as ExprId;
const objRu = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? 'объект' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'объекта' : 'объектов');

const bindingName = (e: ExprId, ns: string) => `${EXPRS[e].policy}-${ns}`;

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const part = (p.part === 'all' ? 'all' : 'vap') as Part;
  const e = exprOf(p);
  const action = String(p.action) as 'Deny' | 'Warn' | 'Audit';
  const ns = String(p.ns);
  const stampOn = part === 'all' && !!p.stamp;
  const hook = part === 'all' ? String(p.webhook) : 'none';
  const frames: Frame<S>[] = [];
  const items0: Item[] = SAMPLES.map((s) => ({ s, added: [], verdict: null, fate: 'pending', out: null }));
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : { items: items0, at: 'belt' as Station, term: [], audit: [] };
    frames.push({ id, caption, focus, state: { ...prev, ...patch }, stop });
  };

  if (broken.has('typo')) {
    push('apply', bi('Вы применяете политику, в выражении которой забыта закрывающая скобка. Сервер компилирует выражение CEL ещё при записи политики и отказывается её принимать, поэтому сито так и не встаёт на конвейер.',
      'You apply a policy whose expression is missing a closing parenthesis. The server compiles the CEL expression when the policy is written and refuses it, so the sieve never takes its place on the conveyor.'),
    'sieve', { at: 'sieve' },
    { tool: `$ kubectl apply -f broken.yaml\n${VAP_TYPO}`,
      note: bi('Ошибку синтаксиса сервер ловит сразу и показывает место стрелкой под выражением. Ошибки другого рода, например обращение к метке, которой у объекта нет, проявляются позже, при проверке конкретного объекта.',
        'The server catches a syntax error at once and points at the place under the expression. Errors of another kind, such as reading a label the object does not have, show up later, when a particular object is checked.') });
    return frames;
  }

  push('belt', bi(`Шесть объектов уже прошли окна паспортного контроля и прав: у отправителя есть право их создавать. Теперь их ждут станции допуска. Сито проверяет выражение «${t(EXPRS[e].label)}» и привязано к пространству имён ${ns}.`,
    `Six objects have passed the passport desk and the authorization desk: the sender may create them. Now the admission stations await them. The sieve checks the expression “${t(EXPRS[e].label)}” and is bound to the namespace ${ns}.`),
  'belt', { at: 'belt' });

  let items = items0;
  if (part === 'all') {
    if (stampOn) {
      items = items.map((it) => { const st = stamp(it.s, true); return { ...it, s: st.s, added: st.added }; });
      push('stamp', bi('Первым работает штамп, MutatingAdmissionPolicy team-stamp. Она ставит метку team: shop на каждый новый под в shop, и новые строки подсвечены. У пода other была метка team: blog, и штамп её перезаписал.',
        'The stamp works first: the MutatingAdmissionPolicy team-stamp puts the label team: shop on every new pod in shop, and the new lines are highlighted. The pod other had the label team: blog, and the stamp overwrote it.'),
      'stamp', { items, at: 'stamp' });
    } else {
      push('stamp', bi('Штамп MutatingAdmissionPolicy выключен, и объекты проходят станцию изменения без правок. Включённый штамп дописал бы свои поля до всех проверок.',
        'The MutatingAdmissionPolicy stamp is off, so the objects pass the mutation station unchanged. A stamp that is on would add its fields before any check.'),
      'stamp', { at: 'stamp' });
    }
  }

  push('schema', bi('Станция схемы сверяет каждый объект со схемой его вида: число реплик не отрицательное, у контейнера есть имя и образ. Все шесть объектов составлены верно и проходят дальше.',
    'The schema station checks each object against the schema of its kind: the replica count is not negative, the container has a name and an image. All six objects are well formed and move on.'),
  'schema', { at: 'schema' });

  // The sieve.
  const x = EXPRS[e];
  const bname = bindingName(e, ns);
  const term: string[] = [];
  const audit: string[] = [];
  items = items.map((it) => {
    if (it.s.ns !== ns) return { ...it, verdict: 'skip' as Verdict, fate: 'skip' as Fate };
    const v = evaluate(e, it.s);
    if (v === 'skip' || v === 'true') return { ...it, verdict: v, fate: (v === 'skip' ? 'skip' : 'pass') as Fate };
    const msg = v === 'error' ? NO_SUCH_KEY : x.message(it.s);
    if (action === 'Deny') return { ...it, verdict: v, fate: 'denied' as Fate, out: vapDenied(it.s.kind, it.s.name, x.policy, bname, msg) };
    if (action === 'Warn') return { ...it, verdict: v, fate: 'warn' as Fate, out: vapWarning(x.policy, bname, msg) };
    audit.push(`${it.s.kind}/${it.s.name}: validation.policy.admission.k8s.io/validation_failure=${vapAuditAnnotation(x.policy, bname, msg, ['Audit'])}`);
    return { ...it, verdict: v, fate: 'audit' as Fate };
  });
  const matched = items.filter((it) => it.verdict && it.verdict !== 'skip');
  const failed = matched.filter((it) => it.verdict !== 'true');
  const errored = failed.filter((it) => it.verdict === 'error');
  const sieveCap = (): Bi => {
    if (!matched.length) return bi(`Сито пропускает всех, не проверяя: правило «${x.label.ru}» касается вида ${x.kind === 'pod' ? 'Pod' : 'Deployment'} в ${ns}, а таких объектов на конвейере нет.`,
      `The sieve lets everything through unchecked: the rule “${x.label.en}” applies to ${x.kind === 'pod' ? 'Pods' : 'Deployments'} in ${ns}, and there are none on the conveyor.`);
    const names = failed.map((it) => it.s.name).join(', ');
    if (errored.length) return action === 'Deny'
      ? bi(`Выражение читает labels.team, а у ${names} такой метки нет, и вычисление завершается ошибкой no such key. С failurePolicy: Fail ошибка означает отказ, поэтому такие объекты не допущены, хотя правило о них ничего не решило.`,
        `The expression reads labels.team, but ${names} have no such label, and evaluation ends with the error no such key. With failurePolicy: Fail an error means a refusal, so these objects are refused although the rule decided nothing about them.`)
      : bi(`Выражение читает labels.team, а у ${names} такой метки нет, и вычисление завершается ошибкой. Ошибка считается нарушением, но привязка в режиме ${action}, поэтому объекты проходят, а нарушение ${action === 'Warn' ? 'попадает в предупреждение' : 'записывается в журнал аудита'}.`,
        `The expression reads labels.team, but ${names} have no such label, and evaluation ends with an error. The error counts as a violation, but the binding is in ${action} mode, so the objects pass, and the violation ${action === 'Warn' ? 'goes into a warning' : 'is written to the audit log'}.`);
    if (!failed.length) return bi(`Сито вычисляет выражение для каждого объекта вида ${x.kind === 'pod' ? 'Pod' : 'Deployment'} в ${ns}, и для всех ответ true. Объекты других видов и из других пространств имён проходят мимо сита.`,
      `The sieve evaluates the expression for each ${x.kind === 'pod' ? 'Pod' : 'Deployment'} in ${ns}, and every answer is true. Objects of other kinds and from other namespaces pass by the sieve.`);
    if (action === 'Deny') return bi(`Сито вычисляет выражение для каждого подходящего объекта. Для ${names} ответ false, и они выпадают с сообщением из политики. Объекты других видов и из других пространств имён сито не проверяет.`,
      `The sieve evaluates the expression for every matching object. For ${names} the answer is false, and they fall out with the policy’s message. The sieve does not check objects of other kinds or from other namespaces.`);
    if (action === 'Warn') return bi(`Для ${names} ответ false, но привязка в режиме Warn: объект создаётся, а kubectl печатает предупреждение. Так новое правило пробуют на живом кластере, никого не останавливая.`,
      `For ${names} the answer is false, but the binding is in Warn mode: the object is created, and kubectl prints a warning. This is how a new rule is tried on a live cluster without stopping anyone.`);
    return bi(`Для ${names} ответ false, но привязка в режиме Audit: объект создаётся без предупреждения, а нарушение записывается в журнал аудита API-сервера. Разработчик ничего не заметит.`,
      `For ${names} the answer is false, but the binding is in Audit mode: the object is created silently, and the violation is written to the API server’s audit log. The developer notices nothing.`);
  };
  push('sieve', sieveCap(), 'sieve', { items, at: 'sieve', audit: [...audit] });

  // The webhook.
  if (part === 'all') {
    const reaching = items.filter((it) => it.fate !== 'denied');
    if (hook === 'none') {
      push('webhook', bi('Внешнего проверяющего, вебхука, в кластере нет, и станция пустует. Когда он настроен, сервер отправляет ему каждый подходящий объект по сети и ждёт ответа.',
        'There is no outside clerk, a webhook, in the cluster, so the station stands empty. When one is configured, the server sends every matching object to it over the network and waits for the answer.'),
      'webhook', { at: 'webhook' });
    } else if (hook === 'fail') {
      items = items.map((it) => (it.fate !== 'denied' && it.s.kind === 'deployment' ? { ...it, fate: 'webhook' as Fate, out: WEBHOOK_GONE } : it));
      push('webhook', bi('Вебхук guard проверяет все Deployment, но его сервис удалили. Сервер не может до него дозвониться, а failurePolicy: Fail велит в этом случае отказывать. Поэтому не создаётся ни один Deployment, даже безупречный, а поды проходят мимо.',
        'The webhook guard checks every Deployment, but its service was deleted. The server cannot reach it, and failurePolicy: Fail says to refuse in that case. So not a single Deployment is created, not even a flawless one, while pods pass by.'),
      'webhook', { items, at: 'webhook' },
      reaching.some((it) => it.s.kind === 'deployment')
        ? { tool: `$ kubectl -n shop create deployment web --image=trainer/web:1.0\n${WEBHOOK_GONE}`,
          note: bi('Такой отказ узнают по словам failed calling webhook: объект в порядке, сломан внешний проверяющий. Чинят его сервис или временно ставят failurePolicy: Ignore.',
            'You recognise this refusal by the words failed calling webhook: the object is fine, the outside clerk is broken. You fix its service or set failurePolicy: Ignore for a while.') }
        : undefined);
    } else {
      push('webhook', bi('Сервис вебхука guard по-прежнему удалён, но теперь failurePolicy: Ignore. Сервер не дозвонился, пропускает объекты без внешней проверки и только пишет об этом в свой журнал.',
        'The webhook guard’s service is still deleted, but now failurePolicy: Ignore. The server could not reach it, lets the objects through without the outside check and only notes it in its log.'),
      'webhook', { at: 'webhook' });
    }
  }

  // Store and answer.
  for (const it of items) {
    term.push(`$ ${it.s.cmd}`);
    if (it.fate === 'denied' || it.fate === 'webhook') term.push(it.out!);
    else {
      if (it.fate === 'warn') term.push(it.out!);
      term.push(created(it.s.kind, it.s.name));
    }
  }
  items = items.map((it) => (it.fate === 'denied' || it.fate === 'webhook' ? it : { ...it, fate: 'stored' as Fate }));
  const stored = items.filter((it) => it.fate === 'stored').length;
  push('etcd', stored === SAMPLES.length
    ? bi('Все шесть объектов прошли станции и записаны в etcd. Под каждым kubectl напечатал ответ сервера: строку created, а в режиме Warn перед ней ещё и предупреждение.',
      'All six objects passed the stations and are written to etcd. For each one kubectl printed the server’s answer: the created line and, in Warn mode, a warning before it.')
    : bi(`В etcd записаны ${stored} ${objRu(stored)} из шести. Под схемой собраны ответы сервера для каждой команды: отказы с именем политики и привязки или строка created.`,
      `${stored} of the six objects are written to etcd. Under the diagram are the server’s answers to every command: refusals naming the policy and the binding, or the created line.`),
  'etcd', { items, at: 'etcd', term });
  return frames;
}

// ── Drawing ──────────────────────────────────────────────────────────────

const STATIONS = (part: Part): Station[] => (part === 'all' ? ['stamp', 'schema', 'sieve', 'webhook', 'etcd'] : ['schema', 'sieve', 'etcd']);

const LABEL: Record<Station, Bi> = {
  belt: bi('конвейер', 'conveyor'),
  stamp: bi('штамп: MutatingAdmissionPolicy', 'stamp: MutatingAdmissionPolicy'),
  schema: bi('проверка схемы', 'schema check'),
  sieve: bi('сито: ValidatingAdmissionPolicy', 'sieve: ValidatingAdmissionPolicy'),
  webhook: bi('внешний проверяющий: вебхук', 'outside clerk: webhook'),
  etcd: bi('etcd', 'etcd'),
};

function sampleLines(it: Item): { text: string; hot: boolean }[] {
  const s = it.s;
  const out = [
    { text: `${s.kind === 'pod' ? 'Pod' : 'Deployment'} ${s.name}`, hot: false },
    { text: `ns: ${s.ns}`, hot: false },
    s.kind === 'deployment' ? { text: `replicas: ${s.replicas}`, hot: false } : { text: s.image, hot: false },
  ];
  for (const [k, v] of Object.entries(s.labels)) out.push({ text: `${k}: ${v}`, hot: it.added.includes(k) });
  return out;
}

const VERDICT: Record<Verdict, string> = { skip: '—', true: 'true', false: 'false', error: 'error' };
const FATE_CLS: Record<Fate, string> = { pending: 'box', skip: 'box', pass: 'box-ok', warn: 'box-warn', audit: 'box-warn', denied: 'box-err', webhook: 'box-err', stored: 'box-ok' };

export const sieveScene: Scene<S> = {
  id: 'deep.stamp-sieve',
  title: bi('Штамп и сито, или политики допуска на конвейере', 'The stamp and the sieve: admission policies on a conveyor'),
  summaryFor: (p) => (p.part === 'all' ? undefined : bi(
    'После окна прав объекты движутся по конвейеру через станции допуска в том порядке, в каком их проходит настоящий запрос. Под каждой станцией стоят шесть образцов с их полями. Зелёная рамка значит, что объект прошёл, жёлтая — что прошёл с предупреждением или записью в журнал аудита, красная — что получил отказ. Под образцом сито пишет результат выражения: true, false или error.',
    'After the authorization desk the objects ride a conveyor through the admission stations in the order a real request passes them. Six samples with their fields stand under the stations. A green frame means the object passed, yellow that it passed with a warning or an audit record, red that it was refused. Under each sample the sieve writes the expression’s result: true, false or error.')),
  titleFor: (p) => (p.part === 'all' ? undefined : bi('Сито на конвейере, или проверяющие политики допуска', 'The sieve on a conveyor: validating admission policies')),
  summary: bi(
    'После окна прав объекты движутся по конвейеру через станции допуска в том порядке, в каком их проходит настоящий запрос. Под каждой станцией стоят шесть образцов с их полями. Подсвеченные строки дописал штамп. Зелёная рамка значит, что объект прошёл, жёлтая — что прошёл с предупреждением или записью в журнал аудита, красная — что получил отказ. Под образцом сито пишет результат выражения: true, false или error.',
    'After the authorization desk the objects ride a conveyor through the admission stations in the order a real request passes them. Six samples with their fields stand under the stations. Highlighted lines were added by the stamp. A green frame means the object passed, yellow that it passed with a warning or an audit record, red that it was refused. Under each sample the sieve writes the expression’s result: true, false or error.'),
  legend: [
    { cls: 'sw-ok', text: bi('прошёл станцию или записан в etcd', 'passed the station or written to etcd') },
    { cls: 'sw-env', text: bi('прошёл с предупреждением или записью в аудит', 'passed with a warning or an audit record') },
    { cls: 'sw-err', text: bi('отказ: объект в etcd не попадёт', 'refused: the object will not reach etcd') },
  ],
  knobs: [
    { id: 'part', label: bi('Часть', 'Part'), kind: 'choice', default: 'vap', hidden: true },
    { id: 'expr', label: bi('Какое правило проверяет сито', 'Which rule the sieve checks'), kind: 'choice', default: 'replicas', group: bi('Сито: ValidatingAdmissionPolicy', 'Sieve: ValidatingAdmissionPolicy'), when: (p) => p.part !== 'all', options: (['replicas', 'registry', 'teamNe', 'teamHas'] as ExprId[]).map((id) => ({ id, label: EXPRS[id].label })) },
    { id: 'exprAll', label: bi('Какое правило проверяет сито', 'Which rule the sieve checks'), kind: 'choice', default: 'needTeam', group: bi('Сито: ValidatingAdmissionPolicy', 'Sieve: ValidatingAdmissionPolicy'), when: (p) => p.part === 'all', options: (['needTeam', 'replicas', 'registry', 'teamNe', 'teamHas'] as ExprId[]).map((id) => ({ id, label: EXPRS[id].label })) },
    { id: 'action', label: bi('Что делать с нарушителем (validationActions)', 'What to do with a violator (validationActions)'), kind: 'choice', default: 'Deny', group: bi('Сито: ValidatingAdmissionPolicy', 'Sieve: ValidatingAdmissionPolicy'), options: [
      { id: 'Deny', label: bi('Deny: отказать', 'Deny: refuse') },
      { id: 'Warn', label: bi('Warn: пустить с предупреждением', 'Warn: admit with a warning') },
      { id: 'Audit', label: bi('Audit: пустить с пометкой в журнале аудита (седьмой урок)', 'Audit: admit with a note in the audit log (lesson 7)') }] },
    { id: 'ns', label: bi('В каком пространстве имён действует привязка', 'Which namespace the binding covers'), kind: 'choice', default: 'shop', group: bi('Сито: ValidatingAdmissionPolicy', 'Sieve: ValidatingAdmissionPolicy'), options: [
      { id: 'shop', label: bi('shop', 'shop') }, { id: 'blog', label: bi('blog', 'blog') }] },
    { id: 'stamp', label: bi('Штамп ставит team: shop на новые поды в shop', 'The stamp puts team: shop on new pods in shop'), kind: 'toggle', default: true, group: bi('Штамп и вебхук', 'Stamp and webhook'), when: (p) => p.part === 'all' },
    { id: 'webhook', label: bi('Внешний проверяющий для Deployment', 'The external validator for Deployments'), kind: 'choice', default: 'none', group: bi('Штамп и вебхук', 'Stamp and webhook'), when: (p) => p.part === 'all', options: [
      { id: 'none', label: bi('не настроен', 'not configured') },
      { id: 'fail', label: bi('сервис удалён, failurePolicy: Fail', 'service deleted, failurePolicy: Fail') },
      { id: 'ignore', label: bi('сервис удалён, failurePolicy: Ignore', 'service deleted, failurePolicy: Ignore') }] },
  ],
  breaks: [
    { id: 'typo', label: bi('В выражении сита забыта закрывающая скобка', 'The sieve’s expression is missing a closing parenthesis') },
  ],
  asks: [
    {
      id: 'warn',
      prompt: bi('Сито проверяет «не больше пяти реплик», привязка переведена в режим Warn. Что будет с Deployment big на семь реплик в shop?', 'The sieve checks “at most five replicas”, and the binding is switched to Warn. What happens to the Deployment big with seven replicas in shop?'),
      options: [
        { id: 'denied', text: bi('Сервер откажет, как и раньше', 'The server refuses it, as before') },
        { id: 'warn', text: bi('Deployment создастся, а kubectl напечатает предупреждение', 'The Deployment is created, and kubectl prints a warning') },
        { id: 'silent', text: bi('Deployment создастся без предупреждения', 'The Deployment is created silently') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'action' && c.value === 'Warn' && p.expr === 'replicas' && p.ns === 'shop',
      resolve: (f) => { const it = (f.at(-1)!.state as S).items.find((x) => x.s.id === 'd-big'); return it?.out?.startsWith('Warning') ? 'warn' : it?.fate === 'denied' ? 'denied' : 'silent'; },
      why: bi('Режим Warn не останавливает запрос: сервер добавляет к ответу предупреждение, и kubectl печатает его перед строкой created. Без предупреждения объект создаётся в режиме Audit.', 'Warn mode does not stop the request: the server adds a warning to the answer, and kubectl prints it before the created line. The object is created silently in Audit mode.'),
    },
    {
      id: 'stamp-first',
      prompt: bi('Сито требует у пода метку team, штамп ставит team: shop. У пода lab метки team не было. Пропустит ли его сито?', 'The sieve requires a team label on pods, and the stamp puts team: shop. The pod lab had no team label. Will the sieve let it through?'),
      options: [
        { id: 'yes', text: bi('Пропустит, потому что сито видит объект уже со штампом', 'Yes, because the sieve sees the object after the stamp') },
        { id: 'no', text: bi('Не пропустит, потому что сито проверяет то, что написал пользователь', 'No, because the sieve checks what the user wrote') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'sieve' && p.part === 'all' && !!p.stamp && exprOf(p) === 'needTeam',
      resolve: (f) => ((f.at(-1)!.state as S).items.find((x) => x.s.id === 'p-lab')?.fate === 'denied' ? 'no' : 'yes'),
      why: bi('Изменяющие политики работают раньше проверяющих. Сито получает объект таким, каким его оставил штамп, поэтому лишний отказ из-за метки, которую кластер сам бы поставил, не случается.', 'Mutating policies run before validating ones. The sieve receives the object as the stamp left it, so there is no needless refusal over a label the cluster would have set itself.'),
    },
  ],
  cards: {
    belt: { title: bi('Конвейер допуска', 'The admission conveyor'), what: bi('Цепочка станций, которую запрос на запись проходит после окна прав: сначала изменяющие, потом проверка схемы, потом проверяющие. Чтение по этому конвейеру не идёт.', 'The chain of stations a write request passes after the authorization desk: mutating ones first, then the schema check, then validating ones. Reads do not ride this conveyor.'), who: bi('Станции включаются флагом kube-apiserver --enable-admission-plugins; политики и вебхуки добавляет администратор.', 'The kube-apiserver flag --enable-admission-plugins turns the stations on; an administrator adds policies and webhooks.'), see: 'kubectl get validatingadmissionpolicies,mutatingadmissionpolicies' },
    stamp: { title: 'MutatingAdmissionPolicy', what: bi('Изменяющая политика описывает выражением CEL, какие поля дописать в объект. Политика team-stamp ставит метку team: shop на новые поды в shop и перезаписывает другое значение этой метки.', 'A mutating policy: a CEL expression describes which fields to add to the object. The policy team-stamp puts the label team: shop on new pods in shop and overwrites any other value of that label.'), who: bi('Пишет администратор, а MutatingAdmissionPolicyBinding указывает, где она действует.', 'An administrator writes it, and a MutatingAdmissionPolicyBinding says where it applies.'), see: 'kubectl -n shop get pod order --show-labels' },
    schema: { title: bi('Проверка схемы', 'The schema check'), what: bi('Сервер сверяет объект со схемой его вида, то есть проверяет типы полей, допустимые значения и обязательные поля. При ошибке он отвечает кодом 422 и называет поле.', 'The server checks the object against its kind’s schema: field types, allowed values, required fields. An error here is code 422 with the field name.'), who: bi('Схему задаёт сам Kubernetes.', 'Kubernetes defines the schema.'), see: 'kubectl explain deployment.spec.replicas' },
    sieve: { title: 'ValidatingAdmissionPolicy', what: bi('Проверяющая политика: выражение CEL вычисляется для каждого подходящего объекта, true пропускает, false и ошибка не пропускают. Правило на deployments не видит команду kubectl scale: она идёт через подресурс deployments/scale, и в тренажёре команда scale до шести реплик прошла при пределе в пять.', 'A validating policy: a CEL expression is evaluated for every matching object; true lets it through, false or an error does not. A rule on deployments does not see kubectl scale: it goes through the subresource deployments/scale, and in the trainer scaling to nine replicas passed under a limit of five.'), who: bi('Пишет администратор; ValidatingAdmissionPolicyBinding задаёт пространства имён и validationActions.', 'An administrator writes it; a ValidatingAdmissionPolicyBinding sets the namespaces and validationActions.'), see: 'kubectl -n shop scale deployment small --replicas=9' },
    webhook: { title: bi('Вебхук допуска', 'An admission webhook'), what: bi('Внешняя программа, которой сервер отправляет объект по сети запросом AdmissionReview и ждёт ответа. Пока она недоступна, failurePolicy решает: Fail отказывает всем, Ignore пропускает всех.', 'An outside program the server sends the object to over the network in an AdmissionReview request and waits for. While it is unreachable, failurePolicy decides: Fail refuses everyone, Ignore lets everyone through.'), who: bi('Ставят инструменты политик, например Kyverno или OPA Gatekeeper; объект ValidatingWebhookConfiguration говорит серверу, куда звонить.', 'Policy tools such as Kyverno or OPA Gatekeeper install it; a ValidatingWebhookConfiguration object tells the server where to call.'), see: 'kubectl get validatingwebhookconfigurations' },
    etcd: { title: 'etcd', what: bi('Хранилище объектов. Сюда попадает только то, что прошло все станции.', 'The object store. Only what passed every station gets here.'), who: bi('Пишет в него только kube-apiserver.', 'Only kube-apiserver writes to it.'), see: 'kubectl -n shop get deploy,pods' },
    sample: { title: bi('Образец', 'A sample'), what: bi('Объект, который отправила команда kubectl. В рамке его поля; подсвеченные строки дописал штамп, под рамкой стоит результат выражения сита.', 'An object a kubectl command sent. The frame holds its fields; highlighted lines were added by the stamp, and the sieve’s result stands under the frame.'), who: bi('Создаёте вы; команда каждого образца видна в выводе под схемой.', 'You create it; each sample’s command is in the output under the diagram.'), see: 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7' },
    expr: { title: bi('Выражение CEL', 'The CEL expression'), what: bi('Короткое выражение на языке CEL, которое сервер вычисляет для объекта. В нём доступны object и request. Обращение к отсутствующей метке через точку даёт ошибку no such key, а has() проверяет, есть ли поле.', 'A short CEL expression the server evaluates for the object. It sees object and request. Reading a missing label with a dot gives the error no such key, while has() checks whether the field exists.'), who: bi('Пишет автор политики в spec.validations[].expression.', 'The policy author writes it in spec.validations[].expression.'), see: 'kubectl explain validatingadmissionpolicy.spec.validations' },
  },
  size: (n) => (n ? { w: 380, h: 760 } : { w: 800, h: 470 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const part = (v.p.part === 'all' ? 'all' : 'vap') as Part;
    const sts = STATIONS(part);
    const reached = (s: Station) => ['belt', ...sts].indexOf(st.at) >= ['belt', ...sts].indexOf(s);
    // Stations: a row of gates across the top (wide) or a column at the left (phone).
    const gate = (_s: Station, i: number): [number, number, number, number] => n
      ? [8, 10 + i * 46, 364, 38]
      : [16 + i * (768 / sts.length), 12, 768 / sts.length - 10, 62];
    sts.forEach((s, i) => {
      const [x, y, w, hh] = gate(s, i);
      const off = (s === 'stamp' && !v.p.stamp) || (s === 'webhook' && v.p.webhook === 'none');
      const cls = s === 'etcd' ? 'box-kernel' : st.at === s && f.stop ? 'box-err' : reached(s) ? 'box-ok' : 'box';
      const kids: SVGElement[] = [rect(x, y, w, hh, cls), text(x + 8, y + 16, t(LABEL[s]), 'dx-small', n ? 0 : Math.floor(w / 6))];
      const room = n ? 58 : Math.floor((w - 16) / 7.3);
      const cel = EXPRS[exprOf(v.p)].cel;
      const crowded = !n && sts.length > 4;
      if (s === 'sieve') kids.push(text(x + 8, y + (n ? 31 : crowded ? 45 : 48), cel.length > room ? cel.slice(0, room - 2) + '…' : cel, 'dx-mono dx-small dx-muted'));
      if (s === 'sieve' && !n) kids.push(crowded
        ? text(x + 8, y + 58, `${v.p.action} · ${v.p.ns}`, 'dx-mono m07-tiny dx-muted')
        : text(x + w - 6, y + 16, `${v.p.action} · ${v.p.ns}`, 'dx-mono dx-small dx-muted', 0, 'end'));
      if (s === 'webhook') kids.push(text(x + 8, y + (n ? 31 : 48), v.p.webhook === 'none' ? t(bi('не настроен', 'not configured')) : `failurePolicy: ${v.p.webhook === 'fail' ? 'Fail' : 'Ignore'}`, 'dx-mono dx-small dx-muted'));
      if (s === 'stamp') kids.push(text(x + 8, y + (n ? 31 : 48), v.p.stamp ? 'labels.team = "shop"' : t(bi('выключена', 'off')), 'dx-mono dx-small dx-muted'));
      g.append(el(s === 'sieve' ? 'sieve' : s, sieveScene, off ? 'pale' : '', ...kids));
    });
    // The conveyor line under the stations.
    if (!n) {
      g.append(el('belt', sieveScene, '', rect(16, 84, 768, 10, 'chip', 5),
        ...sts.map((_, i) => line([16 + (i + 1) * (768 / sts.length) - 5, 80], [16 + (i + 1) * (768 / sts.length) - 5, 98], 'wire-thin'))));
    }
    // Samples.
    const station = st.at;
    const idx = Math.max(0, sts.indexOf(station as Station));
    st.items.forEach((it, k) => {
      const lines = sampleLines(it);
      const w = n ? 176 : 124, hh = 18 + lines.length * 13;
      const col = n ? k % 2 : k;
      const row = n ? Math.floor(k / 2) : 0;
      const baseY = n ? 10 + sts.length * 46 + 10 + row * 122 : 120;
      const fallen = it.fate === 'denied' || it.fate === 'webhook';
      const to: Pt = n ? [8 + col * 188, baseY + (fallen ? 12 : 0)] : [16 + k * 128, baseY + (fallen ? 165 : 0)];
      const from: Pt | undefined = v.animate ? (n ? [to[0], to[1] - 12] : [to[0], baseY]) : undefined;
      const fate = station === 'belt' || (station === 'stamp' || station === 'schema') ? 'pending' : it.fate;
      const kids: SVGElement[] = [rect(0, 0, w, hh, FATE_CLS[fate], 5)];
      lines.forEach((l, i) => {
        if (l.hot) kids.push(rect(3, 6 + i * 13, w - 6, 13, 'chip-hit', 2));
        kids.push(text(5, 16 + i * 13, l.text.length > (n ? 27 : 21) ? l.text.slice(0, n ? 26 : 20) + '…' : l.text, `dx-mono ${n ? 'dx-small' : 'm07-tiny'}${i === 0 ? '' : ' dx-muted'}`));
      });
      if (it.verdict && sts.indexOf('sieve') <= idx) {
        const vcls = it.verdict === 'true' ? 'dx-okt' : it.verdict === 'skip' ? 'dx-muted' : 'dx-errt';
        kids.push(text(w / 2, hh + 14, it.verdict === 'skip' ? t(bi('мимо сита', 'past the sieve')) : `→ ${VERDICT[it.verdict]}`, `dx-mono dx-small ${vcls}`, 0, 'middle'));
      }
      if (fate === 'warn' || fate === 'audit') kids.push(text(w - 6, 14, fate === 'warn' ? 'Warning' : 'audit', 'dx-mono dx-small', 0, 'end'));
      if (fallen) kids.push(text(w - 6, 14, '✕', 'dx-small dx-errt', 0, 'end'));
      g.append(el('sample', sieveScene, fallen ? 'dx-shake' : '', mover(fallen ? from : undefined, to, v, ...kids)));
    });
    if (!n) {
      g.append(text(16, 266, t(bi('ниже лежат объекты, которые не допущены', 'below lie the objects that were refused')), 'dx-small dx-muted'));
      g.append(path('M16 274 H784', 'wire-dash'));
    }
    if (!n && st.audit.length) g.append(el('sieve', sieveScene, '', rect(16, 400, 768, 54, 'box-warn', 4),
      text(24, 416, t(bi('журнал аудита: аннотация на событии запроса', 'audit log: an annotation on the request event')), 'dx-small'),
      text(24, 432, st.audit[0].length > 118 ? st.audit[0].slice(0, 116) + '…' : st.audit[0], 'dx-mono dx-small dx-muted')));
  },
  below(f) {
    if (!f.state.term.length && !f.state.audit.length) return null;
    const parts: string[] = [...f.state.term];
    if (f.state.audit.length) parts.push('', t(bi('# журнал аудита, аннотации событий', '# audit log, event annotations')), ...f.state.audit);
    return h('div.dx-below', {}, h('pre.dx-term', {}, parts.join('\n')));
  },
  delta(_prev, next, c, _p0, p1) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'ns') return bi(`Привязка теперь действует в ${p1.ns}: объекты из другого пространства имён проходят мимо сита, не проверяясь.`, `The binding now covers ${p1.ns}: objects from the other namespace pass by the sieve unchecked.`);
    if (c.kind === 'param' && c.id === 'webhook' && p1.webhook === 'fail') return bi('Вебхук с failurePolicy: Fail недоступен, и ни один Deployment больше не создаётся.', 'The webhook with failurePolicy: Fail is unreachable, and no Deployment is created any more.');
    if (c.kind === 'param' && c.id === 'stamp') return p1.stamp ? bi('Штамп включён: новые поды в shop получают метку team: shop до проверок.', 'The stamp is on: new pods in shop get the label team: shop before the checks.') : bi('Штамп выключен: поды попадают на сито такими, какими их написал пользователь.', 'The stamp is off: pods reach the sieve as the user wrote them.');
    if (c.kind === 'param' && (c.id === 'expr' || c.id === 'exprAll' || c.id === 'action')) {
      const refused = last.items.filter((x) => x.fate === 'denied').length;
      return bi(`Сито проверяет новое правило, и отказов теперь ${refused}.`, `The sieve checks the new rule, and there are now ${refused} refusals.`);
    }
    return null;
  },
};
