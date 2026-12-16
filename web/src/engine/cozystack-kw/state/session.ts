// Stage state is registered before boot, alongside the emulators' StateParts.
import { registerState } from '../ext';
import { newRecorder } from '../record';
import type { IdentityId } from '../lab-types';

export const session = {
  record: newRecorder(),
  files: {} as Record<string, string>,
  identity: 'platform-admin' as IdentityId,
  goals: {} as Record<string, [string, number][]>,
};
registerState('lab-session', {
  async save() {
    const { clock, ...record } = session.record;
    return { record, elapsed: clock(), files: session.files, identity: session.identity, goals: session.goals };
  },
  async load(data) {
    const saved = data as { record: Omit<typeof session.record, 'clock'>; elapsed: number; files: Record<string, string>; identity: IdentityId; goals: typeof session.goals };
    const started = Date.now();
    Object.assign(session.record, saved.record, { clock: () => saved.elapsed + Date.now() - started });
    session.files = saved.files;
    session.identity = saved.identity;
    session.goals = saved.goals;
  },
});
