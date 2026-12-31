// Lesson 2 of module 2 «Воздушный змей и рыба» (plan §7, module 2, lesson
// 2): the kite base and the fish base; virtual folding of the kite base;
// the swan and the whale in the player.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, learn, mcq, options, player, quiz, task, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const KITE_FISH_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.kite-what',
    bi('Квадрат повёрнут углом вверх, по вертикальной диагонали есть след. Вы кладёте левую нижнюю и правую нижнюю стороны на этот след. Что получилось?', 'A square is turned point up, with a crease along the vertical diagonal. You lay the lower left and lower right sides on that crease. What have you made?'),
    options(
      [bi('Базовая форма «воздушный змей»: вытянутый ромб с острым нижним углом.', 'The kite base: an elongated diamond with a sharp bottom corner.'), bi('Две стороны легли на диагональ, нижний угол стал острым, и форма похожа на воздушного змея.', 'Two sides lay on the diagonal, the bottom corner became sharp, and the shape looks like a kite.')],
      [bi('Базовая форма «рыба».', 'The fish base.'), bi('Рыба получается из двух змеев, сложенных с обоих концов диагонали. Здесь складки сделаны только с одной стороны.', 'The fish comes from two kites folded at both ends of the diagonal. Here the folds were made at one end only.')],
      [bi('Треугольник.', 'A triangle.'), bi('Треугольник получается складкой угла на угол. Стороны, положенные на диагональ, дают четырёхугольник с одним острым углом.', 'A triangle comes from folding corner to corner. Sides laid on the diagonal give a quadrilateral with one sharp corner.')],
    ),
    ['origami.kite-base'],
  ),
  mcq(
    'origami.q.fish-flaps',
    bi('Чем базовая форма «рыба» отличается от «воздушного змея»?', 'How does the fish base differ from the kite base?'),
    options(
      [bi('Змея складывают с обоих концов диагонали и излишки у двух тупых углов отгибают в клапаны.', 'The kite is folded at both ends of the diagonal, and the surplus at the two obtuse corners is folded into flaps.'), bi('У рыбы два острых конца и два маленьких клапана по бокам, из которых получаются плавники.', 'The fish has two sharp ends and two small flaps at the sides, which become fins.')],
      [bi('Рыбу складывают из прямоугольника.', 'The fish is folded from a rectangle.'), bi('Обе базы складывают из квадрата. Различие в том, что у рыбы стороны кладут на диагональ с обоих концов.', 'Both bases are folded from a square. The difference is that the fish lays the sides on the diagonal at both ends.')],
      [bi('Ничем: это два названия одной формы, просто в японских книгах её называют рыбой, а в европейских воздушным змеем.', 'In nothing: these are two names of one shape, which Japanese books call the fish base and European books call the kite base.'), bi('У змея один острый угол и нет клапанов, а у рыбы два острых угла и два клапана.', 'The kite has one sharp corner and no flaps, while the fish has two sharp corners and two flaps.')],
    ),
    ['origami.fish-base', 'origami.kite-base'],
  ),
];

export const kiteFish: Lesson = {
  id: 'origami.kite-fish',
  block: BLOCK,
  title: bi('Воздушный змей и рыба', 'The kite base and the fish base'),
  summary: bi(
    'Базовая форма «воздушный змей» получается, когда две стороны квадрата кладут на диагональ, а «рыба» — когда то же делают с обоих концов диагонали и излишки отгибают в клапаны. Из змея складывают лебедя, из рыбы — кита.',
    'The kite base forms when two sides of a square are laid on the diagonal, and the fish base when the same is done at both ends of the diagonal and the surplus is folded into flaps. The kite gives a swan, the fish a whale.',
  ),
  introduces: ['origami.kite-base', 'origami.fish-base'],
  uses: ['origami.base', 'origami.flap', 'origami.precrease', 'origami.landmark', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 25,
  sources: src([S1.giladTraditional, S1.yrSystem, S1.pphpWhale], [S1.ruOrigami, S1.giladTraditional, S1.pphpWhale]),
  sections: [
    text(
      'hook',
      'Самая простая базовая форма складывается за три движения и уже даёт острый угол, из которого можно сделать шею, хвост или клюв. Её называют «воздушным змеем», потому что она похожа на ромбовидного змея, которого запускают на верёвке. Если сложить такого же змея с другого конца листа, получится «рыба» с двумя острыми концами и двумя маленькими плавниками.\n\nВ этом уроке вы сложите обе базы на виртуальном листе и посмотрите, как из змея выходит лебедь, а из рыбы — кит. Обе модели вы потом сложите из бумаги в практическом уроке модуля.',
      'The simplest base takes three movements and already gives a sharp corner, which can become a neck, a tail or a beak. It is called the kite base because it looks like a diamond-shaped kite flown on a string. Fold the same kite from the other end of the sheet, and you get the fish base, with two sharp ends and two small fins.\n\nIn this lesson you will fold both bases on the virtual sheet and watch the kite turn into a swan and the fish into a whale. You will fold both models from paper in the practice lesson of the module.',
      'hook',
    ),
    text(
      'kite',
      'Чтобы сложить [[origami.kite-base|воздушного змея]], положите квадрат белой стороной вверх и поверните его углом к себе, как ромб. Сделайте предварительную складку по вертикальной диагонали, от верхнего угла к нижнему. Теперь опустите левую нижнюю сторону на этот след так, чтобы она легла вдоль него от нижнего угла, и прогладьте; то же сделайте с правой нижней стороной. Обе стороны легли на диагональ, и нижний угол квадрата стал острым, в 45 градусов вместо 90.\n\nЗдесь работают опорные линии из первого модуля: складку задаёт не точка, а линия, на которую нужно положить край. Держите нижний угол пальцем, ведите край к следу и проглаживайте сгиб от нижнего угла вверх: если край ляжет точно на след, боковой угол листа тоже окажется точно на нём, и это лучшая проверка шага.',
      'To fold the [[origami.kite-base|kite base]], lay the square white side up and turn it with a corner towards you, like a diamond. Precrease the vertical diagonal, from the top corner to the bottom one. Now bring the lower left side onto that crease so that it lies along it from the bottom corner, and crease; do the same with the lower right side. Both sides now lie on the diagonal, and the bottom corner of the square has become sharp, 45 degrees instead of 90.\n\nThe reference lines of the first module are at work here: the fold is set not by a point but by a line onto which an edge must be laid. Hold the bottom corner with a finger, bring the edge to the crease and crease the fold from the bottom corner upwards: if the edge lies exactly on the crease, the side corner of the sheet lands exactly on it too, and that is the best check of the step.',
    ),
    text(
      'try-intro',
      'Сложите змея на виртуальном листе. Засчитывается любой змей, с острым углом вверху, внизу или сбоку, если обе стороны лежат на одной диагонали.',
      'Fold the kite on the virtual sheet. Any kite counts, with its sharp corner at the top, the bottom or the side, as long as both sides lie on one diagonal.',
      'try',
    ),
    task('try-kite', {
      start: 'square',
      goal: { model: 'origami.base.kite', step: -1 },
      prompt: bi('Сложите базовую форму «воздушный змей».', 'Fold the kite base.'),
      hints: [
        bi('Сначала нужен след одной диагонали: сложите угол на угол и разверните.', 'First you need the crease of one diagonal: fold corner to corner and unfold.'),
        bi('Теперь положите на этот след две соседние стороны листа, которые сходятся в одном углу.', 'Now lay on that crease the two neighbouring sides of the sheet that meet at one corner.'),
      ],
    }),
    text(
      'swan',
      'Из змея складывают лебедя. Острый угол змея станет шеей и головой: его сужают ещё раз, кладя края на диагональ, потом сгибают шею вверх, а голову вниз. Тупой угол с другой стороны станет хвостом. Посмотрите шаги лебедя в плеере: первые три шага — это змей, которого вы только что сложили.',
      'The kite gives a swan. The sharp corner of the kite becomes the neck and the head: it is narrowed once more by laying the edges on the diagonal, then the neck is folded up and the head down. The blunt corner at the other end becomes the tail. Watch the swan’s steps in the player: the first three steps are the kite you have just folded.',
      'practice',
    ),
    learn('swan-learn', 'origami.model.swan'),
    text(
      'fish',
      'Теперь сложите змея с обоих концов. Сделайте след обеих диагоналей, сложите змея к нижнему углу, разверните его и сложите такого же змея к верхнему углу, а потом снова сложите нижнего. Бумага у боковых углов не поместится и встанет торчком: прижмите её так, чтобы излишки сложились в два маленьких треугольных клапана, направленных вниз. Это базовая форма [[origami.fish-base|«рыба»]]: у неё два острых конца, верхний и нижний, и два клапана по бокам.',
      'Now fold the kite at both ends. Precrease both diagonals, fold the kite towards the bottom corner, unfold it, fold the same kite towards the top corner, and then fold the bottom one again. The paper at the side corners will not fit and will stand up: press it flat so that the surplus folds into two small triangular flaps pointing down. This is the [[origami.fish-base|fish base]]: two sharp ends, top and bottom, and two flaps at the sides.',
    ),
    text(
      'whale-intro',
      'Кита складывают не из рыбы, а из того же змея, что и лебедя. Змея складывают пополам, узкий конец выворачивают вверх хвостом, кончик хвоста отгибают наружной обратной складкой, а тупой угол спереди утапливают внутрь, и получается голова. Впервые кит появляется в японской книге Тацуо Мияваки 1960 года.',
      'The whale is folded not from the fish but from the same kite as the swan. The kite is folded in half, the narrow end is turned up as the tail, the tip of the tail is bent back with an outside reverse fold, and the blunt front corner is pushed in to make the head. The whale first appears in a Japanese book by Tatsuo Miyawaki of 1960.',
    ),
    ...player('whale-player', 'origami.model.whale'),
    text(
      'exit-intro',
      'У лебедя и кита, которых вы увидите в этом уроке, шея и хвост подняты не простой долиной через все слои: каждый из них вывернут между слоями модели и держится сам. Так же поднята шея журавля. Такая складка называется обратной, и о ней следующий урок.',
      'The swan and the whale you meet in this lesson do not raise the neck and the tail with a plain valley fold through all layers: each is turned inside out between the layers of the model and holds by itself. The crane raises its neck in the same way. Such a fold is called a reverse fold, and it is the subject of the next lesson.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.kite-what', 'origami.q.fish-flaps'),
  ],
};
