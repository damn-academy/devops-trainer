// The program tasks of module 10 on rvlab: the function the learner writes,
// the worked example the task opens with, the working solution (the phone
// puzzle is made of its lines), and the hidden cases with a reference answer
// computed in TypeScript. Every case set has 20 inputs: a few fixed ones,
// the rest drawn from the learner's seed (engine/rvlab/ui/lib.ts). This file
// loads only with the task widget, so the course chunk does not carry it.

import { bi, type Bi } from '../../../core/i18n';
import type { FnCase, FnTask } from '../../../engine/rvlab/ui/lib';
import type { RvlabTaskProps } from '../../../engine/rvlab/ui/task';

type Program = Omit<RvlabTaskProps, 'id'>;
const arr = (xs: number[]) => `[${xs.join(', ')}]`;
const q = (s: string) => `«${s}»`;
const qe = (s: string) => `"${s}"`;
const ARRAY = 'la   a0, input\nla   t0, input_len\nlw   a1, 0(t0)';
const WORD = 'la   t0, input2\nlw   a0, 0(t0)';

/** A word the course puts right after every array: a loop that reads one element too many sees it and gives a wrong answer. */
const PAST_END = 999_999;
const arrayCase = (xs: number[], answer: number): FnCase => ({ mem: { input: [...xs, PAST_END], input_len: [xs.length] }, shows: arr(xs), uart: `${answer}\n`, result: answer });
const wordCase = (x: number, answer: number, shows?: string): FnCase => ({ mem: { input2: [x] }, shows: shows ?? String(x), uart: `${answer}\n`, result: answer });
const strShow = (s: string): Bi => ({ ru: q(s), en: qe(s) });

// ── 2. the first program: add two numbers ──

const ADD2: FnTask = {
  id: 'arch.m10.add2', fn: 'add2', print: 'int', limit: 10_000, returns: bi('сумма', 'the sum'),
  setup: 'la   t0, input2\nlw   a0, 0(t0)\nlw   a1, 4(t0)',
  fixed: [{ mem: { input2: [7, 5] }, shows: { ru: '7 и 5', en: '7 and 5' }, uart: '12\n', result: 12 }],
  gen: (r) => { const a = r.int(-1000, 1000), b = r.int(-1000, 1000); return { mem: { input2: [a, b] }, shows: { ru: `${a} и ${b}`, en: `${a} and ${b}` }, uart: `${a + b}\n`, result: a + b }; },
};

// ── 4. loops ──

const MAX: FnTask = {
  id: 'arch.m10.max', fn: 'max', print: 'int', setup: ARRAY, limit: 100_000, returns: bi('наибольший элемент', 'the largest element'),
  fixed: [arrayCase([3, 9, -2, 7], 9), arrayCase([-5, -8, -1], -1), arrayCase([42], 42)],
  gen: (r) => { const xs = r.ints(r.int(1, 30), -500, 500); return arrayCase(xs, Math.max(...xs)); },
};

const popcount = (x: number) => { let n = 0; for (let v = x >>> 0; v; v >>>= 1) n += v & 1; return n; };
const POPCOUNT: FnTask = {
  id: 'arch.m10.popcount', fn: 'popcount', print: 'int', setup: WORD, limit: 100_000, returns: bi('число единичных битов', 'the number of one bits'),
  fixed: [wordCase(0b1011, 3, '0b1011'), wordCase(0, 0), wordCase(-1, 32, '0xffffffff')],
  gen: (r) => { const x = (r.int(0, 0xffff) << 16) | r.int(0, 0xffff); return wordCase(x, popcount(x), '0x' + (x >>> 0).toString(16)); },
};

// ── 5. the stack: recursive factorial ──

const factOf = (n: number) => { let f = 1; for (let k = 2; k <= n; k++) f = Math.imul(f, k); return f; };
const factCase = (n: number): FnCase => ({ mem: { input2: [n] }, shows: `n = ${n}`, uart: `${factOf(n)}\n`, result: factOf(n), ...(n >= 3 ? { minStack: 8 * (n - 1) } : {}) });
const FACT: FnTask = {
  id: 'arch.m10.fact', fn: 'fact', print: 'int', setup: WORD, limit: 200_000, returns: bi('факториал', 'the factorial'), total: 20,
  fixed: [factCase(5), factCase(1), factCase(0), factCase(10)],
  gen: (r, k) => factCase(k < 12 ? k + 1 : r.int(2, 12)),
};

// ── 7. the lab: strings ──

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const word = (r: { int(a: number, b: number): number; str(n: number, a?: string): string }) => r.str(r.int(1, 12), LETTERS + LETTERS.toUpperCase() + '0123456789 ,.-');

const upper = (s: string) => s.replace(/[a-z]/g, (c) => c.toUpperCase());
const upperCase = (s: string): FnCase => ({ mem: { input: s }, shows: strShow(s), uart: upper(s) });
const UPPER: FnTask = {
  id: 'arch.m10.upper', fn: 'upper', print: 'str', setup: 'la   a0, input', limit: 100_000, returns: bi('строка заглавными буквами', 'the string in capitals'),
  fixed: [upperCase('hello, risc-v'), upperCase(''), upperCase('ABC xyz 123')],
  gen: (r) => upperCase(word(r)),
};

const countOf = (s: string, c: string) => [...s].filter((x) => x === c).length;
const countCase = (s: string, c: string): FnCase => ({ mem: { input: s, input2: [c.charCodeAt(0)] }, shows: { ru: `${q(s)} и символ ${q(c)}`, en: `${qe(s)} and the character ${qe(c)}` }, uart: `${countOf(s, c)}\n`, result: countOf(s, c) });
const COUNT: FnTask = {
  id: 'arch.m10.count', fn: 'count', print: 'int', setup: 'la   a0, input\nla   t0, input2\nlw   a1, 0(t0)', limit: 100_000, returns: bi('число вхождений символа', 'the number of occurrences of the character'),
  fixed: [countCase('banana', 'a'), countCase('', 'x'), countCase('risc-v', 'z')],
  gen: (r) => { const s = r.str(r.int(0, 20), 'abcab '); return countCase(s, r.choice(['a', 'b', 'c', ' '])); },
};

// ── the exam ──

const rev = (s: string) => [...s].reverse().join('');
const reverseCase = (s: string): FnCase => ({ mem: { input: s }, shows: strShow(s), uart: rev(s) });
const REVERSE: FnTask = {
  id: 'arch.m10.reverse', fn: 'reverse', print: 'str', setup: 'la   a0, input', limit: 100_000, returns: bi('перевёрнутая строка', 'the reversed string'),
  fixed: [reverseCase('stressed'), reverseCase(''), reverseCase('a')],
  gen: (r) => reverseCase(word(r)),
};

const bsearchCase = (xs: number[], key: number): FnCase => { const i = xs.indexOf(key); return { mem: { input: [...xs, PAST_END], input_len: [xs.length], input2: [key] }, shows: { ru: `${arr(xs)} и ключ ${key}`, en: `${arr(xs)} and the key ${key}` }, uart: `${i}\n`, result: i }; };
const BSEARCH: FnTask = {
  id: 'arch.m10.bsearch', fn: 'bsearch', print: 'int', setup: 'la   a0, input\nla   t0, input_len\nlw   a1, 0(t0)\nla   t0, input2\nlw   a2, 0(t0)', limit: 100_000, returns: bi('номер ключа', 'the index of the key'),
  fixed: [bsearchCase([1, 3, 5, 7, 9, 11], 7), bsearchCase([1, 3, 5], 4), bsearchCase([], 1), bsearchCase([-10], -10)],
  gen: (r) => { const xs = [...new Set(r.ints(r.int(1, 40), -300, 300))].sort((a, b) => a - b); const key = r.int(0, 2) ? r.choice(xs) : r.int(-300, 300); return bsearchCase(xs, key); },
};

const fold = (xs: number[]) => xs.reduce((h, x) => ((h << 1) + x) | 0, 0);
const FOLD: FnTask = {
  id: 'arch.m10.fold', fn: 'fold', print: 'int', setup: ARRAY, limit: 100_000, returns: bi('контрольная сумма', 'the checksum'),
  fixed: [arrayCase([1, 2, 3], 11), arrayCase([], 0), arrayCase([-1, 1], -1)],
  gen: (r) => { const xs = r.ints(r.int(1, 40), -100000, 100000); return arrayCase(xs, fold(xs)); },
};

const itoaCase = (n: number): FnCase => ({ mem: { input2: [n] }, shows: String(n), uart: String(n) });
const ITOA: FnTask = {
  id: 'arch.m10.itoa', fn: 'itoa', print: 'str', setup: 'la   t0, input2\nlw   a0, 0(t0)\nla   a1, input', limit: 200_000, returns: bi('десятичная запись числа', 'the decimal notation of the number'),
  fixed: [itoaCase(2027), itoaCase(0), itoaCase(-45), itoaCase(2147483647)],
  gen: (r) => itoaCase(r.int(0, 3) ? r.int(-99999, 999999) : r.int(-2147483647, 2147483647)),
};

// ── texts of the functions ──

const SUM_DEMO = bi(
  `# Пример: сумма элементов массива.
# a0 — адрес первого элемента, a1 — число элементов.
sum:
    li   t0, 0          # t0: сумма
    li   t1, 0          # t1: номер элемента
sum_loop:
    bge  t1, a1, sum_end   # номер дошёл до длины: выходим
    slli t2, t1, 2      # смещение = номер × 4 байта
    add  t2, a0, t2     # адрес элемента
    lw   t3, 0(t2)      # сам элемент
    add  t0, t0, t3
    addi t1, t1, 1
    j    sum_loop
sum_end:
    mv   a0, t0         # ответ возвращают в a0
    ret`,
  `# Example: the sum of the elements of an array.
# a0 is the address of the first element, a1 the number of elements.
sum:
    li   t0, 0          # t0: the sum
    li   t1, 0          # t1: the index of the element
sum_loop:
    bge  t1, a1, sum_end   # the index reached the length: leave
    slli t2, t1, 2      # offset = index × 4 bytes
    add  t2, a0, t2     # the address of the element
    lw   t3, 0(t2)      # the element itself
    add  t0, t0, t3
    addi t1, t1, 1
    j    sum_loop
sum_end:
    mv   a0, t0         # the answer is returned in a0
    ret`,
);

const SUMTO_DEMO = bi(
  `# Пример: сумма 1 + 2 + … + n, посчитанная рекурсией.
# sumto(n) = n + sumto(n − 1), а sumto(0) = 0.
sumto:
    addi sp, sp, -16    # кадр: место под ra и s0
    sw   ra, 12(sp)     # адрес возврата понадобится после вызова
    sw   s0, 8(sp)      # s0 принадлежит вызвавшему, сохраняем
    mv   s0, a0         # n переживёт вызов в s0
    beqz a0, sumto_end  # sumto(0) = 0, ответ уже в a0
    addi a0, a0, -1
    call sumto          # a0 = sumto(n − 1)
    add  a0, a0, s0     # + n
sumto_end:
    lw   s0, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16     # снимаем кадр
    ret`,
  `# Example: the sum 1 + 2 + … + n computed by recursion.
# sumto(n) = n + sumto(n − 1), and sumto(0) = 0.
sumto:
    addi sp, sp, -16    # a frame: room for ra and s0
    sw   ra, 12(sp)     # the return address is needed after the call
    sw   s0, 8(sp)      # s0 belongs to the caller: save it
    mv   s0, a0         # n survives the call in s0
    beqz a0, sumto_end  # sumto(0) = 0, the answer is already in a0
    addi a0, a0, -1
    call sumto          # a0 = sumto(n − 1)
    add  a0, a0, s0     # + n
sumto_end:
    lw   s0, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16     # take the frame off
    ret`,
);

const STRLEN_DEMO = bi(
  `# Пример: длина строки, которая кончается нулевым байтом.
# a0 — адрес первого символа.
strlen:
    li   t0, 0          # t0: сколько символов уже насчитали
strlen_loop:
    add  t1, a0, t0     # адрес очередного символа
    lbu  t2, 0(t1)      # символ занимает один байт
    beqz t2, strlen_end # нулевой байт: строка кончилась
    addi t0, t0, 1
    j    strlen_loop
strlen_end:
    mv   a0, t0
    ret`,
  `# Example: the length of a string that ends with a zero byte.
# a0 is the address of the first character.
strlen:
    li   t0, 0          # t0: how many characters counted so far
strlen_loop:
    add  t1, a0, t0     # the address of the next character
    lbu  t2, 0(t1)      # a character takes one byte
    beqz t2, strlen_end # a zero byte: the string has ended
    addi t0, t0, 1
    j    strlen_loop
strlen_end:
    mv   a0, t0
    ret`,
);

const starter = (fn: string, ru: string, en: string) => bi(`# ${ru}\n${fn}:\n    \n    ret\n`, `# ${en}\n${fn}:\n    \n    ret\n`);

export const PROGRAMS: Record<string, Program> = {
  add2: {
    task: ADD2,
    text: bi('Напишите функцию add2: она получает два числа в регистрах a0 и a1 и возвращает их сумму в a0. Проверка вызовет её на двадцати парах чисел и напечатает результат готовой подпрограммой курса print_int.', 'Write the function add2: it gets two numbers in registers a0 and a1 and returns their sum in a0. The check calls it on twenty pairs of numbers and prints the result with the course’s ready subroutine print_int.'),
    starter: starter('add2', 'a0 и a1 — два числа; верните их сумму в a0', 'a0 and a1 are two numbers; return their sum in a0'),
    demo: bi('# Пример: разность двух чисел, a0 − a1.\nsub2:\n    sub  a0, a0, a1\n    ret', '# Example: the difference of two numbers, a0 − a1.\nsub2:\n    sub  a0, a0, a1\n    ret'),
    demoFn: { fn: 'sub2', setup: ADD2.setup, print: 'int' },
    demoText: bi('функция sub2 вычитает a1 из a0. Программа курса положила в a0 и a1 числа 7 и 5, вызвала sub2 и напечатала ответ.', 'the function sub2 subtracts a1 from a0. The course program put 7 and 5 into a0 and a1, called sub2 and printed the answer.'),
    solution: 'add2:\n    add  a0, a0, a1\n    ret',
  },
  max: {
    task: MAX,
    text: bi('Напишите функцию max: a0 — адрес первого элемента массива слов, a1 — число элементов, не меньше одного. Верните в a0 наибольший элемент. Числа бывают отрицательными, поэтому сравнивайте их командами для чисел со знаком.', 'Write the function max: a0 is the address of the first element of an array of words, a1 the number of elements, at least one. Return the largest element in a0. The numbers may be negative, so compare them with the instructions for signed numbers.'),
    starter: starter('max', 'a0 — адрес массива, a1 — число элементов; верните наибольший', 'a0 is the array address, a1 the number of elements; return the largest'),
    demo: SUM_DEMO,
    demoFn: { fn: 'sum', setup: ARRAY, print: 'int' },
    demoText: bi('функция sum складывает элементы массива. Курс положил в память массив, вызвал sum и напечатал ответ.', 'the function sum adds up the elements of an array. The course put an array into memory, called sum and printed the answer.'),
    hints: [
      bi('Возьмите первый элемент как «наибольший пока» и пройдите по остальным тем же циклом, что в примере sum.', 'Take the first element as “the largest so far” and go through the rest with the same loop as in the example sum.'),
      bi('Чтобы заменить «наибольший пока», сравните командой ble: если новый элемент не больше, перепрыгните через mv.', 'To replace “the largest so far”, compare with ble: if the new element is not greater, jump over the mv.'),
      bi('Адрес элемента с номером i равен a0 + i × 4; умножение на 4 делает сдвиг slli на 2 разряда.', 'The address of element i is a0 + i × 4; a shift slli by 2 bits multiplies by 4.'),
    ],
    solution: `max:
    lw   t0, 0(a0)
    li   t1, 1
max_loop:
    bge  t1, a1, max_end
    slli t2, t1, 2
    add  t2, a0, t2
    lw   t3, 0(t2)
    ble  t3, t0, max_skip
    mv   t0, t3
max_skip:
    addi t1, t1, 1
    j    max_loop
max_end:
    mv   a0, t0
    ret`,
  },
  popcount: {
    task: POPCOUNT,
    text: bi('Напишите функцию popcount: она получает слово в a0 и возвращает в a0, сколько в нём единичных битов. Для слова 0b1011 ответ 3, для 0xffffffff ответ 32.', 'Write the function popcount: it gets a word in a0 and returns in a0 how many one bits it has. For the word 0b1011 the answer is 3, for 0xffffffff it is 32.'),
    starter: starter('popcount', 'a0 — слово; верните число единичных битов', 'a0 is a word; return the number of one bits'),
    demo: SUM_DEMO,
    demoFn: { fn: 'sum', setup: ARRAY, print: 'int' },
    demoText: bi('та же функция sum, что в разобранном примере: цикл, счётчик и выход по условию.', 'the same function sum as in the worked example: a loop, a counter and an exit on a condition.'),
    solution: `popcount:
    li   t0, 0
pop_loop:
    beqz a0, pop_end
    andi t1, a0, 1
    add  t0, t0, t1
    srli a0, a0, 1
    j    pop_loop
pop_end:
    mv   a0, t0
    ret`,
  },
  fact: {
    task: FACT,
    text: bi('Напишите рекурсивную функцию fact: она получает n в a0 (от 0 до 12) и возвращает n! в a0, причём fact(n) вызывает fact(n − 1). Умножения в RV32I нет, поэтому умножайте готовой подпрограммой курса mul: она возвращает a0 × a1 в a0 и, как любая функция, может испортить a0–a7 и t0–t6.', 'Write the recursive function fact: it gets n in a0 (from 0 to 12) and returns n! in a0, with fact(n) calling fact(n − 1). RV32I has no multiplication, so multiply with the course’s ready subroutine mul: it returns a0 × a1 in a0 and, like any function, may spoil a0–a7 and t0–t6.'),
    starter: starter('fact', 'a0 = n; верните n! в a0, вызывая fact(n − 1) и mul', 'a0 = n; return n! in a0, calling fact(n − 1) and mul'),
    demo: SUMTO_DEMO,
    demoFn: { fn: 'sumto', setup: WORD, print: 'int' },
    demoText: bi('функция sumto считает 1 + 2 + … + n, вызывая сама себя. Курс положил n = 5, поэтому ответ 15.', 'the function sumto computes 1 + 2 + … + n by calling itself. The course put n = 5, so the answer is 15.'),
    hints: [
      bi('Кадр fact устроен так же, как кадр sumto в примере: ra и s0 в стеке, n в s0.', 'The frame of fact is built like the frame of sumto in the example: ra and s0 on the stack, n in s0.'),
      bi('После call fact ответ fact(n − 1) лежит в a0; положите n из s0 в a1 и вызовите mul.', 'After call fact the answer fact(n − 1) is in a0; put n from s0 into a1 and call mul.'),
    ],
    solution: `fact:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   s0, 8(sp)
    mv   s0, a0
    li   t0, 2
    blt  a0, t0, fact_one
    addi a0, a0, -1
    call fact
    mv   a1, s0
    call mul
    j    fact_ret
fact_one:
    li   a0, 1
fact_ret:
    lw   s0, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16
    ret`,
  },
  upper: {
    task: UPPER,
    text: bi('Напишите функцию upper: a0 — адрес строки, которая кончается нулевым байтом. Функция заменяет в той же памяти строчные латинские буквы от a до z заглавными, а остальные символы не трогает. Проверка напечатает строку после вызова.', 'Write the function upper: a0 is the address of a string that ends with a zero byte. The function replaces the lower-case Latin letters a to z with capitals in the same memory and leaves the other characters alone. The check prints the string after the call.'),
    starter: starter('upper', 'a0 — адрес строки; замените строчные буквы заглавными на месте', 'a0 is the string address; replace lower-case letters with capitals in place'),
    demo: STRLEN_DEMO,
    demoFn: { fn: 'strlen', setup: 'la   a0, input', print: 'int' },
    demoText: bi('функция strlen проходит строку байт за байтом до нулевого байта и возвращает её длину.', 'the function strlen walks the string byte by byte to the zero byte and returns its length.'),
    hints: [
      bi('Код буквы a равен 97, z равен 122, а заглавная буква получается вычитанием 32.', 'The code of a is 97, of z is 122, and the capital letter is 32 less.'),
      bi('Байт читают командой lbu и записывают обратно командой sb по тому же адресу.', 'A byte is read with lbu and written back with sb at the same address.'),
    ],
    solution: `upper:
up_loop:
    lbu  t0, 0(a0)
    beqz t0, up_end
    li   t1, 97
    blt  t0, t1, up_next
    li   t1, 122
    bgt  t0, t1, up_next
    addi t0, t0, -32
    sb   t0, 0(a0)
up_next:
    addi a0, a0, 1
    j    up_loop
up_end:
    ret`,
  },
  count: {
    task: COUNT,
    text: bi('Напишите функцию count: a0 — адрес строки, a1 — код символа. Верните в a0, сколько раз этот символ встречается в строке.', 'Write the function count: a0 is the address of a string, a1 the code of a character. Return in a0 how many times the character occurs in the string.'),
    starter: starter('count', 'a0 — адрес строки, a1 — символ; верните число вхождений', 'a0 is the string address, a1 a character; return the number of occurrences'),
    demo: STRLEN_DEMO,
    demoFn: { fn: 'strlen', setup: 'la   a0, input', print: 'int' },
    demoText: bi('функция strlen проходит строку байт за байтом до нулевого байта и возвращает её длину.', 'the function strlen walks the string byte by byte to the zero byte and returns its length.'),
    solution: `count:
    li   t0, 0
cnt_loop:
    lbu  t1, 0(a0)
    beqz t1, cnt_end
    bne  t1, a1, cnt_next
    addi t0, t0, 1
cnt_next:
    addi a0, a0, 1
    j    cnt_loop
cnt_end:
    mv   a0, t0
    ret`,
  },
  reverse: {
    task: REVERSE,
    text: bi('Напишите функцию reverse: a0 — адрес строки, которая кончается нулевым байтом. Функция переворачивает строку на месте: первый символ меняется с последним, второй с предпоследним и так далее.', 'Write the function reverse: a0 is the address of a string that ends with a zero byte. The function reverses the string in place: the first character swaps with the last, the second with the one before last, and so on.'),
    starter: starter('reverse', 'a0 — адрес строки; переверните её на месте', 'a0 is the string address; reverse it in place'),
    solution: `reverse:
    mv   t0, a0
rev_find:
    lbu  t1, 0(t0)
    beqz t1, rev_found
    addi t0, t0, 1
    j    rev_find
rev_found:
    addi t0, t0, -1
rev_swap:
    bgeu a0, t0, rev_end
    lbu  t1, 0(a0)
    lbu  t2, 0(t0)
    sb   t2, 0(a0)
    sb   t1, 0(t0)
    addi a0, a0, 1
    addi t0, t0, -1
    j    rev_swap
rev_end:
    ret`,
  },
  bsearch: {
    task: BSEARCH,
    text: bi('Напишите функцию bsearch: a0 — адрес массива слов, отсортированного по возрастанию, a1 — число элементов (может быть 0), a2 — искомое число. Верните номер элемента, равного a2, или −1, если его нет. Ищите делением пополам: перебор всех элементов подряд проверка тоже примет, но цель задания — двоичный поиск.', 'Write the function bsearch: a0 is the address of an array of words sorted in ascending order, a1 the number of elements (it may be 0), a2 the number to find. Return the index of the element equal to a2, or −1 if there is none. Search by halving: the check accepts a linear scan too, but the point of the task is binary search.'),
    starter: starter('bsearch', 'a0 — массив, a1 — длина, a2 — ключ; верните номер или −1', 'a0 is the array, a1 the length, a2 the key; return the index or −1'),
    solution: `bsearch:
    li   t0, 0
    addi t1, a1, -1
bs_loop:
    blt  t1, t0, bs_none
    add  t2, t0, t1
    srai t2, t2, 1
    slli t3, t2, 2
    add  t3, a0, t3
    lw   t4, 0(t3)
    beq  t4, a2, bs_found
    blt  t4, a2, bs_right
    addi t1, t2, -1
    j    bs_loop
bs_right:
    addi t0, t2, 1
    j    bs_loop
bs_found:
    mv   a0, t2
    ret
bs_none:
    li   a0, -1
    ret`,
  },
  fold: {
    task: FOLD,
    text: bi('Напишите функцию fold: a0 — адрес массива слов, a1 — число элементов (может быть 0). Она сворачивает массив в контрольную сумму: h начинается с нуля, и для каждого элемента x по порядку h становится 2·h + x (переполнение отбрасывается, как при обычном сложении). Верните h.', 'Write the function fold: a0 is the address of an array of words, a1 the number of elements (it may be 0). It folds the array into a checksum: h starts at zero, and for every element x in order h becomes 2·h + x (overflow is dropped, as in ordinary addition). Return h.'),
    starter: starter('fold', 'a0 — массив, a1 — длина; h = 2·h + x для каждого x', 'a0 is the array, a1 the length; h = 2·h + x for every x'),
    solution: `fold:
    li   t0, 0
fold_loop:
    beqz a1, fold_end
    lw   t1, 0(a0)
    slli t0, t0, 1
    add  t0, t0, t1
    addi a0, a0, 4
    addi a1, a1, -1
    j    fold_loop
fold_end:
    mv   a0, t0
    ret`,
  },
  itoa: {
    task: ITOA,
    text: bi('Напишите функцию itoa: a0 — число со знаком, a1 — адрес свободной памяти. Функция записывает туда десятичную запись числа символами с минусом впереди, если число отрицательное, и нулевой байт в конце. Команд деления в RV32I нет: цифры получают вычитанием степеней десяти или делением через вычитание.', 'Write the function itoa: a0 is a signed number, a1 the address of free memory. The function writes the decimal notation of the number there as characters, with a minus in front if the number is negative, and a zero byte at the end. RV32I has no division instructions: get the digits by subtracting powers of ten, or by division through subtraction.'),
    starter: starter('itoa', 'a0 — число, a1 — адрес; запишите туда его десятичную запись', 'a0 is a number, a1 an address; write its decimal notation there'),
    solution: `itoa:
    bgez a0, it_pos
    li   t0, 45
    sb   t0, 0(a1)
    addi a1, a1, 1
    sub  a0, zero, a0
it_pos:
    la   t2, it_pow
    li   t3, 0
it_next:
    lw   t4, 0(t2)
    beqz t4, it_end
    li   t5, 0
it_sub:
    bltu a0, t4, it_digit
    sub  a0, a0, t4
    addi t5, t5, 1
    j    it_sub
it_digit:
    or   t6, t5, t3
    li   t0, 1
    beq  t4, t0, it_put
    beqz t6, it_skip
it_put:
    addi t5, t5, 48
    sb   t5, 0(a1)
    addi a1, a1, 1
    li   t3, 1
it_skip:
    addi t2, t2, 4
    j    it_next
it_end:
    sb   zero, 0(a1)
    ret
    .data
it_pow: .word 1000000000, 100000000, 10000000, 1000000, 100000, 10000, 1000, 100, 10, 1, 0`,
  },
};

export const FN_TASKS = { ADD2, MAX, POPCOUNT, FACT, UPPER, COUNT, REVERSE, BSEARCH, FOLD, ITOA };
