// Lesson 3.7 «Сколько информации в сообщении» (csintro.entropy): the guess
// game, a bit as one halving, entropy as the average number of yes-or-no
// questions, its link to the Huffman code, Shannon's paper and the word
// "bit", and the entropy of two texts. The formula is for the pro tier.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { both } from '../sources';
import { SRC } from './sources';
import { ENTROPY_PLAY } from './tasks';

export const L7_QUIZ: QuizItem[] = [
  mcq('csintro.m03.q-questions', bi('Модель загадала число от 1 до 256. Сколько вопросов «больше ли X?» хватит всегда, если спрашивать о середине?', 'The model has thought of a number from 1 to 256. How many questions “is it greater than X?” are always enough if you ask about the middle?'),
    options('8',
      ['128', bi('128 вопросов нужно, если исключать по одному-два числа. Вопрос о середине каждый раз оставляет половину чисел: 256, 128, 64, …, 1, и до единицы получается восемь делений.', '128 questions are needed if you rule out one or two numbers at a time. A question about the middle leaves half the numbers each time: 256, 128, 64, …, 1, which makes eight halvings.')],
      ['16', bi('16 — это квадратный корень из 256, а считать нужно деления пополам: 2⁸ = 256.', '16 is the square root of 256, but what counts is halvings: 2⁸ = 256.')]),
    { concepts: ['csintro.information-entropy'] }),
  mcq('csintro.m03.q-entropy-compress', bi('У текста A энтропия 1,2 бита на знак, у текста B она равна 4,5 бита на знак. Какой из текстов сожмётся кодом Хаффмана лучше?', 'Text A has an entropy of 1.2 bits per character, text B 4.5 bits per character. Which will compress better with a Huffman code?'),
    options(bi('Текст A: в среднем на знак ему нужно меньше битов, а средняя длина кода Хаффмана близка к энтропии', 'Text A: on average it needs fewer bits per character, and the average length of a Huffman code is close to the entropy'),
      [bi('Текст B, потому что в нём больше информации', 'Text B, because it has more information'), bi('Чем больше в тексте информации, тем он менее предсказуем, а сжатие держится как раз на предсказуемости.', 'More information means less predictability, and compression relies on predictability.')],
      [bi('Одинаково: Хаффман всегда сжимает в 8 раз', 'Equally: Huffman always compresses eightfold'), bi('Насколько сожмётся текст, зависит от частот его знаков. Средняя длина кода на знак не бывает меньше энтропии, какой бы код ни выбрать.', 'How much a text shrinks depends on the frequencies of its characters. No code gets below the entropy on average.')]),
    { concepts: ['csintro.information-entropy', 'csintro.huffman-code'] }),
  mcq('csintro.m03.q-coin', bi('Монета честная: орёл и решка выпадают одинаково часто. Сколько информации несёт результат одного броска?', 'A coin is fair: heads and tails come up equally often. How much information does the result of one toss carry?'),
    options(bi('Один бит', 'One bit'),
      [bi('Два бита, по одному на каждую сторону', 'Two bits, one for each side'), bi('Результат броска называет одну сторону из двух равновероятных, то есть отвечает на один вопрос «да или нет».', 'The result is one side of two equally likely ones, that is, the answer to one yes-or-no question.')],
      [bi('Ноль: результат случаен и ничего не значит', 'Zero: the result is random and means nothing'), bi('Ноль бит несёт ответ, известный заранее. Случайный результат как раз несёт информацию, потому что снимает неопределённость.', 'Zero bits is carried by an answer known in advance. A random result is exactly what carries information, because it removes uncertainty.')]),
    { concepts: ['csintro.information-entropy'] }),
];

export const L7_TASKS: CsTask[] = [ENTROPY_PLAY];

export const L7: Lesson = {
  id: 'csintro.entropy',
  block: 'csintro',
  title: bi('Сколько информации в сообщении', 'How much information a message holds'),
  summary: bi(
    'Урок объясняет, почему одни тексты сжимаются лучше других: информация снимает неопределённость, один бит отвечает на один вопрос «да или нет», а энтропия задаёт предел любого сжатия.',
    'The lesson explains why some texts compress better than others: information removes uncertainty, one bit answers one yes-or-no question, and entropy sets the limit of any compression.'),
  introduces: ['csintro.information-entropy', 'csintro.shannon-entropy-formula'],
  uses: ['csintro.bit', 'csintro.binary', 'csintro.compression', 'csintro.huffman-code', 'csintro.encoding', 'csintro.ascii'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.shannon1948),
  sections: [
    text('hook',
      'Архивист сжал два файла одним и тем же кодом Хаффмана. Каталог с повторяющимися полями ужался в три раза, а уже сжатый архив фотографий не ужался совсем. Значит, у каждого текста есть предел, ниже которого его не сожмёшь. Чтобы понять, где этот предел, нужно ответить на вопрос, который кажется философским: сколько информации в сообщении?',
      'An archivist compressed two files with the same Huffman code. A catalogue with repeated fields shrank threefold, while an already compressed archive of photographs did not shrink at all. So every text has a limit below which it cannot be compressed. To see where this limit lies, we have to answer a question that seems philosophical: how much information does a message hold?',
      'hook'),
    {
      id: 'guess',
      kind: 'explainer',
      explainer: 'csintro.guess',
      step: 'look',
      howto: bi(
        'Модель загадала число от 1 до 64. Выберите ручкой число X и нажмите «Спросить», или нажмите «Спросить о середине». Полоса из 64 клеток гаснет по мере ответов, а счётчик под ней считает вопросы. Потом переключите ручку «Что загадано» на букву и сравните два способа делить буквы на группы.',
        'The model has thought of a number from 1 to 64. Choose a number X with the knob and press Ask, or press Ask about the middle. The strip of 64 cells goes dark as answers come in, and the counter under it counts the questions. Then switch the What is picked knob to a letter and compare the two ways of splitting the letters into groups.'),
    },
    text('halving',
      'Если спрашивать о середине, каждый ответ оставляет половину возможных чисел: 64, 32, 16, 8, 4, 2, 1. Шести вопросов хватает всегда, и меньше чем шестью не обойтись, если не повезёт. Каждый ответ «да» или «нет» — это выбор одного из двух, то есть один бит. Поэтому говорят, что выбор одного числа из 64 равновероятных несёт 6 бит информации: столько раз 64 нужно делить пополам, чтобы дойти до единицы. Выбор из 256 вариантов несёт 8 бит, а выбор из двух вариантов несёт один бит. Это число записывают как log₂ n; полное понятие, стоящее за этим обозначением, курс разберёт в модуле 9, а пока достаточно понимать его как ответ на вопрос «сколько раз делить пополам».',
      'If you ask about the middle, each answer leaves half the possible numbers: 64, 32, 16, 8, 4, 2, 1. Six questions are always enough, and with bad luck you cannot do with fewer. Each yes-or-no answer is a choice of one of two, that is, one bit. That is why one says that choosing one number out of 64 equally likely ones carries 6 bits of information: that is how many times 64 must be halved to reach one. A choice out of 256 carries 8 bits, and a choice out of 2 carries one bit. This number is written log₂ n; the full idea behind this notation comes in module 9, and for now all that matters is “how many times to halve”.'),
    text('unequal',
      'С буквами интереснее, потому что они встречаются неодинаково часто. В модели буква A выпадает в половине случаев, буква B выпадает в четверти случаев, и так далее. Если делить буквы поровну по числу, на любую букву уйдёт три вопроса. Если же каждый раз делить пополам вероятность, первым вопросом «это A?» мы в половине игр сразу угадываем, и в среднем выходит меньше двух вопросов на букву. Этот наименьший средний счёт вопросов называется энтропией источника. Энтропия служит мерой неопределённости и показывает, сколько битов в среднем нужно на один символ при наилучшем коде. Неожиданное сообщение несёт много информации, предсказуемое сообщение несёт мало, а известное заранее не несёт ничего.',
      'Letters are more interesting, because they are not equally frequent. In the model the letter A comes up half the time, B a quarter, and so on. If you split the letters evenly by count, any letter takes three questions. But if you halve the probability each time, the first question “is it A?” wins at once in half the games, and on average it takes fewer than two questions per letter. This smallest average number of questions is called the entropy of the source. Entropy is a measure of uncertainty: it shows how many bits per symbol the best code needs on average. An unexpected message carries much information, a predictable one little, and one known in advance carries none.'),
    text('huffman-link',
      'Теперь видно, откуда берётся предел сжатия. Вопросы «да или нет» и код Хаффмана описывают одно и то же: каждый вопрос соответствует шагу по дереву влево или вправо, а код буквы записывает ответы на вопросы о ней. Средняя длина любого префиксного кода не может быть меньше энтропии, а код Хаффмана подходит к ней ближе всех. Каталог архива с повторяющимися полями предсказуем, у него низкая энтропия, и он сжимается сильно. Уже сжатый файл похож на случайные байты, его энтропия близка к 8 битам на байт, и сжимать в нём больше нечего.',
      'Now we can see where the limit of compression comes from. Yes-or-no questions and the Huffman code are one and the same: each question is a step left or right along the tree, and a letter’s code is the record of the answers about it. The average length of any prefix code cannot be less than the entropy, and the Huffman code comes closest to it. The archive catalogue with repeated fields is predictable, its entropy is low, and it compresses well. An already compressed file looks like random bytes, its entropy is close to 8 bits per byte, and there is nothing left to compress in it.'),
    code('entropy-play', ENTROPY_PLAY, { step: 'practice' }),
    text('after-play',
      'Текст из пятнадцати `a` и одной `b` дал около 0,34 бита на знак: он почти полностью предсказуем. Шестнадцать разных букв, каждая по разу, дали ровно 4 бита, потому что это выбор одной буквы из шестнадцати равновероятных. Слово «abracadabra» оказалось посередине, около 2,04 бита, и код Хаффмана из модели, давший 23 бита на 11 букв, то есть 2,09 бита на букву, подошёл к этому пределу почти вплотную.',
      'The text of fifteen `a` and one `b` gave about 0.34 bits per character: it is almost wholly predictable. Sixteen different letters, each once, gave exactly 4 bits, because that is a choice of one letter out of sixteen equally likely ones. «abracadabra» lies in between, at about 2.04 bits, and the Huffman code from the model, which gave 23 bits for 11 letters, that is 2.09 bits per letter, came almost right up to this limit.'),
    ...history('shannon-story', bi('Статья Шеннона и слово «бит»', 'Shannon’s paper and the word “bit”'),
      bi('Клод Шеннон ввёл меру информации в статье «A Mathematical Theory of Communication» 1948 года и там же впервые напечатал слово «бит», которое предложил Джон Тьюки.', 'Claude Shannon introduced the measure of information in his 1948 paper “A Mathematical Theory of Communication”, and in it the word “bit”, suggested by John Tukey, appeared in print.'),
      bi(
        'В 1948 году инженер Bell Labs Клод Шеннон опубликовал в журнале Bell System Technical Journal статью «Математическая теория связи», в двух частях, в июльском и октябрьском номерах. В ней он отделил информацию от смысла: для инженера связи важно не то, что значит сообщение, а то, из скольких возможных вариантов его выбрали. Шеннон определил энтропию источника сообщений, показал, что никакой код не сделает среднюю длину меньше энтропии, и вычислил, сколько информации можно передать по каналу с помехами. В той же статье он объяснил единицу измерения: если считать в двоичной системе, единицы можно называть двоичными цифрами, «или короче — битами, это слово предложил Дж. У. Тьюки».',
        'In 1948 the Bell Labs engineer Claude Shannon published the paper “A Mathematical Theory of Communication” in the Bell System Technical Journal, in two parts, in the July and October issues. In it he separated information from meaning: what matters to a communication engineer is not what a message means but out of how many possible choices it was selected. Shannon defined the entropy of a message source, showed that no code can make the average length less than the entropy, and computed how much information can be sent over a noisy channel. In the same paper he explained the unit of measure: if the base 2 is used, the units may be called binary digits, “or more briefly bits, a word suggested by J. W. Tukey.”')),
    quiz('exit', ['csintro.m03.q-questions', 'csintro.m03.q-entropy-compress', 'csintro.m03.q-coin'], bi('Проверьте себя', 'Check yourself')),
    ...more(
      text('formula',
        'Энтропию можно посчитать и по формуле: если источник выдаёт символы с вероятностями p₁, p₂, …, pₙ, его энтропия по формуле Шеннона равна H = −Σ pᵢ log₂ pᵢ бит на символ. Каждое слагаемое — вероятность символа, умноженная на число вопросов, которое этот символ стоит в лучшей игре: редкий символ с вероятностью 1/128 стоит 7 вопросов, а частый символ с вероятностью 1/2 стоит один вопрос. Для букв из модели получается 1,98 бита, а для 64 равновероятных чисел получается ровно 6 бит. Готовая функция `entropy` в задании считает по этой формуле, подставляя вместо вероятностей частоты знаков в тексте.',
        'Entropy can also be computed by a formula: if a source emits symbols with probabilities p₁, p₂, …, pₙ, its entropy by Shannon’s formula is H = −Σ pᵢ log₂ pᵢ bits per symbol. Each term is a symbol’s probability times the number of questions this symbol costs in the best game: a rare symbol with probability 1/128 costs 7 questions, a frequent one with probability 1/2 costs one. For the letters of the model this gives 1.98 bits, and for 64 equally likely numbers exactly 6. The ready function `entropy` in the task computes by this formula, using the frequencies of characters in the text in place of the probabilities.'),
    ),
  ],
};
