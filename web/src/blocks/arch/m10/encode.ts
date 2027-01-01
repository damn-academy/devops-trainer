// arch.m10.encode — the hand-encoding task of lesson arch.rv32i-instructions.
// Three instructions, one of each of the formats I, R and S, are given as
// assembly lines; the learner sets their 32 bits by tapping, field by field,
// and every field shows what its bits mean right now (a register name, a
// number). The check compares each word with what the course assembler makes
// of the same line and names the first field that differs. Once all three
// words are right, they run as a program in the rvlab view: the words go into
// memory as numbers (.word), and the machine carries them out. Taps only, so
// the task works on a phone.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { assemble } from '../../../engine/rvlab/asm';
import { disasm } from '../../../engine/rvlab/disasm';
import { createRvView, type RvView } from '../../../engine/rvlab/ui/view';
import '../../../engine/rvlab/ui/view.css';
import { bits, ENCODE_LINES, fieldsOf, formatOf, immOf, type BitField } from './fields';

export { ENCODE_LINES };
import { REG } from './rv';
import './m10.css';

export interface EncodeProps {
  id: string;
  /** The assembly lines to encode. */
  lines: string[];
}


/** The word the course assembler makes of one line. */
export function wordOf(line: string): number {
  const r = assemble(`    ${line}`, { textBase: 0 });
  if (!r.ok || r.text.bytes.length !== 4) throw new Error(`encode: ${line}`);
  return new DataView(r.text.bytes.buffer, r.text.bytes.byteOffset).getUint32(0, true) | 0;
}

/** What a field's bits mean, for the readout under it. */
export function meaning(w: number, f: BitField, fm: ReturnType<typeof formatOf>): string {
  const v = bits(w, f.hi, f.lo);
  if (f.cls === 'rd' || f.cls === 'rs1' || f.cls === 'rs2') return `x${v} = ${REG[v]}`;
  if (f.cls === 'imm') return fm === 'S' ? `${t(bi('число', 'value'))} ${immOf(w, 'S')}` : String(immOf(w, fm === '?' ? 'I' : fm));
  return `0b${v.toString(2).padStart(f.hi - f.lo + 1, '0')}`;
}

/** The first field where the learner's word differs from the right one, as a full sentence; null when equal. */
export function firstDiff(got: number, want: number): Bi | null {
  if ((got | 0) === (want | 0)) return null;
  const fm = formatOf(want);
  for (const f of fieldsOf(fm)) {
    const a = bits(got, f.hi, f.lo), b = bits(want, f.hi, f.lo);
    if (a === b) continue;
    const width = f.hi - f.lo + 1;
    const bin = (v: number) => v.toString(2).padStart(width, '0');
    return fmt(bi('Поле {f} (биты {hi}–{lo}) не совпало: у вас {a}, а ассемблер записал туда {b}.', 'The field {f} (bits {hi}–{lo}) does not match: you have {a}, and the assembler put {b} there.'), { f: f.name, hi: f.hi, lo: f.lo, a: bin(a), b: bin(b) });
  }
  return bi('Слово не совпало.', 'The word does not match.');
}

export function mountEncode(root: HTMLElement, props: EncodeProps, ctx: WidgetCtx): Mounted {
  const lines = props.lines.length ? props.lines : ENCODE_LINES;
  const want = lines.map(wordOf);
  const got = lines.map(() => 0);
  const box = h('div.m10-enc');
  const result = h('p.rv-result', { 'aria-live': 'polite' });
  const runBox = h('div');
  let view: RvView | null = null;
  const blocks: HTMLElement[] = [];

  const render = (k: number) => {
    const w = got[k];
    const fm = formatOf(want[k]);
    const el = blocks[k];
    el.replaceChildren();
    el.append(h('p', {}, h('b', {}, `${k + 1}. `), h('code', {}, lines[k]), ' · ', t(fmt(bi('формат {f}', 'format {f}'), { f: fm }))));
    const row = h('div.m10-enc-fields');
    for (const f of fieldsOf(fm)) {
      const bitRow = h('div.m10-enc-bits');
      for (let b = f.hi; b >= f.lo; b--) {
        const on = ((w >>> b) & 1) === 1;
        bitRow.append(h('button', {
          type: 'button', 'aria-pressed': on ? 'true' : 'false', 'data-bit': String(b),
          'aria-label': t(fmt(bi('Бит {b}, поле {f}', 'Bit {b}, field {f}'), { b, f: f.name })),
          onclick: () => { got[k] = (got[k] ^ (1 << b)) | 0; render(k); },
        }, on ? '1' : '0'));
      }
      row.append(h(`div.m10-enc-field.m10-enc-f-${f.cls}`, {}, bitRow, h('span.m10-enc-name', {}, f.name), h('span.m10-enc-name', {}, meaning(w, f, fm))));
    }
    el.append(row, h('p.m10-enc-word', {}, `0x${(w >>> 0).toString(16).padStart(8, '0')} → ${disasm(w) ?? t(bi('такой команды нет', 'no such instruction'))}`));
  };

  lines.forEach((_, k) => { const el = h('div.m10-enc-insn', { 'data-insn': String(k) }); blocks.push(el); box.append(el); render(k); });

  const check = () => {
    const bad = got.findIndex((w, k) => (w | 0) !== (want[k] | 0));
    if (bad >= 0) {
      result.className = 'rv-result bad';
      result.textContent = t(fmt(bi('Команда {k}, {l}. {why}', 'Instruction {k}, {l}. {why}'), { k: bad + 1, l: lines[bad].replace(/\s+/g, ' '), why: t(firstDiff(got[bad], want[bad])!) }));
      return;
    }
    result.className = 'rv-result ok';
    result.textContent = t(bi('Все три слова совпали с тем, что собрал ассемблер. Ниже они лежат в памяти машины как числа: нажмите «Шаг вперёд» три раза и посмотрите, как процессор их выполняет.', 'All three words match what the assembler built. Below they lie in the machine’s memory as numbers: press “Step forward” three times and watch the processor carry them out.'));
    ctx.complete();
    ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: ['arch.instruction-format', 'arch.machine-code'] });
    view?.dispose();
    runBox.replaceChildren();
    const src = [...got.map((w, k) => `    .word 0x${(w >>> 0).toString(16).padStart(8, '0')}   # ${lines[k].replace(/\s+/g, ' ')}`), '    ebreak'].join('\n');
    view = createRvView(runBox, { id: `${props.id}.run`, source: src, editable: false, still: true, rows: 5, mem: { at: 'stack', form: 'dec' } }, ctx);
  };

  root.append(
    h('p', {}, t(bi('Нажимайте на биты, чтобы поменять 0 на 1 и обратно. Под каждым полем видно, что означают его биты сейчас, а под командой видно, как её прочитал бы процессор.', 'Tap the bits to flip 0 and 1. Under each field you see what its bits mean now, and under the instruction how the processor would read it.'))),
    box,
    h('button.btn.primary', { type: 'button', onclick: check }, t(bi('Проверить слова', 'Check the words'))),
    result,
    runBox,
  );
  return { dispose: () => view?.dispose(), describe: () => got.map((w) => (w >>> 0).toString(16)).join(' ') };
}
