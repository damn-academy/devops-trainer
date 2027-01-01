// Lesson 3.1 «Текст: от ASCII к Unicode» (csintro.text-encoding): the
// library's broken texts, the encoding machine, ASCII and the national
// 8-bit tables, Unicode, ord() and chr().

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { ENCODE_RUN, ORD_CHR } from './tasks';
import { SRC } from './sources';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-ascii-size', bi('Сколько разных символов можно записать в семибитном ASCII?', 'How many different characters can be written in seven-bit ASCII?'),
    options('128',
      ['256', bi('256 вариантов даёт восьмибитный байт, а ASCII задуман семибитным: 2⁷ = 128.', 'A byte of eight bits gives 256 values, but ASCII was designed with seven bits: 2⁷ = 128.')],
      ['127', bi('Номера идут от 0 до 127, и вместе с нулём их 128.', 'The numbers run from 0 to 127, and counting zero there are 128 of them.')]),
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
      'Библиотека Брегенца оцифровывает свой архив, и через месяц половина писем открывается так: вместо «Привет, архив!» на экране «Ïðèâåò, àðõèâ!». Файлы при этом никто не трогал, и диск исправен. Чтобы понять, что случилось, посмотрите на машину ниже. Она записывает слово в память, но хранить буквы память не умеет, поэтому машина заменяет каждую букву её номером по таблице и записывает этот номер одним байтом, то есть числом от 0 до 255. Получатель читает байты и по своей таблице превращает номера обратно в буквы.',
      'The library of Bregenz is digitising its archive, and a month later half of the letters open like this: instead of «Привет, архив!» the screen shows «Ïðèâåò, àðõèâ!». Nobody touched the files, and the disk is fine. To see what happened, look at the machine below. It writes a word into memory, but memory cannot keep letters, so the machine replaces each letter with its number from a table and writes that number as one byte, a number from 0 to 255. The reader takes the bytes and turns the numbers back into letters by its own table.',
      'hook'),
    {
      id: 'machine',
      kind: 'explainer',
      explainer: 'csintro.encoder',
      step: 'look',
      params: { text: 'Hello!', set: 'eight', enc8: 'ascii', read8: 'same' },
      howto: bi(
        'Нажмите под схемой слово «Привет» и посмотрите, что машина сделает с русскими буквами.',
        'Press the word «Привет» under the diagram and see what the machine does with the Russian letters.'),
    },
    text('after-machine',
      'В таблице ASCII нет кириллицы, поэтому русские буквы покраснели: машине нечем их записать. Теперь выберите в ручке «Чем записывать» Windows-1251. В этой таблице русские буквы есть, и каждая из них легла в один байт. Затем выберите в ручке «Как читает получатель» Windows-1252, и на выходе появятся те самые «кракозябры» из архива. Байты при этом не изменились ни на один бит, изменилась только таблица, по которой их читают. Наконец, выберите в той же ручке вариант «в той же кодировке», и текст вернётся. Если повторить опыт со словом «Hello!», текст не испортится, потому что латинские буквы, цифры и знаки препинания стоят во всех трёх таблицах под одними и теми же номерами.',
      'The ASCII table has no Cyrillic, so the Russian letters turned red: the machine has nothing to write them with. Now choose Windows-1251 in the Write with knob. This table has the Russian letters, and each of them fits into one byte. Then choose Windows-1252 in the How the reader reads knob, and the output shows exactly the gibberish from the archive. The bytes have not changed by a single bit; only the table used to read them has changed. Finally, choose “in the same encoding” in the same knob, and the text comes back. If you repeat the experiment with the word «Hello!», the text stays intact, because Latin letters, digits and punctuation have the same numbers in all three tables.'),
    text('numbers',
      'Договорённость, которая даёт каждому символу номер, а номер записывает битами и по которой текст можно восстановить обратно, называют кодировкой. Слово «договорённость» здесь главное: в самих байтах не написано, по какой таблице их читать. Письма архива испортились оттого, что их записали по одной таблице, а прочитали по другой.',
      'An agreement that gives each character a number, writes the number as bits and lets the text be restored is called an encoding. The word “agreement” is the key one here: the bytes themselves do not say which table to read them by. The archive’s letters were spoilt because they were written by one table and read by another.'),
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
    text('code-point',
      'Номер символа в таблице Unicode называется кодовой точкой. У латинской `A` кодовая точка равна 65, как в ASCII, у буквы `Ж` она равна 1046, у иероглифа `語` равна 35486, а у значка трамвая 🚋 равна 128651. В справочниках эти номера пишут шестнадцатеричной записью из урока 2.3 и ставят перед ними `U+`, поэтому кодовая точка буквы `A` выглядит там как U+0041. Кодовая точка — это ещё не байты: она говорит, какой это символ, но не говорит, как записать его номер в память, и о способах записи пойдёт речь в следующем уроке. В Python кодовую точку символа даёт запись `ord`: `ord(\'A\')` равно 65. Запись `chr` делает обратное и по номеру возвращает символ: `chr(65)` равно `\'A\'`.',
      'The number of a character in the Unicode table is called its code point. The Latin `A` has the code point 65, as in ASCII, the letter `Ж` has 1046, the Chinese character `語` has 35486, and the tram 🚋 has 128651. Reference books write these numbers in the hexadecimal notation of lesson 2.3 and put `U+` in front of them, so the code point of `A` appears there as U+0041. A code point is not yet bytes: it says which character this is but not how to write its number into memory, and the ways of writing it are the subject of the next lesson. In Python `ord` gives a character’s code point: `ord(\'A\')` is 65. `chr` does the opposite and gives the character for a number: `chr(65)` is `\'A\'`.'),
    code('ord-chr', ORD_CHR, { step: 'try' }),
    code('encode-run', ENCODE_RUN, { step: 'practice' }),
    text('after-encode',
      'В последнем задании слово `Grüße` заняло 7 байт в первой кодировке, 10 байт во второй и 5 байт в третьей. Одна и та же строка Python превращается в разные байты, и прочитать их обратно можно, только зная, какая кодировка выбрана. Поэтому вместе с текстом всегда нужно сообщать кодировку, а лучше договориться о единой для всех, и о такой кодировке пойдёт речь дальше.',
      'In the last task the word `Grüße` took 7 bytes in the first encoding, 10 bytes in the second and 5 bytes in the third. One and the same Python string turns into different bytes, and they can be read back only by knowing which encoding was chosen. That is why the encoding must always travel with the text, or, better, everyone agrees on a single one, and such an encoding is what comes next.'),
    quiz('exit', ['csintro.m03.q-ascii-size', 'csintro.m03.q-mojibake', 'csintro.m03.p-ord'], bi('Проверьте себя', 'Check yourself')),
  ],
};
