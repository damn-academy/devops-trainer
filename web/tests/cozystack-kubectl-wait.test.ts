// kubectl wait in the tab's terminal: the one in-process kubectl must not be
// held for the whole wait, or Helm's apply of the release the learner waits
// for queues behind it until the timeout (found by scripts/cozystack-c1-check.mjs).
import { describe, expect, it, vi } from 'vitest';
import { CozyShell, waitTimeoutMs } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';

const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
// What kubectl 1.37 prints for a check with --timeout=0s whose condition does not hold.
const TIMED_OUT = { code: 1, stdout: '', stderr: 'error: condition not met for helmreleases/mariadb-browser\n' };

describe('kubectl wait in the terminal', () => {
  it('checks once per second with --timeout=0s and prints the check that succeeds', async () => {
    let n = 0;
    const kubectl = vi.fn(async (args: string[]) => {
      expect(args).toContain('--timeout=0s');
      expect(args.filter((a) => a.startsWith('--timeout'))).toHaveLength(1);
      return ++n < 3 ? TIMED_OUT : { code: 0, stdout: 'helmrelease.helm.toolkit.fluxcd.io/mariadb-browser condition met\n', stderr: '' };
    });
    const shell = new CozyShell({ kubectl } as unknown as CozystackTab, admin, splitArgs);
    const r = await shell.exec('kubectl wait helmrelease/mariadb-browser -n tenant-root --for=condition=Ready --timeout 120s');
    expect(r.exit).toBe(0);
    expect(r.out).toBe('helmrelease.helm.toolkit.fluxcd.io/mariadb-browser condition met\n');
    expect(kubectl).toHaveBeenCalledTimes(3);
  });

  it('gives up after the learner\'s timeout with kubectl\'s own error, and returns other errors at once', async () => {
    const kubectl = vi.fn(async () => TIMED_OUT);
    const shell = new CozyShell({ kubectl } as unknown as CozystackTab, admin, splitArgs);
    const t0 = Date.now();
    const r = await shell.exec('kubectl wait hr/mariadb-browser -n tenant-root --for=condition=Ready --timeout=2s');
    expect(r.exit).toBe(1);
    expect(r.out).toContain('error: timed out waiting for the condition on helmreleases/mariadb-browser');
    expect(Date.now() - t0).toBeGreaterThanOrEqual(1900);
    expect(kubectl.mock.calls.length).toBeGreaterThanOrEqual(2);

    const missing = vi.fn(async () => ({ code: 1, stdout: '', stderr: 'Error from server (NotFound): helmreleases.helm.toolkit.fluxcd.io "nope" not found\n' }));
    const r2 = await new CozyShell({ kubectl: missing } as unknown as CozystackTab, admin, splitArgs).exec('kubectl wait hr/nope --for=condition=Ready');
    expect(r2.exit).toBe(1);
    expect(r2.out).toContain('not found');
    expect(missing).toHaveBeenCalledTimes(1);
  });

  it('reads kubectl timeout values', () => {
    expect(waitTimeoutMs('30s')).toBe(30_000);
    expect(waitTimeoutMs('1m30s')).toBe(90_000);
    expect(waitTimeoutMs('500ms')).toBe(500);
    expect(waitTimeoutMs('0')).toBe(0);
    expect(waitTimeoutMs('-1s')).toBe(7 * 86400_000);
    expect(waitTimeoutMs('soon')).toBeUndefined();
  });
});
