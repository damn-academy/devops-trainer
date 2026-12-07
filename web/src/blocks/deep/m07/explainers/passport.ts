// deep.passport-control — the first window of module 3's reception desk opens
// up into a passport desk. kubectl brings a document; the clerk keeps no list
// of people, it only checks documents it can verify (the stamp of the
// cluster's certificate authority, the API server's own signature on a
// ServiceAccount token, the identity provider's signature and the
// AuthenticationConfiguration for OIDC), against its own clock and, for a
// ServiceAccount, against the account's uid. Then it writes an identity card
// (username, groups, uid) that the request carries to the next window, where
// RBAC decides. Any failure here is 401; a missing right there is 403.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';
import { FORBIDDEN_ALICE, FORBIDDEN_ANON, FORBIDDEN_CI, SA_UID, UNAUTHORIZED, WHOAMI_ALICE, WHOAMI_CI } from './msg';

export type Doc = 'cert' | 'sa' | 'oidc' | 'fake' | 'none';
type Clock = 'now' | 'min20' | 'days2';
type Status = 'wait' | 'run' | 'ok' | 'fail';

interface Check { id: string; label: Bi; fields: string[]; status: Status }
interface IdCard { user: string; uid?: string; groups: string[] }

interface S {
  docAt: 'kubectl' | 'hand';
  checks: Check[];
  /** Document fields the clerk reads now. */
  reading: string[];
  card: IdCard | null;
  cardAt: 'desk' | 'rights' | null;
  verdict: '401' | '403' | 'pass' | null;
  /** Output of a command under the drawing. */
  term: string | null;
}

const CLOCK_MIN: Record<Clock, number> = { now: 0, min20: 20, days2: 2 * 24 * 60 };
/** Lifetimes of the documents in minutes: the certificate from the CSR (24h), `create token --duration=10m`, an IdP token of one hour. */
export const LIFETIME: Record<Exclude<Doc, 'fake' | 'none'>, number> = { cert: 24 * 60, sa: 10, oidc: 60 };

/** Does a document of this kind still hold at this clock? */
export function valid(doc: Exclude<Doc, 'fake' | 'none'>, clock: Clock): boolean {
  return CLOCK_MIN[clock] < LIFETIME[doc];
}

/** The groups the identity card gets from an OIDC token with `groups: [devs]`. */
export function oidcGroups(prefix: string): string[] {
  return [`${prefix === 'oidc' ? 'oidc:' : ''}devs`, 'system:authenticated'];
}

interface Line { text: string; field: string }
function docLines(doc: Doc, recreated: boolean): { title: Bi; lines: Line[] } {
  void recreated;
  if (doc === 'cert') return {
    title: bi('Клиентский сертификат', 'Client certificate'),
    lines: [
      { text: 'Subject: CN=alice, O=devs', field: 'subject' },
      { text: 'Issuer: CN=kubernetes', field: 'issuer' },
      { text: 'Not After: завтра 10:00', field: 'dates' },
      { text: 'Signature: ✎ ca.key', field: 'issuer' },
    ],
  };
  if (doc === 'sa') return {
    title: bi('Токен (JWT)', 'Token (JWT)'),
    lines: [
      { text: 'iss: https://kubernetes.default', field: 'iss' },
      { text: '     .svc.cluster.local', field: 'iss' },
      { text: 'sub: system:serviceaccount:shop:ci', field: 'sub' },
      { text: 'aud: https://kubernetes.default…', field: 'aud' },
      { text: 'exp: 10:10', field: 'exp' },
      { text: 'kubernetes.io.serviceaccount.uid:', field: 'uid' },
      { text: `  ${SA_UID}`, field: 'uid' },
      { text: 'signature: ✎ sa.key', field: 'sig' },
    ],
  };
  if (doc === 'oidc') return {
    title: bi('Токен OIDC от поставщика удостоверений', 'OIDC token from the identity provider'),
    lines: [
      { text: 'iss: https://sso.example.com', field: 'iss' },
      { text: 'aud: kubernetes', field: 'aud' },
      { text: 'exp: 11:00', field: 'exp' },
      { text: 'email: alice@example.com', field: 'claims' },
      { text: 'groups: [devs]', field: 'claims' },
      { text: 'signature: ✎ ключ sso.example.com', field: 'sig' },
    ],
  };
  if (doc === 'none') return { title: bi('Без документа', 'No document'), lines: [{ text: 'GET /api/v1/namespaces/', field: 'none' }, { text: '      default/pods', field: 'none' }, { text: 'Authorization: —', field: 'none' }] };
  return { title: bi('Придуманный токен', 'A fake token'), lines: [{ text: 'Authorization: Bearer', field: 'tok' }, { text: '  not-a-real-token', field: 'tok' }] };
}
const docLinesEn = (l: string) => l.replace('завтра 10:00', 'tomorrow 10:00').replace('ключ sso.example.com', 'sso.example.com key');

const CHECKS: Record<Doc, { id: string; label: Bi; fields: string[] }[]> = {
  cert: [
    { id: 'stamp', label: bi('подпись удостоверяющего центра', 'signed by the cluster’s CA'), fields: ['issuer'] },
    { id: 'dates', label: bi('срок действия по часам', 'valid by the clock'), fields: ['dates'] },
    { id: 'read', label: bi('CN → имя, O → группы', 'CN → name, O → groups'), fields: ['subject'] },
  ],
  sa: [
    { id: 'sig', label: bi('подпись ключом API-сервера', 'signed by the API server key'), fields: ['sig', 'iss', 'aud'] },
    { id: 'exp', label: bi('exp по часам сервера', 'exp by the server clock'), fields: ['exp'] },
    { id: 'uid', label: bi('учётная запись с этим uid есть', 'an account with this uid exists'), fields: ['uid', 'sub'] },
    { id: 'read', label: bi('sub → имя, группы', 'sub → name, groups'), fields: ['sub'] },
  ],
  oidc: [
    { id: 'iss', label: bi('издатель из конфигурации', 'issuer from the configuration'), fields: ['iss'] },
    { id: 'sig', label: bi('подпись ключом издателя', 'signed by the issuer key'), fields: ['sig'] },
    { id: 'aud', label: bi('ожидаемая аудитория', 'the expected audience'), fields: ['aud'] },
    { id: 'exp', label: bi('exp по часам сервера', 'exp by the server clock'), fields: ['exp'] },
    { id: 'read', label: bi('email → имя, groups → группы', 'email → name, groups → groups'), fields: ['claims'] },
  ],
  fake: [
    { id: 'try', label: bi('опознать документ', 'recognise the document'), fields: ['tok'] },
  ],
  none: [
    { id: 'anon', label: bi('документа нет: анонимный вход', 'no document: anonymous access'), fields: ['none'] },
  ],
};

const STOP401 = (note: Bi, cmd = 'kubectl get pods') => ({ tool: `$ ${cmd}\n${UNAUTHORIZED}`, note });

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const doc = p.doc as Doc;
  const clock = p.clock as Clock;
  const forged = broken.has('forged');
  const recreated = !!p.recreated && doc === 'sa';
  const frames: Frame<S>[] = [];
  const checks: Check[] = CHECKS[doc].map((c) => ({ ...c, status: 'wait' as Status }));
  const base: S = { docAt: 'kubectl', checks, reading: [], card: null, cardAt: null, verdict: null, term: null };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, ...patch }, stop });
  };
  const mark = (id: string, status: Status): Check[] => {
    const prev = frames.length ? frames[frames.length - 1].state.checks : checks;
    return prev.map((c) => (c.id === id ? { ...c, status } : c.status === 'run' ? { ...c, status: 'ok' } : c));
  };
  const fieldsOf = (id: string) => CHECKS[doc].find((c) => c.id === id)!.fields;

  const arrive: Record<Doc, Bi> = {
    cert: bi('kubectl подключается к kube-apiserver и предъявляет клиентский сертификат alice. Списка пользователей у сервера нет: окно паспортного контроля проверит только сам документ и решит, можно ли ему верить.',
      'kubectl connects to kube-apiserver and presents alice’s client certificate. The server keeps no list of users: the passport desk checks only the document itself and decides whether to trust it.'),
    sa: bi('kubectl предъявляет токен учётной записи ci, выданный командой kubectl create token. Токен состоит из полей, которые сервер сам подписал при выдаче, и в окне паспортного контроля эту подпись сверят первой.',
      'kubectl presents the token of the account ci issued by kubectl create token. The token is a set of fields the server signed when it issued them, and the passport desk checks that signature first.'),
    oidc: bi('kubectl предъявляет токен, который выдал поставщик удостоверений компании (IdP), когда alice вошла через корпоративный вход. Кластер этот токен не выдавал и проверяет его по настройкам из AuthenticationConfiguration.',
      'kubectl presents a token from the company’s identity provider (IdP), issued when alice signed in through the corporate login. The cluster did not issue this token and checks it against the settings in AuthenticationConfiguration.'),
    none: bi('Программа обращается к API-серверу напрямую, без сертификата и без токена. Окно паспортного контроля не может проверить то, чего нет, и решает, пускать ли такой запрос дальше.',
      'A program calls the API server directly, with neither a certificate nor a token. The passport desk cannot check what is not there and decides whether to let such a request go on.'),
    fake: bi('kubectl предъявляет токен not-a-real-token из kubeconfig пользователя stranger. Сервер такого токена не выдавал, но окну паспортного контроля это ещё предстоит выяснить.',
      'kubectl presents the token not-a-real-token from the kubeconfig of the user stranger. The server never issued it, but the passport desk still has to find that out.'),
  };
  push('arrive', arrive[doc], 'doc', { docAt: 'hand' });

  if (doc === 'none') {
    push('anon', bi('Документа нет, и проверять нечего. По умолчанию, с флагом --anonymous-auth=true, сервер не отвечает кодом 401, а выписывает удостоверение анонима: имя system:anonymous, группа system:unauthenticated.',
      'There is no document and nothing to check. By default, with the flag --anonymous-auth=true, the server does not answer 401 but writes an anonymous identity card: the name system:anonymous, the group system:unauthenticated.'),
    'idcard', { checks: mark('anon', 'ok'), reading: ['none'], card: { user: 'system:anonymous', groups: ['system:unauthenticated'] }, cardAt: 'desk' });
    push('rights', bi('Удостоверение анонима переходит в окно прав. Встроенные роли разрешают анониму только служебные адреса вроде /version, поэтому на список подов сервер отвечает кодом 403 с именем system:anonymous. Такое имя в отказе почти всегда значит, что запрос пришёл без документа.',
      'The anonymous identity card moves on to the authorization desk. The built-in roles allow an anonymous user only service paths such as /version, so the server answers the pod list with 403 naming system:anonymous. That name in a refusal almost always means the request came without a document.'),
    'rights', { cardAt: 'rights', verdict: '403', reading: [] },
    { tool: `$ curl -sk https://127.0.0.1:6443/api/v1/namespaces/default/pods\n${FORBIDDEN_ANON}`,
      note: bi('Запрос без документа получает 403, а не 401: первое окно его пропустило, а отказало окно прав. На кластере, где анонимный вход выключен флагом --anonymous-auth=false, такой запрос получит 401.',
        'A request without a document gets 403, not 401: the first desk let it through, and the authorization desk refused. On a cluster with anonymous access switched off by --anonymous-auth=false, such a request gets 401.') });
    return frames;
  }

  if (doc === 'fake') {
    push('try', bi('Окно перебирает способы проверки по очереди: это не клиентский сертификат, подписи API-сервера или поставщика удостоверений на токене нет. Ни один способ не опознал документ, и сервер отвечает кодом 401.',
      'The desk tries its ways of checking in turn: this is not a client certificate, and the token carries no signature of the API server or of the identity provider. None of them recognises the document, so the server answers 401.'),
    'desk', { checks: mark('try', 'fail'), reading: ['tok'], verdict: '401' },
    STOP401(bi('Так kubectl сообщает о любом отказе в окне паспортного контроля. Причину сервер клиенту не называет, она видна только в журнале kube-apiserver.',
      'This is how kubectl reports any refusal at the passport desk. The server does not tell the client the reason; it shows only in the kube-apiserver log.'), 'kubectl --context=stranger get pods'));
    return frames;
  }

  // 1. The signature: the stamp of someone the server trusts.
  const sigId = doc === 'cert' ? 'stamp' : doc === 'oidc' ? 'iss' : 'sig';
  if (doc === 'oidc') {
    push('iss', bi('Окно ищет в AuthenticationConfiguration издателя с адресом https://sso.example.com из поля iss. Такой издатель описан, и сервер берёт его открытые ключи, чтобы проверить подпись токена.',
      'The desk looks in AuthenticationConfiguration for an issuer with the address https://sso.example.com from the iss field. That issuer is configured, so the server takes its public keys to check the token’s signature.'),
    'desk', { checks: mark('iss', 'run'), reading: fieldsOf('iss') });
  }
  const sigCheck = doc === 'oidc' ? 'sig' : sigId;
  const sigText: Record<Exclude<Doc, 'fake' | 'none'>, [Bi, Bi]> = {
    cert: [bi('Окно сверяет печать на сертификате с удостоверяющим центром кластера (УЦ), файлом ca.crt. Сертификат подписан ключом этого УЦ, значит, его выдал кластер, и полям внутри можно верить.',
      'The desk checks the stamp on the certificate against the cluster’s certificate authority (CA), the file ca.crt. The certificate is signed with this CA’s key, so the cluster issued it and its fields can be trusted.'),
    bi('Сертификат подписан чужим удостоверяющим центром, которого в ca.crt нет. Имя alice в нём мог написать кто угодно, поэтому сервер документ не принимает и отвечает кодом 401.',
      'The certificate is signed by a foreign certificate authority that is not in ca.crt. Anyone could have written the name alice into it, so the server rejects the document and answers 401.')],
    sa: [bi('Окно проверяет подпись токена ключом, которым API-сервер подписывает свои токены. Подпись сходится, значит, токен выдал этот кластер, и поля iss, sub и aud в нём подлинные.',
      'The desk checks the token’s signature with the key the API server signs its tokens with. The signature matches, so this cluster issued the token, and its iss, sub and aud fields are genuine.'),
    bi('Подпись токена не сходится с ключом API-сервера: токен подписан другим ключом, например в соседнем кластере. Сервер такой токен не выдавал и отвечает кодом 401.',
      'The token’s signature does not match the API server’s key: it was signed with another key, for example in a neighbouring cluster. The server never issued it and answers 401.')],
    oidc: [bi('Подпись токена сходится с открытым ключом издателя sso.example.com. Значит, токен выдал поставщик удостоверений компании, и поля email и groups в нём никто не подменил.',
      'The token’s signature matches the public key of the issuer sso.example.com. So the company’s identity provider issued the token, and nobody altered its email and groups fields.'),
    bi('Подпись токена не сходится ни с одним ключом издателя sso.example.com. Поля такого токена мог написать кто угодно, поэтому сервер отвечает кодом 401.',
      'The token’s signature matches none of the keys of the issuer sso.example.com. Anyone could have written the fields of such a token, so the server answers 401.')],
  };
  if (forged) {
    push('sig', sigText[doc][1], 'desk', { checks: mark(sigCheck, 'fail'), reading: fieldsOf(sigCheck), verdict: '401' },
      STOP401(bi('Подделку окно паспортного контроля распознаёт по подписи: имена и группы в документе сервер читает, только когда подпись принадлежит тому, кому он доверяет.',
        'The passport desk recognises a forgery by the signature: the server reads names and groups from a document only when the signature belongs to someone it trusts.')));
    return frames;
  }
  push('sig', sigText[doc][0], 'desk', { checks: mark(sigCheck, 'run'), reading: fieldsOf(sigCheck) });

  // 2. The audience (OIDC).
  if (doc === 'oidc') {
    if (p.aud !== 'kubernetes') {
      push('aud', bi('Конфигурация ждёт токены с аудиторией grafana, а в поле aud записано kubernetes. Такой токен выдан для другой программы, и сервер его не принимает: отвечает кодом 401.',
        'The configuration expects tokens for the audience grafana, but the aud field says kubernetes. Such a token was issued for another program, so the server rejects it and answers 401.'),
      'config', { checks: mark('aud', 'fail'), reading: ['aud'], verdict: '401' },
      STOP401(bi('Аудитория защищает от чужих токенов того же поставщика: токен, выданный для Grafana, не откроет кластер, и наоборот.',
        'The audience protects against other tokens of the same provider: a token issued for Grafana does not open the cluster, and the other way round.')));
      return frames;
    }
    push('aud', bi('Конфигурация ждёт аудиторию kubernetes, и в поле aud записано то же значение. Токен выдан для кластера, а не для другой программы компании.',
      'The configuration expects the audience kubernetes, and the aud field says the same. The token was issued for the cluster, not for another program of the company.'),
    'config', { checks: mark('aud', 'run'), reading: ['aud'] });
  }

  // 3. The expiry by the server's clock.
  const d = doc as Exclude<Doc, 'fake' | 'none'>;
  const expId = doc === 'cert' ? 'dates' : 'exp';
  const untilBi: Record<Exclude<Doc, 'fake' | 'none'>, Bi> = { cert: bi('завтра до 10:00', '10:00 tomorrow'), sa: bi('10:10', '10:10'), oidc: bi('11:00', '11:00') };
  const nowBi = ({ now: bi('10:00', '10:00'), min20: bi('10:20', '10:20'), days2: bi('10:00 через двое суток', '10:00 two days later') } as Record<Clock, Bi>)[clock];
  if (!valid(d, clock)) {
    push('exp', bi(`Часы сервера показывают ${nowBi.ru}, а документ действует до ${untilBi[d].ru}. Срок вышел, и тот же документ, который ещё недавно открывал кластер, теперь получает код 401: сервер проверяет срок при каждом запросе, а не один раз при входе.`,
      `The server clock shows ${nowBi.en}, and the document is valid until ${untilBi[d].en}. It has expired, so the same document that opened the cluster a while ago now gets 401: the server checks the expiry on every request, not once at login.`),
    'clock', { checks: mark(expId, 'fail'), reading: CHECKS[doc].find((c) => c.id === expId)!.fields, verdict: '401' },
    STOP401(bi('Входа в кластер как события не бывает: каждый запрос заново предъявляет документ, поэтому токен, у которого прошёл срок, перестаёт работать в ту же минуту.',
      'There is no login as an event: every request presents the document again, so a token stops working the very minute its expiry passes.')));
    return frames;
  }
  push('exp', bi(`Часы сервера показывают ${nowBi.ru}, а документ действует до ${untilBi[d].ru}. Срок не вышел, и окно переходит к следующей проверке. Тот же документ после этого срока получит отказ.`,
    `The server clock shows ${nowBi.en}, and the document is valid until ${untilBi[d].en}. It has not expired, so the desk moves on. After that time the same document will be refused.`),
  'clock', { checks: mark(expId, 'run'), reading: CHECKS[doc].find((c) => c.id === expId)!.fields });

  // 4. The ServiceAccount must still exist with the same uid.
  if (doc === 'sa') {
    if (recreated) {
      push('uid', bi('Окно ищет ServiceAccount shop/ci с uid из токена. Учётную запись удалили и создали заново: имя то же, а uid новый. Токен принадлежал удалённой записи, поэтому сервер отвечает кодом 401.',
        'The desk looks for the ServiceAccount shop/ci with the uid from the token. The account was deleted and created again: same name, new uid. The token belonged to the deleted account, so the server answers 401.'),
      'account', { checks: mark('uid', 'fail'), reading: ['uid'], verdict: '401' },
      STOP401(bi('Это записанный ответ во вкладке: после удаления и после повторного создания ci старый токен не работает. Новой записи нужен новый токен.',
        'This is the recorded answer in the tab: after ci is deleted, and after it is created again, the old token does not work. The new account needs a new token.'), 'kubectl --context=ci auth whoami'));
      return frames;
    }
    push('uid', bi('Окно проверяет, что учётная запись ServiceAccount shop/ci есть и её uid совпадает с uid в токене. Так сервер узнаёт, что токен выдан этой записи, а не удалённой с тем же именем.',
      'The desk checks that the ServiceAccount shop/ci exists and its uid matches the uid in the token. This is how the server knows the token was issued to this account and not to a deleted one with the same name.'),
    'account', { checks: mark('uid', 'run'), reading: ['uid', 'sub'] });
  }

  // 5. The identity card.
  const card: IdCard = doc === 'cert'
    ? { user: 'alice', groups: ['devs', 'system:authenticated'] }
    : doc === 'sa'
      ? { user: 'system:serviceaccount:shop:ci', uid: SA_UID, groups: ['system:serviceaccounts', 'system:serviceaccounts:shop', 'system:authenticated'] }
      : { user: 'alice@example.com', groups: oidcGroups(String(p.prefix)) };
  const read: Record<Exclude<Doc, 'fake' | 'none'>, Bi> = {
    cert: bi('Документ подлинный, и окно выписывает удостоверение: имя берёт из поля CN, alice, а группы из поля O, devs. Сервер добавляет общую группу system:authenticated, в которую попадает каждый, кто прошёл это окно.',
      'The document is genuine, so the desk writes an identity card: the name comes from the CN field, alice, and the groups from the O field, devs. The server adds the common group system:authenticated that everyone who passes this desk gets.'),
    sa: bi('Окно выписывает удостоверение: имя system:serviceaccount:shop:ci из поля sub, uid учётной записи и группы всех ServiceAccount, всех ServiceAccount пространства имён shop и всех прошедших проверку.',
      'The desk writes an identity card: the name system:serviceaccount:shop:ci from the sub field, the account’s uid, and the groups of all ServiceAccounts, of the ServiceAccounts of the namespace shop and of everyone authenticated.'),
    oidc: p.prefix === 'oidc'
      ? bi('Окно выписывает удостоверение по правилам конфигурации: имя берёт из поля email, а группы из поля groups и ставит перед каждой приставку oidc:. Поэтому группа devs из токена попадает в удостоверение как oidc:devs.',
        'The desk writes an identity card by the configuration’s rules: the name comes from the email field, the groups from the groups field with the prefix oidc: in front of each. So the group devs from the token reaches the card as oidc:devs.')
      : bi('Окно выписывает удостоверение по правилам конфигурации: имя из поля email, группы из поля groups без приставки. Группа devs из токена попадает в удостоверение как devs.',
        'The desk writes an identity card by the configuration’s rules: the name from the email field, the groups from the groups field with no prefix. The group devs from the token reaches the card as devs.'),
  };
  push('card', read[d], 'idcard', { checks: mark('read', 'ok'), reading: CHECKS[doc].find((c) => c.id === 'read')!.fields, card, cardAt: 'desk',
    term: doc === 'cert' ? `$ kubectl --context=alice auth whoami\n${WHOAMI_ALICE}` : doc === 'sa' ? `$ kubectl --context=ci auth whoami\n${WHOAMI_CI}` : null });

  // 6. The next window: rights.
  if (doc === 'oidc') {
    push('rights', p.prefix === 'oidc'
      ? bi('Удостоверение переходит в окно прав. Привязка RoleBinding devs-view выдаёт права группе oidc:devs, и в удостоверении записана та же группа, поэтому права из привязки alice получит. Окно прав видит только удостоверение, а не исходный токен.',
        'The identity card moves on to the authorization desk. The RoleBinding devs-view grants permissions to the group oidc:devs, and the card has the same group, so alice gets the binding’s permissions. The authorization desk sees only the card, not the original token.')
      : bi('Удостоверение переходит в окно прав. Привязка RoleBinding devs-view выдаёт права группе oidc:devs, а в удостоверении записана группа devs. Это другая строка, и привязка к alice не относится.',
        'The identity card moves on to the authorization desk. The RoleBinding devs-view grants permissions to the group oidc:devs, but the card says devs. That is a different string, so the binding does not apply to alice.'),
    'rights', { cardAt: 'rights', verdict: p.prefix === 'oidc' ? 'pass' : '403', reading: [] });
    return frames;
  }
  push('rights', doc === 'cert'
    ? bi('Удостоверение alice переходит в следующее окно, где решают, что ей можно. Прав на список подов у alice нет, и ответ здесь другой, код 403: сервер знает, кто она, но не разрешает это действие.',
      'alice’s identity card moves on to the next desk, which decides what she may do. alice has no permission to list pods, and the answer here is different, code 403: the server knows who she is but does not allow the action.')
    : bi('Удостоверение ci переходит в окно прав. Новая учётная запись ServiceAccount прав не имеет, и сервер отвечает кодом 403: имя ему известно, а разрешения нет. Права выдаёт RBAC, о нём следующий урок.',
      'ci’s identity card moves on to the authorization desk. A new ServiceAccount has no permissions, so the server answers 403: it knows the name but has no permission for it. RBAC grants permissions; it is the next lesson.'),
  'rights', { cardAt: 'rights', verdict: '403', reading: [] },
  { tool: doc === 'cert' ? `$ kubectl --context=alice get pods\n${FORBIDDEN_ALICE}` : `$ kubectl --context=ci get pods\n${FORBIDDEN_CI}`,
    note: bi('Код 401 означает «не знаю, кто вы», и его выдаёт окно паспортного контроля. Код 403 означает «знаю, кто вы, но нельзя», и его выдаёт окно прав. По этим двум кодам вы сразу понимаете, какое окно чинить.',
      'Code 401 means “I don’t know who you are”, and the passport desk gives it. Code 403 means “I know who you are, but no”, and the authorization desk gives it. These two codes tell you at once which desk to fix.') });
  return frames;
}

// ── Drawing ──────────────────────────────────────────────────────────────

interface Lay {
  kubectl: [number, number, number, number];
  doc: Pt;
  docW: number;
  clock: Pt;
  api: [number, number, number, number];
  desk: [number, number, number, number];
  config: [number, number, number, number];
  cardDesk: Pt;
  rights: [number, number, number, number];
  cardRights: Pt;
  later: [number, number, number, number];
  cardW: number;
}
const LAY = (n: boolean): Lay => n
  ? { kubectl: [10, 10, 110, 36], doc: [10, 58], docW: 236, clock: [254, 58], api: [4, 250, 372, 622], desk: [12, 280, 356, 220], config: [12, 510, 356, 40],
    cardDesk: [12, 560], rights: [8, 680, 364, 140], cardRights: [12, 690], later: [12, 830, 356, 34], cardW: 356 }
  : { kubectl: [16, 16, 120, 40], doc: [16, 74], docW: 236, clock: [16, 330], api: [266, 8, 528, 420], desk: [278, 36, 250, 300], config: [278, 346, 250, 72],
    cardDesk: [546, 36], rights: [540, 170, 248, 180], cardRights: [546, 180], later: [540, 362, 248, 56], cardW: 236 };

function drawDoc(doc: Doc, st: S, w: number): SVGElement[] {
  const d = docLines(doc, false);
  const out: SVGElement[] = [];
  const hgt = 30 + d.lines.length * 16;
  out.push(rect(0, 0, w, hgt, doc === 'fake' ? 'box-warn' : 'box', 6));
  out.push(text(8, 17, t(d.title), 'dx-small'));
  d.lines.forEach((l, i) => {
    const y = 36 + i * 16;
    if (st.reading.includes(l.field)) out.push(rect(4, y - 11, w - 8, 15, 'chip-hit', 3));
    out.push(text(8, y, t({ ru: l.text, en: docLinesEn(l.text) }), 'dx-mono dx-small'));
  });
  return out;
}

const MARK: Record<Status, string> = { wait: '·', run: '…', ok: '✓', fail: '✕' };

export const passportScene: Scene<S> = {
  id: 'deep.passport-control',
  title: bi('Паспортный контроль, или как kube-apiserver узнаёт, кто пришёл', 'Passport control: how kube-apiserver finds out who has come'),
  summary: bi(
    'Первое окно приёма из третьего модуля открыто: слева kubectl с документом, посередине окно паспортного контроля со списком проверок, справа удостоверение, которое запрос несёт в окно прав. Поле документа, которое окно читает сейчас, подсвечено. Галочка означает пройденную проверку, крестик означает отказ с кодом 401.',
    'The first desk of module 3’s front office is open: on the left kubectl with a document, in the middle the passport desk with its list of checks, on the right the identity card the request carries to the authorization desk. The document field the desk reads now is highlighted. A tick is a passed check, a cross is a refusal with code 401.'),
  legend: [
    { cls: 'sw-ok', text: bi('проверка пройдена, удостоверение выписано', 'a passed check, an identity card written') },
    { cls: 'sw-err', text: bi('отказ: 401 в окне паспортного контроля или 403 в окне прав', 'a refusal: 401 at the passport desk or 403 at the authorization desk') },
    { cls: 'sw-pale', text: bi('окна, до которых запрос ещё не дошёл', 'windows the request has not reached yet') },
  ],
  knobs: [
    { id: 'doc', label: bi('Какой документ предъявить', 'Which document to present'), kind: 'choice', default: 'cert', group: bi('Документ', 'Document'), options: [
      { id: 'cert', label: bi('клиентский сертификат alice', 'alice’s client certificate') },
      { id: 'sa', label: bi('токен ci', 'ci’s token') },
      { id: 'oidc', label: bi('токен OIDC компании', 'the company’s OIDC token') },
      { id: 'fake', label: bi('придуманный токен', 'a fake token') },
      { id: 'none', label: bi('без документа', 'no document') }] },
    { id: 'clock', label: bi('Сколько времени прошло с выдачи документа в 10:00', 'How much time has passed since the document was issued at 10:00'), kind: 'choice', default: 'now', group: bi('Часы сервера', 'Server clock'), options: [
      { id: 'now', label: bi('нисколько', 'none') },
      { id: 'min20', label: bi('20 минут', '20 minutes') },
      { id: 'days2', label: bi('двое суток', 'two days') }] },
    { id: 'aud', label: bi('Какую аудиторию ждёт AuthenticationConfiguration', 'Which audience AuthenticationConfiguration expects'), kind: 'choice', default: 'kubernetes', group: bi('Настройка OIDC на сервере', 'OIDC settings on the server'), options: [
      { id: 'kubernetes', label: bi('kubernetes', 'kubernetes') },
      { id: 'grafana', label: bi('grafana', 'grafana') }] },
    { id: 'prefix', label: bi('Приставка к группам из токена OIDC', 'Prefix for the groups from the OIDC token'), kind: 'choice', default: 'oidc', group: bi('Настройка OIDC на сервере', 'OIDC settings on the server'), options: [
      { id: 'none', label: bi('без приставки', 'no prefix') },
      { id: 'oidc', label: bi('oidc:', 'oidc:') }] },
    { id: 'recreated', label: bi('Учётная запись пересоздана', 'Account re-created'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'recreate', label: bi('Удалить учётную запись ci и создать заново с тем же именем', 'Delete the account ci and create it again with the same name'), apply: (p) => ({ ...p, recreated: true }), when: (p) => p.doc === 'sa' && !p.recreated },
    { id: 'restore', label: bi('Выдать ci новый токен', 'Issue ci a new token'), apply: (p) => ({ ...p, recreated: false }), when: (p) => p.doc === 'sa' && !!p.recreated },
  ],
  breaks: [
    { id: 'forged', label: bi('Документ подписан чужим ключом (подделка)', 'The document is signed with a foreign key (a forgery)') },
  ],
  asks: [
    {
      id: 'recreate',
      prompt: bi('Учётную запись ci удалили и сразу создали заново с тем же именем в том же пространстве имён. Токен у kubectl остался старый, и срок его не вышел. Пустит ли сервер с этим токеном?', 'The account ci was deleted and created again at once with the same name in the same namespace. kubectl still has the old token, and it has not expired. Will the server accept this token?'),
      options: [
        { id: 'yes', text: bi('Пустит, потому что имя и пространство имён совпадают', 'Yes, because the name and the namespace match') },
        { id: 'no', text: bi('Не пустит, потому что в токене записан uid удалённой записи', 'No, because the token carries the uid of the deleted account') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'recreate',
      resolve: (f) => (f.some((x) => x.state.verdict === '401') ? 'no' : 'yes'),
      why: bi('Сервер сверяет не только имя, но и uid учётной записи. У новой записи uid другой, поэтому старый токен получает код 401, и для неё нужно выдать новый токен.', 'The server checks not only the name but also the account’s uid. The new account has another uid, so the old token gets 401, and the account needs a new token.'),
    },
    {
      id: 'prefix',
      prompt: bi('Конфигурация больше не ставит приставку oidc: перед группами из токена. Привязка RoleBinding devs-view выдаёт права группе oidc:devs. Получит ли alice с токеном OIDC права из этой привязки?', 'The configuration no longer puts the prefix oidc: in front of the groups from the token. The RoleBinding devs-view grants permissions to the group oidc:devs. Will alice with an OIDC token get the permissions of this binding?'),
      options: [
        { id: 'yes', text: bi('Получит, потому что она по-прежнему в группе devs у поставщика', 'Yes, because she is still in the group devs at the provider') },
        { id: 'no', text: bi('Не получит, потому что в удостоверении будет группа devs, а не oidc:devs', 'No, because the identity card will say devs, not oidc:devs') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'prefix' && c.value === 'none' && p.doc === 'oidc',
      resolve: (f) => (f.at(-1)!.state.card?.groups.includes('oidc:devs') ? 'yes' : 'no'),
      why: bi('Окно прав сравнивает строки из удостоверения, а не из токена. Без приставки группа называется devs, и привязка на oidc:devs к ней не относится. Приставку ставят затем, чтобы чужой поставщик не смог выдать себя за внутреннюю группу кластера.', 'The authorization desk compares strings from the identity card, not from the token. Without the prefix the group is called devs, and a binding for oidc:devs does not apply to it. The prefix exists so that no outside provider can pose as one of the cluster’s internal groups.'),
    },
  ],
  cards: {
    kubectl: { title: 'kubectl', what: bi('Клиент, который на каждый запрос заново предъявляет документ из kubeconfig: сертификат с ключом или токен в заголовке Authorization.', 'The client that presents the document from kubeconfig again on every request: a certificate with its key, or a token in the Authorization header.'), who: bi('Его запускаете вы; документ лежит в разделе users файла kubeconfig.', 'You run it; the document lives in the users section of kubeconfig.'), see: 'kubectl config view --minify' },
    doc: { title: bi('Документ', 'The document'), what: bi('То, что kubectl предъявляет серверу. Клиентский сертификат выпускают через объект CertificateSigningRequest, токен выдаёт команда kubectl create token, токен OIDC выдаёт поставщик удостоверений компании.', 'What kubectl presents to the server. A client certificate is issued through a CertificateSigningRequest object, a token by kubectl create token, an OIDC token by the company’s identity provider.'), who: bi('Сертификат подписывает УЦ кластера после того, как администратор одобрит запрос командой kubectl certificate approve.', 'The cluster CA signs a certificate after an administrator approves the request with kubectl certificate approve.'), see: 'kubectl get csr' },
    desk: { title: bi('Окно паспортного контроля (аутентификация)', 'The passport desk (authentication)'), what: bi('Часть kube-apiserver, которая по документу устанавливает, кто прислал запрос. Списка людей в ней нет: способы проверки перебираются по очереди, и первый, кто опознал документ, выписывает удостоверение. Если не опознал никто, ответ 401.', 'The part of kube-apiserver that finds out from the document who sent the request. It keeps no list of people: the ways of checking are tried in turn, and the first one that recognises the document writes the identity card. If none does, the answer is 401.'), who: bi('Способы проверки включают флаги kube-apiserver: --client-ca-file, --service-account-key-file и --authentication-config.', 'kube-apiserver flags turn the ways of checking on: --client-ca-file, --service-account-key-file and --authentication-config.'), see: 'kubectl auth whoami' },
    config: { title: 'AuthenticationConfiguration', what: bi('Файл настройки kube-apiserver, который описывает доверенных издателей токенов OIDC: адрес издателя, ожидаемую аудиторию, из какого поля брать имя и группы и какую приставку к ним ставить.', 'A kube-apiserver configuration file that describes the trusted issuers of OIDC tokens: the issuer address, the expected audience, which claim gives the name and the groups and which prefix to put in front of them.'), who: bi('Пишет администратор кластера и передаёт серверу флагом --authentication-config. В тренажёре поставщика удостоверений нет, поэтому OIDC показан только на этой схеме.', 'The cluster administrator writes it and passes it with the --authentication-config flag. The trainer has no identity provider, so OIDC is shown only in this model.'), see: 'kube-apiserver --authentication-config=/etc/kubernetes/authn.yaml' },
    clock: { title: bi('Часы сервера', 'The server clock'), what: bi('Срок действия документа сервер сравнивает со своими часами при каждом запросе. Сертификат из запроса на подпись в уроке действует сутки, токен из kubectl create token --duration=10m действует десять минут.', 'The server compares the document’s expiry with its own clock on every request. The certificate from the lesson’s signing request is valid for a day, the token from kubectl create token --duration=10m for ten minutes.'), who: bi('Время узлов control plane синхронизирует служба точного времени, например chrony.', 'A time service such as chrony keeps the control plane nodes’ clocks in sync.'), see: 'kubectl -n shop create token ci --duration=10m -o yaml' },
    account: { title: bi('Учётная запись ServiceAccount', 'The ServiceAccount'), what: bi('Объект API в пространстве имён с именем и uid. Токен привязан к uid, поэтому удаление учётной записи отзывает все её токены.', 'An API object in a namespace with a name and a uid. A token is bound to the uid, so deleting the account revokes all its tokens at once.'), who: bi('Создаёте вы командой kubectl create serviceaccount; в каждом пространстве имён кластер сам создаёт запись default.', 'You create it with kubectl create serviceaccount; in every namespace the cluster creates the account default itself.'), see: 'kubectl -n shop get serviceaccount ci -o jsonpath={.metadata.uid}' },
    idcard: { title: bi('Удостоверение (user info)', 'The identity card (user info)'), what: bi('Окно паспортного контроля выписывает в удостоверение имя, группы и для ServiceAccount ещё uid. Дальше запрос несёт только удостоверение, и окно прав сравнивает с привязками RBAC эти строки, а не исходный документ.', 'The result of the passport desk: the name, the groups and, for a ServiceAccount, the uid. From here the request carries only this card, and the authorization desk compares these strings with the RBAC bindings.'), who: bi('Выписывает kube-apiserver; группу system:authenticated добавляет каждому, кто прошёл проверку.', 'kube-apiserver writes it and adds the group system:authenticated for everyone who passed.'), see: 'kubectl auth whoami' },
    rights: { title: bi('Окно прав (авторизация)', 'The authorization desk (authorization)'), what: bi('Следующее окно приёма по удостоверению решает, разрешено ли действие, и при отказе отвечает кодом 403. Права выдают объекты RBAC, их разбирает следующий урок.', 'The next front desk: it decides from the identity card whether the action is allowed. A refusal here is code 403. RBAC objects grant permissions; the next lesson covers them.'), who: bi('Режимы проверки задаёт флаг kube-apiserver --authorization-mode, в кластере kubeadm это Node,RBAC.', 'The kube-apiserver flag --authorization-mode sets the modes; in a kubeadm cluster it is Node,RBAC.'), see: 'kubectl auth can-i list pods' },
    later: { title: bi('Окна 2 и 3', 'Windows 2 and 3'), what: bi('Значения по умолчанию и проверки схемы и правил кластера из третьего модуля. До них доходит только запрос, прошедший оба первых окна.', 'Defaults and the schema and cluster-rule checks from module 3. Only a request that passed both first desks reaches them.'), who: bi('Их работу подробно разбирают уроки о политиках допуска.', 'The lessons on admission policies cover them in detail.'), see: 'kubectl create deployment shop --image=trainer/web:1.0 --dry-run=server -o yaml' },
    apiserver: { title: 'kube-apiserver', what: bi('Окно приёма кластера из третьего модуля. Здесь его первое окно разделено на два, и запрос проходит сначала паспортный контроль, а затем окно прав.', 'The cluster’s reception desk from module 3. Here its first desk is split in two: passport control first, then permissions.'), who: bi('Работает на узлах control plane.', 'It runs on the control plane nodes.'), see: 'kubectl get --raw /readyz' },
  },
  size: (n) => (n ? { w: 380, h: 880 } : { w: 800, h: 436 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const L = LAY(n);
    const doc = v.p.doc as Doc;
    // kube-apiserver frame
    g.append(el('apiserver', passportScene, '', rect(L.api[0], L.api[1], L.api[2], L.api[3], 'box-ns', 10),
      text(L.api[0] + 8, L.api[1] + 14, 'kube-apiserver', 'dx-small dx-mono dx-muted')));
    // kubectl
    g.append(el('kubectl', passportScene, '', rect(L.kubectl[0], L.kubectl[1], L.kubectl[2], L.kubectl[3], 'box'),
      text(L.kubectl[0] + L.kubectl[2] / 2, L.kubectl[1] + L.kubectl[3] / 2 + 4, doc === 'none' ? 'curl' : 'kubectl', 'dx-mono dx-small', 0, 'middle')));
    // the document
    const from: Pt = [L.kubectl[0], L.kubectl[1]];
    g.append(el('doc', passportScene, '', mover(st.docAt === 'hand' && f.id === 'arrive' ? from : undefined, L.doc, v, ...drawDoc(doc, st, L.docW))));
    // the clock
    const [cx, cy] = L.clock;
    const now = t(({ now: bi('10:00', '10:00'), min20: bi('10:20', '10:20'), days2: bi('10:00 +2 сут.', '10:00 +2 days') } as Record<string, Bi>)[String(v.p.clock)]);
    g.append(el('clock', passportScene, '', rect(cx, cy, n ? 116 : 236, n ? 44 : 40, f.focus === 'clock' && st.verdict === '401' ? 'box-err' : 'box'),
      text(cx + 8, cy + 16, t(bi('часы сервера', 'server clock')), 'dx-small dx-muted'),
      text(cx + 8, cy + 32, `⏱ ${now}`, 'dx-mono dx-small')));
    // the desk with its checks
    const [dx, dy, dw, dh] = L.desk;
    const deskCls = st.verdict === '401' ? 'box-err' : 'box';
    const parts: SVGElement[] = [rect(dx, dy, dw, dh, deskCls), text(dx + 10, dy + 18, t(bi('окно 1а: кто вы', 'window 1a: who you are')), 'dx-small'),
      text(dx + 10, dy + 33, t(bi('паспортный контроль', 'passport control')), 'dx-small dx-muted')];
    st.checks.forEach((c, i) => {
      const y = dy + 60 + i * 34;
      const cls = c.status === 'fail' ? 'box-err' : c.status === 'ok' ? 'box-ok' : c.status === 'run' ? 'chip-hit' : 'chip';
      parts.push(rect(dx + 10, y - 15, dw - 20, 26, cls, 4));
      parts.push(text(dx + 20, y + 2, MARK[c.status], 'dx-small'));
      parts.push(text(dx + 36, y + 2, t(c.label), 'dx-small'));
    });
    if (st.verdict === '401') parts.push(text(dx + dw - 14, dy + dh - 14, '401', 'dx-big dx-errt', 0, 'end'));
    g.append(el('desk', passportScene, '', ...parts));
    // beam from the desk to the field being read
    if (st.reading.length && !st.card) {
      const target: Pt = n ? [L.doc[0] + L.docW / 2, L.doc[1] + 150] : [L.doc[0] + L.docW, L.doc[1] + 60];
      g.append(line(n ? [dx + dw / 2, dy] : [dx, dy + 60], target, 'beam'));
    }
    // AuthenticationConfiguration (OIDC only)
    const [ax, ay, aw, ah] = L.config;
    const oidc = doc === 'oidc';
    g.append(el('config', passportScene, oidc ? '' : 'pale', rect(ax, ay, aw, ah, st.verdict === '401' && f.focus === 'config' ? 'box-err' : 'box-kernel'),
      text(ax + 8, ay + 16, 'AuthenticationConfiguration', 'dx-mono dx-small'),
      ...(n ? [text(ax + 8, ay + 31, `aud: ${v.p.aud} · groups prefix: ${v.p.prefix === 'oidc' ? 'oidc:' : '—'}`, 'dx-mono dx-small dx-muted')]
        : [text(ax + 8, ay + 34, `issuer: https://sso.example.com`, 'dx-mono dx-small dx-muted'),
          text(ax + 8, ay + 49, `audiences: [${v.p.aud}]`, 'dx-mono dx-small dx-muted'),
          text(ax + 8, ay + 64, `groups prefix: ${v.p.prefix === 'oidc' ? '"oidc:"' : '""'}`, 'dx-mono dx-small dx-muted')])));
    // the ServiceAccount (sa only)
    if (doc === 'sa') {
      const ux = n ? 254 : 16, uy = n ? 120 : 390;
      g.append(el('account', passportScene, '', rect(ux, uy, n ? 116 : 236, n ? 60 : 38, f.focus === 'account' && st.verdict === '401' ? 'box-err' : 'box'),
        text(ux + 8, uy + 15, 'ServiceAccount shop/ci', 'dx-mono dx-small'),
        text(ux + 8, uy + 30, `uid: ${v.p.recreated ? 'b81f07e2-…' : SA_UID.slice(0, 13) + '…'}`, 'dx-mono dx-small dx-muted')));
    }
    // the authorization desk and the later windows
    const [rx, ry, rw, rh] = L.rights;
    const rcls = st.verdict === '403' ? 'box-err' : st.cardAt === 'rights' ? 'box-ok' : 'box';
    g.append(el('rights', passportScene, st.cardAt === 'rights' ? '' : 'pale', rect(rx, ry, rw, rh, rcls),
      text(rx + 10, ry + rh - 24, t(bi('окно 1б: что вам можно', 'window 1b: what you may do')), 'dx-small'),
      text(rx + 10, ry + rh - 9, 'RBAC', 'dx-small dx-muted'),
      ...(st.verdict === '403' ? [text(rx + rw - 12, ry + rh - 12, '403', 'dx-big dx-errt', 0, 'end')] : [])));
    const [lx, ly, lw, lh] = L.later;
    g.append(el('later', passportScene, 'pale', rect(lx, ly, lw, lh, 'box'), text(lx + 10, ly + lh / 2 + 4, t(bi('окна 2 и 3: умолчания, проверки', 'windows 2 and 3: defaults, checks')), 'dx-small')));
    // the identity card
    if (st.card) {
      const lines = [`user: ${st.card.user}`, ...(st.card.uid ? [`uid: ${st.card.uid.slice(0, 13)}…`] : []), 'groups:', ...st.card.groups.map((x) => `  - ${x}`)];
      const ch = 26 + lines.length * 14;
      const kids: SVGElement[] = [rect(0, 0, L.cardW, ch, 'box-ok', 6), text(8, 16, t(bi('удостоверение', 'identity card')), 'dx-small')];
      lines.forEach((l, i) => kids.push(text(8, 32 + i * 14, l, 'dx-mono dx-small')));
      const to = st.cardAt === 'rights' ? L.cardRights : L.cardDesk;
      const fromPt: Pt | undefined = st.cardAt === 'rights' ? L.cardDesk : [dx + dw / 2, dy + dh / 2];
      g.append(el('idcard', passportScene, '', mover(fromPt, to, v, ...kids)));
      if (!n && st.cardAt === 'desk') g.append(line([dx + dw, dy + 90], [L.cardDesk[0], L.cardDesk[1] + 40], 'wire-thin'));
    }
  },
  below(f) {
    if (!f.state.term) return null;
    return h('div.dx-below', {}, h('pre.dx-term', {}, f.state.term));
  },
  delta(_prev, next, c, _p0, p1) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'doc') return ({
      cert: bi('Теперь kubectl предъявляет клиентский сертификат: окно сверяет печать удостоверяющего центра кластера и читает имя из CN, а группы из O.', 'Now kubectl presents a client certificate: the desk checks the cluster CA’s stamp and reads the name from CN and the groups from O.'),
      sa: bi('Теперь kubectl предъявляет токен: окно сверяет подпись API-сервера, срок и uid учётной записи.', 'Now kubectl presents a token: the desk checks the API server’s signature, the expiry and the account’s uid.'),
      oidc: bi('Теперь kubectl предъявляет токен поставщика удостоверений: окно проверяет его по AuthenticationConfiguration.', 'Now kubectl presents the identity provider’s token: the desk checks it against AuthenticationConfiguration.'),
      none: bi('Теперь запрос приходит без документа: сервер записывает его анонимом, и решение принимает окно прав.', 'Now the request comes with no document: the server records it as anonymous, and the authorization desk decides.'),
      fake: bi('Теперь kubectl предъявляет токен, которого сервер не выдавал, и ни один способ проверки его не опознаёт.', 'Now kubectl presents a token the server never issued, and no way of checking recognises it.'),
    } as Record<string, Bi>)[String(c.value)];
    if (c.kind === 'param' && (c.id === 'aud' || c.id === 'prefix') && p1.doc !== 'oidc') return bi('Эта настройка касается только токенов OIDC. Выберите документ «токен OIDC компании», чтобы увидеть её действие.', 'This setting applies only to OIDC tokens. Choose the document “the company’s OIDC token” to see its effect.');
    if (c.kind === 'param' && c.id === 'clock') return last.verdict === '401' ? bi('Часы ушли вперёд, срок документа вышел, и сервер отвечает кодом 401.', 'The clock moved on, the document expired, and the server answers 401.') : bi('Часы ушли вперёд, но срок документа ещё не вышел, и проверка проходит.', 'The clock moved on, but the document has not expired yet, so the check passes.');
    if (c.kind === 'action' && c.id === 'restore') return bi('Учётной записи ci выдан новый токен с её новым uid, и окно паспортного контроля снова его принимает.', 'ci got a new token with its new uid, and the passport desk accepts it again.');
    return null;
  },
};
