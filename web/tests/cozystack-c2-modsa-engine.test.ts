// Engine fixes of the C2 review round 2026-12-29 (fixes-modsa.ru.md): the
// terminal's impersonation, and the other emulator places modules 1–5 rely on.
import { describe, expect, it, vi } from 'vitest';
import { CozyShell, impersonated } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';

const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
const vellum = () => ({ id: 'vellum-super-admin', user: 'platform@vellum.example.org', groups: ['tenant-vellum-super-admin', 'system:authenticated'] });

/** A tab whose kubectl answers yes, and whose SubjectAccessReviews allow nothing but what `allow` says. */
function tab(allow: (spec: { resourceAttributes: { verb: string; resource: string } }) => boolean = () => false) {
  const kubectl = vi.fn(async (_args: string[]) => ({ code: 0, stdout: 'yes\n', stderr: '' }));
  const create = vi.fn(async (_path: string, body: { spec: { resourceAttributes: { verb: string; resource: string } } }) => ({ status: { allowed: allow(body.spec) } }));
  return { t: { kubectl, client: { create } } as unknown as CozystackTab, kubectl, create };
}

describe('ПРА-6/2: kubectl --as in the terminal behaves like the platform', () => {
  it('reads the impersonation flags in both forms', () => {
    expect(impersonated(['auth', 'can-i', 'get', 'pods', '--as', 'leon', '--as-group=tenant-x-admin', '--as-uid=7'])).toEqual([['users', 'leon'], ['groups', 'tenant-x-admin'], ['uids', '7']]);
    expect(impersonated(['get', 'pods', '-n', 'x'])).toEqual([]);
  });

  it('refuses --as for a tenant super-admin, who has no right to impersonate, and does not answer for the chosen identity', async () => {
    const { t, kubectl } = tab();
    const r = await new CozyShell(t, vellum, splitArgs).exec('kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-nordline --as leon --as-group tenant-vellum-nordline-admin');
    expect(r.exit).toBe(1);
    expect(r.out).toContain('Error from server (Forbidden): users "leon" is forbidden: User "platform@vellum.example.org" cannot impersonate resource "users" in API group "" at the cluster scope');
    expect(r.out).not.toMatch(/^yes/m);
    expect(kubectl).not.toHaveBeenCalled();
    const r2 = await new CozyShell(t, vellum, splitArgs).exec('kubectl get pods -n tenant-vellum-nordline --as nobody');
    expect(r2.exit).toBe(1);
    expect(r2.out).toContain('cannot impersonate resource "users"');
  });

  it('checks the groups after the user, as the API server does', async () => {
    const { t } = tab((s) => s.resourceAttributes.resource === 'users');
    const r = await new CozyShell(t, vellum, splitArgs).exec('kubectl auth can-i list pods --as-group=tenant-vellum-nordline-view --as=leon');
    expect(r.out).toContain('groups "tenant-vellum-nordline-view" is forbidden');
  });

  it('passes the learner\'s flags alone for the platform administrator, without adding its own', async () => {
    const { t, kubectl } = tab();
    await new CozyShell(t, admin, splitArgs).exec('kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-nordline --as=leon --as-group=tenant-vellum-nordline-admin');
    const args = kubectl.mock.calls[0][0];
    expect(args.filter((a) => a.startsWith('--as'))).toEqual(['--as=leon', '--as-group=tenant-vellum-nordline-admin']);
  });

  it('adds the chosen identity\'s user and groups when the learner typed none', async () => {
    const { t, kubectl } = tab();
    await new CozyShell(t, vellum, splitArgs).exec('kubectl get tenants -n tenant-vellum');
    expect(kubectl.mock.calls[0][0]).toEqual(expect.arrayContaining(['--as=platform@vellum.example.org', '--as-group=tenant-vellum-super-admin']));
  });
});

describe('ПРА-4/2: plan schedules with CRON_TZ, as robfig/cron v3 in the backup controller 1.8.0', async () => {
  const { cronError, cronDue, cronNextRun } = await import('../src/engine/cozystack-kw/state/backups');
  it('accepts CRON_TZ= and TZ= before five fields and reads the fields in that zone', () => {
    expect(cronError('CRON_TZ=Etc/GMT-3 0 2 * * *', true)).toBeUndefined();
    expect(cronError('TZ=Europe/Istanbul 0 2 * * *', true)).toBeUndefined();
    expect(cronError('CRON_TZ=Mars/Olympus 0 2 * * *', true)).toMatch(/provided bad location Mars\/Olympus/);
    expect(cronDue('CRON_TZ=Etc/GMT-3 0 2 * * *', new Date('2026-12-29T23:00:00Z'))).toBe(true);
    expect(cronDue('CRON_TZ=Etc/GMT-3 0 2 * * *', new Date('2026-12-29T02:00:00Z'))).toBe(false);
  });
  it('gives the next run in UTC, so that 0 23 * * * and CRON_TZ=Etc/GMT-3 0 2 * * * are the same plan and 0 2 * * * is not', () => {
    const from = new Date('2026-12-29T10:00:00Z');
    const at = (s: string) => cronNextRun(s, from)?.toISOString();
    expect(at('0 23 * * *')).toBe('2026-12-29T23:00:00.000Z');
    expect(at('CRON_TZ=Etc/GMT-3 0 2 * * *')).toBe('2026-12-29T23:00:00.000Z');
    expect(at('TZ=Europe/Istanbul 0 2 * * *')).toBe('2026-12-29T23:00:00.000Z');
    expect(at('0 2 * * *')).toBe('2026-12-30T02:00:00.000Z');
    expect(at('0 2 * *')).toBeUndefined();
  });
});

describe('ПРА-6/1 (rejected): the terminal splits words as bash does', async () => {
  const { splitArgs } = await import('../src/engine/kube-wasm/loader');
  it('drops an unquoted backslash before a dot, as bash does, and keeps it in single quotes', () => {
    expect(splitArgs('kubectl get quota -o custom-columns=CPU:.spec.hard.limits\\.cpu')[4]).toBe('custom-columns=CPU:.spec.hard.limits.cpu');
    expect(splitArgs("kubectl get quota -o 'custom-columns=CPU:.spec.hard.limits\\.cpu'")[4]).toBe('custom-columns=CPU:.spec.hard.limits\\.cpu');
  });
});
