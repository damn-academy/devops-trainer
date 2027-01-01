// The exam of module 10 (plan §6, module 10): one assembly function of four
// (reverse a string, binary search, fold an array into a checksum, a number
// to its decimal string; critical), checked in the rvlab machine on 20
// hidden inputs from the learner's seed like the lesson tasks; a machine
// word to decode into its meaning; a question on the calling convention;
// and, beyond the course, which exception a misaligned jump raises and on
// which instruction, from the RISC-V Unprivileged specification.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options } from '../m02/kit';

/** The program tasks of the exam: exam task id → the key of the program (programs.ts). */
export const EXAM_PROGRAMS: { id: string; key: string; prompt: Bi; label: Bi; solution: Bi }[] = [
  {
    id: 'fn-reverse', key: 'reverse',
    prompt: bi('Напишите функцию reverse, которая переворачивает строку на месте. a0 — адрес строки, которая кончается нулевым байтом.', 'Write the function reverse, which reverses a string in place. a0 is the address of a string that ends with a zero byte.'),
    label: bi('Функция reverse прошла проверку на 20 скрытых строках.', 'The function reverse passed the check on 20 hidden strings.'),
    solution: bi('Сначала найти конец строки, идя до нулевого байта, затем вести два указателя навстречу друг другу и менять байты местами командами lbu и sb, пока левый указатель меньше правого.', 'First find the end of the string by walking to the zero byte, then move two pointers towards each other and swap bytes with lbu and sb while the left pointer is below the right one.'),
  },
  {
    id: 'fn-bsearch', key: 'bsearch',
    prompt: bi('Напишите функцию bsearch, которая ищет число a2 в отсортированном массиве слов по адресу a0 длиной a1 и возвращает его номер или −1.', 'Write the function bsearch, which looks for the number a2 in a sorted array of words at a0 of length a1 and returns its index or −1.'),
    label: bi('Функция bsearch прошла проверку на 20 скрытых массивах.', 'The function bsearch passed the check on 20 hidden arrays.'),
    solution: bi('Держать границы lo = 0 и hi = n − 1, брать середину (lo + hi) >> 1 командой srai, загружать элемент по адресу a0 + середина × 4 и сдвигать одну из границ, пока lo ≤ hi; если границы сошлись, вернуть −1.', 'Keep the bounds lo = 0 and hi = n − 1, take the middle (lo + hi) >> 1 with srai, load the element at a0 + middle × 4 and move one of the bounds while lo ≤ hi; if the bounds have crossed, return −1.'),
  },
  {
    id: 'fn-fold', key: 'fold',
    prompt: bi('Напишите функцию fold, которая сворачивает массив слов по адресу a0 длиной a1 в контрольную сумму h = 2·h + x.', 'Write the function fold, which folds an array of words at a0 of length a1 into the checksum h = 2·h + x.'),
    label: bi('Функция fold прошла проверку на 20 скрытых массивах.', 'The function fold passed the check on 20 hidden arrays.'),
    solution: bi('Начать с h = 0 и для каждого элемента сдвинуть h влево на один разряд командой slli и прибавить элемент; переполнение отбрасывается само, потому что регистр 32-битный.', 'Start with h = 0 and for every element shift h left by one bit with slli and add the element; overflow is dropped by itself, because the register is 32 bits wide.'),
  },
  {
    id: 'fn-itoa', key: 'itoa',
    prompt: bi('Напишите функцию itoa, которая записывает десятичную запись числа a0 со знаком по адресу a1 и ставит в конце нулевой байт.', 'Write the function itoa, which writes the decimal notation of the signed number a0 to the address a1 and puts a zero byte at the end.'),
    label: bi('Функция itoa прошла проверку на 20 скрытых числах.', 'The function itoa passed the check on 20 hidden numbers.'),
    solution: bi('Для отрицательного числа записать минус и сменить знак; затем вычитать степени десяти от 10⁹ до 1, считая, сколько раз каждая поместилась, и записывать цифру 48 + счёт, пропуская ведущие нули, но не последнюю цифру.', 'For a negative number write a minus and flip the sign; then subtract the powers of ten from 10⁹ down to 1, counting how many times each fits, and write the digit 48 + count, skipping leading zeros but not the last digit.'),
  },
];

/** The word of DECODE_X; the module test checks its meaning with the disassembler. */
export const DECODE_X_WORD = 0x00c12083;

const DECODE_X: QuizItem = mcq(
  'arch.m10.x.decode',
  bi('В листинге функции встретилось машинное слово 0x00c12083. Что делает эта команда?', 'A function’s listing contains the machine word 0x00c12083. What does this instruction do?'),
  options(
    [bi('Загружает в ra слово из стека по адресу sp + 12: это lw ra, 12(sp), восстановление адреса возврата перед ret', 'Loads into ra the word from the stack at sp + 12: it is lw ra, 12(sp), restoring the return address before ret'), bi('Код операции 0000011 — загрузка, funct3 = 010 — слово, rd = 00001 = ra, rs1 = 00010 = sp, непосредственное значение 12.', 'The opcode 0000011 is a load, funct3 = 010 a word, rd = 00001 = ra, rs1 = 00010 = sp, and the immediate is 12.')],
    [bi('Записывает ra в стек по адресу sp + 12: это sw ra, 12(sp)', 'Stores ra to the stack at sp + 12: it is sw ra, 12(sp)'), bi('У sw код операции 0100011 и формат S, а здесь 0000011, загрузка формата I.', 'sw has the opcode 0100011 and format S, and here it is 0000011, a load of format I.')],
    [bi('Прибавляет 12 к sp и кладёт результат в ra: это addi ra, sp, 12', 'Adds 12 to sp and puts the result into ra: it is addi ra, sp, 12'), bi('У addi код операции 0010011, а здесь 0000011: команда читает память, а не складывает адрес.', 'addi has the opcode 0010011, and here it is 0000011: the instruction reads memory rather than adding up an address.')],
    [bi('Переходит по адресу sp + 12 и записывает адрес возврата в ra', 'Jumps to sp + 12 and writes the return address into ra'), bi('Так работает jalr с кодом 1100111; здесь код загрузки.', 'That is how jalr works, with the opcode 1100111; here it is a load.')],
  ),
  { concepts: ['arch.machine-code', 'arch.instruction-format', 'arch.calling-convention'], slot: 1 },
);

const CONVENTION: QuizItem = mcq(
  'arch.m10.x.convention',
  bi('Функция g хранит счётчик цикла в регистре t1 и внутри цикла вызывает функцию h. После первого вызова счётчик оказался испорчен. Что нужно исправить по соглашению о вызовах RISC-V?', 'The function g keeps a loop counter in register t1 and calls the function h inside the loop. After the first call the counter is spoiled. What has to be fixed by the RISC-V calling convention?'),
  options(
    [bi('g должна держать счётчик в регистре s, сохранив этот регистр в своём кадре, или сохранять t1 в стеке вокруг вызова', 'g must keep the counter in an s register, saving that register in its frame, or save t1 on the stack around the call'), bi('Регистры t0–t6 вызываемая функция имеет право портить, поэтому значение, которое нужно после вызова, хранят в s0–s11 или сохраняет сама вызывающая функция.', 'The callee is allowed to spoil t0–t6, so a value needed after the call is kept in s0–s11 or saved by the caller itself.')],
    [bi('h должна сохранять и восстанавливать t1', 'h must save and restore t1'), bi('По соглашению h не обязана беречь регистры t: это ошибка g, которая рассчитывала на t1 после вызова.', 'By the convention h need not preserve the t registers: the mistake is in g, which relied on t1 after the call.')],
    [bi('Счётчик нужно передавать в h через a0', 'The counter must be passed to h in a0'), bi('a0 — тоже регистр, который h может испортить, и к тому же h этот счётчик не нужен.', 'a0 is also a register h may spoil, and besides, h does not need the counter.')],
  ),
  { concepts: ['arch.calling-convention', 'arch.stack'], slot: 0 },
);

const MISALIGNED: QuizItem = mcq(
  'arch.m10.x.misaligned',
  bi('Этого не было в курсе. В RV32I без расширения сжатых команд адрес команды должен делиться на 4. Команда jalr перешла по адресу 0x80000102. Что произойдёт по спецификации RISC-V Unprivileged и на какой команде это будет отмечено?', 'This was not in the course. In RV32I without the compressed extension an instruction address must be a multiple of 4. The instruction jalr jumped to 0x80000102. What happens by the RISC-V Unprivileged specification, and on which instruction is it reported?'),
  options(
    [bi('Исключение «невыровненный адрес команды», и его отметят на самой команде перехода', 'An instruction-address-misaligned exception, reported on the jump instruction itself'), bi('Спецификация говорит: исключение instruction-address-misaligned возникает на выполненном переходе, если адрес цели не выровнен, и «This exception is reported on the branch or jump instruction, not on the target instruction».', 'The specification says an instruction-address-misaligned exception is raised on a taken branch or jump if the target is not aligned, and “This exception is reported on the branch or jump instruction, not on the target instruction”.')],
    [bi('Исключение на команде по адресу цели, когда процессор попытается её прочитать', 'An exception on the instruction at the target, when the processor tries to fetch it'), bi('Спецификация нарочно отмечает исключение на самом переходе, а не на цели, чтобы обработчик видел, откуда пришёл неверный адрес.', 'The specification deliberately reports the exception on the jump itself, not on the target, so that the handler sees where the bad address came from.')],
    [bi('Процессор округлит адрес вниз до 0x80000100 и продолжит', 'The processor rounds the address down to 0x80000100 and goes on'), bi('jalr обнуляет только младший бит цели, поэтому 0x80000102 остаётся невыровненным адресом, и переход вызывает исключение.', 'jalr clears only the lowest bit of the target, so 0x80000102 stays a misaligned address, and the jump raises an exception.')],
    [bi('Ничего: невыровненный адрес разрешён, если переход условный и не выполнился', 'Nothing: a misaligned address is allowed if the branch is conditional and not taken'), bi('Для невыполненного условного перехода исключения действительно нет, но jalr — безусловный переход, он выполняется всегда.', 'A conditional branch that is not taken indeed raises nothing, but jalr is an unconditional jump and is always taken.')],
  ),
  { concepts: ['arch.branch-jump', 'arch.pc'], slot: 2 },
);

const tasks: ExamTask[] = [
  ...EXAM_PROGRAMS.map((p): ExamTask => ({
    id: p.id,
    weight: 55,
    critical: true,
    pool: 'fn',
    kind: 'real',
    real: {
      prompt: p.prompt,
      concepts: ['arch.assembly-language', 'arch.branch-jump', 'arch.load-store', 'arch.calling-convention'],
      goals: [{ id: p.key, label: p.label, on: `arch.m10.x.${p.key}`, check: { when: `rvlab.passed has 'arch.m10.${p.key}'` } }],
      solution: p.solution,
    },
  })),
  { id: 'decode', weight: 20, kind: 'quiz', item: DECODE_X },
  { id: 'convention', weight: 15, kind: 'quiz', item: CONVENTION },
  { id: 'misaligned', weight: 10, beyond: true, kind: 'quiz', item: MISALIGNED },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m10.x-explain-stored',
    prompt: bi('Объясните, почему программа может изменить собственную команду и чем за это платит машина с хранимой программой.', 'Explain why a program can change its own instruction and what the stored-program machine pays for this.'),
    keyPoints: [
      bi('Команды и данные лежат в одной памяти как числа, и процессор берёт каждую команду из памяти по адресу из счётчика pc, поэтому выполняет то, что там лежит сейчас.', 'Instructions and data lie in one memory as numbers, and the processor takes every instruction from memory at the address in pc, so it carries out whatever lies there now.'),
      bi('И команды, и данные идут к процессору по одному пути, поэтому процессор ждёт память: это узкое место фон Неймана.', 'Both instructions and data reach the processor along one path, so the processor waits for memory: this is the von Neumann bottleneck.'),
    ],
  },
  {
    id: 'arch.m10.x-explain-ra',
    prompt: bi('Объясните, зачем функция, которая вызывает другую функцию, сохраняет ra в стеке.', 'Explain why a function that calls another function saves ra on the stack.'),
    keyPoints: [
      bi('Команда call записывает в ra новый адрес возврата и затирает старый.', 'The instruction call writes a new return address into ra and overwrites the old one.'),
      bi('Копия в кадре стека позволяет восстановить ra перед ret и вернуться к своему вызывающему, а не в себя.', 'A copy in the stack frame lets the function restore ra before ret and return to its own caller rather than into itself.'),
    ],
  },
];

export const EXAM_M10: Exam = {
  id: 'arch.exam.m10',
  block: 'arch',
  title: bi('Экзамен модуля 10', 'Module 10 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы писать и читать программы на языке ассемблера RISC-V. Первое задание даёт одну функцию из четырёх, и её проверяют в машине rvlab на двадцати скрытых входах, как в уроках; это задание обязательно, без него экзамен не засчитывается. Во втором задании вы прочитаете машинное слово, в третьем ответите на вопрос о соглашении о вызовах, а четвёртое выходит за пределы курса, и ответ на него есть в спецификации RISC-V Unprivileged. В конце вы объясните два вывода модуля своими словами. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can write and read RISC-V assembly programs. The first task gives one function of four, and it is checked in the rvlab machine on twenty hidden inputs, as in the lessons; this task is required, and without it the exam does not count. In the second task you read a machine word, in the third you answer a question on the calling convention, and the fourth goes beyond the course, with its answer in the RISC-V Unprivileged specification. At the end you explain two conclusions of the module in your own words. To pass you need 70 points out of 100.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'docs.riscv.org', 'github.com'],
  inTab: {
    widget: 'arch.m10.exam',
    props: { programs: Object.fromEntries(EXAM_PROGRAMS.map((p) => [p.id, p.key])) },
  },
  tasks,
  explain,
};

export const M10_EXAMS: Exam[] = [EXAM_M10];
export { CONVENTION, DECODE_X, MISALIGNED };
