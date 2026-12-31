// Lesson «Блинчик, мельница, шкаф» (plan §7, М5 п. 2): three bases folded
// with simple folds, the windmill from the cupboard made both ways; the
// pinwheel and the fortune teller as their first models.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O3 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, mcq, options, player, quiz, src, text } from './shared';

export const BASES_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m05-bases-match',
    kind: 'match',
    prompt: bi('Сопоставьте базовую форму с тем, как её складывают', 'Match each base with the way it is folded'),
    pairs: [
      { id: 'blintz', left: bi('блинчик', 'blintz base'), right: bi('все четыре угла загнуты к центру', 'all four corners folded to the centre') },
      { id: 'cupboard', left: bi('шкаф', 'cupboard base'), right: bi('два противоположных края загнуты к средней линии', 'two opposite edges folded to the centre line') },
      { id: 'windmill', left: bi('мельница', 'windmill base'), right: bi('шкаф в обе стороны, углы вытянуты и расплющены', 'the cupboard both ways, corners pulled out and squashed') },
    ],
    concepts: ['origami.blintz-base', 'origami.cupboard-base', 'origami.windmill-base'],
  },
  mcq(
    'origami.q.m05-blintz-area',
    bi('Из квадрата со стороной 20\u00a0см сложили блинчик. Какой стороны получился квадрат?', 'A blintz base was folded from a 20\u00a0cm square. What is the side of the resulting square?'),
    options(
      [bi('Около 14\u00a0см.', 'About 14\u00a0cm.'), bi('Площадь блинчика вдвое меньше площади листа, поэтому его сторона меньше в √2 раз: 20 / 1,41 ≈ 14,1\u00a0см.', 'The blintz has half the area of the sheet, so its side is smaller by a factor of √2: 20 / 1.41 ≈ 14.1\u00a0cm.')],
      [bi('10\u00a0см.', '10\u00a0cm.'), bi('Стороной 10\u00a0см был бы квадрат, сложенный пополам дважды. Углы блинчика доходят до центра, а его стороны идут между серединами сторон листа.', 'A side of 10\u00a0cm would come from a square folded in half twice. The corners of a blintz reach the centre, and its sides run between the midpoints of the sheet’s sides.')],
      [bi('20\u00a0см, ведь загнуты только углы.', '20\u00a0cm, since only the corners are folded.'), bi('Загнутые углы забирают у квадрата его вершины, и новая сторона соединяет середины старых сторон, поэтому она короче.', 'The folded corners take away the square’s vertices, and the new side joins the midpoints of the old sides, so it is shorter.')],
    ),
    ['origami.blintz-base'],
  ),
];

export const bases: Lesson = {
  id: 'origami.blintz-windmill-cupboard',
  block: 'origami',
  title: bi('Блинчик, мельница и шкаф', 'The blintz, windmill and cupboard bases'),
  summary: bi(
    'Три базовые формы складываются одними долинами от краёв и центра листа: блинчик загибает углы к центру, шкаф загибает края к средней линии, а мельница получается из шкафа, сложенного в обе стороны.',
    'Three bases are folded with valleys from the edges and the centre of the sheet: the blintz folds the corners to the centre, the cupboard folds the edges to the centre line, and the windmill comes from the cupboard made both ways.',
  ),
  introduces: ['origami.blintz-base', 'origami.windmill-base', 'origami.cupboard-base'],
  uses: ['origami.base', 'origami.reference-point', 'origami.squash', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src(['kasahara-omnibus-1988', 'randlett-1961', 'paper-fortune-teller-wiki'], ['kasahara-omnibus-1988', 'randlett-1961', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'Ребёнок просит сделать вертушку, которая крутится на ветру, а вы помните только, что у неё четыре лопасти. Вертушку складывают из базовой формы «мельница», мельницу — из «шкафа», а шкаф — двумя складками от краёв к середине. Если знать эту цепочку, вертушка складывается за пять минут без схемы. В этом уроке вы сложите три базовые формы, которые используют больше всего простых моделей, и увидите, как одна вырастает из другой.',
      'A child asks for a pinwheel that spins in the wind, and you only remember that it has four blades. The pinwheel is folded from the windmill base, the windmill from the cupboard base, and the cupboard with two folds from the edges to the middle. If you know this chain, the pinwheel takes five minutes without a diagram. In this lesson you will fold the three bases that the most simple models use, and see how one grows out of another.',
      'hook',
    ),
    text(
      'blintz',
      'Начнём с [[origami.blintz-base|блинчика]]. Сделайте предварительные складки по обеим диагоналям, чтобы найти центр, и загните к нему все четыре угла. Получится квадрат, повёрнутый на 45° и вдвое меньший по площади, а на его лицевой стороне окажутся четыре треугольных клапана, которые сходятся в центре. Название пришло из кухни: так заворачивают начинку в блин.\n\nБлинчик удобен тем, что его можно повторять: если перевернуть его и снова загнуть углы к центру, получится квадрат ещё вдвое меньше, а клапанов станет больше. Так складывают традиционную гадалку, или «солонку», которую дети надевают на пальцы. Ещё блинчик служит началом коробки масу, которую мы сложим в следующем модуле.',
      'Let us start with the [[origami.blintz-base|blintz base]]. Precrease both diagonals to find the centre, and fold all four corners to it. The result is a square turned by 45° with half the area, and on its front lie four triangular flaps that meet at the centre. The name comes from the kitchen: a blintz is a pancake folded around its filling this way.\n\nThe blintz is useful because it can be repeated: turn it over and fold the corners to the centre again, and you get a square half as big again, with more flaps. This is how the traditional fortune teller is folded, the one children wear on their fingers. The blintz also starts the masu box, which we will fold in the next module.',
    ),
    player('player-blintz', 'origami.base.blintz', { mode: 'build' }),
    text(
      'cupboard',
      '[[origami.cupboard-base|Шкаф]] складывают от средней линии. Сложите лист пополам и разверните, а затем загните левый и правый края к этой складке. Две створки сойдутся посередине, как двери шкафа, а лист станет вдвое уже. Обратите внимание, что здесь опорная линия одна, и обе створки кладут на неё: если средняя складка сделана точно, обе створки выйдут одинаковой ширины.',
      'The [[origami.cupboard-base|cupboard base]] is folded from the centre line. Fold the sheet in half and unfold it, then fold the left and right edges to that crease. The two flaps meet in the middle like cupboard doors, and the sheet becomes half as wide. Notice that there is one reference line here and both flaps are laid on it: if the centre crease is accurate, both flaps come out the same width.',
    ),
    foldTask('task-cupboard', {
      id: 'origami.task.m05-cupboard',
      prompt: bi(
        'Сложите шкаф: сначала сделайте предварительную складку пополам вертикально, затем загните левый и правый края к ней.',
        'Fold the cupboard base: first precrease the sheet in half vertically, then fold the left and right edges to that crease.',
      ),
      paper: { shape: 'square', front: 'paper.blue', back: 'paper.white' },
      goal: {
        ops: [
          foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), name: 'axis' }),
          valley({ line: O3(L.edge('left'), L.crease('axis')), moving: P.corner('bl') }),
          valley({ line: O3(L.edge('right'), L.crease('axis')), moving: P.corner('br') }),
        ],
      },
      hints: [
        bi('Средняя линия соединяет середины верхней и нижней сторон.', 'The centre line joins the midpoints of the top and bottom sides.'),
        bi('Чтобы положить край на складку, перетащите край на линию складки, а не угол на точку.', 'To lay an edge on a crease, drag the edge onto the crease line, not a corner onto a point.'),
      ],
    }),
    text(
      'windmill',
      '[[origami.windmill-base|Мельница]] получается из шкафа, сложенного в обе стороны. Сложите шкаф, разверните его, поверните лист на 90° и сложите шкаф ещё раз, а затем снова разверните. Лист разделён складками на сетку из шестнадцати квадратиков. Теперь сложите шкаф третий раз и, не разворачивая, вытяните наружу углы, спрятанные под створками: каждый угол выходит треугольником, а под ним бумага расплющивается. Этот приём вы знаете из второго модуля, он называется [[origami.squash|расплющиванием]]. Когда вытянуты все четыре угла, у формы четыре [[origami.flap|клапана]], и если загнуть два противоположных в одну сторону, а два других в другую, они встанут по кругу, как крылья мельницы.',
      'The [[origami.windmill-base|windmill base]] comes from the cupboard made both ways. Fold the cupboard, unfold it, turn the sheet by 90° and fold the cupboard again, then unfold it once more. The creases divide the sheet into a grid of sixteen small squares. Now fold the cupboard a third time and, without unfolding, pull out the corners hidden under the flaps: each corner comes out as a triangle, and the paper under it is flattened. You know this move from the second module as the [[origami.squash|squash fold]]. When all four corners are out, the form has four [[origami.flap|flaps]], and if you fold two opposite ones one way and the other two the other way, they stand around the centre like the sails of a windmill.',
    ),
    player('player-windmill', 'origami.base.windmill', { mode: 'build' }),
    text(
      'pinwheel',
      'Вертушка — это мельница, у которой все четыре клапана повёрнуты в одну сторону по кругу. Сложите её по схеме ниже и приколите центр булавкой к палочке так, чтобы лопасти свободно вращались. Если вертушка крутится плохо, проверьте, одинаковы ли лопасти: чаще всего одна из них короче, потому что шкаф во второй раз сложили неточно.',
      'A pinwheel is a windmill with all four flaps turned the same way around the centre. Fold it from the diagram below and pin its centre to a stick so the blades turn freely. If the pinwheel spins badly, check whether the blades are equal: most often one of them is shorter because the second cupboard was folded inaccurately.',
    ),
    player('player-pinwheel', 'origami.model.pinwheel'),
    player('player-fortune', 'origami.model.fortune-teller', { levels: ['intermediate', 'experienced'] }),
    text(
      'boats',
      'Из мельницы складывают и лодки, и они старше вертушки на бумаге: двойную лодку и лодку с парусом нарисовал французский карикатурист Гранвиль ещё в 1832 году. Чтобы получить двойную лодку, сложите мельницу пополам горой по линии, которая проходит через кончики клапанов. Клапаны лягут попарно и станут острыми концами корпуса, а средний квадрат станет его бортом. Если после этого отогнуть один передний клапан вниз, так чтобы его кончик вышел за сгиб, над корпусом встанет треугольный парус. В Японии эту модель называют лодкой-обманкой: человек держит лодку за парус и закрывает глаза, вы опускаете два уголка корпуса, и когда он открывает глаза, у него в руке уже нос лодки.',
      'Boats are folded from the windmill too, and on paper they are older than the pinwheel: the French caricaturist Grandville drew the double boat and the boat with sail as early as 1832. To get the double boat, mountain fold the windmill in half along the line through the points of the flaps. The flaps fold together in pairs and become the pointed ends of the hull, and the middle square becomes its side. If you then fold one front flap down so that its point comes out past the fold, a triangular sail stands above the hull. In Japan this model is called the trick boat: someone holds the boat by its sail and closes their eyes, you fold down two corners of the hull, and when they open their eyes they are holding the bow of the boat.',
    ),
    player('player-double-boat', 'origami.model.double-boat'),
    player('player-trick-boat', 'origami.model.trick-boat'),
    callout(
      'summary',
      'note',
      'Блинчик загибает четыре угла к центру и даёт квадрат вдвое меньшей площади. Шкаф загибает два противоположных края к средней линии. Мельница получается из шкафа, сложенного в обе стороны: углы вытягивают из-под створок и расплющивают. Все три формы складываются от опорных точек листа, поэтому их точность зависит от первых складок, по диагоналям или пополам.',
      'The blintz folds four corners to the centre and gives a square of half the area. The cupboard folds two opposite edges to the centre line. The windmill comes from the cupboard made both ways: the corners are pulled out from under the flaps and squashed. All three are folded from the sheet’s reference points, so their accuracy depends on the first creases, along the diagonals or in half.',
      undefined,
      'review',
    ),
    quiz('quiz-bases', 'origami.q.m05-bases-match', 'origami.q.m05-blintz-area'),
  ],
};
