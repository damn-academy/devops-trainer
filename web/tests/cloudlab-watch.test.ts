// The emulated kubectl -w compares rows without their age columns, so a
// watch prints a line only when an object changed, not every second.
import { describe, expect, it, vi } from 'vitest';
import { isEventsGet, LabShell, watchAges } from '../src/engine/cloudlab/shell';

describe('kubectl -w emulation', () => {
  it('blanks AGE so a row that only aged compares equal', () => {
    const head = 'NAME                     READY   STATUS    RESTARTS   AGE   IP           NODE';
    const strip = watchAges(head);
    const a = 'hello-7d9c6b-abcde       1/1     Running   0          45s   10.1.0.11    srv1';
    const b = 'hello-7d9c6b-abcde       1/1     Running   0          46s   10.1.0.11    srv1';
    const c = 'hello-7d9c6b-abcde       1/1     Terminating 0        47s   10.1.0.11    srv1';
    expect(strip(a)).toBe(strip(b));
    expect(strip(a)).not.toBe(strip(c));
    expect(strip(a)).toContain('srv1');
  });

  it('blanks LAST SEEN of events and recognises an events get', () => {
    const head = 'LAST SEEN   TYPE     REASON         OBJECT                MESSAGE';
    const strip = watchAges(head);
    expect(strip('12s         Normal   FailingOver    cluster/orders-db     Failing over')).toBe(strip('13s         Normal   FailingOver    cluster/orders-db     Failing over'));
    expect(isEventsGet(['get', 'events', '-n', 'duckeats'])).toBe(true);
    expect(isEventsGet(['get', 'ev'])).toBe(true);
    expect(isEventsGet(['get', 'pods'])).toBe(false);
  });

  it('does not reprint rows when a widening AGE column shifts the table, and prints the header with the first row', async () => {
    vi.useFakeTimers();
    try {
      // In a wide table the columns after AGE move right when an age grows from 99s to 100s.
      const polls = [
        '',
        'NAME      STATUS    AGE   NODE\nhello-a   Running   98s   srv1\nhello-b   Running   99s   srv2\n',
        'NAME      STATUS    AGE    NODE\nhello-a   Running   99s    srv1\nhello-b   Running   100s   srv2\n',
        'NAME      STATUS    AGE    NODE\nhello-a   Running   100s   srv1\nhello-b   Running   101s   srv2\n',
        'NAME      STATUS        AGE    NODE\nhello-a   Running       101s   srv1\nhello-b   Terminating   102s   srv2\n',
      ];
      let i = 0;
      const tab = { commands: new Map(), kubectl: async () => ({ code: 0, stdout: polls[Math.min(i++, polls.length - 1)], stderr: i === 1 ? 'No resources found in default namespace.\n' : '' }) };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sh = new LabShell(tab as any, (l) => l.split(/\s+/));
      const ac = new AbortController();
      let out = '';
      const io = { out: (s: string) => { out += s; }, err: () => {}, clear: () => {}, signal: ac.signal, cols: 120, rows: 40 };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const run = sh.run('kubectl get pods -w', io as any);
      for (let k = 0; k < 5; k++) await vi.advanceTimersByTimeAsync(1000);
      ac.abort();
      await run;
      const lines = out.split('\n').filter((l) => l && !l.includes('Watching'));
      expect(lines[0]).toMatch(/^NAME/);
      expect(lines.filter((l) => l.startsWith('NAME'))).toHaveLength(1);
      expect(lines.filter((l) => l.startsWith('hello-a'))).toHaveLength(1);
      expect(lines.filter((l) => l.startsWith('hello-b'))).toHaveLength(2);
      expect(lines.at(-1)).toContain('Terminating');
    } finally {
      vi.useRealTimers();
    }
  });
});
