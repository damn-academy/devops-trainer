// The Orientation block (route id `orient`, 01 §3.4): route data, what each
// level means here, and the three-question check that lets Intermediate and
// Experienced learners mark F01–F12 as placed (01 §2.3).

import { bi } from '../../core/i18n';
import { ROUTE } from '../../core/route';
import type { Block, PlacementTask } from '../../core/types';
import { EN, RU } from './shared';

const route = ROUTE.find((r) => r.id === 'orient')!;

const MACHINE = ['orient.computer', 'orient.program', 'orient.os', 'orient.file', 'orient.command'];
const NET = ['orient.network', 'orient.internet', 'orient.server', 'orient.client-request', 'orient.cloud'];
const CODE = ['orient.source-build', 'orient.version', 'orient.environments', 'orient.config', 'orient.collaboration', 'orient.roles'];

const placement: PlacementTask[] = [
  {
    id: 'orient.place.machine',
    level: 'intermediate',
    key: true,
    concepts: MACHINE,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.machine',
      kind: 'multi',
      prompt: bi('Что из этого верно?', 'Which of these are true?'),
      options: [
        { id: 'ram', text: bi('Несохранённый текст хранится в памяти и пропадает при выключении', 'Unsaved text lives in memory and is lost at power-off'), correct: true },
        { id: 'os', text: bi('Программы обращаются к диску через операционную систему', 'Programs reach the disk through the operating system'), correct: true },
        { id: 'first', text: bi('В строке `ls -l notes` первое слово говорит, что сделать, а остальные — с чем и как', 'In the line `ls -l notes` the first word is what to do, the rest with what and how'), correct: true },
        { id: 'icon', text: bi('Значок на рабочем столе и есть сама программа', 'The icon on the desktop is the program itself'), why: bi('Значок на рабочем столе только указывает, где лежит программа, а сама программа хранится файлом на диске.', 'The icon on the desktop only points to where the program lies, and the program itself is stored as a file on the disk.') },
      ],
    },
  },
  {
    id: 'orient.place.net',
    level: 'intermediate',
    key: true,
    concepts: NET,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.net',
      kind: 'mcq',
      prompt: bi('Машина магазина включена, но программа на ней остановлена. Что получит браузер покупателя?', 'The shop’s machine is on, but the program on it is stopped. What does the shopper’s browser get?'),
      options: [
        { id: 'refused', text: bi('Сразу получит отказ в соединении', 'An immediate connection refusal'), correct: true },
        { id: 'timeout', text: bi('Будет долго ждать, а потом сообщит, что время вышло', 'A long wait and “timed out”'), why: bi('Так бывает, когда сообщение не доходит до машины. Здесь машина отвечает, но программу, которая слушала бы запросы, остановили.', 'That happens when the message does not arrive. Here the machine answers; nobody is listening.') },
        { id: 'page', text: bi('Последнюю сохранённую страницу', 'The last saved page'), why: bi('Страницы отдаёт программа магазина, а её остановили, поэтому отвечать на запрос некому и никакой страницы браузер не получит.', 'Pages are handed out by the shop’s program, and it has been stopped, so nobody answers the request and the browser gets no page at all.') },
      ],
    },
  },
  {
    id: 'orient.place.code',
    level: 'intermediate',
    key: true,
    concepts: CODE,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.code',
      kind: 'mcq',
      prompt: bi('Версия 1.4.2 программы прошла проверку на тестовом стенде. Что должно попасть в рабочее окружение?', 'Version 1.4.2 of a program passed the test stand. What should go to production?'),
      options: [
        { id: 'same', text: bi('Та же сборка 1.4.2 и рядом с ней файл настроек рабочего окружения', 'The same 1.4.2 build with the production settings file next to it'), correct: true },
        { id: 'rebuild', text: bi('Новая сборка, в которую записаны настройки рабочего окружения', 'A new build with the production settings inside'), why: bi('Тогда к покупателям попадёт программа, которую на стенде не проверяли.', 'Then production gets a program the stand never checked.') },
        { id: 'latest', text: bi('Самая свежая копия из общей ветки, какой бы она ни была', 'The freshest copy from the shared branch, whatever it is'), why: bi('В свежую копию могли попасть новые правки, которых стенд не видел.', 'The freshest copy may have new edits the stand never saw.') },
      ],
    },
  },
  {
    id: 'orient.place.exp.files',
    level: 'experienced',
    key: true,
    concepts: MACHINE,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.exp.files',
      kind: 'fill-command',
      prompt: bi('Одной строкой запишите в файл `~/notes/plan.txt` слово `ready`.', 'In one line write the word `ready` into the file `~/notes/plan.txt`.'),
      setup: { hostname: 'trainer', files: [{ path: '~/notes/todo.txt', content: 'x\n' }] },
      check: { when: "files['/home/learner/notes/plan.txt'].text~'ready'" },
    },
  },
  {
    id: 'orient.place.exp.load',
    level: 'experienced',
    key: true,
    concepts: NET,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.exp.load',
      kind: 'mcq',
      prompt: bi('Сервер успевает ответить на 200 запросов в секунду, а запросы приходят в случайные моменты, независимо друг от друга. Его загрузка выросла с 50 до 95%. Что стало со средним ожиданием в очереди?', 'A server answers 200 requests a second, and requests arrive at random moments, independently of each other. The load rose from 50% to 95%. What happened to the average queue wait?'),
      options: [
        { id: 'many', text: bi('Выросло примерно в двадцать раз', 'It grew about twentyfold'), correct: true, why: bi('Когда запросы приходят случайно, ожидание растёт пропорционально величине ρ/(1−ρ), где буквой ρ обозначена загрузка. При загрузке 50% эта величина равна 1, а при 95% она равна уже 19. Здесь это около 5 мс против 95 мс.', 'When requests arrive at random, the wait grows in proportion to ρ/(1−ρ), where ρ stands for the load. At 50% load this value is 1, and at 95% it is already 19. Here that is about 5 ms against 95 ms.') },
        { id: 'twice', text: bi('Почти удвоилось, как и загрузка', 'Almost doubled, like the load'), why: bi('Ожидание в очереди растёт гораздо быстрее загрузки, и чем ближе загрузка к ста процентам, тем круче становится этот рост.', 'The queue wait grows much faster than the load, and the closer the load gets to one hundred per cent, the steeper that growth becomes.') },
        { id: 'same', text: bi('Не изменилось, пока загрузка ниже 100%', 'Unchanged while the load is under 100%'), why: bi('Запросы начинают ждать друг друга задолго до ста процентов.', 'Long before 100% requests start waiting for each other.') },
      ],
    },
  },
  {
    id: 'orient.place.exp.semver',
    level: 'experienced',
    key: true,
    concepts: CODE,
    kind: 'quiz',
    item: {
      id: 'orient.place.q.exp.semver',
      kind: 'mcq',
      prompt: bi('Программа версии 3.7.4 берёт из файла настроек параметр «timeout». В следующем выпуске его переименовали в «request_timeout», и программа перестала понимать старое имя: у всех, кто оставил в файле «timeout», эта настройка перестанет действовать. Какой номер получит такой выпуск?', 'Version 3.7.4 of a program reads the “timeout” parameter from its settings file. The next release renames it to “request_timeout”, and the program no longer understands the old name: anyone whose file still says “timeout” loses that setting. What number does this release get?'),
      options: [
        { id: 'major', text: '4.0.0', correct: true },
        { id: 'minor', text: '3.8.0', why: bi('Старые файлы настроек перестанут работать, а это несовместимое изменение. По правилам семантических версий первое число меняют при любом несовместимом изменении, даже самом маленьком.', 'Old settings files stop working, and that is an incompatible change. Under semantic versioning the first number changes for any incompatible change, however small.') },
        { id: 'patch', text: '3.7.5', why: bi('Последнее число увеличивают только тогда, когда исправляют ошибку. Здесь у пользователей перестанут работать их файлы настроек, поэтому изменение несовместимое и меняется первое число.', 'The last number goes up only when a bug is fixed. Here users’ settings files stop working, so the change is incompatible and the first number changes.') },
      ],
    },
  },
];

export const block: Block = {
  id: 'orient',
  order: route.order,
  title: route.title,
  summary: route.summary,
  checklistStep: route.checklistStep,
  beginnerOnly: true,
  levels: {
    beginner: bi(
      'Вы знаете компьютер как пользователь. После блока вы объясните своими словами, что делают процессор, память, диск и операционная система, что такое сервер, клиент и запрос, облако, сборка, версия, окружения и файл настроек, и уверенно выполните первые команды на учебной машине.',
      'You know computers as a user. Outcome: you explain in your own words what the processor, memory, disk and operating system do, what a server, client and request are, the cloud, a build, a version, environments and a settings file; you run your first commands on the training machine with confidence.',
    ),
    intermediate: bi('Вы работали рядом с IT-командой. Блок можно закрыть тремя вопросами: если ответить на них верно, все понятия блока будут отмечены как известные.', 'You have worked next to an IT team. The block is closed with three questions: right answers mark all its ideas as known.'),
    experienced: bi('Вы программист или администратор. Вас ждут три вопроса, и в одном из них нужно выполнить команду на учебной машине.', 'A programmer or an administrator. Three questions, one of them a command on the training machine.'),
  },
  hours: route.hours,
  placement,
  lessons: ['orient.inside', 'orient.system', 'orient.text', 'orient.net', 'orient.requests', 'orient.rent', 'orient.release', 'orient.places', 'orient.together', 'orient.team'],
  sources: {
    en: [EN.vonNeumann, EN.os, EN.clientServer, EN.nist, EN.semver, EN.config12, EN.gitAbout],
    ru: [RU.vonNeumann, RU.os, RU.clientServer, RU.cloud, RU.semver, RU.config12, RU.gitAbout],
  },
  docSources: ['man', 'help'],
};
