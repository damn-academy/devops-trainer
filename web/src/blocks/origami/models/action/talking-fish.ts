import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use, valley } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Talking fish from a waterbomb base. The base edge of the triangle is the
// mouth: when the two lower corners are pushed towards each other, the front
// and back walls part at the middle of the base like two lips. The apex is
// folded down through all layers (fold edge = back of the body), and the tip
// of the folded apex flap is turned back out over the fold edge as the tail.

const C = P.center();
// Foot of the perpendicular from the middle of the base to the body fold.
const AP = P.intersect(L.crease('body'), O4(P.mid('bottom'), L.crease('body')));
const axis = L.through(AP, P.mid('bottom'));

export const talkingFish: ModelDef = {
  id: 'origami.model.talking-fish',
  title: bi('Говорящая рыба', 'Talking fish'),
  blurb: bi(
    'Рыба из базовой формы «водяная бомбочка», которая открывает и закрывает рот, когда вы сводите и разводите её нижние уголки.',
    'A fish from a waterbomb base that opens and closes its mouth when you push its lower corners together and pull them apart.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Говорящая рыба придумана для курса: её рот — это сама базовая форма «водяная бомбочка», которая раскрывается, когда сводят её нижние уголки.',
      'The talking fish was designed for the course: its mouth is the waterbomb base itself, which opens when its lower corners are pushed together.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Рот рыбы — это сама базовая форма «водяная бомбочка»: если сжать её нижние углы друг к другу, передняя и задняя стенки расходятся посередине основания, потому что там сходятся вогнутые внутрь середины сторон листа. Вершину треугольника мы загибаем вниз через все слои, чтобы получить короткое плотное тело, а кончик загнутого клапана отворачиваем обратно наружу как хвост. В базе Гилада Аарони (giladorigami.com) есть традиционная «говорящая рыба» в изложении Питера Сайдака из книги Рэндлетта и говорящие куклы других авторов; их схемы мы не использовали, а наша последовательность из трёх сгибов от «водяной бомбочки» совпадений в поиске не дала.',
    'The fish’s mouth is the waterbomb base itself: when its lower corners are pushed towards each other, the front and back walls part at the middle of the base, because the sunken middles of the sheet’s edges meet there. We fold the apex of the triangle down through all layers to get a short, solid body, and turn the tip of the folded flap back out as the tail. The Gilad Aharoni database (giladorigami.com) lists a traditional talking fish as folded by Peter Saydak in Randlett’s book and talking puppets by other authors; we did not use their diagrams, and a search for our three-fold sequence from the waterbomb base found no match.',
  ),
  catalog: { category: 'action', tags: ['fish', 'puppet', 'talking', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: O2(C, P.mid('bottom')), moving: C, layers: 'all', name: 'body' })],
      say: bi(
        'Загните вершину треугольника вниз через все слои так, чтобы она легла точно на середину основания, и хорошо прогладьте складку.',
        'Fold the apex of the triangle down through all layers so that it lands exactly on the middle of the base, and crease firmly.',
      ),
      check: bi(
        'Получилась трапеция вдвое ниже треугольника; её верхний край — новая складка, а вершина лежит на середине нижнего края.',
        'You have a trapezoid half the height of the triangle; its top edge is the new fold, and the apex lies on the middle of the bottom edge.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(C, P.on(L.through(P.mid('bottom'), C), 0.25)), moving: C, layers: 'all' })],
          why: bi(
            'Вершину загнули не до самого основания, а только на три четверти пути, и тело вышло высоким. Хвост на следующем шаге тогда получится крошечным, а рот почти пропадёт под загнутым клапаном: разверните сгиб и положите вершину точно на середину нижнего края.',
            'The apex was folded only three quarters of the way down, not all the way to the base, so the body came out tall. The tail in the next step then comes out tiny, and the mouth almost disappears under the folded flap: unfold and put the apex exactly on the middle of the bottom edge.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O4(P.on(axis, 0.25), axis), moving: P.on(axis, 0.75), layers: { top: 4 } })],
      say: bi(
        'Теперь загните кончик вершины обратно вверх, через верхний край. Сгиб проведите горизонтально на четверти высоты трапеции от верхнего края, так чтобы кончик выступил над этим краем маленьким треугольником: это хвост.',
        'Now fold the tip of the apex back up, over the top edge. Make the fold horizontal, a quarter of the trapezoid’s height below the top edge, so that the tip sticks out above that edge as a small triangle: this is the tail.',
      ),
      check: bi(
        'Над верхним краем трапеции торчит маленький треугольник хвоста, а нижний край с двумя уголками остался свободным.',
        'A small triangular tail sticks out above the top edge of the trapezoid, and the bottom edge with its two corners stays free.',
      ),
      mistakes: [
        {
          do: [valley({ line: O4(P.on(axis, 0.25), axis), moving: P.on(axis, 0.75), layers: 'all' })],
          why: bi(
            'Сгиб сделали через все слои, и вверх поднялся весь низ фигуры вместе со ртом. Рот оказался сложенным и больше не открывается: разверните сгиб и отогните только клапан с кончиком.',
            'The fold went through all layers, so the whole bottom of the shape came up together with the mouth. The mouth is now folded shut and no longer opens: unfold and turn back only the flap with the tip.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'inflate' }],
    view: { yaw: -20, pitch: 20 },
    action: { kind: 'talk', frames: [[{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check (waterbomb in the frame apex (0, 0.5), base x = 0.5): the body
    // fold is x = 0.25, the tail fold x = 0.3125, so the apex tip (0.5, 0.5)
    // goes to (0.125, 0.5) and the tail is 0.125 wide where it crosses the body
    // fold x = 0.25; the base edge stays at x = 0.5 (0…1). Shifted by −0.125.
    flat: { silhouette: [[-0.2500, 0.2500], [0, 0.5000], [0.1250, 0.5000], [0.2500, 0.6250], [0.3750, 0.5000], [0.5000, 0.5000], [0.7500, 0.2500]], tol: 0.01 },
  },
};
