// Lab 3.L «Архив библиотеки» (csintro.m03.lab-archive): the learner
// finishes three parts of the archiving program — telling the encoding of a
// file by its bytes, compressing with a Huffman code, protecting blocks with
// the Hamming code.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { S, both } from '../sources';
import { SRC } from './sources';
import { LAB_ENCODING, LAB_HAMMING, LAB_HUFFMAN } from './tasks';

export const LAB_ARCHIVE: Lesson = {
  id: 'csintro.m03.lab-archive',
  block: 'csintro',
  title: bi('Лабораторная: архив библиотеки', 'Lab: the library archive'),
  summary: bi(
    'В лабораторной вы допишете три части программы, которая наводит порядок в архиве Брегенца: одна часть узнаёт кодировку файла по его байтам, другая сжимает тексты кодом Хаффмана, а третья защищает их кодом Хэмминга.',
    'In this lab you complete three parts of a program that puts the Bregenz archive in order: one part tells a file’s encoding by its bytes, another compresses the texts with a Huffman code, and the third protects them with the Hamming code.'),
  introduces: [],
  uses: ['csintro.encoding', 'csintro.utf8', 'csintro.unicode-code-point', 'csintro.huffman-code', 'csintro.compression', 'csintro.hamming-code', 'csintro.parity-bit', 'csintro.byte', 'csintro.hexadecimal'],
  tier: 'core',
  minutes: 45,
  sources: both(SRC.pyCodecs, SRC.huffman1952, SRC.hamming1950, S.pythonBuiltins),
  sections: [
    text('hook',
      'Пора исправить всё, что случилось с архивом. Программа архивации уже написана, но в ней остались три пустых места. Первое место должно узнавать, какой кодировкой записан файл, чтобы письма больше не превращались в «кракозябры». Второе место сжимает тексты кодом Хаффмана, чтобы они поместились на диск. Третье место защищает каждый блок кодом Хэмминга, чтобы одиночный перевёрнутый бит больше не портил файл незаметно. Каждую часть проверяют скрытые тесты, поэтому решение, подогнанное под видимые примеры, не пройдёт.',
      'It is time to put right everything that happened to the archive. The archiving program is already written, but three gaps are left in it. The first should recognise which encoding a file is in, so that the letters stop turning into gibberish. The second compresses the texts with a Huffman code so that they fit on the disk. The third protects every block with the Hamming code, so that a single flipped bit no longer spoils a file unnoticed. Each part is checked by hidden tests, so a solution fitted to the visible examples will not pass.',
      'hook'),
    howto('lab-howto',
      'В каждой заготовке части программы, которые начинаются со строки `def`, уже написаны, и устройство таких частей курс разберёт в модулях 5 и 6. Менять нужно только то, о чём сказано в задании: подчёркивания или одну пару строк. Кнопка «Запустить» выполняет программу, а кнопка «Проверить» запускает тесты.',
      'In each skeleton the parts of the program that start with a `def` line are already written, and the course explains how such parts work in modules 5 and 6. Change only what the task says: the underscores or one pair of lines. The Run button runs the program, and the Check button runs the tests.'),
    text('part1',
      'Начнём с кодировки. Вспомните, как выглядят байты в разных записях. В UTF-16 у латиницы и кириллицы каждый второй байт мал: 0 у латиницы и 4 у кириллицы. В UTF-8 русская буква записывается байтом 208 или 209, за которым идёт байт-продолжение от 128 до 191. В Windows-1251 почти все русские буквы записываются одиночными байтами от 192 до 255. Этих примет хватает, чтобы отличить три кодировки на файлах архива.',
      'Let us start with the encoding. Recall how bytes look in different forms. In UTF-16 every second byte of Latin and Cyrillic letters is small: 0 for Latin and 4 for Cyrillic. In UTF-8 a Russian letter is written as a byte 208 or 209 followed by a continuation byte from 128 to 191. In Windows-1251 almost all Russian letters are single bytes from 192 to 255. These signs are enough to tell the three encodings apart on the archive’s files.'),
    code('lab-encoding', LAB_ENCODING, { step: 'practice' }),
    text('part2',
      'Вторая часть сжимает тексты. Функция `build` раскладывает карточки с частотами букв и соединяет их по две, пока не останется одна, как в модели «Дерево Хаффмана». Программа работает, и тексты возвращаются без потерь, но они получаются длиннее, чем могли бы: в выборе пары карточек осталась та самая ошибка, которую в модели показывал переключатель «Сломай».',
      'The second part compresses the texts. The function `build` lays out the cards with the letter frequencies and joins them two at a time until one is left, as in the Huffman tree model. The program works and the texts come back without loss, but they come out longer than they could: the choice of the pair of cards still has the very mistake that the Break it switch showed in the model.'),
    code('lab-huffman', LAB_HUFFMAN, { step: 'practice' }),
    text('part3',
      'Третья часть защищает данные. Архив хранит каждый блок из четырёх битов как слово кода Хэмминга (7,4), и при копировании в некоторых блоках перевернулось по биту. Получатель должен пересчитать три круга проверок и сложить номера нечётных кругов: так получается позиция испорченного бита. Когда функция `position` заработает, программа починит все блоки и напечатает спрятанное в них сообщение.',
      'The third part protects the data. The archive keeps every block of four bits as a word of the Hamming (7,4) code, and in copying, a bit flipped in some of the blocks. The receiver has to recount the three circles of checks and add up the numbers of the odd circles: that gives the position of the damaged bit. Once the function `position` works, the program repairs all the blocks and prints the message hidden in them.'),
    code('lab-hamming', LAB_HAMMING, { step: 'practice' }),
    text('outro',
      'Теперь программа архива узнаёт кодировку, сжимает тексты без потерь до предела, который даёт код Хаффмана, и выдерживает одиночные ошибки при копировании. Настоящие архиваторы устроены так же, только сложнее в каждой части: они пишут кодировку в сам файл, ищут повторы длиннее одной буквы и защищают данные контрольными суммами и более сильными кодами.',
      'Now the archive program recognises the encoding, compresses the texts without loss down to the limit the Huffman code gives, and survives single errors in copying. Real archivers are built the same way, only each part is more elaborate: they write the encoding into the file itself, look for repeats longer than one letter, and protect the data with checksums and stronger codes.'),
  ],
};
