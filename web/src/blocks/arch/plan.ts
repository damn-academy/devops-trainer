// The module map of the course «Архитектура компьютера» (arch), taken from
// the plan (foundations/arch/COURSE-PLAN.ru.md §4, English titles from
// COURSE-PLAN.md). The course page lists every module of the plan in this
// order; a module whose folder is not built yet shows as «Модуль готовится»,
// and the concept-order check (order.ts) uses the module numbers.

import { bi, type Bi } from '../../core/i18n';

export interface PlannedModule {
  n: number;
  /** The part of the plan (0–9). */
  part: number;
  title: Bi;
  /** Hours for the beginner, intermediate and experienced levels (plan §4). */
  hours: [number, number, number];
}

const m = (n: number, part: number, ru: string, en: string, hours: [number, number, number]): PlannedModule => ({ n, part, title: bi(`Модуль ${n}. ${ru}`, `Module ${n}. ${en}`), hours });

export const PARTS: Bi[] = [
  bi('Карта', 'The map'),
  bi('От электрона к ключу', 'From the electron to the switch'),
  bi('Логика', 'Logic'),
  bi('Компьютер своими руками', 'A computer with your own hands'),
  bi('Скорость: как процессор выполняет больше команд за такт', 'Speed: how a processor runs more instructions per cycle'),
  bi('Память и ввод-вывод', 'Memory and I/O'),
  bi('Биты в мир', 'Bits into the world'),
  bi('История: причины и следствия', 'History: causes and consequences'),
  bi('Сегодня', 'Today'),
  bi('Пробовали и пробуют', 'Tried and being tried'),
];

export const MODULE_PLAN: PlannedModule[] = [
  m(1, 0, 'Путь нажатия клавиши: компьютер как лестница машин', 'The path of a keypress: the computer as a ladder of machines', [4, 3, 2]),
  m(2, 1, 'Электричество, из которого сделаны вычисления', 'The electricity computing is made of', [5, 3, 2]),
  m(3, 1, 'Кремний, дырки и p-n-переход', 'Silicon, holes and the p-n junction', [6, 4, 3]),
  m(4, 1, 'МОП-транзистор и КМОП', 'The MOSFET and CMOS', [7, 5, 4]),
  m(5, 1, 'Как делают чипы: от песка до EUV', 'How chips are made: from sand to EUV', [6, 5, 4]),
  m(6, 2, 'Логика и булева алгебра', 'Logic and Boolean algebra', [6, 4, 2]),
  m(7, 2, 'Числа и арифметика в железе', 'Numbers and arithmetic in hardware', [7, 5, 3]),
  m(8, 2, 'Память из обратной связи: триггеры, такт, автоматы', 'Memory from feedback: flip-flops, the clock, state machines', [7, 5, 3]),
  m(9, 2, 'От схемы к кремнию: HDL, FPGA, ASIC (по выбору)', 'From schematic to silicon: HDL, FPGA, ASIC (optional)', [4, 3, 2]),
  m(10, 3, 'Язык машины: система команд RISC-V', 'The machine’s language: the RISC-V instruction set', [8, 6, 4]),
  m(11, 3, 'Однотактный процессор своими руками', 'A single-cycle processor of your own', [9, 7, 5]),
  m(12, 3, 'Микропрограммное управление', 'Microprogrammed control', [6, 4, 3]),
  m(13, 3, 'Уровень ОС и ассемблера: прерывания, привилегии, загрузка программы', 'The OS and assembly levels: interrupts, privilege, loading a program', [7, 5, 3]),
  m(14, 4, 'Конвейер', 'The pipeline', [7, 5, 4]),
  m(15, 4, 'Предсказание переходов и спекуляция', 'Branch prediction and speculation', [4, 3, 2]),
  m(16, 4, 'Суперскаляр и внеочередное исполнение', 'Superscalar and out-of-order execution', [7, 5, 4]),
  m(17, 4, 'Параллельность: SIMD, потоки, ядра', 'Parallelism: SIMD, threads, cores', [5, 4, 3]),
  m(18, 5, 'Иерархия памяти и кэши', 'The memory hierarchy and caches', [8, 6, 5]),
  m(19, 5, 'DRAM и виртуальная память', 'DRAM and virtual memory', [7, 5, 4]),
  m(20, 5, 'Несколько ядер и одна память', 'Many cores, one memory', [6, 4, 3]),
  m(21, 5, 'Шины, устройства и хранение данных', 'Buses, devices and storage', [6, 4, 3]),
  m(22, 6, 'Как биты становятся картинкой', 'How bits become a picture', [7, 5, 4]),
  m(23, 6, 'Звук и движение: ЦАП, ШИМ, двигатели', 'Sound and motion: DACs, PWM, motors', [6, 4, 3]),
  m(24, 7, 'От реле к лампам', 'From relays to vacuum tubes', [5, 4, 3]),
  m(25, 7, 'От транзистора к микропроцессору', 'From the transistor to the microprocessor', [6, 5, 4]),
  m(26, 7, 'Персональные компьютеры, RISC и стена частот', 'Personal computers, RISC and the frequency wall', [5, 4, 3]),
  m(27, 8, 'Современный процессор изнутри', 'Inside a modern processor', [5, 4, 3]),
  m(28, 8, 'Видеокарта как параллельный вычислитель', 'The GPU as a parallel computer', [7, 5, 4]),
  m(29, 8, 'Ускорители для нейросетей', 'Accelerators for neural networks', [6, 4, 3]),
  m(30, 8, 'Чиплеты и трёхмерная сборка', 'Chiplets and 3D packaging', [4, 3, 2]),
  m(31, 9, 'Другие способы считать: стек, поток данных, троичность, асинхронность', 'Other ways to compute: stacks, dataflow, ternary, asynchronous logic', [6, 5, 4]),
  m(32, 9, 'Машины для языков и для массового параллелизма', 'Machines for languages and for massive parallelism', [5, 4, 3]),
  m(33, 9, 'За пределами КМОП: обратимые, аналоговые, фотонные вычисления и память-вычислитель', 'Beyond CMOS: reversible, analog and photonic computing and processing in memory', [5, 4, 3]),
  m(34, 9, 'Нейроморфные и квантовые компьютеры', 'Neuromorphic and quantum computers', [5, 4, 3]),
];

/** The final project and the final exam (plan §4, §8), added to the course hours. */
export const FINAL_HOURS: [number, number, number] = [12 + 3, 10 + 3, 8 + 3];

/** The module folder of module n: m01 … m34. */
export const moduleDir = (n: number): string => `m${String(n).padStart(2, '0')}`;
