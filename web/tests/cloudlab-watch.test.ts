// The emulated kubectl -w compares rows without their age columns, so a
// watch prints a line only when an object changed, not every second.
import { describe, expect, it } from 'vitest';
import { isEventsGet, watchAges } from '../src/engine/cloudlab/shell';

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
});
