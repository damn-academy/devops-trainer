// Final content pass of the origami course (package polish): the assembly
// picture paints the units by the colouring rule instead of cycling the
// palette, and the lessons name the models main gained after they were written.
import { describe, expect, it } from 'vitest';
import { assemblyColours, assemblyMap, checkColouring } from '../src/engine/fold/polyhedra';
import { ALL_MODELS } from '../src/engine/fold/catalog-data';
import type { Lesson } from '../src/core/types';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

describe('assembly colours', () => {
  it('three-colour: no two units around a face share a colour, three colours in all', () => {
    for (const polyhedron of ['sonobe-12', 'sonobe-30']) {
      const spec = { polyhedron };
      const map = assemblyMap(spec);
      const col = assemblyColours(map, spec, 6, 'three-colour');
      expect(new Set(col).size).toBeLessThanOrEqual(3);
      expect(checkColouring(map, col, 'three-colour').ok, polyhedron).toBe(true);
    }
  });

  it('colours given per slot win, and without a rule the palette cycles', () => {
    const spec = { polyhedron: 'sonobe-6' };
    const map = assemblyMap(spec);
    expect(assemblyColours(map, spec, 3)).toEqual(map.slots.map((_, i) => i % 3));
    const fixed = { polyhedron: 'sonobe-6', slots: map.slots.map((_, i) => ({ at: String(i), colour: 2 })) };
    expect(assemblyColours(map, fixed, 3, 'three-colour')).toEqual(map.slots.map(() => 2));
  });
});

/** Every model id a lesson names: widget props and catalogue links in the text. */
function modelRefs(l: Lesson): string[] {
  const out: string[] = [];
  for (const s of l.sections) {
    if (s.kind === 'widget') {
      const p = s.props as { model?: string; alternative?: string };
      if (p.model) out.push(p.model);
      if (p.alternative) out.push(p.alternative);
    }
    if (s.kind === 'text') for (const m of `${s.body.ru} ${s.body.en}`.matchAll(/origami\/model\/([a-z0-9.-]+)/g)) out.push(`origami.model.${m[1]}`);
  }
  return out;
}

const parts = import.meta.glob<Record<string, unknown>>('../src/blocks/origami/m[0-9][0-9]/index.ts', { eager: true });
const LESSONS: Lesson[] = Object.values(parts).flatMap((mod) => Object.entries(mod).flatMap(([name, v]) => (name.endsWith('_LESSONS') && Array.isArray(v) ? (v as Lesson[]) : [])));

describe('lessons name the models main gained', () => {
  const byLesson = new Map(LESSONS.map((l) => [l.id, modelRefs(l)]));
  const ids = new Set(ALL_MODELS.flatMap((m) => [m.id, ...(m.alternatives ?? []).map((a) => a.id)]));
  const cases: [string, string][] = [
    ['origami.preliminary-waterbomb', 'origami.base.preliminary.by-hand'],
    ['origami.preliminary-waterbomb', 'origami.base.waterbomb.by-hand'],
    ['origami.frog-base', 'origami.model.frog-traditional'],
    ['origami.lab-frog-lily', 'origami.model.frog-traditional'],
    ['origami.lab-frog-lily', 'origami.model.lily'],
    ['origami.lab-frog-lily', 'origami.model.iris'],
    ['origami.lab-kite-animals', 'origami.model.seal'],
    ['origami.stars', 'origami.model.star-lucky'],
    ['origami.decorations', 'origami.model.froebel-star'],
    ['origami.m04.lab-new-year', 'origami.model.champagne-bottle'],
    ['origami.m04.lab-new-year', 'origami.model.father-frost'],
    ['origami.dividers', 'origami.model.masu-with-divider'],
    ['origami.m05.lab', 'origami.model.star-box'],
    ['origami.m06.lab', 'origami.model.sanbo'],
    ['origami.tato', 'origami.model.envelope-letter'],
    ['origami.m07.lab-flight', 'origami.model.plane-longrange'],
    ['origami.m16.lab-popup', 'origami.model.octopus'],
    ['origami.senbazuru-1797', 'origami.model.hanamiguruma'],
    ['origami.senbazuru-1797', 'origami.model.inazuma'],
    ['origami.europe-froebel', 'origami.model.house'],
  ];
  for (const [lesson, model] of cases)
    it(`${lesson} names ${model}`, () => {
      expect(byLesson.get(lesson), lesson).toBeDefined();
      expect(byLesson.get(lesson)).toContain(model);
      expect(ids.has(model), model).toBe(true);
    });
});

// The sections this pass wrote or rewrote: their Russian prose passes the style linter.
const CHANGED: Record<string, string[]> = {
  'origami.preliminary-waterbomb': ['by-hand'],
  'origami.frog-base': ['frog', 'lily', 'exit-intro'],
  'origami.lab-kite-animals': ['hook', 'seal'],
  'origami.lab-frog-lily': ['hook', 'lily-intro', 'iris-intro'],
  'origami.polygons': ['look-error-intro', 'look-error-how', 'look-error-after'],
  'origami.stars': ['strip', 'play-lucky-intro', 'play-lucky-how', 'play-lucky-after'],
  'origami.decorations': ['froebel', 'play-froebel-intro', 'play-froebel-how', 'play-froebel-after'],
  'origami.m04.lab-new-year': ['icicle-after', 'wreath-after', 'tree-waterbomb-intro', 'tree-waterbomb-after', 'candle-intro', 'candle-after', 'lantern-intro', 'lantern-after', 'gift-box-intro', 'gift-box-after', 'christmas-gnome-intro', 'christmas-gnome-after', 'reindeer-intro', 'reindeer-after', 'father-frost-intro', 'father-frost-after', 'santa-intro', 'santa-after', 'snowman-intro', 'snowman-after', 'champagne-bottle-intro', 'champagne-bottle-after'],
  'origami.m05.lab': [],
  'origami.tato': ['letter'],
  'origami.dividers': ['divider-intro'],
  'origami.m06.lab': ['star-t', 'sanbo-t'],
  'origami.m07.lab-flight': ['longrange-intro', 'hexahexa-intro'],
  'origami.m16.lab-popup': ['octopus'],
  'origami.senbazuru-1797': ['practice'],
  'origami.europe-froebel': ['house'],
};

describe('rewritten lessons', () => {
  it('Russian prose of the new sections has no style findings', () => {
    const findings: string[] = [];
    for (const [id, sections] of Object.entries(CHANGED)) {
      const l = LESSONS.find((x) => x.id === id);
      expect(l, id).toBeDefined();
      for (const sid of sections) {
        const s = l!.sections.find((x) => x.id === sid);
        expect(s?.kind, `${id}/${sid}`).toBe('text');
        if (s?.kind !== 'text') continue;
        const plain = s.body.ru.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
        for (const x of lintRuStyle(plain)) findings.push(`${id}/${sid}: [${x.rules.join(',')}] ${x.sentence}`);
        expect(s.body.ru, `${id}/${sid}`).not.toMatch(/молча|\bпротив\b|\.\.\.|…/i);
      }
    }
    expect(findings).toEqual([]);
  });
});
