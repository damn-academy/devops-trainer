// The server lab's page side (design/12-server-lab.md): a server machine is
// judged with the v86 scripts and parsers, and the prompt marker of its
// terminal gives command records and cmd.done events.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import type { SimEvent } from '../src/core/types';
import type { ExecResult, ServerLab } from '../src/engine/serverlab/client';
import { ServerMachine } from '../src/engine/serverlab/machine';
import { OSC_PREFIX } from '../src/engine/v86/protocol';

/** A lab whose exec answers like the machine `web` with nginx running. */
function fakeLab(calls: string[]): ServerLab {
  const exec = async (_id: string, _m: string, cmd: string): Promise<ExecResult> => {
    calls.push(cmd);
    if (cmd.startsWith('echo $$;')) {
      const out = [
        '77',
        'K 6.18.18-talos',
        'H web',
        'S 40',
        'D /root',
        'P 0 1 (init) S 0 1 1 0 -1',
        'A 1 /sbin/init ',
        'P 0 40 (bash) S 0 40 40 0 -1',
        'A 40 bash --rcfile /etc/dt/bashrc -i ',
        'P 0 60 (nginx) S 1 60 60 0 -1',
        'A 60 nginx: master process /usr/sbin/nginx ',
        'P 0 77 (sh) S 0 77 77 0 -1',
        'A 77 sh -c echo ',
        'P 0 78 (cat) S 77 77 77 0 -1',
        'A 78 cat /etc/passwd ',
        'W',
        'root:x:0:0:root:/root:/bin/bash',
        '.',
        'G',
        'root:x:0:root',
        '.',
      ].join('\n');
      return { out, err: '', exit: 0 };
    }
    return { out: '', err: '', exit: 0 };
  };
  return { exec } as unknown as ServerLab;
}

describe('ServerMachine', () => {
  it('collects facts with the v86 script and hides its own service shell', async () => {
    const calls: string[] = [];
    const m = new ServerMachine(fakeLab(calls), 'dsl-x', 'web');
    const f = await m.facts();
    expect(calls[0]).toMatch(/^echo \$\$; echo "K \$\(uname -r\)"/);
    expect(f.hostname).toBe('web');
    expect(f.procs.map((p) => p.pid).sort()).toEqual([1, 40, 60]);
    expect(f.procs.find((p) => p.pid === 60)?.cmd).toMatch(/nginx/);
    expect(evaluateCheck({ when: 'hostname=web' }, f).pass).toBe(true);
  });

  it('turns prompt markers into records and cmd.done events', () => {
    const m = new ServerMachine(fakeLab([]), 'dsl-x', 'web');
    const events: SimEvent[] = [];
    m.on((ev) => events.push(ev));
    expect(m.output(`${OSC_PREFIX}0;/root\x07root@web:~# `)).toBe('root@web:~# ');
    m.input('echo hi\r');
    m.output(`echo hi\r\nhi\r\n${OSC_PREFIX}0;/root\x07root@web:~# `);
    expect(events.filter((e) => e.t === 'cmd.done')).toHaveLength(2);
    expect(m.tracker.records.at(-1)).toMatchObject({ line: 'echo hi', exit: 0 });
  });
});

describe('server tap', () => {
  it('reads pcap records in pieces, the header only once', async () => {
    const { pcapRecords } = await import('../src/blocks/networks/reallab/server-tap');
    const rec = (sec: number, bytes: number[]) => {
      const b = new Uint8Array(16 + bytes.length);
      const v = new DataView(b.buffer);
      v.setUint32(0, sec, true);
      v.setUint32(8, bytes.length, true);
      v.setUint32(12, bytes.length, true);
      b.set(bytes, 16);
      return b;
    };
    const file = new Uint8Array([...new Uint8Array(24), ...rec(1, [1, 2, 3]), ...rec(2, [4, 5])]);
    const first = pcapRecords(file.slice(0, 24 + 16 + 3 + 4), false);
    expect(first.frames.map((f) => [...f.bytes])).toEqual([[1, 2, 3]]);
    const rest = pcapRecords(file.slice(first.used), true);
    expect(rest.frames.map((f) => [f.at, [...f.bytes]])).toEqual([[2000, [4, 5]]]);
  });
});
