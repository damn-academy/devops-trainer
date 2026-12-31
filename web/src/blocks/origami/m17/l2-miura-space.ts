// Module 17, lesson 2 «Миура в космосе». Koryo Miura's pattern for large
// membranes in space, the Space Flyer Unit of 1995–1996 and what the sources
// say (and do not say) about what it deployed, and the Miura map. Living
// model: origami.x.eng-miura (the panel folds and opens with one pull).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, more, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const MIURA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-miura-flip',
    bi(
      'На заводе одну складку панели Миуры по ошибке согнули не в ту сторону. Что увидит инженер, когда попробует сложить панель?',
      'At the factory one crease of a Miura panel was bent the wrong way by mistake. What will the engineer see when he tries to fold the panel?',
    ),
    options(
      [bi('Панель не сложится плоско: в вершине этой складки нарушится теорема Маэкавы, и соседние грани упрутся друг в друга.', 'The panel will not fold flat: Maekawa’s theorem breaks at that crease’s vertex, and the neighbouring faces jam against each other.'), bi('В каждой вершине Миуры три складки одного направления и одна другого, |M − V| = 2. Перевёрнутая складка даёт два и два, разность 0, и плоско такая вершина не складывается. Из-за жёсткой связи вершин застревает вся панель.', 'Every Miura vertex has three creases of one direction and one of the other, |M − V| = 2. A flipped crease gives two and two, a difference of 0, and such a vertex does not fold flat. Because the vertices are rigidly linked, the whole panel jams.')],
      [bi('Панель сложится, но чуть толще обычного.', 'The panel will fold, only slightly thicker than usual.'), bi('Толщина здесь ни при чём: ошибка в направлении складки делает вершину неплоско-складываемой, и панель не складывается совсем.', 'Thickness has nothing to do with it: the wrong crease direction makes the vertex impossible to fold flat, and the panel does not fold at all.')],
      [bi('Сложится только половина панели, а другая останется плоской.', 'Only half the panel will fold, and the other half will stay flat.'), bi('У листа Миуры одна степень свободы на весь лист, поэтому части не складываются отдельно: застревает одна вершина, и вместе с ней останавливается вся панель.', 'A Miura sheet has one degree of freedom for the whole sheet, so its parts do not fold separately: one vertex jams, and the whole panel stops with it.')],
    ),
    ['origami.miura-ori', 'origami.maekawa', 'origami.deployable-structure'],
  ),
];

export const miuraSpaceLesson: Lesson = {
  id: 'origami.miura-space',
  block: 'origami',
  title: bi('Миура в космосе', 'Miura in space'),
  summary: bi(
    'Японский астрофизик Коре Миура придумал узор, который укладывает большую плёнку в маленький блок и раскрывает её одним движением. Урок рассказывает, что известно о его полёте на японском аппарате SFU в 1995 году, где источники расходятся, и как тот же узор сделал карту, которую раскрывают за два угла.',
    'The Japanese astrophysicist Koryo Miura devised a pattern that packs a large membrane into a small block and opens it with one motion. The lesson tells what is known about its flight on the Japanese spacecraft SFU in 1995, where the sources disagree, and how the same pattern made a map that opens by two corners.',
  ),
  introduces: [],
  uses: ['origami.deployable-structure', 'origami.miura-ori', 'origami.rigid-origami', 'origami.maekawa', 'origami.mv-assignment'],
  tier: 'core',
  minutes: 25,
  sources: src([S.miuraWiki, S.sfu, S.miuraTalk, S.jplSolar, S.schenkGuest], [S.miuraWiki, S.sfu, S.miuraTalk, S.jplSolar]),
  sections: [
    text(
      'hook',
      'Узор, который вы складывали в модуле о тесселяциях, носит имя японского астрофизика Коре Миуры. В 1985 году в техническом отчёте японского Института космических и астронавтических наук он описал способ упаковки и раскрытия больших плёнок в космосе. Миура искал способ упаковать большую тонкую плёнку, солнечную батарею или антенну, так, чтобы на орбите её можно было раскрыть простым приводом. Этот урок о том, как устроена такая упаковка и что о её полёте говорят источники.',
      'The pattern you folded in the tessellation module bears the name of the Japanese astrophysicist Koryo Miura. In 1985, in a technical report of the Japanese Institute of Space and Astronautical Science, he described a method of packaging and deploying large membranes in space. Miura was looking for a way to pack a large thin membrane, a solar array or an antenna, so that it could be opened in orbit by a simple drive. This lesson is about how such packing works and what the sources say about its flight.',
      'hook',
    ),
    text(
      'idea',
      'Лист [[origami.miura-ori|складки Миуры]] состоит из одинаковых параллелограммов. В каждой вершине сходятся четыре складки, три одного направления и одна другого, поэтому по теореме Маэкавы вершина складывается плоско. Складывается лист жёстко: грани остаются плоскими, а угол одной складки задаёт углы всех остальных. Из этого следуют три свойства, ради которых узор и придуман. Сложенный лист занимает малую часть прежней площади, его толщина складывается только из толщины слоёв материала, а раскрывается он одним движением, если развести два противоположных угла. В статье о складке Миуры в Википедии отмечено, что так уменьшается число моторов, которые нужны для раскрытия.',
      'A sheet of the [[origami.miura-ori|Miura fold]] is made of identical parallelograms. Four creases meet at each vertex, three of one direction and one of the other, so by Maekawa’s theorem the vertex folds flat. The sheet folds rigidly: the faces stay flat, and the angle of one crease sets the angles of all the others. Three properties follow, and they are why the pattern was devised. The folded sheet takes a small part of its former area, its thickness is only that of the layers of material, and it opens with one motion when two opposite corners are pulled apart. The Wikipedia article on the Miura fold notes that this reduces the number of motors needed to open it.',
    ),
    ...look(
      'miura',
      'origami.x.eng-miura',
      bi(
        'На модели панель Миуры из жёстких пластин. Пройдите шаги от плоского листа до сложенного блока и обратно: следите за счётчиками ширины, длины и доли прежней площади, а на последних шагах — за тем, как панель раскрывается, когда тянут за два угла. Красный штрихпунктир на панели обозначает горы, синий пунктир — долины.',
        'The model shows a Miura panel made of rigid plates. Step from the flat sheet to the folded block and back: watch the counters of width, length and share of the former area, and in the last steps how the panel opens when two corners are pulled. Red dash-dot lines on the panel are mountains, blue dashed lines valleys.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги. Ручка «Угол параллелограмма» меняет наклон клеток, и при 90° узор превращается в сетку карты. Ручка «Клеток по стороне» меняет размер панели, ползунок «Сложить на угол» позволяет остановить складывание на любом угле. В разделе «Сломать» одну складку можно согнуть не в ту сторону.',
        'The buttons above the drawing switch steps. The «Parallelogram angle» knob changes the slant of the cells, and at 90° the pattern turns into a map grid. The «Cells per side» knob changes the panel’s size, and the «Fold to angle» slider stops the folding at any angle. In the «Break» section one crease can be bent the wrong way.',
      ),
    ),
    text(
      'sfu',
      'Самый известный рассказ об узоре связан с японским аппаратом Space Flyer Unit, сокращённо SFU. По данным японского космического агентства, его вывела на орбиту ракета H-II 18 марта 1995 года с космодрома Танэгасима, а 13 января 1996 года экипаж шаттла Endeavour в полёте STS-72 вернул его на Землю: аппарат захватил манипулятором японский астронавт Коити Ваката. В списке экспериментов аппарата есть «2DSA», двумерная солнечная батарея. Там же сказано, что основные панели солнечных батарей перед возвращением не удалось сложить, и их отстрелили.\n\nДальше источники расходятся. Статья о складке Миуры в Википедии со ссылкой на японское агентство пишет, что эксперимент «2D Array» раскрывался из сложенного по Миуре состояния, а JPL в материале 2014 года пишет, что складка Миуры летала на SFU в 1995 году. Страница самого агентства о SFU складку Миуры не упоминает. На странице обсуждения статьи в Википедии в 2016 году задали вопрос, не была ли рабочая солнечная батарея сложена обычной гармошкой, а сложенная по Миуре решётка — опытным образцом без солнечных элементов, и ответа на него там нет. Поэтому точнее говорить так: узор Миуры испытывали в космосе на SFU, а какая часть аппарата была им сложена, по открытым источникам установить не удаётся.',
      'The best-known story about the pattern involves the Japanese spacecraft Space Flyer Unit, SFU for short. According to the Japanese space agency, an H-II rocket put it into orbit from Tanegashima on 18 March 1995, and on 13 January 1996 the crew of the shuttle Endeavour on flight STS-72 brought it back to Earth: the Japanese astronaut Koichi Wakata caught it with the robotic arm. The spacecraft’s list of experiments includes “2DSA”, a two-dimensional solar array. The same page says that the main solar array paddles could not be stowed before retrieval and were jettisoned.\n\nFrom here the sources disagree. The Wikipedia article on the Miura fold, citing the Japanese agency, says that the “2D Array” experiment deployed from a Miura-folded configuration, and JPL writes in a 2014 story that the Miura fold flew on SFU in 1995. The agency’s own page about SFU does not mention the Miura fold. On the talk page of the Wikipedia article a question was asked in 2016: was the working solar array folded as an ordinary accordion, while the Miura-folded array was a test article without solar cells? There is no answer to it there. So it is more accurate to say this: the Miura pattern was tested in space on SFU, and which part of the spacecraft it folded cannot be established from open sources.',
    ),
    quiz('quiz-1', 'origami.q.m17-miura-flip'),
    text(
      'map',
      'На Земле узор нашёл другое применение, карту. Обычную карту складывают в два этапа и раскрывают тоже в два, причём в строгом порядке. Карту, сложенную по Миуре, раскрывают одним движением, потянув за два противоположных угла, и складывают обратно так же, по её собственным складкам. О такой карте Иэн Бейн написал в 1980 году в журнале New Scientist статью «Карта Миура-ори». На модели это легко проверить: поставьте угол параллелограмма 90°, и узор превратится в сетку обычной карты, которая складывается уже только гармошкой.',
      'On Earth the pattern found another use, the map. An ordinary map is folded in two stages and opened in two as well, in a strict order. A Miura-folded map is opened with one motion by pulling two opposite corners and folded back the same way, along its own creases. Ian Bain wrote about such a map in New Scientist in 1980, in an article called “The Miura-Ori map”. It is easy to check on the model: set the parallelogram angle to 90°, and the pattern turns into the grid of an ordinary map, which folds only as an accordion.',
    ),
    ...more(
      text(
        'later',
        'Узор Миуры остаётся рабочим инструментом и сейчас. По словам JPL, группа Университета Бригама Янга и JPL с Робертом Лэнгом в 2013 году спроектировала солнечную батарею, которая раскрывается с 2,7 до 25\u00a0м; настольная модель в масштабе 1:20 раскрывалась до 1,25\u00a0м. Свойства листа Миуры как материала разобрали Марк Шенк и Саймон Гест в 2013 году; об этом урок о метаматериалах.',
        'The Miura pattern is still a working tool. According to JPL, a group from Brigham Young University and JPL with Robert Lang designed a solar array in 2013 that opens from 2.7 to 25\u00a0m; a tabletop model at 1:20 scale opened to 1.25\u00a0m. The properties of a Miura sheet as a material were worked out by Mark Schenk and Simon Guest in 2013; the lesson on metamaterials covers them.',
      ),
    ),
    note(
      'summary',
      'Узор Миуры складывает лист жёстко, в малую часть прежней площади, и раскрывает его одним движением. Его испытывали в космосе на японском аппарате SFU в 1995–1996 годах, но какую часть аппарата он складывал, источники говорят по-разному. На Земле тот же узор дал карту, которую открывают за два угла.',
      'The Miura pattern folds a sheet rigidly into a small part of its former area and opens it with one motion. It was tested in space on the Japanese spacecraft SFU in 1995–1996, but the sources differ on which part of the spacecraft it folded. On Earth the same pattern gave a map that opens by two corners.',
    ),
  ],
};
