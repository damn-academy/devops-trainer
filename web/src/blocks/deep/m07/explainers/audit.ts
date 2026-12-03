// deep.audit-book — the API server's log book. Every request of a short shift
// leaves an entry: alice's refused delete, bob's delete of the ConfigMap
// settings, a Deployment created under a Warn+Audit policy, alice's
// `kubectl auth can-i` and a Secret. The audit policy is an ordered rule list
// (the first matching rule wins) that sets the level of each entry: None
// writes nothing, Metadata writes who, what, which object, when, from where
// and the code, Request adds the request body, RequestResponse adds the
// answer. At the end the learner answers "who deleted settings, and by which
// binding" from the entry. Entries shown as JSON are the recorded events.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, rect, text, type Frame, type Params, type Scene } from '../../explainers/kit';
import { EV_ALICE, EV_BOB, EV_DEPLOY, EV_REVIEW } from './audit-events';

export type Level = 'None' | 'Metadata' | 'Request' | 'RequestResponse';
type ReqId = 'alice' | 'bob' | 'deploy' | 'review' | 'secret';
type RuleId = 'secrets' | 'reviews' | 'rest';

interface Req { id: ReqId; resource: string; line: string; code: number; who: string; event?: string }
export const REQS: Req[] = [
  { id: 'alice', resource: 'pods', line: 'delete pods/x -n shop', code: 403, who: 'admin → alice', event: EV_ALICE },
  { id: 'bob', resource: 'configmaps', line: 'delete configmaps/settings -n shop', code: 200, who: 'admin → bob', event: EV_BOB },
  { id: 'deploy', resource: 'deployments', line: 'create deployments/big -n shop', code: 201, who: 'admin', event: EV_DEPLOY },
  { id: 'review', resource: 'selfsubjectaccessreviews', line: 'create selfsubjectaccessreviews', code: 201, who: 'admin → alice', event: EV_REVIEW },
  { id: 'secret', resource: 'secrets', line: 'create secrets/db-pass -n shop', code: 201, who: 'admin' },
];

/** The first rule that matches the resource decides the level. */
export function levelOf(resource: string, p: Params): { rule: RuleId; level: Level } {
  if (resource === 'secrets') return { rule: 'secrets', level: String(p.secrets) as Level };
  if (resource === 'selfsubjectaccessreviews') return { rule: 'reviews', level: 'RequestResponse' };
  return { rule: 'rest', level: String(p.rest) as Level };
}

/** What an entry of this level contains. */
export function partsOf(level: Level): string[] {
  if (level === 'None') return [];
  return ['metadata', ...(level !== 'Metadata' ? ['requestObject'] : []), ...(level === 'RequestResponse' ? ['responseObject'] : [])];
}

interface Entry { req: ReqId; level: Level; stages: string[] }
interface S {
  entries: Entry[];
  current: ReqId | null;
  rule: RuleId | null;
  /** Fields to highlight in the current entry (the answer). */
  hot: string[];
}

function run(p: Params): Frame<S>[] {
  const frames: Frame<S>[] = [];
  const stages = p.received ? ['RequestReceived', 'ResponseComplete'] : ['ResponseComplete'];
  frames.push({ id: 'policy', focus: 'policy', caption: bi(
    'Слева политика аудита: список правил, которые сервер перебирает сверху вниз для каждого запроса, и первое подходящее правило задаёт уровень записи. Справа журнал, пока пустой. Сейчас по очереди придут пять запросов одной смены.',
    'On the left is the audit policy: a list of rules the server walks top to bottom for each request, and the first matching rule sets the entry’s level. On the right is the log, empty so far. Five requests of one shift will now arrive in turn.'),
  state: { entries: [], current: null, rule: null, hot: [] } });
  const entries: Entry[] = [];
  for (const r of REQS) {
    const { rule, level } = levelOf(r.resource, p);
    if (level !== 'None') entries.push({ req: r.id, level, stages });
    frames.push({ id: r.id, focus: level === 'None' ? `rule-${rule}` : 'book', caption: captionOf(r.id, level, rule, stages.length > 1), state: { entries: [...entries], current: r.id, rule, hot: [] } });
  }
  const bobIn = entries.some((e) => e.req === 'bob');
  frames.push({ id: 'answer', focus: 'book', caption: bobIn
    ? bi('Кто удалил ConfigMap settings? Запись отвечает, что запрос прислал admin, выдавая себя за bob (impersonatedUser), а разрешила его привязка RoleBinding bob-edit с ClusterRole edit. Это видно из полей user, impersonatedUser и authorization.k8s.io/reason.',
      'The shift’s question: who deleted the ConfigMap settings? The entry answers: admin sent the request acting as bob (impersonatedUser), and the RoleBinding bob-edit with the ClusterRole edit allowed it. The fields user, impersonatedUser and authorization.k8s.io/reason show this.')
    : bi('Кто удалил ConfigMap settings? Ответа нет, потому что правило для остальных запросов стоит на уровне None, и об удалении в журнале не осталось ни строки. Поэтому уровень ниже Metadata для изменений ставят редко.',
      'The shift’s question: who deleted the ConfigMap settings? There is no answer: the rule for the other requests is at level None, and the log has not a single line about the delete. This is why changes are rarely logged below Metadata.'),
  state: { entries: [...entries], current: bobIn ? 'bob' : null, rule: bobIn ? 'rest' : null, hot: bobIn ? ['user', 'impersonatedUser', 'reason'] : [] } });
  return frames;
}

function captionOf(r: ReqId, level: Level, rule: RuleId, received: boolean): Bi {
  if (level === 'None') return bi(`Запрос подходит под правило ${rule === 'secrets' ? 'для Secrets' : 'для остальных запросов'} с уровнем None, и сервер его выполняет, но в журнал ничего не пишет. Позже по журналу этот запрос уже не найти.`,
    `The request matches the rule ${rule === 'secrets' ? 'for Secrets' : 'for the other requests'} with level None, so the server carries it out but writes nothing to the log. Later this request cannot be found in the log.`);
  const st = received ? bi(' Строк по запросу две, при получении и после ответа.', ' Two lines per request: on arrival and after the answer.') : bi('', '');
  const lvl: Record<Level, Bi> = {
    None: bi('', ''),
    Metadata: bi('уровня Metadata с отправителем, действием, объектом, временем, адресом и кодом', 'at level Metadata with sender, action, object, time, address and code'),
    Request: bi('уровня Request, где к метаданным добавлено тело запроса', 'at level Request with metadata and the request body'),
    RequestResponse: bi('уровня RequestResponse с метаданными, телом запроса и телом ответа', 'at level RequestResponse with metadata, request body and answer body'),
  };
  const base: Record<ReqId, Bi> = {
    alice: bi(`alice пытается удалить под x в shop, и окно прав отказывает кодом 403. В журнал попадает запись ${lvl[level].ru}. В аннотации authorization.k8s.io/decision стоит forbid.${st.ru}`,
      `alice tries to delete the pod x in shop and gets 403. The log gets an entry ${lvl[level].en}. Its annotation authorization.k8s.io/decision is forbid.${st.en}`),
    bob: bi(`bob удаляет ConfigMap settings, и сервер отвечает 200. Запись ${lvl[level].ru}. В аннотации authorization.k8s.io/reason названа привязка, которая разрешила удаление.`,
      `bob deletes the ConfigMap settings, and the server answers 200. The entry is ${lvl[level].en}. The annotation authorization.k8s.io/reason names the binding that allowed it.`),
    deploy: bi(`Администратор создаёт Deployment big на семь реплик. Политика replicas-limit привязана с действиями Warn и Audit, поэтому объект создан, а в записи появилась аннотация validation.policy.admission.k8s.io/validation_failure.`,
      `The administrator creates the Deployment big with seven replicas. The policy replicas-limit is bound with the actions Warn and Audit, so the object is created, and the entry gets the annotation validation.policy.admission.k8s.io/validation_failure.`),
    review: bi(`alice спрашивает kubectl auth can-i list pods -n shop. Для таких проверок в политике есть отдельное правило с уровнем RequestResponse, поэтому в записи видны и вопрос, и ответ сервера allowed: true.`,
      `alice asks kubectl auth can-i list pods -n shop. The policy has a separate rule for such checks with level RequestResponse, so the entry shows both the question and the server’s answer allowed: true.`),
    secret: level === 'Metadata'
      ? bi(`Администратор создаёт Secret db-pass с паролем. Правило для Secrets стоит первым и пишет только метаданные: видно, кто и когда создал Secret, но не его содержимое.`,
        `The administrator creates the Secret db-pass with a password. The rule for Secrets comes first and writes only metadata: you see who created the Secret and when, but not its contents.`)
      : bi(`Администратор создаёт Secret db-pass. Правило для Secrets пишет запись ${lvl[level].ru}, и пароль из тела запроса попадает в журнал. Теперь его прочтёт каждый, у кого есть доступ к журналу, поэтому Secrets пишут не выше Metadata.`,
        `The administrator creates the Secret db-pass. The rule for Secrets writes an entry ${lvl[level].en}, and the password from the request body lands in the log. Anyone who reads the log sees it, so Secrets are logged at Metadata at most.`),
  };
  return base[r];
}

// ── Drawing ──────────────────────────────────────────────────────────────

const RULES: { id: RuleId; text: (p: Params) => string; note: Bi }[] = [
  { id: 'secrets', text: (p) => `- level: ${p.secrets}\n  resources: [secrets]`, note: bi('Secrets', 'Secrets') },
  { id: 'reviews', text: () => '- level: RequestResponse\n  resources: [selfsubjectaccessreviews]', note: bi('проверки прав', 'access reviews') },
  { id: 'rest', text: (p) => `- level: ${p.rest}\n  # всё остальное`, note: bi('всё остальное', 'everything else') },
];


export const auditScene: Scene<S> = {
  id: 'deep.audit-book',
  title: bi('Журнал аудита API-сервера, или кто, что и по какому праву сделал', 'The API server’s audit log: who did what, and by which right'),
  summary: bi(
    'Слева политика аудита, правила которой сервер перебирает сверху вниз. Подсвечено правило, сработавшее для текущего запроса. Справа журнал: каждая запись подписана уровнем и кодом ответа, а цветные полосы показывают, что в неё попало. Зелёная полоса означает метаданные, жёлтые означают тело запроса и тело ответа. Полный текст текущей записи выведен под схемой.',
    'On the left is the audit policy, whose rules the server walks top to bottom. The rule that matched the current request is highlighted. On the right is the log: each entry is labelled with its level and response code, and coloured stripes show what went into it. The green stripe means metadata, the yellow ones mean the request body and the answer body. The full text of the current entry is under the diagram.'),
  legend: [
    { cls: 'sw-ok', text: bi('метаданные: кто, что, когда, откуда, код', 'metadata: who, what, when, from where, the code') },
    { cls: 'sw-env', text: bi('тело запроса или ответа', 'the request or answer body') },
    { cls: 'sw-err', text: bi('в журнал попал пароль', 'a password got into the log') },
  ],
  knobs: [
    { id: 'secrets', label: bi('Уровень записи для Secrets (первое правило)', 'Level for Secrets (the first rule)'), kind: 'choice', default: 'Metadata', group: bi('Политика аудита', 'Audit policy'), options: (['None', 'Metadata', 'Request', 'RequestResponse'] as Level[]).map((l) => ({ id: l, label: bi(l, l) })) },
    { id: 'rest', label: bi('Уровень записи для всех остальных запросов (последнее правило)', 'Level for all other requests (the last rule)'), kind: 'choice', default: 'Metadata', group: bi('Политика аудита', 'Audit policy'), options: (['None', 'Metadata', 'Request', 'RequestResponse'] as Level[]).map((l) => ({ id: l, label: bi(l, l) })) },
    { id: 'received', label: bi('Записывать и стадию RequestReceived, когда запрос только получен', 'Also write the RequestReceived stage, when the request has just arrived'), kind: 'toggle', default: false, group: bi('Политика аудита', 'Audit policy') },
  ],
  asks: [
    {
      id: 'who',
      prompt: bi('По журналу нужно выяснить, кто удалил ConfigMap settings. Что покажет запись?', 'You need to find out from the log who deleted the ConfigMap settings. What will the entry show?'),
      options: [
        { id: 'bob', text: bi('Пользователя bob, и больше ничего', 'The user bob and nothing else') },
        { id: 'as', text: bi('Пользователя admin, который действовал от имени bob', 'The user admin acting as bob') },
        { id: 'none', text: bi('Ничего, потому что удаление прошло успешно', 'Nothing, because the delete succeeded') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'answer' && p.rest !== 'None',
      resolve: (f) => ((f.at(-1)!.state as S).hot.includes('impersonatedUser') ? 'as' : 'none'),
      why: bi('В тренажёре смену разыграл admin с флагом --as=bob. Журнал записывает обоих: в поле user настоящего отправителя, в поле impersonatedUser того, за кого он себя выдал. Права проверялись для bob.', 'In the trainer, admin played the shift with the flag --as=bob. The log records both: the real sender in user and the one he posed as in impersonatedUser. The permissions were checked for bob.'),
    },
    {
      id: 'secret',
      prompt: bi('Для Secrets поставлен уровень Request. Что окажется в журнале после создания Secret db-pass?', 'Secrets are set to level Request. What will be in the log after the Secret db-pass is created?'),
      options: [
        { id: 'meta', text: bi('Только кто и когда создал Secret', 'Only who created the Secret and when') },
        { id: 'body', text: bi('Тело запроса вместе с паролем', 'The request body with the password') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'secrets' && c.value === 'Request',
      resolve: (f) => (((f.at(-1)!.state as S).entries.find((e) => e.req === 'secret')?.level ?? 'None') === 'Metadata' ? 'meta' : 'body'),
      why: bi('Уровень Request записывает тело запроса целиком, а в теле Secret лежит пароль. Поэтому правило для Secrets ставят первым и на уровень Metadata.', 'Level Request writes the whole request body, and a Secret’s body holds the password. This is why the rule for Secrets goes first, at level Metadata.'),
    },
  ],
  cards: {
    policy: { title: bi('Политика аудита (Policy)', 'The audit policy (Policy)'), what: bi('Файл с упорядоченным списком правил. Для каждого запроса сервер берёт первое подходящее правило и пишет запись его уровня. Поле omitStages убирает лишние стадии.', 'A file with an ordered list of rules. For each request the server takes the first matching rule and writes an entry at its level. The omitStages field drops stages you do not need.'), who: bi('Пишет администратор кластера и передаёт серверу флагом --audit-policy-file.', 'The cluster administrator writes it and passes it with the --audit-policy-file flag.'), see: 'kube-apiserver --audit-policy-file=/etc/kubernetes/audit-policy.yaml' },
    'rule-secrets': { title: bi('Правило для Secrets', 'The rule for Secrets'), what: bi('Стоит первым, чтобы запросы к Secrets не попали под более подробное правило ниже. Уровень выше Metadata записал бы пароли в журнал.', 'It goes first so that requests to Secrets do not fall under a more detailed rule below. A level above Metadata would write passwords into the log.'), who: bi('Часть политики аудита.', 'Part of the audit policy.'), see: 'kubectl -n shop create secret generic db-pass --from-literal=password=s3cr3t' },
    'rule-reviews': { title: bi('Правило для проверок прав', 'The rule for access reviews'), what: bi('Записывает SelfSubjectAccessReview на уровне RequestResponse: в журнале виден и вопрос kubectl auth can-i, и ответ сервера с причиной.', 'Writes SelfSubjectAccessReviews at level RequestResponse: the log shows both the kubectl auth can-i question and the server’s answer with its reason.'), who: bi('Так настроена политика во вкладке тренажёра.', 'The trainer tab’s policy is set this way.'), see: 'kubectl auth can-i list pods -n shop --as=alice' },
    'rule-rest': { title: bi('Правило для остальных запросов', 'The rule for the rest'), what: bi('Последнее правило ловит всё, что не подошло под правила выше. Обычно это Metadata: видно, кто что сделал, а тела не раздувают журнал.', 'The last rule catches everything the rules above did not. Usually it is Metadata: you see who did what, and bodies do not bloat the log.'), who: bi('Часть политики аудита.', 'Part of the audit policy.'), see: 'cluster audit' },
    book: { title: bi('Журнал аудита', 'The audit log'), what: bi('Строки JSON вида Event из группы audit.k8s.io, по одной на стадию запроса. Поле stage называет стадию: RequestReceived при получении, ResponseComplete после ответа, ResponseStarted для долгих запросов вроде watch, Panic при сбое сервера.', 'JSON lines of kind Event from the group audit.k8s.io, one per request stage. The stage field names it: RequestReceived on arrival, ResponseComplete after the answer, ResponseStarted for long requests such as watch, Panic when the server fails.'), who: bi('Пишет kube-apiserver в файл из флага --audit-log-path или отправляет внешнему сервису через --audit-webhook-config-file.', 'kube-apiserver writes it to the file from --audit-log-path or sends it to an outside service through --audit-webhook-config-file.'), see: 'cluster audit' },
    entry: { title: bi('Запись журнала', 'A log entry'), what: bi('Одна строка JSON. В Metadata входят verb, requestURI, user, sourceIPs, objectRef, responseStatus.code, время и аннотации. Request добавляет requestObject, RequestResponse добавляет ещё responseObject.', 'One JSON line. Metadata holds verb, requestURI, user, sourceIPs, objectRef, responseStatus.code, the times and the annotations. Request adds requestObject; RequestResponse also adds responseObject.'), who: bi('Пишет kube-apiserver по правилу политики.', 'kube-apiserver writes it by the policy’s rule.'), see: 'cluster audit' },
    impersonation: { title: bi('Действие от чужого имени (--as)', 'Acting as someone else (--as)'), what: bi('Флаг --as просит сервер выполнить запрос от имени другого пользователя. Право на это (глагол impersonate) есть у администраторов. В журнале остаются оба: user и impersonatedUser.', 'The --as flag asks the server to run the request as another user. Administrators hold the permission for it (the verb impersonate). The log keeps both: user and impersonatedUser.'), who: bi('Флаг ставите вы; право выдаёт RBAC.', 'You set the flag; RBAC grants the right.'), see: 'kubectl -n shop delete configmap settings --as=bob' },
  },
  size: (n) => (n ? { w: 380, h: 820 } : { w: 800, h: 450 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    // The policy.
    const [px, py, pw] = n ? [8, 8, 364] : [16, 16, 250];
    const rk: SVGElement[] = [rect(px, py, pw, n ? 214 : 250, 'box-kernel', 8), text(px + 10, py + 18, 'audit-policy.yaml', 'dx-mono dx-small'), text(px + 10, py + 34, t(bi('первое подходящее правило решает', 'the first matching rule decides')), 'dx-small dx-muted')];
    g.append(el('policy', auditScene, '', ...rk));
    RULES.forEach((r, i) => {
      const y = py + 46 + i * (n ? 54 : 62);
      const on = st.rule === r.id;
      g.append(el(`rule-${r.id}`, auditScene, '', rect(px + 8, y, pw - 16, n ? 48 : 54, on ? 'chip-hit' : 'chip', 4),
        text(px + 16, y + 16, `${i + 1}. ${t(r.note)}`, 'dx-small'),
        text(px + 16, y + 31, r.text(v.p).split('\n')[0], 'dx-mono dx-small'),
        text(px + 16, y + 45, t({ ru: r.text(v.p).split('\n')[1], en: r.text(v.p).split('\n')[1].replace('всё остальное', 'everything else') }), 'dx-mono dx-small dx-muted')));
    });
    if (!n) g.append(el('impersonation', auditScene, '', rect(16, 284, 250, 70, 'box', 6),
      text(26, 302, t(bi('запросы смены прислал admin', 'admin sent the shift’s requests')), 'dx-small'),
      text(26, 318, 'kubectl … --as=bob', 'dx-mono dx-small'),
      text(26, 334, 'user: admin', 'dx-mono dx-small dx-muted'),
      text(26, 348, 'impersonatedUser: bob', 'dx-mono dx-small dx-muted')));
    // The book.
    const [bx, by, bw] = n ? [8, 232, 364] : [286, 16, 498];
    g.append(el('book', auditScene, '', rect(bx, by, bw, n ? 580 : 420, 'box-ns', 8), text(bx + 10, by + 18, t(bi('журнал аудита kube-apiserver', 'the kube-apiserver audit log')), 'dx-small dx-muted')));
    st.entries.forEach((e, i) => {
      const r = REQS.find((x) => x.id === e.req)!;
      const y = by + 30 + i * (n ? 108 : 76);
      const cur = st.current === e.req;
      const leak = e.req === 'secret' && e.level !== 'Metadata';
      const kids: SVGElement[] = [rect(bx + 8, y, bw - 16, n ? 100 : 70, cur ? 'box' : 'chip', 5),
        text(bx + 16, y + 16, `${e.level} · ${e.stages.join(' + ')}`, 'dx-mono dx-small'),
        text(bx + bw - 16, y + 16, String(r.code), `dx-mono dx-small ${r.code >= 400 ? 'dx-errt' : 'dx-okt'}`, 0, 'end'),
        text(bx + 16, y + 31, r.line, 'dx-mono dx-small'),
        text(bx + 16, y + 46, `user: ${r.who}`, `dx-mono dx-small${st.hot.includes('user') && cur ? ' dx-okt' : ' dx-muted'}`)];
      const parts = partsOf(e.level);
      const barW = (bw - 32) / 3;
      parts.forEach((part, j) => {
        const bxx = bx + 16 + j * (barW + 0);
        const yy = y + (n ? 58 : 54);
        kids.push(rect(bxx, yy, barW - 4, 12, part === 'metadata' ? 'box-ok' : leak ? 'box-err' : 'box-warn', 2));
        kids.push(text(bxx + 4, yy + 10, part, 'm07-tiny dx-mono'));
      });
      if (n) kids.push(text(bx + 16, y + 92, annotationOf(e.req), 'dx-mono m07-tiny dx-muted'));
      else kids.push(text(bx + bw - 16, y + 46, annotationOf(e.req), `dx-mono m07-tiny ${st.hot.includes('reason') && cur ? 'dx-okt' : 'dx-muted'}`, 0, 'end'));
      g.append(el('entry', auditScene, cur && f.id !== 'answer' ? 'dx-pop' : '', ...kids));
    });
  },
  below(f, p) {
    const cur = f.state.current;
    if (!cur) return null;
    const r = REQS.find((x) => x.id === cur)!;
    const { level } = levelOf(r.resource, p);
    if (level === 'None') return null;
    if (!r.event) return h('div.dx-below', {}, h('pre.dx-term', {}, t(bi('# Запись о Secret в тренажёре не записана. Её поля те же, что у записей выше, а на уровне Request и выше в requestObject лежит data с паролем.', '# The trainer has no recorded entry for the Secret. Its fields are those of the entries above; at level Request and above, requestObject holds data with the password.'))));
    const ev = JSON.parse(r.event);
    let note = '';
    if (ev.responseObject?.metadata?.managedFields) {
      delete ev.responseObject.metadata.managedFields;
      note = t(bi('# сокращено: убрано поле responseObject.metadata.managedFields\n', '# abridged: responseObject.metadata.managedFields removed\n'));
    }
    if (r.id !== 'review' && level !== 'Metadata') note += t(bi(`# Записанное событие сделано на уровне Metadata. На уровне ${level} в нём будет ещё ${level === 'Request' ? 'requestObject' : 'requestObject и responseObject'}.\n`, `# The recorded event was made at level Metadata. At level ${level} it would also hold ${level === 'Request' ? 'requestObject' : 'requestObject and responseObject'}.\n`));
    return h('div.dx-below', {}, h('pre.dx-term', {}, `$ cluster audit\n${note}${JSON.stringify(ev, null, 1)}`));
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const n = next.at(-1)!.state.entries.length;
    if (c.id === 'received') return p1.received ? bi('Теперь каждая запись получает две стадии: при получении запроса и после ответа. Журнал растёт вдвое.', 'Now each entry gets two stages: when the request arrives and after the answer. The log doubles in size.') : bi('Стадия RequestReceived снова пропускается, как в политике вкладки (omitStages).', 'The RequestReceived stage is skipped again, as in the tab’s policy (omitStages).');
    return bi(`Уровень правила изменился, и в журнале за смену ${n} ${n === 1 ? 'запись' : n >= 2 && n <= 4 ? 'записи' : 'записей'} из пяти запросов.`, `The rule’s level changed, and the shift’s log holds ${n} entries for five requests.`);
  },
};

function annotationOf(r: ReqId): string {
  switch (r) {
    case 'alice': return 'decision: forbid';
    case 'bob': return 'reason: RoleBinding "bob-edit/shop" …';
    case 'deploy': return 'validation_failure: replicas-limit';
    case 'review': return 'responseObject: allowed: true';
    default: return 'decision: allow';
  }
}
