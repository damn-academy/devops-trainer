// Giraffe (giraffe): package P5, pass 3, replacing the elephant. A giraffe
// standing in profile, folded from the bird base on the skeleton of
// _quadruped.ts: the neck stands upright and shows the yellow back of the
// paper, and a short crimp at its top gives a small head with a horn.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { FRONT_LEG, HALVE, HIND_LEG, LIE_DOWN, NARROWED, headStep, neckStep, tailStep } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

export const giraffe: ModelDef = {
  id: 'origami.model.giraffe',
  title: bi('Жираф', 'Giraffe'),
  blurb: bi(
    'Жираф в профиль: на длинных ногах стоит туловище, над передними ногами отвесно поднимается длинная жёлтая шея, а на её верху сидит маленькая голова с рожком.',
    'A giraffe in profile: the body stands on long legs, a long yellow neck rises straight up above the front legs, and a small head with a horn sits at its top.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['giraffe', 'africa', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.crimp', 'origami.colour-change'] },
  paper: square('paper.ochre', ['kami'], [15, 25], 'paper.yellow'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель появилась в третьем проходе вместо слона. Голова слона из треугольника читалась как ромб, а на доступных движку базовых формах не нашлось свободных углов у головы, из которых получились бы большие уши; без ушей хобот на профиле выглядел ещё одной ногой. Жираф узнаётся по одной примете, которую движок складывает надёжно: по очень длинной шее, стоящей отвесно над передними ногами. Базовую форму «птица» сужают, как для цапли, складывают пополам и кладут на бок: один узкий клапан опускается передней ногой, второй поднимается отвесной шеей и показывает жёлтую изнанку бумаги, а часть широкого конца уходит вниз задней ногой. Короткая ступенька у верха шеи даёт маленькую голову, а кончик над ней торчит рожком. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model appeared in the third pass in place of the elephant. The elephant’s head from a triangle read as a diamond, and the bases the engine offers had no free corners at the head to make large ears from; without ears, the trunk in profile looked like one more leg. A giraffe is recognised by one feature that the engine folds reliably: a very long neck standing straight up above the front legs. The bird base is narrowed as for the heron, folded in half and laid on its side: one narrow flap goes down as the front leg, the other rises as the upright neck and shows the yellow back of the paper, and part of the wide end goes down as the hind leg. A short crimp at the top of the neck gives a small head, and the tip above it sticks up as a horn. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    LIE_DOWN,
    FRONT_LEG,
    neckStep(
      [0.135, 0.353],
      bi(
        'Поднимите второй узкий клапан внутренним обратным сгибом по крутой линии, которая идёт от спины над передней ногой вниз и влево. Клапан встанет отвесно над передней ногой: это длинная шея, и снаружи у неё оказалась жёлтая изнанка бумаги.',
        'Raise the second narrow flap with an inside reverse fold along a steep line that runs from the back above the front leg down and to the left. The flap stands straight up above the front leg: this is the long neck, and the yellow back of the paper is now on its outside.',
      ),
      bi('Жёлтая шея стоит отвесно над передней ногой, и её высота почти равна длине туловища.', 'The yellow neck stands straight up above the front leg, and its height almost equals the length of the body.'),
      [0.27, 0.5],
    ),
    HIND_LEG,
    headStep(
      0.8,
      0.9,
      bi(
        'Сложите голову короткой ступенькой у самого верха шеи: две обратные складки подряд через все слои, по двум параллельным косым линиям. Между ними получится маленькая голова, повёрнутая вперёд, а кончик шеи над ней останется торчать рожком.',
        'Crimp the head with a short step at the very top of the neck: two reverse folds in a row through all the layers, along two parallel slanted lines. Between them you get a small head turned forwards, and the tip of the neck above it still sticks up as a horn.',
      ),
      bi('Маленькая голова смотрит вперёд, а над ней торчит короткий рожок.', 'The small head points forwards, and a short horn sticks up above it.'),
      0.16,
    ),
    tailStep(
      bi(
        'Опустите острый кончик, который торчит назад над задней ногой, наружной обратной складкой: оберните его слои вокруг кончика по косой линии, чтобы он повис назад и вниз. Это хвост.',
        'Lower the sharp tip that sticks out backwards above the hind leg with an outside reverse fold: wrap its layers around the tip along a slanted line so that it hangs back and down. This is the tail.',
      ),
      bi('Хвост висит назад и вниз и не касается задней ноги.', 'The tail hangs back and down and does not touch the hind leg.'),
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.3364, 0.3947], [0.3364, 0.1172], [0.3938, 0.4062], [0.3364, 0.4636], [0.2366, 0.4636], [0.2092, 0.7845], [0.2927, 0.7674], [0.2946, 0.7688], [0.2938, 0.7774], [0.2929, 0.7695], [0.2075, 0.8054], [0.1854, 0.7894], [0.149, 0.4636], [-0.1199, 0.4636], [-0.2083, 0.4185], [-0.2358, 0.304], [-0.1655, 0.4008], [-0.107, 0.3766], [-0.02, 0.1664], [-0.02, 0.3405], [0.0072, 0.3293]] } },
};
