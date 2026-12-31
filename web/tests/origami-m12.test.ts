// Module 12 of the origami course: every crease-pattern task is proven with
// the independent solver of origami-cp-solver.ts. Acceptance of package P9:
// each task is solved by its reference, the untouched pattern does not
// count, other valid solutions count too, and «find» answers are exactly
// the creases or vertices that repair the pattern.

import { describe, expect, it } from 'vitest';
import { rayToSquare, type Assign, type CpDef, type CpTaskDef } from '../src/blocks/origami/m12/cp-types';
import { M12_CP_TASKS } from '../src/blocks/origami/m12/tasks';
import { badVertices, crossings, kawasaki, sectorsOf, solutions, vertexByCrimps, vertexByLayers, vertexStars } from './origami-cp-solver';

const asOf = (cp: CpDef): Assign[] => cp.creases.map((c) => c[2]);
const flip = (a: Assign): Assign => (a === 'M' ? 'V' : 'M');

function addCreases(cp: CpDef, v: number, degs: number[]): CpDef {
  const vertices = [...cp.vertices];
  const creases = [...cp.creases];
  for (const d of degs) {
    vertices.push(rayToSquare(cp.vertices[v], d));
    creases.push([v, vertices.length - 1, 'U']);
  }
  return { ...cp, vertices, creases };
}

/** Directions on the snap grid in which one added crease lets the vertex fold under some assignment. */
function completions(task: Extract<CpTaskDef, { kind: 'complete' }>): number[] {
  const star = vertexStars(task.cp).find((s) => s.v === task.vertex);
  const existing = star ? star.creases.map((c) => c.deg) : [];
  const out: number[] = [];
  for (let d = 0; d < 360; d += task.snapDeg) {
    if (existing.some((e) => Math.abs(e - d) < 1e-6)) continue;
    const cp = addCreases(task.cp, task.vertex, [d]);
    if (solutions(cp, 1).length) out.push(d);
  }
  return out;
}

describe('module 12 task bank', () => {
  it('has at least 40 tasks with unique ids and both languages', () => {
    expect(M12_CP_TASKS.length).toBeGreaterThanOrEqual(40);
    const ids = M12_CP_TASKS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of M12_CP_TASKS) {
      for (const f of [t.title, t.prompt, t.explain]) {
        expect(f.ru.trim(), t.id).not.toBe('');
        expect(f.en.trim(), t.id).not.toBe('');
      }
    }
  });

  it('draws no crease across another away from a vertex', () => {
    for (const t of M12_CP_TASKS) expect(crossings(t.cp), t.id).toEqual([]);
  });
});

describe('the single-vertex solvers agree', () => {
  it('on random vertices of degree 4 and 6', () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let agreed = 0;
    let flat = 0;
    for (let n = 0; n < 1500; n++) {
      const deg = rnd() < 0.5 ? 4 : 6;
      // Random angles on a 10° grid that satisfy Kawasaki: odd ones sum to 180, even ones too.
      const half = deg / 2;
      const part = (k: number) => {
        const cuts = Array.from({ length: k - 1 }, () => 1 + Math.floor(rnd() * 17)).sort((a, b) => a - b);
        const pts = [0, ...cuts, 18];
        const s = pts.slice(1).map((p, i) => (p - pts[i]) * 10);
        return s.some((x) => x <= 0) ? null : s;
      };
      const odd = part(half);
      const even = part(half);
      if (!odd || !even) continue;
      const sec = odd.flatMap((o, i) => [o, even[i]]);
      expect(kawasaki(sec)).toBe(true);
      const as = Array.from({ length: deg }, () => (rnd() < 0.5 ? 'M' : 'V')) as Assign[];
      const a = vertexByCrimps(sec, as);
      const b = vertexByLayers(sec, as);
      expect(a, `${sec} ${as.join('')}`).toBe(b);
      agreed++;
      if (a) flat++;
    }
    expect(agreed).toBeGreaterThan(500);
    expect(flat).toBeGreaterThan(20);
  });

  it('on textbook cases', () => {
    expect(vertexByLayers([90, 90, 90, 90], ['M', 'M', 'M', 'V'])).toBe(true);
    expect(vertexByLayers([90, 90, 90, 90], ['M', 'M', 'V', 'V'])).toBe(false);
    // Two lines crossing at 40° do not fold flat together.
    expect(vertexByLayers([40, 140, 40, 140], ['M', 'V', 'M', 'M'])).toBe(false);
    expect(vertexByLayers([40, 140, 40, 140], ['M', 'M', 'M', 'V'])).toBe(false);
    // The unique crease must border the narrowest angle.
    expect(vertexByLayers([50, 100, 130, 80], ['M', 'V', 'V', 'V'])).toBe(true);
    expect(vertexByLayers([50, 100, 130, 80], ['V', 'V', 'M', 'V'])).toBe(false);
  });
});

describe('every module 12 task', () => {
  for (const task of M12_CP_TASKS) {
    it(`${task.id} is proven`, () => {
      const cp = task.cp;
      if (task.kind === 'assign') {
        const ref = task.reference;
        expect(ref.length, 'reference covers every crease').toBe(cp.creases.length);
        expect(ref.includes('U')).toBe(false);
        asOf(cp).forEach((a, i) => {
          if (a !== 'U') expect(ref[i], `locked crease ${i}`).toBe(a);
        });
        expect(asOf(cp).includes('U'), 'the untouched pattern has unassigned creases').toBe(true);
        expect(badVertices(cp, ref), 'reference by crimps').toEqual([]);
        expect(badVertices(cp, ref, 'layers'), 'reference by layers').toEqual([]);
        const free = asOf(cp).filter((a) => a === 'U').length;
        if (free <= 16) {
          const sols = solutions(cp);
          expect(sols.length).toBeGreaterThanOrEqual(1);
          // Alternative solutions are accepted: the checker judges by flatness, not by the reference.
          for (const s of sols.slice(0, 8)) expect(badVertices(cp, s, 'layers')).toEqual([]);
        }
      } else if (task.kind === 'find') {
        if (task.target === 'vertex') {
          expect(badVertices(cp).sort()).toEqual([...task.answer].sort());
          expect(badVertices(cp, undefined, 'layers').sort()).toEqual([...task.answer].sort());
        } else {
          const as = asOf(cp);
          expect(badVertices(cp, as).length, 'the pattern is broken at the start').toBeGreaterThan(0);
          const repair: number[] = [];
          cp.creases.forEach((_, i) => {
            if (task.fix === 'flip') {
              const b = [...as];
              b[i] = flip(b[i]);
              if (badVertices(cp, b, 'layers').length === 0) repair.push(i);
            } else if (task.fix === 'remove') {
              const reduced: CpDef = { ...cp, creases: cp.creases.filter((_, j) => j !== i) };
              if (badVertices(reduced, undefined, 'layers').length === 0) repair.push(i);
            }
          });
          expect(repair).toEqual([...task.answer].sort((a, b) => a - b));
        }
      } else if (task.kind === 'complete') {
        // The untouched vertex folds under no assignment at all.
        expect(solutions(cp, 1).length).toBe(0);
        const done = addCreases(cp, task.vertex, task.reference.addDeg);
        expect(task.reference.assign.length).toBe(done.creases.length);
        asOf(cp).forEach((a, i) => {
          if (a !== 'U') expect(task.reference.assign[i], `locked crease ${i}`).toBe(a);
        });
        expect(badVertices(done, task.reference.assign, 'layers')).toEqual([]);
        expect(completions(task)).toContain(task.reference.addDeg[0]);
      } else {
        const right = task.options.filter((o) => o.correct);
        expect(right.length).toBe(1);
        for (const o of task.options) {
          if (!o.correct) expect(o.why, `${o.id} explains why it is wrong`).toBeDefined();
          if (o.cp) expect(badVertices(o.cp, undefined, 'layers'), `${o.id} folds`).toEqual([]);
        }
        expect(right[0].cp).toBe(cp);
      }
    });
  }

  it('completion directions are the ones the texts name', () => {
    const byId = (id: string) => M12_CP_TASKS.find((t) => t.id === id) as Extract<CpTaskDef, { kind: 'complete' }>;
    expect(completions(byId('origami.cp.kawasaki-fourth'))).toEqual([280]);
    expect(completions(byId('origami.cp.kawasaki-three-ways'))).toEqual([65, 85, 315]);
    expect(completions(byId('origami.cp.blb-complete'))).toEqual([270]);
  });

  it('vertices said to fail under any assignment do fail under every one', () => {
    for (const id of ['origami.cp.maekawa-odd', 'origami.cp.kawasaki-find-vertex', 'origami.cp.two-colour-odd']) {
      const task = M12_CP_TASKS.find((t) => t.id === id) as Extract<CpTaskDef, { kind: 'find' }>;
      const star = vertexStars(task.cp).find((s) => s.v === task.answer[0]);
      expect(star).toBeDefined();
      const sec = sectorsOf(star!.creases.map((c) => c.deg));
      const n = sec.length;
      for (let m = 0; m < 1 << n; m++) {
        const as = Array.from({ length: n }, (_, b) => (m & (1 << b) ? 'M' : 'V')) as Assign[];
        expect(vertexByLayers(sec, as), `${id} ${as.join('')}`).toBe(false);
      }
    }
  });
});

// ── Lessons of module 12 ─────────────────────────────────────────────────

import { M12_CONCEPTS, M12_EXAMS, M12_LESSONS, M12_MODULE, M12_QUIZ } from '../src/blocks/origami/m12';

/** Words the Russian style guide (web/STYLE-RU.md) and the project rules forbid in prose. */
const BANNED_RU = /(^|[^а-яё])(молча|против|ровно|честно|буквально|по сути|прямо|действительно|просто|именно|куда сильнее|на редкость|по-настоящему|конечно|разумеется|кстати|совсем|очень|вообще|является|осуществля|данный|в рамках|посредством|погиб|умер|убил|отпуст|живёт|едет)([^а-яё]|$)/i;

function texts(value: unknown, out: { ru: string; en: string }[] = []): { ru: string; en: string }[] {
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>;
    if (typeof v.ru === 'string' && typeof v.en === 'string') out.push({ ru: v.ru, en: v.en });
    else for (const x of Object.values(v)) texts(x, out);
  }
  return out;
}

describe('module 12 lessons', () => {
  it('follow the plan: lesson ids, minutes 15–40, sources in both languages', () => {
    expect(M12_MODULE.lessons).toEqual(['origami.cp-reading', 'origami.maekawa', 'origami.kawasaki', 'origami.big-little-big', 'origami.two-colour', 'origami.global', 'origami.m12.practice', 'origami.m12.final']);
    for (const l of M12_LESSONS) {
      expect(l.block).toBe('origami');
      expect(l.minutes ?? 0, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes ?? 0, l.id).toBeLessThanOrEqual(40);
      expect(l.sources.en.length, l.id).toBeGreaterThan(0);
      expect(l.sources.ru.length, l.id).toBeGreaterThan(0);
      for (const s of [...l.sources.en, ...l.sources.ru]) expect(s.url, l.id).toMatch(/^https:\/\//);
    }
  });

  it('introduce every module 12 concept exactly once, in the lesson the concept names', () => {
    const introduced = M12_LESSONS.flatMap((l) => l.introduces);
    expect([...introduced].sort()).toEqual(M12_CONCEPTS.map((c) => c.id).sort());
    for (const c of M12_CONCEPTS) expect(M12_LESSONS.find((l) => l.introduces.includes(c.id))?.id, c.id).toBe(c.introducedIn);
  });

  it('use a module 12 concept only after the lesson that introduces it', () => {
    const seen = new Set<string>();
    for (const l of M12_LESSONS) {
      for (const u of l.uses) if (u.startsWith('origami.') && M12_CONCEPTS.some((c) => c.id === u)) expect(seen.has(u), `${l.id} uses ${u}`).toBe(true);
      for (const s of l.sections) {
        for (const t of texts(s)) {
          for (const m of t.ru.matchAll(/\[\[([^\]|]+)/g)) if (M12_CONCEPTS.some((c) => c.id === m[1])) expect(seen.has(m[1]) || l.introduces.includes(m[1]), `${l.id} links ${m[1]}`).toBe(true);
        }
      }
      l.introduces.forEach((c) => seen.add(c));
    }
  });

  it('have every quiz item in the bank, with a why on every wrong option', () => {
    const bank = new Set(M12_QUIZ.map((q) => q.id));
    expect(bank.size).toBe(M12_QUIZ.length);
    for (const l of M12_LESSONS) for (const s of l.sections) if (s.kind === 'quiz') for (const i of s.items) expect(bank.has(i as string), `${l.id} ${String(i)}`).toBe(true);
    for (const q of M12_QUIZ) if (q.kind === 'mcq' || q.kind === 'multi') for (const o of q.options) if (!o.correct) expect(o.why, `${q.id}/${o.id}`).toBeDefined();
    const final = M12_LESSONS.find((l) => l.id === 'origami.m12.final')!;
    const items = final.sections.filter((s) => s.kind === 'quiz').flatMap((s) => (s.kind === 'quiz' ? s.items : []));
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
  });

  it('have an exam whose tasks are the exam patterns, with the first critical', () => {
    const exam = M12_EXAMS[0];
    expect(exam.id).toBe('origami.exam.m12');
    expect(exam.tasks.length).toBe(4);
    expect(exam.tasks[0].critical).toBe(true);
    for (const t of exam.tasks) {
      if (t.kind !== 'real') throw new Error('fold tasks are real tasks');
      const check = t.real.goals![0].check.when as (f: unknown) => boolean;
      expect(check({ fold: {} })).toBe(false);
      expect(check({ fold: { [t.id]: { solved: true } } })).toBe(true);
    }
  });

  it('write Russian without the forbidden words and both languages in full', () => {
    const all = [...M12_LESSONS, ...M12_QUIZ, ...M12_CONCEPTS, ...M12_EXAMS, ...M12_CP_TASKS];
    const bad: string[] = [];
    for (const t of texts(all)) {
      expect(t.en.trim() === '', t.ru.slice(0, 60)).toBe(false);
      expect(t.ru.trim() === '', t.en.slice(0, 60)).toBe(false);
      const m = t.ru.replace(/против часовой/g, '').match(BANNED_RU);
      if (m) bad.push(`«${m[2]}» in: ${t.ru.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 40)}`);
      if (/ - /.test(t.ru)) bad.push(`hyphen as a dash in: ${t.ru.slice(0, 60)}`);
      if (/"/.test(t.ru)) bad.push(`straight quotes in: ${t.ru.slice(0, 60)}`);
    }
    expect(bad).toEqual([]);
  });
});

// ── The engine's own checks agree (request R-P9-5) ───────────────────────

import { globalFlat, localFlat } from '../src/engine/fold/check/cp';

describe('module 12 tasks on the engine checks', () => {
  const withAs = (cp: CpDef, as: Assign[]): CpDef => ({ ...cp, creases: cp.creases.map((c, i) => [c[0], c[1], as[i]] as [number, number, Assign]) });
  for (const task of M12_CP_TASKS) {
    it(task.id, () => {
      if (task.kind === 'assign') {
        const done = withAs(task.cp, task.reference);
        expect(localFlat(done).ok).toBe(true);
        if (task.scope === 'global') expect(globalFlat(done).ok).not.toBe(false);
        for (const alt of solutions(task.cp, 8)) expect(localFlat(withAs(task.cp, alt)).ok).toBe(true);
      } else if (task.kind === 'find' && task.target === 'crease') {
        expect(localFlat(task.cp).ok).toBe(false);
        for (const c of task.answer) {
          const fixed: CpDef =
            task.fix === 'remove'
              ? { ...task.cp, creases: task.cp.creases.filter((_, i) => i !== c) }
              : withAs(task.cp, asOf(task.cp).map((a, i) => (i === c ? flip(a) : a)));
          expect(localFlat(fixed).ok, `crease ${c}`).toBe(true);
        }
      } else if (task.kind === 'find' && task.target === 'vertex') {
        const bad = localFlat(task.cp);
        expect(bad.ok).toBe(false);
      } else if (task.kind === 'complete') {
        const done = withAs(addCreases(task.cp, task.vertex, task.reference.addDeg), task.reference.assign);
        expect(localFlat(done).ok).toBe(true);
      } else if (task.kind === 'read') {
        expect(localFlat(task.cp).ok).toBe(true);
      }
    });
  }
});
