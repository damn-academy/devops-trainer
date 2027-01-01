// The lab of module 5 (arch.m05.lab-fab): take a transistor through the fab
// on the model «Фабрика в разрезе», from the first two films to contacts in
// the oxide. The check compares the final section with the reference layer
// by layer and accepts every order of steps that gives the same section.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';

export const LAB_QUIZ: QuizItem[] = [
  mcq('arch.m05.ql-implant', bi('Студент сделал ионную имплантацию сразу после осаждения поликремния, до того как вытравил затвор. Какой слой сверка с эталоном отметит первым?', 'A student did the ion implantation right after the polysilicon deposition, before etching the gate. Which layer will the check against the reference flag first?'),
    options(
      [bi('Исток и сток: кремний везде остался p-типа', 'Source and drain: all the silicon stayed p-type'), bi('Да. Поликремний лежал на всей пластине, и ионы застряли в нём, не дойдя до кремния. Истока и стока не получилось, а повторная имплантация после травления уже исправит дело, если её не забыть.', 'Yes. Polysilicon covered the whole wafer, and the ions got stuck in it before reaching the silicon. No source or drain came out; a second implantation after the etch will fix it, if it is not forgotten.')],
      [bi('Затвор: поликремний легировался и перестал быть затвором', 'The gate: the polysilicon got doped and stopped being a gate'), bi('Легированный поликремний и в эталоне служит затвором, так что это не ошибка. Сверка отметит кремний: ионы не дошли до него, и истока со стоком нет.', 'Doped polysilicon serves as the gate in the reference too, so this is not the error. The check flags the silicon: the ions did not reach it, and there is no source or drain.')],
      [bi('Никакой: порядок имплантации не важен', 'None: the order of the implantation does not matter'), bi('Порядок важен, когда плёнка закрывает кремний. Пока поликремний лежит на всей пластине, ионы до кремния не доходят.', 'The order matters when a film covers the silicon. While polysilicon covers the whole wafer, the ions do not reach the silicon.')],
    ), { concepts: ['arch.ion-implantation'], slot: 0 }),
];

export const LAB: Lesson = {
  id: 'arch.m05.lab-fab',
  block: 'arch',
  title: bi('Лабораторная: провести транзистор через фабрику', 'Lab: take a transistor through the fab'),
  summary: bi(
    'На модели разреза пластины вы сами проводите транзистор через все шаги фабрики: от первых двух плёнок до затвора, истока и стока, а затем до металлических контактов в окнах толстого окисла. Проверка сравнивает ваш разрез с эталоном слой за слоем и засчитывает любой порядок шагов, который даёт тот же разрез.',
    'On the model of a wafer cross-section you take a transistor through every step of the fab yourself: from the first two films to the gate, the source and the drain, and then to metal contacts in windows of thick oxide. The check compares your section with the reference layer by layer and accepts any order of steps that gives the same section.'),
  introduces: [],
  uses: ['arch.nmos', 'arch.photolithography', 'arch.photoresist', 'arch.photomask', 'arch.etching', 'arch.ion-implantation', 'arch.deposition', 'arch.cmp', 'arch.interconnect', 'arch.wafer'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.asmlSteps, R.asmlHowMade], en: [R.asmlSteps, R.asmlHowMade] },
  sections: [
    text('task',
      'Во втором уроке модель довела транзистор до затвора, истока и стока, а металлизацию вы видели только в описании. Теперь пройдите весь путь сами. На пластине уже лежат тонкий окисел и поликремний. Вырежьте из поликремния затвор, сделайте исток и сток, затем закройте транзистор толстым окислом, вскройте в нём три окна над истоком, затвором и стоком, заполните их металлом и сполируйте лишний металл. Каждый рисунок переносится одной и той же последовательностью: резист, экспонирование через маску, проявление, травление и снятие резиста.',
      'In the second lesson the model took the transistor to the gate, the source and the drain, and you saw the interconnect only in the text. Now walk the whole path yourself. The wafer already carries thin oxide and polysilicon. Cut the gate out of the polysilicon, make the source and the drain, then cover the transistor with thick oxide, open three windows in it over the source, the gate and the drain, fill them with metal and polish off the extra metal. Every pattern is transferred by the same sequence: resist, exposure through a mask, development, etching and resist strip.',
      'practice'),
    {
      id: 'fab-lab', kind: 'explainer', step: 'practice', explainer: 'arch.m05.fab-lab',
      howto: bi('Начните с кнопки «Нанесение резиста», на которую указывает метка, и нажимайте шаги по порядку. Подпись над разрезом говорит, что сделал каждый шаг, а если шаг ничего не изменил или испортил разрез, под ним откроется карточка «Что случилось». Сверка с эталоном по слоям стоит под разрезом и обновляется после каждого шага; кнопка «Отменить последний шаг» возвращает разрез назад. Задача засчитывается, когда все слои совпали.', 'Start with the Resist coating button that the mark points at and press the steps in order. The caption above the section says what each step did, and if a step changed nothing or spoilt the section, a What happened card opens under it. The layer-by-layer check against the reference sits under the section and updates after every step; the Undo the last step button takes the section back. The task counts when every layer matches.'),
      caption: bi('Эталон получился из одной последовательности шагов, но проверка сравнивает не шаги, а разрез. Поэтому засчитывается и снятие резиста после имплантации, и любой другой порядок, который кладёт те же плёнки на те же места.', 'The reference came from one sequence of steps, but the check compares the section, not the steps. So stripping the resist after the implantation counts too, as does any other order that puts the same films in the same places.'),
    },
    text('result',
      'В вашем разрезе две фотолитографии: первая с маской затвора, вторая с маской контактов. У современного чипа бывает до ста слоёв, рисунок каждого переносится своей фотолитографией, и каждый слой нужно совместить с предыдущим с точностью до нанометров. Поэтому модуль так подробно разбирал, что ограничивает разрешение литографии и сколько стоит каждый лишний проход.',
      'Your section has two photolithography steps: the first with the gate mask, the second with the contact mask. A modern chip can have up to a hundred layers, the pattern of each is transferred by its own photolithography, and each layer must be aligned with the previous one to within nanometres. This is why the module examined so closely what limits the resolution of lithography and what each extra pass costs.',
      'explain'),
    quiz('check', LAB_QUIZ.map((q) => q.id)),
  ],
};
