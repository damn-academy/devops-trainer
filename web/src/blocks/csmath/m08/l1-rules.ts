// Lessons «Правила суммы и произведения» and «Перестановки и сочетания» of
// module 8. The working problem about passwords opens the first lesson; the
// count «at least one digit» is first done the tempting wrong way and then
// through the complement, and «at least one digit and at least one sign»
// waits for the lesson on inclusion–exclusion.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { DIVISION } from './proofs';

export const COUNTING: Lesson = {
  id: 'csmath.counting-rules',
  block: 'csmath',
  title: bi('Правила суммы и произведения', 'The sum and product rules'),
  summary: bi(
    'Вы смотрите, как выбор по этапам вырастает в дерево, и считаете его листья. Затем вы формулируете правила произведения и суммы, считаете ими пароли и узнаёте, почему «хотя бы одна цифра» нельзя считать, закрепив цифру на одном месте.',
    'You watch a choice in stages grow into a tree and count its leaves. Then you state the product and sum rules, count passwords with them and learn why “at least one digit” cannot be counted by pinning a digit to one place.',
  ),
  introduces: ['csmath.sum-rule', 'csmath.product-rule'],
  uses: ['csmath.set', 'csmath.set-operations', 'csmath.cartesian-product', 'csmath.python-calc'],
  previews: ['csmath.inclusion-exclusion'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin, CO.pythonItertools),
  sections: [
    text(
      'hook',
      'Сервис требует пароль из 10 символов. Разрешены 94 печатных символа клавиатуры: 52 латинские буквы, 10 цифр и 32 знака, — и в пароле должна быть хотя бы одна цифра и хотя бы один знак. Сколько паролей проходит это правило и сколько лет займёт их перебор со скоростью 10¹⁰ попыток в секунду? К концу модуля вы ответите на оба вопроса точно. Начнём с того, как вообще считают варианты: модель ниже раскладывает выбор по этапам в дерево.',
      'A service requires a password of 10 characters. The 94 printable keyboard characters are allowed: 52 Latin letters, 10 digits and 32 signs, and the password must contain at least one digit and at least one sign. How many passwords pass this rule, and how many years will it take to try them all at 10¹⁰ attempts per second? By the end of the module you will answer both questions exactly. Let us start with how options are counted at all: the model below lays out a choice in stages as a tree.',
      'hook',
    ),
    model(
      'tree',
      'csmath.m08.tree',
      bi(
        'Модель сама выращивает дерево из трёх этапов, на которых 3, 2 и 2 варианта, и считает листья: их 12. Потом включите отмеченный переключатель «Выбор зависит от прошлого»: модель спросит, сколько листьев станет у дерева.',
        'The model grows a tree of three stages with 3, 2 and 2 options and counts the leaves: there are 12. Then turn on the marked switch The choice depends on the past: the model asks how many leaves the tree will have.',
      ),
    ),
    text(
      'what',
      'Каждый лист дерева — один полный выбор, а путь к нему говорит, какой вариант взят на каждом этапе. Если на каждом этапе число вариантов одно и то же, какие бы варианты ни выбрали раньше, то из каждой ветви этапа выходит одинаковое число продолжений, и листьев столько, сколько даёт произведение. Это **[[csmath.product-rule|правило произведения]]**: если выбор идёт по этапам, на первом этапе n₁ вариантов, на втором n₂ и так далее, а число вариантов этапа не зависит от прошлых выборов, то всего вариантов n₁·n₂·…·nₖ. На языке множеств это размер [[csmath.cartesian-product|декартова произведения]]: |A × B| = |A|·|B|, где |A| — число элементов множества A.\n\nВторое правило проще. Если варианты делятся на группы, которые не пересекаются, то их число равно сумме размеров групп: |A ∪ B| = |A| + |B|, когда в A и B нет общих элементов. Это **[[csmath.sum-rule|правило суммы]]**. Модель с переключателем «Выбор зависит от прошлого» показала, где правило произведения перестаёт работать: ветви стали неравными, и листья пришлось складывать по ветвям, то есть применять правило суммы к каждой ветви отдельно.',
      'Every leaf of the tree is one complete choice, and the path to it tells which option was taken at each stage. If every stage has the same number of options whatever was chosen earlier, then every branch of a stage has the same number of continuations, and the leaves number the product. This is the **[[csmath.product-rule|product rule]]**: if a choice goes in stages, with n₁ options at the first stage, n₂ at the second and so on, and the number of options of a stage does not depend on earlier choices, then there are n₁·n₂·…·nₖ options in all. In the language of sets it is the size of a [[csmath.cartesian-product|Cartesian product]]: |A × B| = |A|·|B|, where |A| is the number of elements of the set A.\n\nThe second rule is simpler. If the options split into groups that do not overlap, their number is the sum of the group sizes: |A ∪ B| = |A| + |B| when A and B have no common elements. This is the **[[csmath.sum-rule|sum rule]]**. The model with the The choice depends on the past switch showed where the product rule stops working: the branches became unequal, and the leaves had to be added branch by branch, that is, the sum rule had to be applied to every branch separately.',
    ),
    text(
      'example',
      'Сколько всего паролей из 10 символов, если ограничений нет? Пароль выбирается по 10 этапам, по одному символу на этап, и на каждом этапе 94 варианта, что бы ни стояло раньше. По правилу произведения паролей 94¹⁰ = 53 861 511 409 489 970 176, примерно 5,4·10¹⁹. В году 365,25·24·3600 ≈ 3,16·10⁷ секунд, поэтому за год перебор со скоростью 10¹⁰ попыток в секунду проверит около 3,16·10¹⁷ паролей. Делим одно на другое:\n\n5,39·10¹⁹ / 3,16·10¹⁷ ≈ 171.\n\nПолный перебор займёт около 171 года. В Python это одна строка: `94**10 / (1e10 * 365.25 * 24 * 3600)`.\n\nТеперь правило суммы. ПИН-код бывает из 4 или из 6 цифр. Кодов из 4 цифр 10⁴, из 6 цифр 10⁶, и код не может быть одновременно той и другой длины, поэтому всего кодов 10⁴ + 10⁶ = 1 010 000.',
      'How many passwords of 10 characters are there without restrictions? A password is chosen in 10 stages, one character per stage, and each stage has 94 options whatever came before. By the product rule there are 94¹⁰ = 53 861 511 409 489 970 176 passwords, about 5.4·10¹⁹. A year has 365.25·24·3600 ≈ 3.16·10⁷ seconds, so in a year a search at 10¹⁰ attempts per second checks about 3.16·10¹⁷ passwords. Divide one by the other:\n\n5.39·10¹⁹ / 3.16·10¹⁷ ≈ 171.\n\nA full search takes about 171 years. In Python it is one line: `94**10 / (1e10 * 365.25 * 24 * 3600)`.\n\nNow the sum rule. A PIN has 4 or 6 digits. There are 10⁴ codes of 4 digits and 10⁶ codes of 6 digits, and a code cannot have both lengths at once, so there are 10⁴ + 10⁶ = 1 010 000 codes in all.',
    ),
    task({ id: 'outfits', title: bi('Комплекты одежды', 'Outfits'), prompt: bi('В шкафу лежат рубашки, брюки и обувь: рубашек {a}, пар брюк {b}, пар обуви {c}. Сколько разных комплектов «рубашка, брюки, обувь» можно собрать?', 'A wardrobe holds {a} shirts, {b} pairs of trousers and {c} pairs of shoes. How many different outfits “shirt, trousers, shoes” can be put together?'), gen: G.outfits }),
    task({ id: 'pins', title: bi('Коды разной длины', 'Codes of different lengths'), prompt: bi('Код состоит из {l1} или из {l2} символов, и каждый символ — одна из {q} кнопок. Сколько всего разных кодов?', 'A code has {l1} or {l2} characters, and each character is one of {q} buttons. How many different codes are there?'), gen: G.pinLengths }),
    text(
      'complement',
      'Теперь первое ограничение из рабочей задачи: в пароле должна быть хотя бы одна цифра. Соблазнительно рассуждать так: выберем, на каком из 10 мест стоит цифра (10 способов), какая это цифра (10 способов), а остальные 9 мест заполним как угодно (94⁹ способов). Попробуйте посчитать сами, прежде чем читать дальше.',
      'Now the first restriction of the working problem: the password must contain at least one digit. It is tempting to reason like this: choose which of the 10 places holds the digit (10 ways), which digit it is (10 ways), and fill the other 9 places freely (94⁹ ways). Try to count it yourself before reading on.',
    ),
    check('tries', [
      math(
        'csmath.counting-rules.s0',
        bi('Сколько паролей из 10 символов (94 разрешённых символа, среди них 10 цифр) содержат хотя бы одну цифру? Ответ можно записать выражением, например 2^10 − 1 (знак ^ означает степень).', 'How many passwords of 10 characters (94 allowed characters, 10 of them digits) contain at least one digit? The answer may be written as an expression, such as 2^10 − 1 (the sign ^ means a power).'),
        { type: 'number', value: '94^10 - 84^10', exact: true, mistakes: [
          { id: 'pin', answer: '10*10*94^9', why: bi('Так пароль с двумя цифрами, например 1a2bcdefgh, посчитан дважды: цифру можно «назначить» и на первое, и на третье место. Чем больше цифр, тем больше повторов, поэтому число выходит даже больше, чем всех паролей. Посчитайте наоборот: из всех паролей вычтите те, где цифр нет вовсе: 94¹⁰ − 84¹⁰.', 'This counts a password with two digits, such as 1a2bcdefgh, twice: the digit can be “assigned” to the first place or to the third. The more digits, the more repeats, so the number even exceeds the number of all passwords. Count the other way round: subtract the passwords with no digit at all from all passwords: 94¹⁰ − 84¹⁰.') },
          { id: 'only', answer: '84^10', why: bi('84¹⁰ — пароли, в которых нет ни одной цифры. Нужны остальные: 94¹⁰ − 84¹⁰.', '84¹⁰ is the passwords without a single digit. The rest are needed: 94¹⁰ − 84¹⁰.') },
        ] },
        { concepts: ['csmath.product-rule', 'csmath.sum-rule'] },
      ),
    ]),
    text(
      'complement-why',
      'Пароли с цифрой и пароли без цифр — две группы, которые не пересекаются и вместе дают все пароли. По правилу суммы «с цифрой» = «все» − «без цифр». Паролей без цифр 84¹⁰: на каждом месте любой из 94 − 10 = 84 символов. Получается 94¹⁰ − 84¹⁰ = 36 371 388 532 891 878 400, то есть около двух третей всех паролей. Такой приём называют подсчётом через дополнение: когда «хотя бы один» считать трудно, считают «ни одного» и вычитают.\n\nВторое ограничение, «и хотя бы один знак», так просто не вычтешь: пароли без цифр и пароли без знаков пересекаются, и правило суммы к ним напрямую не применить. Этот подсчёт ждёт урока о формуле включений и исключений.',
      'Passwords with a digit and passwords without digits are two groups that do not overlap and together make up all passwords. By the sum rule, “with a digit” = “all” − “without digits”. There are 84¹⁰ passwords without digits: each place holds any of 94 − 10 = 84 characters. That gives 94¹⁰ − 84¹⁰ = 36 371 388 532 891 878 400, about two thirds of all passwords. This method is called counting through the complement: when “at least one” is hard to count, count “none” and subtract.\n\nThe second restriction, “and at least one sign”, cannot be subtracted so simply: the passwords without digits and the passwords without signs overlap, and the sum rule cannot be applied to them directly. This count waits for the lesson on the inclusion–exclusion formula.',
    ),
    ...only(
      ['experienced'],
      text(
        'python',
        'Для маленьких случаев подсчёт удобно проверять перебором. `itertools.product("ab1", repeat=3)` перебирает все 3³ = 27 строк длины 3 из символов a, b и 1, и `sum(1 for w in product("ab1", repeat=3) if "1" in w)` даёт 19 = 27 − 8. В лабораторной модуля вы сравните так перебор с формулой.',
        'For small cases a count is easy to check by a search. `itertools.product("ab1", repeat=3)` goes through all 3³ = 27 strings of length 3 over the symbols a, b and 1, and `sum(1 for w in product("ab1", repeat=3) if "1" in w)` gives 19 = 27 − 8. In the lab of the module you will compare a search with a formula this way.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.counting-rules.exit',
        bi('Номер машины — три буквы из 12 и три цифры. Почему вариантов 12³·10³, а не 12³ + 10³?', 'A licence plate is three letters out of 12 and three digits. Why are there 12³·10³ options and not 12³ + 10³?'),
        options(
          [bi('Номер состоит из букв и цифр сразу, и к любым буквам подходят любые цифры', 'A plate consists of letters and digits at once, and any digits go with any letters'), bi('Это выбор по этапам, где число вариантов этапа не зависит от прошлых: правило произведения.', 'This is a choice in stages where the number of options of a stage does not depend on earlier ones: the product rule.')],
          [bi('Буквы и цифры не пересекаются', 'Letters and digits do not overlap'), bi('Непересекающиеся группы складывают, когда выбирают что-то одно из них. Номер содержит и буквы, и цифры.', 'Disjoint groups are added when one thing is chosen from them. A plate contains both letters and digits.')],
          [bi('12³ + 10³ считает номера без повторов', '12³ + 10³ counts the plates without repeats'), bi('Сумма вообще не считает номера: она считает выбор одной части, букв или цифр.', 'The sum does not count plates at all: it counts the choice of one part, letters or digits.')],
        ),
        { concepts: ['csmath.product-rule', 'csmath.sum-rule'] },
      ),
    ]),
  ],
};

export const PERMS: Lesson = {
  id: 'csmath.permutations-combinations',
  block: 'csmath',
  title: bi('Перестановки и сочетания', 'Permutations and combinations'),
  summary: bi(
    'Вы смотрите, как люди рассаживаются по креслам, а затем склеиваете рассадки одного комитета в стопку. Так появляется правило деления: число комитетов равно числу рассадок, делённому на число порядков. Затем вы выводите формулу C(n, k) и доказываете её подсчётом рассадок двумя путями.',
    'You watch people take numbered chairs and then glue the seatings of one committee into a stack. This gives the division rule: the number of committees is the number of seatings divided by the number of orders. Then you derive the formula for C(n, k) and prove it by counting the seatings along two paths.',
  ),
  introduces: ['csmath.permutation', 'csmath.combination', 'csmath.binomial-coefficient'],
  uses: ['csmath.product-rule', 'csmath.sum-rule', 'csmath.set', 'csmath.python-calc'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin, CO.pythonComb),
  sections: [
    text(
      'hook',
      'В команде четыре человека, и двоих нужно назначить на дежурство. Если дежурства разные, дневное и ночное, важно, кто какое взял; если одинаковые, важно только, кто дежурит. Во сколько раз второе число меньше первого? Модель ниже сажает людей на кресла и отвечает на этот вопрос.',
      'A team has four people, and two of them must be put on duty. If the duties differ, day and night, it matters who took which; if they are the same, it only matters who is on duty. How many times smaller is the second number than the first? The model below seats people on chairs and answers this question.',
      'hook',
    ),
    model(
      'seating',
      'csmath.m08.seating',
      bi(
        'Модель сама сажает четырёх человек на два кресла и выкладывает все 12 рассадок карточками. Потом включите отмеченный переключатель «Нам не важен порядок»: модель спросит, сколько получится стопок. Ручки «Людей n» и «Кресел k» меняют размеры задачи.',
        'The model seats four people on two chairs and lays out all 12 seatings as cards. Then turn on the marked switch Order does not matter: the model asks how many stacks there will be. The People n and Chairs k knobs change the size of the problem.',
      ),
    ),
    text(
      'what',
      'Рассадка k человек из n по k пронумерованным креслам — выбор по этапам: на первое кресло n вариантов, на второе n − 1, и так до n − k + 1 на последнее. По правилу произведения рассадок n·(n − 1)·…·(n − k + 1). Когда кресел столько же, сколько людей, получается произведение n·(n − 1)·…·2·1. Его обозначают n! и читают «эн факториал»: 1! = 1, 2! = 2, 3! = 6, 4! = 24, 5! = 120, а 0! по договорённости равно 1. Расстановку n предметов в ряд называют **[[csmath.permutation|перестановкой]]**, и всего их n!.\n\nТеперь порядок не важен. Выбор k предметов из n без учёта порядка называют сочетанием, а число таких выборов — **[[csmath.binomial-coefficient|биномиальным коэффициентом]]** C(n, k), читается «из n по k» (в других книгах пишут (n над k) в скобках). Модель склеила рассадки одного комитета в стопку. В каждой стопке столько карточек, сколькими способами k выбранных людей можно рассадить по k креслам, то есть k!. Это правило деления: если каждый нужный предмет посчитан ровно k! раз, общее число делят на k!. Отсюда\n\nC(n, k) = n·(n − 1)·…·(n − k + 1) / k! = n! / (k!·(n − k)!).',
      'Seating k out of n people on k numbered chairs is a choice in stages: n options for the first chair, n − 1 for the second, and so on down to n − k + 1 for the last. By the product rule there are n·(n − 1)·…·(n − k + 1) seatings. When there are as many chairs as people, this is the product n·(n − 1)·…·2·1. It is written n! and read “n factorial”: 1! = 1, 2! = 2, 3! = 6, 4! = 24, 5! = 120, and 0! equals 1 by convention. An arrangement of n objects in a row is called a **[[csmath.permutation|permutation]]**, and there are n! of them.\n\nNow order does not matter. A choice of k objects out of n regardless of order is called a combination, and the number of such choices is the **[[csmath.binomial-coefficient|binomial coefficient]]** C(n, k), read “n choose k” (other books write it as n over k in brackets). The model glued the seatings of one committee into a stack. Every stack holds as many cards as there are ways to seat the k chosen people on k chairs, that is k!. This is the division rule: if every object we want is counted exactly k! times, the total is divided by k!. Hence\n\nC(n, k) = n·(n − 1)·…·(n − k + 1) / k! = n! / (k!·(n − k)!).',
    ),
    text(
      'example',
      'Сколькими способами из 10 человек выбрать комитет из трёх? Рассадок по трём креслам 10·9·8 = 720. Каждый комитет встречается среди них 3! = 6 раз, поэтому комитетов\n\n720 / 6 = 120.\n\nВ Python есть обе функции: `math.perm(10, 3)` возвращает 720, а `math.comb(10, 3)` возвращает 120.\n\nДругой пример: сколько разных слов, не обязательно осмысленных, можно составить из букв слова «ЛАЛА»? Если считать две буквы Л разными, перестановок 4! = 24. Но перестановка двух Л между собой и двух А между собой даёт то же слово, поэтому каждое слово посчитано 2!·2! = 4 раза, и слов 24 / 4 = 6: ЛЛАА, ЛАЛА, ЛААЛ, АЛЛА, АЛАЛ, ААЛЛ.',
      'In how many ways can a committee of three be chosen out of 10 people? There are 10·9·8 = 720 seatings on three chairs. Each committee appears among them 3! = 6 times, so there are\n\n720 / 6 = 120\n\ncommittees. Python has both functions: `math.perm(10, 3)` returns 720, and `math.comb(10, 3)` returns 120.\n\nAnother example: how many different words, not necessarily meaningful, can be made of the letters of the word “LALA”? If the two letters L are treated as different, there are 4! = 24 permutations. But swapping the two L’s with each other and the two A’s with each other gives the same word, so every word is counted 2!·2! = 4 times, and there are 24 / 4 = 6 words: LLAA, LALA, LAAL, ALLA, ALAL, AALL.',
    ),
    check('tries', [
      math('csmath.permutations-combinations.s0', bi('Сколькими способами можно расставить на полке 6 разных книг?', 'In how many ways can 6 different books be arranged on a shelf?'), { type: 'number', value: '720', exact: true, mistakes: [{ id: 'six', answer: '36', why: bi('6·6 разрешает поставить одну книгу дважды. На первое место 6 книг, на второе 5 оставшихся и так далее: 6! = 720.', '6·6 lets one book stand twice. 6 books for the first place, 5 remaining for the second and so on: 6! = 720.') }] }, { concepts: ['csmath.permutation'] }),
      math('csmath.permutations-combinations.s1', bi('Сколькими способами из 8 человек выбрать двоих дежурных на одинаковое дежурство?', 'In how many ways can two people be chosen out of 8 for the same duty?'), { type: 'number', value: '28', exact: true, mistakes: [{ id: 'ord', answer: '56', why: bi('56 = 8·7 — рассадки по двум разным дежурствам. Дежурство одно, поэтому каждая пара посчитана дважды: 56 / 2 = 28.', '56 = 8·7 is the seatings on two different duties. There is one duty, so every pair is counted twice: 56 / 2 = 28.') }] }, { concepts: ['csmath.binomial-coefficient'] }),
    ]),
    task({ id: 'medals', title: bi('Медали', 'Medals'), prompt: bi('В забеге {n} бегунов. Сколькими способами могут распределиться золотая, серебряная и бронзовая медали?', 'A race has {n} runners. In how many ways can the gold, silver and bronze medals be distributed?'), gen: G.medals }),
    task({ id: 'committee', title: bi('Комитет', 'A committee'), prompt: bi('Сколькими способами из {n} человек можно выбрать комитет из {k} человек, если все члены комитета равны?', 'In how many ways can a committee of {k} people be chosen out of {n} if all members are equal?'), gen: G.committee }),
    proof('prove-division', DIVISION.blocks, bi('Правило деления', 'The division rule'), bi('Соберите из блоков доказательство формулы для числа комитетов: посчитайте рассадки двумя путями. Один блок лишний.', 'Assemble from blocks the proof of the formula for the number of committees: count the seatings along two paths. One block is extra.')),
    quiz('exit', [
      mcq(
        'csmath.permutations-combinations.exit',
        bi('Почему C(n, k) = C(n, n − k)?', 'Why is C(n, k) = C(n, n − k)?'),
        options(
          [bi('Выбрать k человек в комитет — то же самое, что выбрать n − k, которые в него не войдут', 'Choosing k people for a committee is the same as choosing the n − k who stay out'), bi('Каждому комитету соответствует ровно одна группа оставшихся, и наоборот, поэтому чисел столько же.', 'Every committee matches exactly one group of those left out, and back, so the numbers are equal.')],
          [bi('Потому что k! = (n − k)!', 'Because k! = (n − k)!'), bi('Это верно только при k = n − k. Равенство держится при любом k.', 'That holds only for k = n − k. The equality holds for any k.')],
          [bi('Порядок не важен', 'Order does not matter'), bi('Порядок не важен в обеих частях, но это не объясняет, почему они равны.', 'Order does not matter on both sides, but that does not explain why they are equal.')],
        ),
        { concepts: ['csmath.binomial-coefficient'] },
      ),
    ]),
  ],
};
