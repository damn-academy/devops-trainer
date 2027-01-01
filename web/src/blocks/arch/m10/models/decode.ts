// arch.m10.decode — «Разбор инструкции» (lesson arch.rv32i-instructions).
// The 32 bits of one instruction, bit 31 on the left, coloured by the fields
// of its format (R, I, S, B, U, J). The frames walk the fields one by one:
// the opcode names the format, the register fields stand at the same place in
// every format, and the immediate is gathered from its pieces; for B and J
// the pieces are shuffled, and the last frame puts them back in order. A tap
// on any bit flips it and the course disassembler reads the new word; a
// mnemonic typed under the drawing is assembled into bits. Bits, fields and
// names come from the rvlab assembler and disassembler.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene, SceneApi } from '../../../deep/explainers/kit';
import { bits, fieldsOf, formatOf, immOf, type Fmt } from '../fields';
import { hex8, REG, type RvEngine } from '../rv';
import '../kinds';

export const DECODE_EXAMPLES: { id: string; src: string }[] = [
  { id: 'add', src: 'add a2, a0, a1' },
  { id: 'addi', src: 'addi a0, a0, -5' },
  { id: 'lw', src: 'lw t0, 8(sp)' },
  { id: 'sw', src: 'sw a2, 8(sp)' },
  { id: 'beq', src: 'beq a0, a1, -8' },
  { id: 'lui', src: 'lui a0, 0x12345' },
  { id: 'jal', src: 'jal ra, 2048' },
];

export interface DState {
  word: number;
  fm: Fmt;
  /** The field the frame explains, or '' for the whole word. */
  hot: string;
  text: string;
}

const FMT_NAME: Record<Fmt, Bi> = {
  R: bi('формат R: три регистра', 'format R: three registers'),
  I: bi('формат I: регистр и 12-битное непосредственное значение', 'format I: a register and a 12-bit immediate'),
  S: bi('формат S: запись в память', 'format S: a store to memory'),
  B: bi('формат B: условный переход', 'format B: a conditional branch'),
  U: bi('формат U: старшие 20 бит константы', 'format U: the upper 20 bits of a constant'),
  J: bi('формат J: переход с сохранением адреса возврата', 'format J: a jump that saves the return address'),
  '?': bi('неизвестный формат', 'an unknown format'),
};

export const DECODE_META = {
  id: 'arch.m10.decode',
  title: bi('Разбор инструкции', 'Taking an instruction apart'),
  summary: bi(
    'Тридцать два бита одной команды, бит 31 слева. Поля формата, то есть код операции, номера регистров и непосредственное значение, окрашены разными цветами. Под битами стоит команда, которую из них прочитал дизассемблер курса.',
    'The 32 bits of one instruction, bit 31 on the left. The fields of the format have different colours: the opcode, the registers and the immediate. Under the bits is the instruction the course disassembler read from them.',
  ),
};

export function decodeScene(rv: RvEngine): Scene<DState> {
  const encode = (src: string): number | string => {
    const r = rv.assemble(`    ${src}`, { textBase: 0 });
    if (!r.ok) return r.errors[0] ? t(r.errors[0].msg) : 'error';
    if (r.text.bytes.length !== 4) return t(bi('эта запись превращается не в одну команду, а в несколько', 'this line turns into more than one instruction'));
    return new DataView(r.text.bytes.buffer, r.text.bytes.byteOffset).getUint32(0, true) | 0;
  };
  const example = (id: string) => { const e = DECODE_EXAMPLES.find((x) => x.id === id) ?? DECODE_EXAMPLES[0]; return encode(e.src) as number; };
  /** The word the frames show: the learner's own (tapped or typed) while the example is the same, else the example's. */
  const wordOf = (p: Params): number => {
    const ex = String(p.ex ?? 'add');
    const own = String(p.w ?? '');
    const [tag, val] = own.split(':');
    return tag === ex && val !== undefined ? Number(val) | 0 : example(ex);
  };

  const run = (p: Params): Frame<DState>[] => {
    const w = wordOf(p);
    const fm = formatOf(w);
    const text = rv.disasm(w) ?? t(bi('такой команды нет', 'no such instruction'));
    const frames: Frame<DState>[] = [];
    const st = (hot: string): DState => ({ word: w, fm, hot, text });
    frames.push({ id: 'word', focus: 'bits', caption: fmt(bi('Слово 0x{h} целиком. Процессор получает только эти 32 бита и начинает разбор с младших семи.', 'The word 0x{h} as a whole. The processor gets only these 32 bits and starts from the lowest seven.'), { h: hex8(w) }), state: st('') });
    frames.push({ id: 'opcode', focus: 'bits', caption: fmt(bi('Биты 6–0, код операции {o}, говорят, что это {f}. От формата зависит, как читать остальные биты.', 'Bits 6–0, the opcode {o}, say that this is {f}. The format decides how to read the other bits.'), { o: `0b${bits(w, 6, 0).toString(2).padStart(7, '0')}`, f: t(FMT_NAME[fm]) }), state: st('opcode') });
    if (fm === 'R' || fm === 'I' || fm === 'U' || fm === 'J') frames.push({ id: 'rd', focus: 'bits', caption: fmt(bi('Биты 11–7, поле rd, равны {n}: результат уйдёт в регистр x{n}, он же {a}. Во всех форматах с rd это поле стоит на одном месте, и процессор читает его, ещё не зная команды.', 'Bits 11–7, the field rd, equal {n}: the result goes to register x{n}, also called {a}. In every format with rd this field is at the same place, and the processor reads it before it knows the instruction.'), { n: bits(w, 11, 7), a: REG[bits(w, 11, 7)] }), state: st('rd') });
    if (fm !== 'U' && fm !== 'J' && fm !== '?') frames.push({ id: 'rs1', focus: 'bits', caption: fmt(bi('Биты 19–15, поле rs1, равны {n}: первый операнд берётся из регистра {a}.', 'Bits 19–15, the field rs1, equal {n}: the first operand comes from register {a}.'), { n: bits(w, 19, 15), a: REG[bits(w, 19, 15)] }), state: st('rs1') });
    if (fm === 'R' || fm === 'S' || fm === 'B') frames.push({ id: 'rs2', focus: 'bits', caption: fmt(bi('Биты 24–20, поле rs2, равны {n}: второй операнд берётся из регистра {a}.', 'Bits 24–20, the field rs2, equal {n}: the second operand comes from register {a}.'), { n: bits(w, 24, 20), a: REG[bits(w, 24, 20)] }), state: st('rs2') });
    if (fm !== 'R' && fm !== '?') {
      const imm = immOf(w, fm);
      const how: Bi = fm === 'B'
        ? bi('Смещение перехода разбросано по кусочкам: бит 12 стоит в бите 31, биты 10–5 стоят в битах 30–25, биты 4–1 стоят в битах 11–8, а бит 11 стоит в бите 7. Нулевого бита нет вовсе, потому что адрес команды всегда чётный.', 'The branch offset is scattered in pieces: bit 12 sits in bit 31, bits 10–5 in bits 30–25, bits 4–1 in bits 11–8, and bit 11 in bit 7. Bit 0 is missing altogether, because the address of an instruction is always even.')
        : fm === 'J'
          ? bi('Смещение перехода тоже перемешано: бит 20 стоит в бите 31, затем идут биты 10–1, бит 11 и биты 19–12. Нулевого бита нет, потому что адрес команды всегда чётный.', 'The jump offset is shuffled too: bit 20 sits in bit 31, then come bits 10–1, bit 11 and bits 19–12. Bit 0 is missing, because the address of an instruction is always even.')
          : fm === 'S'
            ? bi('Непосредственное значение разрезано на две части, биты 31–25 и 11–7, чтобы поля rs1 и rs2 остались на своих местах.', 'The immediate is cut into two parts, bits 31–25 and 11–7, so that rs1 and rs2 stay at their places.')
            : fm === 'U'
              ? bi('Двадцать старших бит константы стоят в битах 31–12; младшие двенадцать бит результата равны нулю.', 'The upper twenty bits of the constant sit in bits 31–12; the lower twelve bits of the result are zero.')
              : bi('Двенадцать бит непосредственного значения стоят в битах 31–20.', 'The twelve bits of the immediate sit in bits 31–20.');
      frames.push({ id: 'imm', focus: 'bits', caption: fmt(bi('{how} Знак числа всегда в бите 31, поэтому процессор расширяет знак, ещё не зная формата. Значение равно {v}.', '{how} The sign is always in bit 31, so the processor extends the sign before it knows the format. The value is {v}.'), { how: t(how), v: fm === 'U' ? `0x${hex8(imm)}` : imm }), state: st('imm') });
    }
    frames.push({ id: 'text', focus: 'text', caption: fmt(bi('Всё вместе: {t}. Нажмите на любой бит, и дизассемблер прочитает новое слово.', 'All together: {t}. Tap any bit, and the disassembler will read the new word.'), { t: text }), state: st('') });
    return frames;
  };

  const cards: Record<string, Card> = {
    bits: { title: bi('Биты команды', 'The bits of the instruction'), what: bi('Тридцать два бита, бит 31 слева. Цвет показывает поле формата, подпись под ним показывает имя поля. Нажатие на бит меняет его на противоположный.', 'Thirty-two bits, bit 31 on the left. The colour shows the field of the format, the label under it names the field. A tap on a bit flips it.'), who: bi('Ассемблер курса собирает их из строки на языке ассемблера.', 'The course assembler builds them from a line of assembly.') },
    text: { title: bi('Команда', 'The instruction'), what: bi('То, что дизассемблер курса прочитал из этих 32 бит. Дизассемблер делает обратную работу ассемблера.', 'What the course disassembler read from these 32 bits. The disassembler does the assembler’s work backwards.'), who: bi('Дизассемблер rvlab.', 'The rvlab disassembler.') },
    hex: { title: bi('Шестнадцатеричная запись', 'Hex notation'), what: bi('Те же 32 бита, по четыре бита на цифру. Так слово показывают objdump и отладчики.', 'The same 32 bits, four bits to a digit. This is how objdump and debuggers show a word.'), who: bi('Дизассемблер rvlab.', 'The rvlab disassembler.') },
  };

  const flip = (p: Params, api: SceneApi | undefined, b: number): true | null => {
    if (!api) return null;
    const ex = String(p.ex ?? 'add');
    const w = wordOf(p) ^ (1 << b);
    api.change({ kind: 'param', id: 'w', value: `${ex}:${w | 0}` }, { w: `${ex}:${w | 0}` });
    return true;
  };

  return {
    ...DECODE_META,
    knobs: [
      { id: 'ex', label: bi('Команда', 'Instruction'), kind: 'choice', default: 'add', options: DECODE_EXAMPLES.map((e) => ({ id: e.id, label: { ru: e.src, en: e.src } })) },
      { id: 'w', label: bi('Своё слово', 'Own word'), kind: 'choice', default: '', hidden: true },
    ],
    asks: [{
      id: 'beq',
      prompt: bi('В команде beq смещение −8. В каком бите команды окажется его знак?', 'The offset in beq is −8. Which bit of the instruction will hold its sign?'),
      options: [{ id: '31', text: bi('В бите 31', 'In bit 31') }, { id: '12', text: bi('В бите 12', 'In bit 12') }, { id: '7', text: bi('В бите 7', 'In bit 7') }],
      trigger: (c) => c.kind === 'param' && c.id === 'ex' && c.value === 'beq',
      resolve: () => '31',
      why: bi('Бит 12 смещения, его знак, записан в бите 31 команды. Во всех форматах знак непосредственного значения стоит в бите 31, поэтому процессор расширяет знак параллельно с разбором команды.', 'Bit 12 of the offset, its sign, is written into bit 31 of the instruction. In every format the sign of the immediate is in bit 31, so the processor extends the sign in parallel with decoding.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-ex',
    firstTouchLabel: bi('Выберите другую команду', 'Pick another instruction'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 170 }),
    run,
    tap(id, p, api) {
      const m = /^bit-(\d+)$/.exec(id);
      return m ? flip(p, api, Number(m[1])) : null;
    },
    objects(f) {
      const s = f.state;
      const fields = fieldsOf(s.fm);
      const hot = fields.find((x) => x.name === s.hot || (s.hot === 'imm' && x.cls === 'imm'))?.name ?? '';
      const out: Obj[] = [
        { key: 'hex', kind: 'text', x: 10, y: 4, w: 300, label: `0x${hex8(s.word)}  ·  ${t(FMT_NAME[s.fm])}`, props: { mono: true, size: 'small' }, card: 'hex' },
        { key: 'bits', kind: 'm10-bits', x: 10, y: 26, w: 620, h: 70, props: { word: s.word, fields, hot }, card: 'bits' },
        { key: 'text', kind: 'text', x: 10, y: 118, w: 620, label: s.text, props: { size: 'big', mono: true }, state: 'ok', card: 'text' },
      ];
      if (s.fm === 'B' || s.fm === 'J' || s.fm === 'S' || s.fm === 'I' || s.fm === 'U') out.push({ key: 'imm', kind: 'text', x: 10, y: 146, w: 620, label: t(fmt(bi('непосредственное значение: {v}', 'immediate: {v}'), { v: s.fm === 'U' ? `0x${hex8(immOf(s.word, s.fm))}` : immOf(s.word, s.fm) })), props: { size: 'small', mono: true }, state: 'muted', card: 'bits' });
      return out;
    },
    below(_f, p, api) {
      const inp = h('input', { type: 'text', 'aria-label': t(bi('Команда на языке ассемблера', 'An assembly instruction')), placeholder: 'addi a0, a0, 1', spellcheck: 'false', autocapitalize: 'off' }) as HTMLInputElement;
      const msg = h('span', { class: 'dx-hint', 'aria-live': 'polite' });
      const go = () => {
        const w = encode(inp.value.trim());
        if (typeof w === 'string') { msg.textContent = t(fmt(bi('Ассемблер не принял строку: {e}.', 'The assembler did not accept the line: {e}.'), { e: w })); return; }
        const ex = String(p.ex ?? 'add');
        api.change({ kind: 'param', id: 'w', value: `${ex}:${w}` }, { w: `${ex}:${w}` });
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      const btn = h('button', { type: 'button', class: 'btn', onclick: go }, t(bi('Собрать в биты', 'Assemble into bits')));
      return h('div', { class: 'm10-ask' }, h('label', {}, t(bi('Своя команда:', 'Your own instruction:')), ' ', inp), btn, msg);
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param' || c.id !== 'w') return null;
      const s = next[0].state;
      return fmt(bi('Слово стало 0x{h}, и дизассемблер читает его как {t}.', 'The word is now 0x{h}, and the disassembler reads it as {t}.'), { h: hex8(s.word), t: s.text });
    },
    jump: (c, frames) => (c.kind === 'param' && c.id === 'w' ? frames.length - 1 : 0),
    done: bi('Выберите beq и посмотрите, как разложено смещение. Потом нажмите на бит 31 и посмотрите, как знак меняет смещение.', 'Pick beq and see how the offset is laid out. Then tap bit 31 and see how the sign changes the offset.'),
  };
}
