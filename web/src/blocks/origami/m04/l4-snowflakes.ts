// Module 4, lesson 4 «Снежинки». Core idea: a snowflake has six arms because
// ice is hexagonal; a folded snowflake gets them from the hexagon of lesson 1,
// and a cut snowflake from a sheet folded into a narrow wedge, where one cut is
// repeated by every layer. Introduces fold and cut as a practice; the theorem
// that any straight-sided shape comes from one cut is only named here and
// proved in module 16.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { PENTAGON_CUTS, PENTAGON_WEDGE } from './goals';
import { M, src } from './sources';
import { mcq, model, options, quiz, summary, text, widget } from './shared';

export const SNOWFLAKES_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m04-wedge-layers',
    bi('Шестиугольник сложили пополам, потом ещё раз втрое и ещё раз пополам, и получился узкий клин в 30°. Сколько одинаковых частей будет у снежинки, если сделать один разрез поперёк клина?', 'A hexagon was folded in half, then in three and then in half again, giving a narrow 30° wedge. How many identical parts will the snowflake have if one cut is made across the wedge?'),
    options(
      [bi('Двенадцать: клин в 30° укладывается в полный оборот двенадцать раз, и каждый слой повторяет разрез.', 'Twelve: a 30° wedge fits into a full turn twelve times, and each layer repeats the cut.'), bi('360° / 30° = 12. Соседние слои лежат зеркально, поэтому снежинка получается с шестью лучами, у каждого из которых две зеркальные половины.', '360° / 30° = 12. Neighbouring layers lie mirrored, so the snowflake has six arms, each made of two mirrored halves.')],
      [bi('Шесть, по числу лучей.', 'Six, one per arm.'), bi('Лучей действительно шесть, но каждый луч состоит из двух зеркальных половин, а каждая половина — отдельный слой клина.', 'There are indeed six arms, but each arm consists of two mirrored halves, and each half is a separate layer of the wedge.')],
      [bi('Три: лист складывали втрое.', 'Three: the sheet was folded in three.'), bi('Сложение втрое — только одна из трёх складок. Число частей равно числу слоёв клина, а их двенадцать.', 'Folding in three is only one of the three folds. The number of parts equals the number of layers in the wedge, and there are twelve.')],
    ),
    ['origami.fold-and-cut-practice'],
  ),
  mcq(
    'origami.q.m04-why-six',
    bi('Почему бумажная снежинка с восемью лучами выглядит неправдоподобно?', 'Why does a paper snowflake with eight arms look implausible?'),
    options(
      [bi('Кристаллическая решётка льда шестиугольная, поэтому лучи настоящей снежинки растут из углов шестиугольника, и их шесть.', 'The crystal lattice of ice is hexagonal, so the arms of a real snowflake grow from the corners of a hexagon, and there are six of them.'), bi('Молодая снежинка — крошечный шестиугольник, и её шесть лучей растут из его углов. Идеально симметричные снежинки редки, но число лучей задаёт сам лёд.', 'A young snowflake is a tiny hexagon, and its six arms grow from its corners. Perfectly symmetric snowflakes are rare, but the number of arms is set by the ice itself.')],
      [bi('Восемь лучей слишком трудно вырезать.', 'Eight arms are too hard to cut.'), bi('Восьмилучевую снежинку вырезать даже проще: квадрат складывается на восемь частей одними сгибами пополам. Неправдоподобной её делает число лучей, которого у льда не бывает.', 'An eight-armed snowflake is even easier to cut: a square folds into eight parts by halving alone. What makes it implausible is a number of arms that ice does not have.')],
      [bi('Потому что у настоящих снежинок пять лучей, как у звезды.', 'Because real snowflakes have five arms, like a star.'), bi('У снежинок шесть лучей, а не пять: решётка льда шестиугольная.', 'Snowflakes have six arms, not five: the ice lattice is hexagonal.')],
    ),
    ['origami.hexagon-from-square'],
  ),
];

export const snowflakes: Lesson = {
  id: 'origami.snowflakes',
  block: 'origami',
  title: bi('Снежинки: сложенные и вырезанные из клина', 'Snowflakes: folded and cut from a wedge'),
  summary: bi(
    'У снежинки шесть лучей, потому что лёд шестиугольный. Урок складывает снежинку из шестиугольника без ножниц, а потом вырезает снежинки: лист складывают в узкий клин, режут его прямыми разрезами сквозь все слои и разворачивают, и каждый слой клина повторяет каждый разрез. Ученик сам рисует разрез на виртуальном клине и смотрит, какая снежинка из него выйдет. Теорема о том, что так вырезается любая фигура с прямыми сторонами, только названа: её разбирает модуль 16.',
    'A snowflake has six arms because ice is hexagonal. The lesson folds a snowflake from a hexagon without scissors, then cuts snowflakes: the sheet is folded into a narrow wedge, cut in straight lines through all the layers and unfolded, and every layer of the wedge repeats every cut. The learner draws a cut on a virtual wedge and sees which snowflake it makes. The theorem that any shape with straight sides can be cut this way is only named: module 16 goes through it.',
  ),
  introduces: ['origami.fold-and-cut-practice'],
  uses: ['origami.hexagon-from-square', 'origami.pentagon-from-square', 'origami.valley', 'origami.mountain', 'origami.layer'],
  tier: 'core',
  minutes: 30,
  sources: src([M.snowflake, M.foldCut, M.foldCutTheorem], [M.ruSnowflake]),
  sections: [
    text(
      'idea',
      'Окна к празднику украшают снежинками, и их обычно вырезают: лист складывают несколько раз, ножницами выстригают узор и разворачивают. Часто снежинка выходит с восемью лучами, потому что квадрат так складывается проще всего, а у настоящих снежинок лучей шесть. Причина в самом льде: его кристаллическая решётка шестиугольная, поэтому молодая снежинка — крошечный шестиугольник, и её лучи растут из шести его углов.\n\nВ этом уроке вы сделаете снежинку двумя способами. Первая будет сложенной, без ножниц, из шестиугольника первого урока. Вторую вы вырежете, но не узором из десятка мелких надрезов, а тремя прямыми разрезами сквозь сложенный клин, и увидите, что даже один разрез даёт целую фигуру.',
      'Windows are decorated with snowflakes for the holiday, and they are usually cut: a sheet is folded several times, a pattern is snipped out with scissors and the sheet is unfolded. Such a snowflake often has eight arms, because that is the easiest way to fold a square, while real snowflakes have six. The reason lies in ice itself: its crystal lattice is hexagonal, so a young snowflake is a tiny hexagon, and its arms grow from its six corners.\n\nIn this lesson you make a snowflake in two ways. The first is folded, without scissors, from the hexagon of the first lesson. The second you cut, not as a pattern of a dozen small snips but with three straight cuts through a folded wedge, and you will see that even one cut gives a whole shape.',
      'hook',
    ),
    ...widget(
      'play-folded',
      'fold.player',
      model('snowflake-folded'),
      bi('Сложенная снежинка курса начинается с правильного шестиугольника и складывается тем же приёмом, что звёзды прошлых уроков: углы шестиугольника складывают внутрь, а потом кончики треугольников отгибают наружу, и они становятся шестью лучами.', 'The course’s folded snowflake starts from a regular hexagon and is folded with the same technique as the stars of the earlier lessons: the corners of the hexagon are folded in, then the tips of the triangles are turned outwards, and they become six arms.'),
      bi('Прокрутите схему до шага, который непонятен, и нажмите «Смотреть сборку». В сборке «Дальше» и «Назад» переходят между шагами, а самопроверка после шага спрашивает, похожа ли ваша модель на образец.', 'Scroll the diagram to the step that is unclear and press «Смотреть сборку». In the build «Next» and «Back» move between steps, and the self-check after a step asks whether your model looks like the reference.'),
      bi('Шестиугольник для снежинки вырежьте из квадрата по углам в 60° из первого урока или сложите квадрат так, как описано ниже, и отрежьте лишнее одним разрезом.', 'Cut the hexagon for the snowflake from a square using the 60° angles of the first lesson, or fold the square as described below and trim the excess with one cut.'),
    ),
    text(
      'cut',
      'Вырезанная снежинка устроена так. Лист складывают в узкий клин, все слои которого лежат друг на друге, и один разрез ножницами проходит сквозь все слои сразу. Когда лист разворачивают, каждый слой показывает тот же разрез, а соседние слои — зеркально, потому что при складывании они переворачивались. Поэтому число одинаковых частей снежинки равно числу слоёв клина.\n\nЧтобы у снежинки было шесть лучей, клин должен укладываться в полный оборот двенадцать раз, то есть угол клина должен быть 30°: каждый луч состоит из двух зеркальных половин. Шестиугольник складывают в такой клин тремя складками: пополам, потом втрое и ещё раз пополам. Из квадрата клин получают углами в 60° первого урока: квадрат складывают пополам, развёрнутый угол у середины сгиба делят на три угла по 60°, сворачивают лист по ним и складывают пополам ещё раз.\n\nПриём, в котором лист складывают плоско, делают один прямой разрез и разворачивают, называется [[origami.fold-and-cut-practice|складыванием с одним разрезом]]. Он гораздо сильнее, чем кажется: математики доказали, что так можно вырезать любую фигуру с прямыми сторонами, если правильно сложить лист. Как складывать лист под заданную фигуру, разбирает модуль 16, а сейчас важно понять, как один разрез превращается в узор.',
      'A cut snowflake works like this. The sheet is folded into a narrow wedge whose layers all lie on top of one another, and one cut of the scissors goes through all the layers at once. When the sheet is unfolded, each layer shows the same cut, and neighbouring layers show it mirrored, because they were turned over in folding. So the number of identical parts of the snowflake equals the number of layers in the wedge.\n\nFor the snowflake to have six arms, the wedge must fit into a full turn twelve times, that is, the angle of the wedge must be 30°: each arm consists of two mirrored halves. A hexagon is folded into such a wedge with three folds: in half, then in three and then in half again. From a square the wedge comes from the 60° angles of the first lesson: the square is folded in half, the straight angle at the middle of the fold is divided into three angles of 60°, the sheet is rolled along them and folded in half once more.\n\nThe technique of folding a sheet flat, making one straight cut and unfolding is called [[origami.fold-and-cut-practice|fold and cut]]. It is far more powerful than it looks: mathematicians have proved that any shape with straight sides can be cut out this way if the sheet is folded correctly. Module 16 goes through how to fold a sheet for a given shape; what matters now is how one cut turns into a pattern.',
    ),
    ...widget(
      'task-draw-cut',
      'fold.task',
      { start: { model: 'origami.model.snowflake-cut-hexagon', step: 'last' }, mode: 'cut-draw', prompt: bi('Нарисуйте на клине разрез и разверните лист.', 'Draw a cut on the wedge and unfold the sheet.') },
      bi('Здесь шестиугольник уже сложен в клин в 30°. Вы проводите разрез сами, а движок разворачивает лист и показывает снежинку, которая из этого разреза выходит. Задание не проверяется: это мастерская, где можно пробовать сколько угодно.', 'Here the hexagon is already folded into a 30° wedge. You draw the cut yourself, and the engine unfolds the sheet and shows the snowflake that the cut makes. This task is not graded: it is a workshop where you may try as often as you like.'),
      bi('Щёлкните две точки на клине или по его краю, и между ними пройдёт прямой разрез; кнопка «Отрезать» убирает ту часть, которую вы выберете. Разрезов можно сделать несколько. «Развернуть» открывает лист, «Сложить обратно» возвращает клин, «Сначала» стирает все разрезы.', 'Click two points on the wedge or on its edge, and a straight cut runs between them; the button «Cut off» removes the part you choose. You may make several cuts. «Unfold» opens the sheet, «Fold back» returns the wedge, «Reset» erases all cuts.'),
      bi('Заметьте, что треугольный вырез на сгибе после развёртывания превращается в отверстие-ромб, потому что сгиб удваивает треугольник зеркально, а такой же вырез на открытом крае клина остаётся зубцом на краю луча. Внешний контур снежинки задаёт разрез, который пересекает весь клин: разрез под прямым углом к одной из сторон клина даёт шестиугольник, а косой разрез — шесть острых лучей.', 'Notice that a triangular notch on a fold becomes a diamond-shaped hole when unfolded, because the fold doubles the triangle as a mirror image, while the same notch on the open edge of the wedge stays a tooth on the edge of an arm. The outline of the snowflake is set by the cut that crosses the whole wedge: a cut at a right angle to one side of the wedge gives a hexagon, a slanted cut six sharp arms.'),
    ),
    text(
      'pentagon-cut',
      'Тот же приём с одним разрезом даёт и пятиконечную звезду. В первом уроке вы свернули половину квадрата в клин в 36°; такой клин можно резать под разными наклонами, и от наклона зависит, что получится. Разрез под прямым углом к сгибу даёт правильный пятиугольник, разрез, который пересекает обе стороны клина на одном расстоянии от вершины, даёт правильный десятиугольник, а косой разрез от дальней точки сгиба к ближней точке второй стороны даёт пятиконечную звезду.\n\nСамая старая из известных задач о складывании с одним разрезом напечатана в японской книге «Вакоку тиэкурабэ» 1721 года: в ней нужно сложить прямоугольный лист и одним прямым разрезом получить японский герб «сангайбиси», что значит «три сложенных ромба». В 1922 году в книге «Бумажная магия», вышедшей под именем фокусника Гарри Гудини, описан способ вырезать одним разрезом пятиконечную звезду.',
      'The same one-cut technique gives a five-pointed star as well. In the first lesson you rolled half a square into a 36° wedge; such a wedge can be cut at different slants, and the slant decides the result. A cut at a right angle to the fold gives a regular pentagon, a cut that crosses both sides of the wedge at the same distance from the tip gives a regular decagon, and a slanted cut from a far point of the fold to a near point on the other side gives a five-pointed star.\n\nThe oldest known fold-and-cut problem is printed in the Japanese book Wakoku Chiyekurabe of 1721: in it a rectangular sheet has to be folded and cut once in a straight line to make the Japanese crest sangaibisi, which means “three folded rhombuses”. In 1922 the book Paper Magic, published under the name of the magician Harry Houdini, described a way to cut a five-pointed star with one cut.',
    ),
    ...widget(
      'predict-cut',
      'fold.predict',
      { start: { sheet: 'square', ops: PENTAGON_WEDGE }, op: PENTAGON_CUTS.star, show: 'unfolded', choices: [PENTAGON_CUTS.star, PENTAGON_CUTS.pentagon, PENTAGON_CUTS.decagon] },
      bi('Половина квадрата свёрнута в клин в 36°, и на клине нарисован разрез. Предскажите, какая фигура получится, когда лист развернут.', 'Half a square is rolled into a 36° wedge, and a cut is drawn on the wedge. Predict which shape appears when the sheet is unfolded.'),
      bi('Рассмотрите, где разрез начинается и где кончается, и выберите одну из трёх развёрнутых фигур. После ответа движок развернёт лист и покажет, почему остальные фигуры дают другие разрезы.', 'Look at where the cut starts and where it ends, and choose one of the three unfolded shapes. After your answer the engine unfolds the sheet and shows why the other shapes come from other cuts.'),
      bi('Разрез здесь косой: он начинается далеко от вершины на сгибе и кончается близко к вершине на второй стороне клина, поэтому получается звезда. Сложите настоящий клин из половины квадрата и повторите все три разреза ножницами: пятиугольник пригодится для звезды из второго урока.', 'The cut here is slanted: it starts far from the tip on the fold and ends near the tip on the other side of the wedge, so it makes a star. Fold a real wedge from half a square and repeat all three cuts with scissors: the pentagon will do for the star of the second lesson.'),
    ),
    quiz('check', 'origami.q.m04-wedge-layers', 'origami.q.m04-why-six'),
    summary(
      'У снежинки шесть лучей, потому что решётка льда шестиугольная. Сложенную снежинку делают из шестиугольника без ножниц, а вырезанную — складыванием с одним разрезом: лист сворачивают в клин, и каждый слой повторяет разрез, соседние слои зеркально. Для шести лучей нужен клин в 30°, для пятиконечной звезды и пятиугольника — клин в 36°. Любую фигуру с прямыми сторонами можно вырезать одним разрезом, и модуль 16 покажет почему. В практике модуля снежинки займут своё место на окнах рядом с ёлкой.',
      'A snowflake has six arms because the ice lattice is hexagonal. A folded snowflake is made from a hexagon without scissors, and a cut one by fold and cut: the sheet is rolled into a wedge, and each layer repeats the cut, neighbouring layers mirrored. Six arms need a 30° wedge, a five-pointed star and a pentagon a 36° wedge. Any shape with straight sides can be cut with one cut, and module 16 shows why. In the module practice the snowflakes take their place on the windows next to the tree.',
    ),
  ],
};
