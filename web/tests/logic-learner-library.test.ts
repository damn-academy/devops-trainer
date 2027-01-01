// The learner's chip library (engine/logic library.ts, storage.ts): a chip
// that passes a spec with `library` is saved under its library name and runs
// as a part in a later circuit, as its model while its structure is the one
// that passed, and from its gates after any change.

import { describe, expect, it } from 'vitest';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { checkChip, type ChipSpec } from '../src/engine/logic/spec';
import { behaviouralResolver, isVerified, libraryFile, mergeLibrary, promote } from '../src/engine/logic/library';
import { libraryNames, loadLibrary, saveLibraryChip } from '../src/engine/logic/storage';
import { localPort, LogicClient, registerSpecs } from '../src/engine/logic/worker';
import { bi } from '../src/engine/logic/sim';

const notSpec: ChipSpec = {
  id: 'test.lib.not', name: bi('НЕ из НЕ-И', 'NOT from NAND'), inputs: [{ name: 'a' }], outputs: [{ name: 'y' }],
  comb: (i, o) => { o[0] = i[0] ^ 1; }, constraints: { palette: ['nand'] }, library: { chip: 'NOT', label: bi('НЕ', 'NOT') },
};
const andSpec: ChipSpec = {
  id: 'test.lib.and', name: bi('И из НЕ-И', 'AND from NAND'), inputs: [{ name: 'a' }, { name: 'b' }], outputs: [{ name: 'y' }],
  comb: (i, o) => { o[0] = i[0] & i[1]; }, constraints: { palette: ['nand'] },
};

const notFile = () => circuit('not-task', chipDef('not-task', ['a'], ['y'], [part('n1', 'nand')], 'a n1.a; a n1.b; n1.y y'));
const andFile = () => circuit('and-task', chipDef('and-task', ['a', 'b'], ['y'], [part('n1', 'nand'), part('i1', 'chip:NOT')], 'a n1.a; b n1.b; n1.y i1.a; i1.y y'));

describe('the learner\'s chip library', () => {
  it('saves a passed chip under its library name and offers it to a later circuit', async () => {
    const f = notFile();
    const specs = new Map([[notSpec.id, notSpec], ['NOT', { ...notSpec, id: 'NOT' }]]);
    expect(promote(f, 'not-task', notSpec, specs).pass).toBe(true);
    const lib = libraryFile(f, 'not-task', 'NOT', bi('НЕ', 'NOT'));
    expect(lib.main).toBe('NOT');
    expect(isVerified(lib, 'NOT')).toBe(true);

    await saveLibraryChip('test-course', lib);
    await saveLibraryChip('test-course', lib);
    expect(await libraryNames('test-course')).toEqual(['NOT']);
    const merged = mergeLibrary(andFile(), await loadLibrary('test-course'));
    expect(isVerified(merged, 'NOT')).toBe(true);

    // A library chip is a part only where the palette names it.
    const strict = checkChip(merged, 'and-task', andSpec, { behavioural: behaviouralResolver(merged, specs) });
    expect(strict.violations[0]?.message.ru).toMatch(/нельзя использовать i1 \(микросхему NOT\)/);
    const r = checkChip(merged, 'and-task', { ...andSpec, constraints: { palette: ['nand', 'chip:NOT'] } }, { behavioural: behaviouralResolver(merged, specs) });
    expect(r.pass, JSON.stringify([r.error, r.violations, r.mismatch])).toBe(true);
    // A chip that was changed after it passed loses its mark and runs from its gates.
    const broken = structuredClone(merged);
    broken.chips.find((c) => c.id === 'NOT')!.wires = [['a', 'n1.a'], ['a', 'n1.b']];
    expect(isVerified(mergeLibrary(broken, []), 'NOT')).toBe(false);
  });

  it('a rebuilt chip replaces the copy another library file carries', () => {
    const f = notFile();
    const specs = new Map([[notSpec.id, notSpec]]);
    promote(f, 'not-task', notSpec, specs);
    const a = libraryFile(f, 'not-task', 'NOT');
    const b = structuredClone(a); b.main = 'OTHER'; b.chips[0].id = 'OTHER';
    b.chips.push({ ...structuredClone(a.chips[0]), parts: [part('n1', 'nand'), part('n2', 'nand')] });
    const m = mergeLibrary(andFile(), [b, a]);
    expect(m.chips.find((c) => c.id === 'NOT')!.parts).toHaveLength(1);
  });

  it('the worker knows a library spec under its library name', async () => {
    registerSpecs([notSpec]);
    const c = new LogicClient(localPort());
    const lib = libraryFile((() => { const f = notFile(); promote(f, 'not-task', notSpec, new Map([[notSpec.id, notSpec]])); return f; })(), 'not-task', 'NOT');
    const r = await c.call({ type: 'check', file: lib, chip: 'NOT', spec: 'NOT' } as Parameters<LogicClient['call']>[0]);
    expect(r.ok && (r.result as { pass: boolean }).pass).toBe(true);
  });
});

describe('the fan-in limit', () => {
  it('rejects a gate with more inputs than the task allows and names it', () => {
    const spec: ChipSpec = { id: 'test.and3', inputs: [{ name: 'a' }, { name: 'b' }, { name: 'c' }], outputs: [{ name: 'y' }], comb: (i, o) => { o[0] = i[0] & i[1] & i[2]; }, constraints: { maxFanIn: 2 } };
    const wide = circuit('t', chipDef('t', ['a', 'b', 'c'], ['y'], [part('g1', 'and', { inputs: 3 })], 'a g1.a; b g1.b; c g1.c; g1.y y'));
    const r = checkChip(wide, 't', spec);
    expect(r.pass).toBe(false);
    expect(r.violations[0].message.ru).toBe('У вентиля g1 3 входа, а по условию у вентиля может быть не больше 2.');
    const two = circuit('t', chipDef('t', ['a', 'b', 'c'], ['y'], [part('g1', 'and'), part('g2', 'and')], 'a g1.a; b g1.b; g1.y g2.a; c g2.b; g2.y y'));
    expect(checkChip(two, 't', spec).pass).toBe(true);
  });
});
