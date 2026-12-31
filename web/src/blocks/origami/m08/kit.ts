// Shared builders of the modular models of module 8: the face units of the
// course's "face and clip" system, the clip, the colouring solver used both by
// the models (a valid default colouring) and by the colouring tasks, and the
// factory that turns a polyhedron and a unit into a catalogue ModelDef.
//
// The face-and-clip system was designed for the course (origin 'course'):
// every face of a polyhedron is a regular polygon whose border strips are
// precreased; in assembly each strip is bent outwards by half the dihedral
// angle, so the strips of two neighbouring faces stand back to back as a fin
// along their common edge, and a clip (a square folded in half twice) is
// slid over the fin and holds the two faces together.

import { bi, type Bi } from '../../../core/i18n';
import type { ModelDef } from '../../../engine/fold/types';
import { foldUnfold, use, valley } from '../../../engine/fold/ops';
import { O2, O3 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { businessCard } from '../models/units/business-card';
import { colourGroups, faceEdgeGroups, faceNeighbourGroups } from './colouring';
import { counts, dihedrals, edges, type Polyhedron, type Vec3 } from './geometry';

export { colourGroups, faceEdgeGroups, faceNeighbourGroups, minColours } from './colouring';

// ── Sheet conventions of the engine (sheet.ts) ────────────────────────────

/**
 * The regular n-gon sheet exactly as sheet.ts `regular(n)` builds it: flat
 * side at the bottom, fitted to the unit box, vertex 0 at the bottom left,
 * counter-clockwise. Points of a polygon sheet are named by paper coordinates.
 */
export function regularSheet(n: number): [number, number][] {
  const pts: [number, number][] = [];
  const start = -Math.PI / 2 - Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = start + (2 * Math.PI * i) / n;
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const sc = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  return pts.map(([x, y]) => [(x - x0) / sc, (y - y0) / sc]);
}

/** Side i of a polygon sheet (from vertex i to vertex i+1), its midpoint and the sheet's centre, as paper references. */
function polygonRefs(n: number) {
  const v = regularSheet(n);
  const c: [number, number] = [v.reduce((s, p) => s + p[0], 0) / n, v.reduce((s, p) => s + p[1], 0) / n];
  const pt = (q: [number, number]) => P.paper(q[0], q[1]);
  const side = (i: number) => L.through(pt(v[i]), pt(v[(i + 1) % n]));
  const mid = (i: number) => pt([(v[i][0] + v[(i + 1) % n][0]) / 2, (v[i][1] + v[(i + 1) % n][1]) / 2]);
  return { v, side, mid, centre: pt(c) };
}

// ── Colour tokens and the colouring solver ────────────────────────────────

export const PALETTE = ['paper.crimson', 'paper.gold', 'paper.teal', 'paper.navy', 'paper.white', 'paper.green'] as const;

// ── Units of the face-and-clip system ─────────────────────────────────────

const POLY_RU: Record<number, [string, string, string]> = {
  3: ['Треугольная грань', 'треугольника', 'triangle'],
  4: ['Квадратная грань', 'квадрата', 'square'],
  5: ['Пятиугольная грань', 'пятиугольника', 'pentagon'],
  6: ['Шестиугольная грань', 'шестиугольника', 'hexagon'],
};

const FACE_DESIGN: Bi = bi(
  'Модуль придуман для курса. Грань — правильный многоугольник, у которого по каждой стороне заранее намечена полоса шириной в четверть расстояния от стороны до центра: середину стороны кладут на центр, а потом сторону — на получившуюся складку. При сборке полосы двух соседних граней отгибаются наружу на половину двугранного угла и встают спиной к спине, а скрепка держит их вместе. Перед выпуском мы искали такую систему среди опубликованных модулей: сайт базы Гилада Аарони отказал автоматическому доступу (HTTP 403), поиск по открытым источникам одинаковой конструкции не нашёл; грани с полосами и отдельные соединители встречаются в разных системах, поэтому система описана как вариант общей идеи.',
  'The unit was designed for the course. A face is a regular polygon with a strip precreased along each side, a quarter of the distance from the side to the centre wide: the midpoint of the side is laid on the centre, then the side on the resulting crease. In assembly the strips of two neighbouring faces are bent outwards by half the dihedral angle and stand back to back, and a clip holds them together. Before release we searched for this system among published units: Gilad Aharoni\'s database refused automated access (HTTP 403), and a search of open sources found no identical construction; faces with border strips and separate connectors occur in several systems, so the system is described as a variant of a common idea.',
);

export function faceUnit(n: 3 | 4 | 5 | 6): ModelDef {
  const [ru, ruGen, en] = POLY_RU[n];
  const sides = [...Array(n).keys()];
  const g = polygonRefs(n);
  return {
    id: `origami.unit.face-${n}`,
    title: bi(ru, `${en[0].toUpperCase()}${en.slice(1)} face unit`),
    blurb: bi(
      `Правильный ${n === 3 ? 'треугольник' : n === 4 ? 'квадрат' : n === 5 ? 'пятиугольник' : 'шестиугольник'} с намеченными полосами по краям: грань многогранника, которую соседи держат через скрепки.`,
      `A regular ${en} with strips precreased along its sides: a face of a polyhedron, held to its neighbours by clips.`,
    ),
    origin: { kind: 'course', note: bi('Модуль курса, система «грань и скрепка».', 'A course unit, the "face and clip" system.'), sources: ['wiki-modular-origami'] },
    designNote: FACE_DESIGN,
    catalog: { category: 'modular', tags: ['unit', 'face'], occasions: [], sheets: 1, bases: [], techniques: ['origami.unit', 'origami.tab-pocket'] },
    paper: { shape: n === 4 ? 'square' : n === 5 ? 'pentagon' : n === 6 ? 'hexagon' : 'custom', ...(n === 3 ? { polygon: g.v } : {}), sizeCm: [7, 12], front: 'paper.teal', back: 'paper.white', kinds: ['kami'] },
    difficulty: 1,
    minutes: n === 3 ? 2 : 3,
    steps: [
      {
        do: sides.map((i) => foldUnfold({ line: O2(g.mid(i), g.centre), moving: g.mid(i), name: `half-${i}` })),
        say: bi(
          `Положите середину одной стороны ${ruGen} на его центр, прогладьте и разверните. Повторите со всеми сторонами.`,
          `Lay the midpoint of one side of the ${en} on its centre, crease and unfold. Repeat with every side.`,
        ),
        check: bi(
          'Складки образуют внутри меньший многоугольник того же вида, повёрнутый так же; каждая лежит на полпути от стороны к центру.',
          'The creases form a smaller polygon of the same kind inside, turned the same way; each lies halfway from its side to the centre.',
        ),
      },
      {
        do: sides.map((i) => foldUnfold({ line: O3(g.side(i), L.crease(`half-${i}`)), moving: g.mid(i), name: `rim-${i}` })),
        say: bi(
          'Сложите каждую сторону к складке, которая идёт вдоль неё, прогладьте и разверните: по краю наметится узкая полоса.',
          'Fold each side to the crease that runs along it, crease and unfold: a narrow strip is marked along the edge.',
        ),
        check: bi(
          'Вдоль каждой стороны идёт полоса одной ширины; на углах полосы соседних сторон пересекаются.',
          'A strip of the same width runs along every side; at the corners the strips of neighbouring sides cross.',
        ),
        mistakes: [
          {
            do: [foldUnfold({ line: O3(g.side(0), L.crease('half-1'), 0), moving: g.centre })],
            why: bi(
              'Сторону сложили к складке соседней стороны, а не к той, что идёт вдоль неё: полоса вышла клином, и плавник в сборке не встанет ровно. Наметьте полосу заново по параллельной складке.',
              'The side was folded to the crease of the neighbouring side, not to the one that runs along it: the strip is a wedge, and the fin will not stand straight in assembly. Mark the strip again from the parallel crease.',
            ),
          },
        ],
      },
    ],
    expect: { flat: { silhouette: g.v, tol: 0.01 } },
  };
}

export const clipUnit: ModelDef = {
  id: 'origami.unit.clip',
  title: bi('Скрепка', 'Clip'),
  blurb: bi(
    'Квадратик, сложенный пополам дважды: его надевают на плавник из двух полос, и он держит две грани вместе.',
    'A small square folded in half twice: it is slipped over a fin of two strips and holds two faces together.',
  ),
  origin: { kind: 'course', note: bi('Модуль курса, система «грань и скрепка».', 'A course unit, the "face and clip" system.'), sources: ['wiki-modular-origami'] },
  designNote: FACE_DESIGN,
  catalog: { category: 'modular', tags: ['unit', 'clip'], occasions: [], sheets: 1, bases: [], techniques: ['origami.unit'] },
  paper: { shape: 'square', sizeCm: [3, 5], front: 'paper.gold', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 1,
  steps: [
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), name: 'half' })],
      say: bi('Сложите квадрат пополам долиной, нижний край к верхнему.', 'Valley-fold the square in half, bottom edge to top edge.'),
      check: bi('Получился прямоугольник вдвое ниже квадрата; края совпали.', 'You have a rectangle half as tall as the square; the edges meet.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), layers: 'all', name: 'hinge' })],
      say: bi(
        'Сложите прямоугольник ещё раз пополам, левый край к правому, и чуть раскройте: эта складка станет корешком скрепки.',
        'Fold the rectangle in half again, left edge to right edge, and open it slightly: this fold becomes the spine of the clip.',
      ),
      check: bi('Скрепка — маленький квадрат в четыре слоя, который раскрывается буквой V по последней складке.', 'The clip is a small four-layer square that opens into a V along the last fold.'),
    },
  ],
  expect: { flat: { silhouette: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], tol: 0.01 } },
};

// ── The model factory ─────────────────────────────────────────────────────

export type Scheme = 'edge' | 'sonobe-cube' | 'face-clip' | 'card-cube';

export interface ModularSpec {
  slug: string;
  title: Bi;
  blurb: Bi;
  /** The story of this body for its model page: where it comes from, what it shows. */
  note: Bi;
  polyhedron: Polyhedron;
  scheme: Scheme;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Folding and assembly time; computed from the unit counts when absent. */
  minutes?: number;
  tags: string[];
  occasions?: string[];
  techniques: string[];
  sources: string[];
  /** Colours to use (palette size) for the default colouring; the solver picks a valid assignment. */
  colours: number;
  featured?: boolean;
  /** Cube cells of a card compound (each cell: 6 units). */
  cells?: Vec3[];
  /** Every outer face of the compound gets a cover card. */
  covered?: boolean;
}

/** Outer faces, seams and possible joint strips of a compound of unit cubes. */
export function cardCompound(cells: Vec3[]): { covers: number; seams: number; joints: number } {
  const has = (c: Vec3) => cells.some((d) => d[0] === c[0] && d[1] === c[1] && d[2] === c[2]);
  const dirs: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let covers = 0;
  let seams = 0;
  let joints = 0;
  for (const c of cells)
    for (const d of dirs) {
      const n: Vec3 = [c[0] + d[0], c[1] + d[1], c[2] + d[2]];
      if (!has(n)) covers++;
      else if (d.some((x) => x > 0)) {
        seams++;
        // A joint lies on a plane where both cubes have an outer face side by side.
        for (const u of dirs) {
          if (u.some((x, i) => x !== 0 && d[i] !== 0)) continue;
          if (!has([c[0] + u[0], c[1] + u[1], c[2] + u[2]]) && !has([n[0] + u[0], n[1] + u[1], n[2] + u[2]])) joints++;
        }
      }
    }
  return { covers, seams, joints };
}

const SONOBE_ORIGIN: Bi = bi(
  'Модуль Сонобе в свободном обращении. Его впервые опубликовали в 1968 году во втором журнале группы «Сосаку оригами 67» как «цветную шкатулку» Мицунобу Сонобэ, куб из шести модулей. Подпись в журнале оставляла вопрос об авторстве открытым, но в книге «Origami for the Connoisseur» (1987), соавтором которой была Тоси Такахама, создателем модуля назван Сонобэ, и историки Public Paperfolding History Project считают так же.',
  'The Sonobe unit is in free circulation. It was first published in 1968 in the second magazine of the Sosaku Origami Group 67 as Mitsunobu Sonobe\'s "Color Box", a cube of six units. The magazine\'s caption left the authorship open, but Origami for the Connoisseur (1987), co-written by Toshie Takahama, names Sonobe as the originator of the unit, and the historians of the Public Paperfolding History Project agree.',
);

/** How many units of each kind a scheme needs on a polyhedron. */
export function unitsFor(spec: Pick<ModularSpec, 'polyhedron' | 'scheme' | 'cells' | 'covered'>): { unit: string; count: number; role: string }[] {
  const p = spec.polyhedron;
  const { E } = counts(p);
  switch (spec.scheme) {
    case 'edge':
      return [{ unit: 'origami.unit.sonobe', count: E, role: 'edge' }];
    case 'sonobe-cube':
      return [{ unit: 'origami.unit.sonobe', count: 6, role: 'face' }];
    case 'face-clip': {
      const bySides = new Map<number, number>();
      for (const f of p.faces) bySides.set(f.length, (bySides.get(f.length) ?? 0) + 1);
      return [
        ...[...bySides.entries()].sort((a, b) => a[0] - b[0]).map(([n, count]) => ({ unit: `origami.unit.face-${n}`, count, role: `face:${n}` })),
        { unit: 'origami.unit.clip', count: E, role: 'edge' },
      ];
    }
    case 'card-cube': {
      const cells = spec.cells ?? [[0, 0, 0]];
      const { covers, joints } = cardCompound(cells);
      return [
        { unit: 'origami.unit.business-card', count: 6 * cells.length, role: 'cube' },
        ...(spec.covered ? [{ unit: 'origami.unit.business-card', count: covers, role: 'cover' }] : []),
        ...(joints ? [{ unit: 'origami.unit.card-joint', count: joints, role: 'joint' }] : []),
      ];
    }
  }
}

/** The default colouring of a model: Sonobe — units round each face differ; face units — neighbours differ. */
export function defaultColouring(spec: Pick<ModularSpec, 'polyhedron' | 'scheme' | 'colours'>): number[] {
  const p = spec.polyhedron;
  if (spec.scheme === 'card-cube') return [];
  // Sonobe on a deltahedron: one unit per edge, the units round each face differ.
  // Face units and the six-unit Sonobe cube: one unit per face, neighbours differ.
  const col = spec.scheme === 'edge' ? colourGroups(edges(p).length, faceEdgeGroups(p), spec.colours) : colourGroups(p.faces.length, faceNeighbourGroups(p), spec.colours);
  if (!col) throw new Error(`${p.name}: no colouring with ${spec.colours} colours`);
  return col;
}

/**
 * A modular model's flat expectation is its first unit's: the fold test folds
 * the unit from the flat sheet (`use(unit)`), and the assembly test checks the
 * rest.
 */
function unitExpect(id: string): ModelDef['expect'] {
  if (id === businessCard.id) return businessCard.expect;
  const face = /^origami\.unit\.face-(\d)$/.exec(id);
  if (face) return faceUnit(Number(face[1]) as 3 | 4 | 5 | 6).expect;
  // The final shape of P2's Sonobe unit (models/units/sonobe.ts); kept here so
  // module 8 builds without that file, the fold test compares both.
  if (id === 'origami.unit.sonobe') return { flat: { silhouette: [[0.25, 1], [0.75, 0.5], [0.75, 0], [0.25, 0.5]], tol: 0.01 } };
  throw new Error(`no unit ${id}`);
}

/** Minutes to fold and assemble: a face unit 3, a clip or joint 1 plus 1 to place it, a card 2. */
export function estimateMinutes(units: { unit: string; count: number }[]): number {
  const per = (u: string) => (u.includes('face-') ? 4 : u.endsWith('clip') || u.endsWith('card-joint') ? 2 : 2);
  const m = units.reduce((s, u) => s + per(u.unit) * u.count, 0);
  return Math.max(5, Math.round(m / 5) * 5);
}

export function modularModel(spec: ModularSpec): ModelDef {
  const units = unitsFor(spec);
  const total = units.reduce((s, u) => s + u.count, 0);
  const firstUnit = units[0].unit;
  const isSonobe = spec.scheme === 'edge' || spec.scheme === 'sonobe-cube';
  const isFace = spec.scheme === 'face-clip';
  const joined = spec.scheme === 'card-cube' && (spec.cells?.length ?? 1) > 1;
  const colouring = defaultColouring(spec);
  const palette = [...new Set(colouring)].sort().map((c) => PALETTE[c]);
  const hinge = isFace ? [...new Set([...dihedrals(spec.polyhedron).values()].map((a) => Math.round(a * 100) / 100))] : [];
  return {
    id: `origami.model.${spec.slug}`,
    title: spec.title,
    blurb: spec.blurb,
    origin: isSonobe
      ? { kind: 'traditional', note: SONOBE_ORIGIN, sources: ['wiki-sonobe', 'phpp-sonobe', ...spec.sources] }
      : isFace || joined
        ? { kind: 'course', note: spec.note, sources: spec.sources }
        : { kind: 'traditional', note: spec.note, sources: ['wiki-jeannine-mosely', ...spec.sources] },
    ...(isFace || joined ? { designNote: isFace ? FACE_DESIGN : CARD_JOINT_DESIGN } : {}),
    catalog: {
      category: 'modular',
      tags: spec.tags,
      occasions: spec.occasions ?? [],
      sheets: total,
      bases: [],
      techniques: spec.techniques,
      ...(spec.featured ? { featured: true } : {}),
    },
    paper: isSonobe
      ? { shape: 'square', sizeCm: [7.5, 15], front: palette[0] ?? 'paper.crimson', back: 'paper.white', kinds: ['kami'] }
      : isFace
        ? faceUnit(Number(firstUnit.split('-').pop()) as 3 | 4 | 5 | 6).paper
        : { shape: 'rect', ratio: 85 / 55, sizeCm: [8.5, 9], front: 'paper.white', back: 'paper.white', kinds: ['card'] },
    difficulty: spec.difficulty,
    minutes: spec.minutes ?? estimateMinutes(units),
    steps: [use(firstUnit)],
    units: {
      unit: firstUnit,
      count: units[0].count,
      colours: palette,
      assembly: {
        polyhedron: spec.polyhedron.name,
        slots: colouring.length
          ? colouring.map((c, i) => ({ at: `${spec.scheme === 'edge' ? 'e' : 'f'}${i}`, colour: c }))
          : undefined,
        colouring: spec.scheme === 'edge' ? 'three-colour' : spec.scheme === 'card-cube' ? 'none' : 'neighbours-distinct',
        // Extensions requested in R-P4-1 and R-P4-2 (arts/origami/build/requests.md):
        // the polyhedron as data, the scheme, the other unit kinds and the hinge angles.
        data: spec.polyhedron,
        scheme: spec.scheme,
        parts: units.slice(1),
        ...(hinge.length ? { hingeAngles: hinge } : {}),
        ...(spec.cells ? { cells: spec.cells } : {}),
      },
    },
    expect: unitExpect(firstUnit),
  } as unknown as ModelDef;
}

const CARD_JOINT_DESIGN: Bi = bi(
  'Кубы из визиток — традиционные, а способ соединять их планками придуман для курса. Джинин Мозли соединяет кубы иначе: клапан одного куба заводится под клапаны соседнего. Наша планка — визитка, сложенная вдоль вчетверо; она ложится под клапаны двух соседних кубов на общей плоскости и стягивает их, а снаружи шов закрывают облицовочные карточки.',
  'Business-card cubes are traditional; the way of joining them with strips was designed for the course. Jeannine Mosely joins cubes differently: a flap of one cube goes under the flaps of its neighbour. Our joint is a card folded lengthwise into quarters; it lies under the flaps of two neighbouring cubes on a common plane and ties them together, and cover cards hide the seam outside.',
);
