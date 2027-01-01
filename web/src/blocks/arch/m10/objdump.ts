// arch.m10.objdump — the compiler-output task of lesson arch.compiler-output.
// The widget shows the real output of clang 18 for one C function at -O0 and
// -O2 (the listings of llvm-objdump -d and the bytes of xxd, captured in
// compiled.ts), runs the -O2 executable in the rvlab view, and asks three
// questions whose answers are read off those listings: the address of the
// instruction that increments i at -O0, the address of the instruction that
// adds an element to the sum at -O2, and the bytes of that instruction read
// back as a word. The check parses the same captured listing, so the answer
// is compared with what llvm-objdump printed, not with a number typed here.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { createRvView, type RvView } from '../../../engine/rvlab/ui/view';
import '../../../engine/rvlab/ui/view.css';
import { BUILD, C, ELF_O2, OBJDUMP_O0, OBJDUMP_O2, START, XXD_TEXT } from './compiled';
import './m10.css';

export interface ObjdumpProps {
  id: string;
}

export interface DumpLine {
  addr: number;
  bytes: number[];
  text: string;
}

/** The instruction lines of an llvm-objdump -d listing: address, bytes in memory order, mnemonic and operands. */
export function parseObjdump(listing: string): DumpLine[] {
  const out: DumpLine[] = [];
  for (const l of listing.split('\n')) {
    const m = /^\s*([0-9a-f]+):\s+((?:[0-9a-f]{2} )+)\s*(.*)$/.exec(l);
    if (!m) continue;
    out.push({ addr: parseInt(m[1], 16), bytes: m[2].trim().split(' ').map((b) => parseInt(b, 16)), text: m[3].replace(/\s+/g, ' ').trim() });
  }
  return out;
}

/** The address of the first line whose text matches. */
export function addrOf(listing: string, re: RegExp): number {
  const l = parseObjdump(listing).find((x) => re.test(x.text));
  if (!l) throw new Error(`objdump: no line ${re}`);
  return l.addr;
}

/** The word a little-endian machine reads from the bytes of the line. */
export function wordAt(listing: string, addr: number): number {
  const l = parseObjdump(listing).find((x) => x.addr === addr);
  if (!l) throw new Error(`objdump: no address ${addr.toString(16)}`);
  return l.bytes.reduce((w, b, i) => w | (b << (8 * i)), 0) >>> 0;
}

export interface Question {
  id: string;
  ask: Bi;
  answer: number;
  why: Bi;
}

export function questions(): Question[] {
  const inc = addrOf(OBJDUMP_O0, /^addi a0, a0, 0x1$/);
  const add = addrOf(OBJDUMP_O2, /^add a2, a3, a2$/);
  const word = wordAt(OBJDUMP_O2, add);
  const h8 = (v: number) => v.toString(16).padStart(8, '0');
  return [
    {
      id: 'inc', answer: inc,
      ask: bi('Сборка с -O0. По какому адресу стоит команда, которая прибавляет единицу к счётчику i?', 'The -O0 build. At which address is the instruction that adds one to the counter i?'),
      why: fmt(bi('При -O0 счётчик i хранится в стеке, поэтому команда lw читает его в a0, addi a0, a0, 0x1 прибавляет единицу по адресу {a}, а sw кладёт его обратно.', 'At -O0 the counter i lives on the stack: lw reads it into a0, addi a0, a0, 0x1 adds one at address {a}, and sw puts it back.'), { a: h8(inc) }),
    },
    {
      id: 'add', answer: add,
      ask: bi('Сборка с -O2. По какому адресу стоит команда, которая прибавляет элемент массива к сумме?', 'The -O2 build. At which address is the instruction that adds an element of the array to the sum?'),
      why: fmt(bi('При -O2 сумма хранится в регистре a2, элемент загружается в a3, и add a2, a3, a2 по адресу {a} складывает их без обращения к стеку.', 'At -O2 the sum lives in register a2, the element is loaded into a3, and add a2, a3, a2 at address {a} adds them without touching the stack.'), { a: h8(add) }),
    },
    {
      id: 'word', answer: word,
      ask: bi('objdump и xxd показывают байты этой команды add в том порядке, в каком они лежат в памяти. Каким 32-битным числом их прочитает процессор RISC-V? Запишите его шестнадцатеричными цифрами.', 'objdump and xxd show the bytes of this add instruction in the order they lie in memory. Which 32-bit number will a RISC-V processor read from them? Write it in hex digits.'),
      why: fmt(bi('Память RISC-V устроена по порядку от младшего байта: первый байт в памяти — младший байт слова. Байты 33 86 c6 00, прочитанные с конца, дают 0x{w}.', 'RISC-V memory is little-endian: the first byte in memory is the lowest byte of the word. The bytes 33 86 c6 00 read from the end give 0x{w}.'), { w: h8(word) }),
    },
  ];
}

/** A typed address or word: hex with or without 0x, spaces and underscores ignored. */
export function parseHex(s: string): number | null {
  const v = s.trim().toLowerCase().replace(/[\s_]/g, '').replace(/^0x/, '');
  return /^[0-9a-f]{1,8}$/.test(v) ? parseInt(v, 16) >>> 0 : null;
}

export function mountObjdump(root: HTMLElement, props: ObjdumpProps, ctx: WidgetCtx): Mounted {
  const tabs: { id: string; label: Bi; text: string }[] = [
    { id: 'c', label: bi('Исходник на C', 'The C source'), text: `// sum.c\n${C}\n// start.c\n${START}` },
    { id: 'o0', label: bi('objdump, сборка -O0', 'objdump, the -O0 build'), text: OBJDUMP_O0 },
    { id: 'o2', label: bi('objdump, сборка -O2', 'objdump, the -O2 build'), text: OBJDUMP_O2 },
    { id: 'xxd', label: bi('xxd, байты -O2', 'xxd, the -O2 bytes'), text: `$ xxd -s 0xb4 -l 0x50 sum-O2.elf\n${XXD_TEXT}` },
    { id: 'cmd', label: bi('Команды сборки', 'The build commands'), text: BUILD },
  ];
  const pre = h('pre', { tabindex: '0' });
  const bar = h('div.m10-tabs', { role: 'group' });
  const show = (id: string) => {
    const tab = tabs.find((x) => x.id === id)!;
    pre.textContent = tab.text;
    for (const b of Array.from(bar.children)) b.setAttribute('aria-pressed', (b as HTMLElement).dataset.tab === id ? 'true' : 'false');
  };
  for (const tab of tabs) bar.append(h('button.btn', { type: 'button', 'data-tab': tab.id, onclick: () => show(tab.id) }, t(tab.label)));
  show('o2');

  const qs = questions();
  const done = new Set<string>();
  const form = h('div');
  for (const q of qs) {
    const inp = h('input', { type: 'text', inputmode: 'text', spellcheck: 'false', autocapitalize: 'off', 'aria-label': t(q.ask), placeholder: '0x…' }) as HTMLInputElement;
    const res = h('p.rv-result', { 'aria-live': 'polite' });
    const go = () => {
      const v = parseHex(inp.value);
      if (v === null) { res.className = 'rv-result bad'; res.textContent = t(bi('Запишите число шестнадцатеричными цифрами, например 0x80000010.', 'Write the number in hex digits, for example 0x80000010.')); return; }
      if (v === q.answer) {
        res.className = 'rv-result ok';
        res.textContent = t(q.why);
        done.add(q.id);
        if (done.size === qs.length) {
          ctx.complete();
          ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: ['arch.compiler-output', 'arch.endianness'] });
        }
      } else {
        res.className = 'rv-result bad';
        res.textContent = t(fmt(bi('По адресу 0x{v} в листинге objdump стоит не то, о чём спрашивают, или такого адреса там нет. Найдите строку с нужной командой и перепишите адрес слева от двоеточия.', 'At 0x{v} the objdump listing has something else, or no such address. Find the line with the instruction asked about and copy the address left of the colon.'), { v: v.toString(16).padStart(8, '0') }));
        if (q.id === 'word') res.textContent = t(bi('Это слово не совпало с тем, что прочитает процессор. Байты в памяти идут от младшего к старшему, поэтому читать их нужно с конца.', 'This word does not match what the processor reads. The bytes in memory go from the lowest to the highest, so they are read from the end.'));
      }
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    form.append(h('div.m10-ask', {}, h('label', {}, t(q.ask)), inp, h('button.btn', { type: 'button', onclick: go }, t(bi('Проверить', 'Check')))), res);
  }

  const runBox = h('div');
  const view: RvView = createRvView(runBox, { id: `${props.id}.elf`, elf: ELF_O2, editable: false, pauseAfter: 8, mem: { at: 'data', form: 'dec' }, title: bi('Сборка -O2 в машине rvlab', 'The -O2 build in the rvlab machine') }, ctx);

  root.append(h('div.m10-out', {}, bar, pre), form, runBox);
  return { dispose: () => view.dispose(), describe: () => `${done.size}/${qs.length}` };
}
