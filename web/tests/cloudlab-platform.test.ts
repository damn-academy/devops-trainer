// Tests of the Cloud-90 platform (web/src/engine/cloudlab).
// Unit tests always run: the TLS 1.3 server against Node's TLS client, the
// HTTP/1.1 server behind it, the shell's pipes, and the step checks.
// The end-to-end part boots kube.wasm and needs its files:
//   CLOUDLAB_KUBE=/w/kube npx vitest run tests/cloudlab-platform.test.ts
// (a directory with kube.wasm and wasm_exec.js).

import { existsSync, readFileSync } from 'node:fs';
import { Duplex } from 'node:stream';
import tls from 'node:tls';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { makeIdentity, tlsServer } from '../src/engine/cloudlab/tls';
import { httpServer } from '../src/engine/cloudlab/httpserve';
import { cut, filter, splitPipes } from '../src/engine/cloudlab/shell';
import { t } from '../src/core/i18n';
import { ALL_GOALS, INTRO, PARTS, type StepFacts } from '../src/engine/cloudlab/steps';
import { isWidget } from '../src/engine/workshop/types';
import type { LabTab } from '../src/engine/cloudlab/platform';

/** A Node TLS client talking to our TLS server through an in-memory duplex. */
async function connect(onPlain: (b: Uint8Array) => void, handler?: Parameters<typeof httpServer>[0]) {
  const id = await makeIdentity();
  let client!: tls.TLSSocket;
  const toClient: Buffer[] = [];
  let push: ((b: Buffer) => void) | null = null;
  const server = tlsServer(id, (b) => { const buf = Buffer.from(b); if (push) push(buf); else toClient.push(buf); }, (b) => (http ? http.push(b) : onPlain(b)), () => {});
  const http = handler ? httpServer(handler, (b) => server.write(b), () => server.close()) : null;
  const sock = new Duplex({
    read() {
      for (const b of toClient.splice(0)) this.push(b);
      push = (b) => this.push(b);
    },
    write(chunk, _enc, cb) {
      server.push(new Uint8Array(chunk));
      cb();
    },
  });
  client = tls.connect({ socket: sock as unknown as import('node:net').Socket, rejectUnauthorized: false, minVersion: 'TLSv1.3' });
  await new Promise<void>((res, rej) => { client.once('secureConnect', () => res()); client.once('error', rej); });
  return { client, server, id };
}

describe('cloudlab: TLS 1.3 server', () => {
  it('completes a handshake with Node and carries data both ways', async () => {
    const got: string[] = [];
    const { client, server } = await connect((b) => got.push(new TextDecoder().decode(b)));
    expect(client.getProtocol()).toBe('TLSv1.3');
    expect(client.getCipher().name).toBe('TLS_AES_128_GCM_SHA256');
    const cert = client.getPeerX509Certificate();
    expect(cert?.subject).toContain('CN=lab-apiservice');
    client.write('hello server');
    await new Promise((r) => setTimeout(r, 50));
    expect(got.join('')).toBe('hello server');
    const reply = new Promise<string>((res) => client.once('data', (d: Buffer) => res(d.toString())));
    await server.write(new TextEncoder().encode('hello client'));
    expect(await reply).toBe('hello client');
    client.destroy();
  });

  it('serves HTTP/1.1 requests with keep-alive', async () => {
    const seen: string[] = [];
    const { client } = await connect(() => {}, async (req) => {
      seen.push(`${req.method} ${new URL(req.url).pathname} ${req.method === 'POST' ? await req.text() : ''}`);
      return new Response(JSON.stringify({ kind: 'APIResourceList', path: new URL(req.url).pathname }), { headers: { 'Content-Type': 'application/json' } });
    });
    let buf = '';
    client.on('data', (d: Buffer) => { buf += d.toString(); });
    client.write('GET /apis/metrics.k8s.io/v1beta1 HTTP/1.1\r\nHost: x\r\n\r\n');
    client.write('POST /x HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\n\r\nabc');
    for (let i = 0; i < 50 && (buf.match(/HTTP\/1.1 200/g) ?? []).length < 2; i++) await new Promise((r) => setTimeout(r, 20));
    expect((buf.match(/HTTP\/1.1 200/g) ?? []).length).toBe(2);
    expect(buf).toContain('"path":"/apis/metrics.k8s.io/v1beta1"');
    expect(seen).toEqual(['GET /apis/metrics.k8s.io/v1beta1 ', 'POST /x abc']);
    client.destroy();
  });
});

describe('cloudlab: shell pipes', () => {
  it('splits at unquoted pipes and filters', () => {
    expect(splitPipes(`kubectl get pods | grep 'a|b' | wc -l`)).toEqual(['kubectl get pods', `grep 'a|b'`, 'wc -l']);
    const t = 'NAME READY\nweb-1 1/1\nweb-2 1/1\ndb-1 1/1\n';
    expect(filter(['grep', 'web'], t)).toBe('web-1 1/1\nweb-2 1/1\n');
    expect(filter(['grep', '-v', 'web'], t)).toBe('NAME READY\ndb-1 1/1\n');
    expect(filter(['head', '-n', '2'], t)).toBe('NAME READY\nweb-1 1/1\n');
    expect(filter(['wc', '-l'], t)).toBe('4\n');
    expect(filter(['awk'], t)).toBeNull();
  });

  it('cuts watch lines at the pane width without breaking colours', () => {
    expect(cut('abcdef', 4)).toBe('abcd');
    expect(cut('\x1b[2mabcdef\x1b[0m', 3)).toBe('\x1b[2mabc');
    expect(cut('ab', 10)).toBe('ab');
  });
});

describe('cloudlab: steps', () => {
  it('has eight parts with unique goal ids and a hint for each goal', () => {
    expect(PARTS).toHaveLength(8);
    expect(PARTS.map((p) => p.id)).toEqual(['cluster', 'database', 'app', 'gitops', 'autoscaling', 'failover', 'state', 'recap']);
    const ids = ALL_GOALS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The recap times these goals, so they must keep their ids.
    for (const id of ['kill-primary', 'failover', 'nuke', 'flux-back', 'restored']) expect(ids).toContain(id);
    for (const g of ALL_GOALS) expect(t(g.hint, 'en').length).toBeGreaterThan(5);
    // Every learner-visible text has both languages, so the site's language picks it.
    const prose = (b: unknown) => !isWidget(b as never);
    const texts = [INTRO.title, ...INTRO.body.filter(prose), ...PARTS.flatMap((p) => [p.title, ...p.body.filter(prose), ...p.goals.flatMap((g) => [g.text, g.hint, ...(g.answer ? [g.answer] : [])])])];
    for (const x of texts as { ru: string; en: string }[]) expect(x.ru && x.en, JSON.stringify(x)).toBeTruthy();
  });

  it('adds up to 90 minutes, part after part', () => {
    let end = 0;
    for (const p of PARTS) {
      const [from, to] = p.minutes.split('–').map(Number);
      expect(from, p.id).toBe(end);
      end = to!;
    }
    expect(end).toBe(90);
    expect(PARTS[0]!.minutes).toBe('0–14');
  });

  it('has at least six commands the learner builds alone, in parts 2 to 7', () => {
    const own = PARTS.slice(1, 7).flatMap((p) => p.goals.filter((g) => g.answer));
    expect(own.length).toBeGreaterThanOrEqual(6);
    // The hint names the parts but does not give the whole command away.
    for (const g of own) {
      const cmd = /`([^`]+)`/.exec(t(g.answer!, 'en'))![1]!;
      expect(t(g.hint, 'en'), g.id).not.toContain(cmd);
    }
  });

  it('reminds how to stop every watch command in the text', () => {
    for (const lang of ['ru', 'en'] as const) {
      const all = PARTS.flatMap((p) => p.body.filter((b) => !isWidget(b as never)).map((b) => t(b as never, lang)));
      for (const text of all) {
        for (const line of text.split('\n')) if (/`[^`]*\s-w`/.test(line)) expect(line, line).toMatch(/Ctrl\+C/);
      }
    }
  });

  it('ticks the first part from cluster facts and typed commands', () => {
    const f: StepFacts = {
      p: { cluster: {
        nodes: [{ name: 'srv1', ready: true }, { name: 'srv2', ready: true }, { name: 'srv3', ready: true }],
        deployments: [{ ns: 'default', name: 'hello', replicas: 3, ready: 3 }],
        deletedPods: [{ ns: 'default', name: 'hello-x', owner: 'ReplicaSet' }],
      } },
      typed: [
        { line: 'kubectl get nodes -o wide', at: 1, exit: 0 },
        { line: 'kubectl get deployment hello -o yaml', at: 1, exit: 0 },
        { line: 'kubectl get pods -o wide -w', at: 1 },
      ],
      done: new Map(),
      now: 2,
    };
    const part = PARTS[0]!;
    expect(part.goals.map((g) => g.id)).toEqual(['nodes', 'deploy', 'yaml', 'watch', 'scale', 'heal', 'apply', 'apply4', 'hand-scale']);
    expect(part.goals.map((g) => g.check(f))).toEqual([true, true, true, true, true, true, false, false, false]);
    f.typed.push({ line: 'kubectl apply -f hello.yaml', at: 3, exit: 0 });
    (f.p.cluster as { deployments: { replicas: number }[] }).deployments[0]!.replicas = 2;
    expect(part.goals[6]!.check(f)).toBe(true);
    f.done.set('apply', 3);
    f.typed.push({ line: 'kubectl apply -f hello.yaml', at: 4, exit: 0 });
    (f.p.cluster as { deployments: { replicas: number }[] }).deployments[0]!.replicas = 4;
    expect(part.goals[7]!.check(f)).toBe(true);
    // The manual scale ticks only once ten seconds have passed with one copy left.
    f.done.set('apply4', 4);
    f.typed.push({ line: 'kubectl scale deployment hello --replicas=1', at: 5, exit: 0 });
    (f.p.cluster as { deployments: { replicas: number }[] }).deployments[0]!.replicas = 1;
    f.now = 5000;
    expect(part.goals[8]!.check(f)).toBe(false);
    f.now = 10_005;
    expect(part.goals[8]!.check(f)).toBe(true);
    f.typed = [];
    expect(part.goals[0]!.check(f)).toBe(false);
  });

  it('ticks namespaces, the app and its log in parts 2 and 3', () => {
    const f: StepFacts = {
      p: { cluster: {
        namespaces: ['default', 'duckeats'],
        deployments: [{ ns: 'duckeats', name: 'duckeats', replicas: 2, ready: 2, labels: {} }],
        clusters: [{ ns: 'duckeats', name: 'orders-db', ready: 3 }],
      } },
      typed: [
        { line: 'kubectl get ns', at: 1, exit: 0 },
        { line: 'kubectl get pods -A', at: 1, exit: 0 },
        { line: 'kubectl logs duckeats-abc -n duckeats', at: 2, exit: 0 },
        { line: 'kubectl describe cluster orders-db -n duckeats', at: 2, exit: 0 },
      ],
      done: new Map(),
      now: 3,
    };
    const goal = (id: string) => ALL_GOALS.find((g) => g.id === id)!;
    for (const id of ['ns', 'db-created', 'db-ready', 'status', 'app-applied', 'app-up', 'logs']) expect(goal(id).check(f), id).toBe(true);
    expect(goal('adopted').check(f)).toBe(false);
  });
});

const DIR = process.env.CLOUDLAB_KUBE ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js'].every((f) => existsSync(`${DIR}/${f}`));

describe.skipIf(!enabled)('cloudlab: the platform on kube.wasm, end to end', () => {
  let tab: LabTab;
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('MARKS', JSON.stringify(tab?.marks), 'MEM', JSON.stringify(tab?.memory()));
  });
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 120_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  };

  it('boots kube.wasm with three nodes and no cozy.wasm', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const kubeMod = await WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`));
    const { bootLab } = await import('../src/engine/cloudlab/platform');
    tab = await bootLab({ kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' }, onLog: (l) => log.push(l), modules: false });
    await until('three Ready nodes', async () => {
      const out = await tab.kubectl(['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.status.conditions[?(@.type=="Ready")].status} {end}']);
      return out.stdout.trim().split(' ').filter((x) => x === 'True').length === 3;
    });
    expect(tab.commands.has('node')).toBe(true);
    expect(tab.commands.has('nuke')).toBe(true);
  }, 300_000);

  it('routes a Service name to a pod handler and balances over ready endpoints', async () => {
    await tab.kubectl(['create', 'namespace', 'web']);
    const r = await tab.kubectl(['create', 'deployment', 'web', '-n', 'web', '--image=nginx', '--replicas=2']);
    expect(r.code, r.stderr).toBe(0);
    expect((await tab.kubectl(['expose', 'deployment', 'web', '-n', 'web', '--port=80'])).code).toBe(0);
    tab.serve({ namespace: 'web', podLabel: { app: 'web' } }, async (req) => new Response(`pod ${req.headers.get('X-Lab-Pod')} on ${req.headers.get('X-Lab-Node')}\n`));
    await until('two ready endpoints', async () => {
      const out = await tab.kubectl(['get', 'endpointslices', '-n', 'web', '-o', 'jsonpath={range .items[*].endpoints[*]}{.conditions.ready} {end}']);
      return out.stdout.trim().split(' ').filter((x) => x === 'true').length === 2;
    });
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) seen.add(await (await tab.fetch('http://web.web.svc.cluster.local/')).text());
    expect(seen.size).toBe(2);
    const ip = (await tab.kubectl(['get', 'svc', 'web', '-n', 'web', '-o', 'jsonpath={.spec.clusterIP}'])).stdout;
    expect(await (await tab.fetch(`http://${ip}/`)).text()).toMatch(/^pod web-/);
    await expect(tab.fetch('http://nope.web/')).rejects.toThrow(/resolve/);
  }, 120_000);

  it('serves an aggregated API from JavaScript behind the real aggregator', async () => {
    const discovery = { kind: 'APIResourceList', apiVersion: 'v1', groupVersion: 'lab.example.io/v1', resources: [{ name: 'things', singularName: 'thing', namespaced: false, kind: 'Thing', verbs: ['get', 'list'] }] };
    await tab.apiService('lab.example.io', 'v1', async (req) => {
      const path = new URL(req.url).pathname;
      if (path === '/apis/lab.example.io/v1') return Response.json(discovery);
      if (path === '/apis/lab.example.io/v1/things') return Response.json({ kind: 'ThingList', apiVersion: 'lab.example.io/v1', metadata: {}, items: [{ kind: 'Thing', apiVersion: 'lab.example.io/v1', metadata: { name: 'one' } }] });
      if (path === '/apis') return Response.json({ kind: 'APIGroupList', apiVersion: 'v1', groups: [] });
      return new Response('{}', { status: 404 });
    });
    const out = await tab.kubectl(['get', '--raw', '/apis/lab.example.io/v1/things']);
    expect(out.code, out.stderr).toBe(0);
    expect(out.stdout).toContain('"name":"one"');
  }, 120_000);
});
