// Engine fixes of the C2 review round 2026-12-29 (fixes-modsa.ru.md): the
// terminal's impersonation, and the other emulator places modules 1–5 rely on.
import { describe, expect, it, vi } from 'vitest';
import { CozyShell, goDuration, impersonated } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import { ticketState, TicketQueue } from '../src/engine/cozystack-kw/tickets';
import { session } from '../src/engine/cozystack-kw/state/session';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';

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

describe('ПРА-4/2: plan schedules with CRON_TZ in the backup controller 1.8.0, whose image has no time zone database (stand-c2-2026-12-30/09)', async () => {
  const { cronError, cronDue, cronNextRun } = await import('../src/engine/cozystack-kw/state/backups');
  it('refuses every zone but UTC with the controller\'s text, so such a plan never fires', () => {
    // golden 09: «could not parse cron: provided bad location Etc/GMT-3: unknown time zone Etc/GMT-3», the same for Europe/Moscow.
    expect(cronError('CRON_TZ=Etc/GMT-3 0 2 * * *', true)).toBe('provided bad location Etc/GMT-3: unknown time zone Etc/GMT-3');
    expect(cronError('CRON_TZ=Europe/Moscow 35 14 * * *', true)).toBe('provided bad location Europe/Moscow: unknown time zone Europe/Moscow');
    expect(cronError('TZ=Europe/Istanbul 0 2 * * *', true)).toMatch(/unknown time zone Europe\/Istanbul/);
    expect(cronDue('CRON_TZ=Etc/GMT-3 0 2 * * *', new Date('2026-12-29T23:00:00Z'))).toBe(false);
    expect(cronNextRun('CRON_TZ=Etc/GMT-3 0 2 * * *', new Date('2026-12-29T10:00:00Z'))).toBeUndefined();
  });
  it('fires a plain schedule and CRON_TZ=UTC on time in UTC (golden 09: tokens-plain and tokens-utc at 11:35 UTC)', () => {
    expect(cronError('CRON_TZ=UTC 35 11 * * *', true)).toBeUndefined();
    expect(cronDue('CRON_TZ=UTC 35 11 * * *', new Date('2026-12-30T11:35:00Z'))).toBe(true);
    expect(cronDue('35 11 * * *', new Date('2026-12-30T11:35:00Z'))).toBe(true);
    const from = new Date('2026-12-29T10:00:00Z');
    const at = (s: string) => cronNextRun(s, from)?.toISOString();
    expect(at('0 23 * * *')).toBe('2026-12-29T23:00:00.000Z');
    expect(at('CRON_TZ=UTC 0 23 * * *')).toBe('2026-12-29T23:00:00.000Z');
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

describe('ПРА-11/2: the open ticket is started again alone', () => {
  const fakeLab = (): CozyLab => ({
    id: 'test.restart', title: { ru: 'т', en: 't' }, intro: { ru: 'т', en: 't' },
    parts: ['a', 'b', 'c'].map((id) => ({ id, title: { ru: id, en: id }, body: [], goals: [{ id: `${id}-g`, text: { ru: id, en: id }, check: () => false }, { id: `${id}-r`, text: { ru: id, en: id }, check: () => false }] })),
    tickets: ['a', 'b', 'c'].map((part) => ({ part, async setup() { setups.push(part); } })),
  } as unknown as CozyLab);
  const setups: string[] = [];
  const home = { tab: {} as never, files: {}, identity: 'platform-admin' } as never;

  it('prepares the open ticket again, lets it arrive anew and keeps the closed one closed', async () => {
    session.tickets = {};
    setups.length = 0;
    const lab = fakeLab();
    let now = 100;
    const q = new TicketQueue(home, lab, () => now);
    const done = new Map<string, number>();
    for (let i = 0; i < 3; i++) { now += 10; q.tick(done); await q.idle(); }
    done.set('a-g', now); done.set('a-r', now);
    for (let i = 0; i < 3; i++) { now += 10; q.tick(done); await q.idle(); }
    expect(q.openPart()).toBe('b');
    const firstArrival = ticketState(lab.id).arrived.b;
    // The learner deleted the customer's database at now+5: the ticket cannot close any more.
    now += 20;
    expect(q.restart()).toEqual(['b-g', 'b-r']);
    await q.idle();
    expect(setups.filter((x) => x === 'b')).toHaveLength(2);
    now += 10; q.tick(done); await q.idle();
    const st = ticketState(lab.id);
    expect(st.closed.a).toBeDefined();
    expect(st.arrived.b).toBeGreaterThan(firstArrival + 5);
    expect(st.restarted?.b).toBeDefined();
    // The commands typed before the new arrival no longer count for the ticket.
    const f = q.fact([{ line: 'kubectl delete postgres catalog', at: firstArrival + 5, exit: 0, out: '', who: 'x' }]);
    expect(f.items[1]).toMatchObject({ part: 'b', state: 'arrived', changes: [] });
  });

  it('does nothing when no ticket is open', () => {
    session.tickets = {};
    expect(new TicketQueue(home, fakeLab(), () => 1).restart()).toEqual([]);
  });
});

describe('m8-10/11: kubectl drain prints its timeout as a Go duration', () => {
  it('formats as time.Duration.String does', () => {
    // golden stand-luks-2026-12-24/05:62: --timeout=60s gives «global timeout reached: 1m0s».
    expect(goDuration(60_000)).toBe('1m0s');
    expect(goDuration(120_000)).toBe('2m0s');
    expect(goDuration(12_000)).toBe('12s');
    expect(goDuration(90_500)).toBe('1m30.5s');
    expect(goDuration(3_600_000)).toBe('1h0m0s');
    expect(goDuration(500)).toBe('500ms');
    expect(goDuration(0)).toBe('0s');
  });
});
