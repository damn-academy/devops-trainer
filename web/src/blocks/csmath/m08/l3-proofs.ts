// Lessons «Принцип Дирихле», «Формула включений и исключений» and
// «Доказательства подсчётом» of module 8. The working problem about
// passwords is solved in the second of them.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { COMPRESSION, EQUAL_SUMS, PASCAL, ROW_SUM } from './proofs';

export const PIGEON: Lesson = {
  id: 'csmath.pigeonholes',
  block: 'csmath',
  title: bi('Принцип Дирихле', 'The pigeonhole principle'),
  summary: bi(
    'Вы отвечаете, обязательно ли у двоих из 367 человек совпадает день рождения, и из этого ответа выводите принцип Дирихле. Затем вы доказываете им существование того, что нельзя предъявить, и узнаёте, почему никакая программа сжатия не делает короче каждый файл.',
    'You answer whether two of 367 people must share a birthday and derive the pigeonhole principle from the answer. Then you use it to prove the existence of things nobody can point to and learn why no compression program makes every file shorter.',
  ),
  introduces: ['csmath.pigeonhole'],
  uses: ['csmath.existence-proof', 'csmath.contradiction-proof', 'csmath.product-rule', 'csmath.sum-rule', 'csmath.power-set'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin, CO.rittaud, CO.pigeonhole),
  sections: [
    text(
      'hook',
      'Иногда ответ на вопрос «сколько» не нужен: достаточно знать, что что-то обязательно существует. Начнём с вопроса, на который можно ответить, ничего не считая.',
      'Sometimes the answer to “how many” is not needed: it is enough to know that something must exist. Let us start with a question that can be answered without counting anything.',
      'hook',
    ),
    check('first', [
      mcq(
        'csmath.pigeonholes.s0',
        bi('В зале 367 человек. Обязательно ли среди них найдутся двое, родившиеся в один и тот же день года?', 'A hall holds 367 people. Must two of them have been born on the same day of the year?'),
        options(
          [bi('Да, обязательно', 'Yes, they must'), bi('Дней в году не больше 366. Если бы у всех 367 человек дни рождения были разные, понадобилось бы 367 разных дней.', 'A year has at most 366 days. If all 367 people had different birthdays, 367 different days would be needed.')],
          [bi('Нет, но почти наверняка', 'No, but almost surely'), bi('Здесь не нужно ничего оценивать: разных дней всего 366, а людей больше.', 'Nothing has to be estimated here: there are only 366 different days, and there are more people.')],
          [bi('Только если в зале нет родившихся 29 февраля', 'Only if nobody in the hall was born on 29 February'), bi('29 февраля уже учтено: вместе с ним дней 366, а людей 367.', '29 February is already counted: with it there are 366 days, and there are 367 people.')],
        ),
        { concepts: ['csmath.pigeonhole'] },
      ),
    ]),
    text(
      'what',
      'Вы рассуждали так: если бы все дни рождения были разными, дней понадобилось бы больше, чем их есть. Это **[[csmath.pigeonhole|принцип Дирихле]]**: если n + 1 предмет разложить по n ящикам, то в каком-то ящике окажутся хотя бы два предмета. Доказательство — от противного: если в каждом ящике не больше одного предмета, предметов не больше n.\n\nОбобщение: если предметов больше чем (r − 1)·n, то в каком-то из n ящиков их хотя бы r. Иначе в каждом ящике было бы не больше r − 1 предмета, а всего не больше (r − 1)·n. Например, среди 25 человек хотя бы трое родились в одном месяце: 25 > 2·12.\n\nПринцип не говорит, какой ящик переполнен, и не обещает, что пустых ящиков нет: все 367 человек могут родиться 1 января. Он доказывает существование, не предъявляя пример, и в этом его сила.',
      'You reasoned like this: if all birthdays were different, more days would be needed than there are. This is the **[[csmath.pigeonhole|pigeonhole principle]]**: if n + 1 objects are put into n boxes, some box holds at least two objects. The proof is by contradiction: if every box holds at most one object, there are at most n objects.\n\nThe generalisation: if there are more than (r − 1)·n objects, some of the n boxes holds at least r of them. Otherwise every box would hold at most r − 1 objects, at most (r − 1)·n in all. For example, among 25 people at least three were born in the same month: 25 > 2·12.\n\nThe principle does not say which box is overfull and does not promise that no box is empty: all 367 people may be born on 1 January. It proves existence without showing an example, and that is its strength.',
    ),
    task({ id: 'guarantee', title: bi('Сколько нужно предметов', 'How many objects are needed'), prompt: bi('Ящики — {n} {boxRu}. Какое наименьшее число предметов гарантирует, что в каком-то ящике окажется хотя бы {r}?', 'The boxes are the {n} {boxEn}. What is the smallest number of objects that guarantees at least {r} in some box?'), gen: G.pigeonGuarantee }),
    text(
      'compression',
      'Важное следствие для программиста: никакая программа сжатия без потерь не делает короче каждый файл. Файлов длины n бит 2ⁿ, а файлов короче — 1 + 2 + … + 2ⁿ⁻¹ = 2ⁿ − 1, считая пустой. Если бы программа укорачивала каждый файл длины n, два разных файла сжались бы в один и тот же, и распаковка не смогла бы вернуть оба. Поэтому любой архиватор какие-то файлы удлиняет; на практике это файлы, в которых нет повторов, например уже сжатые.',
      'An important consequence for a programmer: no lossless compression program makes every file shorter. There are 2ⁿ files of n bits and 1 + 2 + … + 2ⁿ⁻¹ = 2ⁿ − 1 shorter ones, the empty one included. If a program shortened every file of length n, two different files would compress to the same one, and decompression could not recover both. So any archiver makes some files longer; in practice these are files without repetitions, such as files already compressed.',
    ),
    proof('prove-compression', COMPRESSION.blocks, bi('Сжатие не укорачивает всё', 'Compression does not shorten everything'), bi('Соберите из блоков доказательство того, что никакая программа сжатия без потерь не делает короче каждый файл длины n бит. Один блок лишний.', 'Assemble from blocks the proof that no lossless compression program makes every file of n bits shorter. One block is extra.')),
    proof('prove-sums', EQUAL_SUMS.steps, bi('Наборы с равными суммами', 'Groups with equal sums'), bi('Докажите по шагам, что среди любых десяти различных чисел от 1 до 99 найдутся два непересекающихся набора с одинаковой суммой. Для каждого шага выберите, на что он опирается.', 'Prove step by step that among any ten different numbers from 1 to 99 there are two disjoint groups with the same sum. For each step choose what it rests on.')),
    ...history(
      'history',
      bi('Ящики Дирихле', 'Dirichlet’s boxes'),
      bi('Принцип носит имя Дирихле, который пользовался им в 1834 году, но уже в книге Жана Лерешона 1622 года сказано, что у двух людей обязательно одинаковое число волос.', 'The principle bears the name of Dirichlet, who used it in 1834, but a 1622 book by Jean Leurechon already says that two people must have the same number of hairs.'),
      bi(
        'Немецкий математик Петер Густав Лежён Дирихле в 1834 году рассуждал о раскладке предметов по ящикам, и по-немецки принцип до сих пор называют Schubfachprinzip, «принцип ящиков стола». Однако историки Бенуа Ритто и Альбрехт Хеффер нашли то же рассуждение на два века раньше, в книге французского иезуита Жана Лерешона «Selectæ Propositiones» 1622 года: там сказано, что у двух людей обязательно одинаковое число волос и одинаковое число монет. В английском языке ящики превратились в голубятню, и принцип называют pigeonhole principle.',
        'The German mathematician Peter Gustav Lejeune Dirichlet reasoned about putting objects into boxes in 1834, and in German the principle is still called the Schubfachprinzip, the “drawer principle”. Yet the historians Benoît Rittaud and Albrecht Heeffer found the same argument two centuries earlier, in the 1622 book Selectæ Propositiones by the French Jesuit Jean Leurechon, which says that two people must have the same number of hairs and the same number of coins. In English the boxes became a dovecote, and the principle is called the pigeonhole principle.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.pigeonholes.exit',
        bi('Хеш-функция переводит строки любой длины в 64-битные числа. Что гарантирует принцип Дирихле?', 'A hash function maps strings of any length to 64-bit numbers. What does the pigeonhole principle guarantee?'),
        options(
          [bi('Есть две разные строки с одинаковым хешем', 'There are two different strings with the same hash'), bi('Строк бесконечно много, а значений хеша 2⁶⁴, поэтому совпадения обязательно есть.', 'There are infinitely many strings and 2⁶⁴ hash values, so collisions must exist.')],
          [bi('Каждое значение хеша у кого-то встречается', 'Every hash value is taken by some string'), bi('Принцип говорит о переполненном ящике, а не об отсутствии пустых.', 'The principle speaks of an overfull box, not of the absence of empty ones.')],
          [bi('Совпадение можно быстро найти', 'A collision can be found quickly'), bi('Принцип доказывает существование, но ничего не говорит о том, как найти пример.', 'The principle proves existence but says nothing about how to find an example.')],
        ),
        { concepts: ['csmath.pigeonhole'] },
      ),
    ]),
  ],
};

export const INCLEX: Lesson = {
  id: 'csmath.inclusion-exclusion-lesson',
  block: 'csmath',
  title: bi('Формула включений и исключений', 'The inclusion–exclusion formula'),
  summary: bi(
    'Вы складываете три пересекающихся множества и смотрите, какие области посчитаны дважды и трижды, а затем исправляете счёт. Из этого вы получаете формулу включений и исключений, решаете ею задачу о паролях и считаете перестановки, где ни один предмет не остался на месте.',
    'You add three overlapping sets and see which regions are counted twice and three times, then fix the count. From this you get the inclusion–exclusion formula, solve the password problem with it and count the permutations in which no object stays in place.',
  ),
  introduces: ['csmath.inclusion-exclusion'],
  uses: ['csmath.sum-rule', 'csmath.product-rule', 'csmath.set-operations', 'csmath.binomial-coefficient', 'csmath.permutation', 'csmath.divisibility'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin, CO.derangement, CO.hald),
  sections: [
    text(
      'hook',
      'Сколько чисел от 1 до 30 делятся хотя бы на одно из чисел 2, 3 и 5? Чисел, делящихся на 2, — 15, на 3 — 10, на 5 — 6, но ответ не 31: число 6 делится и на 2, и на 3 и попало в сумму дважды. Модель ниже показывает, какие числа посчитаны сколько раз.',
      'How many numbers from 1 to 30 are divisible by at least one of 2, 3 and 5? There are 15 numbers divisible by 2, 10 by 3 and 6 by 5, but the answer is not 31: the number 6 is divisible by both 2 and 3 and entered the sum twice. The model below shows how many times each number is counted.',
      'hook',
    ),
    model(
      'venn',
      'csmath.m08.venn-count',
      bi(
        'Модель сама складывает три круга: сумма 31 больше настоящего ответа, потому что жёлтые области посчитаны дважды, а красный центр — трижды. Нажмите отмеченную кнопку «Вычесть попарные пересечения»: модель спросит, сколько раз будет посчитан центр. Затем нажмите «Прибавить тройное пересечение».',
        'The model adds the three circles: the sum 31 is more than the real answer, because the yellow regions are counted twice and the red centre three times. Press the marked Subtract the pairwise intersections button: the model asks how many times the centre will be counted. Then press Add the triple intersection.',
      ),
    ),
    text(
      'what',
      'Для двух множеств всё просто: в сумме |A| + |B| общие элементы посчитаны дважды, поэтому\n\n|A ∪ B| = |A| + |B| − |A ∩ B|.\n\nДля трёх множеств модель показала три шага: сложить размеры множеств, вычесть размеры попарных пересечений и прибавить размер тройного:\n\n|A ∪ B ∪ C| = |A| + |B| + |C| − |A ∩ B| − |A ∩ C| − |B ∩ C| + |A ∩ B ∩ C|.\n\nЭто **[[csmath.inclusion-exclusion|формула включений и исключений]]**. Её можно проверить по одному элементу: если он лежит ровно в m множествах, первый шаг считает его m раз, второй вычитает C(m, 2) раз, третий прибавляет C(m, 3) раз. При m = 3 получается 3 − 3 + 1 = 1, при m = 2 получается 2 − 1 = 1, при m = 1 — один раз. Для n множеств слагаемые продолжают чередовать знак: пересечения по одному множеству прибавляют, по два вычитают, по три прибавляют, и так далее.',
      'For two sets it is simple: in the sum |A| + |B| the common elements are counted twice, so\n\n|A ∪ B| = |A| + |B| − |A ∩ B|.\n\nFor three sets the model showed three steps: add the sizes of the sets, subtract the sizes of the pairwise intersections and add the size of the triple one:\n\n|A ∪ B ∪ C| = |A| + |B| + |C| − |A ∩ B| − |A ∩ C| − |B ∩ C| + |A ∩ B ∩ C|.\n\nThis is the **[[csmath.inclusion-exclusion|inclusion–exclusion formula]]**. It can be checked element by element: if an element lies in exactly m sets, the first step counts it m times, the second subtracts it C(m, 2) times and the third adds it C(m, 3) times. For m = 3 that gives 3 − 3 + 1 = 1, for m = 2 it gives 2 − 1 = 1, and for m = 1 once. For n sets the terms keep alternating in sign: intersections of one set are added, of two subtracted, of three added, and so on.',
    ),
    text(
      'passwords',
      'Теперь рабочая задача модуля. Пусть A — пароли без цифр, B — пароли без знаков. Нам нужны пароли, которые не лежат ни в A, ни в B, то есть все пароли, кроме A ∪ B. Размеры такие:\n\n|A| = 84¹⁰, потому что на каждом месте любой из 94 − 10 символов;\n|B| = 62¹⁰, потому что на каждом месте любой из 94 − 32 символов;\n|A ∩ B| = 52¹⁰, потому что остаются только буквы.\n\nПо формуле включений и исключений\n\n94¹⁰ − |A ∪ B| = 94¹⁰ − 84¹⁰ − 62¹⁰ + 52¹⁰ = 35 676 644 272 972 595 200.\n\nЭто около 3,57·10¹⁹, то есть две трети всех паролей. Перебор со скоростью 10¹⁰ попыток в секунду проверит их за\n\n3,57·10¹⁹ / 3,16·10¹⁷ ≈ 113 лет.\n\nПравило «хотя бы одна цифра и хотя бы один знак» уменьшило работу перебора всего на треть: со 171 года до 113 лет.',
      'Now the working problem of the module. Let A be the passwords without digits and B the passwords without signs. We need the passwords that lie in neither A nor B, that is, all passwords except A ∪ B. The sizes are:\n\n|A| = 84¹⁰, because each place holds any of 94 − 10 characters;\n|B| = 62¹⁰, because each place holds any of 94 − 32 characters;\n|A ∩ B| = 52¹⁰, because only letters remain.\n\nBy inclusion–exclusion\n\n94¹⁰ − |A ∪ B| = 94¹⁰ − 84¹⁰ − 62¹⁰ + 52¹⁰ = 35 676 644 272 972 595 200.\n\nThat is about 3.57·10¹⁹, two thirds of all passwords. A search at 10¹⁰ attempts per second checks them in\n\n3.57·10¹⁹ / 3.16·10¹⁷ ≈ 113 years.\n\nThe rule “at least one digit and at least one sign” cut the work of a search by only a third: from 171 years to 113.',
    ),
    check('tries', [
      math('csmath.inclusion-exclusion-lesson.s0', bi('Сколько паролей из 10 символов (52 буквы, 10 цифр, 32 знака) содержат хотя бы одну цифру и хотя бы один знак? Запишите ответ выражением со степенями.', 'How many passwords of 10 characters (52 letters, 10 digits, 32 signs) contain at least one digit and at least one sign? Write the answer as an expression with powers.'), { type: 'number', value: '94^10 - 84^10 - 62^10 + 52^10', exact: true, mistakes: [{ id: 'noadd', answer: '94^10 - 84^10 - 62^10', why: bi('Пароли из одних букв лежат и среди паролей без цифр, и среди паролей без знаков, поэтому вычтены дважды. Их 52¹⁰, и их нужно прибавить обратно.', 'The letters-only passwords lie both among the passwords without digits and among those without signs, so they were subtracted twice. There are 52¹⁰ of them, and they must be added back.') }] }, { concepts: ['csmath.inclusion-exclusion'] }),
    ]),
    task({ id: 'union-two', title: bi('Делится на одно из двух', 'Divisible by one of two'), prompt: bi('Сколько чисел от 1 до {N} делятся на {a} или на {b}?', 'How many numbers from 1 to {N} are divisible by {a} or by {b}?'), gen: G.unionTwo }),
    task({ id: 'at-least-once', title: bi('Хотя бы один раз', 'At least once'), prompt: bi('Строка длины {L} составлена из {q} разных символов, среди которых есть символ #. Сколько строк содержат # хотя бы один раз?', 'A string of length {L} is made of {q} different symbols, # among them. How many strings contain # at least once?'), gen: G.atLeastOnce }),
    text(
      'derangements',
      'Ещё одна классическая задача. Секретарь разложил n писем по n конвертам с адресами наугад. Сколькими способами можно разложить письма так, чтобы ни одно не попало в свой конверт? Такие перестановки называют беспорядками. Пусть Aᵢ — перестановки, где письмо i на своём месте. В Aᵢ остальные n − 1 писем стоят как угодно, поэтому |Aᵢ| = (n − 1)!; в пересечении двух таких множеств |Aᵢ ∩ Aⱼ| = (n − 2)!, и так далее. Пересечений по k множеств C(n, k), и формула включений и исключений даёт\n\nD(n) = n! − C(n, 1)·(n − 1)! + C(n, 2)·(n − 2)! − … = n!·(1 − 1/1! + 1/2! − … ± 1/n!).\n\nДля четырёх писем D(4) = 24 − 24 + 12 − 4 + 1 = 9. Та же задача известна как задача о шляпах: n гостей сдали шляпы в гардероб, и гардеробщик вернул их, перепутав.',
      'One more classic problem. A secretary put n letters into n addressed envelopes at random. In how many ways can the letters be put so that none gets into its own envelope? Such permutations are called derangements. Let Aᵢ be the permutations with letter i in its place. In Aᵢ the other n − 1 letters stand in any order, so |Aᵢ| = (n − 1)!; in the intersection of two such sets |Aᵢ ∩ Aⱼ| = (n − 2)!, and so on. There are C(n, k) intersections of k sets, and inclusion–exclusion gives\n\nD(n) = n! − C(n, 1)·(n − 1)! + C(n, 2)·(n − 2)! − … = n!·(1 − 1/1! + 1/2! − … ± 1/n!).\n\nFor four letters D(4) = 24 − 24 + 12 − 4 + 1 = 9. The same problem is known as the hat-check problem: n guests left their hats in a cloakroom, and the attendant gave them back mixed up.',
    ),
    task({ id: 'derange', title: bi('Письма не в своих конвертах', 'Letters not in their envelopes'), prompt: bi('{n} писем разложены по {n} конвертам с адресами. Сколькими способами можно это сделать так, чтобы ни одно письмо не оказалось в своём конверте?', '{n} letters are put into {n} addressed envelopes. In how many ways can this be done so that no letter is in its own envelope?'), gen: G.derange }),
    ...history(
      'history',
      bi('Задача о совпадениях', 'The problem of coincidences'),
      bi('Задачу о беспорядках первым рассмотрел Пьер Ремон де Монмор в 1708 году, а решение появилось во втором издании его книги в 1713 году.', 'Pierre Rémond de Montmort first considered the problem of derangements in 1708, and the solution appeared in the second edition of his book in 1713.'),
      bi(
        'Французский математик Пьер Ремон де Монмор в 1708 году выпустил книгу «Опыт анализа азартных игр» (Essay d’analyse sur les jeux de hazard). Среди игр в ней разобрана игра в совпадения: две колоды открывают карта за картой и смотрят, совпадёт ли где-нибудь карта первой колоды с картой второй. Подсчёт раскладок без единого совпадения и есть подсчёт беспорядков. Полное решение Монмор опубликовал во втором издании книги в 1713 году; тогда же к той же формуле пришёл Николай Бернулли.',
        'In 1708 the French mathematician Pierre Rémond de Montmort published the book Essay d’analyse sur les jeux de hazard. Among its games is the game of coincidences: two decks are turned up card by card to see whether a card of the first deck ever matches a card of the second. Counting the layouts without a single match is counting derangements. Montmort published the full solution in the second edition of the book in 1713; Nicholas Bernoulli reached the same formula at the same time.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'surj',
        'Та же формула считает отображения «на». Отображений n-элементного множества в k-элементное kⁿ; те, что пропускают данный элемент, — (k − 1)ⁿ, пропускают данные два — (k − 2)ⁿ. Поэтому отображений, которые попадают в каждый элемент, kⁿ − C(k, 1)·(k − 1)ⁿ + C(k, 2)·(k − 2)ⁿ − …',
        'The same formula counts onto maps. There are kⁿ maps from an n-element set to a k-element one; those that miss a given element number (k − 1)ⁿ, those that miss two given ones (k − 2)ⁿ. So the maps that hit every element number kⁿ − C(k, 1)·(k − 1)ⁿ + C(k, 2)·(k − 2)ⁿ − …',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.inclusion-exclusion-lesson.exit',
        bi('Почему в формуле для трёх множеств тройное пересечение прибавляют, а не вычитают?', 'Why is the triple intersection added, not subtracted, in the formula for three sets?'),
        options(
          [bi('Элемент центра сначала посчитан трижды, затем трижды вычтен, и без поправки он не посчитан вовсе', 'An element of the centre is first counted three times, then subtracted three times, and without a correction it is not counted at all'), bi('3 − 3 = 0, поэтому центр нужно вернуть один раз.', '3 − 3 = 0, so the centre must be added back once.')],
          [bi('Чтобы знаки чередовались', 'So that the signs alternate'), bi('Чередование — следствие, а не причина: оно получается из подсчёта, сколько раз учтён каждый элемент.', 'Alternation is a consequence, not a reason: it comes from counting how many times each element is taken into account.')],
          [bi('Потому что тройное пересечение самое маленькое', 'Because the triple intersection is the smallest'), bi('Размер здесь ни при чём: знак определяется тем, сколько раз элемент уже учтён.', 'Size has nothing to do with it: the sign depends on how many times an element is already counted.')],
        ),
        { concepts: ['csmath.inclusion-exclusion'] },
      ),
    ]),
  ],
};

export const COMBPROOFS: Lesson = {
  id: 'csmath.combinatorial-proofs',
  block: 'csmath',
  title: bi('Доказательства подсчётом', 'Proofs by counting'),
  summary: bi(
    'Вы считаете комитеты с Аней и без неё и видите, что вместе они дают все комитеты. Из этого получаются доказательство правила треугольника Паскаля и суммы его ряда без единой выкладки. Затем вы доказываете равенства, строя биекцию между множествами.',
    'You count the committees with Anna and without her and see that together they give all committees. This yields a proof of the rule of Pascal’s triangle and of the sum of its row without a single calculation. Then you prove equalities by building a bijection between sets.',
  ),
  introduces: ['csmath.combinatorial-proof', 'csmath.bijective-proof'],
  uses: ['csmath.binomial-coefficient', 'csmath.pascal-triangle', 'csmath.sum-rule', 'csmath.product-rule', 'csmath.bijection', 'csmath.power-set'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin, S.bookOfProof),
  sections: [
    text(
      'hook',
      'Среди пяти человек есть Аня, и нужно выбрать комитет из двух. Посчитайте комитеты двумя способами, а потом сравните ответы.',
      'Anna is among five people, and a committee of two must be chosen. Count the committees in two ways and then compare the answers.',
      'hook',
    ),
    check('first', [
      math('csmath.combinatorial-proofs.s0', bi('Сколько комитетов из двух человек, в которые входит Аня?', 'How many committees of two include Anna?'), { type: 'number', value: '4', exact: true, mistakes: [{ id: 'c52', answer: '10', why: bi('10 — это все комитеты. Если Аня уже в комитете, второго члена выбирают из четырёх остальных.', '10 is all committees. If Anna is already in, the second member is chosen out of the other four.') }] }, { concepts: ['csmath.binomial-coefficient'] }),
      math('csmath.combinatorial-proofs.s1', bi('Сколько комитетов из двух человек, в которые Аня не входит?', 'How many committees of two do not include Anna?'), { type: 'number', value: '6', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Без Ани остаются четыре человека, и из них выбирают двоих: C(4, 2) = 6.', 'Without Anna four people remain, and two are chosen out of them: C(4, 2) = 6.') }] }, { concepts: ['csmath.binomial-coefficient'] }),
    ]),
    text(
      'what',
      'Комитеты с Аней и без неё — две непересекающиеся группы, которые вместе дают все комитеты, поэтому 4 + 6 = 10 = C(5, 2). Если заменить 5 на n, а 2 на k, получится равенство C(n, k) = C(n − 1, k − 1) + C(n − 1, k) — правило треугольника Паскаля. Мы доказали его, не раскрыв ни одной формулы: посчитали одно и то же множество двумя способами и приравняли ответы. Так устроено **[[csmath.combinatorial-proof|комбинаторное доказательство]]**: придумать множество, которое левая часть равенства считает одним способом, а правая — другим.\n\nВторой приём — **[[csmath.bijective-proof|доказательство биекцией]]**. Если между двумя множествами есть [[csmath.bijection|биекция]], то есть каждому элементу первого соответствует ровно один элемент второго и наоборот, то в них поровну элементов. Например, подмножества множества из n элементов взаимно однозначно соответствуют строкам из n нулей и единиц: на месте i стоит 1, если элемент i взят. Поэтому подмножеств столько же, сколько строк, — 2ⁿ. А подмножества размера k соответствуют строкам ровно с k единицами, и их C(n, k).',
      'The committees with Anna and without her are two disjoint groups that together give all committees, so 4 + 6 = 10 = C(5, 2). Replacing 5 by n and 2 by k gives the equality C(n, k) = C(n − 1, k − 1) + C(n − 1, k), the rule of Pascal’s triangle. We proved it without expanding a single formula: we counted one set in two ways and equated the answers. This is how a **[[csmath.combinatorial-proof|combinatorial proof]]** works: find a set that the left side of an equality counts one way and the right side another.\n\nThe second method is the **[[csmath.bijective-proof|bijective proof]]**. If there is a [[csmath.bijection|bijection]] between two sets, so that every element of the first matches exactly one element of the second and back, they have the same number of elements. For example, the subsets of a set of n elements match the strings of n zeros and ones one to one: place i holds 1 if element i is taken. So there are as many subsets as strings, 2ⁿ. And the subsets of size k match the strings with exactly k ones, so there are C(n, k) of them.',
    ),
    proof('prove-pascal', PASCAL.blocks, bi('Правило треугольника Паскаля', 'The rule of Pascal’s triangle'), bi('Соберите из блоков доказательство равенства C(n, k) = C(n − 1, k − 1) + C(n − 1, k) подсчётом комитетов. Один блок лишний.', 'Assemble from blocks the proof of C(n, k) = C(n − 1, k − 1) + C(n − 1, k) by counting committees. One block is extra.')),
    proof('prove-row', ROW_SUM.steps, bi('Сумма ряда', 'The sum of a row'), bi('Докажите по шагам, что C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ: посчитайте подмножества двумя способами. Для каждого шага выберите, на что он опирается.', 'Prove step by step that C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ: count the subsets in two ways. For each step choose what it rests on.')),
    text(
      'paths',
      'Биекция помогает и в задачах о путях. Сколько кратчайших путей по сетке улиц ведут из угла в угол квартала 4 × 3, если идти можно только вправо и вверх? Каждый путь — строка из 7 шагов, 4 из которых «вправо» и 3 «вверх», и каждая такая строка — путь. Строк столько, сколько способов выбрать 4 места для «вправо» из 7, поэтому путей C(7, 4) = 35.',
      'A bijection helps with path problems too. How many shortest paths along a street grid lead from corner to corner of a 4 × 3 block if one may only go right and up? Every path is a string of 7 steps, 4 of them “right” and 3 “up”, and every such string is a path. There are as many strings as ways to choose 4 places for “right” out of 7, so there are C(7, 4) = 35 paths.',
    ),
    task({ id: 'grid', title: bi('Пути по сетке', 'Grid paths'), prompt: bi('Из левого нижнего угла сетки в правый верхний нужно дойти шагами вправо и вверх в любом порядке; шагов вправо нужно сделать {a}, шагов вверх {b}. Сколько таких путей?', 'From the bottom left corner of a grid to the top right one needs {a} steps right and {b} steps up in any order. How many such paths are there?'), gen: G.gridPaths }),
    task({ id: 'subsets', title: bi('Подмножества', 'Subsets'), prompt: bi('Сколько подмножеств у множества из {n} элементов, считая пустое и само множество?', 'How many subsets does a set of {n} elements have, counting the empty set and the set itself?'), gen: G.subsets }),
    quiz('exit', [
      mcq(
        'csmath.combinatorial-proofs.exit',
        bi('Как подсчётом доказать, что k·C(n, k) = n·C(n − 1, k − 1)?', 'How can counting prove that k·C(n, k) = n·C(n − 1, k − 1)?'),
        options(
          [bi('Посчитать комитеты из k человек с председателем двумя способами', 'Count the committees of k people with a chair in two ways'), bi('Слева: выбрать комитет, затем председателя из k членов. Справа: выбрать председателя из n, затем остальных k − 1 из n − 1.', 'On the left: choose the committee, then the chair among its k members. On the right: choose the chair out of n, then the other k − 1 out of n − 1.')],
          [bi('Сократить обе части на k', 'Cancel k on both sides'), bi('Это алгебраическое доказательство, а спрашивают о подсчёте, и сокращение здесь ничего не даёт.', 'That is an algebraic proof, while the question is about counting, and cancelling gives nothing here.')],
          [bi('Построить биекцию между комитетами из k и из k − 1 человек', 'Build a bijection between committees of k and of k − 1 people'), bi('Таких комитетов разное число, и биекции между ними обычно нет.', 'There are different numbers of such committees, and usually no bijection between them.')],
        ),
        { concepts: ['csmath.combinatorial-proof'] },
      ),
    ]),
  ],
};
