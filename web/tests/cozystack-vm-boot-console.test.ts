// The serial console of a lab VM shows the boot and then a clean login prompt:
// the lines of the boot's root shell («root login on 'ttyS0'», «lab:~#», the
// exec of the login loop) looked like somebody's open root session (persona
// round 24.12.2026, lab c0.vm).
import { describe, expect, it } from 'vitest';
import { bootConsoleText } from '../src/engine/cozystack-kw/vm/runtime';

const OSC = '\x1b]777;dt;0;/root\x07';

describe('VM boot console', () => {
  it('drops the boot shell lines and keeps the login prompt', () => {
    const r = { hideShell: true, held: '' };
    const chunks = [
      ' * Starting sshd ... [ ok ]\r\n',
      "login[812]: root login on 'ttyS0'\r\n",
      'lab:~# ',
      "exec sh -c 'while :; do /bin/login; done'\r\n",
      `${OSC}root@vm-instance-demo:~# exec sh -c 'while :; do /bin/login; done'\r\n`,
      '\r\nvm-instance-demo lo',
      'gin: ',
    ];
    const shown = chunks.map((c) => bootConsoleText(r, c)).join('');
    expect(shown).toContain('Starting sshd');
    expect(shown).not.toMatch(/root login on|lab:~#|while :|root@/);
    expect(shown.endsWith('vm-instance-demo login: ')).toBe(true);
    expect(r.hideShell).toBe(false);
  });
  it('after the login prompt the output passes unchanged', () => {
    const r = { hideShell: false, held: '' };
    expect(bootConsoleText(r, 'root@vm-instance-demo:~# ls\r\n')).toBe('root@vm-instance-demo:~# ls\r\n');
  });
});
