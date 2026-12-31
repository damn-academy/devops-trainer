// Lesson 3.6 «Ошибки при передаче» (csintro.error-correction): the file
// spoilt in copying, the noisy channel model with parity and Hamming (7,4),
// Hamming's lost weekends, a Hamming encoder and checksums for the plus tier.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';
import { HAMMING_ENCODE } from './tasks';

export const L6_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-parity', bi('К слову `1011` добавили бит чётности, чтобы число единиц стало чётным. По дороге к получателю в слове перевернулись два бита. Что увидит получатель?', 'A parity bit was added to the word `1011` to make the number of ones even. On the way to the receiver two bits of the word flipped. What will the receiver see?'),
    options(bi('Чётное число единиц, и он примет испорченное слово за верное', 'An even number of ones, and he will take the damaged word for a correct one'),
      [bi('Нечётное число единиц и поймёт, что слово испорчено', 'An odd number of ones, and he will know the word is damaged'), bi('Каждый перевёрнутый бит меняет чётность, и два переворота возвращают её назад. Один бит чётности замечает только нечётное число ошибок.', 'Each flipped bit changes the parity, and two flips bring it back. A single parity bit notices only an odd number of errors.')],
      [bi('Какие два бита перевернулись', 'Which two bits flipped'), bi('Бит чётности не указывает место ошибки даже для одной ошибки, а тем более для двух.', 'A parity bit does not point to the place of an error even for one error, let alone two.')]),
    { concepts: ['csintro.parity-bit'] }),
  mcq('csintro.m03.q-hamming-pos', bi('Получатель кода Хэмминга (7,4) пересчитал три круга проверок: число единиц в кругах p1 и p3 оказалось нечётным, а в круге p2 чётным. Какой бит испорчен? Позиции идут так: p1, p2, d1, p3, d2, d3, d4.', 'The receiver of the Hamming (7,4) code recounted the three circles of checks: the count of ones is odd in circles p1 and p3 and even in circle p2. Which bit is damaged? The positions go: p1, p2, d1, p3, d2, d3, d4.'),
    options(bi('d2, в позиции 5: только этот бит лежит в кругах p1 и p3 и не лежит в круге p2', 'd2, in position 5: it is the only bit that lies in circles p1 and p3 but not in circle p2'),
      [bi('d4, в позиции 7', 'd4, in position 7'), bi('d4 лежит во всех трёх кругах, и его переворот сделал бы нечётным и круг p2.', 'd4 lies in all three circles, and flipping it would make circle p2 odd too.')],
      [bi('Испорчены два бита, p1 и p3', 'Two bits are damaged, p1 and p3'), bi('Одна ошибка в бите данных портит сразу несколько кругов. Набор красных кругов указывает на один бит: 1 + 4 = 5.', 'One error in a data bit spoils several circles at once. The set of red circles points to one bit: 1 + 4 = 5.')]),
    { concepts: ['csintro.hamming-code'] }),
  mcq('csintro.m03.q-hamming-two', bi('В слово кода Хэмминга (7,4) попали две ошибки. Что сделает получатель?', 'Two errors got into a word of the Hamming (7,4) code. What will the receiver do?'),
    options(bi('Увидит нечётные круги, перевернёт бит, на который они указывают, и получит неверные данные', 'See odd circles, flip the bit they point to and get wrong data'),
      [bi('Исправит обе ошибки', 'Fix both errors'), bi('Три проверки дают восемь вариантов: «ошибок нет» и семь позиций одной ошибки. На пары ошибок вариантов не остаётся.', 'Three checks give eight cases: “no errors” and seven positions of one error. No cases are left for pairs of errors.')],
      [bi('Попросит прислать слово заново', 'Ask for the word to be sent again'), bi('Код (7,4) не отличает две ошибки от одной: рисунок красных кругов выглядит как одиночная ошибка в третьем месте.', 'The (7,4) code cannot tell two errors from one: the pattern of red circles looks like a single error in a third place.')]),
    { concepts: ['csintro.hamming-code'] }),
];

export const L6_TASKS: CsTask[] = [HAMMING_ENCODE];

export const L6: Lesson = {
  id: 'csintro.error-correction',
  block: 'csintro',
  title: bi('Ошибки при передаче', 'Errors in transmission'),
  summary: bi(
    'Урок объясняет, как заметить, что бит перевернулся при копировании, и как найти и исправить его без повторной передачи; для этого служат бит чётности и код Хэмминга.',
    'The lesson explains how to notice that a bit flipped in copying and how to find and fix it without sending the data again; the parity bit and the Hamming code serve this purpose.'),
  introduces: ['csintro.parity-bit', 'csintro.hamming-code', 'csintro.checksum'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.encoding', 'csintro.compression'],
  tier: 'core',
  minutes: 35,
  sources: both(SRC.hamming1950, SRC.hammingLecture),
  sections: [
    text('hook',
      'Третья беда архива оказалась самой неприятной. При копировании на новый диск один файл испортился, и никто этого не заметил, потому что программа копирования сообщила об успехе. Через полгода оказалось, что в отсканированном письме один бит из миллионов перевернулся, и в сжатом файле это испортило всё, что шло после него. Провода, диски и память иногда искажают биты, и вопрос в том, как заметить ошибку, а лучше исправить её на месте.',
      'The third trouble of the archive is the nastiest. When copying to a new disk, one file got spoilt, and nobody noticed: the copying program reported success. Half a year later it turned out that in a scanned letter one bit out of millions had flipped, and in the compressed file this spoilt everything that came after it. Wires, disks and memory sometimes make mistakes, and the question is how to notice an error and, better still, fix it on the spot.',
      'hook'),
    text('parity',
      'Самый простой способ защиты называется битом чётности. К слову данных добавляют ещё один бит, выбранный так, чтобы число единиц в слове стало чётным. Получатель пересчитывает единицы, и если их нечётное число, значит, по дороге перевернулся бит. За такую защиту приходится платить одним лишним битом на слово. Но у бита чётности два недостатка: он не говорит, какой бит испорчен, поэтому слово приходится просить заново, и он не замечает двух ошибок, ведь второй переворот возвращает чётность назад.',
      'The simplest protection is a parity bit. One more bit is added to a data word, chosen so that the number of ones in the word becomes even. The receiver recounts the ones, and if their number is odd, a bit flipped on the way. The price is one extra bit per word. But the parity bit has two weaknesses: it does not say which bit is damaged, so the word has to be asked for again, and it does not notice two errors, since the second flip brings the parity back.'),
    text('hamming',
      'Код Хэмминга идёт дальше: в нём несколько битов чётности проверяют разные группы битов, и по тому, какие проверки нарушены, можно найти испорченный бит. В варианте (7,4) к четырём битам данных d1, d2, d3, d4 добавляют три проверочных бита. Бит p1 следит за d1, d2 и d4, бит p2 следит за d1, d3 и d4, а бит p3 следит за d2, d3 и d4. Эти группы удобно рисовать тремя пересекающимися кругами: каждый бит данных лежит в своём наборе кругов, и двух битов с одинаковым набором нет.',
      'The Hamming code goes further: in it several parity bits check different groups of bits, and from which checks fail one can find the damaged bit. In the (7,4) version three check bits are added to four data bits d1, d2, d3, d4. The bit p1 guards d1, d2 and d4, the bit p2 guards d1, d3 and d4, and the bit p3 guards d2, d3 and d4. These groups are handy to draw as three overlapping circles: each data bit lies in its own set of circles, and no two bits have the same set.'),
    {
      id: 'channel',
      kind: 'explainer',
      explainer: 'csintro.channel',
      step: 'look',
      howto: bi(
        'Ручка «Защита» выбирает режим: без защиты, с битом чётности или с кодом Хэмминга (7,4). Ручка «Данные» задаёт четыре бита. Кнопки «Помеха в бите …» под схемой переворачивают любой бит на проводе, а кнопка «Убрать помехи» возвращает всё как было. Нажимайте «Шаг вперёд» и смотрите, что видит получатель. Щёлкните по кругам, чтобы открыть их объяснение.',
        'The Protection knob chooses the mode: none, a parity bit or the Hamming (7,4) code. The Data knob sets the four bits. The buttons Noise on bit … under the diagram flip any bit on the wire, and Clear the noise puts everything back. Press Step forward and watch what the receiver sees. Click the circles to open their explanation.'),
    },
    text('after-channel',
      'Переверните по очереди каждый из семи битов в режиме Хэмминга. Если испорчен бит данных, краснеют два или три круга, и такой набор кругов есть только у этого бита. Если испорчен проверочный бит, краснеет один его круг. Получатель переворачивает найденный бит обратно, не спрашивая отправителя. Удобно, что номер испорченной позиции складывается из номеров красных кругов: круг p1 весит 1, круг p2 весит 2, круг p3 весит 4, и красные круги p1 и p3 указывают на позицию 1 + 4 = 5. Теперь добавьте вторую помеху: получатель исправит не тот бит, потому что две ошибки дают такой же рисунок, как одна ошибка в третьем месте. Код (7,4) исправляет только одиночную ошибку.',
      'Flip each of the seven bits in turn in Hamming mode. If a data bit is damaged, two or three circles turn red, and only this bit has exactly that set of circles. If a check bit is damaged, its one circle turns red. The receiver flips the bit found back without asking the sender. Conveniently, the number of the damaged position is the sum of the numbers of the red circles: circle p1 weighs 1, p2 weighs 2 and p3 weighs 4, and red p1 and p3 point to position 1 + 4 = 5. Now add a second flip: the receiver fixes the wrong bit, because two errors give the same pattern as one error in a third place. The (7,4) code fixes only a single error.'),
    code('hamming-encode', HAMMING_ENCODE, { step: 'practice' }),
    ...history('hamming-story', bi('Испорченные выходные', 'Spoilt weekends'),
      bi('Ричард Хэмминг придумал свои коды, когда релейная машина, найдя ошибку, бросала его задачи; статья о них вышла в Bell System Technical Journal в апреле 1950 года.', 'Richard Hamming devised his codes when a relay computer that found an error kept dropping his jobs; the paper on them came out in the Bell System Technical Journal in April 1950.'),
      bi(
        'Ещё до 1950 года Ричард Хэмминг считал свои задачи на релейной вычислительной машине в Нью-Йорке. Машина хранила числа в коде «два из пяти» и умела замечать ошибки: если что-то шло не так, она останавливалась и пробовала ещё раз, а после трёх неудач бросала задачу и бралась за следующую. В будни Хэмминг, по его словам, был самым младшим в очереди, зато в пятницу вечером ему ставили ленту с пачкой задач, и машина считала их все выходные. Однажды в понедельник он пришёл и увидел, что все задачи брошены и ответов нет. Через неделю случилось то же самое. В лекции 1995 года Хэмминг вспоминал, что спросил тогда себя, в выражениях покрепче: «Если машина может узнать, что ошибка есть, почему я не могу узнать, где она?» Ответом стали коды, которые находят и исправляют ошибку сами. Статья «Коды, обнаруживающие и исправляющие ошибки» вышла в журнале Bell System Technical Journal в апреле 1950 года.',
        'Before 1950 Richard Hamming ran his problems on a relay computer in New York. The machine kept numbers in a two-out-of-five code and could notice errors: if something went wrong it stopped and tried again, and after three failures it dropped the problem and took up the next one. On weekdays, as he put it, Hamming was low man on the totem pole, but on Friday evening they mounted a tape with a batch of his problems, and the machine worked on them all weekend. One Monday he came in and found all his problems dropped and no answers. The next week the same thing happened. In a 1995 lecture Hamming recalled asking himself, in stronger words: “If a machine can find out if there is an error, why can’t I find out where it is?” The answer was codes that find and fix an error by themselves. The paper “Error Detecting and Error Correcting Codes” came out in the Bell System Technical Journal in April 1950.')),
    quiz('exit', ['csintro.m03.q-parity', 'csintro.m03.q-hamming-pos', 'csintro.m03.q-hamming-two'], bi('Проверьте себя', 'Check yourself')),
    ...more(
      text('checksum',
        'Для больших файлов вроде отсканированных писем архива обычно не исправляют ошибки, а только проверяют, что файл не изменился. Для этого по всему файлу вычисляют короткое число — контрольную сумму — и хранят или передают его вместе с файлом. Получатель вычисляет сумму заново и сравнивает: если числа разошлись, файл испорчен, и его копируют ещё раз. Простейшая контрольная сумма складывает все байты файла по модулю 256; настоящие контрольные суммы устроены хитрее, чтобы замечать и перестановку байтов. Если бы программа копирования в архиве Брегенца сверяла контрольные суммы, испорченный файл заметили бы в тот же день.',
        'For big files such as the archive’s scanned letters, errors are usually not fixed but only checked: is the file unchanged? For that a short number, a checksum, is computed over the whole file and kept or sent along with it. The receiver computes the sum again and compares: if the numbers differ, the file is damaged and is copied once more. The simplest checksum is the sum of all bytes of the file taken modulo 256; real checksums are cleverer so that they also catch bytes swapped around. Had the copying program at the Bregenz archive compared checksums, the spoilt file would have been noticed the same day.'),
    ),
  ],
};
