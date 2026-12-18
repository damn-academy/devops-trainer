// The serial console of a CirrOS guest behind `virtctl console`: the login
// prompt of CirrOS 0.6.3 (goldens/1.8.0 transcript 07), the login with the
// image's default user and password, and a tiny shell with the commands a
// lesson asks for. It works on raw key presses, as a serial line does:
// characters are echoed by the guest, Ctrl+] leaves the console.

export interface GuestInfo {
  vmi: string;
  ip: string;
  mac: string;
  memoryMi: number;
  diskGi: number;
}

export const CONNECTED = (vmi: string) => `Successfully connected to ${vmi} console. Press Ctrl+] or Ctrl+5 to exit console.\r\n`;
const BANNER = "\r\nlogin as 'cirros' user. default password: 'gocubsgo'. use 'sudo' for root.\r\ncirros login: ";
const USER = 'cirros';
const PASSWORD = 'gocubsgo';

export interface GuestEvents {
  /** The learner logged in as this user. */
  onLogin(user: string): void;
}

/** One console session: feed it keys, it returns what the guest writes back; `done` once Ctrl+] was pressed. */
export class GuestConsole {
  private state: 'idle' | 'user' | 'password' | 'shell' = 'idle';
  private line = '';
  private user = '';
  done = false;

  constructor(private g: GuestInfo, private ev: GuestEvents, loggedIn = false) {
    if (loggedIn) this.state = 'shell';
  }

  /** What the console shows right after connecting (the guest prints nothing until a key arrives). */
  start(): string {
    return CONNECTED(this.g.vmi);
  }

  key(d: string): string {
    let out = '';
    for (const ch of d) {
      if (this.done) break;
      if (ch === '\x1d') {
        this.done = true;
        out += '\r\n';
        break;
      }
      if (ch === '\r' || ch === '\n') {
        out += this.enter();
        continue;
      }
      if (ch === '\x7f' || ch === '\b') {
        if (this.line) {
          this.line = this.line.slice(0, -1);
          if (this.state !== 'password') out += '\b \b';
        }
        continue;
      }
      if (ch === '\x03') {
        this.line = '';
        out += '^C\r\n' + this.prompt();
        continue;
      }
      if (ch < ' ' || ch === '\x1b') continue;
      if (this.state === 'idle') this.state = 'user';
      this.line += ch;
      if (this.state !== 'password') out += ch;
    }
    return out;
  }

  private prompt(): string {
    if (this.state === 'shell') return '$ ';
    if (this.state === 'password') return 'Password: ';
    return 'cirros login: ';
  }

  private enter(): string {
    const input = this.line.trim();
    this.line = '';
    switch (this.state) {
      case 'idle':
        this.state = 'user';
        return `\r\n${BANNER}`;
      case 'user':
        if (!input) return `\r\ncirros login: `;
        this.user = input;
        this.state = 'password';
        return '\r\nPassword: ';
      case 'password':
        if (this.user === USER && input === PASSWORD) {
          this.state = 'shell';
          this.ev.onLogin(this.user);
          return '\r\n$ ';
        }
        this.state = 'user';
        return '\r\nLogin incorrect\r\ncirros login: ';
      default:
        return `\r\n${this.run(input)}`;
    }
  }

  private run(cmd: string): string {
    const [c, ...a] = cmd.split(/\s+/).filter(Boolean);
    const out = (s: string) => `${s.replace(/\n/g, '\r\n')}\r\n$ `;
    const g = this.g;
    const totalKb = Math.round(g.memoryMi * 1024 * 0.95);
    switch (c) {
      case undefined: return '$ ';
      case 'exit':
      case 'logout':
        this.state = 'user';
        return `${BANNER}`;
      case 'hostname': return out('cirros');
      case 'whoami': return out(this.user || USER);
      case 'id': return out('uid=1000(cirros) gid=1000(cirros) groups=1000(cirros)');
      case 'uname': return out(a.includes('-a') ? 'Linux cirros 6.8.0-45-generic #45~22.04.1-Ubuntu SMP PREEMPT_DYNAMIC Wed Sep 11 15:25:05 UTC 2 x86_64 GNU/Linux' : a.includes('-r') ? '6.8.0-45-generic' : 'Linux');
      case 'uptime': return out(' 00:04:12 up 4 min,  1 users,  load average: 0.00, 0.01, 0.00');
      case 'ip':
      case 'ifconfig':
        return out([
          '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue qlen 1000',
          '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00',
          '    inet 127.0.0.1/8 scope host lo',
          '       valid_lft forever preferred_lft forever',
          '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1400 qdisc pfifo_fast qlen 1000',
          `    link/ether ${g.mac} brd ff:ff:ff:ff:ff:ff`,
          `    inet ${g.ip}/16 brd ${g.ip.split('.').slice(0, 2).join('.')}.255.255 scope global eth0`,
          '       valid_lft forever preferred_lft forever',
        ].join('\n'));
      case 'df':
        return out([
          'Filesystem                Size      Used Available Use% Mounted on',
          `/dev                    ${(g.memoryMi / 2048).toFixed(1).padStart(6)}G         0  ${(g.memoryMi / 2048).toFixed(1).padStart(6)}G   0% /dev`,
          `/dev/vda1              ${(g.diskGi * 1024 - 25).toFixed(1).padStart(7)}M     24.9M  ${(g.diskGi * 1024 - 60).toFixed(1).padStart(7)}M   3% /`,
          'tmpfs                    ' + `${Math.round(g.memoryMi / 2)}M`.padStart(6) + '         0  ' + `${Math.round(g.memoryMi / 2)}M`.padStart(6) + '   0% /dev/shm',
          'tmpfs                    ' + `${Math.round(g.memoryMi / 2)}M`.padStart(6) + '     88.0K  ' + `${Math.round(g.memoryMi / 2) - 1}M`.padStart(6) + '   0% /run',
        ].join('\n'));
      case 'free':
        return out([
          '              total        used        free      shared  buff/cache   available',
          `Mem:     ${String(totalKb).padStart(10)}       40316 ${String(totalKb - 40316 - 21304).padStart(11)}         128       21304 ${String(totalKb - 52000).padStart(11)}`,
          'Swap:             0           0           0',
        ].join('\n'));
      case 'cat':
        if (a[0] === '/etc/cirros/version') return out('0.6.3');
        if (a[0] === '/etc/hostname') return out('cirros');
        // MemTotal is the memory the guest booted with: CirrOS has no virtio_mem, so hotplugged memory never shows here.
        if (a[0] === '/proc/meminfo') return out([`MemTotal:       ${String(totalKb).padStart(8)} kB`, `MemFree:        ${String(totalKb - 61620).padStart(8)} kB`, `MemAvailable:   ${String(totalKb - 52000).padStart(8)} kB`].join('\n'));
        return out(`cat: can't open '${a[0] ?? ''}': No such file or directory`);
      case 'echo': return out(a.join(' '));
      case 'ls': return out('');
      case 'pwd': return out('/home/cirros');
      case 'sudo': return out(a.length ? this.run(a.join(' ')).replace(/\r\n\$ $/, '').replace(/\r\n/g, '\n') : 'usage: sudo <command>');
      case 'help': return out('Commands here: hostname, whoami, id, uname -a, uptime, ip a, df -h, free, cat /etc/cirros/version, exit. Ctrl+] leaves the console.');
      default: return out(`-sh: ${c}: not found`);
    }
  }
}
