// Reversible mode: circuits of Toffoli, Fredkin, CNOT and NOT gates only,
// each gate output used exactly once (copying a bit needs a CNOT and a
// constant bit). The check enumerates every input combination (up to 16
// input bits) and tells whether different inputs always give different
// outputs, so that the circuit can be run backwards; it also counts the
// constant inputs (ancilla bits) and the outputs marked as garbage.

import type { Bi } from '../../core/i18n';
import { CycleSim } from './cycle';
import { flatten, findChip, type FlattenOptions } from './flatten';
import { PRIMS } from './primitives';
import { bi } from './sim';
import { LogicError, type CircuitFile, type EngineError } from './types';
import { maskOf } from './values';

export const REVERSIBLE_PALETTE = ['toffoli', 'fredkin', 'cnot', 'not', 'const'];

export interface ReversibleReport {
  /** Every gate is reversible and every wire has one reader. */
  wellFormed: boolean;
  /** Different inputs always give different outputs. */
  injective: boolean;
  /** Injective and as many output bits as input bits. */
  bijective: boolean;
  inputBits: number;
  outputBits: number;
  ancilla: number;
  garbage: number;
  /** Two inputs with the same output, if the map is not injective. */
  collision?: { a: number; b: number; out: number };
  problems: EngineError[];
  message: Bi;
}

export function checkReversible(file: CircuitFile, opts: FlattenOptions = {}, chip = file.main): ReversibleReport {
  const def = findChip(file, chip, opts.library)?.def;
  if (!def) throw new LogicError({ code: 'no-chip', message: bi(`Микросхемы ${chip} нет в файле.`, `Chip ${chip} is not in the file.`) });
  const problems: EngineError[] = [];
  const bad = def.parts.filter((p) => !REVERSIBLE_PALETTE.includes(p.type));
  if (bad.length) {
    problems.push({
      code: 'not-reversible', parts: bad.map((p) => p.id),
      message: bi(
        `Элементы ${bad.map((p) => `${p.id} (${PRIMS[p.type]?.name.ru ?? p.type})`).join(', ')} стирают информацию: по их выходу нельзя восстановить вход. В обратимой схеме разрешены только вентили Тоффоли, Фредкина, CNOT и НЕ.`,
        `Parts ${bad.map((p) => `${p.id} (${PRIMS[p.type]?.name.en ?? p.type})`).join(', ')} erase information: their input cannot be recovered from their output. A reversible circuit allows only Toffoli, Fredkin, CNOT and NOT gates.`,
      ),
    });
  }
  const nl = flatten(file, opts, chip);
  // Fan-out: a net read by more than one gate input or top-level output.
  const readers = new Map<number, string[]>();
  for (const c of nl.cells) c.ports.forEach((p, k) => { if (p.dir === 'in') readers.set(c.nets[k], [...(readers.get(c.nets[k]) ?? []), `${c.path}.${p.name}`]); });
  for (const o of nl.outputs) readers.set(o.net, [...(readers.get(o.net) ?? []), o.name]);
  for (const [net, rs] of readers) {
    if (rs.length > 1) {
      problems.push({
        code: 'fan-out', nets: [nl.nets[net].name],
        message: bi(
          `Провод ${nl.nets[net].name} идёт сразу к ${rs.join(', ')}. Обратимая схема не может размножить бит простым разветвлением: для копии нужен вентиль CNOT и дополнительный бит с нулём.`,
          `Wire ${nl.nets[net].name} goes to ${rs.join(', ')} at once. A reversible circuit cannot copy a bit by splitting a wire: a copy takes a CNOT gate and an extra bit set to 0.`,
        ),
      });
    }
  }
  const inputBits = def.inputs.reduce((a, p) => a + (p.width ?? 1), 0);
  const outputBits = def.outputs.reduce((a, p) => a + (p.width ?? 1), 0);
  const ancilla = def.inputs.filter((p) => p.ancilla !== undefined).reduce((a, p) => a + (p.width ?? 1), 0);
  const garbage = def.outputs.filter((p) => p.garbage).reduce((a, p) => a + (p.width ?? 1), 0);
  let injective = false;
  let collision: ReversibleReport['collision'];
  if (inputBits > 16) {
    problems.push({ code: 'too-wide', message: bi(`У схемы ${inputBits} входных битов; перебор всех входов возможен до 16 битов.`, `The circuit has ${inputBits} input bits; trying every input works up to 16 bits.`) });
  } else {
    const sim = new CycleSim(nl, opts);
    const seen = new Map<string, number>();
    injective = true;
    for (let k = 0; k < 2 ** inputBits; k++) {
      let off = 0;
      for (const p of def.inputs) { const w = p.width ?? 1; sim.set(p.name, Math.floor(k / 2 ** off) & maskOf(w)); off += w; }
      const key = def.outputs.map((p) => { const v = sim.get(p.name); return `${v.v}:${v.d}`; }).join(',');
      const prev = seen.get(key);
      if (prev !== undefined) { injective = false; collision = { a: prev, b: k, out: 0 }; break; }
      seen.set(key, k);
    }
  }
  const wellFormed = problems.filter((p) => p.code !== 'too-wide').length === 0;
  const bijective = injective && inputBits === outputBits;
  const message = !wellFormed
    ? problems[0].message
    : bijective
      ? bi(
          `Схема обратима: каждому из ${2 ** inputBits} входов соответствует свой выход, так что по выходу всегда можно восстановить вход. Вспомогательных битов с постоянным значением: ${ancilla}, битов мусора на выходе: ${garbage}.`,
          `The circuit is reversible: each of the ${2 ** inputBits} inputs gives its own output, so the input can always be recovered from the output. Constant helper bits: ${ancilla}; garbage output bits: ${garbage}.`,
        )
      : injective
        ? bi(`Разные входы дают разные выходы, но выходных битов больше, чем входных, поэтому схема не переставляет значения один к одному.`, `Different inputs give different outputs, but there are more output bits than input bits, so the circuit is not a one-to-one permutation.`)
        : bi(
            `Входы ${collision!.a} и ${collision!.b} дают одинаковый выход, поэтому по выходу нельзя понять, какой из них был. Обратимая схема так не теряет информацию.`,
            `Inputs ${collision!.a} and ${collision!.b} give the same output, so the output does not tell which of them it was. A reversible circuit never loses information like this.`,
          );
  return { wellFormed, injective, bijective, inputBits, outputBits, ancilla, garbage, collision, problems, message };
}
