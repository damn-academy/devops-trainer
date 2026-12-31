// Module 3 of csintro «Кодирование всего» (plan, module 3): text and its
// encodings, UTF-8, pictures and sound, floating point, compression, error
// correction and entropy, the lab «Архив библиотеки», the final quiz and
// the module exam. Collected by blocks/csintro/index.ts by the names of
// these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict, scene, type CsTask } from '../shared';
import { EXAM_M03, EXAM_QUIZ, EXAM_TASKS } from './exam';
import { FINAL, FINAL_QUIZ } from './final';
import { L1, L1_QUIZ, L1_TASKS } from './l1-text-encoding';
import { L2, L2_QUIZ, L2_TASKS } from './l2-utf8';
import { L3, L3_QUIZ, L3_TASKS } from './l3-media';
import { L4, L4_QUIZ, L4_TASKS } from './l4-float';
import { L5, L5_QUIZ, L5_TASKS } from './l5-compression';
import { L6, L6_QUIZ, L6_TASKS } from './l6-errors';
import { L7, L7_QUIZ, L7_TASKS } from './l7-entropy';
import { LAB_ARCHIVE } from './lab';
import { channelScene } from './models/channel';
import { encoderScene } from './models/encoder';
import { floatScene } from './models/float32';
import { guessScene } from './models/guess';
import { huffmanScene } from './models/huffman';
import { pixelsScene } from './models/pixels';
import { samplingScene } from './models/sampling';
import { LAB_TASKS } from './tasks';

export const M03_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, L7, LAB_ARCHIVE, FINAL];

export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Кодирование всего', 'Module 3. Encoding everything'),
  lessons: M03_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m03',
};

export const M03_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...L6_QUIZ, ...L7_QUIZ, ...FINAL_QUIZ, ...EXAM_QUIZ];

export const M03_EXAMS: Exam[] = [EXAM_M03];

export const M03_TASKS: CsTask[] = [...L1_TASKS, ...L2_TASKS, ...L3_TASKS, ...L4_TASKS, ...L5_TASKS, ...L6_TASKS, ...L7_TASKS, ...LAB_TASKS, ...EXAM_TASKS];

export const M03_EXPLAINERS: ExplainerReg[] = [
  scene(encoderScene, ['csintro.encoding', 'csintro.ascii', 'csintro.unicode-code-point', 'csintro.utf8']),
  scene(pixelsScene, ['csintro.pixel', 'csintro.rgb', 'csintro.image-size', 'csintro.rle']),
  scene(samplingScene, ['csintro.sampling', 'csintro.quantization']),
  scene(floatScene, ['csintro.float-ieee754', 'csintro.rounding-error']),
  scene(huffmanScene, ['csintro.huffman-code', 'csintro.compression']),
  scene(channelScene, ['csintro.parity-bit', 'csintro.hamming-code']),
  scene(guessScene, ['csintro.information-entropy']),
];

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const M03_PLACEMENT: PlacementTask[] = [
  {
    id: 'csintro.m03.pl-utf8', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.utf8'],
    item: mcq('csintro.m03.pl-utf8-q', bi('Какими байтами записывается в UTF-8 буква «Ж» с кодовой точкой U+0416? Посчитайте вручную.', 'Which bytes write the letter «Ж» with the code point U+0416 in UTF-8? Work it out by hand.'),
      options('D0 96',
        ['04 16', bi('Байты 04 16 — это сама кодовая точка, разрезанная на два байта, а UTF-8 ещё добавляет к битам номера маркеры 110 и 10.', 'The bytes 04 16 are the code point itself cut into two bytes, while UTF-8 also adds the markers 110 and 10 to the bits of the number.')],
        ['C6 96', bi('В первый байт после маркера 110 попадают пять старших битов номера, 10000, и получается D0.', 'The five high bits of the number, 10000, go into the first byte after the marker 110, which gives D0.')]),
      { concepts: ['csintro.utf8'], key: true }),
  },
  {
    id: 'csintro.m03.pl-float', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.rounding-error'],
    item: predict('csintro.m03.pl-float-q', ask, 'print(0.1 + 0.2 == 0.3)\nprint(0.25 + 0.5 == 0.75)\n', {
      options: options('False\nTrue',
        ['True\nTrue', bi('0,1, 0,2 и 0,3 в двоичной записи бесконечны и хранятся с ошибками округления, поэтому первое сравнение ложно.', '0.1, 0.2 and 0.3 are infinite in binary and are stored with rounding errors, so the first comparison is false.')],
        ['False\nFalse', bi('0,25 и 0,5 — степени двойки и хранятся точно, поэтому второе сравнение истинно.', '0.25 and 0.5 are powers of two and are stored exactly, so the second comparison is true.')]),
      concepts: ['csintro.rounding-error'],
    }),
  },
  {
    id: 'csintro.m03.pl-hamming', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.hamming-code'],
    item: mcq('csintro.m03.pl-hamming-q', bi('Сколько ошибок в слове из семи битов исправляет код Хэмминга (7,4)?', 'How many errors in a seven-bit word does the Hamming (7,4) code fix?'),
      options(bi('Одну', 'One'),
        [bi('Две', 'Two'), bi('Две ошибки дают такой же рисунок проверок, как одна ошибка в третьем месте, и код исправит не тот бит.', 'Two errors give the same pattern of checks as one error in a third place, and the code fixes the wrong bit.')],
        [bi('Ни одной: он только замечает ошибку', 'None: it only notices an error'), bi('Только замечает ошибку бит чётности, а код Хэмминга по нарушенным проверкам находит испорченный бит и переворачивает его.', 'A parity bit only notices an error, while the Hamming code finds the damaged bit from the failed checks and flips it.')]),
      { concepts: ['csintro.hamming-code'] }),
  },
];
