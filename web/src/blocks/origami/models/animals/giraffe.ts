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
    'Жираф стоит в профиль: туловище держится на длинных ногах, над передними ногами отвесно поднимается длинная жёлтая шея, а на её верху сидит маленькая голова с рожком.',
    'A giraffe in profile: the body stands on long legs, a long yellow neck rises straight up above the front legs, and a small head with a horn sits at its top.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['giraffe', 'africa', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.crimp', 'origami.colour-change'] },
  paper: square('paper.ochre', ['kami'], [15, 25], 'paper.yellow'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Жирафа узнают по одной примете: по очень длинной шее, которая стоит отвесно над передними ногами. Базовую форму «птица» сужают, как для цапли, сгибают пополам и кладут на бок: один узкий клапан опускается передней ногой, второй поднимается отвесной шеей и показывает жёлтую изнанку бумаги, а часть широкого конца уходит вниз задней ногой. Короткая ступенька у верха шеи, сложенная двойной обратной складкой, даёт маленькую голову, а кончик над ней торчит рожком.',
    'A giraffe is recognised by one feature: a very long neck standing straight up above the front legs. The bird base is narrowed as for the heron, folded in half and laid on its side: one narrow flap goes down as the front leg, the other rises as the upright neck and shows the yellow back of the paper, and part of the wide end goes down as the hind leg. A short crimp at the top of the neck gives a small head, and the tip above it sticks up as a horn.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    LIE_DOWN,
    FRONT_LEG,
    neckStep(
      [0.135, 0.353],
      bi(
        'Поднимите второй узкий клапан внутренней обратной складкой по крутой линии, которая идёт от спины над передней ногой вниз и влево. Клапан встанет отвесно над передней ногой и станет длинной шеей, а снаружи у неё окажется жёлтая изнанка бумаги.',
        'Raise the second narrow flap with an inside reverse fold along a steep line that runs from the back above the front leg down and to the left. The flap stands straight up above the front leg and becomes the long neck, and the yellow back of the paper is now on its outside.',
      ),
      bi('Жёлтая шея стоит отвесно над передней ногой, и её высота почти равна длине туловища.', 'The yellow neck stands straight up above the front leg, and its height almost equals the length of the body.'),
      [0.27, 0.5],
    ),
    HIND_LEG,
    headStep(
      0.8,
      0.9,
      bi(
        'Сложите голову у самого верха шеи двойной обратной складкой: согните все слои по двум параллельным косым линиям в противоположные стороны, чтобы получилась короткая ступенька. Между этими линиями получится маленькая голова, повёрнутая вперёд, а кончик шеи над ней останется торчать рожком.',
        'Crimp the head with a short step at the very top of the neck: two reverse folds in a row through all the layers, along two parallel slanted lines. Between them you get a small head turned forwards, and the tip of the neck above it still sticks up as a horn.',
      ),
      bi('Маленькая голова смотрит вперёд, а над ней торчит короткий рожок.', 'The small head points forwards, and a short horn sticks up above it.'),
      0.16,
    ),
    tailStep(
      bi(
        'Опустите острый кончик, который торчит назад над задней ногой, наружной обратной складкой: раскройте его слои и оберните их снаружи вокруг кончика по косой линии, чтобы он повис назад и вниз и стал хвостом.',
        'Lower the sharp tip that sticks out backwards above the hind leg with an outside reverse fold: wrap its layers around the tip along a slanted line so that it hangs back and down and becomes the tail.',
      ),
      bi('Хвост висит назад и вниз и не касается задней ноги.', 'The tail hangs back and down and does not touch the hind leg.'),
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.3364, 0.3947], [0.3364, 0.1172], [0.3938, 0.4062], [0.3364, 0.4636], [0.2366, 0.4636], [0.2092, 0.7845], [0.2927, 0.7674], [0.2946, 0.7688], [0.2938, 0.7774], [0.2929, 0.7695], [0.2075, 0.8054], [0.1854, 0.7894], [0.149, 0.4636], [-0.1199, 0.4636], [-0.2083, 0.4185], [-0.2358, 0.304], [-0.1655, 0.4008], [-0.107, 0.3766], [-0.02, 0.1664], [-0.02, 0.3405], [0.0072, 0.3293]] } },
};
