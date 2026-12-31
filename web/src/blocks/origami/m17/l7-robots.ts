// Module 17, lesson 7 «Роботы, которые складываются сами». Felton, Tolley,
// Demaine, Rus and Wood (Science, 2014): a five-layer sheet folds itself into
// a walking robot in about four minutes; the paper gap sets the fold angle by
// θ = 2·arctan(w/2t). Living model: origami.x.eng-robot.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, more, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const ROBOT_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-robot-gap',
    bi(
      'Шарнир самоскладывающегося листа должен согнуться на 90°. Какой ширины сделать зазор в бумаге, если толщина бумажного слоя t?',
      'A hinge of a self-folding sheet has to bend by 90°. How wide should the paper gap be if the paper layer is t thick?',
    ),
    options(
      [bi('2t, то есть вдвое шире толщины бумаги.', '2t, twice the paper thickness.'), bi('По формуле θ = 2·arctg(w / 2t) угол 90° получается, когда arctg(w / 2t) = 45°, то есть w / 2t = 1 и w = 2t.', 'By θ = 2·arctan(w / 2t), the angle is 90° when arctan(w / 2t) = 45°, that is, w / 2t = 1 and w = 2t.')],
      [bi('t, равным толщине бумаги.', 't, equal to the paper thickness.'), bi('При w = t угол равен 2·arctg(0,5), около 53°. Края бумаги сойдутся раньше, чем панели встанут под прямым углом.', 'With w = t the angle is 2·arctan(0.5), about 53°. The paper edges meet before the panels reach a right angle.')],
      [bi('Зазор не важен, потому что угол задаёт время нагрева.', 'The gap does not matter: the heating time sets the angle.'), bi('Нагрев запускает сжатие полистирола, а останавливает складку упор краёв бумаги, поэтому угол задаёт ширина зазора.', 'Heating starts the polystyrene shrinking, but what stops the fold is the paper edges meeting, so the gap width sets the angle.')],
    ),
    ['origami.self-folding'],
  ),
];

export const robotsLesson: Lesson = {
  id: 'origami.robots',
  block: 'origami',
  title: bi('Роботы, которые складываются сами', 'Robots that fold themselves'),
  summary: bi(
    'В 2014 году инженеры из Гарварда и MIT показали плоский лист, который за четыре минуты сам сложился в шагающего робота. Урок объясняет, как устроен такой лист, что заставляет его складываться и как угол каждого сгиба задают заранее, при вырезании.',
    'In 2014 engineers from Harvard and MIT showed a flat sheet that folded itself into a walking robot in four minutes. The lesson explains how the sheet is built, what makes it fold and how the angle of every fold is set in advance, when the sheet is cut.',
  ),
  introduces: ['origami.self-folding'],
  uses: ['origami.deployable-structure', 'origami.mechanism-hinge', 'origami.crease-pattern', 'origami.mountain', 'origami.valley'],
  tier: 'core',
  minutes: 25,
  sources: src([S.felton, S.feltonPdf]),
  sections: [
    text(
      'hook',
      'Все модели курса до сих пор складывали руки. Можно ли сделать так, чтобы лист складывался сам, по заранее заложенному плану? Тогда роботов и механизмы можно было бы печатать плоскими, как платы, и они сами собирались бы в объёмные. В этом уроке вы увидите лист, который так и делает, и узнаете, откуда он знает, на какой угол согнуть каждый шарнир.',
      'So far hands have folded every model of the course. Can a sheet be made to fold itself, following a plan laid down in advance? Then robots and mechanisms could be printed flat, like circuit boards, and assemble themselves into 3D shapes. In this lesson you will see a sheet that does exactly this and learn how it knows the angle to bend each hinge to.',
      'hook',
    ),
    text(
      'idea',
      'Сэмюэл Фелтон, Майкл Толли, Эрик Демейн, Даниэла Рус и Роберт Вуд описали в журнале Science в 2014 году способ [[origami.self-folding|самосборки складыванием]]. Лист состоит из пяти слоёв: предварительно растянутый полистирол, бумага, гибкая плата из меди на полиимиде, снова бумага и снова полистирол. Бумага делает панели жёсткими, плата служит нагревателем, а полистирол — мышцей: около 100\u00a0°C он сжимается. Над каждым будущим шарниром в бумаге прорезан зазор. Когда дорожка платы нагревает шарнир, полистирол на вогнутой стороне сжимается и тянет панели друг к другу, пока края бумаги по сторонам зазора не упрутся друг в друга.\n\nПоэтому угол сгиба задают ещё при вырезании листа: θ = 2·arctg(w / 2t), где w — ширина зазора, а t — толщина бумажного слоя. Наибольший угол, по данным авторов, около 120°. Полистирол на выпуклой стороне шарнира тоже прорезают, иначе он сжимался бы одновременно с внутренним слоем и тянул панели в обратную сторону.',
      'Samuel Felton, Michael Tolley, Erik Demaine, Daniela Rus and Robert Wood described a method of [[origami.self-folding|self-folding]] in Science in 2014. The sheet has five layers: prestretched polystyrene, paper, a flexible circuit of copper on polyimide, paper again and polystyrene again. The paper makes the panels rigid, the circuit is the heater, and the polystyrene is the muscle: at about 100\u00a0°C it shrinks. Over every future hinge a gap is cut in the paper. When a circuit trace heats the hinge, the polystyrene on the concave side shrinks and pulls the panels towards each other until the paper edges on either side of the gap meet.\n\nSo the fold angle is set when the sheet is cut: θ = 2·arctan(w / 2t), where w is the gap width and t the thickness of the paper layer. The largest angle, according to the authors, is about 120°. The polystyrene on the convex side of the hinge is cut too; otherwise it would shrink together with the inner layer and pull the panels the other way.',
    ),
    ...look(
      'robot',
      'origami.x.eng-robot',
      bi(
        'Слева на модели шарнир в разрезе, слои нарисованы толще, чем на самом деле. Справа упрощённый вид робота сбоку, на котором показаны основание корпуса, две стенки и две ноги. Пройдите шаги по часам из статьи и следите за углом сгиба и за тем, как стенки и ноги встают на места.',
        'On the left of the model is a hinge in cross-section, with the layers drawn thicker than they are. On the right is a simplified side view of the robot: the base of the body, two walls and two legs. Step through on the clock of the paper and watch the fold angle and how the walls and legs fall into place.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги, часы вверху справа показывают секунды с включения питания. Ручка «Ширина зазора в бумаге» меняет угол сгиба: подберите значение, при котором корпус получается прямым. В разделе «Сломать» можно оставить полистирол на выпуклой стороне непрорезанным.',
        'The buttons above the drawing switch steps, and the clock at the top right shows seconds since the power was switched on. The «Paper gap width» knob changes the fold angle: find the value at which the body comes out square. In the «Break» section the polystyrene on the convex side can be left uncut.',
      ),
    ),
    text(
      'after-model',
      'Робот Фелтона складывался по шагам, как модель по схеме. Через 10 секунд после включения питания начинали нагреваться первые шарниры. К 75-й секунде сложились ноги и рычаги передачи, на 85-й моторы повернулись на 180°, к 182-й сложился корпус и защёлки зафиксировали его стенки, на 212-й робот встал, а к 260-й сложились средние ноги. Между шагами шарниры остывали, чтобы полистирол затвердел. После этого робот пошёл со скоростью 5,4\u00a0см/с. Порядок шагов задан тем, какие дорожки платы и когда получают ток, то есть, как и в бумажной схеме, последовательность складок продумывает проектировщик.',
      'Felton’s robot folded in steps, like a model from a diagram. Ten seconds after the power was switched on the first hinges began to heat. By 75 seconds the legs and the linkages had folded, at 85 seconds the motors turned by 180°, by 182 seconds the body had folded and locking tabs fixed its walls, at 212 seconds the robot stood up, and by 260 seconds the middle legs had folded. Between the steps the hinges cooled so the polystyrene hardened. Then the robot walked at 5.4\u00a0cm/s. The order of the steps is set by which circuit traces get current and when, so, as in a paper diagram, the designer plans the sequence of folds.',
    ),
    quiz('quiz-1', 'origami.q.m17-robot-gap'),
    ...more(
      text(
        'scale',
        'В дополнительных материалах к статье авторы пишут, что собрали около сорока прототипов, прежде чем робот заработал. Питали его две батареи по 7,4\u00a0В, а ток при складывании составлял 2–2,5\u00a0А. В статье авторы пишут, что тем же способом можно быстро делать прототипы электромеханических систем и строить спутники, которые собираются сами в космосе.',
        'In the supplement to the paper the authors write that they built about forty prototypes before the robot worked. It was powered by two 7.4\u00a0V batteries, and the current during folding was 2–2.5\u00a0A. In the paper the authors write that the same technique can be used to prototype electromechanical systems quickly and to build satellites that assemble themselves in space.',
      ),
    ),
    note(
      'summary',
      'Самоскладывающийся лист Фелтона и соавторов состоит из пяти слоёв. Плата нагревает шарниры, полистирол сжимается около 100\u00a0°C и сводит панели, а ширина зазора в бумаге задаёт угол по формуле θ = 2·arctg(w / 2t). За четыре минуты лист в пять шагов сложился в робота и пошёл.',
      'The self-folding sheet of Felton and colleagues has five layers. The circuit heats the hinges, the polystyrene shrinks at about 100\u00a0°C and brings the panels together, and the paper gap width sets the angle by θ = 2·arctan(w / 2t). In four minutes the sheet folded itself into a robot in five steps and walked off.',
    ),
  ],
};
