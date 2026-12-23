// Findings of the C1 persona pass (reviews/C1/11-pavel.ru.md, 12-sergey.ru.md)
// about labs that continue the learner's platform and about the lab terminal:
// a lab's drafts reach the home folder after a reload and next to an earlier
// lab's files, the terminal knows $VAR, $(…) and sed, a long line is drawn
// once, output without a final newline stays visible, nano keeps the
// indentation, and the questions and goals of c1.own-tenant follow the live
// quota.

import { describe, expect, it, vi } from 'vitest';
import { layOutFiles } from '../src/engine/cozystack-kw/prepare';
import { RepositoryWorkspace } from '../src/engine/cozystack-kw/gitops/repository';
import { CozyShell } from '../src/engine/cozystack-kw/shell';
import { sed } from '../src/engine/cozystack-kw/sed';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import { drawInput } from '../src/engine/cloudlab/panes';
import { Editor } from '../src/engine/cloudlab/gitops/editor';
import { changes } from '../src/engine/cozystack-kw/stage';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import type { CozyFacts, CozyStepFacts, TenantFact } from '../src/engine/cozystack-kw/lab-types';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { academyQuota, cpus, freeCpu } from '../src/blocks/cozystack/c1/labs/own-tenant';
import { answer, optionBi, type ChoiceOption } from '../src/blocks/cozystack/c1/labs/common';

const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });

describe('drafts of a lab that continues the platform', () => {
  it('lays out new drafts, replaces another lab\'s file keeping a copy, and keeps the learner\'s edits of this lab', () => {
    const files: Record<string, string> = { 'billing.yaml': 'from billing-vm\n', 'credential-request.json': '{}\n', 'disks.yaml': 'x' };
    const origins: Record<string, string> = { 'billing.yaml': 'c1.billing-vm', 'disks.yaml': 'c1.billing-vm' };
    const r = layOutFiles(files, origins, 'c1.billing-external', { 'billing.yaml': 'draft with external\n', 'credential-request.json': '{}\n' });
    expect(r.laid).toEqual(['billing.yaml', 'credential-request.json']);
    expect(r.moved).toEqual([['billing.yaml', 'billing.yaml.bak']]);
    expect(files['billing.yaml']).toBe('draft with external\n');
    expect(files['billing.yaml.bak']).toBe('from billing-vm\n');
    expect(files['disks.yaml']).toBe('x');
    // The learner edits the draft; opening the lab again keeps the edit.
    files['billing.yaml'] = 'edited\n';
    const again = layOutFiles(files, origins, 'c1.billing-external', { 'billing.yaml': 'draft with external\n' });
    expect(again).toEqual({ laid: [], kept: ['billing.yaml'], moved: [] });
    expect(files['billing.yaml']).toBe('edited\n');
    // A file without a known origin (an older checkpoint, a file the learner wrote) is kept as a copy too.
    const own: Record<string, string> = { 'orders.yaml': 'kubectl get -o yaml output\n' };
    layOutFiles(own, {}, 'c1.backup-orders', { 'orders.yaml': 'draft\n' });
    expect(own).toEqual({ 'orders.yaml': 'draft\n', 'orders.yaml.bak': 'kubectl get -o yaml output\n' });
  });

  it('keeps the drafts the opened lab added after a restore when the first terminal binds the home folder', async () => {
    const w = new RepositoryWorkspace();
    await w.ready();
    w.pullFiles({ 'bucket-exports.yaml': 'old lab\n', 'team/README.md': '# x\n' });
    const saved = await w.save();
    const restored = new RepositoryWorkspace();
    await restored.load(saved);
    // The lab session restored the same files, and prepareLab added the next lab's draft.
    const home: Record<string, string> = { 'bucket-exports.yaml': 'old lab\n', 'kafka-events.yaml': 'draft\n' };
    restored.bindFiles(() => home);
    expect(home['kafka-events.yaml']).toBe('draft\n');
    expect(home['team/README.md']).toBe('# x\n');
  });
});

describe('the lab terminal', () => {
  const shell = (kubectl: unknown = vi.fn(async () => ({ code: 0, stdout: '', stderr: '' }))) => new CozyShell({ kubectl } as unknown as CozystackTab, admin, splitArgs, { files: () => files });
  let files: Record<string, string> = {};

  it('nano starts a new line at the first column, as GNU nano does with autoindent off, and grep reads home files', async () => {
    files = { 'f.yaml': 'a:\n  b: 1\n' };
    const s = shell();
    const keys = ['\x1b[B', '\x1b[F', '\r', 'c: 2', '\x13', '\x18'];
    const io = { out: () => {}, err: () => {}, clear: () => {}, signal: new AbortController().signal, cols: 80, rows: 24, keys: (fn: (d: string) => void) => { void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 5)); fn(k); } })(); return () => {}; } };
    expect(await s.run('nano f.yaml', io as never)).toBe(0);
    expect(files['f.yaml']).toBe('a:\n  b: 1\nc: 2\n');
    expect((await s.exec('grep -n c: f.yaml')).out).toBe('3:c: 2\n');
    expect((await s.exec('grep -n zzz f.yaml')).exit).toBe(1);
  });

  it('prints «Found N pods» of kubectl logs before the log, as kubectl does', async () => {
    // The tenant cluster front answers kubectl logs <workload> (tenantk8s/commands.ts).
    const { endpoints } = await import('../src/engine/cozystack-kw/tenantk8s/contexts');
    const { Kube } = await import('../src/engine/cozystack-kw/client');
    const e = { server: 'https://front.tab.invalid', token: 'capability', client: new Kube(async () => new Response('{}')), kubectl: vi.fn(async () => ({ code: 0, stdout: 'line 1\nline 2\n', stderr: 'Found 3 pods, using pod/web-1\n' })) };
    endpoints.set(e.server, e);
    files = { 'front.kubeconfig': `apiVersion: v1\nkind: Config\nclusters:\n- name: front\n  cluster:\n    server: ${e.server}\ncontexts:\n- name: front\n  context:\n    cluster: front\n    user: admin\ncurrent-context: front\nusers:\n- name: admin\n  user:\n    token: ${e.token}\n` };
    try {
      expect((await shell().exec('kubectl --kubeconfig front.kubeconfig logs deployment/web')).out).toBe('Found 3 pods, using pod/web-1\nline 1\nline 2\n');
    } finally { endpoints.delete(e.server); }
  });

  it('expands $VAR, ${VAR}, $? and $(…) with pipes, and leaves single quotes alone', async () => {
    files = {};
    const key = Buffer.from('AKIAEXAMPLE').toString('base64');
    const kubectl = vi.fn(async (_args: string[]) => ({ code: 0, stdout: key, stderr: '' }));
    const s = shell(kubectl);
    expect((await s.exec("export AWS_ACCESS_KEY_ID=$(kubectl get tenantsecret -n tenant-academy x -o jsonpath='{.data.accessKey}' | base64 -d)")).exit).toBe(0);
    expect(kubectl.mock.calls[0][0]).toContain('jsonpath={.data.accessKey}');
    expect((await s.exec('echo $AWS_ACCESS_KEY_ID')).out).toBe('AKIAEXAMPLE\n');
    expect((await s.exec('echo "key=${AWS_ACCESS_KEY_ID}"')).out).toBe('key=AKIAEXAMPLE\n');
    expect((await s.exec("echo '$AWS_ACCESS_KEY_ID'")).out).toBe('$AWS_ACCESS_KEY_ID\n');
    expect((await s.exec('echo $NOPE end')).out).toBe('end\n');
    await s.exec('nosuchcommand');
    expect((await s.exec('echo $?')).out).toBe('127\n');
    expect((await s.exec('PASSWORD=$(echo s3cret)')).exit).toBe(0);
    expect((await s.exec('env PASSWORD')).out).toBe('s3cret\n');
  });

  it('runs sed on a file, in place and after a pipe', async () => {
    files = { 'orders.yaml': 'spec:\n  backup:\n    enabled: false\n' };
    const s = shell();
    expect((await s.exec("sed 's/enabled: false/enabled: true/' orders.yaml")).out).toContain('enabled: true');
    expect(files['orders.yaml']).toContain('enabled: false');
    expect((await s.exec("sed -i 's/false/true/' orders.yaml")).exit).toBe(0);
    expect(files['orders.yaml']).toBe('spec:\n  backup:\n    enabled: true\n');
    expect((await s.exec("cat orders.yaml | sed -n '/backup:/,$p'")).out).toBe('  backup:\n    enabled: true\n');
  });

  it('sed: s with groups and flags, d, ranges and -n', () => {
    expect(sed(['s/a/b/'], 'aaa\n')).toBe('baa\n');
    expect(sed(['s/a/b/g'], 'aaa\n')).toBe('bbb\n');
    expect(sed(['s/a/b/2'], 'aaa\n')).toBe('aba\n');
    expect(sed(['s/\\(cpu\\): ""/\\1: "2"/'], 'cpu: ""\n')).toBe('cpu: "2"\n');
    expect(sed(['s|/srv|/data|'], 'root /srv;\n')).toBe('root /data;\n');
    expect(sed(['s/x/[&]/'], 'x\n')).toBe('[x]\n');
    expect(sed(['/^#/d'], '# c\nkeep\n')).toBe('keep\n');
    expect(sed(['/^Status:/,$p'], 'a\nStatus:\n  ok\n', { quiet: true })).toBe('Status:\n  ok\n');
    expect(sed(['/Inventory:/,/Last Attempted/p'], 'x\nInventory:\n y\nLast Attempted: 1\nz\n', { quiet: true })).toBe('Inventory:\n y\nLast Attempted: 1\n');
    expect(sed(['2p'], 'a\nb\nc\n', { quiet: true })).toBe('b\n');
    expect(() => sed(['s/a/b'], 'a\n')).toThrow(/unterminated/);
  });

  it('draws a long line from its first row, so the prompt is not repeated on every wrap', () => {
    const prompt = '\x1b[32merin@cozystack\x1b[0m:\x1b[34m~\x1b[0m$ ';
    const visible = 'erin@cozystack:~$ '.length;
    const line = 'kubectl get backups.backups.cozystack.io -n tenant-academy orders-adhoc -o jsonpath';
    const cols = 40;
    let row = 0;
    let screenPrompts = 0;
    for (let i = 1; i <= line.length; i++) {
      const r = drawInput(prompt, line.slice(0, i), i, cols, row);
      // Every redraw goes up to the prompt's first row before it prints the prompt again.
      if (row > 0) expect(r.out.startsWith(`\x1b[${row}A\r\x1b[J`)).toBe(true);
      else expect(r.out.startsWith('\r\x1b[J')).toBe(true);
      expect(r.row).toBe(Math.floor((visible + i) / cols));
      row = r.row;
      screenPrompts = r.out.split(prompt).length - 1;
      expect(screenPrompts).toBe(1);
    }
    // The cursor in the middle of a wrapped line: back up from the end to its row and column.
    const mid = drawInput(prompt, line, 10, cols, row);
    expect(mid.row).toBe(0);
    expect(mid.out).toContain(`\x1b[${Math.floor((visible + line.length) / cols)}A\r\x1b[${visible + 10}C`);
  });

  it('nano keeps the indentation and a cut of the last line leaves an empty line', () => {
    const ed = new Editor('users:\n  web: {}\n  batch: {}\n', 'orders-users.yaml', 80, 24);
    // Enter at the end of an indented line starts the next one at the same indentation.
    ed.feed('\x1b[B\x1b[F\r', () => {});
    ed.feed('report: {}', () => {});
    expect(ed.lines[2]).toBe('  report: {}');
    // Ctrl+K on the last line, then typing: the text goes to a line of its own.
    ed.feed('\x1b[B\x0b', () => {});
    expect(ed.lines.at(-1)).toBe('');
    ed.feed('  audit: {}', () => {});
    expect(ed.text()).toBe('users:\n  web: {}\n  report: {}\n  audit: {}\n');
    const cut = new Editor('a\nb\n', 'f', 80, 24);
    cut.feed('\x1b[B\x0b', () => {});
    expect(cut.text()).toBe('a\n');
  });

  it('saves soon after commands that change something, not after reads', () => {
    for (const l of ['kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored orders-latest', 'kubectl apply -f x.yaml', 'k -n x patch vm y', 'nano orders.yaml', "sed -i 's/a/b/' f", 'psql> DELETE FROM orders;']) expect(changes(l), l).toBe(true);
    for (const l of ['kubectl get pods -n tenant-academy', 'kubectl describe hr x', 'cat orders.yaml', "sed 's/a/b/' f", 'psql> SELECT 1;']) expect(changes(l), l).toBe(false);
  });
});

describe('c1.own-tenant follows the live quota', () => {
  const academy = (allocatedUsed: string, quotaUsed = allocatedUsed, requestsUsed = '100m'): TenantFact => ({
    name: 'academy', parentNs: 'tenant-root', namespace: 'tenant-academy', ready: true, quotas: { cpu: '8' }, nsExists: true, nsLabels: {},
    quotaObject: { 'limits.cpu': '8', 'requests.cpu': '800m' }, allocatedQuota: { 'limits.cpu': '6', 'requests.cpu': '600m' },
    quotaUsed: { 'limits.cpu': quotaUsed, 'requests.cpu': requestsUsed }, allocatedUsed: { 'limits.cpu': allocatedUsed, 'requests.cpu': requestsUsed },
  });
  const facts = (t: TenantFact): CozyStepFacts => ({ c: { tenants: [t] } as unknown as CozyFacts, done: new Map(), now: 0 });
  const lab = C1_LABS['c1.own-tenant'];
  const question = lab.parts[0].body.find((b) => (b as { choice?: unknown }).choice) as unknown as { choice: { key: string; options: ChoiceOption[] } };

  it('offers the clean platform\'s numbers before any facts and the live ones after', () => {
    const labels = (f: CozyStepFacts | null) => question.choice.options.map((o) => optionBi(o.text, f).ru);
    expect(labels(null)).toEqual(['5\u00a0процессоров', '7\u00a0процессоров', '500m']);
    // Sergey's platform: limits.cpu 5/6 in tenant-quota-allocated, requests 500m/600m.
    const busy = facts(academy('5', '5', '500m'));
    expect(labels(busy)).toEqual(['1\u00a0процессор', '3\u00a0процессора', '100m']);
    expect(freeCpu(busy.c)).toBe(1);
    expect(academyQuota(busy.c).allocatedUsed).toBe(5);
    expect(optionBi(question.choice.options[0].why, busy).ru).toContain('остаётся 1\u00a0процессор');
    // Only the option with the live free CPU is right; «5 CPUs» is no longer among the options there.
    expect(answer(question.choice.key, question.choice.options, 0, busy)).toBe(true);
    expect(answer(question.choice.key, question.choice.options, 1, busy)).toBe(false);
    expect(cpus(1.5).ru).toBe('1,5\u00a0процессора');
    expect(cpus(1).en).toBe('1\u00a0CPU');
  });

  it('c1.upgrade-quota: the left-over CPU options follow the live quota too', () => {
    const up = C1_LABS['c1.upgrade-quota'];
    const w = up.parts.flatMap((p) => p.body).find((b) => (b as { choice?: unknown }).choice) as unknown as { choice: { options: ChoiceOption[] } };
    const labels = (f: CozyStepFacts | null) => w.choice.options.map((o) => optionBi(o.text, f).en);
    expect(labels(null)).toEqual(['750m', '2750m', '75m']);
    expect(labels(facts(academy('5750m', '5750m', '575m')))).toEqual(['250m', '2250m', '25m']);
    expect(optionBi(w.choice.options[0].why, facts(academy('5750m', '5750m', '575m'))).en).toContain('5750m are used');
  });

  it('asks the tenant administrator for nothing it cannot read and has the stuck order deleted and ordered again', () => {
    const text = JSON.stringify(lab.parts);
    expect(text).not.toContain('clusters.postgresql.cnpg.io');
    expect(lab.parts.find((p) => p.id === 'big')!.body.map((b) => JSON.stringify(b)).join(' ')).toContain('10m0s');
    // ФАК-1/9: CloudNativePG does not replace the initdb job, so the fix is a new order, not an edit.
    const fix = lab.parts.find((p) => p.id === 'fix')!;
    expect(JSON.stringify(fix.body)).toContain('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports');
    expect(JSON.stringify(fix.goals)).not.toContain('replaces the initdb');
  });

  it('counts the quota event whichever of the two quotas it names (ПРА-3/1)', () => {
    const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === 'big-event')!;
    const ev = (quota: string) => `1s Warning FailedCreate job/postgres-reports-1-initdb Error creating: pods "postgres-reports-1-initdb-x" is forbidden: exceeded quota: ${quota}, requested: limits.cpu=6`;
    const f = (quota: string): CozyStepFacts => ({ c: { tenants: [], typed: [{ line: 'kubectl get events -n tenant-academy', out: ev(quota), exit: 0, at: 2, who: 'academy-admin' }] } as unknown as CozyFacts, done: new Map([['big-accepted', 1]]), now: 3 });
    expect(g.check(f('tenant-quota-allocated'))).toBe(true);
    expect(g.check(f('tenant-quota'))).toBe(true);
    expect(g.check(f('other-quota'))).toBe(false);
  });
});

describe('goals and hints the personas tripped over', () => {
  it('c1.restore-orders ends with the cleanup the step asks for', () => {
    const lab = C1_LABS['c1.restore-orders'];
    const g = lab.parts.flatMap((p) => p.goals).at(-1)!;
    expect(g.id).toBe('cleaned-up');
    const pg = (name: string, deleting = false) => ({ kind: 'Postgres', name, ns: 'tenant-academy', ready: { status: 'True' }, workloadsReady: { status: 'True' }, spec: {}, managers: [], deleting });
    const f = (apps: unknown[], latest = true): CozyStepFacts => ({ c: { apps } as unknown as CozyFacts, done: new Map(latest ? [['latest-restored', 1]] : []), now: 2 });
    expect(g.check(f([pg('orders'), pg('orders-restored'), pg('orders-latest')]))).toBe(false);
    expect(g.check(f([pg('orders')], false))).toBe(false);
    expect(g.check(f([pg('orders'), pg('orders-restored', true)]))).toBe(true);
    expect(g.check(f([pg('orders')]))).toBe(true);
  });

  it('c1.team-passwords names both queries the report goal needs', () => {
    const g = C1_LABS['c1.team-passwords'].parts.flatMap((p) => p.goals).find((x) => x.id === 'report-refused')!;
    for (const s of [g.hint.ru, g.hint.en]) { expect(s).toContain('SELECT count(*)'); expect(s).toContain('INSERT INTO orders'); }
  });

  it('every C1 lab and the capstone that tell the learner to open a home file lay it out', () => {
    const missing: string[] = [];
    for (const [id, lab] of Object.entries(C1_LABS)) {
      const text = JSON.stringify(lab.parts);
      const named = new Set([...text.matchAll(/(?:nano|-f) ([a-z0-9-]+\.(?:yaml|json))/g)].map((m) => m[1]));
      for (const f of named) if (!(lab.files && f in lab.files) && !/orders-users\.yaml|latest\.yaml/.test(f)) missing.push(`${id}: ${f}`);
    }
    expect(missing).toEqual([]);
  });
});

describe('the lab terminal, round 2 (13-irina)', () => {
  it('runs lists with ; && ||, takes here-documents into files and kubectl, and numbers lines with cat -n', async () => {
    // Personas C1 round 2 (18.12.2026): `5;` went into an argument, a heredoc and cat -n did not work.
    const files: Record<string, string> = {};
    const kubectl = vi.fn(async (_args: string[], _stdin?: string) => ({ code: 0, stdout: 'ok\n', stderr: '' }));
    const s = new CozyShell({ kubectl } as unknown as CozystackTab, admin, splitArgs, { files: () => files });
    expect((await s.exec('echo a;echo b')).out).toBe('a\nb\n');
    expect((await s.exec('echo a ; echo "x;y"')).out).toBe('a\nx;y\n');
    expect((await s.exec('cat missing.txt && echo no || echo yes')).out).toContain('yes\n');
    expect((await s.exec('export T=$(echo 5); echo $T')).out).toBe('5\n');
    expect((await s.exec('cat > note.yaml <<EOF')).out).toBe('');
    await s.exec('a: 1');
    await s.exec('b: 2');
    await s.exec('EOF');
    expect(files['note.yaml']).toBe('a: 1\nb: 2\n');
    expect((await s.exec('cat -n note.yaml')).out).toBe('     1\ta: 1\n     2\tb: 2\n');
    await s.exec("kubectl apply -f - <<'END'");
    await s.exec('kind: ConfigMap');
    await s.exec('END');
    expect(kubectl.mock.calls.at(-1)![1]).toBe('kind: ConfigMap\n');
    // psql's \\! runs a shell command and keeps the session (lab load-alert restarts the load so).
    const lines: string[] = [];
    (s as unknown as { session: unknown }).session = { line: async (l: string) => { lines.push(l); return { out: '', quit: false }; }, cancel() {} };
    expect((await s.exec('\\! echo inside')).out).toBe('inside\n');
    await s.exec('SELECT 1;');
    expect(lines).toEqual(['SELECT 1;']);
  });

  it('pipes into kubectl -f -, takes -f <(…), and shows the folder `cd` went to in the prompt', async () => {
    const { workspace } = await import('../src/engine/cozystack-kw/gitops/repository');
    const { HOME } = await import('../src/engine/cloudlab/gitops/fs');
    const files: Record<string, string> = {};
    const kubectl = vi.fn(async (_args: string[], _stdin?: string) => ({ code: 0, stdout: '{"status":{"password":"x"}}\n', stderr: '' }));
    const s = new CozyShell({ kubectl } as unknown as CozystackTab, admin, splitArgs, { files: () => files });
    const req = '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}';
    const piped = await s.exec(`echo '${req}' | kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f -`);
    expect(piped.out).toBe('{"status":{"password":"x"}}\n');
    expect(piped.exit).toBe(0);
    expect(kubectl.mock.calls[0][1]).toBe(`${req}\n`);
    expect((await s.exec(`kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f <(echo '${req}')`)).exit).toBe(0);
    expect(kubectl.mock.calls[1][1]).toBe(`${req}\n`);
    expect(kubectl.mock.calls[1][0]).toContain('-f');
    expect((await s.exec('cat <(echo inside)')).out).toBe('inside\n');
    workspace.fs.mkdirp(`${HOME}/team`);
    await s.exec('cd team');
    expect(s.prompt()).toContain('~/team');
    await s.exec('cd');
    expect(s.prompt()).toMatch(/:\x1b\[34m~\x1b\[0m\$ $/);
  });
});
