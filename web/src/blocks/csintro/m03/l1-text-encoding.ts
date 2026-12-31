// Lesson 3.1 «Текст: от ASCII к Unicode» (csintro.text-encoding): the
// library's broken texts, the encoding machine, ASCII and the national
// 8-bit tables, Unicode, ord() and chr().

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, howto, mcq, options, predict, quiz, text, type CsTask } from '../shared';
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
  sources: both(SRC.asciiNist, SRC.rfc20, SRC.unicodeDates, SRC.unicodeSummary, S.pythonBuiltins),
  sections: [
    text('hook',
      'Библиотека Брегенца оцифровывает свой архив: летописи на немецком, письма на русском, каталоги на английском, фотографии и записи голосов старожилов. Через месяц половина текстов открывается так: вместо «Привет, архив!» на экране «РџСЂРёРІРµС‚, Р°СЂС…РёРІ!». При этом файлы никто не трогал, и диск исправен. В этом модуле мы разберём, как буквы, картинки, звуки и дробные числа превращаются в биты, и начнём с этих испорченных писем.',
      'The library of Bregenz is digitising its archive: chronicles in German, letters in Russian, catalogues in English, photographs and recordings of the voices of old residents. A month later half of the texts open like this: instead of «Привет, архив!» the screen shows «РџСЂРёРІРµС‚, Р°СЂС…РёРІ!». Nobody touched the files, and the disk is fine. In this module we work out how letters, pictures, sounds and fractions turn into bits, and we start with these spoilt letters.',
      'hook'),
    text('numbers',
      'В модуле 2 мы видели, что память компьютера хранит только биты, сгруппированные в байты, а байт — это число от 0 до 255. Самих букв в памяти нет, поэтому, чтобы сохранить текст, каждой букве заранее дают номер, а номер записывают байтами. Такую договорённость, которая сопоставляет символам числа, а числам — биты и по которой текст можно восстановить обратно, называют кодировкой. Слово «договорённость» здесь главное: в самих байтах не написано, по какой таблице их читать.',
      'In module 2 we saw that a computer’s memory keeps only bits grouped into bytes, and a byte is a number from 0 to 255. Letters as such are not in memory, so to keep a text, each letter is given a number in advance, and the number is written as bytes. Such an agreement, which assigns numbers to characters and bits to numbers and by which the text can be restored, is called an encoding. The word “agreement” is the key one here: the bytes themselves do not say which table to read them by.'),
    {
      id: 'machine',
      kind: 'explainer',
      explainer: 'csintro.encoder',
      step: 'look',
      params: { text: 'Привет', enc: 'utf8', readAs: 'same' },
      howto: bi(
        'Нажимайте «Шаг вперёд»: машина берёт по одному символу, показывает его номер и байты. Впишите своё слово в поле под схемой или выберите готовое. Ручка «Чем записывать» меняет таблицу, по которой текст записывают в байты, а ручка «Как читает получатель» выбирает таблицу, по которой эти байты читает получатель. Щёлкните по любому элементу, чтобы открыть его объяснение.',
        'Press Step forward: the machine takes one character at a time and shows its number and bytes. Type your own word in the field under the diagram or pick a ready one. The Write with knob changes the table used to write the text as bytes, and the How the reader reads knob sets the table by which the receiver reads those bytes. Click any element to open its explanation.'),
    },
    text('after-machine',
      'Проделайте на схеме три опыта. Сначала выберите кодировку ASCII и слово «Привет»: все буквы покраснеют, потому что в этой таблице кириллицы нет. Потом верните в ручке «Чем записывать» исходную кодировку, а в ручке «Как читает получатель» выберите Windows-1251: на выходе появятся те самые «кракозябры» из архива. Байты при этом не изменились ни на один бит, изменилась только таблица, по которой их читают. Наконец, выберите в обеих ручках одну таблицу, и текст вернётся.',
      'Try three experiments on the diagram. First choose the ASCII encoding and the word «Привет»: all the letters turn red, because this table has no Cyrillic. Then put the original encoding back in the Write with knob and choose Windows-1251 in the How the reader reads knob: the output shows exactly the gibberish from the archive. The bytes have not changed by a single bit; only the table used to read them has changed. Finally, pick the same table in both knobs, and the text comes back.'),
    ...history('ascii-story', bi('Откуда взялся ASCII', 'Where ASCII came from'),
      bi('ASCII появился в США в 1963 году как таблица на 128 символов, в которую вошли латинские буквы, цифры, знаки препинания и управляющие сигналы.', 'ASCII appeared in the United States in 1963 as a table of 128 characters that holds Latin letters, digits, punctuation and control signals.'),
      bi(
        'В начале 1960-х у каждого производителя телетайпов и вычислительных машин была своя таблица, и машины разных фирм не понимали друг друга. В 1961 году американская комиссия по стандартам начала работу над общей таблицей, и в 1963 году вышел ASCII, American Standard Code for Information Interchange. Первая версия обходилась без строчных букв; их добавили к 1967 году, и с тех пор в таблице 128 позиций с номерами от 0 до 127, то есть ровно столько, сколько помещается в семь бит. Первые 32 номера отданы управляющим сигналам вроде перевода строки, дальше идут пробел, цифры, знаки и латинские буквы: у `A` номер 65, а у `a` номер 97. В 1969 году документ RFC 20 предложил ASCII как формат обмена текстом в сети ARPANET, предшественнице интернета.',
        'In the early 1960s every maker of teletypes and computers had its own table, and machines of different firms could not understand each other. In 1961 an American standards committee began work on a common table, and in 1963 ASCII, the American Standard Code for Information Interchange, came out. The first version did without lower-case letters; they were added by 1967, and since then the table has 128 positions numbered 0 to 127, exactly as many as fit into seven bits. The first 32 numbers are given to control signals such as the line feed, then come the space, digits, punctuation and Latin letters: `A` has the number 65 and `a` 97. In 1969 the document RFC 20 proposed ASCII as the format for exchanging text on the ARPANET, the forerunner of the internet.')),
    text('eight-bit',
      'Восьмой бит байта ASCII не использовал, и каждая страна заняла освободившиеся номера от 128 до 255 своими буквами. Так появились десятки восьмибитных кодировок. В Windows-1252 номер 252 означает немецкую `ü`, в Windows-1251 тот же номер означает русскую `ь`, а в KOI8-R он означает заглавную `Э`. Пока письмо не покидало страну, всё работало. Но немецкий текст, открытый русской программой, показывал чужие буквы, и автоматически узнать, какой таблицей записан файл, было нельзя: почти любой байт допустим в любой из них. То же самое случилось с архивом Брегенца, где письма записали одной таблицей, а читали другой.',
      'ASCII did not use the eighth bit of the byte, and each country filled the free numbers from 128 to 255 with its own letters. That is how dozens of 8-bit encodings appeared. In Windows-1252 the number 252 is the German `ü`, in Windows-1251 the same number is the Russian `ь`, and in KOI8-R it is the capital `Э`. As long as a letter did not leave its country, all was well. But a German text opened by a Russian program showed foreign letters, and there was no way to tell automatically which table a file was written in: almost any byte is valid in any of them. The same happened to the Bregenz archive, where the letters were written with one table and read with another.'),
    ...history('unicode-story', bi('Одна таблица для всех письменностей', 'One table for all scripts'),
      bi('Unicode задуман в 1987–1988 годах; записка Джо Беккера «Unicode 88» вышла 29 августа 1988 года, а версия 1.0 вышла в октябре 1991 года.', 'Unicode was conceived in 1987–1988; Joe Becker’s paper “Unicode 88” came out on 29 August 1988, and version 1.0 in October 1991.'),
      bi(
        'В конце 1987 года инженеры Xerox и Apple начали проект общей таблицы, где у каждого символа любой письменности свой номер, один на весь мир. 29 августа 1988 года Джо Беккер из Xerox описал этот замысел в записке «Unicode 88» и дал ему название. Первый том стандарта Unicode 1.0 вышел в октябре 1991 года. В версии 17.0 2025 года в таблице 159 801 символ: все живые алфавиты, иероглифы, математические знаки, древние письменности и эмодзи.',
        'At the end of 1987 engineers at Xerox and Apple started a project for a common table in which every character of any script has its own number, one for the whole world. On 29 August 1988 Joe Becker of Xerox described the idea in the paper “Unicode 88” and gave it its name. The first volume of the Unicode 1.0 standard came out in October 1991. Version 17.0 of 2025 has 159,801 characters: all living alphabets, Chinese characters, mathematical signs, ancient scripts and emoji.')),
    text('code-point',
      'Номер символа в таблице Unicode называется кодовой точкой. Её принято писать как `U+` и шестнадцатеричное число: латинской `A` соответствует кодовая точка U+0041, букве `Ж` соответствует U+0416, иероглифу `語` соответствует U+8A9E, а значку трамвая 🚋 соответствует U+1F68B. Кодовая точка — это ещё не байты: она говорит, какой это символ, но не говорит, как записать его номер в память. Способов записи несколько, и о самом важном из них пойдёт речь в следующем уроке. В Python кодовую точку символа даёт функция `ord`, а функция `chr` по номеру возвращает символ.',
      'The number of a character in the Unicode table is called its code point. It is usually written as `U+` and a hexadecimal number: the Latin `A` has the code point U+0041, the letter `Ж` U+0416, the Chinese character `語` U+8A9E, and the tram 🚋 U+1F68B. A code point is not yet bytes: it says which character this is but not how to write its number into memory. There are several ways to write it, and the most important of them is the subject of the next lesson. In Python the function `ord` gives a character’s code point, and the function `chr` gives the character for a number.'),
    code('ord-chr', ORD_CHR, { step: 'try' }),
    code('encode-run', ENCODE_RUN, { step: 'practice' }),
    text('after-encode',
      'В последнем задании слово `Grüße` заняло 7 байт в первой кодировке, 10 байт во второй и 5 байт в третьей. Одна и та же строка Python превращается в разные байты, и прочитать их обратно можно, только зная, какая кодировка выбрана. Поэтому вместе с текстом всегда нужно сообщать кодировку, а лучше договориться о единой для всех, и о такой кодировке пойдёт речь дальше.',
      'In the last task the word `Grüße` took 7 bytes in the first encoding, 10 bytes in the second and 5 bytes in the third. One and the same Python string turns into different bytes, and they can be read back only by knowing which encoding was chosen. That is why the encoding must always travel with the text, or, better, everyone agrees on a single one, and such an encoding is what comes next.'),
    howto('quiz-howto', 'Ответьте на три вопроса. После каждого ответа появится объяснение, а неверный вариант покажет, в чём ошибка.', 'Answer three questions. An explanation appears after each answer, and a wrong option shows where the mistake is.'),
    quiz('exit', ['csintro.m03.q-ascii-size', 'csintro.m03.q-mojibake', 'csintro.m03.p-ord'], bi('Проверьте себя', 'Check yourself')),
  ],
};
