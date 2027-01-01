// The lab-asm machine of the course «Архитектура компьютера» (plan §9.8) on
// the real emulator: boots the profile in-process and, as root, assembles an
// i386 program with NASM, links it with ld, runs it, traces its system calls
// with strace, compiles a C program with GCC, disassembles it with objdump
// and steps into it with GDB. Each check prints PASS or FAIL with what the
// machine answered. It needs `npm run fetch:v86` and `npm run build:lab-image`
// and boots Alpine, so it runs only on request, best in CI:
//
//   ARCH_LAB=1 npx vitest run tests/arch-lab-v86.test.ts --silent=false

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { createHost } from '../src/engine/v86/host';
import { V86Lab } from '../src/engine/v86/lab';
import type { MachineAssets, TransportFactory } from '../src/engine/v86/machine';

const root = fileURLToPath(new URL('..', import.meta.url));
const lab = `${root}public/v86/lab/`;
type Boot = { kernel?: { file: string }; initrd?: { file: string } };
const manifest = existsSync(`${lab}manifest.json`) ? (JSON.parse(readFileSync(`${lab}manifest.json`, 'utf8')) as Boot & { profiles: Record<string, Boot> }) : null;
const bootFile = (what: 'kernel' | 'initrd', fallback: string): string => manifest?.profiles['lab-asm']?.[what]?.file ?? manifest?.[what]?.file ?? fallback;
const assets: MachineAssets = {
  wasm: `${root}node_modules/v86/build/v86.wasm`,
  bios: `${root}public/v86/seabios.bin`,
  vgaBios: `${root}public/v86/vgabios.bin`,
  bzimage: `${lab}${bootFile('kernel', 'vmlinuz-virt')}`,
  initrd: `${lab}${bootFile('initrd', 'initramfs-lab')}`,
  fsJson: `${lab}lab-asm.fs.json`,
  filesBase: `${lab}files/`,
  cmdline: 'rw root=host9p rootfstype=9p console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on',
  kernelSha: 'test',
};
const enabled = !!process.env.ARCH_LAB && existsSync(assets.fsJson!);

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};
const cleanup: (() => void)[] = [];
afterAll(() => cleanup.forEach((f) => f()));

const ASM = [
  'section .data',
  'msg: db "hello from nasm", 10',
  'section .text',
  'global _start',
  '_start:',
  '  mov eax, 4',
  '  mov ebx, 1',
  '  mov ecx, msg',
  '  mov edx, 16',
  '  int 0x80',
  '  mov eax, 1',
  '  mov ebx, 7',
  '  int 0x80',
].join('\\n');
const C = 'int add(int a, int b) { return a + b; }\\nint main(void) { return add(40, 2); }';

const CHECKS: { id: string; cmd: string; ok: (out: string) => boolean }[] = [
  { id: 'versions', cmd: 'nasm -v; gcc --version | head -1; ld --version | head -1; gdb --version | head -1; strace -V | head -1; xxd -v 2>&1 | head -1', ok: (o) => ['NASM version', 'gcc', 'GNU ld', 'GNU gdb', 'strace', 'xxd'].every((w) => o.includes(w)) },
  { id: 'nasm', cmd: `cd /tmp && printf '${ASM}\\n' > hello.asm && nasm -f elf32 hello.asm -o hello.o && ld -m elf_i386 hello.o -o hello && ./hello; echo exit=$?; file hello`, ok: (o) => o.includes('hello from nasm') && o.includes('exit=7') && /ELF 32-bit LSB executable, Intel i386/.test(o) },
  { id: 'strace', cmd: 'cd /tmp && strace ./hello 2>&1 >/dev/null | tail -3', ok: (o) => /write\(1, "hello from nasm\\n", 16\) = 16/.test(o) && /exit\(7\)/.test(o) },
  { id: 'gcc', cmd: `cd /tmp && printf '${C}\\n' > add.c && gcc -O0 -g add.c -o add && ./add; echo exit=$?; objdump -d add | grep -A4 '<add>:'`, ok: (o) => o.includes('exit=42') && /<add>:/.test(o) },
  { id: 'gdb', cmd: "cd /tmp && gdb -q -batch -ex 'break add' -ex run -ex 'info args' -ex 'x/2i $pc' ./add 2>&1 | tail -6", ok: (o) => /a = 40/.test(o) && /b = 2/.test(o) },
];

describe.skipIf(!enabled)('lab-asm on the real emulator', () => {
  it('assembles, compiles, traces and debugs', async () => {
    const l = new V86Lab({ transport: inProcess, assets, bootCache: false, nodes: [{ name: 'asm', profile: 'lab-asm', ip: '10.0.0.11/24' }] });
    cleanup.push(() => l.dispose());
    const t0 = performance.now();
    await l.start();
    const lines = [`boot ${Math.round(performance.now() - t0)} ms`];
    const failed: string[] = [];
    for (const c of CHECKS) {
      const t = performance.now();
      const r = await l.exec('asm', c.cmd);
      const pass = c.ok(r.out);
      if (!pass) failed.push(c.id);
      lines.push(`${pass ? 'PASS' : 'FAIL'} ${c.id} (${Math.round(performance.now() - t)} ms)`, `  $ ${c.cmd}`, ...r.out.trimEnd().split('\n').map((x) => `  | ${x}`), `  exit ${r.exit}`);
    }
    console.log(lines.join('\n'));
    expect(failed).toEqual([]);
  }, 30 * 60_000);
});
