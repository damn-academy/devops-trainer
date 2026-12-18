// A lab's start stops a writer that an earlier lab left running (prepare.ts,
// obs/writer.ts): the full walk of C1 broke at failover-service because
// change-app had ended early with its writer still running.
import { describe, expect, it } from 'vitest';
import { extensionCommand, type CommandCtx } from '../src/engine/cozystack-kw/ext';
import '../src/engine/cozystack-kw/obs/writer';
import { prepareLab, type LabHome } from '../src/engine/cozystack-kw/prepare';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';

const ns = 'tenant-academy';
const objects: Record<string, unknown> = {
  [`/api/v1/namespaces/${ns}/services/postgres-orders-rw`]: { spec: { selector: { 'cnpg.io/cluster': 'postgres-orders' } } },
  [`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/postgres-orders`]: { status: {} },
};
const tab = {
  client: { getOr: async (path: string) => objects[path] },
  kubectl: async () => ({ code: 0, stdout: '', stderr: '' }),
  nodes: { failed: () => [] },
} as unknown as CozystackTab;
let clock = 0;
const ctx = { tab, record: { clock: () => ++clock } } as unknown as CommandCtx;
const writer = async (...args: string[]) => {
  let output = '';
  const code = await extensionCommand('writer')!.run(ctx, args, { out: (s) => output += s, err: (s) => output += s, clear() {}, cols: 100, rows: 30, signal: new AbortController().signal }, {});
  return { code, output };
};

describe('writer across labs', () => {
  it('a lab start stops the writer an earlier lab left running', async () => {
    expect((await writer(`postgres-orders-rw.${ns}`)).code).toBe(0);
    expect((await writer(`postgres-orders-rw.${ns}`)).output).toMatch(/already running|уже идёт/);
    const home: LabHome = { tab, files: {}, identity: 'academy-admin' } as LabHome;
    await prepareLab(home, { id: 'c1.next', identity: 'academy-admin', parts: [] } as unknown as CozyLab);
    const again = await writer(`postgres-orders-rw.${ns}`);
    expect(again.output).not.toMatch(/already running|уже идёт/);
    expect(again.code).toBe(0);
    expect((await writer('stop')).code).toBe(0);
  }, 60_000);
  it('a lab start clears the environment an earlier lab gave the terminal', async () => {
    const home = { tab, files: {}, identity: 'academy-admin', env: { PGPASSWORD: 'web-password' } } as LabHome;
    await prepareLab(home, { id: 'c1.next', identity: 'academy-admin', parts: [], setup: async (s: { setEnv(n: string, v: string): void }) => s.setEnv('PGUSER', 'app') } as unknown as CozyLab);
    expect(home.env).toEqual({ PGUSER: 'app' });
  }, 60_000);
});
