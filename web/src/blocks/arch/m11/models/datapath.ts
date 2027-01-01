// arch.m11.datapath — «Тракт данных» (lessons arch.datapath-fetch …
// arch.datapath-branches). The processor of the course (cpu.ts, cpuDef with
// the control unit CTRL0, the ALU of module 7 and the register file and the
// immediate generator as their specs) runs a small program in the cycle
// simulator of the logic engine: a loop that adds 1 + 2 + … + n into x5,
// stores the running sum in memory, then loads it back. Every frame is one
// clock period, one instruction. The wires are lit by the control signals
// the control unit gives out for this instruction and labelled with the
// values the engine computed; the blocks the instruction does not use are
// grey. The knob changes n, the number of passes of the loop, so the
// program is assembled anew (one word of it, addi x7, x0, n) and run again.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { circuit } from '../../../../engine/logic/build';
import { courseDisasm } from '../../../../engine/logic/insn-text';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { cpuDef, ctrlOut, ctrlRom, immValue, shell } from '../cpu';
import { ALU32_MODEL, CTRL0, DEMO_PROGRAM, immgenSpec, regfile32Spec } from '../logic-specs';
import type { Engine11 } from '../engine';
import { DATAPATH_META } from '../meta';
import '../m11.css';

export interface DpStep {
  k: number;
  pc: number;
  insn: number;
  text: string;
  sig: Record<string, number>;
  rs1: number; rs2: number; rs1v: number; rs2v: number;
  imm: number;
  alu: number;
  mem: number | null;
  memWrite: number | null;
  rd: number; wd: number;
  next: number;
  regs: number[];
}

/** The program of the model with n passes of the loop: word 2 of DEMO_PROGRAM is addi x7, x0, n. */
export const programFor = (n: number) => DEMO_PROGRAM.map((w, i) => (i === 2 ? ((n << 20) | 0x393) >>> 0 : w));

const ROM = ctrlRom();

/** Runs the course's processor on the program, one step per clock period, until it reaches the jal at the end. */
export function datapathRun(eng: Engine11, n: number): DpStep[] {
  const words = programFor(n);
  const file = circuit('CPU', cpuDef('CTRL0'), CTRL0, shell('ALU32', ALU32_MODEL), shell('REGFILE32', regfile32Spec), shell('IMMGEN', immgenSpec));
  const models: Record<string, unknown> = { ALU32: ALU32_MODEL, REGFILE32: regfile32Spec, IMMGEN: immgenSpec };
  const sim = new eng.CycleSim(eng.flatten(file, { behavioural: (id: string) => models[id] as never }), { clocks: ['clk'] });
  const mem = new Map<number, number>();
  const regs = new Array(32).fill(0);
  const v = (name: string) => sim.get(name).v >>> 0;
  sim.set('rst', 1); sim.set('imem_data', 0x13); sim.set('dmem_rdata', 0); sim.tick(); sim.set('rst', 0);
  const out: DpStep[] = [];
  for (let k = 0; k < 64; k++) {
    const pc = v('imem_addr');
    const insn = words[pc >>> 2] ?? 0x13;
    sim.set('imem_data', insn);
    sim.set('dmem_rdata', mem.get(v('dmem_addr') & ~3) ?? 0);
    sim.set('dmem_rdata', mem.get(v('dmem_addr') & ~3) ?? 0);
    const op = insn & 0x7f, f3 = (insn >>> 12) & 7, b30 = (insn >>> 30) & 1;
    const sig = ctrlOut(ROM, op, f3, b30);
    const rs1 = (insn >>> 15) & 31, rs2 = (insn >>> 20) & 31;
    const isMem = op === 0x03 || op === 0x23;
    const step: DpStep = {
      k: k + 1, pc, insn, text: courseDisasm(insn) ?? '?', sig, rs1, rs2, rs1v: regs[rs1], rs2v: regs[rs2],
      imm: immValue(insn, sig.immsel) >>> 0, alu: v('dmem_addr'),
      mem: isMem ? v('dmem_addr') : null, memWrite: v('dmem_we') ? v('dmem_wdata') : null,
      rd: v('rf_we') ? v('rf_wa') : 0, wd: v('rf_wd'), next: 0, regs: [],
    };
    if (step.memWrite !== null) mem.set(step.alu & ~3, step.memWrite);
    sim.tick();
    if (step.rd) regs[step.rd] = step.wd;
    step.next = v('imem_addr');
    step.regs = regs.slice();
    out.push(step);
    if (op === 0x6f && step.next === pc) break;
  }
  return out;
}

const hex = (x: number, d = 8) => `0x${(x >>> 0).toString(16).toUpperCase().padStart(d, '0')}`;
const sh = (x: number) => `0x${(x >>> 0).toString(16).toUpperCase()}`;

type Kind = 'alu' | 'alui' | 'load' | 'store' | 'branch' | 'jal' | 'jalr' | 'lui' | 'auipc';
export const kindOf = (insn: number): Kind => ({ 0x33: 'alu', 0x13: 'alui', 0x03: 'load', 0x23: 'store', 0x63: 'branch', 0x6f: 'jal', 0x67: 'jalr', 0x37: 'lui', 0x17: 'auipc' } as Record<number, Kind>)[insn & 0x7f] ?? 'alui';

function caption(s: DpStep): Bi {
  const head = fmt(bi('Такт {k}. Команда `{i}` по адресу {pc}: ', 'Clock period {k}. Instruction `{i}` at address {pc}: '), { k: s.k, i: s.text, pc: sh(s.pc) });
  const rd = (s.insn >>> 7) & 31;
  let body: Bi;
  switch (kindOf(s.insn)) {
    case 'alu': body = fmt(bi('регистровый файл выдаёт x{a} = {av} и x{b} = {bv}, АЛУ вычисляет результат {r}, и мультиплексор результата отправляет его в x{d}. Генератор констант и память данных в этом такте не нужны, поэтому они серые.', 'the register file gives out x{a} = {av} and x{b} = {bv}, the ALU computes the result {r}, and the result multiplexer sends it to x{d}. The immediate generator and the data memory are not needed in this clock period, so they are grey.'), { a: s.rs1, av: s.rs1v | 0, b: s.rs2, bv: s.rs2v | 0, r: s.wd | 0, d: rd }); break;
    case 'alui': body = fmt(bi('регистровый файл выдаёт x{a} = {av}, генератор констант собирает из битов команды число {c}, АЛУ вычисляет {r}, и результат уходит в x{d}. Второй порт чтения и память данных не нужны.', 'the register file gives out x{a} = {av}, the immediate generator assembles the number {c} from the bits of the instruction, the ALU computes {r}, and the result goes to x{d}. The second read port and the data memory are not needed.'), { a: s.rs1, av: s.rs1v | 0, c: s.imm | 0, r: s.wd | 0, d: rd }); break;
    case 'store': body = fmt(bi('АЛУ складывает x{a} = {av} и смещение {c} и получает адрес {m}, а регистровый файл отдаёт на вход данных памяти x{b} = {bv}. На фронте такта память записывает это слово. Мультиплексор результата серый, потому что команда ничего не пишет в регистры.', 'the ALU adds x{a} = {av} and the offset {c} and gets address {m}, and the register file gives x{b} = {bv} to the data input of the memory. On the clock edge the memory stores this word. The result multiplexer is grey: the instruction writes nothing to the registers.'), { a: s.rs1, av: s.rs1v | 0, c: s.imm | 0, m: sh(s.alu), b: s.rs2, bv: s.rs2v | 0 }); break;
    case 'load': body = fmt(bi('АЛУ складывает x{a} = {av} и смещение {c}, память данных по адресу {m} отдаёт слово {w}, и мультиплексор результата выбирает память, а не АЛУ. Это самый длинный путь тракта: память команд, регистровый файл, АЛУ, память данных и запись в регистр идут одно за другим.', 'the ALU adds x{a} = {av} and the offset {c}, the data memory gives out word {w} at address {m}, and the result multiplexer chooses the memory, not the ALU. This is the longest path of the datapath: the instruction memory, the register file, the ALU, the data memory and the register write come one after another.'), { a: s.rs1, av: s.rs1v | 0, c: s.imm | 0, m: sh(s.alu), w: s.wd | 0 }); break;
    case 'branch': body = fmt(bi('АЛУ сравнивает x{a} = {av} и x{b} = {bv}, а отдельный сумматор считает адрес перехода {t} из адреса команды и смещения {c}. Условие {ok}, поэтому следующим адресом становится {n}.', 'the ALU compares x{a} = {av} and x{b} = {bv}, while a separate adder computes the branch target {t} from the instruction address and the offset {c}. The condition {ok}, so the next address is {n}.'), { a: s.rs1, av: s.rs1v | 0, b: s.rs2, bv: s.rs2v | 0, t: sh((s.pc + s.imm) >>> 0), c: s.imm | 0, ok: s.next !== s.pc + 4 ? t(bi('выполнено', 'holds')) : t(bi('не выполнено', 'does not hold')), n: sh(s.next) }); break;
    case 'jal': body = fmt(bi('сумматор адреса перехода прибавляет к адресу команды смещение {c}, и процессор переходит на {n}. Эта команда стоит в конце программы и переходит сама на себя, поэтому модель останавливается здесь.', 'the branch-target adder adds the offset {c} to the instruction address, and the processor jumps to {n}. This instruction ends the program and jumps to itself, so the model stops here.'), { c: s.imm | 0, n: sh(s.next) }); break;
    default: body = fmt(bi('результат {r} уходит в x{d}.', 'the result {r} goes to x{d}.'), { r: s.wd | 0, d: rd });
  }
  return { ru: head.ru + body.ru, en: head.en + body.en };
}

/** Which blocks and wires the instruction uses, from its control signals. */
export function activity(s: DpStep) {
  const k = kindOf(s.insn), g = s.sig;
  const usesRs1 = !['lui', 'auipc', 'jal'].includes(k);
  const usesRs2 = ['alu', 'store', 'branch'].includes(k);
  const alu = k !== 'jal';
  const taken = s.next !== ((s.pc + 4) >>> 0);
  return {
    rf: usesRs1 || g.regwrite === 1,
    imm: k !== 'alu',
    dmem: k === 'load' || k === 'store',
    res: g.regwrite === 1,
    addt: k === 'branch' || k === 'jal',
    alu,
    w: {
      pcImem: true, imemCtrl: true, imemRf: usesRs1 || usesRs2 || g.regwrite === 1, imemImm: k !== 'alu',
      qaA: usesRs1 && g.asrc === 0 && alu, pcA: g.asrc === 1 && alu, qbB: usesRs2 && g.bsrc === 0, immB: g.bsrc === 1 && alu,
      aluOut: alu, aluMem: k === 'load' || k === 'store', qbMem: k === 'store',
      aluRes: g.regwrite === 1 && g.result === 0, memRes: g.result === 1 && g.regwrite === 1, pc4Res: g.result === 2 && g.regwrite === 1,
      wb: g.regwrite === 1, pc4: true, pc4Next: !taken, immT: k === 'branch' || k === 'jal', tNext: taken && k !== 'jalr', aluNext: k === 'jalr', next: true,
    },
  };
}

export interface DpState { s: DpStep; n: number }

export function datapathScene(eng: Engine11): Scene<DpState> {
  const runs = new Map<number, DpStep[]>();
  const runFor = (n: number) => { if (!runs.has(n)) runs.set(n, datapathRun(eng, n)); return runs.get(n)!; };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    pc: card(bi('Счётчик команд PC', 'The program counter PC'), bi('Регистр на 32 бита, который хранит адрес текущей команды. На каждом фронте такта он записывает следующий адрес: PC + 4 или адрес перехода.', 'A 32-bit register that holds the address of the current instruction. On every clock edge it stores the next address: PC + 4 or the jump target.'), bi('Регистр из модуля 8.', 'The register of module 8.')),
    imem: card(bi('Память команд', 'The instruction memory'), bi('По адресу из PC она отдаёт слово команды на 32 бита. Процессор в этом тракте только читает её.', 'At the address from PC it gives out the 32-bit instruction word. The processor in this datapath only reads it.'), bi('ПЗУ из модуля 8.', 'The ROM of module 8.')),
    ctrl: card(bi('Блок управления', 'The control unit'), bi('По коду операции, funct3 и биту 30 команды он выдаёт управляющие сигналы: писать ли в регистр, какой формат константы, что подать на входы АЛУ, писать ли в память, что выбрать результатом и куда идти дальше.', 'From the opcode, funct3 and bit 30 of the instruction it gives out the control signals: whether to write a register, which immediate format, what to feed to the ALU inputs, whether to write memory, what to choose as the result and where to go next.'), bi('Урок о блоке управления.', 'The lesson on the control unit.')),
    rf: card(bi('Регистровый файл', 'The register file'), bi('32 регистра по 32 бита, два порта чтения по номерам rs1 и rs2 и один порт записи в rd на фронте такта. Регистр x0 всегда равен нулю.', '32 registers of 32 bits, two read ports by numbers rs1 and rs2 and one write port to rd on the clock edge. Register x0 is always zero.'), bi('Вы соберёте его в первом уроке модуля.', 'You build it in the first lesson of the module.')),
    imm: card(bi('Генератор констант', 'The immediate generator'), bi('Собирает из разбросанных по команде битов константу на 32 бита и расширяет её знаком. Формат (I, S, B, U или J) выбирает блок управления.', 'Assembles a 32-bit constant from the bits scattered over the instruction and extends it with the sign. The format (I, S, B, U or J) is chosen by the control unit.'), bi('Урок об АЛУ в тракте.', 'The lesson on the ALU in the datapath.')),
    alu: card(bi('АЛУ', 'The ALU'), bi('АЛУ из модуля 7: складывает, вычитает, сравнивает, сдвигает и выполняет логические операции над двумя словами по коду операции на 4 бита.', 'The ALU of module 7: it adds, subtracts, compares, shifts and does logic operations on two words by a 4-bit operation code.'), bi('Модуль 7.', 'Module 7.')),
    dmem: card(bi('Память данных', 'The data memory'), bi('Отдельная от памяти команд память: команда загрузки читает из неё слово, команда записи на фронте такта записывает в неё слово.', 'A memory separate from the instruction memory: a load reads a word from it, a store writes a word into it on the clock edge.'), bi('ОЗУ из модуля 8.', 'The RAM of module 8.')),
    res: card(bi('Мультиплексор результата', 'The result multiplexer'), bi('Выбирает, что записать в регистр rd: выход АЛУ, слово из памяти или PC + 4 для команд перехода с возвратом.', 'Chooses what to write to register rd: the ALU output, the word from memory, or PC + 4 for the jump-and-link instructions.'), bi('Сигнал «что пишем в rd».', 'The signal “what goes to rd”.')),
    addt: card(bi('Сумматор адреса перехода', 'The branch-target adder'), bi('Складывает адрес команды и константу из команды перехода. Для jalr адрес считает АЛУ, потому что там он складывается из регистра и константы.', 'Adds the instruction address and the constant of a branch or jal. For jalr the ALU computes the address: there it is a register plus a constant.'), bi('Урок о переходах.', 'The lesson on branches.')),
    add4: card(bi('Сумматор PC + 4', 'The PC + 4 adder'), bi('Каждая команда занимает 4 байта, поэтому следующая по порядку команда лежит по адресу PC + 4.', 'Every instruction takes 4 bytes, so the next instruction in order is at address PC + 4.'), bi('Урок о выборке команд.', 'The lesson on fetching instructions.')),
    bits: card(bi('Команда в битах', 'The instruction in bits'), bi('Поля команды разведены проводами: номера регистров идут в регистровый файл, биты константы — в генератор констант, код операции, funct3 и funct7 — в блок управления.', 'The fields of the instruction are split by wires: the register numbers go to the register file, the constant bits to the immediate generator, the opcode, funct3 and funct7 to the control unit.'), bi('Форматы команд из модуля 9.', 'The instruction formats of module 9.')),
    regs: card(bi('Регистры программы', 'The registers of the program'), bi('x5 копит сумму, x6 — следующее слагаемое, x7 — число повторений цикла, x8 — слово, которое программа прочитала из памяти в конце.', 'x5 accumulates the sum, x6 holds the next term, x7 the number of passes of the loop, x8 the word the program reads back from memory at the end.'), bi('Программа модели.', 'The program of the model.')),
  };
  const run = (p: Params): Frame<DpState>[] => {
    const n = Number(p.n ?? 3);
    return runFor(n).map((s) => ({ id: `c${s.k}`, caption: caption(s), focus: ({ alu: 'alu', alui: 'imm', load: 'dmem', store: 'dmem', branch: 'addt', jal: 'addt', jalr: 'alu', lui: 'imm', auipc: 'imm' } as const)[kindOf(s.insn)], state: { s, n } }));
  };
  return {
    ...DATAPATH_META,
    legend: [{ cls: 'm11-leg-on', text: bi('по проводу идут данные этой команды', 'the wire carries data of this instruction') }, { cls: 'm11-leg-off', text: bi('блок или провод не нужен команде', 'the block or wire is not needed by the instruction') }],
    knobs: [{ id: 'n', label: bi('Сколько раз пройти цикл (x7)', 'How many passes of the loop (x7)'), kind: 'range', default: 3, min: 1, max: 6, step: 1 }],
    asks: [{
      id: 'cycles',
      prompt: bi('Цикл программы — четыре команды: add, sw, addi и bge. Перед ним стоят три команды, после него lw и jal. За сколько тактов процессор дойдёт до jal, считая и её, если цикл пройдёт 5 раз?', 'The loop of the program is four instructions: add, sw, addi and bge. Three instructions come before it, lw and jal after it. In how many clock periods does the processor reach jal, counting it, if the loop runs 5 times?'),
      options: [{ id: '21', text: bi('21', '21') }, { id: '25', text: bi('25', '25') }, { id: '30', text: bi('30', '30') }],
      trigger: (c) => c.kind === 'param' && c.id === 'n' && c.value === 5,
      resolve: (f) => String(f.length),
      why: bi('Однотактный процессор выполняет одну команду за такт: 3 команды до цикла, 5 × 4 = 20 в цикле и ещё lw и jal, всего 25 тактов. Это и есть один такт на команду, CPI = 1.', 'A single-cycle processor runs one instruction per clock period: 3 instructions before the loop, 5 × 4 = 20 in the loop, then lw and jal, 25 clock periods in all. This is one clock period per instruction, CPI = 1.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-n',
    firstTouchLabel: bi('Измените число повторений', 'Change the number of passes'),
    scrollOnPhone: true,
    size: () => ({ w: 840, h: 560 }),
    run,
    objects(f) {
      const { s } = f.state;
      const a = activity(s);
      const out: Obj[] = [];
      const blk = (key: string, x: number, y: number, w: number, h: number, label: string, sub: string, on: boolean, fam = 'cp') =>
        out.push({ key, kind: 'box', x, y, w, h, label, sub, props: { fam }, state: on ? undefined : 'off', card: key });
      const L = (key: string, pts: [number, number][], on: boolean, value?: string, at = 0.5, card = 'bits') => {
        for (let i = 0; i + 1 < pts.length; i++) out.push({ key: `${key}-${i}`, kind: 'line', props: { pa: pts[i], pb: pts[i + 1], head: i === pts.length - 2 }, state: on ? 'm11on' : 'm11off', card });
        if (on && value !== undefined) {
          const i = Math.min(pts.length - 2, Math.floor(at * (pts.length - 1)));
          const [p0, p1] = [pts[i], pts[i + 1]];
          out.push({ key: `${key}-v`, kind: 'text', x: (p0[0] + p1[0]) / 2 - 34, y: (p0[1] + p1[1]) / 2 - 14, w: 90, label: value, props: { size: 'small', mono: true }, state: 'ok', card });
        }
      };
      const tr = (b: Bi) => t(b);
      blk('pc', 14, 200, 64, 56, 'PC', sh(s.pc), true, 'store');
      blk('imem', 104, 180, 116, 96, tr(bi('память команд', 'instr. memory')), hex(s.insn), true, 'store');
      blk('ctrl', 290, 14, 150, 62, tr(bi('блок управления', 'control unit')), `wr=${s.sig.regwrite} mw=${s.sig.memwrite} res=${s.sig.result}`, true, 'node');
      blk('rf', 290, 150, 120, 110, tr(bi('регистры', 'registers')), a.w.qbB || a.w.qbMem ? `x${s.rs1}, x${s.rs2}` : a.w.qaA ? `x${s.rs1}` : '', a.rf, 'store');
      blk('imm', 290, 290, 120, 52, tr(bi('константа', 'immediate')), a.imm ? String(s.imm | 0) : '', a.imm, 'obj');
      blk('alu', 480, 170, 90, 96, tr(bi('АЛУ', 'ALU')), a.alu ? sh(s.alu) : '', a.alu);
      blk('dmem', 600, 170, 96, 96, tr(bi('память данных', 'data memory')), a.dmem ? (s.memWrite !== null ? tr(bi('запись', 'write')) : tr(bi('чтение', 'read'))) : '', a.dmem, 'store');
      blk('res', 716, 170, 96, 96, tr(bi('результат', 'result')), a.res ? ['ALU', 'MEM', 'PC+4'][s.sig.result] ?? '' : '', a.res, 'neutral');
      blk('add4', 110, 330, 100, 44, 'PC + 4', sh(s.pc + 4), true, 'neutral');
      blk('addt', 480, 330, 110, 44, tr(bi('PC + смещение', 'PC + offset')), a.addt ? sh(s.pc + s.imm) : '', a.addt, 'neutral');
      const w = a.w;
      L('pcImem', [[78, 228], [104, 228]], w.pcImem, undefined, 0.5, 'pc');
      L('imemCtrl', [[220, 200], [250, 200], [250, 45], [290, 45]], w.imemCtrl, undefined, 0.5, 'ctrl');
      L('imemRf', [[220, 215], [290, 215]], w.imemRf);
      L('imemImm', [[220, 260], [250, 260], [250, 316], [290, 316]], w.imemImm);
      L('qaA', [[410, 185], [480, 185]], w.qaA, String(s.rs1v | 0), 0.5, 'rf');
      L('qbB', [[410, 235], [445, 235], [445, 250], [480, 250]], w.qbB, String(s.rs2v | 0), 0.2, 'rf');
      L('immB', [[410, 316], [455, 316], [455, 255], [480, 255]], w.immB, String(s.imm | 0), 0.2, 'imm');
      L('pcA', [[46, 200], [46, 140], [460, 140], [460, 180], [480, 180]], w.pcA, sh(s.pc), 0.4, 'pc');
      L('aluMem', [[570, 200], [600, 200]], w.aluMem, undefined, 0.5, 'alu');
      L('qbMem', [[445, 250], [445, 160], [590, 160], [590, 240], [600, 240]], w.qbMem, String(s.rs2v | 0), 0.4, 'dmem');
      L('aluRes', [[570, 190], [585, 190], [585, 150], [730, 150], [730, 170]], w.aluRes, sh(s.alu), 0.5, 'res');
      L('memRes', [[696, 220], [716, 220]], w.memRes, undefined, 0.5, 'res');
      L('pc4Res', [[210, 352], [230, 352], [230, 396], [750, 396], [750, 266]], w.pc4Res, sh(s.pc + 4), 0.5, 'res');
      L('wb', [[812, 218], [822, 218], [822, 420], [350, 420], [350, 260]], w.wb, a.res ? `x${s.rd} ← ${s.wd | 0}` : undefined, 0.5, 'res');
      L('immT', [[410, 330], [480, 350]], w.immT, undefined, 0.5, 'addt');
      L('tNext', [[590, 352], [610, 352], [610, 446], [30, 446], [30, 256]], w.tNext, sh(s.next), 0.6, 'addt');
      L('pc4Next', [[160, 374], [160, 440], [30, 440], [30, 256]], w.pc4Next, undefined, 0.5, 'add4');
      L('aluNext', [[525, 266], [525, 300], [600, 300], [600, 440]], w.aluNext, undefined, 0.5, 'alu');
      // The instruction in bits, split into its fields.
      const b = (s.insn >>> 0).toString(2).padStart(32, '0');
      const k = kindOf(s.insn);
      const seg = k === 'alu' ? [7, 5, 5, 3, 5, 7] : k === 'lui' || k === 'auipc' || k === 'jal' ? [20, 5, 7] : k === 'store' || k === 'branch' ? [7, 5, 5, 3, 5, 7] : [12, 5, 3, 5, 7];
      const names = k === 'alu' ? ['funct7', 'rs2', 'rs1', 'funct3', 'rd', 'opcode'] : k === 'lui' || k === 'auipc' || k === 'jal' ? ['imm', 'rd', 'opcode'] : k === 'store' || k === 'branch' ? ['imm', 'rs2', 'rs1', 'funct3', 'imm', 'opcode'] : ['imm', 'rs1', 'funct3', 'rd', 'opcode'];
      let x = 14, at = 0;
      out.push({ key: 'insn', kind: 'text', x: 14, y: 462, w: 770, label: `${sh(s.pc)}  ${s.text}`, props: { mono: true }, card: 'bits' });
      seg.forEach((n, i) => {
        const wpx = n * 18;
        out.push({ key: `f${i}`, kind: 'box', x, y: 486, w: wpx - 2, h: 44, label: b.slice(at, at + n), sub: names[i], props: { fam: names[i].startsWith('rs') || names[i] === 'rd' ? 'store' : names[i] === 'imm' ? 'obj' : 'node' }, card: 'bits' });
        x += wpx; at += n;
      });
      out.push({ key: 'regs', kind: 'text', x: 14, y: 538, w: 770, label: `x5 = ${s.regs[5] | 0}   x6 = ${s.regs[6] | 0}   x7 = ${s.regs[7] | 0}   x8 = ${s.regs[8] | 0}`, props: { size: 'small', mono: true }, card: 'regs' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      return fmt(bi('Программа пересобрана с x7 = {n}: движок прогнал процессор ещё раз, и до jal в конце он дошёл за {k} тактов.', 'The program was rebuilt with x7 = {n}: the engine ran the processor again, and it reached the jal at the end in {k} clock periods.'), { n: next[0].state.n, k: next.length });
    },
    jump: () => 0,
    done: bi('Пройдите программу по тактам и сравните команды: у add серые генератор констант и память данных, у sw серый мультиплексор результата, а у lw заняты все блоки подряд. Потом поменяйте число повторений и посмотрите, что программе нужен ровно один такт на каждую выполненную команду.', 'Step through the program and compare the instructions: for add the immediate generator and the data memory are grey, for sw the result multiplexer is grey, and lw uses every block in a row. Then change the number of passes and see that the program needs exactly one clock period for every instruction it executes.'),
  };
}
