// @vitest-environment jsdom
// Module 8 of the origami course (package P4): the polyhedra data, the
// colouring rules the models and tasks rely on, the lessons' structure, the
// exam, the live model in a DOM, and the Russian text rules. The fold test of
// the models and units runs in tests/origami-models.test.ts (package P0).

import { describe, expect, it } from 'vitest';
import { lintExam } from '../src/engine/quiz/exam';
import { colourGroups, faceEdgeGroups, faceNeighbourGroups, minColours } from '../src/blocks/origami/m08/colouring';
import { M08_CONCEPTS } from '../src/blocks/origami/m08/concepts';
import { EXAM_M08 } from '../src/blocks/origami/m08/exam';
import { FINAL, FINAL_QUIZ } from '../src/blocks/origami/m08/final';
import { counts, cubeCompound, dihedralSet, edges, len, MENGER_1_CELLS, POLY, sub } from '../src/blocks/origami/m08/geometry';
import { L1, L1_QUIZ } from '../src/blocks/origami/m08/l1-platonic';
import { L2, L2_QUIZ } from '../src/blocks/origami/m08/l2-euler';
import { L3, L3_QUIZ } from '../src/blocks/origami/m08/l3-business-card';
import { L4, L4_QUIZ } from '../src/blocks/origami/m08/l4-three-colouring';
import { L5, L5_QUIZ } from '../src/blocks/origami/m08/l5-stellation';
import { M08_LABS } from '../src/blocks/origami/m08/labs';
import { mountSolids, type SolidKey } from '../src/blocks/origami/m08/solids/widget';
import type { Lesson } from '../src/core/types';

const THEORY = [L1, L2, L3, L4, L5];
const LESSONS: Lesson[] = [...THEORY, ...M08_LABS, FINAL];
const BANK = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ];

describe('origami m08: polyhedra', () => {
  const expected: Record<string, [number, number, number]> = {
    tetrahedron: [4, 6, 4],
    cube: [8, 12, 6],
    octahedron: [6, 12, 8],
    dodecahedron: [20, 30, 12],
    icosahedron: [12, 30, 20],
    cuboctahedron: [12, 24, 14],
    icosidodecahedron: [30, 60, 32],
    truncatedTetrahedron: [12, 18, 8],
    truncatedOctahedron: [24, 36, 14],
    truncatedIcosahedron: [60, 90, 32],
    rhombicuboctahedron: [24, 48, 26],
    triangularBipyramid: [5, 9, 6],
    pentagonalBipyramid: [7, 15, 10],
    snubDisphenoid: [8, 18, 12],
    triaugmentedPrism: [9, 21, 14],
    gyroelongatedBipyramid: [10, 24, 16],
    pentakisDodecahedron: [32, 90, 60],
    stellaOctangula: [14, 36, 24],
    smallStellatedDodecahedron: [32, 90, 60],
    hexagonalPrism: [12, 18, 8],
  };
  for (const [name, [V, E, F]] of Object.entries(expected)) {
    it(`${name} has V=${V}, E=${E}, F=${F}, unit edges and Euler characteristic 2`, () => {
      const p = POLY[name as keyof typeof POLY]();
      expect(counts(p)).toEqual({ V, E, F });
      expect(V - E + F).toBe(2);
      const lengths = edges(p).map(([a, b]) => len(sub(p.vertices[a], p.vertices[b])));
      expect(Math.min(...lengths)).toBeCloseTo(1, 6);
      // Only the small stellated dodecahedron has two edge lengths (1 and the golden ratio).
      if (name !== 'smallStellatedDodecahedron') expect(Math.max(...lengths)).toBeCloseTo(1, 6);
    });
  }

  it('the eight convex deltahedra are built of equilateral triangles only', () => {
    for (const k of ['tetrahedron', 'triangularBipyramid', 'octahedron', 'pentagonalBipyramid', 'snubDisphenoid', 'triaugmentedPrism', 'gyroelongatedBipyramid', 'icosahedron'] as const)
      expect(POLY[k]().faces.every((f) => f.length === 3)).toBe(true);
  });

  it('the dihedral angles of the Platonic solids match the published values', () => {
    expect(dihedralSet(POLY.tetrahedron())).toEqual([70.53]);
    expect(dihedralSet(POLY.cube())).toEqual([90]);
    expect(dihedralSet(POLY.octahedron())).toEqual([109.47]);
    expect(dihedralSet(POLY.dodecahedron())).toEqual([116.57]);
    expect(dihedralSet(POLY.icosahedron())).toEqual([138.19]);
  });

  it('the 90-unit ball base is not convex: it dips along the dodecahedron edges', () => {
    expect(Math.max(...dihedralSet(POLY.pentakisDodecahedron()))).toBeGreaterThan(180);
  });

  it('the level-1 Menger sponge has 20 cubes, 72 outer faces and Euler characteristic −8 (genus 5)', () => {
    expect(MENGER_1_CELLS).toHaveLength(20);
    const m = cubeCompound('m', MENGER_1_CELLS);
    const c = counts(m);
    expect(c.F).toBe(72);
    expect(c.V - c.E + c.F).toBe(-8);
  });
});

describe('origami m08: colouring rules', () => {
  it('Sonobe octahedron, icosahedron and every deltahedron take three colours, not two', () => {
    for (const k of ['tetrahedron', 'octahedron', 'icosahedron', 'triangularBipyramid', 'pentagonalBipyramid', 'snubDisphenoid', 'triaugmentedPrism', 'gyroelongatedBipyramid', 'pentakisDodecahedron'] as const) {
      const p = POLY[k]();
      expect(minColours(edges(p).length, faceEdgeGroups(p)), k).toBe(3);
    }
  });

  it('a three-colouring of the Sonobe icosahedron has ten units of each colour', () => {
    const p = POLY.icosahedron();
    const col = colourGroups(edges(p).length, faceEdgeGroups(p), 3)!;
    for (const c of [0, 1, 2]) expect(col.filter((x) => x === c)).toHaveLength(10);
  });

  it('face colourings need the numbers of colours the lessons and models state', () => {
    const want: [keyof typeof POLY, number][] = [
      ['tetrahedron', 4], ['cube', 3], ['octahedron', 2], ['dodecahedron', 4], ['icosahedron', 3],
      ['cuboctahedron', 2], ['icosidodecahedron', 2], ['truncatedTetrahedron', 4], ['truncatedOctahedron', 3],
      ['truncatedIcosahedron', 4], ['rhombicuboctahedron', 2], ['stellaOctangula', 3], ['hexagonalPrism', 3],
    ];
    for (const [k, n] of want) {
      const p = POLY[k]();
      expect(minColours(p.faces.length, faceNeighbourGroups(p)), k).toBe(n);
    }
  });
});

describe('origami m08: lessons', () => {
  it('lesson ids, section ids and quiz references are consistent', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const bank = new Set(BANK.map((q) => q.id));
    expect(bank.size).toBe(BANK.length);
    for (const l of LESSONS) {
      const sids = l.sections.map((s) => s.id);
      expect(new Set(sids).size, l.id).toBe(sids.length);
      for (const s of l.sections) if (s.kind === 'quiz') for (const it of s.items) expect(bank.has(it as string), `${l.id}: ${String(it)}`).toBe(true);
      expect(l.sources.en.length, l.id).toBeGreaterThan(0);
      expect(l.sources.ru.length, l.id).toBeGreaterThan(0);
      for (const s of [...l.sources.en, ...l.sources.ru]) expect(s?.url, l.id).toMatch(/^https:\/\//);
    }
  });

  it('theory lessons last 15–40 minutes and start with a hook', () => {
    for (const l of THEORY) {
      expect(l.minutes).toBeGreaterThanOrEqual(15);
      expect(l.minutes).toBeLessThanOrEqual(40);
      expect(l.sections[0].step).toBe('hook');
    }
  });

  it('every concept of module 8 is introduced by exactly one lesson, and that lesson is its introducedIn', () => {
    for (const c of M08_CONCEPTS) {
      const by = LESSONS.filter((l) => l.introduces.includes(c.id));
      expect(by.map((l) => l.id), c.id).toEqual([c.introducedIn]);
    }
  });

  it('a lesson uses only concepts introduced before it in the module or in earlier modules', () => {
    const own = new Map(M08_CONCEPTS.map((c) => [c.id, LESSONS.findIndex((l) => l.id === c.introducedIn)]));
    LESSONS.forEach((l, i) => {
      for (const u of l.uses) if (own.has(u)) expect(own.get(u)!, `${l.id} uses ${u}`).toBeLessThan(i);
    });
  });

  it('every widget portion that explains a live model has a how-to panel right before it', () => {
    for (const l of THEORY)
      l.sections.forEach((s, i) => {
        if (s.kind === 'widget' && s.widget === 'origami.m08.solids') {
          const prev = l.sections[i - 1];
          expect(prev.kind === 'text' && prev.role === 'howto', `${l.id}/${s.id}`).toBe(true);
        }
      });
  });

  it('the module quiz has 4–6 items of at least two kinds', () => {
    expect(FINAL_QUIZ.length).toBeGreaterThanOrEqual(4);
    expect(FINAL_QUIZ.length).toBeLessThanOrEqual(6);
    expect(new Set(FINAL_QUIZ.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('every wrong option explains why it is wrong', () => {
    for (const q of [...BANK, ...EXAM_M08.tasks.flatMap((t) => (t.kind === 'quiz' ? [t.item] : []))])
      if (q.kind === 'mcq') for (const o of q.options) if (!o.correct) expect(o.why, `${q.id}/${o.id}`).toBeTruthy();
  });
});

describe('origami m08: exam', () => {
  it('passes lintExam', () => {
    expect(lintExam(EXAM_M08)).toEqual([]);
  });
  it('the Euler task is critical in every variant', () => {
    expect(EXAM_M08.tasks.filter((t) => t.pool === 'euler').every((t) => t.critical)).toBe(true);
  });
});

describe('origami m08: Russian text', () => {
  const ru: string[] = [];
  const walk = (x: unknown): void => {
    if (!x || typeof x !== 'object') return;
    if ('ru' in (x as Record<string, unknown>) && typeof (x as { ru: unknown }).ru === 'string') ru.push((x as { ru: string }).ru);
    for (const v of Object.values(x as Record<string, unknown>)) walk(v);
  };
  walk(LESSONS);
  walk(BANK);
  walk(EXAM_M08);
  walk(M08_CONCEPTS);

  it('has no banned words', () => {
    for (const s of ru) {
      expect(s, s).not.toMatch(/молча/i);
      expect(s, s).not.toMatch(/\bпротив\b/i);
      expect(s, s).not.toMatch(/(^|[^А-Яа-яё])(является|осуществля|данный|посредством|буквально|по сути|по-настоящему)/i);
    }
  });

  it('uses «ёлочки» and keeps numbers with their units and thousands together', () => {
    for (const s of ru) {
      expect(s, s).not.toMatch(/"/);
      expect(s, s).not.toMatch(/\d (миллиметр|сантиметр|минут|процент|визит|модул)/);
      expect(s, s).not.toMatch(/\d \d{3}\b/);
    }
  });
});

describe('origami m08: live model', () => {
  const ctx = () => {
    const events: unknown[] = [];
    let completed = 0;
    return { events, get completed() { return completed; }, c: { level: 'beginner' as const, complete: () => void completed++, record: (e: unknown) => void events.push(e), openDoc: () => {} } };
  };

  for (const mode of ['count', 'table', 'dual', 'stellate', 'colour'] as const)
    it(`mounts in ${mode} mode, describes itself and disposes`, () => {
      const el = document.createElement('div');
      const solids: SolidKey[] = mode === 'table' ? ['cube', 'menger1'] : ['octahedron', 'icosahedron'];
      const k = ctx();
      const m = mountSolids(el, { mode, solids, rule: 'units-round-face', colours: 3 }, k.c as never);
      expect(el.querySelector('canvas')).toBeTruthy();
      expect(m.describe?.()).toMatch(/V=6, E=12, F=8|V=8, E=12, F=6/);
      m.dispose();
      expect(el.childElementCount).toBe(0);
    });

  it('table mode completes after the learner has looked at several solids', () => {
    const el = document.createElement('div');
    const k = ctx();
    mountSolids(el, { mode: 'table', solids: ['cube', 'tetrahedron', 'menger1'] }, k.c as never);
    const sel = el.querySelector('select')!;
    for (const v of ['tetrahedron', 'menger1']) {
      sel.value = v;
      sel.dispatchEvent(new Event('change'));
    }
    expect(k.completed).toBe(1);
    expect(el.textContent).toContain('−8');
  });
});
