// Stage state is registered before boot, alongside the emulators' StateParts.
import { registerState } from '../ext';
import { newRecorder } from '../record';
import type { IdentityId } from '../lab-types';

export const session = {
  record: newRecorder(),
  files: {} as Record<string, string>,
  identity: 'platform-admin' as IdentityId,
  goals: {} as Record<string, [string, number][]>,
  /** Which lab laid out each draft of the home directory (prepare.ts), so a lab knows its own drafts from another lab's. */
  origins: {} as Record<string, string>,
  /** The stage clock when each lab was first prepared: goals count only what was done since (record.clock()). */
  opened: {} as Record<string, number>,
};
registerState('lab-session', {
  async save() {
    const { clock, ...record } = session.record;
    return { record, elapsed: clock(), files: session.files, identity: session.identity, goals: session.goals, origins: session.origins, opened: session.opened };
  },
  async load(data) {
    const saved = data as { record: Omit<typeof session.record, 'clock'>; elapsed: number; files: Record<string, string>; identity: IdentityId; goals: typeof session.goals; origins?: Record<string, string>; opened?: Record<string, number> };
    const started = Date.now();
    Object.assign(session.record, saved.record, { clock: () => saved.elapsed + Date.now() - started });
    session.files = saved.files;
    session.identity = saved.identity;
    session.goals = saved.goals;
    session.origins = saved.origins ?? {};
    session.opened = saved.opened ?? {};
  },
});
