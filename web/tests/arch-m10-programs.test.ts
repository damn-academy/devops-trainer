// The program tasks of module 10 on rvlab: every working solution passes its
// 20 hidden cases, the worked examples run through their harness, a function
// that returns fixed answers fails, and each typical mistake gets its own
// sentence (a register s not restored, sp not put back, no recursion).

import { describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { PROGRAMS } from '../src/blocks/arch/m10/programs';
import { checkFn, fnCases, runFnCase } from '../src/engine/rvlab/ui/lib';

describe('the program tasks of module 10', () => {
  for (const [key, p] of Object.entries(PROGRAMS)) {
    it(`${key}: the solution passes 20 hidden cases on two seeds`, () => {
      for (const seed of ['learner-a', 'learner-b']) {
        const r = checkFn(p.task, p.solution, seed);
        expect(r.errors, key).toEqual([]);
        expect(r.total).toBe(20);
        expect(r.first?.why ? t(r.first.why) : '', key).toBe('');
        expect(r.pass, key).toBe(true);
      }
    }, 60_000);

    it(`${key}: the example runs through its harness and a hard-coded answer fails`, () => {
      if (p.demo && p.demoFn) {
        const demoTask = { ...p.task, ...p.demoFn };
        const r = runFnCase(demoTask, t(typeof p.demo === 'string' ? { ru: p.demo, en: p.demo } : p.demo), fnCases(p.task, 's')[0]);
        expect(r.errors).toEqual([]);
        expect(r.uart.length).toBeGreaterThan(0);
      }
      const first = fnCases(p.task, 's')[0];
      const cheat = p.task.print === 'str' ? `${p.task.fn}:\n    ret` : `${p.task.fn}:\n    li a0, ${first.result ?? 0}\n    ret`;
      expect(checkFn(p.task, cheat, 's').pass, key).toBe(false);
    }, 60_000);
  }

  it('names the register a function did not restore, the stack pointer left moved, and a factorial without recursion', () => {
    const spoil = PROGRAMS.max.solution.replace('max:\n', 'max:\n    li   s3, 1\n');
    expect(t(checkFn(PROGRAMS.max.task, spoil, 's').first!.why!)).toMatch(/изменила регистр s3/);
    const sp = PROGRAMS.max.solution.replace('max:\n', 'max:\n    addi sp, sp, -16\n');
    expect(t(checkFn(PROGRAMS.max.task, sp, 's').first!.why!)).toMatch(/указатель sp/);
    const loop = `fact:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   s0, 8(sp)
    sw   s1, 4(sp)
    mv   s0, a0
    li   s1, 1
fl:
    li   t0, 2
    blt  s0, t0, fe
    mv   a0, s1
    mv   a1, s0
    call mul
    mv   s1, a0
    addi s0, s0, -1
    j    fl
fe:
    mv   a0, s1
    lw   s1, 4(sp)
    lw   s0, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16
    ret`;
    expect(t(checkFn(PROGRAMS.fact.task, loop, 's').first!.why!)).toMatch(/не вызывала сама себя/);
    const wrong = PROGRAMS.max.solution.replace('ble  t3, t0', 'bleu t3, t0');
    expect(t(checkFn(PROGRAMS.max.task, wrong, 's').first!.why!)).toMatch(/^На входе \[3, 9, -2, 7\] функция вернула в a0 число -2, а правильный ответ, наибольший элемент, равен 9\.$/);
  }, 60_000);
});
