// Third-party materials of the course arch and the ground for using each one
// (plan §10, criterion ПРВ-1): title, author, source, licence and what we
// changed. Everything else in the course (living models, schematics, charts,
// our own drawings of chips «по опубликованным данным», the emulators) is our
// own. Each licence below was read on its source page on the date in
// `checked`; a test checks that every entry is complete and that no licence
// forbids derivatives or commercial use (ND and NC are not used at all).
//
// Sharing rules: a CC BY-SA item is shown unchanged or changed under the same
// licence, with the author and licence next to it (ПРВ-3). Text scans that
// their owners put up for reading (the EDVAC report, DEC manuals) are linked,
// not copied. Nand2Tetris (CC BY-NC-SA 3.0) is only recommended reading.

import { bi, type Bi } from '../../core/i18n';

export type MediaLicense = 'PD-USGov-Military-Army' | 'PD-USGov-POTUS' | 'PD-expired' | 'CC BY 2.5' | 'CC BY 4.0' | 'CC BY-SA 3.0' | 'CC BY-SA 4.0';

export interface MediaItem {
  id: string;
  title: Bi;
  author: string;
  /** The page the licence was read on. */
  source: string;
  /** The file itself, when the course may serve it. */
  file?: string;
  license: MediaLicense;
  /** The licence as the source page states it, verbatim. */
  licenseText: string;
  /** What the course changes, or that it changes nothing. */
  changes: Bi;
  checked: string;
}

const none = bi('Без изменений.', 'Unchanged.');

export const MEDIA: MediaItem[] = [
  {
    id: 'eniac-beck-snyder',
    title: bi('Глен Бек и Бетти Снайдер программируют ENIAC в здании 328 Баллистической исследовательской лаборатории', 'Glen Beck and Betty Snyder program the ENIAC in building 328 at the Ballistic Research Laboratory'),
    author: 'Unknown author (U.S. Army Photo)',
    source: 'https://commons.wikimedia.org/wiki/File:Glen_Beck_and_Betty_Snyder_program_the_ENIAC_in_building_328_at_the_Ballistic_Research_Laboratory.jpg',
    file: 'https://upload.wikimedia.org/wikipedia/commons/d/d3/Glen_Beck_and_Betty_Snyder_program_the_ENIAC_in_building_328_at_the_Ballistic_Research_Laboratory.jpg',
    license: 'PD-USGov-Military-Army',
    licenseText: 'Public domain: {{PD-USGov-Military-Army}} (File:Eniac.jpg redirects here)',
    changes: none,
    checked: '2027-01-01',
  },
  {
    id: 'first-transistor-replica',
    title: bi('Реплика первого точечного транзистора (Lucent Technologies, 1997)', 'Replica of the first point-contact transistor (Lucent Technologies, 1997)'),
    author: 'Federal employee (Executive Office of the President of the United States)',
    source: 'https://commons.wikimedia.org/wiki/File:Replica-of-first-transistor.jpg',
    file: 'https://upload.wikimedia.org/wikipedia/commons/b/bf/Replica-of-first-transistor.jpg',
    license: 'PD-USGov-POTUS',
    licenseText: 'Public domain: {{PD-USGov-POTUS}}',
    changes: none,
    checked: '2027-01-01',
  },
  {
    id: 'cray-1-deutsches-museum',
    title: bi('Cray-1 в Немецком музее', 'Cray-1 in the Deutsches Museum'),
    author: 'Clemens Pfeiffer',
    source: 'https://commons.wikimedia.org/wiki/File:Cray-1-deutsches-museum.jpg',
    file: 'https://upload.wikimedia.org/wikipedia/commons/f/f7/Cray-1-deutsches-museum.jpg',
    license: 'CC BY 2.5',
    licenseText: 'Creative Commons Attribution 2.5 Generic ({{self|cc-by-2.5}})',
    changes: none,
    checked: '2027-01-01',
  },
  {
    id: 'core-memory-lanzet',
    title: bi('Плоскость памяти на ферритовых кольцах 32 × 32: 1024 бита', 'A 32 × 32 core memory plane storing 1024 bits'),
    author: 'Konstantin Lanzet',
    source: 'https://commons.wikimedia.org/wiki/File:KL_CoreMemory.jpg',
    file: 'https://upload.wikimedia.org/wikipedia/commons/d/da/KL_CoreMemory.jpg',
    license: 'CC BY-SA 3.0',
    licenseText: 'Creative Commons Attribution-Share Alike 3.0 Unported (dual with GFDL 1.2+, {{GFDL|migration=relicense}})',
    changes: none,
    checked: '2027-01-01',
  },
  {
    id: 'intel-c4004-nguyen',
    title: bi('Микропроцессор Intel C4004', 'The Intel C4004 microprocessor'),
    author: 'Thomas Nguyen (Stelo.xyz, Pttn)',
    source: 'https://commons.wikimedia.org/wiki/File:Intel_C4004.jpg',
    file: 'https://upload.wikimedia.org/wikipedia/commons/5/55/Intel_C4004.jpg',
    license: 'CC BY-SA 4.0',
    licenseText: 'Creative Commons Attribution-Share Alike 4.0 International ({{self|cc-by-sa-4.0|attribution=Stelo.xyz, Pttn, or Thomas Nguyen}})',
    changes: none,
    checked: '2027-01-01',
  },
  {
    id: 'boole-laws-of-thought',
    title: bi('Джордж Буль. «Исследование законов мышления», 1854', 'George Boole, An Investigation of the Laws of Thought, 1854'),
    author: 'George Boole (1815–1864)',
    source: 'https://www.gutenberg.org/ebooks/15114',
    license: 'PD-expired',
    licenseText: 'Copyright: Public domain in the USA (Project Gutenberg); the author died in 1864',
    changes: bi('Короткие цитаты с указанием источника.', 'Short quotations with the source named.'),
    checked: '2027-01-01',
  },
  {
    id: 'riscv-isa-manual',
    title: bi('Спецификация системы команд RISC-V', 'The RISC-V Instruction Set Manual'),
    author: 'RISC-V International and contributors',
    source: 'https://github.com/riscv/riscv-isa-manual',
    license: 'CC BY 4.0',
    licenseText: 'This work is licensed under a Creative Commons Attribution 4.0 International License.',
    changes: bi('Отрывки в справочнике курса с указанием авторства и версии ратифицированного тома.', 'Excerpts in the course reference, with the authors and the version of the ratified volume named.'),
    checked: '2027-01-01',
  },
];
