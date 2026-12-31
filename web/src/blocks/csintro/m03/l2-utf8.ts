// Lesson 3.2 «UTF-8» (csintro.utf8): the byte layout with its marker bits,
// why a Latin letter takes one byte and an emoji four, the story of the
// placemat, and a UTF-8 encoder written by hand.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';
import { UTF8_TASK } from './tasks';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-utf8-len', bi('Сколько байтов займёт в UTF-8 слово «Ёж»?', 'How many bytes does the word «Ёж» take in UTF-8?'),
    options('4',
      ['2', bi('Два байта было бы в Windows-1251, где на букву приходится один байт. Кодовые точки кириллицы находятся в диапазоне от U+0080 до U+07FF, поэтому в UTF-8 каждая буква занимает два байта.', 'Two bytes would be right in Windows-1251, with one byte per letter. The code points of Cyrillic lie in the range from U+0080 to U+07FF, so in UTF-8 each letter takes two bytes.')],
      ['6', bi('Три байта нужны знакам с номерами от U+0800, например иероглифам. У `Ё` номер U+0401, у `ж` номер U+0436, и оба номера меньше U+0800.', 'Three bytes are for characters numbered from U+0800 up, such as Chinese characters. `Ё` is U+0401 and `ж` U+0436, both below U+0800.')]),
    { concepts: ['csintro.utf8'] }),
  mcq('csintro.m03.q-utf8-cont', bi('Программа начала читать файл в UTF-8 с середины и первым увидела байт `10110001`. Что это за байт?', 'A program started reading a UTF-8 file from the middle and the first byte it saw was `10110001`. What is this byte?'),
    options(bi('Продолжение знака из нескольких байтов: его начало осталось левее, и этот байт нужно пропустить до ближайшего байта, который не начинается с 10', 'A continuation of a multi-byte character: its start is further left, and the program should skip to the nearest byte that does not start with 10'),
      [bi('Первый байт знака из двух байтов', 'The first byte of a two-byte character'), bi('Первый байт знака из двух байтов начинается с 110, а с 10 начинаются только продолжения.', 'The first byte of a two-byte character starts with 110; only continuations start with 10.')],
      [bi('Символ ASCII с номером 177', 'The ASCII character number 177'), bi('В ASCII всего 128 символов, и все они в UTF-8 начинаются с бита 0.', 'ASCII has only 128 characters, and in UTF-8 all of them start with the bit 0.')]),
    { concepts: ['csintro.utf8'] }),
  predict('csintro.m03.p-utf8-len', ask, "print(len('Grüße'))\nprint(len('Grüße'.encode('utf-8')))\n", {
    options: options('5\n7',
      ['5\n5', bi('`len` строки считает символы, а `len` байтов — байты. Буквы `ü` и `ß` в UTF-8 занимают по два байта.', '`len` of a string counts characters, and `len` of bytes counts bytes. The letters `ü` and `ß` take two bytes each in UTF-8.')],
      ['7\n7', bi('Строка Python состоит из символов, их в слове пять. Байтов получается больше, потому что две буквы находятся за пределами ASCII.', 'A Python string is made of characters, and the word has five of them. There are more bytes because two letters lie outside ASCII.')]),
    concepts: ['csintro.utf8'],
  }),
];

export const L2_TASKS: CsTask[] = [UTF8_TASK];

export const L2: Lesson = {
  id: 'csintro.utf8',
  block: 'csintro',
  title: bi('UTF-8', 'UTF-8'),
  summary: bi(
    'Урок показывает, как кодовая точка становится байтами: чем больше номер знака, тем больше байтов он занимает, от одного у латинской буквы до четырёх у эмодзи, а по любому байту видно, начинает он знак или продолжает.',
    'The lesson shows how a code point becomes bytes: the larger a character’s number, the more bytes it takes, from one for a Latin letter to four for an emoji, and every byte shows whether it starts a character or continues one.'),
  introduces: ['csintro.utf8'],
  uses: ['csintro.encoding', 'csintro.ascii', 'csintro.unicode-code-point', 'csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.hexadecimal', 'csintro.unsigned-range'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.utf8History, SRC.rfc3629, SRC.pyCodecs),
  sections: [
    text('hook',
      'Кодовых точек Unicode больше миллиона, а байт вмещает только 256 значений. Самый простой выход — отвести на каждый знак по четыре байта, но тогда английский текст вырастет вчетверо, а старые программы, которые ждут ASCII, перестанут его понимать. Нужна запись, в которой латиница по-прежнему занимает один байт, а остальные знаки занимают столько байтов, сколько им нужно. Такая запись существует, и ей посвящён этот урок.',
      'There are more than a million Unicode code points, and a byte holds only 256 values. The simplest way out is to give every character four bytes, but then an English text grows fourfold, and old programs that expect ASCII stop understanding it. What is needed is a form in which Latin letters still take one byte and other characters take as many as they need. Such a form exists, and this lesson is about it.',
      'hook'),
    text('layout',
      'Эта запись называется UTF-8, и число байтов для каждого знака она выбирает по его номеру. Номера до 127 принадлежат знакам ASCII и записываются одним байтом, который начинается с бита 0. Номера до 2047 занимают два байта: первый байт начинается с битов 110, второй начинается с битов 10, а одиннадцать битов номера раскладываются по оставшимся местам. Номерам до 65 535 нужно три байта, первый из которых начинается с 1110, а остальным номерам нужно четыре байта, и первый из них начинается с 11110. Каждый следующий байт знака всегда начинается с 10. Эти служебные биты в начале байта называют маркерами.',
      'This form is called UTF-8, and it chooses the number of bytes for each character by the character’s number. Numbers up to 127 belong to ASCII characters and are written as one byte that starts with the bit 0. Numbers up to 2047 take two bytes: the first starts with the bits 110, the second with 10, and the eleven bits of the number are spread over the remaining places. Numbers up to 65,535 need three bytes, the first of which starts with 1110, and the rest need four bytes, the first starting with 11110. Every further byte of a character always starts with 10. These service bits at the start of a byte are called markers.'),
    {
      id: 'machine',
      kind: 'explainer',
      explainer: 'csintro.encoder',
      step: 'look',
      params: { text: 'café 🚋', enc: 'utf8', bits: true, readAs: 'same' },
      howto: bi(
        'Переключатель «Показать биты каждого байта» показывает каждый байт восемью лампами; маркеры окрашены и подписаны. Нажимайте «Шаг вперёд» и сравнивайте буквы `c` и `é` и трамвай 🚋. Впишите в поле под схемой иероглиф или русскую букву и посмотрите, сколько байтов займёт этот знак.',
        'The Show the bits of each byte switch shows every byte as eight lamps; the markers are coloured and labelled. Press Step forward and compare the letters `c` and `é` and the tram 🚋. Type a Chinese character or a Russian letter into the field under the diagram and see how many bytes it takes.'),
    },
    text('why-works',
      'У такой раскладки три важных свойства. Во-первых, любой текст в ASCII уже будет правильным текстом в UTF-8, потому что однобайтная форма с нулём в начале совпадает с ASCII бит в бит. Во-вторых, роль каждого байта видна по нему самому. Байт с 0 в начале представляет целый знак, байт с 11 в начале открывает знак из нескольких байтов, а число единиц перед первым нулём говорит, сколько байтов в этом знаке. Байт с 10 в начале служит продолжением знака. Поэтому программа, которая начала читать с середины файла или получила данные с выпавшим куском, пропускает байты-продолжения и находит начало следующего знака. В-третьих, маркеры исключают ошибочное прочтение, так что поиск латинской буквы `a` никогда не найдёт её внутри русского слова, ведь все байты кириллицы больше 127.',
      'This layout has three important properties. First, any ASCII text is already a valid UTF-8 text, because the one-byte form with a leading zero matches ASCII bit for bit. Second, a single byte shows its role. A byte starting with 0 is a whole character, one starting with 11 begins a multi-byte character, and the number of ones before the first zero tells how many bytes the character has. A byte starting with 10 is a continuation. So a program that started reading in the middle of a file or lost a piece skips the continuation bytes and finds the start of the next character. Third, the markers rule out false readings, so a search for the Latin letter `a` never finds it inside a Russian word, since all bytes of Cyrillic are greater than 127.'),
    text('example',
      'Разберём букву `Ж` вручную. Её номер U+0416, то есть 1046, в двоичной записи 100 0001 0110. Номер больше 127 и меньше 2048, значит, нужны два байта. Шесть младших битов номера, 010110, уходят во второй байт после маркера 10: получается 10010110, или 0x96. Оставшиеся пять битов, 10000, уходят в первый байт после маркера 110: получается 11010000, или 0xD0. Итак, `Ж` в UTF-8 — это байты D0 96. Отбросить шесть младших битов — значит разделить число на 64 нацело, а взять только их — значит взять остаток от деления на 64. В Python это записывается как `cp // 64` и `cp % 64`.',
      'Let us work out the letter `Ж` by hand. Its number is U+0416, that is 1046, in binary 100 0001 0110. That is more than 127 and less than 2048, so two bytes are needed. The six low bits of the number, 010110, go into the second byte after the marker 10: that gives 10010110, or 0x96. The remaining five bits, 10000, go into the first byte after the marker 110: that gives 11010000, or 0xD0. So `Ж` in UTF-8 is the bytes D0 96. Dropping the six low bits means dividing the number by 64 without a remainder, and keeping only them means taking the remainder of dividing by 64. In Python this is written `cp // 64` and `cp % 64`.'),
    code('utf8-task', UTF8_TASK, { step: 'practice' }),
    ...history('utf8-story', bi('Схема на салфетке', 'A scheme on a placemat'),
      bi('UTF-8 придумал Кен Томпсон вместе с Робом Пайком в сентябре 1992 года, набросав раскладку битов на салфетке в закусочной в Нью-Джерси.', 'UTF-8 was invented by Ken Thompson with Rob Pike in September 1992, when Thompson sketched the bit layout on a placemat in a New Jersey diner.'),
      bi(
        'Первая официальная многобайтная запись Unicode, принятая вместе со стандартом ISO 10646, не берегла нулевой байт и символ `/`: они могли оказаться внутри записи другого знака, и программы Unix путались в путях к файлам. Роб Пайк и Кен Томпсон уже перевели на неё свою систему Plan 9 и были ею недовольны. В сентябре 1992 года им позвонили участники комитета X/Open, которые готовили новую запись, и попросили оценить свой проект. Пайк и Томпсон предложили сделать лучшую запись сами, если успеют быстро. По воспоминаниям Пайка, за ужином в закусочной в Нью-Джерси Томпсон набросал раскладку битов на бумажной салфетке, а через несколько дней Plan 9 уже работала только с новой записью. Предложение, разосланное 8 сентября 1992 года, содержит главное правило: «каждый байт, который не начинается с 10xxxxxx, — это начало последовательности символа UCS». В той первой версии знак мог занимать до шести байтов; позже стандарт ограничил UTF-8 четырьмя байтами, которых хватает на все кодовые точки Unicode.',
        'The first official multi-byte form of Unicode, adopted with the ISO 10646 standard, did not protect the null byte and the character `/`: they could turn up inside the form of another character, and Unix programs got confused in file paths. Rob Pike and Ken Thompson had already moved their Plan 9 system to it and disliked it. In September 1992 members of the X/Open committee, who were preparing a new form, called them and asked them to vet their design. Pike and Thompson offered to design a better form themselves if they could do it fast. As Pike recalls, over dinner in a New Jersey diner Thompson sketched the bit layout on a paper placemat, and a few days later Plan 9 was running with nothing but the new form. The proposal sent out on 8 September 1992 contains the main rule: “Every byte that does not start 10xxxxxx is the start of a UCS character sequence.” In that first version a character could take up to six bytes; later the standard limited UTF-8 to four bytes, which are enough for all Unicode code points.')),
    quiz('exit', ['csintro.m03.q-utf8-len', 'csintro.m03.q-utf8-cont', 'csintro.m03.p-utf8-len'], bi('Проверьте себя', 'Check yourself')),
  ],
};
