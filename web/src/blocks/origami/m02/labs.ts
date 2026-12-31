// Practice lessons of module 2 on real paper (plan §7, module 2, lesson 8):
// the swan, the whale and the fox; the waterbomb and the crane. Each model in the player with the self-check after
// every step and the photo check at the end.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { BLOCK, NB, photo, player, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const labKiteAnimals: Lesson = {
  id: 'origami.lab-kite-animals',
  block: BLOCK,
  title: bi('Практика: лебедь, кит и лиса', 'Practice: the swan, the whale and the fox'),
  summary: bi(
    'Три модели из простых баз: лебедь из «воздушного змея» с внутренней обратной складкой головы, кит из того же «змея» и мордочка лисы из треугольника.',
    'Three models from simple bases: the swan from the kite base with an inside reverse fold for the head, the whale from the same kite base, and the fox face from a triangle.',
  ),
  introduces: [],
  uses: ['origami.kite-base', 'origami.fish-base', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.pphpSwan, S1.pphpWhale, S1.pphpFoxFace, S1.giladTraditional]),
  sections: [
    text(
      'hook',
      `Возьмите три квадрата со стороной 15${NB}см: белый или голубой для лебедя, серый или синий для кита, рыжий для лисы. Все три модели короткие, и в каждой есть приём из этого модуля, поэтому они хорошо проверяют, держатся ли в руках базы и обратные складки. Лебедя напечатал первым японский мастер Исао Хонда в 1944 году, кит известен по изданию 1960 года, а мордочка лисы появилась в японском пособии для детских садов 1878 года; авторы всех трёх неизвестны, и база Гилада Аарони числит их традиционными.`,
      `Take three squares with a side of 15${NB}cm: white or light blue for the swan, grey or blue for the whale, orange for the fox. All three models are short, and each contains a move from this module, so they test well whether your hands have learnt the bases and the reverse folds. The swan was first printed by the Japanese folder Isao Honda in 1944, the whale is known from a publication of 1960, and the fox face appeared in a Japanese kindergarten manual of 1878; the authors of all three are unknown, and Gilad Aharoni’s database lists them as traditional.`,
      'hook',
    ),
    ...player('swan-player', 'origami.model.swan'),
    photo('swan-photo', 'origami.model.swan'),
    ...player('whale-player', 'origami.model.whale'),
    photo('whale-photo', 'origami.model.whale'),
    ...player('fox-player', 'origami.model.simple-fox'),
    photo('fox-photo', 'origami.model.simple-fox'),
  ],
};

export const labCrane: Lesson = {
  id: 'origami.lab-crane',
  block: BLOCK,
  title: bi('Практика: бомбочка и журавль', 'Practice: the waterbomb and the crane'),
  summary: bi(
    'Надувная бомбочка из базовой формы «бомбочка» и журавль из базовой формы «птица», каждый на настоящей бумаге с самопроверкой после каждого шага.',
    'The inflatable waterbomb from the waterbomb base and the crane from the bird base, each on real paper with a self-check after every step.',
  ),
  introduces: [],
  uses: ['origami.waterbomb-base', 'origami.bird-base', 'origami.petal-fold', 'origami.inside-reverse', 'origami.inflate'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.pphpWaterbomb, S1.pphpCrane, S1.giladTraditional]),
  sections: [
    text(
      'hook',
      'Бомбочка и журавль — две самые известные традиционные модели, и обе кончаются тем, что плоская модель становится объёмной: бомбочку надувают, у журавля раскрывают крылья. Сложите сначала бомбочку, она короче, а потом журавля. Если журавль не получится с первого раза, сложите его ещё раз: на втором листе руки уже помнят лепесток, и модель выходит заметно ровнее.',
      'The waterbomb and the crane are the two best-known traditional models, and both end with the flat model becoming three-dimensional: the waterbomb is inflated, the crane opens its wings. Fold the waterbomb first, since it is shorter, and then the crane. If the crane does not work the first time, fold it once more: on the second sheet your hands already remember the petal fold, and the model comes out noticeably neater.',
      'hook',
    ),
    ...player('waterbomb-player', 'origami.model.waterbomb'),
    photo('waterbomb-photo', 'origami.model.waterbomb'),
    ...player('crane-player', 'origami.model.crane'),
    photo('crane-photo', 'origami.model.crane'),
  ],
};
