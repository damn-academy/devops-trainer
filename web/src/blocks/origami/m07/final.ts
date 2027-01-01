// The last lesson of module 7: the module quiz and the way to the module exam
// origami.exam.m07.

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
  title: bi('Итоги модуля 7: проверка и экзамен', 'Module 7 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю показывает, находите ли вы в модели часть, которая заставляет её двигаться, а экзамен — умеете ли вы исправить полёт самолёта и собрать флексагон.',
    'The module quiz checks whether you can find the part of a model that makes it move, and the exam whether you can fix a plane’s flight and assemble a flexagon.',
  ),
  introduces: [],
  uses: ['origami.action-model', 'origami.mechanism-hinge', 'origami.paper-airplane-cg', 'origami.flexagon'],
  tier: 'core',
  minutes: 10,
  sources: src7(['nasa-rocket-stability', 'nasa-trim', 'flexagon-wiki'], ['nasa-rocket-stability', 'nasa-trim', 'ru-flexagon-wiki']),
  sections: [
    text(
      'intro',
      'Вопросы ниже перемешивают уроки модуля. Важно не помнить названия, а узнавать, какая часть модели работает шарниром, пружиной или рулём, и что изменить, когда модель ведёт себя не так. После проверки откройте экзамен модуля.',
      'The questions below mix the module’s lessons. What matters is not remembering names but recognising which part of a model works as a hinge, a spring or a control surface, and what to change when a model misbehaves. After the quiz, open the module exam.',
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
      'to-exam',
      'note',
      'Экзамен модуля состоит из шести вопросов, и при пересдаче через 24 часа часть из них придёт в другом варианте. Он засчитан при 70\u00a0% баллов, если решены два обязательных вопроса: как исправить пикирующий самолёт и как собрать флексагон.',
      'The module exam has six questions, and on a retake after 24 hours some of them come in another variant. It passes at 70\u00a0% of the points if the two required questions are answered: how to fix a diving plane and how to assemble a flexagon.',
      undefined,
      'exit',
    ),
  ],
};
