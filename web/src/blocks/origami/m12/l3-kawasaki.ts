// Lesson 3 of module 12 «Теорема Кавасаки»: the angles of a vertex, the
// proof by walking round the folded vertex, completing a vertex. The live
// part is fold.sim on a single vertex where the learner drags a crease and
// the readout shows the two alternate sums.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { radial } from './cp-types';
import { cpWidget, howto, mcq, quiz, simWidget, text, why } from './shared';
import { S12, src } from './sources';
import { KAWASAKI_TASKS } from './tasks';

export const KAWASAKI_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.kawasaki-missing',
    bi(
      'Углы вершины из четырёх складок, взятые по кругу, равны 70°, 85°, x и 95°. Каким должен быть угол x, чтобы вершина сложилась?',
      'The angles of a four-crease vertex, taken round it, are 70°, 85°, x and 95°. What must x be for the vertex to fold?',
    ),
    bi('110°.', '110°.'),
    [
      [bi('95°.', '95°.'), bi('Угол x противоположен углу 70°, и вместе они должны дать 180°, а 70 + 95 = 165.', 'Angle x is opposite the 70° one, and together they must make 180°, while 70 + 95 = 165.')],
      [bi('Любой, если горы и долины назначены по теореме Маэкавы.', 'Any, if mountains and valleys follow Maekawa’s theorem.'), bi('Теорема Маэкавы говорит только о числе гор и долин, а углы подчиняются своему правилу: сумма через один должна быть 180°.', 'Maekawa’s theorem speaks only of the numbers of mountains and valleys; the angles obey their own rule, alternate sums of 180°.')],
    ],
    ['origami.kawasaki'],
    bi('Углы через один в сумме дают 180°: 70 + x = 180, откуда x = 110°. Вторая сумма тоже сходится: 85 + 95 = 180.', 'Alternate angles add up to 180°: 70 + x = 180, so x = 110°. The second sum agrees: 85 + 95 = 180.'),
  ),
  mcq(
    'origami.q.kawasaki-cross',
    bi('Две прямые складки пересекаются в центре листа под углом 60°. Сложится ли такая вершина плоско?', 'Two straight creases cross at the centre of the sheet at 60°. Will this vertex fold flat?'),
    bi('Нет: углы 60°, 120°, 60° и 120° дают суммы через один 120° и 240°.', 'No: the angles 60°, 120°, 60° and 120° give alternate sums of 120° and 240°.'),
    [
      [bi('Да, любые две прямые складки складываются одна за другой, в каком бы порядке их ни делали.', 'Yes, any two straight creases fold one after the other, whatever order they are made in.'), bi('После первой складки вторая прямая ложится на себя ломаной, а не прямой, и сложить её одним движением нельзя. Две прямые складываются вместе, только если пересекаются под прямым углом.', 'After the first fold the second line lies on itself as a bent line, not a straight one, and cannot be folded in one move. Two lines fold together only if they cross at a right angle.')],
      [bi('Да, если одна прямая гора, а другая долина: тогда в вершине две горы и две долины, как и нужно.', 'Yes, if one line is a mountain and the other a valley: then the vertex has two mountains and two valleys, as it should.'), bi('Назначение не спасает вершину, у которой не сходятся углы: теорема Кавасаки от гор и долин не зависит.', 'No assignment saves a vertex whose angles do not fit: Kawasaki’s theorem does not depend on mountains and valleys.')],
    ],
    ['origami.kawasaki'],
  ),
];

export const kawasaki: Lesson = {
  id: 'origami.kawasaki',
  block: 'origami',
  title: bi('Теорема Кавасаки', 'Kawasaki’s theorem'),
  summary: bi(
    'Вершина складывается плоско, только если углы между её складками через один дают в сумме 180°. Урок доказывает это обходом сложенной вершины и учит достраивать вершину недостающей складкой.',
    'A vertex folds flat only if the angles between its creases, taken alternately, add up to 180°. The lesson proves it by walking round the folded vertex and teaches you to complete a vertex with a missing crease.',
  ),
  introduces: ['origami.kawasaki'],
  uses: ['origami.single-vertex', 'origami.maekawa', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 30,
  sources: src([S12.kawasaki, S12.mathFolding, S12.gfa, S12.hull, S12.huffman], [S12.ruMathFolding, S12.kawasaki, S12.gfa, S12.hull, S12.huffman]),
  sections: [
    text(
      'hook',
      'hook',
      'Вы проверили вершину по теореме Маэкавы: гор три, долина одна, всё сходится. Вы складываете вершину, но бумага встаёт горбом, и лист не ложится. Причина в углах: складки вышли из вершины не под теми углами. В этом уроке вы узнаете простое правило, по которому углы плоской вершины проверяют сложением, и научитесь достраивать вершину, у которой одной складки не хватает.',
      'You checked a vertex by Maekawa’s theorem: three mountains, one valley, all correct. You fold it, and the paper rises in a hump instead of lying flat. The reason is the angles: the creases left the vertex at the wrong angles. In this lesson you learn a simple rule that checks the angles of a flat vertex by addition, and learn to complete a vertex that lacks one crease.',
    ),
    text(
      'theorem',
      'explain',
      'Пронумеруйте углы между соседними складками по кругу: α₁, α₂, α₃ и так далее. [[origami.kawasaki|Теорема Кавасаки]] говорит, что вершина с чётным числом складок складывается плоско тогда и только тогда, когда сумма углов с нечётными номерами равна 180°. Так как все углы вместе составляют 360°, углы с чётными номерами тогда тоже дают 180°. Для четырёх складок это значит, что противоположные углы в сумме дают 180°.\n\nДоказательство похоже на доказательство из прошлого урока. Сложите вершину плоско и представьте муравья, который идёт по краю бумаги вокруг вершины на небольшом расстоянии от неё. До складывания он прошёл бы полный круг. В сложенной модели каждый угол лёг на плоскость, и в каждой складке путь муравья разворачивается в обратную сторону: первый угол он проходит, скажем, против часовой стрелки, второй проходит по часовой, а третий снова против часовой. Муравей вернулся туда, откуда вышел, поэтому все повороты в итоге сокращаются: α₁ − α₂ + α₃ − α₄ + … = 0. Вместе с равенством α₁ + α₂ + … = 360° это и даёт 180° на каждую половину.\n\nВ отличие от теоремы Маэкавы, это условие не только необходимое. Если углы вершины подходят, складки всегда можно назначить так, что вершина сложится. Какие назначения для этого годятся, разбирает следующий урок.',
      'Number the angles between neighbouring creases round the vertex: α₁, α₂, α₃ and so on. [[origami.kawasaki|Kawasaki’s theorem]] says a vertex with an even number of creases folds flat if and only if the odd-numbered angles add up to 180°. Since all the angles together make 360°, the even-numbered ones then make 180° as well. For four creases it means that opposite angles add up to 180°.\n\nThe proof resembles the one of the previous lesson. Fold the vertex flat and picture an ant walking along the paper round the vertex, a little way from it. Before folding it would walk a full circle. In the folded model every angle lies flat, and at each crease the ant’s path turns back: it walks the first angle, say, anticlockwise, the second clockwise, the third anticlockwise again. The ant returns to where it started, so all its turns cancel: α₁ − α₂ + α₃ − α₄ + … = 0. Together with α₁ + α₂ + … = 360° this gives 180° for each half.\n\nUnlike Maekawa’s theorem, this condition is not only necessary. If the angles of a vertex fit, the creases can always be assigned so that the vertex folds. Which assignments work is the subject of the next lesson.',
      ['Углы через один дают 180°', 'Alternate angles make 180°'],
    ),
    text(
      'look-intro',
      'look',
      'Ниже вершина из четырёх складок, и одну из них можно двигать по краю листа. Под моделью выводятся две суммы углов через один. Пока суммы не равны, движок не может уложить вершину плоско и показывает, где бумага сопротивляется. Поймайте положение, в котором обе суммы станут по 180°, и сложите вершину ползунком.',
      'Below is a vertex of four creases, and one of them can be moved along the edge of the sheet. Under the model the two alternate sums are printed. While they differ, the engine cannot lay the vertex flat and shows where the paper resists. Find the position where both sums become 180°, and fold the vertex with the slider.',
    ),
    howto(
      'look-howto',
      'Перетащите конец любой складки вдоль края листа. Строка под моделью показывает суммы углов с нечётными и с чётными номерами. Ползунок «Насколько сложено» складывает вершину.',
      'Drag the end of any crease along the edge of the sheet. The line under the model shows the sums of the odd and the even angles. The “How far folded” slider folds the vertex.',
    ),
    simWidget('look-vertex', { cp: radial([0, 50, 150, 300], 'VMMM'), edit: 'angle', readout: ['kawasaki'], slider: true }),
    why(
      'history',
      'Теорему называют по имени японского математика Тосикадзу Кавасаки, хотя сам он называл её теоремой Хусими. Почти одновременно, в конце 1970-х и начале 1980-х, её нашли Стюарт Робертсон и Жак Жюстен, а частный случай четырёх складок в те же годы независимо заметили Кодзи Хусими и Дэвид Хаффман, тот самый, что придумал код Хаффмана и криволинейные складки из модуля 11. Ещё раньше, в 1966 году, этот случай опубликовал С. Мурата.',
      'The theorem is named after the Japanese mathematician Toshikazu Kawasaki, though he himself called it Husimi’s theorem. Stuart Robertson and Jacques Justin found it at almost the same time, in the late 1970s and early 1980s, and the special case of four creases was noticed independently in the same years by Kôdi Husimi and David Huffman, the same Huffman who invented Huffman coding and the curved creases of module 11. Earlier still, in 1966, S. Murata had published that case.',
      ['Кто это доказал', 'Who proved it'],
    ),
    text(
      'try-intro',
      'try',
      'В заданиях ниже вы достраиваете вершины недостающей складкой, ищете вершину, у которой не сходятся углы, и лишнюю складку. Направление новой складки привязано к шагу 5°, а верным считается любое направление, при котором вершина складывается. В одном задании таких направлений три.',
      'In the tasks below you complete vertices with a missing crease, look for a vertex whose angles do not fit and for an extra crease. The direction of a new crease snaps every 5°, and any direction under which the vertex folds counts. In one task there are three such directions.',
    ),
    howto(
      'try-howto',
      'Чтобы добавить складку, потяните от вершины к краю листа: линия привязывается к направлениям через 5° и к готовым точкам. Затем назначьте горы и долины щелчками и нажмите «Проверить». Кнопка «Отменить» убирает последнее действие.',
      'To add a crease, drag from the vertex towards the edge of the sheet: the line snaps to directions every 5° and to existing points. Then assign mountains and valleys with clicks and press “Check”. The “Undo” button takes back the last action.',
    ),
    cpWidget('try-tasks', KAWASAKI_TASKS),
    text(
      'after',
      'practice',
      'Теперь у вас две независимые проверки: подсчёт гор и долин и сумма углов. Каждый быстро отбраковывает плохие вершины, но вместе они всё ещё не гарантируют успеха. В одном из заданий прошлого урока число гор и долин было правильным, а вершина не складывалась из-за того, какая складка оказалась единственной. Об этом правиле следующий урок.',
      'You now have two independent checks: counting mountains and valleys, and adding angles. Each quickly rejects bad vertices, but together they still do not guarantee success. In one task of the previous lesson the counts were right, yet the vertex did not fold because of which crease was the odd one. The next lesson is about that rule.',
    ),
    quiz('exit', KAWASAKI_QUIZ, ['Проверьте себя', 'Check yourself']),
  ],
};
