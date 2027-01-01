// Lesson 3.1 «Текст: от ASCII к Unicode» (csintro.text-encoding): the
// library's broken texts, the encoding machine, ASCII and the national
// 8-bit tables, Unicode, ord() and chr().

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { ENCODE_RUN, ORD_CHR } from './tasks';
import { SRC } from './sources';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-ascii-size', bi('Номера ASCII идут от 0 до 127. Почему всю таблицу удаётся записать семью битами?', 'The ASCII numbers run from 0 to 127. Why can the whole table be written with seven bits?'),
    options(bi('Семь битов дают 2⁷ = 128 комбинаций, и каждому из 128 номеров достаётся своя', 'Seven bits give 2⁷ = 128 combinations, and each of the 128 numbers gets its own'),
      [bi('Каждый знак ASCII занимает один бит, а знаков в таблице семь групп', 'Each ASCII character takes one bit, and the table has seven groups of characters'), bi('Один бит различает только два варианта. Знак ASCII записывается комбинацией из семи битов, а таких комбинаций 128.', 'One bit tells apart only two options. An ASCII character is written as a combination of seven bits, and there are 128 such combinations.')],
      [bi('Так решили при создании таблицы, и с числом номеров это не связано', 'It was decided so when the table was made, and it has nothing to do with the number of numbers'), bi('Связь прямая: n битов дают 2ⁿ комбинаций, а шести битов с их 64 комбинациями на 128 номеров не хватило бы.', 'The link is direct: n bits give 2ⁿ combinations, and six bits with their 64 combinations would not be enough for 128 numbers.')]),
    { concepts: ['csintro.ascii'] }),
  mcq('csintro.m03.q-mojibake', bi('Текст записали в одной кодировке, а программа прочитала его байты по таблице другой. Что увидит читатель?', 'A text was written in one encoding, and a program read its bytes by the table of another. What will the reader see?'),
    options(bi('Знаки чужой таблицы на месте настоящих букв, потому что те же байты в другой таблице означают другие символы', 'Characters from the other table in place of the real letters, because the same bytes mean other characters in another table'),
      [bi('Исходный текст: байты не меняются, значит, не меняется и текст', 'The original text: the bytes do not change, so the text does not change'), bi('Байты в самом деле остались прежними, но смысл им придаёт таблица, а таблица теперь другая.', 'The bytes are the same, but the table gives them their meaning, and the table is now a different one.')],
      [bi('Сообщение об ошибке, потому что компьютер сразу видит, что кодировка не та', 'An error message, because the computer sees at once that the encoding is wrong'), bi('В байтах нет пометки, какой таблицей их записали. В восьмибитной кодировке почти любой байт означает какой-то знак, поэтому программа не знает, что ошиблась.', 'The bytes carry no mark of the table they were written with. In an 8-bit encoding almost every byte means some character, so the program does not know it made a mistake.')]),
    { concepts: ['csintro.encoding'] }),
  predict('csintro.m03.p-ord', ask, "print(ord('B') - ord('A'))\nprint(chr(ord('a') + 2))\n", {
    options: options('1\nc',
      ['66\nc', bi('`ord(\'B\')` равно 66, но из него вычитают `ord(\'A\')`, то есть 65.', '`ord(\'B\')` is 66, but `ord(\'A\')`, that is 65, is subtracted from it.')],
      ['1\n99', bi('`chr` превращает номер 99 обратно в знак, и печатается буква `c`.', '`chr` turns the number 99 back into a character, and the letter `c` is printed.')]),
    concepts: ['csintro.unicode-code-point'],
  }),
];

export const L1_TASKS: CsTask[] = [ORD_CHR, ENCODE_RUN];

export const L1: Lesson = {
  id: 'csintro.text-encoding',
  block: 'csintro',
  title: bi('Текст: от ASCII к Unicode', 'Text: from ASCII to Unicode'),
  summary: bi(
    'Урок объясняет, почему тексты архива превратились в «кракозябры»: буквы хранятся в памяти номерами, номера записываются байтами, и всё держится на договорённости о том, какой номер у какой буквы.',
    'The lesson explains why the archive’s texts turned into gibberish: letters are kept in memory as numbers, the numbers are written as bytes, and everything rests on an agreement about which number belongs to which letter.'),
  introduces: ['csintro.encoding', 'csintro.ascii', 'csintro.unicode-code-point'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.hexadecimal', 'csintro.unsigned-range', 'csintro.program', 'csintro.print'],
  tier: 'core',
  minutes: 35,
  sources: both(SRC.asciiNist, SRC.unicodeDates, SRC.unicodeSummary, S.pythonBuiltins),
  sections: [
    text('hook',
      'Библиотека Брегенца оцифровывает свой архив, и через месяц половина писем открывается так: вместо «Привет, архив!» на экране «Ïðèâåò, àðõèâ!». Память не умеет хранить буквы, поэтому машина ниже заменяет каждую букву её номером по таблице и записывает номер одним байтом, числом от 0 до 255, а получатель по своей таблице превращает номера обратно в буквы. Нажмите под схемой слово «Привет» и посмотрите, что машина сделает с русскими буквами.',
      'The library of Bregenz is digitising its archive, and a month later half of the letters open like this: instead of «Привет, архив!» the screen shows «Ïðèâåò, àðõèâ!». Memory cannot keep letters, so the machine below replaces each letter with its number from a table and writes the number as one byte, a number from 0 to 255, and the reader turns the numbers back into letters by its own table. Press the word «Привет» under the diagram and see what the machine does with the Russian letters.',
      'hook'),
    {
      id: 'machine',
      kind: 'explainer',
      explainer: 'csintro.encoder',
      step: 'look',
      params: { text: 'Hello!', set: 'eight', enc8: 'ascii', read8: 'same' },
    },
    text('after-machine',
      'В таблице ASCII нет кириллицы, поэтому русские буквы покраснели: машине нечем их записать. Теперь выберите в ручке «Чем записывать» Windows-1251, где русские буквы есть, а в ручке «Как читает получатель» выберите Windows-1252. На выходе появятся те самые «кракозябры» из архива, хотя байты не изменились ни на один бит: изменилась только таблица, по которой их читают. Вариант «в той же кодировке» возвращает текст.',
      'The ASCII table has no Cyrillic, so the Russian letters turned red: the machine has nothing to write them with. Now choose Windows-1251, which has the Russian letters, in the Write with knob, and Windows-1252 in the How the reader reads knob. The output shows exactly the gibberish from the archive, although the bytes have not changed by a single bit: only the table used to read them has changed. The “in the same encoding” option brings the text back.'),
    text('numbers',
      'Договорённость, которая даёт каждому символу номер, а номер записывает битами и по которой текст можно восстановить обратно, называют кодировкой. Слово «договорённость» здесь главное: в самих байтах не написано, по какой таблице их читать. Письма архива испортились оттого, что их записали по одной таблице, а прочитали по другой.',
      'An agreement that gives each character a number, writes the number as bits and lets the text be restored is called an encoding. The word “agreement” is the key one here: the bytes themselves do not say which table to read them by. The archive’s letters were spoilt because they were written by one table and read by another.'),
    quiz('check-mojibake', ['csintro.m03.q-mojibake']),
    text('ascii',
      'Самая известная такая таблица называется ASCII. Это договорённость 1963 года: в ней 128 номеров, от 0 до 127, для латинских букв, цифр, знаков препинания и служебных сигналов вроде перевода строки. Например, у `A` номер 65, а у `a` номер 97.',
      'The best-known such table is called ASCII. It is an agreement of 1963: it has 128 numbers, from 0 to 127, for Latin letters, digits, punctuation and service signals such as the line feed. For example, `A` has the number 65 and `a` the number 97.'),
    quiz('check-ascii', ['csintro.m03.q-ascii-size']),
    ...more(
      text('ascii-story',
        'В начале 1960-х у каждого производителя телетайпов и вычислительных машин была своя таблица, и машины разных фирм не понимали друг друга. Поэтому в 1963 году в США договорились об общей таблице и назвали её ASCII. В ней 128 номеров, от 0 до 127: латинские буквы, цифры, знаки препинания и служебные сигналы вроде перевода строки. Например, у `A` номер 65, а у `a` номер 97. Все эти номера помещаются в семь бит, поэтому восьмой бит байта в ASCII остался незанятым.',
        'In the early 1960s every maker of teletypes and computers had its own table, and machines of different firms could not understand each other. So in 1963 the United States agreed on a common table and called it ASCII. It has 128 numbers, from 0 to 127: Latin letters, digits, punctuation and service signals such as the line feed. For example, `A` has the number 65 and `a` the number 97. All these numbers fit into seven bits, so the eighth bit of the byte stayed unused in ASCII.',
        'explain', bi('Зачем понадобилась общая таблица', 'Why a common table was needed')),
      text('eight-bit',
        'Свободные номера от 128 до 255 каждая страна заняла своими буквами, и так появились десятки восьмибитных кодировок. В Windows-1252 номер 252 означает немецкую `ü`, а в Windows-1251 тот же номер означает русскую `ь`. Пока письмо не покидало страну, всё работало. Но немецкий текст, открытый русской программой, показывал чужие буквы, и узнать по самим байтам, какой таблицей записан файл, было нельзя, потому что почти любой байт допустим в любой из таблиц.',
        'Each country filled the free numbers from 128 to 255 with its own letters, and that is how dozens of 8-bit encodings appeared. In Windows-1252 the number 252 is the German `ü`, and in Windows-1251 the same number is the Russian `ь`. As long as a letter did not leave its country, all was well. But a German text opened by a Russian program showed foreign letters, and the bytes alone could not tell which table a file was written in, because almost any byte is valid in any of the tables.'),
      text('unicode-story',
        'Чтобы тексты на разных языках перестали портиться, в конце 1980-х инженеры Xerox и Apple задумали одну таблицу на весь мир, в которой у каждого символа любой письменности свой номер. Эту таблицу назвали Unicode, её первая версия вышла в 1991 году, а сейчас в ней почти 160 тысяч символов: все живые алфавиты, иероглифы, математические знаки, древние письменности и эмодзи.',
        'To stop texts in different languages from being spoilt, in the late 1980s engineers at Xerox and Apple conceived one table for the whole world, in which every character of any script has its own number. The table was called Unicode; its first version came out in 1991, and today it holds almost 160 thousand characters: all living alphabets, Chinese characters, mathematical signs, ancient scripts and emoji.',
        'explain', bi('Одна таблица для всех письменностей', 'One table for all scripts')),
    ),
    text('code-point',
      'Сегодня почти все программы пользуются одной общей таблицей Unicode, в которой у каждого символа любой письменности свой номер. Этот номер называется кодовой точкой. У латинской `A` кодовая точка равна 65, как в ASCII, у буквы `Ж` она равна 1046, а у иероглифа `語` равна 35486. Кодовая точка говорит, какой это символ, но не говорит, какими байтами записать его номер, и об этом пойдёт речь в следующем уроке. В Python кодовую точку символа даёт запись `ord`: `ord(\'A\')` равно 65. Запись `chr` делает обратное и по номеру возвращает символ: `chr(65)` равно `\'A\'`.',
      'Today almost all programs use one common table, Unicode, in which every character of any script has its own number. This number is called a code point. The Latin `A` has the code point 65, as in ASCII, the letter `Ж` has 1046, and the Chinese character `語` has 35486. A code point says which character this is but not which bytes write its number, and that is the subject of the next lesson. In Python `ord` gives a character’s code point: `ord(\'A\')` is 65. `chr` does the opposite and gives the character for a number: `chr(65)` is `\'A\'`.'),
    code('ord-chr', ORD_CHR, { step: 'try' }),
    code('encode-run', ENCODE_RUN, { step: 'practice' }),
    text('after-encode',
      'В последнем задании слово `Grüße` заняло 7 байт в первой кодировке, 10 байт во второй и 5 байт в третьей. Одна и та же строка Python превращается в разные байты, и прочитать их обратно можно, только зная, какая кодировка выбрана. Поэтому вместе с текстом всегда нужно сообщать кодировку, а лучше договориться о единой для всех, и о такой кодировке пойдёт речь дальше.',
      'In the last task the word `Grüße` took 7 bytes in the first encoding, 10 bytes in the second and 5 bytes in the third. One and the same Python string turns into different bytes, and they can be read back only by knowing which encoding was chosen. That is why the encoding must always travel with the text, or, better, everyone agrees on a single one, and such an encoding is what comes next.'),
    quiz('exit', ['csintro.m03.p-ord'], bi('Проверьте себя', 'Check yourself')),
  ],
};
