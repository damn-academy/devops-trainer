// cozy.x.password-at-work — «Пароль в работе». The service orders-api of team
// Orders (three pods with open connections to the database), the Secret
// orders-db it read at start, the database orders with the roles web and web2,
// and the Credentials of both users are lined up in one row; above them is the
// tenant administrator, who carries a minted password from the API to the
// Secret. The learner builds the order of the steps with the action buttons
// (mint web2, mint web again, write the Secret, restart the pods, revoke web or
// web2), and every step ends with a pod opening a new connection, so the model
// shows whether the service is refused a login. The run of the default order
// (mint web2, write the Secret, restart, revoke web) has no refusal.
//
// Facts, Cozystack 1.8.0: one password per user, a mint replaces it and shows
// it once, a revoke stores a random password nobody gets
// (pkg/registry/core/credential/subresources.go); CloudNativePG applies the
// account Secret within seconds (cnpg.io/reload, release notes v1.8.0);
// PostgreSQL checks the password only at login, so open sessions survive a
// change (auth-password docs). Kubernetes: environment variables from a
// Secret are read when the container starts; `kubectl rollout restart`
// replaces the pods. The refusal text is PostgreSQL's
// `FATAL:  password authentication failed for user "<user>"`.

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, envelope, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';

export type User = 'web' | 'web2';
export type Step = 'mint-web2' | 'mint-web' | 'secret' | 'restart' | 'revoke-web' | 'revoke-web2';
export const STEPS: Step[] = ['mint-web2', 'mint-web', 'secret', 'restart', 'revoke-web', 'revoke-web2'];
/** The order of the walkthrough: no login is refused. */
export const SAFE = 'mint-web2,secret,restart,revoke-web';
/** More steps than this are not added: the story would no longer fit a lesson. */
const MAX_STEPS = 10;

type Place = 'admin' | 'secret' | 'service' | 'db' | 'api';
type Origin = 'NotIssued' | 'Minted' | 'Revoked';

export interface Pod { name: string; user: User; pw: number; conns: number }
export interface PwState {
  /** What the Credentials API shows for each user. */
  cred: Record<User, Origin>;
  /** The password each role accepts in the database: its number, or null for a random one nobody knows. */
  db: Record<User, number | null>;
  /** The Secret orders-db in the team's cluster. */
  secret: { user: User; pw: number };
  pods: Pod[];
  /** The password the administrator holds from the last mint. */
  held: { user: User; pw: number } | null;
  /** New connections refused so far. */
  fails: number;
  /** The last connection attempt: which pod and whether the database let it in. */
  attempt?: { pod: number; ok: boolean };
  env?: { from?: Place; to: Place; lines: string[]; bad?: boolean };
  /** The service's log, newest last. */
  log: string[];
  /** Places that have taken part so far: drawn lit. */
  lit: Place[];
}

const POD_HASH = ['5c8d7f9b4', '6f4b9c2d7', '7a1e3d5c8', '8b2f4e6d9', '9c3a5f7e1', '4d6b8a2c3'];
// Every rollout gives the new pods new random endings, as the ReplicaSet controller does.
const POD_TAIL = [['kx2p9', 'm4q7t', 'z8w3n'], ['b7r2d', 'h9v4c', 'q3x8f'], ['t5n6j', 'w2k9s', 'c8m3p'], ['f4d7z', 'r6q2b', 'v9h5n'], ['j3s8w', 'p7c4t', 'x2f6k'], ['n8b3q', 'd5w7r', 'g4z9m']];
const podName = (gen: number, i: number) => `orders-api-${POD_HASH[gen % POD_HASH.length]}-${POD_TAIL[gen % POD_TAIL.length][i]}`;
const fatal = (u: User) => `FATAL:  password authentication failed for user "${u}"`;

export function parseSeq(seq: unknown): Step[] {
  return String(seq ?? '').split(',').filter((x): x is Step => (STEPS as string[]).includes(x)).slice(0, MAX_STEPS);
}

export function start(): PwState {
  return {
    cred: { web: 'Minted', web2: 'NotIssued' },
    db: { web: 1, web2: null },
    secret: { user: 'web', pw: 1 },
    pods: [0, 1, 2].map((i) => ({ name: podName(0, i), user: 'web' as User, pw: 1, conns: 2 })),
    held: null,
    fails: 0,
    log: [],
    lit: ['service'],
  };
}

/** Whether the running pods still sign in as `u`. */
export const inUse = (s: PwState, u: User) => s.pods.some((p) => p.user === u);

const cap = (ru: string, en: string): Bi => bi(ru, en);

export function passwordRun(p: Params): Frame<PwState>[] {
  const out: Frame<PwState>[] = [];
  let s = start();
  let next = 2;
  let gen = 0;
  let tries = 0;
  // Whether any mint happened yet: an empty hand then means a revoke, not a mint never sent.
  let minted = false;
  const push = (id: string, caption: Bi, focus: Place, patch: Partial<PwState> = {}) => {
    const lit = s.lit.includes(focus) ? s.lit : [...s.lit, focus];
    s = { ...s, attempt: undefined, env: undefined, lit, ...patch };
    out.push({ id, caption, focus, state: s });
  };

  push('start', cap(
    'Сервис orders-api в кластере тенанта работает от имени пользователя web. У каждого из трёх его подов по два открытых соединения с базой orders, а пароль pw-1 поды прочитали из Secret orders-db, когда запускались.',
    'The service orders-api in the tenant cluster runs as the user web. Each of its three pods keeps two open connections to the database orders, and the pods read the password pw-1 from the Secret orders-db when they started.',
  ), 'service');
  push('goal', cap(
    'Пароль pw-1 видели слишком многие, и команда решает его сменить. В манифесте базы уже есть второй пользователь web2 с теми же ролями, но его Credential в состоянии NotIssued, поэтому войти в базу как web2 пока не может никто.',
    'Too many people have seen the password pw-1, and the team decides to change it. The database manifest already has a second user web2 with the same roles, but its Credential is in the state NotIssued, so nobody can sign in as web2 yet.',
  ), 'api');

  // A pod opens one more connection with what it read at start; the database decides.
  const attempt = (id: string, why: Bi | null) => {
    const k = tries++ % 3;
    const pod = s.pods[k];
    const ok = s.db[pod.user] === pod.pw;
    const pods = s.pods.map((x, i) => (i === k && ok ? { ...x, conns: Math.min(3, x.conns + 1) } : x));
    const log = [...s.log, ok ? `${pod.name}: connected as ${pod.user}` : `${pod.name}: ${fatal(pod.user)}`];
    const base = ok
      ? cap(
        `Под ${pod.name} открывает ещё одно соединение как ${pod.user} с паролем pw-${pod.pw}. База принимает этот пароль, и сервис работает без отказов.`,
        `Pod ${pod.name} opens one more connection as ${pod.user} with the password pw-${pod.pw}. The database accepts this password, and the service works with no rejections.`,
      )
      : cap(
        `Под ${pod.name} открывает ещё одно соединение как ${pod.user} с паролем pw-${pod.pw}, а база этот пароль больше не принимает и отвечает отказом при входе. Открытые соединения пода продолжают работать, но новых он открыть не может.`,
        `Pod ${pod.name} opens one more connection as ${pod.user} with the password pw-${pod.pw}, but the database no longer accepts this password and rejects the login. The pod’s open connections keep working, but it cannot open new ones.`,
      );
    push(id, why ? bi(`${base.ru} ${why.ru}`, `${base.en} ${why.en}`) : base, 'db', {
      pods, log, fails: s.fails + (ok ? 0 : 1), attempt: { pod: k, ok },
      env: { from: 'service', to: 'db', lines: [`${pod.user} / pw-${pod.pw}`, ok ? 'ok' : 'FATAL'], bad: !ok },
    });
  };

  parseSeq(p.seq).forEach((step, i) => {
    const n = `${step}-${i}`;
    if (step === 'mint-web' || step === 'mint-web2') {
      minted = true;
      const u: User = step === 'mint-web' ? 'web' : 'web2';
      const pw = next++;
      const old = s.db[u];
      push(n, cap(
        `Администратор отправляет запрос mint к Credential postgres-orders.${u}. Платформа создаёт пароль pw-${pw}, показывает его один раз в ответе и оставляет у себя только проверочное значение, а состояние Credential становится Minted.`,
        `The administrator sends a mint request to the Credential postgres-orders.${u}. The platform creates the password pw-${pw}, shows it once in the reply and keeps only a verifier, and the Credential’s state becomes Minted.`,
      ), 'api', { cred: { ...s.cred, [u]: 'Minted' }, held: { user: u, pw }, env: { from: 'api', to: 'admin', lines: [`${u}: pw-${pw}`] } });
      const was = s.pods.find((x) => x.user === u)?.pw;
      push(`${n}-apply`, !inUse(s, u)
        ? cap(
          `Через несколько секунд CloudNativePG применяет пароль pw-${pw} в базе, и роль ${u} принимает его. Сервис пока не работает от имени ${u}, поэтому для него ничего не изменилось.`,
          `Within a few seconds CloudNativePG applies the password pw-${pw} in the database, and the role ${u} accepts it. The service does not run as ${u} yet, so nothing changed for it.`,
        )
        : old !== null
          ? cap(
            `Через несколько секунд CloudNativePG применяет пароль pw-${pw} в базе, и роль ${u} больше не принимает прежний пароль pw-${old}. Сервис по-прежнему работает от имени ${u} со старым паролем, и это заметно не сразу: PostgreSQL проверяет пароль только при входе, поэтому открытые соединения остаются.`,
            `Within a few seconds CloudNativePG applies the password pw-${pw} in the database, and the role ${u} no longer accepts the previous password pw-${old}. The service still runs as ${u} with the old password, and this does not show at once: PostgreSQL checks the password only at login, so the open connections stay.`,
          )
          : cap(
            `Через несколько секунд CloudNativePG применяет пароль pw-${pw} в базе, и роль ${u} снова принимает вход. Но поды сервиса помнят прежний пароль pw-${was}, поэтому их новые подключения по-прежнему получают отказ, пока новый пароль не попадёт в Secret и поды не перезапустятся.`,
            `Within a few seconds CloudNativePG applies the password pw-${pw} in the database, and the role ${u} accepts logins again. But the service’s pods remember the previous password pw-${was}, so their new connections are still rejected until the new password reaches the Secret and the pods restart.`,
          ), 'db', { db: { ...s.db, [u]: pw }, env: { from: 'api', to: 'db', lines: [`${u}: SCRAM pw-${pw}`] } });
      attempt(`${n}-try`, null);
    } else if (step === 'revoke-web' || step === 'revoke-web2') {
      const u: User = step === 'revoke-web' ? 'web' : 'web2';
      push(n, inUse(s, u)
        ? cap(
          `Администратор отзывает пароль ${u} запросом revoke. Платформа записывает в базу случайный пароль, которого никто не получает, а Credential переходит в состояние Revoked. Сервис всё ещё работает от имени ${u}, и его пароль pw-${s.pods.find((x) => x.user === u)!.pw} перестаёт подходить.`,
          `The administrator revokes the password of ${u} with a revoke request. The platform writes a random password nobody receives into the database, and the Credential moves to the state Revoked. The service still runs as ${u}, and its password pw-${s.pods.find((x) => x.user === u)!.pw} stops working.`,
        )
        : cap(
          `Администратор отзывает пароль ${u} запросом revoke. Платформа записывает в базу случайный пароль, которого никто не получает, а Credential переходит в состояние Revoked. Сервис уже не работает от имени ${u}, поэтому отзыв его не задевает, а пароль, который мог стать известен посторонним, больше никому не пригодится.`,
          `The administrator revokes the password of ${u} with a revoke request. The platform writes a random password nobody receives into the database, and the Credential moves to the state Revoked. The service no longer runs as ${u}, so the revoke does not touch it, and a password that may have leaked is of no use to anyone any more.`,
        ), 'api', { cred: { ...s.cred, [u]: 'Revoked' }, db: { ...s.db, [u]: null }, held: s.held?.user === u ? null : s.held, env: { from: 'api', to: 'db', lines: [`${u}: revoke`] } });
      attempt(`${n}-try`, null);
    } else if (step === 'secret') {
      const held = s.held;
      if (!held) {
        push(n, minted
          ? cap(
            'Администратору нечего записать в Secret orders-db: выданный пароль он отозвал, нового с тех пор не получал, а прежние пароли платформа второй раз не показывает.',
            'The administrator has nothing to write into the Secret orders-db: they revoked the password they had been issued, have received no new one since, and the platform does not show earlier passwords a second time.',
          )
          : cap(
            'Администратору нечего записать в Secret orders-db: он ещё не отправил ни одного запроса mint, поэтому нового пароля у него нет, а пароль pw-1 платформа второй раз не показывает.',
            'The administrator has nothing to write into the Secret orders-db: they have not sent a single mint request yet, so they hold no new password, and the platform does not show the password pw-1 a second time.',
          ), 'secret');
      } else {
        push(n, cap(
          `Администратор записывает пользователя ${held.user} и пароль pw-${held.pw} в Secret orders-db кластера тенанта. Поды сервиса прочитали Secret, когда запускались, поэтому продолжают работать с прежним значением.`,
          `The administrator writes the user ${held.user} and the password pw-${held.pw} into the Secret orders-db of the tenant cluster. The service’s pods read the Secret when they started, so they keep working with the previous value.`,
        ), 'secret', { secret: { ...held }, env: { from: 'admin', to: 'secret', lines: [`user: ${held.user}`, `password: pw-${held.pw}`] } });
      }
      attempt(`${n}-try`, null);
    } else if (step === 'restart') {
      gen++;
      const sec = s.secret;
      const ok = s.db[sec.user] === sec.pw;
      const pods = [0, 1, 2].map((i) => ({ name: podName(gen, i), user: sec.user, pw: sec.pw, conns: ok ? 2 : 0 }));
      const log = [...s.log, ...pods.map((x) => (ok ? `${x.name}: connected as ${x.user}` : `${x.name}: ${fatal(x.user)}`))];
      push(n, cap(
        `Команда kubectl rollout restart deployment orders-api заменяет поды сервиса по одному. Новые поды читают Secret orders-db при запуске и подключаются как ${sec.user} с паролем pw-${sec.pw}, а соединения старых подов закрываются вместе с ними.`,
        `The command kubectl rollout restart deployment orders-api replaces the service’s pods one at a time. The new pods read the Secret orders-db at start and connect as ${sec.user} with the password pw-${sec.pw}, while the old pods’ connections close together with them.`,
      ), 'service', { pods: s.pods, env: { from: 'secret', to: 'service', lines: [`${sec.user} / pw-${sec.pw}`] } });
      push(`${n}-done`, ok
        ? cap(
          `Все три новых пода вошли в базу как ${sec.user} с паролем pw-${sec.pw}. Сервис переключился на новый пароль, и ни одно подключение не получило отказа.`,
          `All three new pods signed in to the database as ${sec.user} with the password pw-${sec.pw}. The service has switched to the new password, and no connection was rejected.`,
        )
        : cap(
          `Новые поды пытаются войти как ${sec.user} с паролем pw-${sec.pw}, но база этот пароль не принимает, и каждый под получает отказ. У сервиса не осталось ни одного соединения с базой: это простой, пока в Secret не окажется действующий пароль.`,
          `The new pods try to sign in as ${sec.user} with the password pw-${sec.pw}, but the database does not accept it, and every pod is rejected. The service has no connection to the database left: this is downtime until the Secret holds a working password.`,
        ), 'db', { pods, log, fails: s.fails + (ok ? 0 : 3), env: { from: 'service', to: 'db', lines: [`${sec.user} / pw-${sec.pw}`, ok ? 'ok' : 'FATAL'], bad: !ok } });
      // Why the rollout did not stop at the first pod that failed to sign in (review round 23.12.2026, СХЕ-1/3).
      if (!ok) push(`${n}-probe`, cap(
        'Замена не остановилась на первом поде, потому что у этого сервиса нет проверки готовности, которая зависит от базы: Kubernetes считал каждый новый под готовым сразу после запуска и удалял следующий старый. Будь у сервиса такая проверка, замена остановилась бы на первом новом поде, а старые поды продолжили бы работать.',
        'The rollout did not stop at the first pod, because this service has no readiness probe that depends on the database: Kubernetes counted every new pod as ready as soon as it started and removed the next old one. With such a probe the rollout would stop at the first new pod, and the old pods would keep working.',
      ), 'service');
    }
  });
  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number }
interface Layout { size: { w: number; h: number }; box: Record<Place, Box>; envW: number }

// The gaps between the blocks are wide enough for the labels of the links between them.
const wide = (): Layout => ({
  size: { w: 872, h: 360 },
  box: {
    admin: { x: 16, y: 10, w: 650, h: 64 },
    secret: { x: 16, y: 120, w: 150, h: 226 },
    service: { x: 236, y: 120, w: 226, h: 226 },
    db: { x: 522, y: 120, w: 144, h: 226 },
    api: { x: 716, y: 10, w: 140, h: 336 },
  },
  envW: 150,
});

const narrow = (): Layout => {
  const x = 12, w = 348;
  return {
    size: { w: 372, h: 790 },
    box: {
      admin: { x, y: 10, w, h: 60 },
      secret: { x, y: 90, w, h: 92 },
      service: { x, y: 212, w, h: 196 },
      db: { x, y: 438, w, h: 120 },
      api: { x, y: 588, w, h: 192 },
    },
    envW: 150,
  };
};

const LAYOUTS = { wide: wide(), narrow: narrow() };
const layoutOf = (n: boolean) => (n ? LAYOUTS.narrow : LAYOUTS.wide);

// The state of a Credential is told by its text color: a green or red frame means a block acting now or a refused login.
const ORIGIN_TXT: Record<Origin, string> = { NotIssued: 'dx-small dx-muted', Minted: 'dx-small dx-okt', Revoked: 'dx-small dx-errt' };

function draw(g: SVGGElement, f: Frame<PwState>, v: { narrow?: boolean; p: Params; animate: boolean }) {
  const s = f.state;
  const Lo = layoutOf(!!v.narrow);
  const B = Lo.box;
  const lit = (x: Place) => s.lit.includes(x);
  const cls = (x: Place) => (f.focus === x ? (x === 'db' && s.attempt && !s.attempt.ok ? 'box box-err' : 'box box-ok') : 'box');
  const cx = (b: Box) => b.x + b.w / 2;
  const cy = (b: Box) => b.y + b.h / 2;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));

  // The links: the pods read the Secret at start, they hold connections to the database, and the
  // Credentials API sets the password of a role. Lines go first, their labels are drawn over the blocks last.
  const podY = (i: number) => (v.narrow ? B.service.y + 40 + i * 50 : B.service.y + 44 + i * 58);
  const labels: SVGElement[] = [];
  const label = (x: number, y: number, str: Bi, anchor: 'start' | 'middle' | 'end' = 'middle') => labels.push(text(x, y, t(str), 'dx-small dx-muted dx-halo', 0, anchor));
  if (!v.narrow) {
    s.pods.forEach((p, i) => {
      if (p.conns > 0) add(line([B.service.x + B.service.w - 10, podY(i) + 20], [B.db.x, podY(i) + 20], 'wire-thin'));
    });
    const gapSvc = (B.service.x + B.service.w + B.db.x) / 2;
    label(gapSvc, B.service.y + 22, bi('соединения', 'connections'));
    add(line([B.secret.x + B.secret.w, cy(B.secret)], [B.service.x, cy(B.secret)], 'wire-dash'));
    label((B.secret.x + B.secret.w + B.service.x) / 2, cy(B.secret) - 8, bi('при запуске', 'at start'));
    add(line([B.api.x, cy(B.db)], [B.db.x + B.db.w, cy(B.db)], 'wire-dash'));
    label((B.api.x + B.db.x + B.db.w) / 2, cy(B.db) - 8, bi('пароль', 'password'));
  } else {
    // On a phone the blocks stand in a column: the same links run down the gaps between them, labeled beside the line.
    const lx = B.secret.x + 60;
    add(line([lx, B.secret.y + B.secret.h], [lx, B.service.y], 'wire-dash'));
    label(lx + 8, (B.secret.y + B.secret.h + B.service.y) / 2 + 4, bi('поды читают Secret при запуске', 'the pods read the Secret at start'), 'start');
    if (s.pods.some((p) => p.conns > 0)) add(line([lx, B.service.y + B.service.h], [lx, B.db.y], 'wire-thin'));
    label(lx + 8, (B.service.y + B.service.h + B.db.y) / 2 + 4, bi('соединения с базой', 'connections to the database'), 'start');
    const rx = B.db.x + B.db.w - 40;
    add(line([rx, B.api.y], [rx, B.db.y + B.db.h], 'wire-dash'));
    label(rx - 8, (B.db.y + B.db.h + B.api.y) / 2 + 4, bi('пароль роли задаёт API', 'the API sets the role’s password'), 'end');
  }

  // the administrator with the password in hand
  const held = s.held ? t(bi(`на руках: ${s.held.user} / pw-${s.held.pw}`, `in hand: ${s.held.user} / pw-${s.held.pw}`)) : t(bi('выданного пароля на руках нет', 'no minted password in hand'));
  g.append(el('admin', scene, lit('admin') ? '' : 'pale', rect(B.admin.x, B.admin.y, B.admin.w, B.admin.h, cls('admin')),
    text(B.admin.x + 10, B.admin.y + 18, t(bi('администратор тенанта academy · kubectl', 'administrator of the academy tenant · kubectl')), 'dx-small dx-muted'),
    text(B.admin.x + 10, B.admin.y + 40, held, 'dx-mono dx-small')));

  // the Secret of the service
  g.append(el('secret', scene, lit('secret') ? '' : 'pale', rect(B.secret.x, B.secret.y, B.secret.w, B.secret.h, cls('secret')),
    text(B.secret.x + 10, B.secret.y + 18, t(bi('кластер тенанта', 'tenant cluster')), 'dx-small dx-muted'),
    text(B.secret.x + 10, B.secret.y + 36, 'Secret orders-db', 'dx-small'),
    text(B.secret.x + 10, B.secret.y + 58, `user: ${s.secret.user}`, 'dx-mono dx-small'),
    text(B.secret.x + 10, B.secret.y + 74, `password: pw-${s.secret.pw}`, 'dx-mono dx-small')));

  // the service and its pods
  g.append(el('service', scene, '', rect(B.service.x, B.service.y, B.service.w, B.service.h, cls('service')),
    text(B.service.x + 10, B.service.y + 18, t(bi('кластер тенанта', 'tenant cluster')), 'dx-small dx-muted'),
    text(B.service.x + 10, B.service.y + 34, 'Deployment orders-api', 'dx-small')));
  s.pods.forEach((p, i) => {
    const y = podY(i);
    const bad = s.db[p.user] !== p.pw;
    const tried = s.attempt?.pod === i;
    g.append(el(`pod-${i}`, scene, '', rect(B.service.x + 8, y, B.service.w - 16, v.narrow ? 44 : 50, tried ? (s.attempt!.ok ? 'box box-ok' : 'box box-err') : bad ? 'box box-warn' : 'chip', 4),
      text(B.service.x + 16, y + 16, p.name, 'dx-mono dx-small'),
      text(B.service.x + 16, y + 32, t(bi(`${p.user} / pw-${p.pw} · соединений: ${p.conns}`, `${p.user} / pw-${p.pw} · connections: ${p.conns}`)), `dx-small ${p.conns ? '' : 'dx-errt'}`)));
  });

  // the database and its two roles
  g.append(el('db', scene, lit('db') ? '' : 'pale', rect(B.db.x, B.db.y, B.db.w, B.db.h, cls('db')),
    text(B.db.x + 10, B.db.y + 18, 'tenant-academy', 'dx-small dx-muted'),
    text(B.db.x + 10, B.db.y + 34, 'Postgres orders', 'dx-small')));
  (['web', 'web2'] as User[]).forEach((u, i) => {
    const y = B.db.y + 48 + i * (v.narrow ? 34 : 50);
    const pw = s.db[u];
    g.append(el(`role-${u}`, scene, '', rect(B.db.x + 8, y, B.db.w - 16, v.narrow ? 28 : 42, 'chip', 4),
      text(B.db.x + 16, y + 17, t(bi(`роль ${u}`, `role ${u}`)), 'dx-small'),
      text(B.db.x + (v.narrow ? 130 : 16), y + (v.narrow ? 17 : 33), pw === null ? t(bi('пароль: случайный', 'password: random')) : t(bi(`пароль: pw-${pw}`, `password: pw-${pw}`)), 'dx-mono dx-small')));
  });

  // the Credentials API
  g.append(el('api', scene, lit('api') ? '' : 'pale', rect(B.api.x, B.api.y, B.api.w, B.api.h, cls('api')),
    text(B.api.x + 10, B.api.y + 18, 'core.cozystack.io', 'dx-small dx-muted'),
    text(B.api.x + 10, B.api.y + 34, 'Credentials API', 'dx-small')));
  (['web', 'web2'] as User[]).forEach((u, i) => {
    const y = v.narrow ? B.api.y + 46 + i * 70 : B.api.y + 60 + i * 120;
    g.append(el(`cred-${u}`, scene, '', rect(B.api.x + 8, y, B.api.w - 16, v.narrow ? 60 : 96, 'chip', 4),
      text(B.api.x + 16, y + 18, `postgres-orders.`, 'dx-mono dx-small'),
      text(B.api.x + 16, y + 32, u, 'dx-mono dx-small'),
      text(B.api.x + 16, y + 50, s.cred[u], ORIGIN_TXT[s.cred[u]])));
  });

  for (const l of labels) g.append(l);

  // the moving envelope: a password or a login
  if (s.env) {
    const at = (x: Place): Pt => (x === 'admin' ? [v.narrow ? 270 : 520, B.admin.y + B.admin.h / 2] : [v.narrow ? 285 : cx(B[x]), v.narrow ? B[x].y + 30 : cy(B[x]) + 70]);
    const lines = s.env.bad ? [...s.env.lines.slice(0, -1), `✕ ${s.env.lines.at(-1)}`] : s.env.lines;
    g.append(mover(s.env.from ? at(s.env.from) : undefined, at(s.env.to), { narrow: !!v.narrow, p: v.p, animate: v.animate }, envelope(lines, s.env.bad ? 'kill' : '', Lo.envW)));
  }
}

const card = (title: Bi | string, what: [string, string], who: [string, string], see?: string) => ({ title, what: bi(what[0], what[1]), who: bi(who[0], who[1]), ...(see ? { see } : {}) });
const POD_CARD = card(bi('Под сервиса', 'A pod of the service'), ['Один из трёх подов Deployment orders-api. Под прочитал пользователя и пароль из Secret orders-db, когда запускался, и поддерживает несколько открытых соединений с базой. Когда пулу нужно новое соединение, под входит в базу заново, и только тогда база проверяет пароль. Жёлтая рамка означает, что пароль пода база уже не примет.', 'One of the three pods of Deployment orders-api. The pod read the user and the password from the Secret orders-db when it started, and it keeps a few open connections to the database. When the pool needs a new connection, the pod signs in again, and only then does the database check the password. A yellow frame means that the database will no longer accept the pod’s password.'], ['Под создаёт контроллер Deployment в кластере тенанта.', 'The Deployment controller in the tenant cluster creates the pod.'], 'kubectl get pods -l app=orders-api');

export const passwordScene: Scene<PwState> = {
  id: 'cozy.x.password-at-work',
  title: bi('Пароль в работе', 'A password at work'),
  summary: bi(
    'Сервис orders-api, Secret orders-db, из которого он берёт пароль, база orders с ролями web и web2 и объекты Credential обоих пользователей стоят на одной линии, а сверху администратор тенанта, который переносит выданный пароль. Конверт показывает, что передаётся на шаге: пароль или вход в базу; красный конверт с крестиком означает отказ при входе. Зелёная рамка отмечает блок, который действует сейчас, красная — отказ, жёлтая рамка у пода — пароль, который база уже не примет, бледные блоки пока не участвовали.',
    'The service orders-api, the Secret orders-db it takes its password from, the database orders with the roles web and web2, and the Credential objects of both users are lined up in one row, with the tenant administrator above them carrying a minted password. The envelope shows what is passed on in a step, a password or a login; a red envelope with a cross means a rejected login. A green frame marks the block acting now, a red one a rejection, a yellow frame on a pod a password the database will no longer accept, and pale blocks have not taken part yet.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('Конверт: пароль или вход в базу', 'Envelope: a password or a login to the database') },
    { cls: 'sw-ok', text: bi('Зелёная рамка: блок действует сейчас, вход принят', 'Green frame: the block is acting now, the login is accepted') },
    { cls: 'sw-err', text: bi('Красная рамка: база отказала во входе', 'Red frame: the database rejected the login') },
    { cls: 'sw-warn', text: bi('Жёлтая рамка у пода: пароль пода база уже не примет', 'Yellow frame on a pod: the database will no longer accept the pod’s password') },
    { cls: 'sw-pale', text: bi('Бледный блок: пока не участвовал', 'Pale block: has not taken part yet') },
  ],
  knobs: [
    { id: 'seq', label: bi('Порядок шагов', 'The order of the steps'), kind: 'choice', default: SAFE, hidden: true },
  ],
  actions: [
    { id: 'reset', label: bi('Начать с начала, когда сервис снова работает от имени web с паролем pw-1', 'Start over: the service runs as web with pw-1 again'), apply: (p) => ({ ...p, seq: '-' }) },
    { id: 'mint-web2', label: bi('Выдать пароль для web2 (mint)', 'Mint a password for web2'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'mint-web2') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    { id: 'mint-web', label: bi('Выдать новый пароль для web (mint)', 'Mint a new password for web'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'mint-web') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    { id: 'secret', label: bi('Записать выданный пароль в Secret сервиса', 'Write the minted password into the service’s Secret'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'secret') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    { id: 'restart', label: bi('Перезапустить поды сервиса (rollout restart)', 'Restart the service’s pods (rollout restart)'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'restart') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    { id: 'revoke-web', label: bi('Отозвать пароль web (revoke)', 'Revoke the password of web'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'revoke-web') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    { id: 'revoke-web2', label: bi('Отозвать пароль web2 (revoke)', 'Revoke the password of web2'), apply: (p) => ({ ...p, seq: addStep(p.seq, 'revoke-web2') }), when: (p) => parseSeq(p.seq).length < MAX_STEPS },
    // At the limit the step buttons go; this one says why and starts over (review round 23.12.2026, СХЕ-6/1).
    { id: 'limit', label: bi(`Начать с начала, потому что в порядке уже ${MAX_STEPS}\u00a0шагов и больше схема не принимает`, `Start over: the order already has ${MAX_STEPS} steps, the most the diagram takes`), apply: (p) => ({ ...p, seq: '-' }), when: (p) => parseSeq(p.seq).length >= MAX_STEPS },
  ],
  asks: [
    {
      id: 'revoke-in-use',
      prompt: bi('Поды сервиса работают от имени пользователя web, и их пароль база пока принимает. Что произойдёт, если сейчас отозвать пароль web?', 'The service’s pods run as the user web, and the database still accepts their password. What happens if you revoke the password of web now?'),
      options: [
        { id: 'new-fail', text: bi('Открытые соединения останутся, а новые подключения сервиса получат отказ', 'The open connections stay, while the service’s new connections are rejected') },
        { id: 'all-drop', text: bi('Все соединения сервиса оборвутся в тот же момент', 'All of the service’s connections break at that moment') },
        { id: 'nothing', text: bi('Ничего не случится, потому что сервис уже вошёл в базу и пароль ему больше не нужен', 'Nothing: the service has already signed in, and it needs the password no more') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'revoke-web' && usesWorkingWeb(p),
      resolve: (frames) => {
        const last = frames.at(-1)!.state as PwState;
        return last.attempt && !last.attempt.ok && last.pods.some((x) => x.conns > 0) ? 'new-fail' : last.pods.every((x) => x.conns === 0) ? 'all-drop' : 'nothing';
      },
      why: bi('Отзыв записывает в базу случайный пароль, а PostgreSQL проверяет пароль только при входе. Поэтому уже открытые соединения работают дальше, а первое же новое подключение сервиса со старым паролем получает отказ.', 'A revoke writes a random password into the database, and PostgreSQL checks the password only at login. So the connections that are already open keep working, and the service’s very next new connection with the old password is rejected.'),
    },
    {
      id: 'remint-in-use',
      prompt: bi('Поды сервиса работают от имени web с паролем из Secret, и база этот пароль принимает. Вы выдаёте web новый пароль, а сервис не трогаете. Что станет с паролем, который лежит в Secret?', 'The service’s pods run as web with the password from the Secret, and the database accepts it. You mint a new password for web and leave the service alone. What becomes of the password in the Secret?'),
      options: [
        { id: 'dead', text: bi('Через несколько секунд он перестанет подходить для новых подключений', 'Within a few seconds it stops working for new connections') },
        { id: 'both', text: bi('Старый пароль будет работать вместе с новым, пока его не отзовут', 'It keeps working alongside the new one until someone revokes it') },
        { id: 'kept', text: bi('Пароль в Secret останется действующим, а новый пароль понадобится только новым подам', 'The password in the Secret stays valid, and the new password is needed only by new pods') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'mint-web' && usesWorkingWeb(p),
      resolve: (frames) => (frames.at(-1)!.state.attempt?.ok === false ? 'dead' : 'kept'),
      why: bi('У пользователя Postgres в Cozystack 1.8.0 один пароль. Новый `mint` заменяет его, CloudNativePG через несколько секунд применяет замену в базе, и пароль из Secret сервиса подходить перестаёт.', 'A Postgres user in Cozystack 1.8.0 has one password. A new `mint` replaces it, CloudNativePG applies the change in the database within a few seconds, and the password in the service’s Secret stops working.'),
    },
  ],
  cards: {
    admin: card(bi('Администратор тенанта', 'Tenant administrator'), ['Человек или конвейер с уровнем доступа admin в тенанте academy. Он отправляет запросы mint и revoke к Credentials API и переносит выданный пароль в Secret сервиса. Платформа показывает пароль только ему и только один раз.', 'A person or a pipeline with the admin access level in the academy tenant. It sends mint and revoke requests to the Credentials API and carries the minted password into the service’s Secret. The platform shows the password only to it and only once.'], ['Команда «Заказы» назначает этот уровень доступа через группу tenant-academy-admin.', 'The Orders team grants this access level through the group tenant-academy-admin.'], 'kubectl auth can-i create credentials --subresource=mint -n tenant-academy'),
    secret: card('Secret orders-db', ['Secret в кластере, где работает сервис: в нём лежат пользователь и пароль, с которыми сервис входит в базу. Поды читают его в переменные окружения при запуске, поэтому новое значение доходит до сервиса только после перезапуска подов.', 'A Secret in the cluster where the service runs: it holds the user and the password the service signs in to the database with. The pods read it into environment variables at start, so a new value reaches the service only after the pods restart.'], ['Этот Secret создаёт команда «Заказы» в своём кластере.', 'The Orders team creates this Secret in its own cluster.'], 'kubectl get secret orders-db -o yaml'),
    service: card('Deployment orders-api', ['Сервис заказов работает в трёх подах. Каждый под поддерживает пул соединений с базой orders и открывает новое соединение, когда пулу его не хватает.', 'The order service, running as three pods. Each pod keeps a pool of connections to the orders database and opens a new connection when the pool runs short.'], ['Сервис выкладывает команда «Заказы».', 'The Orders team deploys the service.'], 'kubectl get deployment orders-api'),
    'pod-0': POD_CARD, 'pod-1': POD_CARD, 'pod-2': POD_CARD,
    db: card('Postgres orders', ['База заказов в пространстве имён tenant-academy. При каждом входе PostgreSQL сверяет пароль с проверочным значением роли, а уже открытые соединения не перепроверяет.', 'The orders database in the namespace tenant-academy. At every login PostgreSQL checks the password against the role’s verifier, and it does not recheck connections that are already open.'], ['Команда заказывает базу, а оператор CloudNativePG ведёт её экземпляры и роли.', 'The team orders the database, and the CloudNativePG operator runs its instances and roles.'], 'psql -h postgres-orders-rw.tenant-academy -U web orders'),
    'role-web': card(bi('Роль web', 'Role web'), ['Пользователь web из spec.users базы orders, член роли orders_admin. Его пароль задаёт только Credentials API, а пароль, заданный внутри базы, оператор возвращает к своему.', 'The user web from spec.users of the orders database, a member of the role orders_admin. Only the Credentials API sets its password, and the operator reverts a password set inside the database to its own.'], ['Роль описывает чарт Postgres, а создаёт в базе оператор CloudNativePG.', 'The Postgres chart describes the role, and the CloudNativePG operator creates it in the database.'], 'kubectl get credentials.core.cozystack.io -n tenant-academy'),
    'role-web2': card(bi('Роль web2', 'Role web2'), ['Второй пользователь с теми же ролями, что у web: команда добавила его в spec.users и в roles.admin базы orders, чтобы переводить на него сервис при смене пароля.', 'A second user with the same roles as web: the team added it to spec.users and to roles.admin of the orders database to move the service to it when the password changes.'], ['Роль описывает чарт Postgres, а создаёт в базе оператор CloudNativePG.', 'The Postgres chart describes the role, and the CloudNativePG operator creates it in the database.'], 'kubectl get credentials.core.cozystack.io -n tenant-academy'),
    api: card('Credentials API', ['API core.cozystack.io, через который команда получает пароли пользователей Postgres. Подресурс mint выдаёт новый пароль и заменяет прежний, revoke записывает случайный пароль, которого никто не получает.', 'The core.cozystack.io API through which the team gets Postgres user passwords. The mint subresource issues a new password and replaces the previous one, and revoke writes a random password nobody receives.'], ['Этот API обслуживает сервер платформы cozystack-api.', 'The platform’s server cozystack-api serves this API.'], 'kubectl get credentials.core.cozystack.io -n tenant-academy'),
    'cred-web': card('postgres-orders.web', ['Объект Credential пользователя web. Состояние показывает, откуда взялся действующий пароль: NotIssued, Minted или Revoked.', 'The Credential object of the user web. Its state shows where the current password came from: NotIssued, Minted or Revoked.'], ['Платформа создаёт его вместе с пользователем.', 'The platform creates it together with the user.'], 'kubectl get credentials.core.cozystack.io -n tenant-academy postgres-orders.web -o yaml'),
    'cred-web2': card('postgres-orders.web2', ['Объект Credential пользователя web2. Пока его состояние NotIssued, войти в базу как web2 не может никто.', 'The Credential object of the user web2. While its state is NotIssued, nobody can sign in as web2.'], ['Платформа создаёт его вместе с пользователем.', 'The platform creates it together with the user.'], 'kubectl get credentials.core.cozystack.io -n tenant-academy postgres-orders.web2 -o yaml'),
  },
  size: (n) => layoutOf(n).size,
  done: bi('Пароль сменён, и сервис не получил ни одного отказа. Нажмите «Начать с начала» в разделе «Действия» и попробуйте другой порядок: отзовите пароль web, пока сервис работает от его имени, или выдайте новый пароль тому же пользователю web.', 'The password is changed, and the service was not rejected once. Press “Start over” under “Actions” and try another order: revoke the password of web while the service is connected as that user, or mint a new password for the same user web.'),
  // The completion line follows the order the learner built: a refused login or a leaked password still valid is not a success.
  doneFor(frames) {
    const last = frames[frames.length - 1].state;
    if (last.fails > 0) {
      const bad = [...last.log].reverse().find((x) => x.includes('FATAL'));
      const pod = bad ? bad.slice(0, bad.indexOf(':')) : '';
      return {
        ok: false,
        text: bi(
          `Сервис получил отказ при входе ${last.fails === 1 ? 'один раз' : `${last.fails} ${last.fails % 10 >= 2 && last.fails % 10 <= 4 && (last.fails % 100 < 12 || last.fails % 100 > 14) ? 'раза' : 'раз'}`}: под ${pod} входил с паролем, который база уже не принимает. Нажмите «Начать с начала» в разделе «Действия» и найдите порядок шагов без отказов.`,
          `The service was denied a login ${last.fails === 1 ? 'once' : `${last.fails} times`}: pod ${pod} signed in with a password the database no longer accepts. Press “Start over” under “Actions” and find an order of steps with no rejections.`,
        ),
      };
    }
    if (last.db.web === 1) {
      return {
        ok: false,
        text: bi('Сервис входит в базу без отказов, но пароль pw-1, который видели слишком многие, всё ещё действует. Добавьте шаги из раздела «Действия», чтобы перевести сервис на новый пароль и отозвать старый.', 'The service signs in with no rejections, but the leaked password pw-1 still works. Add steps under “Actions” to move the service to a new password and revoke the old one.'),
      };
    }
    return null;
  },
  // After an action, the model shows the refused login the action led to, if there is one.
  jump(c, frames, p) {
    if (c.kind !== 'action') return undefined;
    const seq = parseSeq(p.seq);
    if (!seq.length) return undefined;
    // The frames the action added are named after its step and its place in the order.
    const from = frames.findIndex((f) => f.id.startsWith(`${seq[seq.length - 1]}-${seq.length - 1}`));
    const i = frames.findIndex((f, k) => k >= Math.max(1, from) && f.state.fails > frames[k - 1].state.fails);
    return from >= 0 && i >= 0 ? i : undefined;
  },
  cardUnderStage: true,
  compactPhone: true,
  scrollOnPhone: true,
  run: (p) => passwordRun(p),
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const s = f.state;
    const conns = s.pods.reduce((a, x) => a + x.conns, 0);
    const head = h('p', {}, t(bi(`Отказов при входе: ${s.fails}. Открытых соединений сервиса: ${conns}.`, `Rejected logins: ${s.fails}. Open connections of the service: ${conns}.`)));
    if (!s.log.length) return h('div.dx-below', {}, head);
    return h('div.dx-below', {}, head, h('h5', {}, t(bi('Журнал сервиса', 'The service’s log'))), h('pre.dx-term.dx-wrap', {}, s.log.slice(-5).join('\n')));
  },
  delta(prev, next) {
    const a = prev.at(-1)!.state.fails;
    const b = next.at(-1)!.state.fails;
    if (next.length < prev.length && b === 0) return bi('Модель вернулась к началу: сервис работает от имени web с паролем pw-1, и отказов пока нет.', 'The model is back at the start: the service runs as web with pw-1, and there are no rejections yet.');
    if (b > a) return bi(`После этого шага число отказов при входе выросло на ${b - a}. Посмотрите, какой под и с каким паролем пытался войти.`, `After this step the service got ${b - a} rejected login${b - a === 1 ? '' : 's'}. Look at which pod tried to sign in and with which password.`);
    return bi('После этого шага сервис по-прежнему входит в базу без отказов.', 'After this step the service still signs in to the database with no rejections.');
  },
};

function addStep(seq: unknown, step: Step): string {
  const cur = parseSeq(seq);
  return [...cur, step].join(',') || step;
}

/** Before the step just added, the service still signed in as web with a password the database accepted (the predictions ask only then). */
function usesWorkingWeb(p: Params): boolean {
  const before = parseSeq(p.seq).slice(0, -1).join(',') || '-';
  const last = passwordRun({ ...p, seq: before }).at(-1)!.state;
  return last.pods.some((x) => x.user === 'web' && last.db.web === x.pw);
}

// `draw` needs the scene for its cards; keep one reference.
const scene = passwordScene;
