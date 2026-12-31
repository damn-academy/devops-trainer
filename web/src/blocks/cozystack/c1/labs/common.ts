// Helpers and manifests shared by the C1 labs. Manifests follow
// goldens/1.8.0/yaml and the drafts of each lab; checks read CozyFacts
// (engine/cozystack-kw/lab-types.ts). A lab continues the tenant the learner
// left in earlier labs: `prepare` creates what is missing, `setup` brings what
// exists to the lab's start (prepare.ts).

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { CozyFacts, CozyStepFacts, LabSetup, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import type { WorkshopWidget } from '../../../../engine/workshop/types';

export { NS, TENANT_ACADEMY, TENANT_TEAMA, app, isTrue, release, livePods, typedOk } from '../../c0/labs/common';

/** Postgres orders of the course: two instances, users web (owner of the data) and report (reads only), database orders. */
export const POSTGRES_ORDERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  resourcesPreset: t1.micro
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin:
        - web
        readonly:
        - report
`;

/** The fields of orders the C1 labs rely on, as a merge patch for an orders an earlier lab (or C0) left without them. */
export const ORDERS_USERS_PATCH = JSON.stringify({ spec: { users: { web: {}, report: {} }, databases: { orders: { roles: { admin: ['web'], readonly: ['report'] } } } } });

export const CREDENTIAL_REQUEST = '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n';

/** The JSON of `kubectl get <x> -o json` as the platform administrator, or undefined. */
export async function getJson(p: LabSetup, ...args: string[]): Promise<Record<string, any> | undefined> {
  const r = await p.kubectl(['get', ...args, '-o', 'json']);
  if (r.code !== 0) return undefined;
  try { return JSON.parse(r.stdout); } catch { return undefined; }
}

/** GiB of a size such as 4Gi or 512Mi. */
const gib = (q: unknown) => { const m = /^(\d+(?:\.\d+)?)(Gi|Mi|Ti)?$/.exec(String(q ?? '')); return m ? Number(m[1]) * ({ Mi: 1 / 1024, Gi: 1, Ti: 1024 } as Record<string, number>)[m[2] ?? 'Gi'] : NaN; };

const cond = (o: Record<string, any> | undefined, type: string) => (o?.status?.conditions ?? []).find((c: { type: string }) => c.type === type)?.status;

/** Waits until an application of apps.cozystack.io is Ready and WorkloadsReady. */
export async function untilReady(p: LabSetup, plural: string, name: string, ns = 'tenant-academy', timeoutMs?: number): Promise<void> {
  await p.until(t(bi(`приложение ${name} становится готовым`, `waiting for application ${name} to become Ready`)), async () => {
    const a = await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns, name);
    return cond(a, 'Ready') === 'True' && cond(a, 'WorkloadsReady') === 'True';
  }, timeoutMs);
}

/** Merge-patches an application as the platform administrator when `differs` says its spec is not what the lab starts from. */
export async function ensureSpec(p: LabSetup, plural: string, name: string, differs: (spec: Record<string, any>) => boolean, patch: string, ns = 'tenant-academy'): Promise<boolean> {
  const a = await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns, name);
  if (!a || !differs(a.spec ?? {})) return false;
  const r = await p.kubectl(['patch', `${plural}.apps.cozystack.io`, '-n', ns, name, '--type=merge', '-p', patch]);
  if (r.code !== 0) throw new Error(r.stderr || r.stdout);
  return true;
}

/** Orders with users web and report and the database orders, Ready. */
export async function ensureOrders(p: LabSetup): Promise<void> {
  await ensureSpec(p, 'postgreses', 'orders', (s) => !s.users?.web || !s.users?.report || !s.databases?.orders?.roles?.readonly?.includes('report'), ORDERS_USERS_PATCH);
  // A shrink left in place (the last task of c1.change-app) keeps the release failed: give the order its volume size back.
  const claim = await getJson(p, 'pvc', '-n', 'tenant-academy', 'postgres-orders-1');
  const have = String(claim?.spec?.resources?.requests?.storage ?? '');
  if (have) await ensureSpec(p, 'postgreses', 'orders', (s) => gib(s.size) < gib(have), JSON.stringify({ spec: { size: have } }));
  await untilReady(p, 'postgreses', 'orders');
}

/** Deletes an application when it exists and waits until it is gone. */
export async function ensureAbsent(p: LabSetup, plural: string, name: string, ns = 'tenant-academy'): Promise<void> {
  if (!(await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns, name))) return;
  await p.kubectl(['delete', `${plural}.apps.cozystack.io`, '-n', ns, name, '--wait=false']);
  await p.until(t(bi(`удаляется приложение ${name}`, `application ${name} is being deleted`)), async () => !(await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns, name)));
}

/** A typed command that matches `line`, with any exit code, as `who` when given, whose output has every one of `out`. */
export function typedAny(c: CozyFacts, line: RegExp, out: (string | RegExp)[] = [], who?: string): TypedFact | undefined {
  return c.typed.find((x) => line.test(x.line) && (!who || x.who === who) && out.every((o) => (typeof o === 'string' ? x.out.includes(o) : o.test(x.out))));
}

/** The writer runs of the facts (obs/writer.ts) on a Postgres of tenant academy. */
export const writerRuns = (c: CozyFacts, app = 'orders') => (c.writer ?? []).filter((r) => r.ns === 'tenant-academy' && r.app === app);

// ---------------------------------------------------------------------------
// Question goals. A part's text can carry a question with options; the
// learner picks one in the steps panel, sees why it is right or not, and the
// goal of that question ticks once the right option is picked. Whether an
// option is right can depend on the platform at the moment of the answer
// (which node runs the primary now): `right` then reads the facts the steps
// panel last received.

export interface ChoiceOption {
  /** The option's label; a function reads the facts the steps panel last received (null before the first round), so numbers follow the live platform. */
  text: Bi | ((f: CozyStepFacts | null) => Bi);
  /** Whether this option is right, now. */
  right: boolean | ((f: CozyStepFacts) => boolean);
  /** Shown after the pick: why the option is right or not; a function reads the facts as `text` does. */
  why: Bi | ((f: CozyStepFacts | null) => Bi);
}

/** An option's text or explanation with the facts of the moment. */
export const optionBi = (x: ChoiceOption['text'], f: CozyStepFacts | null): Bi => (typeof x === 'function' ? x(f) : x);

const answers = new Map<string, number>();

/** Picks option `index` of question `key` with the facts of the moment; returns whether it was right. The steps panel and the tests call it. */
export function answer(key: string, options: ChoiceOption[], index: number, f: CozyStepFacts | null): boolean {
  const o = options[index];
  const right = typeof o.right === 'function' ? !!f && o.right(f) : o.right;
  if (right) answers.set(key, Date.now());
  return right;
}

/** Whether question `key` has been answered right. */
export const answered = (key: string) => answers.has(key);

/** Tests: forget the answers. */
export function resetAnswers(): void { answers.clear(); }

const UI = {
  right: bi('Верно.', 'Right.'),
  wrong: bi('Не совсем.', 'Not quite.'),
  pick: bi('Выберите ответ', 'Pick an answer'),
};

/** A question widget: the widget and, for tests, its key and options. */
export type ChoiceWidget = WorkshopWidget & { choice: { key: string; options: ChoiceOption[] } };

/** The question widget in a part's text; its goal checks `answered(key)`. */
export function choice(key: string, question: Bi, options: ChoiceOption[]): ChoiceWidget {
  return {
    choice: { key, options },
    widget(ctx) {
      let last: CozyStepFacts | null = null;
      const buttons: HTMLButtonElement[] = [];
      const label = () => options.forEach((o, i) => { const x = t(optionBi(o.text, last)); if (buttons[i] && buttons[i].textContent !== x) buttons[i].textContent = x; });
      const verdict = h('p.ws-an-note', { 'aria-live': 'polite' }, answered(key) ? t(UI.right) : t(UI.pick));
      // An answer given earlier (the panel drawn again, a reload) keeps its explanation, not a bare «Верно.»
      // (personas C1 round 2, 18.12.2026: upgrade-quota said why only at the click).
      const explain = (ok: boolean, o: ChoiceOption) => {
        clear(verdict);
        // `code` in the explanation is shown as code, not with its backticks (personas C1, 17.12.2026).
        `${t(ok ? UI.right : UI.wrong)} ${t(optionBi(o.why, last))}`.split(/(`[^`]+`)/).forEach((part) => verdict.append(part.startsWith('`') && part.endsWith('`') && part.length > 1 ? h('code', {}, part.slice(1, -1)) : part));
      };
      const list = h('div.ws-an-tabs', { role: 'group', 'aria-label': t(question).replace(/`([^`]+)`/g, '$1') });
      options.forEach((o, i) => {
        const b = h('button.ws-an-tab', { type: 'button', 'data-choice': `${key}:${i}` }, t(optionBi(o.text, last))) as HTMLButtonElement;
        buttons.push(b);
        b.addEventListener('click', () => {
          const ok = answer(key, options, i, last);
          for (const x of Array.from(list.children)) x.removeAttribute('aria-pressed');
          b.setAttribute('aria-pressed', 'true');
          explain(ok, o);
          if (ok) ctx.checkNow?.();
        });
        list.append(b);
      });
      // After the buttons exist: subscribe may call back at once with the last facts.
      ctx.subscribe((f) => {
        const first = !last;
        last = f as CozyStepFacts; label();
        const right = options.find((o) => (typeof o.right === 'function' ? o.right(last!) : o.right));
        if (first && answered(key) && right) explain(true, right);
      });
      // `code` in the question is shown as code too, not with its backticks (persona round C2 29.12.2026, p31).
      const caption = t(question).split(/(`[^`]+`)/).filter((part) => part !== '').map((part) => (part.startsWith('`') && part.endsWith('`') && part.length > 1 ? h('code', {}, part.slice(1, -1)) : part));
      return h('figure.ws-anatomy', { 'data-widget': 'choice' }, h('figcaption.ws-an-title', {}, ...caption), list, verdict);
    },
  };
}

/** Mints a password for a Postgres user as the platform administrator (Credentials API, transcript 04); returns it. */
export async function mint(p: LabSetup, app: string, user: string, ns = 'tenant-academy'): Promise<string> {
  let out = '';
  await p.until(bi(`пароль ${user} базы ${app}`, `credentials/postgres-${app}.${user}`), async () => {
    const r = await p.kubectl(['create', '--raw', `/apis/core.cozystack.io/v1alpha1/namespaces/${ns}/credentials/postgres-${app}.${user}/mint`, '-f', '-'], CREDENTIAL_REQUEST);
    out = r.stdout;
    return r.code === 0 && /"password"\s*:/.test(out);
  });
  return /"password"\s*:\s*"([^"]+)"/.exec(out)![1];
}

/** The seeded orders table of module 3, owned by web in the database orders (psql.ts keeps a declared database as the schema db_<name>). */
export const SEED_ORDERS_TABLE = `SET search_path TO db_orders;
SET ROLE web;
CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, item text, at timestamptz DEFAULT now());
INSERT INTO orders (item) SELECT x FROM (VALUES ('chair'), ('desk'), ('shelf')) AS v(x) WHERE NOT EXISTS (SELECT 1 FROM orders);
RESET ROLE;
RESET search_path;`;

/**
 * The owner `app` signs in with a password, as everyone does under
 * CloudNativePG's default pg_hba rule (`host all all all scram-sha-256`,
 * CloudNativePG 1.30 postgresql_conf). CloudNativePG keeps it in the Secret
 * postgres-<app>-app, which no tenant role reads (cozystack-basics
 * clusterroles.yaml), so the lab plays the platform team: it puts the
 * password into ~/.pgpass, where libpq finds it, and sets PGUSER=app.
 */
export async function ownerPgpass(p: LabSetup, app = 'orders', ns = 'tenant-academy'): Promise<void> {
  let password = '';
  await p.until(bi(`пароль владельца базы ${app}`, `the owner password of ${app}`), async () => {
    const r = await p.kubectl(['get', 'secret', `postgres-${app}-app`, '-n', ns, '-o', 'jsonpath={.data.password}']);
    password = r.code === 0 && r.stdout.trim() ? atob(r.stdout.trim()) : '';
    return !!password;
  });
  const others = (p.files['.pgpass'] ?? '').split('\n').filter((l) => l.trim() && !l.startsWith('*:5432:*:app:'));
  p.files['.pgpass'] = [...others, `*:5432:*:app:${password}`].join('\n') + '\n';
  p.setEnv('PGUSER', 'app');
}

/** The sentence the labs that connect as the owner `app` say about its password. */
export const OWNER_PASSWORD = bi(
  'Пароль владельца `app` CloudNativePG хранит в секрете `postgres-orders-app`, который роли тенанта прочитать не могут. Для этой лабораторной платформенная команда положила его в файл `~/.pgpass`, откуда psql берёт пароль сам, а переменная `PGUSER=app` делает `app` пользователем по умолчанию.',
  'CloudNativePG keeps the password of the owner `app` in the Secret `postgres-orders-app`, which the tenant’s roles cannot read. For this lab the platform team put it into the file `~/.pgpass`, from which psql takes the password itself, and the variable `PGUSER=app` makes `app` the default user.',
);
