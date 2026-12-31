// The harness of the C1 lab end-to-end test (cozystack-c1-labs-e2e.test.ts):
// the platform boots once per file, a lab's `prepare` runs as the stage runs
// it, commands go through the learner's terminal as the chosen identity, and
// goals are checked on the facts the stage collects, the way the workshop
// shell checks them (a reached goal stays reached).

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { expect } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { Recorder } from '../src/engine/cozystack-kw/record';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import type { ShellIO } from '../src/engine/cloudlab/shell';

export const DIR = process.env.COZYSTACK_KW ?? '';
export const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));

/**
 * The in-order walk (cozystack-c1-walk-e2e.test.ts): every lab file's harness
 * is one harness on one platform, as a learner who takes the course in order
 * keeps one saved platform, and `stop` waits for the walk's end (walkStop).
 */
export const WALK = !!process.env.C1_WALK;
const shared = globalThis as { c1Walk?: Harness };
export function walkStop(): void {
  const h = shared.c1Walk;
  if (!h) return;
  h.tab?.stop();
  if (process.env.COZYSTACK_LAB_LOG) writeFileSync(process.env.COZYSTACK_LAB_LOG, h.log.join('\n'));
}

/** Who the quota of tenant academy counts after a lab, for the trace: used/hard of CPU, memory and storage, and each claim with its owner. */
export async function quotaLine(tab: CozystackTab, label: string): Promise<string> {
  const ns = 'tenant-academy';
  const qs = (await tab.client.getOr(`/api/v1/namespaces/${ns}/resourcequotas`))?.items ?? [];
  const keys = ['limits.cpu', 'requests.cpu', 'limits.memory', 'requests.storage'];
  const quotas = qs.map((q: { metadata: { name: string }; status?: { used?: Record<string, string>; hard?: Record<string, string> } }) =>
    `${q.metadata.name}{${keys.filter((k) => q.status?.hard?.[k] !== undefined).map((k) => `${k}=${q.status?.used?.[k] ?? '0'}/${q.status?.hard?.[k]}`).join(' ')}}`).join(' ');
  const pvcs = (await tab.client.getOr(`/api/v1/namespaces/${ns}/persistentvolumeclaims`))?.items ?? [];
  const claims = pvcs.map((c: { metadata: { name: string; ownerReferences?: { kind: string; name: string }[] }; spec: { resources: { requests: { storage: string } } } }) =>
    `${c.metadata.name}=${c.spec.resources.requests.storage}<-${c.metadata.ownerReferences?.[0] ? `${c.metadata.ownerReferences[0].kind}/${c.metadata.ownerReferences[0].name}` : 'none'}`);
  // The applications, by their HelmReleases (every apps.cozystack.io kind has one).
  const hrs = (await tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases`))?.items ?? [];
  const apps = hrs.map((r: { metadata: { name: string; labels?: Record<string, string> } }) => `${r.metadata.labels?.['apps.cozystack.io/application.kind'] ?? '?'}/${r.metadata.labels?.['apps.cozystack.io/application.name'] ?? r.metadata.name}`);
  return `QUOTA after ${label}: ${quotas}; apps ${apps.length}: ${apps.join(', ')}; claims ${claims.length}: ${claims.join(', ')}`;
}

export interface Harness {
  tab: CozystackTab;
  record: Recorder;
  home: { tab: CozystackTab; files: Record<string, string>; identity: IdentityId; env?: Record<string, string> };
  log: string[];
  boot(): Promise<void>;
  stop(): void;
  until<T>(what: string, fn: () => Promise<T | undefined | false>, timeout?: number): Promise<T>;
  /** Runs a line in the terminal as the current identity; `keys` are typed into a command that reads raw keys; `stopAfterMs` presses Ctrl+C. */
  run(line: string, keys?: string[], stopAfterMs?: number): Promise<{ code: number; out: string }>;
  as(id: IdentityId): void;
  /** The learner's edit of a home file: each `<field>:` line with an empty value (or `""`) gets its value. */
  fill(file: string, values: Record<string, string>): void;
  facts(): Promise<CozyFacts>;
  /** Prepares a C1 or C2 lab (by id, or a lab object such as an exam lab built for its drawn tasks) as the stage does and returns it. */
  start(id: string | CozyLab): Promise<CozyLab>;
  /** Polls until every goal (or every goal up to `upTo`) of the lab holds. */
  reach(lab: CozyLab, upTo?: string, timeout?: number): Promise<Map<string, number>>;
  /** Whether a goal holds now on fresh facts (without marking it reached). */
  holds(lab: CozyLab, goal: string): Promise<boolean>;
  /** Picks option `index` of the lab's question `key` in the steps panel, with the facts of the moment; returns whether it was right. */
  pick(lab: CozyLab, key: string, index: number): Promise<boolean>;
  /** Types `value` into the lab's answer field `key` (C2 labs, c2/labs/field.ts) with the facts of the moment; returns whether it was right. */
  answer(lab: CozyLab, key: string, value: string): Promise<boolean>;
}

export function harness(label: string): Harness {
  if (WALK && shared.c1Walk) return shared.c1Walk;
  let sh: CozyShell;
  let ids: Identity[] = [];
  let collect: (tab: CozystackTab, r: Recorder) => Promise<CozyFacts>;
  let prepareLab: typeof import('../src/engine/cozystack-kw/prepare').prepareLab;
  const log: string[] = [];
  const t0 = Date.now();
  const reached = new Map<string, Map<string, number>>();
  const h = {
    log,
    home: { tab: undefined as unknown as CozystackTab, files: {} as Record<string, string>, identity: 'platform-admin' as IdentityId },
  } as Harness;
  // A user of the Keycloak realm (kc:<name>, course C2) is an identity once the realm has it.
  let find: (id: string) => Identity | undefined = (id) => ids.find((i) => i.id === id);
  const identity = () => find(h.home.identity)!;
  if (WALK) { shared.c1Walk = h; (h.home as { goals?: Record<string, [string, number][]> }).goals = {}; }

  h.until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  };

  let live: ReturnType<typeof setInterval> | undefined;
  h.boot = async () => {
    if (h.tab) return;
    // The trace every 15 s (COZYSTACK_LAB_LOG), so a run that is stopped or killed still leaves it.
    const file = process.env.COZYSTACK_LAB_LOG;
    if (file && !WALK) live = setInterval(() => { try { writeFileSync(file, log.join('\n')); } catch { /* the next tick retries */ } }, 15_000);
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const platform = await import('../src/engine/cozystack-kw/platform');
    ids = platform.IDENTITIES;
    find = platform.findIdentity;
    h.tab = await platform.bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' },
      cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => log.push(`${Date.now() - t0} ${l}`),
      stepMs: 300,
    });
    h.home.tab = h.tab;
    // Tenant clusters (modules 9-12) run their own kube.wasm in a worker thread.
    const { configureTenantRuntime } = await import('../src/engine/cozystack-kw/tenantk8s/runtime');
    const { nodeTenantRuntime } = await import('./cozystack-tenant-runtime-node');
    configureTenantRuntime(await nodeTenantRuntime(DIR, kubeMod));
    const [{ newRecorder }, { CozyShell }, { splitArgs }, facts, prep] = await Promise.all([
      import('../src/engine/cozystack-kw/record'), import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader'),
      import('../src/engine/cozystack-kw/facts'), import('../src/engine/cozystack-kw/prepare'),
    ]);
    h.record = newRecorder();
    sh = new CozyShell(h.tab, identity, splitArgs, { files: () => h.home.files, env: () => h.home.env ?? {}, record: h.record });
    collect = facts.collectFacts;
    prepareLab = prep.prepareLab;
    await h.until('three Ready nodes', async () => (await collect(h.tab, h.record)).nodes.filter((n) => n.ready).length === 3);
  };

  h.stop = () => {
    if (WALK) return;
    clearInterval(live);
    h.tab?.stop();
    // COZYSTACK_LAB_LOG=<file> keeps the whole trace (vitest drops console output of passing runs).
    if (process.env.COZYSTACK_LAB_LOG) writeFileSync(process.env.COZYSTACK_LAB_LOG, log.join('\n'));
  };

  h.run = async (line, keys = [], stopAfterMs = 0) => {
    let out = '';
    const ac = new AbortController();
    const io = {
      out: (s: string) => { out += s; }, err: (s: string) => { out += s; }, clear: () => {}, signal: ac.signal, cols: 160, rows: 50,
      keys: (fn: (d: string) => void) => {
        void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 50)); fn(k); } })();
        return () => {};
      },
    } as unknown as ShellIO;
    if (stopAfterMs) setTimeout(() => ac.abort(), stopAfterMs);
    const code = await sh.run(line, io);
    log.push(`${Date.now() - t0} [${h.home.identity}] $ ${line} -> ${code}\n${out.slice(0, 4000)}`);
    return { code, out };
  };

  h.as = (id) => { h.home.identity = id; };

  h.fill = (file, values) => {
    let t = h.home.files[file];
    expect(t, file).toBeTruthy();
    for (const [k, v] of Object.entries(values)) {
      const re = new RegExp(`^(\\s*-?\\s*${k}:)[ \\t]*(""|'')?(?=[ \\t]*(#|$))`, 'm');
      expect(re.test(t), `${file}: ${k}`).toBe(true);
      t = t.replace(re, `$1 ${v}`);
    }
    h.home.files[file] = t;
  };

  h.facts = () => collect(h.tab, h.record);

  h.start = async (which) => {
    const lab = typeof which === 'string' ? C1_LABS[which] ?? C2_LABS[which] : which;
    const id = typeof which === 'string' ? which : which.id;
    expect(lab, id).toBeTruthy();
    await prepareLab(h.home, lab, (s) => log.push(`prepare ${id}: ${s}`));
    return lab;
  };

  const check = (lab: CozyLab, c: CozyFacts, done: Map<string, number>) => {
    const f: CozyStepFacts = { c, done, now: h.record.clock() };
    for (const g of lab.parts.flatMap((p) => p.goals)) if (!done.has(g.id) && g.check(f)) done.set(g.id, h.record.clock());
  };

  h.reach = async (lab, upTo, timeout = 240_000) => {
    const goals = lab.parts.flatMap((p) => p.goals);
    const want = upTo ? goals.slice(0, goals.findIndex((g) => g.id === upTo) + 1) : goals;
    const done = reached.get(lab.id) ?? new Map<string, number>();
    reached.set(lab.id, done);
    let last: CozyFacts | undefined;
    await h.until(`${lab.id} goals ${want.map((g) => g.id).join(',')}`, async () => {
      last = await collect(h.tab, h.record);
      check(lab, last, done);
      const missing = want.filter((g) => !done.has(g.id)).map((g) => g.id);
      if (missing.length) log.push(`${Date.now() - t0} ${lab.id}: waiting for ${missing.join(', ')}`);
      return missing.length === 0;
    }, timeout).catch(async (e) => {
      // The SQL facts come from every open database at once: one broken handle empties them all.
      const psql = await import('../src/engine/cozystack-kw/psql');
      log.push(`SQL FACTS ${await psql.sqlFacts().then((x) => JSON.stringify(x), (err) => `failed: ${String(err)}`)}`);
      log.push(`DB HISTORY\n${psql.databaseHistory().join('\n')}`);
      log.push(`DB NOW ${JSON.stringify(psql.databaseDebug())}`);
      const probe = await h.run("psql -h postgres-orders-rw.tenant-academy app -c 'SELECT count(*) FROM orders'").catch((err) => ({ out: String(err) }));
      log.push(`DB FACTS AFTER PROBE ${JSON.stringify(await psql.sqlFacts())}`);
      const raw = await (await psql.databaseFor('tenant-academy/postgres-orders')).query("SELECT n.nspname, c.relname, c.relkind, current_user AS who, current_database() AS db FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname IN ('orders','ticks')").then((r) => JSON.stringify(r.rows), (err) => String(err));
      log.push(`DB RAW ${raw}`);
      log.push(`DB PROBE ${probe.out.replace(/\n/g, ' | ')} ; after: ${JSON.stringify(psql.databaseDebug())} ; history tail ${psql.databaseHistory().slice(-4).join(' / ')}`);
      const c = last!;
      log.push(`FACTS ${JSON.stringify({ apps: c.apps.map((a) => ({ ...a, spec: undefined })), releases: c.releases.filter((r) => r.ns !== 'cozy-system'), postgres: c.postgres, pods: c.pods.filter((p) => p.ns.startsWith('tenant-')), tenants: c.tenants })}`);
      throw e;
    });
    return done;
  };

  h.holds = async (lab, goal) => {
    const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
    const done = new Map(reached.get(lab.id) ?? []);
    done.delete(goal);
    return g.check({ c: await collect(h.tab, h.record), done, now: h.record.clock() });
  };

  h.pick = async (lab, key, index) => {
    const { answer } = await import('../src/blocks/cozystack/c1/labs/common');
    const w = lab.parts.flatMap((p) => p.body).find((b) => (b as { choice?: { key: string } }).choice?.key === key) as { choice: { key: string; options: Parameters<typeof answer>[1] } } | undefined;
    expect(w, key).toBeTruthy();
    const done = reached.get(lab.id) ?? new Map<string, number>();
    const ok = answer(key, w!.choice.options, index, { c: await collect(h.tab, h.record), done, now: h.record.clock() });
    log.push(`${Date.now() - t0} pick ${key} #${index} -> ${ok}`);
    return ok;
  };

  h.answer = async (lab, key, value) => {
    const { submit } = await import('../src/blocks/cozystack/c2/labs/field');
    const w = lab.parts.flatMap((p) => p.body).find((b) => (b as { field?: { key: string } }).field?.key === key) as { field: { key: string; spec: Parameters<typeof submit>[1] } } | undefined;
    expect(w, key).toBeTruthy();
    const done = reached.get(lab.id) ?? new Map<string, number>();
    const ok = submit(key, w!.field.spec, value, { c: await collect(h.tab, h.record), done, now: h.record.clock() });
    log.push(`${Date.now() - t0} answer ${key} ${JSON.stringify(value)} -> ${ok}`);
    return ok;
  };

  void label;
  return h;
}
