// The last lesson of module 7: the module quiz and what comes next in the
// course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, mcq, options, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';
import { after, dia, no, pick, yes } from '../pick-kit';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m07-final-match',
    kind: 'match',
    prompt: bi('Сопоставьте модель с частью, которая заставляет её двигаться', 'Match a model with the part that makes it move'),
    pairs: [
      { id: 'bird', left: bi('машущая птица', 'the flapping bird'), right: bi('хвост, который поворачивает тело вокруг шарниров крыльев', 'the tail, which turns the body about the hinges of the wings') },
      { id: 'frog', left: bi('прыгающая лягушка', 'the jumping frog'), right: bi('ступенька под спиной, которая распрямляется', 'the pleat under the back, which straightens') },
      { id: 'crow', left: bi('говорящая ворона', 'the talking crow'), right: bi('бока модели, которые раскрывают клюв на шарнире', 'the sides of the model, which open the beak on its hinge') },
      { id: 'plane', left: bi('бумажный самолёт', 'the paper plane'), right: bi('задние края крыльев, которые держат нос', 'the trailing edges of the wings, which hold the nose up') },
    ],
    concepts: ['origami.mechanism-hinge', 'origami.action-model', 'origami.paper-airplane-cg'],
  },
  mcq(
    'origami.q.m07-final-apply',
    bi(
      'Вы надели на нос «стрелы» скрепку, потому что она кувыркалась. Теперь она перестала кувыркаться, но пикирует. Что сделать следующим?',
      'You put a paper clip on the nose of the dart because it tumbled. Now it no longer tumbles, but it dives. What do you do next?',
    ),
    options(
      [bi('Оставить скрепку и отогнуть задние края крыльев вверх на два-три миллиметра.', 'Keep the clip and bend the trailing edges of the wings up by two or three millimetres.'), bi('Скрепка сделала самолёт устойчивым, а рули высоты теперь уравновесят тяжёлый нос.', 'The clip made the plane stable, and the elevators will now balance the heavy nose.')],
      [bi('Снять скрепку.', 'Take the clip off.'), bi('Без скрепки самолёт снова начнёт кувыркаться: центр тяжести вернётся назад.', 'Without the clip the plane will start tumbling again: the centre of gravity goes back.')],
      [bi('Надеть вторую скрепку.', 'Put on a second clip.'), bi('Вторая скрепка сделает нос ещё тяжелее, и самолёт будет пикировать круче.', 'A second clip makes the nose even heavier, and the plane will dive more steeply.')],
    ),
    ['origami.paper-airplane-cg'],
  ),
];

export const final: Lesson = {
  id: 'origami.m07.final',
  block: 'origami',
  title: bi('Итоги модуля 7: повторение и что дальше', 'Module 7 wrap-up: review and what comes next'),
  summary: bi(
    'Вопросы по всему модулю помогают вспомнить, какая часть модели заставляет её двигаться, как исправить полёт самолёта и как собрать флексагон. В конце урока рассказано, чем займётся следующий модуль.',
    'Questions on the whole module help you recall which part of a model makes it move, how to fix a plane’s flight and how to assemble a flexagon. The end of the lesson tells you what the next module is about.',
  ),
  introduces: [],
  uses: ['origami.action-model', 'origami.mechanism-hinge', 'origami.paper-airplane-cg', 'origami.flexagon'],
  tier: 'core',
  minutes: 10,
  sources: src7(['nasa-rocket-stability', 'nasa-trim', 'flexagon-wiki'], ['nasa-rocket-stability', 'nasa-trim', 'ru-flexagon-wiki']),
  sections: [
    text(
      'intro',
      'Вопросы ниже перемешивают уроки модуля. Важно не помнить названия, а узнавать, какая часть модели работает шарниром, пружиной или рулём, и что изменить, когда модель ведёт себя не так.',
      'The questions below mix the module’s lessons. What matters is not remembering names but recognising which part of a model works as a hinge, a spring or a control surface, and what to change when a model misbehaves.',
      'hook',
    ),
    quiz('module-quiz', ...FINAL_QUIZ.map((q) => q.id)),
    pick('final-dart-wings', {
      prompt: bi('Последний шаг схемы «стрелы» опускает крылья. Какая картинка показывает самолёт после этого шага?', 'The last step of the dart’s diagram folds the wings down. Which picture shows the plane after this step?'),
      figure: dia('origami.model.plane-dart', 5),
      options: [
        yes({ pic: after('origami.model.plane-dart', 5) }, bi('Крылья отогнуты от киля по линиям, которые начинаются у носа, и самолёт готов к полёту.', 'The wings are folded away from the keel along lines that start at the nose, and the plane is ready to fly.')),
        no({ pic: after('origami.model.plane-dart', 4) }, bi('Это самолёт до последнего шага: он только сложен пополам, и крыльев ещё нет.', 'This is the plane before the last step: it is only folded in half, and there are no wings yet.')),
        no({ pic: after('origami.model.plane-glider', 'last') }, bi('Это планер: у него тупой нос, отогнутый назад. У «стрелы» нос острый, потому что его не отгибают.', 'This is the glider: its nose is blunt because it is folded back. The dart’s nose is sharp because nobody folds it back.')),
      ],
    }),
    callout(
      'next',
      'note',
      'Если самолёт у вас пикирует, вернитесь к уроку о самолётах и слегка отогните вверх задние края крыльев: рули высоты поднимут нос, и полёт выровняется. В восьмом модуле вы снова будете собирать модели из одинаковых модулей, но теперь научитесь видеть за ними многогранник: число модулей вы рассчитаете по рёбрам и граням, а раскраску подберёте так, чтобы цвета не повторялись на одной грани.',
      'If your plane dives, go back to the lesson on planes and bend the trailing edges of the wings up slightly: the elevators lift the nose, and the flight levels out. In the eighth module you will again assemble models from identical units, but now you will learn to see the polyhedron behind them: you will work out the number of units from the edges and faces and choose a colouring in which no colour repeats on one face.',
      bi('Что дальше', 'What comes next'),
      'exit',
    ),
  ],
};
