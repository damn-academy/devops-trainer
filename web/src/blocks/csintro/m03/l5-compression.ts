// Lesson 3.5 «Сжатие» (csintro.compression): run-length encoding on the
// tram picture, the Huffman tree model and its break, the story of Huffman's
// term paper, decoding by a ready tree, prefix codes, and lossy compression
// for the plus tier.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';
import { RLE_PLAY } from './tasks';

export const L5_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-huff-decode', bi('Код Хаффмана для четырёх букв: `A` — 0, `B` — 10, `C` — 110, `D` — 111. Какой текст записан битами `0101100111`?', 'A Huffman code for four letters: `A` is 0, `B` is 10, `C` is 110, `D` is 111. Which text is written by the bits `0101100111`?'),
    options('ABCAD',
      ['ABACAD', bi('После `AB` идут биты `110`: это одна буква `C`, а не `A` и `C`. Читайте биты слева направо, пока набранные биты не совпадут с кодом какой-нибудь буквы.', 'After `AB` come the bits `110`: that is one letter `C`, not `A` and `C`. Read from the left until the bits collected match the code of some letter.')],
      ['ABCD', bi('После `110` стоит `0`, то есть буква `A`, и только потом идёт `111`. Все десять битов должны войти в коды букв.', 'After `110` there is a `0`, that is the letter `A`, and only then comes `111`. All ten bits must go into the codes of letters.')]),
    { concepts: ['csintro.huffman-code'] }),
  mcq('csintro.m03.q-prefix', bi('Почему текст, записанный кодом Хаффмана, раскодируется однозначно, хотя между кодами букв нет разделителей?', 'Why does a text written in a Huffman code decode in only one way, although there are no separators between the codes of the letters?'),
    options(bi('Ни один код не служит началом другого: буквы стоят только в листьях дерева, и, дойдя до листа, читатель точно знает, что буква кончилась', 'No code is the start of another: letters sit only in the leaves of the tree, and on reaching a leaf the reader knows for sure that the letter has ended'),
      [bi('Все коды одинаковой длины', 'All codes have the same length'), bi('Коды Хаффмана, наоборот, разной длины: частые буквы получают короткие коды, а редкие получают длинные, и в этом весь выигрыш.', 'Huffman codes, on the contrary, differ in length: frequent letters get short codes and rare ones long codes, and that is the whole gain.')],
      [bi('Перед каждым кодом записана его длина', 'The length of each code is written before it'), bi('Длины кодов никто не записывает, потому что они съели бы весь выигрыш, а для однозначного чтения хватает того, что ни один код не служит началом другого.', 'Nobody writes down the lengths of the codes, because they would eat up the gain, and for unambiguous reading it is enough that no code is the start of another.')]),
    { concepts: ['csintro.huffman-code'] }),
  mcq('csintro.m03.q-rle-noise', bi('Где кодирование длин серий сожмёт картинку лучше всего?', 'Where will run-length encoding compress a picture best?'),
    options(bi('На чертеже с большими однотонными областями', 'On a drawing with large plain areas'),
      [bi('На фотографии листвы, где соседние пиксели почти всегда разные', 'On a photograph of foliage, where neighbouring pixels almost always differ'), bi('На такой фотографии серии имеют длину в один пиксель, а каждая пара «сколько раз — какой цвет» длиннее самого пикселя, так что запись станет больше.', 'On such a photograph the runs are one pixel long, and each pair “how many times, which colour” is longer than the pixel itself, so the record gets bigger.')],
      [bi('Везде одинаково, ведь это сжатие без потерь', 'Equally everywhere, since it is lossless compression'), bi('Сжатие без потерь означает, что данные восстанавливаются точно, а насколько они сожмутся, зависит от того, сколько в них повторов.', 'Lossless means that the data are restored exactly, while how much they shrink depends on how many repeats they contain.')]),
    { concepts: ['csintro.rle'] }),
];

export const L5_TASKS: CsTask[] = [RLE_PLAY];

export const L5: Lesson = {
  id: 'csintro.compression',
  block: 'csintro',
  title: bi('Сжатие', 'Compression'),
  summary: bi(
    'Урок показывает, как записать те же данные меньшим числом битов: как сжать серии одинаковых пикселей, как устроен код Хаффмана, в котором частым буквам достаются короткие коды, и что такое сжатие с потерями.',
    'The lesson shows how to write the same data in fewer bits: how to compress runs of equal pixels, how the Huffman code gives frequent letters short codes, and what lossy compression is.'),
  introduces: ['csintro.compression', 'csintro.rle', 'csintro.huffman-code', 'csintro.lossy-compression'],
  uses: ['csintro.bit', 'csintro.byte', 'csintro.ascii', 'csintro.encoding', 'csintro.pixel', 'csintro.image-size', 'csintro.algorithm'],
  tier: 'core',
  minutes: 35,
  sources: both(SRC.huffman1952, SRC.huffmanStory),
  sections: [
    text('hook',
      'Диск архива переполнен, а новый купят не скоро. Можно ли записать те же фотографии и тексты меньшим числом битов, ничего не потеряв? Можно, если в данных есть повторы или одни символы встречаются чаще других. Запись данных меньшим числом битов, из которой исходные данные восстанавливаются полностью или с допустимыми потерями, называется сжатием.',
      'The archive’s disk is full, and a new one will not come soon. Can the same photographs and texts be written in fewer bits without losing anything? They can, if the data contain repeats or some characters occur more often than others. Writing data in fewer bits so that the original can be restored exactly or with acceptable losses is called compression.',
      'hook'),
    text('rle',
      'Самый простой способ сжатия видно на картинке трамвая из прошлого урока. Верхняя строка этой картинки состоит из 32 одинаковых голубых пикселей неба. Вместо 32 одинаковых троек байтов можно записать одну пару: «32 раза голубой». Такой способ называется кодированием длин серий, по-английски run-length encoding, или RLE. RLE выигрывает там, где много одинаковых соседних пикселей, и проигрывает на пёстрых картинках, похожих на шум: если соседние пиксели всегда разные, каждая пара «один раз такой-то цвет» длиннее самого пикселя.',
      'The simplest way of compressing can be seen on the tram picture from the last lesson. The top row of that picture consists of 32 identical light-blue pixels of sky. Instead of 32 identical triples of bytes one pair can be written: “32 times light blue”. This method is called run-length encoding, or RLE. RLE wins where there are many equal neighbouring pixels and loses on busy pictures that look like noise: if neighbouring pixels always differ, each pair “once such-and-such a colour” is longer than the pixel itself.'),
    code('rle-play', RLE_PLAY, { step: 'try' }),
    text('freq',
      'Тексты так не сожмёшь: одинаковых букв подряд в них мало. Зато буквы встречаются с разной частотой: в английском тексте `e` попадается намного чаще, чем `z`. В ASCII каждая буква занимает 8 бит, и частая буква стоит столько же, сколько редкая. Если дать частым буквам короткие коды, а редким длинные, текст в целом станет короче. Трудность в том, что коды разной длины надо уметь разделять при чтении без разделителей. Решение дал код Хаффмана: префиксный код, в котором ни одно кодовое слово не служит началом другого, а длины выбраны так, что никакой другой префиксный код не даёт текста короче.',
      'Texts cannot be compressed that way: they have few identical letters in a row. But letters occur with different frequencies: in an English text `e` turns up far more often than `z`. In ASCII every letter takes 8 bits, and a frequent letter costs as much as a rare one. If frequent letters get short codes and rare letters long ones, the text as a whole becomes shorter. The difficulty is that codes of different lengths must be told apart in reading without separators. The solution was the Huffman code: a prefix code in which no code word is the start of another, with lengths chosen so that no other prefix code gives a shorter text.'),
    {
      id: 'huffman-model',
      kind: 'explainer',
      explainer: 'csintro.huffman',
      step: 'look',
      howto: bi(
        'На столе лежат карточки, по одной на каждую разную букву фразы, а число на карточке показывает, сколько раз эта буква встречается. Нажимайте «Соединить две самые лёгкие»: две карточки с самыми маленькими числами встают под новую карточку, и дерево растёт снизу вверх. Когда останется одна карточка, модель прочтёт коды и посчитает длину закодированной фразы. Впишите свою фразу в поле под схемой. Переключатель «Сломай» заставляет модель соединять самые тяжёлые карточки, и тогда можно сравнить длину закодированной фразы в обоих случаях.',
        'Cards lie on the table, one for each different letter of the phrase, and the number on a card is how many times the letter occurs. Press Join the two lightest: the two cards with the smallest numbers go under a new card, and the tree grows from the bottom up. When one card is left, the model reads off the codes and counts the length of the coded phrase. Type your own phrase in the field under the diagram. The Break it switch makes the model join the heaviest cards instead, and then you can compare the length of the coded phrase in both cases.'),
    },
    text('after-model',
      'Фраза «abracadabra» в ASCII занимает 11 × 8 = 88 бит, а в коде Хаффмана она занимает 23 бита. Буква `a` встречается пять раз и получает код из одного бита, а редкие буквы `c` и `d` получают коды из трёх битов. Код читается по дереву: от корня шаг влево означает 0, а шаг вправо означает 1, и, дойдя до листа, читатель записывает букву и возвращается к корню. Буквы лежат только в листьях, поэтому путь к одной букве не может пройти через другую, и ни один код не начинает другой. Если в модели включить «Сломай» и соединять самые тяжёлые карточки, частые буквы окажутся глубоко в дереве, и закодированный текст выйдет длиннее.',
      'The phrase «abracadabra» takes 11 × 8 = 88 bits in ASCII and 23 bits in the Huffman code. The letter `a` occurs five times and gets a one-bit code, while the rare `c` and `d` get three-bit codes. The code is read along the tree: from the root a step left means 0 and a step right 1, and on reaching a leaf the reader writes down the letter and goes back to the root. Letters lie only in leaves, so the path to one letter cannot pass through another, and no code starts another. If you switch on Break it in the model and join the heaviest cards, the frequent letters end up deep in the tree, and the coded text comes out longer.'),
    ...history('huffman-story', bi('Курсовая вместо экзамена', 'A term paper instead of an exam'),
      bi('Дэвид Хаффман придумал свой код в 1951 году, аспирантом Массачусетского технологического института, как курсовую работу у Роберта Фано, и опубликовал его в 1952 году.', 'David Huffman devised his code in 1951 as a graduate student at the Massachusetts Institute of Technology, as a term paper for Robert Fano, and published it in 1952.'),
      bi(
        'В 1951 году Дэвид Хаффман учился в аспирантуре Массачусетского технологического института и слушал курс теории информации Роберта Фано. Студентам дали выбор: сдать итоговый экзамен или написать курсовую работу, и Фано задал для неё задачу, которая на первый взгляд казалась простой: найти самый экономный способ записать буквы и другие символы двоичным кодом. У Фано и Клода Шеннона уже был способ, который строил дерево сверху вниз, деля буквы на две группы примерно равной частоты, но он не всегда давал лучший код. Хаффман месяцами пробовал разные подходы, но ни про один не мог доказать, что он лучший. По его рассказу журналу Scientific American, он отчаялся и решил готовиться к экзамену, и решение пришло в тот момент, когда он выбрасывал свои записи в корзину: дерево нужно строить с другого конца, снизу вверх, начиная с двух самых редких букв. Позже Хаффман говорил, что, возможно, и не взялся бы за задачу, если бы знал, что над ней бились сам Фано и Шеннон. Статья «Метод построения кодов с минимальной избыточностью» вышла в журнале Proceedings of the IRE в сентябре 1952 года.',
        'In 1951 David Huffman was a graduate student at the Massachusetts Institute of Technology, taking Robert Fano’s course in information theory. The students were given a choice: take the final exam or write a term paper, and for the paper Fano set a problem that at first looked simple: find the most efficient way to write letters and other symbols in a binary code. Fano and Claude Shannon already had a method that built the tree from the top down, splitting the letters into two groups of roughly equal frequency, but it did not always give the best code. Huffman tried different approaches for months but could prove none of them the best. As he told Scientific American, he despaired and decided to study for the exam, and the solution came just as he was throwing his notes into the bin: the tree had to be built from the other end, from the bottom up, starting with the two rarest letters. Huffman later said he might never have tried the problem had he known that Fano and Shannon themselves had struggled with it. The paper “A Method for the Construction of Minimum-Redundancy Codes” came out in the Proceedings of the IRE in September 1952.')),
    quiz('exit', ['csintro.m03.q-huff-decode', 'csintro.m03.q-prefix', 'csintro.m03.q-rle-noise'], bi('Проверьте себя', 'Check yourself')),
    ...more(
      text('lossy',
        'Кодирование длин серий и код Хаффмана относятся к сжатию без потерь: из сжатой записи данные восстанавливаются бит в бит. Для фотографий и звука часто выбирают другое — сжатие с потерями, которое отбрасывает детали, малозаметные человеку. Простейший пример вы уже видели в пиксельной лупе: если оставить по 4 бита на канал вместо 8, картинка займёт вдвое меньше места, а глаз на фотографии с плавными тонами заметит разницу не сразу. Настоящие форматы фотографий и музыки устроены сложнее и отбрасывают то, что человек замечает хуже всего, но принцип тот же: восстановленные данные похожи на исходные, но не равны им. Поэтому тексты архива и его программы сжимают только без потерь.',
        'Run-length encoding and the Huffman code are lossless compression: the data are restored from the compressed record bit for bit. For photographs and sound another choice is often made, lossy compression, which throws away details people hardly notice. You have already seen the simplest example in the pixel loupe: keep 4 bits per channel instead of 8, and the picture takes half the space, while on a photograph with smooth tones the eye does not notice the difference at once. Real formats for photographs and music are more complex and throw away what people notice least, but the principle is the same: the restored data resemble the original but are not equal to it. That is why the archive’s texts and programs are compressed only without loss.'),
    ),
  ],
};
