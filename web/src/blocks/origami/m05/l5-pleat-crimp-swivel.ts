// Lesson «Ступенька, излом и поворот» (plan §7, М5 п. 5): a pleat on a flat
// sheet, a crimp as a pleat on a layered flap, and a swivel fold that keeps
// the paper flat when a flap turns about a point.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O3 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, mcq, options, player, quiz, src, text } from './shared';

export const PLEAT_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-pleat-length',
    bi(
      'На полоске длиной 20\u00a0см сложили ступеньку: долину и гору на расстоянии 2\u00a0см друг от друга. Какой длины стала полоска?',
      'A pleat was folded on a 20\u00a0cm strip: a valley and a mountain 2\u00a0cm apart. How long is the strip now?',
    ),
    options(
      [bi('16\u00a0см.', '16\u00a0cm.'), bi('Полоса между складками ложится назад, а следующая за ней полоса той же ширины возвращается вперёд, поэтому лист становится короче на две ширины ступеньки, на 4\u00a0см.', 'The strip between the creases lies back, and the next strip of the same width returns forwards, so the sheet becomes shorter by two widths of the pleat, by 4\u00a0cm.')],
      [bi('18\u00a0см.', '18\u00a0cm.'), bi('Так было бы, если бы назад ушла только одна полоса шириной 2\u00a0см. В ступеньке бумага делает зигзаг, и под верхним слоем прячутся две полосы.', 'That would be so if only one 2\u00a0cm strip went back. In a pleat the paper makes a zigzag, and two strips hide under the top layer.')],
      [bi('20\u00a0см, ведь ступенька ничего не загибает к краю.', '20\u00a0cm, since a pleat folds nothing to the edge.'), bi('Ступенька не трогает края, но прячет часть бумаги в зигзаг посередине, и концы полоски сближаются.', 'A pleat leaves the edges alone but hides some paper in a zigzag in the middle, and the ends of the strip move closer together.')],
    ),
    ['origami.pleat'],
  ),
  {
    id: 'origami.q.m05-pleat-match',
    kind: 'match',
    prompt: bi('Сопоставьте приём с тем, что он делает', 'Match each move with what it does'),
    pairs: [
      { id: 'pleat', left: bi('ступенька', 'pleat'), right: bi('зигзаг из долины и горы на плоском листе', 'a zigzag of a valley and a mountain on a flat sheet') },
      { id: 'crimp', left: bi('излом', 'crimp'), right: bi('ступенька на многослойном клапане, которая сгибает его вбок', 'a pleat on a layered flap that bends it sideways') },
      { id: 'swivel', left: bi('поворотная складка', 'swivel fold'), right: bi('клапан поворачивается вокруг точки, а рядом ложится треугольник', 'a flap turns about a point while a triangle lies down next to it') },
    ],
    concepts: ['origami.pleat', 'origami.crimp', 'origami.swivel'],
  },
];

export const pleatCrimpSwivel: Lesson = {
  id: 'origami.pleat-crimp-swivel',
  block: 'origami',
  title: bi('Ступенька, излом и поворотная складка', 'Pleats, crimps and swivel folds'),
  summary: bi(
    'Ступенька прячет полосу бумаги в зигзаг из долины и горы, излом делает такую же ступеньку на многослойном клапане и сгибает его, а поворотная складка поворачивает клапан вокруг точки и укладывает лишнюю бумагу рядом треугольником.',
    'A pleat hides a strip of paper in a zigzag of a valley and a mountain, a crimp makes the same pleat on a layered flap and bends it, and a swivel fold turns a flap about a point and lays the extra paper beside it as a triangle.',
  ),
  introduces: ['origami.pleat', 'origami.crimp', 'origami.swivel'],
  uses: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.flap', 'origami.layer'],
  tier: 'core',
  minutes: 30,
  sources: src(['lang-ods-2011', 'yoshizawa-randlett', 'kasahara-omnibus-1988'], ['lang-ods-2011', 'yoshizawa-randlett', 'kasahara-omnibus-1988']),
  sections: [
    text(
      'hook',
      'Бумажная лягушка прыгает, потому что у неё под туловищем сложена пружина, а журавлик клюёт, потому что его шея согнута ломаной линией. Обе вещи сделаны одним и тем же движением: бумагу складывают зигзагом, долиной и горой подряд. В этом уроке вы научитесь трём вариантам этого движения и поймёте, где каждый нужен.',
      'A paper frog jumps because a spring is folded under its body, and a crane pecks because its neck is bent in a broken line. Both are made with the same motion: the paper is folded in a zigzag, a valley and a mountain in a row. In this lesson you will learn three versions of this motion and see where each is needed.',
      'hook',
    ),
    text(
      'pleat',
      '[[origami.pleat|Ступенька]] — это две параллельные складки рядом: сначала долина, за ней гора. Полоса бумаги между ними ложится назад, а следующая полоса возвращается вперёд, и на листе получается ступенька, как на лестнице, если смотреть сбоку. Лист при этом становится короче на две ширины ступеньки. В схеме ступеньку рисуют двумя линиями, долиной и горой, а сбоку от модели ставят маленький зигзаг, профиль ступеньки.\n\nСтупеньку проще сложить в два приёма. Сначала сложите лист долиной по первой линии, а потом загните верхний слой обратно долиной по второй: снизу эта складка окажется горой. Обе линии удобно сделать заранее, например разделив лист пополам и ещё раз пополам.',
      'A [[origami.pleat|pleat]] is two parallel folds side by side: first a valley, then a mountain. The strip of paper between them lies back, the next strip comes forwards again, and the sheet gets a step like a staircase seen from the side. The sheet becomes shorter by two widths of the pleat. In a diagram a pleat is drawn as two lines, a valley and a mountain, and a small zigzag beside the model shows its profile.\n\nA pleat is easier to fold in two moves. First valley-fold the sheet along the first line, then fold the top layer back with a valley along the second: from below this fold is a mountain. Both lines are handy to make in advance, for example by dividing the sheet in half and in half again.',
    ),
    foldTask('task-pleat', {
      id: 'origami.task.m05-pleat',
      prompt: bi(
        'Сложите ступеньку: долина по вертикальной средней линии и гора посередине между ней и правым краем. Правая четверть листа должна снова смотреть вправо, а лист должен стать вдвое уже.',
        'Fold a pleat: a valley along the vertical centre line and a mountain halfway between it and the right edge. The right quarter of the sheet must face right again, and the sheet must become half as wide.',
      ),
      paper: { shape: 'square', front: 'paper.orange', back: 'paper.white' },
      goal: {
        ops: [
          foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('br'), name: 'axis' }),
          foldUnfold({ line: O3(L.edge('right'), L.crease('axis')), moving: P.corner('br'), name: 'quarter' }),
          valley({ line: L.crease('axis'), moving: P.corner('br'), layers: 'all' }),
          valley({ line: L.crease('quarter'), moving: P.corner('br'), layers: { top: 1 } }),
        ],
      },
      hints: [
        bi('Линия посередине между средней складкой и правым краем получается, если положить правый край на среднюю складку.', 'The line halfway between the centre crease and the right edge appears when you lay the right edge on the centre crease.'),
        bi('После первой складки правая половина лежит поверх левой; загните её верхний слой обратно по линии четверти.', 'After the first fold the right half lies over the left one; fold its top layer back along the quarter line.'),
      ],
    }),
    quiz('quiz-pleat-length', 'origami.q.m05-pleat-length'),
    text(
      'crimp',
      'Если ступеньку сложить на клапане, который состоит из двух и больше слоёв, например на шее птицы, сложенной пополам, слои нельзя положить зигзагом: внутренние окажутся снаружи. Тогда каждый слой складывают внутрь, двумя обратными складками подряд, которые вы знаете из второго модуля, и клапан сгибается вбок ломаной линией. Такая ступенька на многослойном клапане называется [[origami.crimp|изломом]]. Внутренний излом прячет зигзаг между слоями, внешний обхватывает его снаружи, и выбирают их так же, как внутреннюю и наружную обратные складки.',
      'If a pleat is folded on a flap of two or more layers, for example on a bird’s neck folded in half, the layers cannot simply lie in a zigzag: the inner ones would end up outside. So each layer is folded inside with two reverse folds in a row, which you know from the second module, and the flap bends sideways in a broken line. Such a pleat on a layered flap is called a [[origami.crimp|crimp]]. An inside crimp hides the zigzag between the layers, an outside crimp wraps it from outside, and you choose between them the same way as between inside and outside reverse folds.',
    ),
    text(
      'swivel',
      '[[origami.swivel|Поворотная складка]] нужна, когда клапан должен повернуться вокруг одной точки, а лист должен остаться плоским. Пока клапан поворачивается, бумага рядом с точкой поворота собирается, и её укладывают маленьким треугольником, который ложится под клапан или рядом с ним. В схеме поворотную складку рисуют дугообразной стрелкой вокруг точки поворота. Она часто встречается там, где клапан нужно сузить с одной стороны или наклонить, не трогая остальную модель.',
      'A [[origami.swivel|swivel fold]] is needed when a flap must turn about one point while the sheet stays flat. As the flap turns, the paper near the pivot gathers, and it is laid down as a small triangle under or beside the flap. In a diagram a swivel is drawn as a curved arrow around the pivot. It is common where a flap must be narrowed on one side or tilted without touching the rest of the model.',
    ),
    player('player-frog', 'origami.model.jumping-frog'),
    callout(
      'summary',
      'note',
      'Ступенька складывает лист зигзагом из долины и горы и укорачивает его на две ширины ступеньки. Излом делает такую же ступеньку на многослойном клапане двумя обратными складками и сгибает клапан ломаной линией. Поворотная складка поворачивает клапан вокруг точки и укладывает собравшуюся рядом бумагу треугольником, чтобы модель осталась плоской.',
      'A pleat folds the sheet in a zigzag of a valley and a mountain and shortens it by two widths of the pleat. A crimp makes the same pleat on a layered flap with two reverse folds and bends the flap in a broken line. A swivel fold turns a flap about a point and lays the paper gathered beside it as a triangle so the model stays flat.',
      undefined,
      'review',
    ),
    quiz('quiz-pleat-match', 'origami.q.m05-pleat-match'),
  ],
};
