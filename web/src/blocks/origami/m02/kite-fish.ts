// Lesson 2 of module 2 «Воздушный змей и рыба» (plan §7, module 2, lesson
// 2): the kite base and the fish base; virtual folding of the kite base;
// the swan and the whale in the player.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, learn, player, predict, task, text } from '../m01/kit';
import { after, dia, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const KITE_FISH_QUIZ: QuizItem[] = [];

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
      'Сложите змея на виртуальном листе: лист сам покажет, какую точку взять и куда её положить, а вы выберете, сгибать к себе или от себя. Каждую складку сразу повторяйте на настоящем квадрате.',
      'Fold the kite on the virtual sheet: the sheet shows which point to take and where to put it, and you choose whether to fold towards you or away. Repeat each fold on a real square straight away.',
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
    predict('exit-predict-kite', 'origami.model.swan', 2, bi('Это третий шаг лебедя: оба нижних края ложатся на среднюю линию. Какой станет модель после него?', 'This is the third step of the swan: both lower edges are laid on the middle line. What will the model look like after it?')),
    pick('exit-pick-fish', {
      prompt: bi('На схеме шаг, где по складкам «воздушного змея» с обеих сторон диагонали все четыре края сводят к диагонали. Какая базовая форма получится после него?', 'The diagram shows the step where all four edges are brought to the diagonal along the kite creases on both sides of it. Which base do you get after it?'),
      figure: dia('origami.base.fish', 4),
      options: [
        yes({ pic: after('origami.base.fish', 'last') }, bi('Это «рыба»: четыре края сходятся на диагонали, а лишняя бумага у двух углов встаёт торчком и ложится двумя клапанами.', 'This is the fish base: four edges meet on the diagonal, and the spare paper at two corners stands up and lies down as two flaps.')),
        no({ pic: after('origami.base.kite', 'last') }, bi('Так выглядит «воздушный змей»: к диагонали сложены только два края, с одной её стороны.', 'This is the kite base: only two edges are folded to the diagonal, on one side of it.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('Предварительную форму собирают по диагоналям и средним линиям, а складок змея в ней нет.', 'The preliminary base collapses along the diagonals and the middle lines, and it has no kite creases.')),
      ],
    }),
  ],
};
