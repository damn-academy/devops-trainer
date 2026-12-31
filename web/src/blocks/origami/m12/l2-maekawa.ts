// Lesson 2 of module 12 «Теорема Маэкавы»: one vertex, the count of
// mountains and valleys, the proof through the cross-section, and the
// tasks. The live part is fold.sim on a single vertex where the learner
// switches creases and the readout shows |M − V|.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { radial } from './cp-types';
import { cpWidget, howto, mcq, quiz, simWidget, text, why } from './shared';
import { S12, src } from './sources';
import { MAEKAWA_TASKS } from './tasks';

export const MAEKAWA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.maekawa-eight',
    bi('В вершине сходятся восемь складок, и вершина складывается плоско. Сколько среди них гор?', 'Eight creases meet at a vertex, and the vertex folds flat. How many of them are mountains?'),
    bi('Пять или три.', 'Five or three.'),
    [
      [bi('Четыре.', 'Four.'), bi('Четыре горы и четыре долины дают разницу ноль, а теорема Маэкавы требует разницы в две складки.', 'Four mountains and four valleys give a difference of zero, while Maekawa’s theorem requires a difference of two.')],
      [bi('Шесть или две.', 'Six or two.'), bi('Шесть гор и две долины дают разницу в четыре складки, а не в две.', 'Six mountains and two valleys give a difference of four, not two.')],
    ],
    ['origami.maekawa'],
    bi('Если гор M, а долин V, то M + V = 8 и |M − V| = 2. Из этих двух равенств выходит M = 5 и V = 3 или M = 3 и V = 5.', 'With M mountains and V valleys, M + V = 8 and |M − V| = 2. These two equations give M = 5 and V = 3 or M = 3 and V = 5.'),
  ),
  mcq(
    'origami.q.maekawa-enough',
    bi('У вершины три горы и одна долина. Можно ли сказать, что она сложится плоско?', 'A vertex has three mountains and one valley. Can we say it folds flat?'),
    bi('Нет: теорема Маэкавы говорит, что без такой разницы вершина не сложится, но не обещает, что сложится с ней.', 'No: Maekawa’s theorem says a vertex cannot fold without that difference, but does not promise it folds with it.'),
    [
      [bi('Да: разница в две складки — это условие плоской складываемости, и других условий для одной вершины теорема не ставит.', 'Yes: a difference of two is the condition for flat folding, and the theorem sets no other condition for a single vertex.'), bi('Разница в две складки необходима, но недостаточна: углы между складками тоже должны подходить, и об этом следующий урок.', 'The difference of two is necessary but not sufficient: the angles between the creases must fit too, which is the next lesson.')],
      [bi('Да, при любых углах, если складок четыре.', 'Yes, at any angles, if there are four creases.'), bi('Число складок не спасает от неподходящих углов: вершина из четырёх складок под 0°, 50°, 150° и 300° не сложится ни при каком назначении.', 'The number of creases does not save a vertex from bad angles: four creases at 0°, 50°, 150° and 300° fold under no assignment.')],
    ],
    ['origami.maekawa'],
  ),
];

export const maekawa: Lesson = {
  id: 'origami.maekawa',
  block: 'origami',
  title: bi('Теорема Маэкавы', 'Maekawa’s theorem'),
  summary: bi(
    'В плоско сложенной вершине горы и долины отличаются по числу на две. Урок доказывает это через сечение вершины и показывает, как по одному подсчёту отбросить узор, который не сложится.',
    'At a flat-folded vertex the numbers of mountains and valleys differ by two. The lesson proves it through a cross-section of the vertex and shows how one count rules out a pattern that will not fold.',
  ),
  introduces: ['origami.single-vertex', 'origami.maekawa'],
  uses: ['origami.crease-pattern', 'origami.mv-assignment', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 30,
  sources: src([S12.maekawa, S12.mathFolding, S12.gfa, S12.hull], [S12.ruMathFolding, S12.maekawa, S12.gfa, S12.hull]),
  sections: [
    text(
      'hook',
      'hook',
      'Друг прислал вам узор складок новой модели и спрашивает, стоит ли его складывать. Узор большой, линий в нём сотня, а времени у вас пять минут. Оказывается, иногда хватает и минуты: если в какой-нибудь точке сходятся две горы и две долины, лист плоско не сложится, сколько бы вы ни старались. В этом уроке вы узнаете, почему так, и научитесь находить такие точки сразу. В конце вы проверите шесть узоров, назначите горы и долины сами и найдёте складку, которая портит вершину.',
      'A friend sends you the crease pattern of a new model and asks whether it is worth folding. The pattern is large, with a hundred lines, and you have five minutes. Sometimes one minute is enough: if two mountains and two valleys meet at some point, the sheet will not fold flat however hard you try. In this lesson you learn why, and learn to find such points at once. At the end you check six patterns, assign mountains and valleys yourself and find the crease that spoils a vertex.',
    ),
    text(
      'vertex',
      'explain',
      'Точку внутри листа, где сходятся несколько складок, называют [[origami.single-vertex|вершиной узора]]. Вершины удобно проверять по одной. Представьте, что из большого узора вырезали маленький кружок вокруг одной вершины: если плоско не складывается даже этот кружок, то не сложится и весь лист, потому что кружок — его часть. Обратное, как вы увидите в конце модуля, неверно, но для быстрой проверки достаточно и этого.',
      'A point inside the sheet where several creases meet is called a [[origami.single-vertex|vertex of the crease pattern]]. Vertices are convenient to check one by one. Imagine cutting a small disc around one vertex out of a large pattern: if even that disc cannot fold flat, the whole sheet cannot either, because the disc is part of it. The converse, as you will see at the end of the module, is false, but for a quick check this is enough.',
      ['Вершина узора', 'A vertex of the pattern'],
    ),
    text(
      'theorem',
      'explain',
      '[[origami.maekawa|Теорема Маэкавы]] говорит: если вершина сложена плоско, то гор в ней на две больше, чем долин, или на две меньше. В записи это |M − V| = 2, где M — число гор, а V — число долин.\n\nДоказательство теоремы умещается в одно наглядное рассуждение. Сложите вершину плоско и разрежьте модель вдоль маленькой окружности с центром в вершине. Край разреза до складывания был окружностью, а в сложенной модели он лёг на плоскость ломаной, которая идёт по отрезку туда и обратно и в каждой складке разворачивается на 180°. Пройдём по этой ломаной от начала до конца. В долине бумага поворачивает в одну сторону, а в горе поворачивает в другую, поэтому весь поворот равен 180° × (M − V). Слои бумаги не проходят друг сквозь друга, поэтому слегка раскрытый край разреза образует замкнутую линию без самопересечений, а такую линию можно обойти, только повернув в итоге на 360° в одну или в другую сторону. Значит, 180° × (M − V) = ±360°, и M − V = ±2.\n\nИз теоремы сразу следует, что число складок в плоской вершине чётное: ведь M + V = (V ± 2) + V = 2V ± 2, а это чётное число. Поэтому вершина, где сходятся три, пять или семь складок, не сложится плоско ни при каком назначении.',
      '[[origami.maekawa|Maekawa’s theorem]] says: if a vertex is folded flat, it has two more mountains than valleys or two fewer. In symbols, |M − V| = 2, where M is the number of mountains and V the number of valleys.\n\nThe proof fits in one visual argument. Fold the vertex flat and cut the model along a small circle centred at the vertex. The edge of the cut was a circle before folding; in the folded model it lies flat as a zigzag that runs back and forth along a segment and turns by 180° at each crease. Walk along this zigzag from start to end. At a valley the paper turns one way, at a mountain the other, so the total turn is 180° × (M − V). Layers of paper do not pass through each other, so the slightly opened edge of the cut is a closed curve that does not cross itself, and such a curve can be walked round only by turning 360° in total, one way or the other. So 180° × (M − V) = ±360°, and M − V = ±2.\n\nThe theorem implies at once that a flat vertex has an even number of creases. Indeed, M + V = (V ± 2) + V = 2V ± 2, an even number. So a vertex where three, five or seven creases meet cannot fold flat under any assignment.',
      ['Горы и долины отличаются на две', 'Mountains and valleys differ by two'],
    ),
    text(
      'look-intro',
      'look',
      'Ниже одна вершина из четырёх складок, две средние линии листа. Вы можете переключать каждую складку между горой и долиной, а движок попробует сложить вершину и покажет, что получилось. Под моделью выводится разница между числом гор и долин. Начните с четырёх гор и посмотрите, как вершина отказывается складываться, затем переключите одну складку и сравните.',
      'Below is one vertex of four creases, the two midlines of the sheet. You can switch each crease between mountain and valley, and the engine tries to fold the vertex and shows what happens. Under the model it prints the difference between the numbers of mountains and valleys. Start with four mountains and watch the vertex refuse to fold, then switch one crease and compare.',
    ),
    howto(
      'look-howto',
      'Щелчок по складке переключает её между горой и долиной. Ползунок «Насколько сложено» складывает вершину; если складка не получается, бумага останавливается и подсвечивает место, где слои упираются друг в друга. Строка под моделью показывает |M − V|.',
      'A click on a crease switches it between mountain and valley. The “How far folded” slider folds the vertex; if the fold does not work, the paper stops and highlights where the layers run into each other. The line under the model shows |M − V|.',
    ),
    simWidget('look-vertex', { cp: radial([0, 90, 180, 270], 'MMMM'), edit: 'mv', readout: ['maekawa'], slider: true }),
    why(
      'history',
      'Теорему называют по имени японского складывателя Дзюна Маэкавы. Независимо от него её нашёл французский математик Жак Жюстен, а ещё раньше, в статьях 1966 года о бумажной скульптуре, её описал С. Мурата. Сама по себе теорема только отбраковывает: она говорит, какая вершина точно не сложится, но не обещает, что сложится остальная.',
      'The theorem is named after the Japanese folder Jun Maekawa. The French mathematician Jacques Justin found it independently, and S. Murata described it even earlier, in 1966 papers on paper sculpture. On its own the theorem only rejects: it tells which vertex certainly will not fold, but does not promise that the rest will.',
      ['Кто это доказал', 'Who proved it'],
    ),
    text(
      'try-intro',
      'try',
      'В заданиях ниже вы назначаете горы и долины сами, ищете вершину, которая не сложится, и складку, которую достаточно перевернуть. Проверка засчитывает любое назначение, при котором вершина складывается, а не одно заранее заданное.',
      'In the tasks below you assign mountains and valleys yourself, look for the vertex that will not fold and for the crease that is enough to flip. The check accepts any assignment under which the vertex folds, not one fixed in advance.',
    ),
    howto(
      'try-howto',
      'Щелчок по складке переключает её: гора, долина, не назначена. В заданиях «найдите» щёлкните вершину или складку и нажмите «Проверить». Если ответ неверен, проверка называет вершину и правило, которое там нарушено.',
      'A click on a crease switches it: mountain, valley, unassigned. In the “find” tasks, click a vertex or a crease and press “Check”. If the answer is wrong, the check names the vertex and the rule broken there.',
    ),
    cpWidget('try-tasks', MAEKAWA_TASKS),
    text(
      'after',
      'practice',
      'В последнем задании подсчёта уже не хватило: после переворота любой складки гор и долин становилось три к одной, но годились только две складки из четырёх. Значит, кроме числа складок важны и углы между ними. Следующий урок разбирает, какими должны быть эти углы.',
      'In the last task counting was no longer enough: flipping any crease gave three to one, yet only two of the four creases worked. So the angles between the creases matter besides their number. The next lesson works out what those angles must be.',
    ),
    quiz('exit', MAEKAWA_QUIZ, ['Проверьте себя', 'Check yourself']),
  ],
};
