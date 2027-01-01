// Practice lessons of module 2 on real paper (plan §7, module 2, lesson 8):
// the swan, the whale, the seal and the fox; the waterbomb and the crane; the
// frog, the lily and the iris from the frog base. Each model in the player
// with the self-check after every step and the photo check at the end.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { BLOCK, NB, photo, player, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const labKiteAnimals: Lesson = {
  id: 'origami.lab-kite-animals',
  block: BLOCK,
  title: bi('Практика: лебедь, кит, тюлень и лиса', 'Practice: the swan, the whale, the seal and the fox'),
  summary: bi(
    'Четыре модели из простых баз: лебедь из «воздушного змея» с внутренней обратной складкой головы, кит и тюлень из того же «змея» и мордочка лисы из треугольника.',
    'Four models from simple bases: the swan from the kite base with an inside reverse fold for the head, the whale and the seal from the same kite base, and the fox face from a triangle.',
  ),
  introduces: [],
  uses: ['origami.kite-base', 'origami.fish-base', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.flap'],
  tier: 'core',
  minutes: 40,
  sources: src([S1.pphpSwan, S1.pphpWhale, S1.pphpFoxFace, S1.giladTraditional]),
  sections: [
    text(
      'hook',
      `Возьмите четыре квадрата со стороной 15${NB}см: белый или голубой для лебедя, серый или синий для кита, серый для тюленя, рыжий для лисы. Все четыре модели короткие, и в каждой есть приём из этого модуля, поэтому они хорошо проверяют, держатся ли в руках базы и обратные складки. Лебедя напечатал первым японский мастер Исао Хонда в 1944 году, кит известен по изданию 1960 года, а мордочка лисы появилась в японском пособии для детских садов 1878 года; авторы этих трёх моделей неизвестны, и база Гилада Аарони числит их традиционными, а тюленя придумали для курса.`,
      `Take four squares with a side of 15${NB}cm: white or light blue for the swan, grey or blue for the whale, grey for the seal, orange for the fox. All four models are short, and each contains a move from this module, so they test well whether your hands have learnt the bases and the reverse folds. The swan was first printed by the Japanese folder Isao Honda in 1944, the whale is known from a publication of 1960, and the fox face appeared in a Japanese kindergarten manual of 1878; the authors of these three are unknown, and Gilad Aharoni’s database lists them as traditional, while the seal was designed for the course.`,
      'hook',
    ),
    ...player('swan-player', 'origami.model.swan'),
    photo('swan-photo', 'origami.model.swan'),
    ...player('whale-player', 'origami.model.whale'),
    photo('whale-photo', 'origami.model.whale'),
    text(
      'seal',
      'Тюлень придуман для курса и вырос из того же простого кита. Воздушного змея складывают пополам так же, но острый конец сначала сужают ещё раз, и он становится не хвостом, а длинной шеей. Шею поднимают почти отвесно внутренней обратной складкой, второй обратной складкой поворачивают вперёд голову, а третьей поднимают задние ласты. Если вы сложили кита, тюленя вы сложите минут за десять: новые здесь только места обратных складок.',
      'The seal was designed for the course and grew out of the same simple whale. The kite is folded in half in the same way, but its sharp end is first narrowed once more, and it becomes a long neck rather than a tail. The neck is raised almost upright with an inside reverse fold, a second reverse fold turns the head forward, and a third lifts the hind flippers. If you have folded the whale, the seal takes about ten minutes: only the places of the reverse folds are new.',
    ),
    ...player('seal-player', 'origami.model.seal'),
    photo('seal-photo', 'origami.model.seal'),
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

export const labFrogLily: Lesson = {
  id: 'origami.lab-frog-lily',
  block: BLOCK,
  title: bi('Практика: лягушка, лилия и ирис', 'Practice: the frog, the lily and the iris'),
  summary: bi(
    'Три традиционные модели из базовой формы «лягушка»: лягушка с четырьмя лапами, лилия с четырьмя лепестками, загнутыми наружу, и ирис, который отличается от лилии последними шагами.',
    'Three traditional models from the frog base: the frog with four legs, the lily with four petals curled outwards, and the iris, which differs from the lily in its last steps.',
  ),
  introduces: [],
  uses: ['origami.frog-base', 'origami.squash', 'origami.petal-fold', 'origami.inside-reverse', 'origami.outside-reverse', 'origami.repeat-symbol'],
  tier: 'core',
  minutes: 40,
  sources: src([S1.pphpLily, S1.giladTraditional]),
  sections: [
    text(
      'hook',
      `Возьмите три квадрата со стороной 15–20${NB}см: зелёный для лягушки, белый или жёлтый для лилии, фиолетовый или синий для ириса. Все три модели начинаются с одной и той же базовой формы «лягушка», поэтому её первые шаги вы повторите трижды, и к третьей модели руки будут складывать её почти без схемы. Самая ранняя известная иллюстрация лилии есть в японском собрании «Кан-но мадо», которое относят примерно к 1845 году, ирис — тот же цветок с другой концовкой, и авторы всех трёх моделей неизвестны. Если времени мало, сложите сегодня лягушку и лилию, а ирис оставьте на следующий раз.`,
      `Take three squares with a side of 15–20${NB}cm: green for the frog, white or yellow for the lily, purple or blue for the iris. All three models start from the same frog base, so you will repeat its first steps three times, and by the third model your hands will fold it almost without the diagram. The earliest known picture of the lily is in the Japanese collection *Kan no Mado*, dated to about 1845, the iris is the same flower with a different finish, and the authors of all three models are unknown. If you are short of time, fold the frog and the lily today and leave the iris for next time.`,
      'hook',
    ),
    ...player('frog-player', 'origami.model.frog-traditional'),
    photo('frog-photo', 'origami.model.frog-traditional'),
    text(
      'lily-intro',
      'У лилии четыре лепестка, и все четыре должны выйти одинаковыми. Поэтому складывайте базу аккуратно, ведь ошибка первых складок здесь видна сильнее, чем у лягушки.',
      'The lily has four petals, and all four must come out equal. So fold the base carefully: an error in the first folds shows more here than in the frog.',
    ),
    ...player('lily-player', 'origami.model.lily'),
    photo('lily-photo', 'origami.model.lily'),
    text(
      'iris-intro',
      'Ирис складывают из той же базы, что и лилию, но лепестки в конце не скручивают на карандаше, а резко отгибают назад от трети их длины, и цветок раскрывается плоскими лепестками. Сравните последние шаги двух моделей, а всё остальное у них общее.',
      'The iris is folded from the same base as the lily, but at the end its petals are not curled round a pencil but bent back sharply from a third of their length, and the flower opens with flat petals. Compare the last steps of the two models: everything else they share.',
    ),
    ...player('iris-player', 'origami.model.iris'),
    photo('iris-photo', 'origami.model.iris'),
  ],
};
