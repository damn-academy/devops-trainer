import { describe, expect, it } from 'vitest';
import { OOM_TASKS } from '../src/blocks/deep/m01/lab-oom';
import type { Facts } from '../src/core/types';

const stable = OOM_TASKS.find((t) => t.id === 'stable')!;
const when = stable.check.when as (f: Facts) => boolean;
const passes = (out: string): boolean => Boolean(when({ reach: { app: { exit: 0, out } } } as unknown as Facts));

const procs = '@proc api /shop\n@proc cache /shop\n@proc worker /shop\n@g /shop 67108864 max';

describe('deep.m01.lab-oom: the "stable" goal', () => {
  // A learner reported that two goals passed although they changed nothing:
  // the logger's first line was written while the watchdog was still starting
  // the processes, so its signature differed from every later line and the
  // check took that for a change of limits.
  it('does not pass when nothing changed but the first log line caught a missing process', () => {
    const out = [
      '@now 1300',
      procs,
      '@log 1000 0 aaaa1111 0',
      ...Array.from({ length: 25 }, (_, i) => `@log ${1010 + i * 10} 0 bbbb2222 1`),
      '@first 1010 0 bbbb2222 1',
      '@notes 0',
    ].join('\n');
    expect(passes(out)).toBe(false);
  });

  it('passes three quiet minutes after a real change of limits', () => {
    const out = [
      '@now 1400',
      procs,
      ...Array.from({ length: 5 }, (_, i) => `@log ${1000 + i * 10} 1 bbbb2222 1`),
      ...Array.from({ length: 20 }, (_, i) => `@log ${1200 + i * 10} 1 cccc3333 1`),
      '@first 1000 1 bbbb2222 1',
      '@notes 0',
    ].join('\n');
    expect(passes(out)).toBe(true);
  });

  it('ignores lines written while a killed process waits for the watchdog', () => {
    const out = [
      '@now 1400',
      procs,
      ...Array.from({ length: 5 }, (_, i) => `@log ${1000 + i * 10} 1 bbbb2222 1`),
      '@log 1050 2 dddd4444 0',
      ...Array.from({ length: 30 }, (_, i) => `@log ${1060 + i * 10} 2 bbbb2222 1`),
      '@first 1000 1 bbbb2222 1',
      '@notes 0',
    ].join('\n');
    expect(passes(out)).toBe(false);
  });
});
