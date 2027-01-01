// Module 2 «Электричество, из которого сделаны вычисления» of the course arch
// (plan: foundations/arch/COURSE-PLAN.ru.md §6, module 2): charge, voltage,
// current and Ohm's law on a breadboard, the capacitor and the RC time, the
// energy of one switching and the chip's power, the slow wires inside a
// chip, the lab, the final quiz and the module exam. blocks/arch/index.ts
// collects these exports by name.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { SEMI_WIDGETS } from '../../../engine/semi';
import type { ArchConceptText } from '../concepts';
import { EXAM_M02, M02_EXAM_QUIZ } from './exam';
import { scene } from './kit';
import { M02_LESSON_LIST } from './lessons';
import { electronsScene } from './models/electrons';
import { fillScene } from './models/fill';
import { joulesScene } from './models/joules';
import { wireScene } from './models/wire';
import { M02_FINAL_QUIZ, M02_LESSON_QUIZ } from './quiz';

export const M02_LESSONS: Lesson[] = M02_LESSON_LIST;

export const M02_MODULE: CourseModule = {
  title: bi('Модуль 2. Электричество, из которого сделаны вычисления', 'Module 2. The electricity computing is made of'),
  lessons: M02_LESSONS.map((l) => l.id),
  exam: EXAM_M02.id,
};

export const M02_QUIZ: QuizItem[] = [...M02_LESSON_QUIZ, ...M02_FINAL_QUIZ, ...M02_EXAM_QUIZ];
export const M02_EXAMS: Exam[] = [EXAM_M02];
export const M02_WIDGETS: WidgetReg[] = SEMI_WIDGETS;
export const M02_EXPLAINERS: ExplainerReg[] = [
  scene(electronsScene, ['arch.charge', 'arch.current', 'arch.resistance', 'arch.drift-vs-signal']),
  scene(fillScene, ['arch.capacitance', 'arch.rc-delay']),
  scene(joulesScene, ['arch.switching-energy', 'arch.power']),
  scene(wireScene, ['arch.wire-delay']),
];

/** The page of the exam's documentation viewer: the numbers of the SN74HC00 datasheet the beyond task needs. */
export const M02_DOCS: DocPage[] = [{
  id: 'web/ti.com/sn74hc00',
  source: 'www.ti.com',
  title: 'SNx4HC00 Quadruple 2-Input NAND Gates (Texas Instruments, SCLS181H)',
  url: 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf',
  version: 'SCLS181H',
  sections: [
    { id: 'description', title: 'Description', body: 'The SNx4HC00 devices contain four independent 2-input NAND gates. They perform the Boolean function Y = NOT(A AND B) in positive logic.' },
    { id: 'recommended', title: 'Recommended Operating Conditions', body: 'VCC, supply voltage: MIN 2 V, NOM 5 V, MAX 6 V.' },
    { id: 'electrical', title: 'Electrical Characteristics', body: 'Ci, input capacitance (VCC = 2 V to 6 V): TYP 3 pF, MAX 10 pF.' },
    { id: 'switching', title: 'Operating Characteristics', body: 'Cpd, power dissipation capacitance per gate (no load): TYP 20 pF.' },
  ],
}];

/** The glossary sentences of the module's concepts, as the lessons explain them. */
export const M02_CONCEPTS: ArchConceptText[] = [
  { id: 'arch.charge', short: bi('Заряд — то, что переносят электроны; измеряется в кулонах, один кулон — заряд примерно 6 · 10¹⁸ электронов.', 'Charge is what electrons carry; it is measured in coulombs, and one coulomb is the charge of about 6 · 10¹⁸ electrons.'), forms: { ru: ['заряда', 'заряду', 'зарядом', 'заряде', 'заряды'], en: ['charges'] } },
  { id: 'arch.voltage', short: bi('Напряжение показывает, сколько энергии получает каждый кулон заряда, проходя от одной точки цепи к другой; измеряется в вольтах.', 'Voltage shows how much energy each coulomb of charge gains between two points of a circuit; it is measured in volts.'), forms: { ru: ['напряжения', 'напряжению', 'напряжением', 'напряжении'], en: ['voltages'] } },
  { id: 'arch.current', short: bi('Ток — заряд, который проходит через сечение провода за секунду; измеряется в амперах.', 'Current is the charge that passes through the cross-section of a wire per second; it is measured in amperes.'), forms: { ru: ['тока', 'току', 'током', 'токе', 'токи'], en: ['currents'] } },
  { id: 'arch.resistance', short: bi('Сопротивление показывает, насколько деталь мешает току; по закону Ома I = U / R, измеряется в омах.', 'Resistance shows how much a part hinders the current; by Ohm’s law I = U / R, and it is measured in ohms.'), forms: { ru: ['сопротивления', 'сопротивлению', 'сопротивлением', 'сопротивлении'], en: ['resistances'] } },
  { id: 'arch.kirchhoff', short: bi('Законы Кирхгофа: сумма токов, входящих в развилку, равна сумме выходящих, а напряжения по замкнутому контуру в сумме дают напряжение источника.', 'Kirchhoff’s laws: the currents entering a junction add up to the currents leaving it, and the voltages around a closed loop add up to the source’s voltage.'), forms: { ru: ['законов Кирхгофа', 'законам Кирхгофа', 'закон Кирхгофа', 'закона Кирхгофа'], en: ['Kirchhoff’s law', 'Kirchhoff’s first law'] } },
  { id: 'arch.capacitance', short: bi('Ёмкость — сколько заряда нужно принести на конденсатор, чтобы поднять его напряжение на вольт: C = Q / U; измеряется в фарадах.', 'Capacitance is how much charge has to be brought to a capacitor to raise its voltage by a volt: C = Q / U; it is measured in farads.'), forms: { ru: ['ёмкости', 'ёмкостью', 'ёмкостей', 'емкость', 'емкости'], en: ['capacitances'] } },
  { id: 'arch.rc-delay', short: bi('Постоянная времени RC — произведение сопротивления на ёмкость; за неё напряжение проходит 63 % пути, а до половины питания доходит за 0,69 · RC.', 'The RC time constant is the product of resistance and capacitance; in this time the voltage covers 63 % of the way, and it reaches half the supply in 0.69 · RC.'), forms: { ru: ['постоянной времени', 'постоянную времени', 'постоянная времени'], en: ['time constant'] } },
  { id: 'arch.switching-energy', short: bi('Энергия переключения — CV², энергия, которую питание отдаёт за один цикл узла, когда он заряжается и разряжается.', 'Switching energy is CV², the energy the supply gives per cycle of a node as it charges and discharges.'), forms: { ru: ['энергии переключения', 'энергию переключения', 'энергией переключения'], en: [] } },
  { id: 'arch.power', short: bi('Мощность — энергия за секунду, измеряется в ваттах; мощность кристалла на переключения P = N · α · C · V² · f.', 'Power is energy per second, measured in watts; a chip’s switching power is P = N · α · C · V² · f.'), forms: { ru: ['мощности', 'мощностью'], en: [] } },
  { id: 'arch.drift-vs-signal', short: bi('Электроны сносит вдоль провода со скоростью долей миллиметра в секунду, а изменение поля, то есть сигнал, бежит по проводу с долей скорости света.', 'Electrons drift along a wire at a fraction of a millimetre per second, while the change of the field, the signal, runs along it at a fraction of the speed of light.'), forms: { ru: ['скорость дрейфа', 'скорости дрейфа', 'скорость сигнала', 'скорости сигнала'], en: ['drift speed', 'signal speed'] } },
  { id: 'arch.wire-delay', short: bi('Задержка в проводнике — время зарядки провода через его же сопротивление; сопротивление и ёмкость растут с длиной, поэтому задержка растёт как квадрат длины.', 'Wire delay is the time it takes to charge a wire through its own resistance; resistance and capacitance grow with length, so the delay grows as the square of the length.'), forms: { ru: ['задержки в проводнике', 'задержку в проводнике', 'задержкой в проводнике', 'задержка в проводе', 'задержку в проводе'], en: ['wire delays'] } },
];
