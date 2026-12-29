// Orientation, lessons 1–5: what is inside a computer, the operating system
// and files, talking to a machine in text, networks and the internet,
// servers, clients and requests (01 §3.4, §6.2: F01–F07).

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { desk, EN, laptop, man, RU, sources } from './shared';

// ── 1. Inside a computer ───────────────────────────────────────────────────

export const insideQuiz: QuizItem[] = [
  {
    id: 'orient.q.power-cut',
    kind: 'mcq',
    key: true,
    concepts: ['orient.computer'],
    prompt: bi('Вы три часа писали отчёт и ни разу его не сохранили. Свет моргнул, и ноутбук без батареи выключился. Что вы найдёте, когда включите его снова?', 'You wrote a report for three hours without saving it. The power flickered and the laptop, which has no battery, switched off. What will you find after switching on?'),
    options: [
      { id: 'prog', text: bi('Вы найдёте программу, но не отчёт', 'You will find the program, but not the report'), correct: true, why: bi('Программа хранится на диске, поэтому она уцелела. Несохранённый текст был только в памяти, а память пустеет, как только пропадает питание. Некоторые редакторы вроде Notepad++ или Word держат собственную копию набранного и после выключения предлагают её восстановить, но это отдельный механизм самого редактора, а не свойство памяти.', 'The program lives on the disk, while the unsaved text lived only in memory, which forgets everything without power. Some editors like Notepad++ or Word keep their own copy of what you typed and offer to restore it after a power-off, but that is a mechanism of the editor itself, not a property of memory.') },
      { id: 'all', text: bi('Вы найдёте и программу, и отчёт, потому что компьютер помнит всё', 'You will find both the program and the report, because the computer remembers everything'), why: bi('Диск помнит всё, что на него записали, но до нажатия «Сохранить» текст был только в памяти. При выключении память пустеет, и всё несохранённое пропадает.', 'The disk remembers, but until you press “Save” the text lay in memory. Memory is wiped at power-off.') },
      { id: 'none', text: bi('Вы не найдёте ни программы, ни отчёта', 'You will find neither the program nor the report'), why: bi('Программа записана на диск, а диску выключение не страшно.', 'The program is written on the disk, and the disk does not mind a power-off.') },
    ],
    explain: bi('Память работает быстро, но хранит данные, только пока есть питание. Диск работает медленнее, зато хранит данные годами. Кнопка «Сохранить» как раз и копирует текст из памяти на диск.', 'Memory is fast but holds data only while powered. The disk is slower but keeps data for years. The “Save” button is exactly a copy from memory to the disk.'),
    refs: { lesson: 'orient.inside', explainer: 'orient.run' },
  },
  {
    id: 'orient.q.match-parts',
    kind: 'match',
    concepts: ['orient.computer'],
    prompt: bi('Сопоставьте каждую часть компьютера с её функцией.', 'Match each part of the computer with its function.'),
    pairs: [
      { id: 'cpu', left: bi('Процессор', 'Processor'), right: bi('выполняет инструкции одну за другой', 'carries out instructions one after another') },
      { id: 'ram', left: bi('Память', 'Memory'), right: bi('хранит то, с чем компьютер работает сейчас', 'holds what is being worked on right now') },
      { id: 'disk', left: bi('Диск', 'Disk'), right: bi('хранит программы и документы, пока их не удалят', 'keeps programs and documents until they are deleted') },
    ],
    explain: bi('Эти три роли есть в любой машине, от телефона до огромного компьютера в дата-центре.', 'Three roles that repeat in every machine, from a phone to a huge computer in a data centre.'),
  },
  {
    id: 'orient.q.start-order',
    kind: 'order',
    concepts: ['orient.program', 'orient.computer'],
    prompt: bi('Вы дважды щёлкнули по иконке программы. Расставьте по порядку, что происходит дальше: сверху то, что случается сразу после щелчка, внизу то, что вы видите в конце.', 'You double-clicked a program’s icon. Put in order what happens next: at the top what happens right after the click, at the bottom what you see at the end.'),
    steps: [
      { id: 'find', text: bi('по иконке компьютер находит файл программы на диске', 'the icon leads to the program file on the disk') },
      { id: 'copy', text: bi('программу копируют с диска в память', 'the program is copied from the disk into memory') },
      { id: 'exec', text: bi('процессор берёт из памяти её инструкции и выполняет их', 'the processor carries out its instructions from memory') },
      { id: 'draw', text: bi('на экране появляется окно программы', 'a window appears on the screen') },
    ],
    explain: bi('Процессор не умеет выполнять программу с диска, поэтому всё, что он выполняет, сначала попадает в память. Поэтому большой программе на медленном диске нужно время, чтобы открыться.', 'The processor cannot work with the disk directly: everything it carries out first lands in memory. That is why a big program on a slow disk takes time to open.'),
    refs: { explainer: 'orient.run' },
  },
  {
    id: 'orient.q.slow-start',
    kind: 'multi',
    concepts: ['orient.computer', 'orient.program'],
    prompt: bi('Программа долго открывается. Что из перечисленного может быть причиной?', 'A program takes a long time to open. Which of these can be the reason?'),
    options: [
      { id: 'big', text: bi('программа большая, и копировать её в память долго', 'the program is big, copying it into memory takes long'), correct: true },
      { id: 'hdd', text: bi('в компьютере старый вращающийся диск (HDD), а не SSD', 'the disk is an old spinning one (HDD) rather than an SSD'), correct: true },
      { id: 'full', text: bi('память занята другими открытыми программами', 'memory is packed with other open programs'), correct: true },
      { id: 'screen', text: bi('экран слишком маленький', 'the screen is too small'), why: bi('Экран только показывает готовую картинку и на скорость запуска не влияет.', 'The screen only shows the finished picture; it does not affect how fast a program starts.') },
    ],
    explain: bi('Запустить программу значит скопировать её с диска в память. Запуск замедляют три вещи: большой размер программы, медленный диск и нехватка свободной памяти, при которой компьютеру приходится выгружать части других программ обратно на диск.', 'Starting is copying from the disk to memory. It is slowed by the size of the program, the speed of the disk and a lack of free memory, when pieces of other programs have to be pushed back out to the disk.'),
    refs: { explainer: 'orient.run' },
  },
  {
    id: 'orient.q.more-ram',
    kind: 'mcq',
    concepts: ['orient.computer'],
    prompt: bi('Коллега жалуется: «У меня открыто сорок вкладок, всё тормозит, а на диске ещё 300\u00A0ГБ свободно». Чего ему, скорее всего, не хватает?', 'A colleague complains: “Forty tabs open, everything is slow, and the disk still has 300 GB free.” What is most likely lacking?'),
    options: [
      { id: 'ram', text: bi('Ему не хватает памяти', 'He lacks memory'), correct: true },
      { id: 'disk', text: bi('Ему не хватает места на диске', 'He lacks disk space'), why: bi('Место на диске есть, а открытые вкладки занимают не диск, а память.', 'There is disk space; open tabs do not live there but in memory.') },
      { id: 'screen', text: bi('Ему нужен экран побольше', 'He needs a bigger screen'), why: bi('Размер экрана на скорость работы не влияет.', 'The screen has nothing to do with speed.') },
    ],
    explain: bi('Память и диск путают постоянно, даже в магазинах техники. Память занята тем, что открыто сейчас, а на диске лежит то, что хранится долго. Поэтому память кончается, когда открыто много программ, а диск — когда сохранено много файлов.', 'Memory and disk are mixed up all the time, even in electronics shops. Memory is what is in use now; the disk is what is kept. Memory runs out when much is open, the disk when much is saved.'),
  },
];

export const insideLesson: Lesson = {
  id: 'orient.inside',
  block: 'orient',
  title: bi('Что внутри компьютера', 'What is inside a computer'),
  summary: bi('Из каких частей состоит компьютер, что делает каждая из них, когда вы запускаете программу, и почему несохранённый текст пропадает при выключении.', 'Processor, memory and disk: who does what when you start a program, and why unsaved work disappears.'),
  introduces: ['orient.computer', 'orient.program'],
  uses: [],
  tier: 'core',
  minutes: 25,
  sources: sources([EN.vonNeumann, EN.cpu, EN.ram], [RU.vonNeumann, RU.cpu, RU.ram]),
  sections: [
    {
      id: 'course',
      kind: 'callout',
      tone: 'note',
      step: 'hook',
      levels: ['beginner'],
      title: bi('Зачем этот блок', 'What this block is for'),
      body: bi(
        'Этот блок написан для тех, кто знает компьютер как пользователь: открывает программы и пишет письма, но ни разу не заглядывал внутрь. За десять коротких уроков вы освоите словарь, на котором говорит любая IT-команда, и сделаете первые шаги на учебной машине. Этими словами каждый день пользуется инженер той профессии, к которой ведёт курс, и о них же спрашивают на первом собеседовании. Дальше по курсу эти слова встречаются почти в каждом абзаце, и после этого блока вам не придётся спотыкаться о каждое из них.',
        'This block is for those who know computers as users: they open programs and write letters but have never looked inside. In ten short lessons you will get the vocabulary every IT team speaks in and take your first steps on a training machine. An engineer of the profession this course leads to uses these words every day, and they are what a first job interview asks about. Further on, these words appear in almost every paragraph, and after this block you will not have to stumble over each one.',
      ),
    },
    {
      id: 'skip',
      kind: 'callout',
      tone: 'note',
      step: 'hook',
      levels: ['intermediate', 'experienced'],
      title: bi('Если вы уже работали в IT', 'If you have already worked in IT'),
      body: bi(
        'Блок рассчитан на новичков. Если вы работали рядом с IT-командой или пишете код и её повседневный словарь вам привычен, пройдите на странице блока проверку из трёх вопросов. Она отметит все понятия блока как уже известные, и следующие блоки будут считать, что вы их знаете. После проверки из этого блока стоит открыть только последний урок, «Кто чем занят в IT-команде». В нём весь путь изменения от правки до покупателя сведён в один список, где для каждого звена сказано, что оно передаёт дальше, как оно ломается и какой командой это проверить, а рядом собраны вопросы, которые по этим темам задают на первом собеседовании.',
        'The block is meant for beginners. If you have worked next to an IT team or write code and its everyday vocabulary is familiar, take the three-question check on the block page. It marks all the block’s ideas as known, and the following blocks will assume you know them. After the check, the only lesson of this block worth opening is the last one, “Who does what in an IT team”. In it the whole path of a change from an edit to the customer is put into one list that says, for every link, what it hands on, how it breaks and which command checks it, and next to it are the questions a first job interview asks on these topics.',
      ),
    },
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Вы три часа писали отчёт. Свет на секунду моргнул, ноутбук без батареи погас, а когда вы включили его снова, программа оказалась на месте, а отчёт пропал. В описании того же ноутбука было написано «16\u00A0ГБ оперативной памяти (RAM), 512\u00A0ГБ диска», и продавец уверял, что память и диск — разные вещи. Обе истории объясняются тем, как устроен компьютер, и к концу урока вы сможете нарисовать это устройство сами.',
        'You spent three hours writing a report. The power flickered for a second, the laptop without a battery went dark, and after switching on the program is still there; only the report is gone. The same laptop was described as “16 GB of memory, 512 GB of disk”, and the shop assistant insisted these were quite different things. Both cases are explained by one and the same arrangement of a computer, and by the end of the lesson you will be able to draw it.',
      ),
    },
    {
      id: 'parts',
      kind: 'text',
      step: 'explain',
      title: bi('Три главные части компьютера', 'Three parts'),
      body: bi(
        'Внутри любого [[orient.computer|компьютера]], от телефона до огромной машины в дата-центре, работают три главные части, и у каждой из них своя роль.\n\n**Процессор** выполняет инструкции. Инструкцией называют крошечное действие: сложить два числа, сравнить их, перейти к другой инструкции. Сам процессор почти ничего не помнит, зато выполняет миллиарды таких действий в секунду. Когда о компьютере говорят «процессор на 3\u00A0ГГц с четырьмя ядрами», это значит, что внутри процессора четыре независимых исполнителя, которые называют ядрами, и каждый делает около трёх миллиардов шагов в секунду.\n\n**Память**, которую ещё называют оперативной, хранит то, с чем компьютер работает сейчас: открытые программы, страницу в браузере, ваш несохранённый текст. Память работает быстро, но хранит данные, только пока есть питание, и стоит выключить компьютер, как всё её содержимое пропадёт.\n\n**Диск** хранит всё остальное: программы, документы, фотографии. Он в сотни раз медленнее памяти, зато помнит записанное годами, и питание ему для этого не нужно. Старые диски, которые называют HDD, устроены как проигрыватель пластинок: внутри вращаются пластины, а над ними движется головка. Новые диски, SSD, собраны из микросхем и работают примерно в десять раз быстрее.\n\nТеперь история с отчётом понятна. Программа лежала на диске и потому уцелела. Отчёт до нажатия «Сохранить» существовал только в памяти и исчез вместе с питанием. А 16\u00A0ГБ памяти и 512\u00A0ГБ диска описывают разные вещи. Первое число говорит, сколько можно держать открытым одновременно, а второе — сколько можно хранить.\n\nПроцессор настоящей машины можно увидеть уже сейчас. На учебной машине сразу под этим разделом команда `nproc` покажет, сколько ядер у её процессора, а память и диск той же машины вы посмотрите после схемы.',
        'Inside every [[orient.computer|computer]], from a phone to a huge machine in a data centre, three main parts are at work, each with its own role.\n\nThe **processor** carries out instructions. An instruction is a tiny action: add two numbers, compare them, jump to another instruction. The processor itself remembers nothing, but it carries out billions of such actions a second. When someone says “a 3 GHz processor with four cores”, they mean there are four independent workers inside, each making about three billion steps a second.\n\n**Memory** (also called main memory or RAM) holds what the computer is working on right now: open programs, the page in the browser, your unsaved text. It is fast, but it lives only while powered: switch off the power and memory is empty.\n\nThe **disk** keeps everything else: programs, documents, photos. It is hundreds of times slower than memory, but it remembers for years and without power. Old disks, HDDs, work like record players with a moving arm; new ones, SSDs, are made of chips and are about ten times faster.\n\nNow the report story makes sense. The program lay on the disk and survived. Until “Save” was pressed, the report was only in memory, and it vanished with the power. And 16 GB of memory and 512 GB of disk really are different things: how much can be open at once and how much can be kept.\n\nYou can see the processor of a real machine right now. On the training machine just below this section the `nproc` command shows how many cores its processor has, and you will look at the same machine’s memory and disk after the diagram.',
      ),
    },
    {
      id: 'try-cpu',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: desk(),
      intro: bi(
        'Перед вами учебная машина, которая работает в окне вашего браузера. У неё нет ни окон, ни значков, и разговаривают с ней текстом. Как это устроено, мы разберём в третьем уроке этого блока, а пока достаточно напечатать то, что написано в задании, нажать Enter и прочитать ответ. Ошибиться здесь не страшно, потому что кнопка «Сбросить машину» над терминалом в любой момент вернёт машину в исходное состояние. Если машина ответила `command not found`, то есть «команда не найдена», проверьте буквы и наберите строку снова.',
        'This is a training machine that runs in your browser window. It has no windows or icons, and you talk to it in text. How that works we take apart in two lessons; for now it is enough to type what the task says, press Enter and read the answer. Nothing can be broken here, because the “Reset this screen” button above the terminal returns the machine to its starting state at any moment. If the machine answers `command not found`, check the letters and type the line again.',
      ),
      tasks: [
        {
          id: 'cores',
          prompt: bi('Сколько ядер у процессора этой машины? Напечатайте `nproc` в терминале ниже и нажмите Enter.', 'How many cores does this machine’s processor have? Type `nproc` in the terminal below and press Enter.'),
          check: { stdout: /^\d+\n?$/ },
          chips: 'nproc',
          docRef: man('nproc.1'),
          concepts: ['orient.computer'],
          hints: { H1: bi('Наберите буквы n, p, r, o, c и нажмите Enter.', 'Type the letters n, p, r, o, c and press Enter.') },
        },
      ],
    },
    {
      id: 'program',
      kind: 'text',
      step: 'explain',
      title: bi('Что такое программа и что значит её запустить', 'What a program is and what “start” means'),
      body: bi(
        '[[orient.program|Программа]] — это длинная последовательность инструкций для процессора, записанная на диск. Пока программу никто не запустил, она лежит на диске такими же данными, как фотография. Запустить программу значит скопировать её с диска в память и велеть процессору выполнять её инструкции. Дальше процессор берёт из памяти инструкцию за инструкцией и выполняет их, а программа рисует своё окно, ждёт ваших щелчков и отвечает на них.\n\nОдну и ту же программу можно запустить несколько раз. Если открыть два окна одного редактора, в памяти будут работать две копии программы, и у каждой копии будут свои данные. А иконка на рабочем столе не программа, а ярлык, который указывает, где программа лежит на диске. Если удалить программу с диска, иконка будет указывать в пустоту.',
        'A [[orient.program|program]] is a long sequence of instructions for the processor, written to the disk. Until someone starts it, it is just data, like a photo. Starting a program means copying it from the disk into memory and telling the processor: “begin here”. From then on the processor takes instruction after instruction from memory and carries them out, while the program draws its window, waits for your clicks and responds to them.\n\nOne program on the disk can be started several times: two windows of the same editor are two copies in memory, each with its own data. And the icon on the desktop is not the program at all, only a shortcut pointing to where it lies. Delete the program from the disk, and the icon points at nothing.',
      ),
    },
    {
      id: 'look-intro',
      kind: 'text',
      step: 'look',
      title: bi('Как запускается программа и куда пропадает несохранённое', 'How a program starts and where unsaved work goes'),
      body: bi(
        'Схема ниже в замедленном виде показывает, что происходит за доли секунды после того, как вы дважды щёлкнули по иконке программы «Заметки», и что потом случается с письмом, которое вы в ней напечатали. Сначала на схеме только вы и диск, на котором лежит программа. Остальные части компьютера появляются, когда до них доходит дело: внизу память, наверху процессор и экран. Под диском и памятью написано, что в них сейчас лежит, а полоска внизу памяти показывает, сколько её занято.',
        'The diagram below replays in slow motion what happens in a fraction of a second after you double-click the “Notes” icon, and what then becomes of the letter you type in it. At first it shows only you and the disk with the program. The other parts appear when their turn comes: memory below, the processor and the screen above. Under the disk and memory you see what they hold; the bar under memory shows how much is used.',
      ),
    },
    { id: 'look', kind: 'explainer', step: 'look', explainer: 'orient.run', howto: bi('Так устроены все схемы курса, поэтому порядок работы с ними описан здесь один раз. Переходите от шага к шагу кнопкой «Шаг вперёд», то есть стрелкой вправо на панели над схемой; стрелка влево возвращает на шаг назад. На каждом шаге подсвечена одна часть компьютера, та, которая работает сейчас, и облачко рядом с ней говорит, что она делает: «В память легла копия „Заметок“». По линиям движется карточка с тем, что одна часть передаёт другой: копия программы, инструкции, буквы письма, файл. Под схемой стоят два счётчика: первый показывает, сколько миллисекунд прошло от щелчка до появления окна, а второй — сколько памяти занято. Значки и цвета объяснены в легенде под счётчиками.\n\nКогда пройдёте запуск до сохранения письма, откройте над схемой «Параметры». Сделайте программу больше, поставьте медленный диск HDD или откройте побольше других программ и посмотрите, как меняется время запуска; перед первым изменением схема спросит, чего вы ждёте. Напоследок включите в блоке «Сломать» отключение питания до сохранения и проверьте, совпал ли результат с вашим предсказанием и с историей про отчёт из начала урока.', 'All the diagrams of the course work this way, so how to use them is described here once. Move from step to step with the “Step forward” button, that is, the right arrow on the panel above the diagram; the left arrow goes one step back. At every step one part of the computer is highlighted, the one working now, and the callout next to it says what it does: “A copy of Notes is now in memory”. A card travels along the lines with what one part hands to another: a copy of the program, instructions, the letters of the letter, a file. Under the diagram are two counters: the first shows how many milliseconds have passed from the click to the window, the second how much memory is in use. The pictograms and colours are explained in the legend under the counters.\n\nWhen you have walked the start through to saving the letter, open “Parameters” above the diagram. Make the program bigger, choose the slow HDD or open more other programs and see how the start time changes; before the first change the diagram asks what you expect. Finally switch on the power cut before saving in “Break it” and check whether the result matches your prediction and the report story from the start of the lesson.'), caption: bi('Теперь посмотрите на память и диск настоящей машины. На учебной машине ниже команда `free -h` покажет, сколько у неё памяти и сколько из неё свободно, а `df -h` — сколько места на диске.', 'Now look at the memory and the disk of a real machine. On the training machine below `free -h` shows how much memory it has and how much of it is free, and `df -h` how much room there is on the disk.') },
    {
      id: 'try',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: desk(),
      intro: bi(
        'Это та же учебная машина. Если что-то пойдёт не так, кнопка «Сбросить машину» над терминалом вернёт её в исходное состояние.',
        'This is the same training machine. If something goes wrong, the “Reset this screen” button above the terminal returns it to its starting state.',
      ),
      tasks: [
        {
          id: 'memory',
          prompt: bi('Сколько у машины памяти и сколько её свободно? Напечатайте `free -h` в терминале ниже. В строке `Mem:` первое число показывает, сколько памяти всего, а число в столбце `available` — сколько её ещё можно занять. Буквы после чисел обозначают единицы: Gi — гибибайты (ГиБ): в гибибайте 2³⁰, то есть 1 073 741 824 байта, это примерно на 7% больше гигабайта, в котором 10⁹, то есть миллиард байт. Mi — мебибайты (МиБ): в мебибайте 2²⁰, то есть 1 048 576 байт, а в мегабайте миллион.', 'How much memory does the machine have and how much of it is free? Type `free -h` in the terminal below. In the `Mem:` line the first number shows how much memory there is in all, and the number in the `available` column how much can still be taken. The letters after the numbers are units: Gi means gibibytes (GiB): a gibibyte is 2³⁰, or 1,073,741,824 bytes, about 7% more than a gigabyte, which is 10⁹, or a billion bytes. Mi means mebibytes (MiB): a mebibyte is 2²⁰, or 1,048,576 bytes, while a megabyte is a million.'),
          check: { stdout: /Mem:/ },
          chips: 'free -h',
          docRef: man('free.1', 'OPTIONS', '-h'),
          concepts: ['orient.computer'],
          hints: { H1: bi('Между словом `free` и буквами `-h` нужен пробел. Без `-h` команда напечатает память в килобайтах, длинными числами, которые трудно читать.', 'Put a space between `free` and `-h`. Without `-h` the command prints memory in kilobytes, as long numbers that are hard to read.') },
        },
        {
          id: 'disk',
          prompt: bi('А сколько у машины места на диске? Напечатайте `df -h` в терминале ниже и найдите строку, которая кончается знаком `/`. В этой строке видно, какого размера диск и сколько места на нём уже занято.', 'And how much disk does the machine have? Type `df -h` in the terminal below: the line ending in `/` shows the size and how much is used.'),
          check: { stdout: /Filesystem/ },
          chips: 'df -h',
          docRef: man('df.1'),
          concepts: ['orient.computer'],
          hints: { H1: bi('Сравните ответ с ответом `free -h`. И память, и диск измеряются в гигабайтах, но гигабайтов диска у машины намного больше.', 'Compare with `free -h`: memory is in gigabytes, the disk too, but there are more of them.') },
        },
      ],
    },
    {
      id: 'programmer',
      kind: 'callout',
      tone: 'note',
      levels: ['experienced'],
      title: bi('Если вы программист', 'If you are a programmer'),
      body: bi(
        'Вся архитектура фон Неймана умещается в один абзац: программа и её данные лежат в одной общей памяти, а процессор по очереди выбирает из неё инструкции и выполняет их. Кэши, виртуальная память и подкачка уточняют эту картину, но не отменяют её. Выгрузка страниц памяти на диск при её нехватке и есть то замедление, которое показывает схема выше, когда открыто слишком много программ.',
        'This is the von Neumann architecture in one paragraph: the program and its data share one memory, the processor fetches and executes instructions. Caches, virtual memory and paging refine this picture rather than replace it: paging out to the disk when memory runs short is exactly the slowdown the diagram above shows when too many programs are open.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверьте себя', 'Check yourself'), items: insideQuiz.map((q) => q.id) },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'why',
      step: 'review',
      title: bi('Итог', 'Summary'),
      body: bi(
        'Процессор выполняет инструкции, память хранит то, что нужно сейчас, а диск хранит всё остальное. Программа состоит из инструкций, записанных на диск, и запустить её значит скопировать эти инструкции в память и отдать процессору. Всё, что не сохранено на диск, исчезает вместе с питанием.',
        'The processor carries out, memory holds what is needed now, the disk keeps. A program is instructions on the disk; starting it means copying it into memory and handing it to the processor. Anything not saved to the disk disappears with the power.',
      ),
    },
  ],
};

// ── 2. The operating system and files ──────────────────────────────────────

export const systemQuiz: QuizItem[] = [
  {
    id: 'orient.q.os-job',
    kind: 'multi',
    key: true,
    concepts: ['orient.os'],
    prompt: bi('Что из этого делает операционная система?', 'Which of these does the operating system do?'),
    options: [
      { id: 'turns', text: bi('по очереди даёт программам процессор', 'gives programs the processor in turns'), correct: true },
      { id: 'mem', text: bi('выдаёт каждой программе её участок памяти', 'gives each program its piece of memory'), correct: true },
      { id: 'files', text: bi('помнит, где на диске лежит каждый файл', 'remembers where each file lies on the disk'), correct: true },
      { id: 'text', text: bi('пишет за вас текст письма', 'writes the text of your letter for you'), why: bi('Текст пишете вы сами в программе-редакторе, а система только сохраняет его на диск, когда редактор её об этом попросит.', 'You write the text in an editor program. The system only saves it when the editor asks.') },
    ],
    explain: bi('Система стоит посредником между программами и железом. Программы обращаются к ней с просьбами, а она решает, кому что выдать, и следит, чтобы программы не мешали друг другу.', 'The system is the go-between for programs and hardware. Programs ask it, and it decides who gets what and makes sure they do not get in each other’s way.'),
    refs: { explainer: 'orient.system' },
  },
  {
    id: 'orient.q.one-core',
    kind: 'mcq',
    concepts: ['orient.os'],
    prompt: bi('У старого ноутбука процессор с одним ядром, а вы одновременно слушаете музыку, пишете письмо и скачиваете файл. Как это возможно?', 'An old laptop has one core, and you listen to music, write a letter and download a file at the same time. How is that possible?'),
    options: [
      { id: 'turns', text: bi('Система переключает процессор между программами сотни раз в секунду', 'The system switches the processor between programs hundreds of times a second'), correct: true },
      { id: 'magic', text: bi('Одно ядро умеет выполнять три программы сразу', 'One core can run three programs at once'), why: bi('В каждый момент одно ядро выполняет одну программу. Одновременность здесь только кажущаяся, и создают её переключения между программами, которые происходят сотни раз в секунду.', 'At any moment one core runs one program. The simultaneity only seems real, and it is created by switches between programs that happen hundreds of times a second.') },
      { id: 'queue', text: bi('Программы ждут, пока предыдущая закончит работу, и только потом получают процессор', 'The programs wait in line until the previous one finishes, and only then get the processor'), why: bi('Тогда музыка заиграла бы только после того, как вы допишете письмо.', 'Then the music would play only after you finished the letter.') },
    ],
    explain: bi('Каждой программе достаётся отрезок времени в несколько миллисекунд, после чего система отдаёт процессор следующей. Такие короткие перерывы не замечают ни глаз, ни ухо.', 'Each program gets a slice of a few milliseconds, then the system gives the processor to the next one. Neither eye nor ear can notice it.'),
    refs: { explainer: 'orient.system' },
  },
  {
    id: 'orient.q.path',
    kind: 'mcq',
    concepts: ['orient.file'],
    prompt: bi('На машине с Linux файл `todo.txt` лежит в папке `notes`, папка `notes` — в папке `learner`, а `learner` — в папке `home`. Как записать путь к этому файлу?', 'On a Linux machine, the file `todo.txt` lies in the folder `notes`, which is in the folder `learner`, which lies in `home`. How is its path written?'),
    options: [
      { id: 'ok', text: '/home/learner/notes/todo.txt', correct: true },
      { id: 'rev', text: '/todo.txt/notes/learner/home', why: bi('Путь читают от самой внешней папки к файлу, как почтовый адрес читают от страны к квартире.', 'A path reads from the outermost folder to the file, like an address from the country to the flat.') },
      { id: 'back', text: '\\home\\learner\\notes\\todo.txt', why: bi('Обратную косую черту использует Windows, а на машинах, с которыми работает этот курс, папки разделяют прямой чертой «/».', 'The backslash is used by Windows. On the machines this course works with the separator is “/”.') },
    ],
    explain: bi('Путь начинается со знака «/», которым обозначается самая верхняя папка, и перечисляет папки по очереди вплоть до самого файла.', 'A path starts with “/”, the topmost folder, and lists the folders in turn down to the file.'),
  },
  {
    id: 'orient.q.os-names',
    kind: 'mcq',
    concepts: ['orient.os'],
    prompt: bi('Какая операционная система работает на большинстве машин, которые круглые сутки обслуживают сайты и приложения?', 'Which operating system runs on most of the machines that serve sites and applications around the clock?'),
    options: [
      { id: 'linux', text: 'Linux', correct: true },
      { id: 'win', text: 'Windows', why: bi('Windows стоит на многих рабочих компьютерах и встречается в части компаний, но машины, которые обслуживают сайты и приложения, в подавляющем большинстве работают на Linux.', 'Windows appears on desktops and in some companies, but the machines that serve sites and applications are overwhelmingly Linux.') },
      { id: 'mac', text: 'macOS', why: bi('macOS работает на ноутбуках и компьютерах Apple, а на машинах, которые обслуживают сайты, её почти не используют.', 'macOS is the system of Apple laptops and computers; it is hardly used for such machines.') },
    ],
    explain: bi('Поэтому следующий технический блок курса целиком посвящён Linux. Многое из этого урока вы встретите там снова, но уже изнутри.', 'That is why the course’s next technical block is entirely about Linux. Much of this lesson you will see there again, this time from the inside.'),
  },
  {
    id: 'orient.q.folders-label',
    kind: 'label',
    concepts: ['orient.file'],
    prompt: bi('Подпишите схему, то есть расставьте по местам папки и файл, из которых состоит путь `/home/learner/notes/todo.txt`.', 'Label the diagram, that is, put in place the folders and the file that make up the path `/home/learner/notes/todo.txt`.'),
    diagram: {
      width: 520,
      height: 240,
      slots: [
        { id: 's-root', x: 200, y: 8, w: 120, h: 36, answer: 'root', family: 'store' },
        { id: 's-home', x: 200, y: 64, w: 120, h: 36, answer: 'home', family: 'store' },
        { id: 's-learner', x: 200, y: 120, w: 120, h: 36, answer: 'learner', family: 'store' },
        { id: 's-notes', x: 200, y: 176, w: 120, h: 36, answer: 'notes', family: 'store' },
        { id: 's-todo', x: 368, y: 176, w: 136, h: 36, answer: 'todo', family: 'user' },
      ],
      edges: [
        { from: 's-root', to: 's-home' },
        { from: 's-home', to: 's-learner' },
        { from: 's-learner', to: 's-notes' },
        { from: 's-notes', to: 's-todo' },
      ],
    },
    labels: [
      { id: 'root', text: '/' },
      { id: 'home', text: 'home' },
      { id: 'learner', text: 'learner' },
      { id: 'notes', text: 'notes' },
      { id: 'todo', text: 'todo.txt' },
    ],
    explain: bi('Каждый знак «/» в пути означает шаг на одну папку вглубь, а самая верхняя папка обозначается одним этим знаком.', 'Every “/” in a path is one step down into a folder. The topmost folder is called simply “/”.'),
  },
];

export const systemLesson: Lesson = {
  id: 'orient.system',
  block: 'orient',
  title: bi('Операционная система и файлы', 'The operating system and files'),
  summary: bi('Какую программу называют главной программой компьютера, как она делит процессор и память между остальными программами, как хранит файлы в папках и какие бывают операционные системы: Linux, Windows и macOS.', 'Which program is called the main program of the computer, how it shares the processor and memory among the other programs, how it keeps files in folders, and which operating systems there are: Linux, Windows and macOS.'),
  introduces: ['orient.os', 'orient.file'],
  uses: ['orient.computer', 'orient.program'],
  tier: 'core',
  minutes: 25,
  sources: sources([EN.os, EN.file], [RU.os, RU.file]),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'В прошлом уроке программу «копировали с диска в память», а процессор «брал из памяти инструкции». Но кто всё это делал? Процессор сам почти ничего не помнит, а программа ещё лежала на диске и ничего сделать не могла. Кроме того, на самом диске нет никаких файлов и папок, есть только миллиарды пронумерованных ячеек, которые называют блоками, и кто-то должен помнить, что блоки с 4711-го по 4713-й хранят ваш отчёт. Этим занимается главная программа компьютера, о которой и пойдёт речь в этом уроке.',
        'In the last lesson the program was “copied from the disk into memory” and the processor “took instructions”. But who did all that? The processor itself remembers nothing, and the program was still lying on the disk and could do nothing. Besides, a disk has no “files” or “folders”, only billions of numbered cells. Somebody has to remember that cells 4711 to 4713 are your report. That somebody is the main program of the computer.',
      ),
    },
    {
      id: 'os',
      kind: 'text',
      step: 'explain',
      title: bi('Посредник между программами и оборудованием', 'A go-between for programs and hardware'),
      body: bi(
        '[[orient.os|Операционная система]], сокращённо ОС, первой загружается при включении компьютера и последней завершает работу при выключении. Все остальные программы запускает она, и к оборудованию компьютера, то есть к процессору, памяти и диску, которые в разговоре называют железом, они обращаются только через неё.\n\nУ системы четыре главные обязанности. Во-первых, она **запускает программы**, то есть выполняет то самое копирование с диска в память. Во-вторых, она **делит процессор**. Программ запущено много, а ядер у процессора мало, поэтому система даёт каждой программе процессор на несколько миллисекунд и переключает его на следующую. Переключения происходят так часто, что вам кажется, будто все программы работают одновременно. В-третьих, она **раздаёт память**, то есть выделяет каждой программе отдельный участок и не пускает одну программу в участок другой. В-четвёртых, она **ведёт учёт диска**, то есть помнит, какие блоки свободны, какие заняты и каким файлам они принадлежат.\n\nСистемы бывают разные. На ноутбуках чаще всего работают Windows и macOS, на телефонах — Android и iOS. А на машинах, которые круглые сутки обслуживают сайты и приложения, почти всегда работает Linux, поэтому ему посвящён следующий технический блок курса.',
        'The [[orient.os|operating system]] (OS) is the first program to load when a computer is switched on and the last to finish when it is switched off. It starts all other programs, and they reach the hardware only through it.\n\nThe system has four main jobs. It **starts programs**: that copy from the disk into memory is made by its hands. It **shares the processor**: many programs are running and there are few cores, so the system gives each program the processor for a few milliseconds and moves on; the switches are so frequent that it seems to you everything runs at once. It **hands out memory**, a piece to each program, and keeps one program out of another’s. And it **keeps track of the disk**: which cells are free, which are taken and which files they belong to.\n\nSystems differ. Laptops most often run Windows and macOS, phones Android and iOS. But the machines that serve sites and applications around the clock almost always run Linux, which is why the course’s next technical block is devoted entirely to it.',
      ),
    },
    {
      id: 'look-intro',
      kind: 'text',
      step: 'look',
      title: bi('Как программы просят систему о помощи', 'How programs ask the system for help'),
      body: bi(
        'Схема ниже показывает три просьбы, с которыми программы обращаются к операционной системе каждую секунду. Редактор просит сохранить файл, браузер просит памяти для новой вкладки, а несколько программ сразу хотят процессор. Сначала на схеме только редактор и диск, а остальные участники появляются потом. Посередине лежит широкая полоса, которая изображает операционную систему, над ней стоят программы, а под ней железо, то есть диск, память и процессор. Обратите внимание, что ни одна линия не ведёт от программы к железу напрямую, потому что все просьбы проходят через систему.',
        'The diagram below shows three things programs ask of the operating system every second: the editor saves a file, the browser asks for memory for a new tab, and several programs want the processor. At first it shows only the editor and the disk. Then the others appear: in the middle a wide strip, the operating system, above it the programs, below it the hardware. No line goes from a program straight to the hardware: everything passes through the system.',
      ),
    },
    { id: 'look', kind: 'explainer', step: 'look', explainer: 'orient.system', howto: bi('Схема листается так же, как в первом уроке. Здесь карточка на линии несёт просьбу программы или ответ системы, например «сохрани notes.txt», «блоки 4711–4713» или «готово». Под схемой стоят два счётчика: первый показывает, какая доля времени процессора достаётся каждой программе, а второй — сколько раз в секунду система переключает процессор с одной программы на другую.\n\nКогда дойдёте до процессора, откройте «Параметры». Добавьте несколько программ, оставив процессору одно ядро, а потом дайте ему четыре ядра и сравните счётчики. Напоследок включите в блоке «Сломать» поломку, при которой программы пишут на диск сами, без системы, и посмотрите, что станет с файлом.', 'The diagram is stepped through as in the last lesson. Here the card on the line carries what a program asks for or what the system answers, such as “save notes.txt”, “blocks 4711–4713” or “done”. Under the diagram are two counters: the first shows what share of the processor’s time each program gets, the second how many times a second the system switches the processor from one program to another.\n\nWhen you reach the processor, open “Parameters”. Add several programs while leaving the processor one core, then give it four cores and compare the counters. Finally switch on the break in “Break it” where programs write to the disk themselves, without the system, and see what becomes of the file.'), caption: bi('Каждая команда, которую вы наберёте в заданиях этого урока, тоже станет просьбой к системе, как просьба редактора на схеме: показать, в какой папке вы находитесь, перечислить файлы, создать папку. Но сначала разберёмся, как система раскладывает файлы по папкам.', 'Every command you type in this lesson’s tasks also asks the system for something, like the editor’s in the diagram: show the folder, list files, make a folder. But first, how the system arranges files in folders.') },
    {
      id: 'files',
      kind: 'text',
      step: 'explain',
      title: bi('Файлы и папки', 'Files and folders'),
      body: bi(
        '[[orient.file|Файл]] — это кусок данных на диске, у которого есть имя: текст, фотография, программа. Имя придумано для людей, а для системы файл представляет собой список занятых блоков диска и запись о том, как файл называется и кому он принадлежит.\n\nФайлы лежат в папках, папки лежат в других папках, и вместе они образуют дерево. Дальше мы будем называть папки каталогами: так их называют в терминале и в Linux. Дерево учебной машины выглядит так:\n\n```\n/\n├── home\n│   └── learner\n│       ├── notes\n│       └── photos\n└── tmp\n```\n\nНа машинах с Linux у этого дерева одна вершина, которая обозначается знаком `/`. Внутри неё есть папка `home`, а в ней у каждого человека своя папка; на учебной машине ваша папка называется `learner`. Чтобы назвать файл точно, перечисляют через косую черту все папки от вершины до него: `/home/learner/notes/todo.txt`. Такая запись называется путём, и читают её как почтовый адрес, от страны к квартире.\n\nВ Windows дерево устроено похоже, только вершин у него несколько (`C:`, `D:`), а черта в пути обратная: `C:\\Users\\learner\\notes\\todo.txt`. На машинах, с которыми работает этот курс, черта всегда прямая, `/`.',
        'A [[orient.file|file]] is a named piece of data on the disk: a text, a photo, a program. The name was invented for people; to the system a file is a list of occupied cells plus a record of what it is called and whom it belongs to.\n\nFiles lie in folders, folders in other folders, and together they form a tree. On Linux machines the tree has a single top, called simply `/`. Inside it is the folder `home`, where every person has a folder of their own: on the training machine yours is `learner`. To name a file exactly, you list all folders from the top down to it, separated by slashes: `/home/learner/notes/todo.txt`. This is called a path. You read it like a postal address, from the country down to the flat.\n\nIn Windows the tree is arranged in a similar way, except there are several tops (`C:`, `D:`) and the slash leans the other way: `C:\\Users\\learner\\notes\\todo.txt`. On the machines this course works with it is always the forward one, `/`.',
      ),
    },
    {
      id: 'try',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: desk(),
      intro: bi('Перед вами та же учебная машина. В вашей папке уже лежат папки `notes` и `photos`.', 'The same training machine. Your folder already holds the folders `notes` and `photos`.'),
      tasks: [
        {
          id: 'where',
          prompt: bi('В какой папке вы сейчас находитесь? Команда `pwd` напечатает путь к ней. Эти команды работают в Linux; в Windows пути выглядят иначе, о чём будет отдельная заметка ниже.', 'Which folder are you in now? The `pwd` command prints its path. These commands run on Linux; on Windows paths look different, which a note below covers.'),
          check: { stdout: /^\/home\/learner\n?$/ },
          chips: 'pwd',
          docRef: man('pwd.1'),
          concepts: ['orient.file'],
          hints: { H1: bi('Наберите три буквы: p, w, d. Имя команды сокращено от английских слов print working directory, «покажи рабочую папку».', 'Type three letters: p, w, d. The command’s name is short for the English words print working directory.') },
        },
        {
          id: 'list',
          prompt: bi('Что лежит в вашей папке? Посмотрите командой `ls`, а потом загляните внутрь папки `notes` командой `ls notes`.', 'What is in your folder? Look with `ls`, then look inside `notes`: `ls notes`.'),
          check: { stdout: /todo\.txt/ },
          chips: 'ls notes',
          docRef: man('ls.1'),
          concepts: ['orient.file'],
          hints: { H1: bi('Команда `ls` без продолжения показывает содержимое текущей папки, а с именем папки после пробела — содержимое этой папки.', '`ls` on its own lists the current folder; with a folder name, its contents.') },
        },
        {
          id: 'read',
          prompt: bi('Прочитайте список дел командой `cat notes/todo.txt`.', 'Read the to-do list: `cat notes/todo.txt`.'),
          check: { stdout: /call the bank/ },
          chips: 'cat notes/todo.txt',
          docRef: man('cat.1'),
          concepts: ['orient.file'],
          hints: { H1: bi('Запись `notes/todo.txt` задаёт путь к файлу от той папки, в которой вы сейчас находитесь.', 'The notation `notes/todo.txt` gives the path to the file from the folder you are in now.') },
        },
        {
          id: 'mkdir',
          prompt: bi('Заведите папку для документов командой `mkdir docs` и убедитесь командой `ls`, что она появилась.', 'Make a folder for documents: `mkdir docs`. Check with `ls` that it appeared.'),
          check: { when: "files['/home/learner/docs'].type=d" },
          chips: 'mkdir docs',
          docRef: man('mkdir.1'),
          concepts: ['orient.file'],
          hints: { H1: bi('Имя mkdir сокращено от английского make directory, «создай папку».', 'mkdir means “make directory”.') },
        },
      ],
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверьте себя', 'Check yourself'), items: systemQuiz.map((q) => q.id) },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'why',
      step: 'review',
      title: bi('Итог', 'Summary'),
      body: bi(
        'Главная программа компьютера называется операционной системой. Она запускает остальные программы, по очереди даёт им процессор, раздаёт память и ведёт учёт диска. Файлом называют данные на диске, у которых есть имя. Папки складываются в дерево, а путь вроде `/home/learner/notes/todo.txt` точно называет файл в этом дереве.',
        'The operating system is the main program: it starts the others, gives them the processor in turns, hands out memory and keeps track of the disk. A file is named data on the disk, folders form a tree, and the path `/home/learner/notes/todo.txt` names a file exactly.',
      ),
    },
  ],
};

// ── 3. Talking to a machine in text ────────────────────────────────────────

export const textQuiz: QuizItem[] = [
  {
    id: 'orient.q.why-text',
    kind: 'mcq',
    key: true,
    concepts: ['orient.command'],
    prompt: bi('Почему с машинами, на которых работают сайты и служебные системы, обычно разговаривают командами, а не мышью?', 'Why do people usually talk to the machines that run sites and service systems in commands rather than with a mouse?'),
    options: [
      { id: 'far', text: bi('Машина стоит далеко и без экрана, а текст легко передать по сети, записать и повторить', 'The machine is far away and has no screen, and text is easy to send over a network, to write down and to repeat'), correct: true },
      { id: 'old', text: bi('Так работали, пока не изобрели мышь, и с тех пор это осталось по привычке у старых администраторов', 'That is how people worked before the mouse was invented, and it has stayed out of habit among old administrators ever since'), why: bi('Дело не в привычке. Строку можно сохранить, отправить коллеге и выполнить сразу на сотне машин, а щелчки мышью так не повторишь.', 'Commands survive not out of habit: a line can be saved, sent to a colleague and run on a hundred machines at once. Mouse clicks cannot do that.') },
      { id: 'secret', text: bi('Чтобы посторонние не поняли, что происходит', 'So that outsiders do not understand what is going on'), why: bi('Команды не шифр, они описаны в открытой справке, и выучить их может любой желающий.', 'Commands are no cipher: they are written in open documentation, and anyone can learn them.') },
    ],
    explain: bi('Сила текстовой команды в том, что её можно напечатать за тысячу километров от машины, вставить в инструкцию и выполнить снова через год.', 'The strength of a text command is that it can be typed a thousand kilometres from the machine, put into an instruction and run again a year later.'),
  },
  {
    id: 'orient.q.words',
    kind: 'mcq',
    concepts: ['orient.command'],
    prompt: bi('Что в строке `ls -l notes` говорит, что сделать, а что — с чем и как?', 'In the line `ls -l notes`, what is the action and what is it done with?'),
    options: [
      { id: 'ok', text: bi('`ls` говорит, что сделать (показать список), `-l` — как (подробно), а `notes` — с чем (с этой папкой)', '`ls` is what to do (list), `-l` is how (in detail), `notes` is with what (this folder)'), correct: true },
      { id: 'all', text: bi('`ls -l` говорит, что сделать (показать подробный список), а `notes` — как (с пометками)', '`ls -l` is what to do (a detailed list), and `notes` is how (with notes)'), why: bi('Машина делит строку на слова по пробелам, и `-l` — отдельное слово, опция, которая говорит, как показать список. А `notes` — имя папки, то есть с чем работает команда.', 'The machine splits the line into words at the spaces, so `-l` is a separate word, an option that says how to show the list. And `notes` is the folder’s name, that is, what the command works with.') },
      { id: 'rev', text: bi('`ls` говорит, что сделать (показать список), `-l` — с чем (с длинным файлом), а `notes` — как', '`ls` is what to do (list), `-l` is with what (a long file), `notes` is how'), why: bi('Слова с дефиса в начале — опции, они говорят, как выполнить команду: `-l` значит «подробно». С чем работать, говорит слово без дефиса, здесь папка `notes`.', 'Words starting with a hyphen are options, they say how to run the command: `-l` means “in detail”. What to work with is said by a word without a hyphen, here the folder `notes`.') },
    ],
    explain: bi('Слова, которые начинаются с дефиса, называют опциями или флагами, и они говорят, как выполнить команду. Учить их наизусть не нужно, их ищут в справке.', 'Words starting with a hyphen are called options or flags: they say “how”. Nobody learns them by heart; they are looked up in the documentation.'),
  },
  {
    id: 'orient.q.fill-echo',
    kind: 'fill-command',
    concepts: ['orient.command', 'orient.file'],
    prompt: bi('Запишите в файл `hello.txt` строку `hello`. Напечатайте всю строку команды целиком.', 'Write the line `hello` into the file `hello.txt`. Type the whole command line.'),
    setup: { hostname: 'trainer' },
    answers: ['echo hello > hello.txt'],
    check: {
      when: "files['/home/learner/hello.txt'].text~'hello'",
      fail: [
        { if: "!files['/home/learner/hello.txt']", say: bi('Файл `hello.txt` не создан.', 'The file `hello.txt` was not created.') },
        { if: "files['/home/learner/hello.txt']", say: bi('В файле `hello.txt` нет строки `hello`.', 'The file `hello.txt` has no line `hello`.') },
      ],
    },
    misconceptions: [{ match: '^echo hello$', why: bi('Так строка напечатается на экране. Чтобы она попала в файл, после неё нужно поставить знак `>` и имя файла.', 'This prints the line on the screen. To send it to a file, add the `>` sign and the file name.') }],
    explain: bi('Команда `echo` печатает то, что ей передали, а знак `>` отправляет напечатанное не на экран, а в файл. Если такого файла ещё не было, он появится.', '`echo` prints what it is given, and the `>` sign sends the printout not to the screen but to a file. If the file did not exist, it appears.'),
  },
  {
    id: 'orient.q.help',
    kind: 'multi',
    concepts: ['orient.command'],
    prompt: bi('Вы забыли, как заставить `ls` показать подробный список. Какие из этих шагов разумны? Отметьте все подходящие.', 'You forgot how to make `ls` show a detailed list. Which of these steps are sensible? Mark all that fit.'),
    options: [
      { id: 'help', text: bi('Сначала заглянуть в справку командой `ls --help` на той же машине', 'First look at the help with `ls --help` on the same machine'), correct: true, why: bi('Справка есть почти у каждой команды, она всегда под рукой и на такой вопрос отвечает за минуту.', 'Almost every command has help, it is always at hand, and it answers such a question within a minute.') },
      { id: 'ask', text: bi('Если справка не помогла за четверть часа, спросить коллегу в чате и написать, что вы уже попробовали', 'If the help has not helped within a quarter of an hour, ask a colleague in the chat and say what you have already tried'), correct: true, why: bi('Вопрос коллеге не слабость, а обычная часть работы. Коллега ответит быстрее, если увидит, что вы уже искали и на чём остановились.', 'A question to a colleague is not a weakness but an ordinary part of the job. The colleague answers faster on seeing that you have already searched and where you got stuck.') },
      { id: 'silent', text: bi('Молча разбираться самому, сколько бы это ни заняло, чтобы не отвлекать коллег', 'Work it out silently on your own, however long it takes, so as not to distract colleagues'), why: bi('Так новички чаще всего ошибаются в первые недели на новой работе. Новичок полдня сидит над тем, что коллега объяснил бы за две минуты, а команда тем временем думает, что работа идёт. От новичка ждут вопросов, и короткий вопрос с описанием того, что вы уже попробовали, никого не раздражает.', 'This is how newcomers most often go wrong in their first weeks in a new job. A newcomer spends half a day on what a colleague would explain in two minutes, while the team thinks the work is going well. Questions are expected from a newcomer, and a short question that says what you have already tried annoys nobody.') },
      { id: 'guess', text: bi('Перебирать буквы наугад', 'Try letters at random'), why: bi('Наугад можно случайно включить что-нибудь опасное, а заглянуть в справку быстрее и безопаснее.', 'At random you might switch on something dangerous. The help is quicker and safer.') },
    ],
    explain: bi('Почти у каждой команды есть справка. Короткую показывает опция `--help`, а подробную — команда `man` с именем команды. Справка отвечает на вопрос «как это включить», а коллега — на вопрос «почему у меня не получается», поэтому разумный порядок такой: сначала справка, потом короткий вопрос коллеге с тем, что вы уже попробовали. Молчать над задачей часами не нужно.', 'Almost every command has help: `--help` shows the short one, and `man` with the command name the detailed one. The help answers the question “how do I switch this on”, and a colleague the question “why does it not work for me”, so the sensible order is this: first the help, then a short question to a colleague with what you have already tried. There is no need to sit silently over a task for hours.'),
  },
];

export const textLesson: Lesson = {
  id: 'orient.text',
  block: 'orient',
  title: bi('Как разговаривать с машиной командами', 'Talking in text: commands'),
  summary: bi('Почему с машинами разговаривают строками текста, из каких слов состоит такая строка и где у каждой команды справка.', 'Why people talk to machines in lines of text, which words a line is made of and where every command keeps its help.'),
  introduces: ['orient.command'],
  uses: ['orient.os', 'orient.file'],
  tier: 'core',
  minutes: 20,
  sources: sources([EN.cli, EN.tlcl], [RU.cli]),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Окна, значки и мышь удобны, когда компьютер стоит перед вами. Но машина, на которой работает сайт магазина, стоит в чужом здании за сотни километров, у неё нет ни монитора, ни мыши, а у крупной компании таких машин бывает тысяча. С такими машинами разговаривают иначе: человек печатает строку текста, машина выполняет её и отвечает тоже текстом. На учебной машине вы уже так делали, а теперь разберёмся, что вы печатали.',
        'Windows, icons and a mouse are a handy way to talk to the computer in front of you. But the machine that runs a shop’s site stands in someone else’s building hundreds of kilometres away; it has no monitor and no mouse, and sometimes a company has a thousand such machines. People talk to them differently: they type a line of text, and the machine carries it out and answers in text too. You have already done this on the training machine. Now let us see what exactly you were typing.',
      ),
    },
    {
      id: 'command',
      kind: 'text',
      step: 'explain',
      title: bi('Из каких слов состоит команда', 'A line is words'),
      body: bi(
        'Строка, которую вы печатаете в терминале (командной строке) и отправляете клавишей Enter, называется [[orient.command|командой]]. Машина делит её на слова по пробелам, а если пробел есть внутри самого слова, это слово берут в кавычки: `echo "hello world"` передаёт команде `echo` два слова как одно целое, а без кавычек машина разделила бы их на два. Первое слово говорит, **что сделать**: `ls` показывает список файлов, `cat` выводит файл на экран, `mkdir` создаёт папку. Остальные слова уточняют, **с чем** это сделать и **как**:\n\n```\nls -l notes\n```\n\nЗдесь слово `ls` говорит показать список файлов, слово `notes` говорит, содержимое какой папки показать, а `-l` — как именно показать: в данном случае подробно, с размерами файлов и датами. Слова, которые начинаются с дефиса, называют опциями, а ещё флагами; это два названия одного и того же. Учить их наизусть не нужно, потому что у каждой команды есть справка. Короткую справку печатает сама команда, если добавить к ней опцию `--help`, например `ls --help`, а подробную показывает команда `man` с именем команды, например `man ls`. Через пару блоков вы будете находить в справке нужную опцию быстрее, чем вспоминать её. А если справка не помогла за четверть часа, спросите коллегу и напишите, что вы уже попробовали. От новичка ждут вопросов, и полдня молча просидеть над задачей хуже, чем задать один короткий вопрос.\n\nИмена команд обычно являются сокращениями английских слов: `ls` означает list, «список», `pwd` — print working directory, «покажи рабочую папку», `mkdir` — make directory, «создай папку», а `cat` — concatenate, «склеить», потому что эта команда умеет выводить подряд несколько файлов. Знать расшифровку полезно, потому что она подсказывает, что делает команда, и помогает её запомнить.\n\nЕщё одно правило пригодится сразу. Знак `>` после команды отправляет в файл то, что команда иначе напечатала бы на экране:\n\n```\necho "buy milk" > notes/shopping.txt\n```\n\nКоманда `echo` печатает свои слова без изменений, а знак `>` кладёт напечатанное в файл `shopping.txt`. Если такого файла не было, он появится, а если был, его прежнее содержимое стирается и заменяется новым, а не дописывается в конец. Чтобы дописать строку в конец файла, ставят два знака: `echo "buy bread" >> notes/shopping.txt`.',
        'The line you type in the terminal (the command line) and send with the Enter key is called a [[orient.command|command]]. The machine splits it into words at the spaces, and if a word itself contains a space, it is put in quotes, as in the `echo` example below. The first word says **what to do**: `ls` lists, `cat` prints a file, `mkdir` makes a folder. The other words refine **with what** and **how**:\n\n```\nls -l notes\n```\n\nHere `ls` is what to do, `notes` is which folder, and `-l` is how: in detail, with sizes and dates. Words that start with a hyphen are called options, and also flags; these are two names for the same thing. There is no need to learn them by heart, because every command has its help. The command itself prints the short help if you add the `--help` option to it, for example `ls --help`, and the `man` command with the command’s name shows the detailed one, for example `man ls`. In a couple of blocks you will find the right option in the help faster than you could recall it. And if the help has not helped within a quarter of an hour, ask a colleague and say what you have already tried. Questions are expected from a newcomer, and spending half a day silently over a task is worse than asking one short question.\n\nEvery command word is an English abbreviation: `ls` is list, `pwd` is print working directory, `mkdir` is make directory, `cat` is concatenate (the command can print several files one after another). Knowing this helps: the abbreviation hints at what the command does and makes it easier to remember.\n\nOne more rule will be useful right away. The `>` sign after a command sends what it would have printed on the screen into a file:\n\n```\necho "buy milk" > notes/shopping.txt\n```\n\n`echo` simply prints its words, and `>` puts them into the file `shopping.txt`. If there was no such file, it appears; if there was, its old contents are replaced. To append a line to the end of the file instead, use two signs: `echo "buy bread" >> notes/shopping.txt`.',
      ),
    },
    {
      id: 'why',
      kind: 'callout',
      tone: 'why',
      step: 'explain',
      title: bi('Почему текст, а не кнопки', 'Why text rather than buttons'),
      body: bi(
        'Команду можно скопировать коллеге в чат, записать в инструкцию и через год выполнить снова с тем же результатом. Последовательность команд превращают в инструкции, по которым автоматизируют сложные операции: один и тот же набор команд работает и на учебной машине, и в сложных ИТ-системах. Её можно отправить сразу на сто машин. Щелчок мышью нельзя ни переслать, ни в точности повторить, поэтому почти вся работа с машинами, которые обслуживают сайты, идёт текстом.',
        'A command can be copied to a colleague in a chat, written into an instruction and run again a year later with the same result. It can be sent to a hundred machines at once. A mouse click can be neither forwarded nor repeated exactly. That is why almost all work with the machines that serve sites is done in text.',
      ),
    },
    {
      id: 'try',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: desk(),
      intro: bi('Поработайте пять минут на учебной машине. Если вы совершите опечатку, машина ответит, что не знает такой команды; тогда исправьте строку и попробуйте снова. Клавиша со стрелкой вверх показывает предыдущую введённую в терминал команду, чтобы вам не пришлось вводить её заново.', 'Five minutes on the training machine. If you make a typo, the machine answers that it knows no such command: fix it and try again. The up arrow brings back the previous line.'),
      tasks: [
        {
          id: 'who',
          prompt: bi('Под каким именем вы работаете на этой машине? Ответ покажет команда `whoami`, от английского who am I, «кто я».', 'Which name are you working under on this machine? The command is `whoami`, “who am I”.'),
          check: { stdout: /^learner\n?$/ },
          chips: 'whoami',
          docRef: man('whoami.1'),
          concepts: ['orient.command'],
          hints: { H1: bi('Напечатайте одно слово, без пробелов.', 'One word, no spaces.') },
        },
        {
          id: 'detail',
          prompt: bi('Посмотрите на папку `notes` подробно, командой `ls -l notes`. Чем этот ответ отличается от ответа обычной команды `ls notes`?', 'Look at the folder `notes` in detail: `ls -l notes`. How does the answer differ from plain `ls notes`?'),
          check: { stdout: /todo\.txt/ },
          chips: 'ls -l notes',
          docRef: man('ls.1', 'OPTIONS', '-l'),
          concepts: ['orient.command'],
          hints: { H1: bi('Слова в строке разделяются пробелами, поэтому напечатайте `ls`, пробел, `-l`, пробел и `notes`.', 'The words in a line are separated by spaces, so type `ls`, a space, `-l`, a space and `notes`.') },
        },
        {
          id: 'write',
          prompt: bi('Запишите список покупок командой `echo "buy milk" > notes/shopping.txt`, а потом прочитайте его командой `cat`.', 'Write a shopping list: `echo "buy milk" > notes/shopping.txt`. Then read it with `cat`.'),
          check: {
            when: "files['/home/learner/notes/shopping.txt'].text~'buy milk'",
            fail: [
              {
                if: (f) => Object.keys(f.files).some((p) => /^\/home\/learner\/(notes\/)?sh?op+i?n?g?\.txt$/i.test(p) && p !== '/home/learner/notes/shopping.txt'),
                say: bi('Проверка ищет файл с точным именем `notes/shopping.txt`, а у вас получился файл с другим именем. Сравните его по буквам с этим: в слове shopping две буквы p, а файл должен лежать в папке `notes`.', 'The check looks for the exact name `notes/shopping.txt`, and your file came out with another name. Compare it letter by letter: shopping has two p’s, and the file must be in the `notes` folder.'),
              },
              {
                if: (f) => f.cwd !== '/home/learner',
                say: bi('Вы сейчас не в домашней папке, поэтому путь `notes/shopping.txt` машина ищет внутри текущей папки и не находит. Вернитесь домой командой `cd` без аргументов и повторите команду.', 'You are not in your home folder now, so the machine looks for `notes/shopping.txt` inside the current folder and does not find it. Go home with a bare `cd` and run the command again.'),
              },
            ],
          },
          chips: 'echo "buy milk" > notes/shopping.txt',
          docRef: man('echo.1'),
          concepts: ['orient.command', 'orient.file'],
          hints: { H1: bi('Кавычки превращают два слова, buy и milk, в один кусок текста.', 'The quotes make the two words “buy milk” one piece of text.') },
        },
      ],
    },
    {
      id: 'doc',
      kind: 'docs',
      step: 'explain',
      mode: 'anatomy',
      prompt: bi('У каждой команды есть подробная справка. Ниже на этой странице уже открыта справка команды `ls`. Найдите в ней раздел, в котором перечислены опции, то есть слова с дефисом, и щёлкните по его названию. Терминал для этого задания не нужен.', 'Every command has a detailed help page. The help for `ls` is already open below on this page. Find the section that lists the options, the words that start with a hyphen, and click its name. You do not need the terminal for this task.'),
      ref: { page: 'man/ls.1' },
      answer: 'OPTIONS',
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверьте себя', 'Check yourself'), items: textQuiz.map((q) => q.id) },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'why',
      step: 'review',
      title: bi('Итог', 'Summary'),
      body: bi(
        'Командой называют строку текста, в которой первое слово говорит, что сделать, а остальные уточняют, с чем и как. Слова с дефисом называются опциями, и нужную опцию ищут в справке. Знак `>` отправляет то, что напечатала команда, в файл. Текст можно переслать, записать и повторить, поэтому с удалёнными машинами и работают строками.',
        'A command is a line of text: the first word says what to do, the rest with what and how. Words with a hyphen are options, looked up in the help. The `>` sign sends output to a file. Text can be forwarded, written down and repeated, which is why remote machines are worked with exactly this way.',
      ),
    },
  ],
};

// ── 4. Networks and the internet ───────────────────────────────────────────

export const netQuiz: QuizItem[] = [
  {
    id: 'orient.q.internet-is',
    kind: 'mcq',
    key: true,
    concepts: ['orient.internet'],
    prompt: bi('Что такое интернет?', 'What is the internet?'),
    options: [
      { id: 'nets', text: bi('Десятки тысяч сетей разных владельцев, которые договорились передавать сообщения друг друга', 'Tens of thousands of networks with different owners that agreed to pass each other’s messages on'), correct: true },
      { id: 'one', text: bi('Одна большая сеть, которой владеет международная организация', 'One big network owned by an international organisation'), why: bi('Единого владельца у интернета нет. Есть домашние сети, сети провайдеров, компаний и университетов, а между ними договорённости о том, чтобы передавать сообщения друг друга.', 'The internet has no single owner. There are home networks, networks of providers, companies and universities, and agreements between them.') },
      { id: 'wifi', text: bi('Wi-Fi у вас дома', 'The Wi-Fi in your flat'), why: bi('Wi-Fi покрывает только последний участок пути, от ноутбука до домашнего роутера.', 'Wi-Fi is only the last piece of the path, from the laptop to the home router.') },
    ],
    explain: bi('Само слово «интернет» составлено из английских слов, которые означают «между сетями». Подробную карту интернета вы получите в блоке «Сети».', 'The word “internet” itself is made of English words meaning “between networks”. A detailed map of the internet comes in the Networks block.'),
  },
  {
    id: 'orient.q.address',
    kind: 'mcq',
    concepts: ['orient.network'],
    prompt: bi('Зачем у каждого компьютера в сети есть адрес?', 'Why does every computer on a network have an address?'),
    options: [
      { id: 'deliver', text: bi('Чтобы сеть знала, какому компьютеру доставить сообщение', 'So the network knows which computer to deliver a message to'), correct: true },
      { id: 'name', text: bi('Чтобы владелец мог дать компьютеру красивое имя, которое легко запомнить', 'So that the owner can give the computer a pretty name that is easy to remember'), why: bi('Имена для людей у компьютеров тоже бывают, но доставляют сообщения по числовому адресу.', 'There are names for people too, but delivery goes by the numeric address.') },
      { id: 'speed', text: bi('Чтобы сеть работала быстрее: сообщения без адреса идут медленнее', 'So that the network runs faster: messages without an address travel more slowly'), why: bi('Скорость от адреса не зависит. Адрес нужен, чтобы знать, куда доставить сообщение.', 'Speed does not depend on the address. The address says where to carry the message.') },
    ],
    explain: bi('Так же устроена обычная почта, которая без адреса на конверте не найдёт получателя письма.', 'The ordinary post works the same way: without an address on the envelope it cannot find the letter’s recipient.'),
  },
  {
    id: 'orient.q.far',
    kind: 'mcq',
    concepts: ['orient.network', 'orient.internet'],
    prompt: bi('Почему страница из соседнего города открывается быстрее, чем такая же страница с другого континента?', 'Why does a page from the next city open faster than the same page from another continent?'),
    options: [
      { id: 'dist', text: bi('Путь длиннее, а даже свету, чтобы пересечь океан, нужны десятки миллисекунд', 'The message has further to go: even light needs tens of milliseconds to cross an ocean'), correct: true },
      { id: 'lang', text: bi('Её приходится переводить на язык той страны, где стоит сайт, и на это уходит время', 'It has to be translated into the language of the country where the site is hosted, which takes time'), why: bi('Сеть ничего не переводит, она только доставляет сообщения.', 'The network translates nothing; it only delivers.') },
      { id: 'cust', text: bi('На границе страницу проверяет таможня', 'Customs checks it at the border'), why: bi('Таможни в сети нет. Настоящая причина в расстоянии, и сократить время в пути можно только одним способом, оказавшись ближе к получателю.', 'There is no customs in a network. The real reason is distance, and the travel time can be cut in only one way, by getting closer to the recipient.') },
    ],
    explain: bi('Поэтому крупные сайты держат копии своих страниц в разных частях света, поближе к людям.', 'That is why big sites keep copies of their pages in different parts of the world, closer to the people.'),
  },
];

export const netLesson: Lesson = {
  id: 'orient.net',
  block: 'orient',
  title: bi('Сеть и интернет', 'Networks and the internet'),
  summary: bi('Как компьютеры посылают друг другу сообщения по адресам и почему интернет — это сеть из сетей, у которой нет одного хозяина.', 'How computers send each other messages by address and why the internet is a network of networks with no single owner.'),
  introduces: ['orient.network', 'orient.internet'],
  uses: ['orient.computer', 'orient.command'],
  tier: 'core',
  minutes: 20,
  sources: sources([EN.network, EN.internet, EN.mdnWeb], [RU.network, RU.internet]),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Вы нажимаете на ссылку, и через полсекунды на экране открывается страница магазина, хотя его компьютеры стоят в другом городе. Между вашим ноутбуком и ними лежат роутер в прихожей, провода провайдера, кабели под землёй, а может быть, и под океаном. Отдельного провода от вашей квартиры до магазина никто не прокладывал. Как же сообщение находит дорогу?',
        'You click a link, and half a second later the shop’s page is on the screen, though its computers stand in another city. Between your laptop and them lie the router in your hallway, the provider’s wires, cables under the ground and perhaps under the ocean. Nobody laid a separate wire from your flat to the shop. So how does a message find its way?',
      ),
    },
    {
      id: 'network',
      kind: 'text',
      step: 'explain',
      title: bi('Что такое сеть', 'A network'),
      body: bi(
        '[[orient.network|Сеть]] — это компьютеры, соединённые проводами или радиоволнами так, что они могут посылать друг другу сообщения. Ваш ноутбук, телефон и телевизор, подключённые к одному роутеру, образуют маленькую домашнюю сеть. В офисе сеть побольше, а у провайдера огромная.\n\nЧтобы сообщение нашло получателя, у каждого компьютера в сети есть **адрес**, набор чисел вроде `198.51.100.20`. Отправитель пишет на сообщении адрес получателя, и сеть доставляет его так же, как почта доставляет письмо, не заглядывая внутрь. Большое сообщение, например фотографию или страницу, сеть режет на небольшие куски. Каждый кусок идёт со своим адресом, а у получателя куски собираются обратно.\n\nЛюдям числа запоминать неудобно, поэтому у компьютеров есть ещё и имена вроде `shop.example`. Когда вы пишете имя, ваш компьютер сначала спрашивает у сети, какой адрес этому имени соответствует, примерно так же, как вы ищете в записной книжке номер телефона, прежде чем позвонить.',
        'A [[orient.network|network]] is computers connected by wires or radio waves so that they can send each other messages. Your laptop, phone and TV, connected to one router, are a small home network. An office has a bigger network, a provider a huge one.\n\nFor a message to find its recipient, every computer on a network has an **address**, a set of numbers like `198.51.100.20`. The sender writes the recipient’s address on the message, and the network delivers it the way the post delivers a letter: without knowing what is inside. A big message, a photo or a page, is cut into small pieces, each travels with its own address, and at the recipient the pieces are put back together.\n\nNumbers are hard for people to remember, so computers also have names such as `shop.example`. When you type a name, your computer first asks the network which address belongs to it, much as you look up a phone number in your address book before calling.',
      ),
    },
    {
      id: 'internet',
      kind: 'text',
      step: 'explain',
      title: bi('Сеть из сетей', 'A network of networks'),
      body: bi(
        'Ваш роутер соединяет домашнюю сеть с сетью провайдера. Провайдер соединён с другими провайдерами, те с третьими, и где-то в этой цепочке есть сеть, к которой подключены компьютеры магазина. Вся эта цепочка и называется [[orient.internet|интернетом]], и в неё входят десятки тысяч сетей разных владельцев, которые договорились передавать сообщения друг друга. Хозяина у интернета нет, а есть общие правила и договоры между соседними сетями.\n\nСообщение идёт по этой цепочке прыжками: от ноутбука к роутеру, от роутера к провайдеру, от провайдера к следующему, пока не доберётся до сети получателя. Каждый узел на пути смотрит только на адрес и решает, кому передать сообщение дальше. На каждый прыжок уходит время, и чем дальше получатель, тем больше прыжков и тем длиннее провода. Свет в стеклянном кабеле проходит около двухсот километров за миллисекунду, а кабели к тому же идут не по прямой. Поэтому через страну сообщение идёт от нескольких до двух-трёх десятков миллисекунд, а через океан — около сорока миллисекунд в одну сторону, и быстрее не получится.\n\nКак устроены адреса, прыжки и поиск адреса по имени, подробно разберёт блок «Сети». Пока достаточно общей картины: сеть доставляет сообщения по адресам, интернет состоит из множества сетей, связанных договорами, а расстояние стоит времени.',
        'Your router connects the home network to the provider’s network. The provider is connected to other providers, those to others still, and somewhere along this chain is the network the shop’s computers are attached to. That is the [[orient.internet|internet]]: tens of thousands of networks with different owners that agreed to pass each other’s messages on. The internet has no owner; it has common rules and agreements between neighbours.\n\nA message travels along this chain in hops: from the laptop to the router, from the router to the provider, from the provider to the next one, until it reaches the recipient’s network. Each node on the way looks only at the address and decides whom to hand it to next. Each hop takes time, and the further away the recipient, the more hops and the longer the wires. Light in a glass cable covers about two hundred kilometres a millisecond, and cables do not run in straight lines either. So a message crosses a country in anything from a few to twenty or thirty milliseconds, and an ocean in about forty milliseconds one way, and it cannot be done faster.\n\nHow exactly addresses, hops and finding an address by name work is taken apart in the Networks block. For now the picture is enough: a network delivers messages by address, the internet is many networks tied by agreements, and distance costs time.',
      ),
    },
    {
      id: 'try',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: laptop(),
      intro: bi('Теперь вы на учебном ноутбуке, который подключён к учебному интернету курса. Где-то в этом интернете есть магазин `shop.example`.', 'Now you are on a training laptop connected to the course’s internet. Somewhere in it is the shop `shop.example`.'),
      tasks: [
        {
          id: 'ping',
          prompt: bi('Отправьте магазину три коротких сообщения и посмотрите, за сколько миллисекунд приходит ответ: `ping -c 3 shop.example`. Число после `time=` показывает время пути туда и обратно. В терминале появятся три строки ответа и итог: три пакета отправлено, три получено — задание засчитывается, когда этот итог напечатан.', 'Send the shop three short messages and see how many milliseconds the answer takes: `ping -c 3 shop.example`. The number after `time=` is the time there and back.'),
          check: { stdout: /3 packets transmitted, 3 received/ },
          chips: 'ping -c 3 shop.example',
          docRef: { page: 'man/ping.8', anchor: 'OPTIONS', line: '-c count' },
          concepts: ['orient.network', 'orient.internet'],
          hints: { H1: bi('Опция `-c 3` означает «три раза». Без неё `ping` будет посылать сообщения, пока его не остановят.', '`-c 3` means “three times”; without it `ping` keeps sending until it is stopped.') },
        },
        {
          id: 'address',
          prompt: bi('Посмотрите на первую строку ответа: в скобках сразу после имени `shop.example` стоит его числовой адрес. Запишите этот адрес в файл `shop-address.txt` командой `echo`, знаком `>` и именем файла. Если бы адрес был `203.0.113.5`, строка выглядела бы так: `echo 203.0.113.5 > shop-address.txt`. Напечатайте такую же строку, только с адресом из ответа и без скобок.', 'Look at the first line of the answer: in brackets right after the name `shop.example` stands its numeric address. Write this address into the file `shop-address.txt` with the `echo` command, the `>` sign and the file name. If the address were `203.0.113.5`, the line would look like this: `echo 203.0.113.5 > shop-address.txt`. Type the same line, only with the address from the answer and without the brackets.'),
          check: {
            when: "files['/home/learner/shop-address.txt'].text~'198.51.100.20'",
            fail: [
              { if: (f) => (f.term.main ?? []).some((r) => /^\s*echo\b.*[<()]/.test(r.line)), say: bi('Скобки печатать не нужно, ни угловые, ни круглые: на их место ставится сам адрес. Оболочка понимает скобки как свои служебные знаки, так же как знак `>`, который отправляет напечатанное в файл. Поэтому она и ответила по-английски «bash: syntax error near unexpected token», то есть «синтаксическая ошибка рядом с неожиданным знаком». Ничего не сломалось. Наберите строку заново, как в примере из задания, только с адресом из ответа `ping`.', 'Brackets, angle brackets included, need not be typed: the address itself goes in their place. The shell takes the signs `<`, `>` and round brackets as its own service signs, so it answers in English “bash: syntax error near unexpected token”, that is, “a syntax error near an unexpected sign”. Nothing is broken. Type the line again, as in the example in the task, only with the address from the answer of `ping`.') },
              // A learner wrote the address into `shop-adress.txt` and saw no reason why the task did not count (report of 29.12.2026).
              { if: (f) => (f.term.main ?? []).some((r) => { const m = /^\s*echo\b[^>]*>\s*(\S+)\s*$/.exec(r.line); return !!m && !/(^|\/)shop-address\.txt$/.test(m[1]); }), say: bi('Адрес записан в файл с другим именем, а проверка ищет файл `shop-address.txt` с точно таким именем: в слове address две буквы d и две буквы s. Нажмите стрелку вверх, чтобы вернуть прошлую команду, исправьте в ней имя файла и нажмите Enter.', 'The address went into a file with another name, and the check looks for a file named exactly `shop-address.txt`: the word address has two d’s and two s’s. Press the up arrow to bring back the last command, correct the file name in it and press Enter.') },
              { if: "files['/home/learner/shop-address.txt'].text~'203.0.113.5'", say: bi('В файл попал адрес из примера, а нужен адрес магазина, который напечатал `ping` в первой строке ответа.', 'The file got the address from the example, but what is needed is the shop’s address that `ping` printed in the first line of its answer.') },
            ],
          },
          concepts: ['orient.network'],
          hints: { H1: bi('Адрес стоит в скобках сразу после имени: `PING shop.example (…)`. Сами скобки печатать не нужно, в файл записывают только четыре числа через точку.', 'The address is in brackets right after the name: `PING shop.example (…)`. The brackets themselves are not typed; only the four numbers with dots go into the file.'), H2: bi('Адрес состоит из четырёх чисел, разделённых точками, и начинается с 198.', 'It is four numbers separated by dots, starting with 198.') },
        },
      ],
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверьте себя', 'Check yourself'), items: netQuiz.map((q) => q.id) },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'why',
      step: 'review',
      title: bi('Итог', 'Summary'),
      body: bi(
        'Сеть доставляет сообщения между компьютерами по адресам, а имена нужны людям и переводятся в адреса. Интернет состоит из десятков тысяч сетей (по последним подсчётам — около девяноста тысяч), связанных договорами. Сообщение идёт по ним прыжками, и чем дальше получатель, тем дольше путь.',
        'A network delivers messages between computers by address; names are for people and are turned into addresses. The internet is tens of thousands of networks tied by agreements; a message travels across them in hops, and the further the recipient, the longer the trip.',
      ),
    },
  ],
};

// ── 5. Servers, clients and requests ───────────────────────────────────────

export const requestsQuiz: QuizItem[] = [
  {
    id: 'orient.q.who-starts',
    kind: 'mcq',
    key: true,
    concepts: ['orient.client-request', 'orient.server'],
    prompt: bi('Кто начинает разговор, когда вы открываете страницу магазина?', 'Who starts the conversation when you open a shop’s page?'),
    options: [
      { id: 'client', text: bi('Ваш браузер, потому что он клиент и отправляет запрос', 'Your browser, because it is the client and sends the request'), correct: true },
      { id: 'server', text: bi('Сервер магазина, который сам присылает страницы всем, кто к нему подключён', 'The shop’s server, which itself sends pages to everyone connected to it'), why: bi('Сервер ждёт и отвечает, но первым никому не пишет. Пока не придёт запрос, он не знает, что кому-то нужна страница.', 'A server waits and answers but never writes first. Without a request it does not know anyone needs a page.') },
      { id: 'provider', text: bi('Разговор начинает провайдер интернета', 'The internet provider starts it'), why: bi('Провайдер только доставляет сообщения, а разговор ведут клиент и сервер.', 'The provider only carries the messages; the conversation is between the client and the server.') },
    ],
    explain: bi('Клиент просит, а сервер отвечает, и такая пара встречается повсюду: браузер и сайт, приложение банка и его серверы, ваша программа и база данных.', 'The client asks, the server answers. This pair is everywhere: a browser and a site, a banking app and its servers, your program and a database.'),
    refs: { explainer: 'orient.request' },
  },
  {
    id: 'orient.q.server-is',
    kind: 'mcq',
    concepts: ['orient.server'],
    prompt: bi('Чем сервер отличается от вашего ноутбука?', 'How does a server differ from your laptop?'),
    options: [
      { id: 'role', text: bi('Внутри у них всё то же самое, а отличается работа: сервер без перерыва отвечает на чужие запросы', 'Inside it is the same; the difference is the job: it serves others without a break'), correct: true },
      { id: 'magic', text: bi('Это особый компьютер без процессора и памяти: он только хранит сайты и раздаёт их по сети без всяких вычислений', 'It is a special kind of computer without a processor or memory: it only stores sites and hands them out over the network with no computing at all'), why: bi('У сервера те же процессор, память, диск и операционная система, только их больше и они надёжнее.', 'A server has the same processor, memory, disk and operating system, just more of them and more reliable.') },
      { id: 'site', text: bi('Сервером называют сам сайт, а не машину', 'A server is the site itself, not a machine'), why: bi('Сайт представляет собой программу, которая работает на сервере, а сервером называют и машину, на которой эта программа запущена.', 'A site is a program running on a server. The server is the machine it runs on.') },
    ],
    explain: bi('Словом «сервер» называют и машину, и программу на ней, которая отвечает на запросы. Чтобы различить их, спросите себя, включена ли машина и запущена ли на ней программа.', 'The word “server” is used both for the machine and for the program on it that answers requests. To tell them apart, ask yourself whether the machine is on and whether the program on it is running.'),
  },
  {
    id: 'orient.q.overload',
    kind: 'mcq',
    concepts: ['orient.server', 'orient.client-request'],
    prompt: bi('Сервер успевает ответить на 200 запросов в секунду, а в распродажу их приходит 400. Что увидят покупатели?', 'A server can answer 200 requests a second. During a sale 400 arrive. What will the shoppers see?'),
    options: [
      { id: 'err', text: bi('Сначала страницы станут грузиться медленнее, а потом часть покупателей получит ошибку', 'First the pages load more slowly, then some shoppers get an error'), correct: true },
      { id: 'half', text: bi('Все получат страницу, только вдвое медленнее', 'Everyone gets the page, just twice as slowly'), why: bi('Если запросов приходит больше, чем сервер успевает обслужить, очередь растёт без конца. Страницы начинают грузиться медленно задолго до двухсот запросов в секунду, а за этим пределом появляются ошибки.', 'If more requests arrive than the server can serve, the queue grows without end; it gets slow long before 200, and beyond it come errors.') },
      { id: 'none', text: bi('Ничего не случится, потому что сервер сам начнёт работать быстрее, когда покупателей станет больше', 'Nothing will happen, because the server will start working faster by itself once there are more shoppers'), why: bi('Скорость одного сервера ограничена, и справиться с наплывом покупателей помогает только второй сервер или более лёгкие страницы.', 'One server’s speed is limited, and only a second server or lighter pages help it cope with the rush of shoppers.') },
    ],
    explain: bi('На схеме урока хорошо видно, что ожидание растёт тем быстрее, чем ближе загрузка к ста процентам. Поэтому к распродажам готовятся заранее и добавляют серверы.', 'The explainer shows it: the wait rises more steeply the closer the load is to 100%. That is why sales are prepared for in advance by adding servers.'),
    refs: { explainer: 'orient.request' },
  },
  {
    id: 'orient.q.refused-timeout',
    kind: 'match',
    concepts: ['orient.server', 'orient.client-request'],
    prompt: bi('Сопоставьте, что сломалось и что при этом увидит браузер.', 'Match what broke with what the browser sees.'),
    pairs: [
      { id: 'prog', left: bi('Машина включена, а программа магазина остановлена', 'The machine is on, the shop program is stopped'), right: bi('браузер сразу получает ошибку «соединение отвергнуто»', 'the browser at once gets a “connection refused” error') },
      { id: 'net', left: bi('Кабель между городами перерублен', 'The cable between cities is cut'), right: bi('браузер долго ждёт, а потом сообщает, что время вышло', 'the browser waits a long time and then reports that the time ran out') },
      { id: 'load', left: bi('Покупателей больше, чем успевает обслужить сервер', 'More shoppers than the server can handle'), right: bi('сервер отвечает числом 503, которое означает «сервер перегружен»', 'the server answers with 503, which means “server overloaded”') },
    ],
    explain: bi('По виду ошибки уже понятно, где искать. Отказ означает, что машина отвечает, но программа на ней не принимает запросы. Тишина означает, что сообщение не дошло. Ответ 503 означает, что сообщение дошло, но сервер не справляется.', 'The kind of error already tells you where to look: a refusal means the machine answers but the program on it does not take requests; silence means the message did not arrive; 503 means it arrived but the server cannot cope.'),
    refs: { explainer: 'orient.request' },
  },
  {
    id: 'orient.q.predict-curl',
    kind: 'predict-output',
    concepts: ['orient.client-request'],
    prompt: bi('Каталог учебного магазина отдаёт сайт с именем `shop.example`. Коллега хотел его открыть, но ошибся в имени и набрал команду ниже. Что она напечатает на учебном ноутбуке?', 'The training shop’s catalogue is served by the site named `shop.example`. A colleague meant to open it, but got the name wrong and typed the command below. What will it print on the training laptop?'),
    command: 'curl https://nosuch.example/',
    setup: { hostname: 'laptop', ext: { net: { preset: 'home' } } },
    options: [
      { id: 'dns', text: 'curl: (6) Could not resolve host: nosuch.example', correct: true },
      { id: 'page', text: '<h1>Catalog</h1>', why: bi('Каталог отдаёт сервер `shop.example`, а имени `nosuch.example` в сети нет.', '`shop.example` serves the catalogue. There is no such name as `nosuch.example` on the network.') },
      { id: 'refused', text: "curl: (7) Failed to connect to nosuch.example port 443: Couldn't connect to server", why: bi('До подключения дело не дошло, потому что клиент не нашёл адреса для этого имени.', 'It never got as far as connecting, because the client found no address for this name.') },
    ],
    explain: bi('Прежде чем отправить запрос, клиент ищет адрес по имени. Стоит ошибиться в имени, и запрос никуда не уйдёт.', 'Before sending a request, the client looks up the address for the name. A typo in the name, and the request goes nowhere.'),
  },
];

export const requestsLesson: Lesson = {
  id: 'orient.requests',
  block: 'orient',
  title: bi('Сервер, клиент и запрос', 'Server, client and request'),
  summary: bi('Что такое сервер, который круглые сутки отвечает на чужие запросы, и клиент, который его о чём-то просит, и что происходит, когда просящих становится слишком много.', 'A machine that works for others day and night, a program that sends it requests, and what happens when too many requests come at once.'),
  introduces: ['orient.server', 'orient.client-request'],
  uses: ['orient.os', 'orient.network', 'orient.internet', 'orient.command'],
  tier: 'core',
  minutes: 30,
  sources: sources([EN.clientServer, EN.server, EN.mdnHttp], [RU.clientServer, RU.server, RU.mdnHttp]),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Чайный магазин работает круглые сутки: в три часа ночи кто-то во Владивостоке листает каталог, а в полдень его открывают тысячи людей одновременно. Ваш ноутбук для такой работы не годится, потому что его закрывают, уносят и выключают на ночь. Значит, где-то должна стоять машина, которую не выключают никогда и которая только тем и занята, что отвечает на чужие просьбы. Как она устроена и что с ней происходит, когда просящих становится слишком много?',
        'An online tea shop is open all day and all night. At three in the morning someone in Vladivostok looks at the catalogue, and at noon thousands of people open it at the same time. Your laptop cannot do this job, because you close it, take it with you and switch it off at night. So the shop needs a machine that is never switched off and whose only job is to answer requests from other people. How does such a machine work, and what happens when too many people send requests at once?',
      ),
    },
    {
      id: 'server',
      kind: 'text',
      step: 'explain',
      title: bi('Что такое сервер', 'A server'),
      body: bi(
        '[[orient.server|Сервер]] — это компьютер, который работает без перерыва и обслуживает другие компьютеры. Внутри у него всё то же самое, что у ноутбука: процессор, память, диск и операционная система, почти всегда Linux. Отличается не начинка, а работа. Сервер стоит в специальном здании с резервным питанием и охлаждением, экрана и клавиатуры у него обычно нет, и разговаривают с ним командами по сети. На сервере запущена программа, которая ждёт просьб и отвечает на них: отдаёт страницы, принимает заказы, хранит данные.\n\nСловом «сервер» называют и саму машину, и эту программу. Обычно из разговора понятно, о чём речь, а когда непонятно, помогают два вопроса: включена ли машина и запущена ли на ней программа. Ответы на них могут быть разными, и на схеме ниже вы увидите, чем один случай отличается от другого.',
        'A [[orient.server|server]] is a computer that works all the time and does work for other computers. Inside, it has the same parts as your laptop: a processor, memory, a disk and an operating system, which is almost always Linux. The difference is its job. A server stands in a special building with backup power and cooling. It usually has no screen and no keyboard, and people control it by typing commands over the network. A program runs on the server, waits for requests and answers them: it sends pages, takes orders and stores data.\n\nThe word “server” can mean the machine or this program. Usually it is clear from the context. When it is not, ask two questions: is the machine switched on, and is the program on it running? The answers can be different, and the diagram below shows how.',
      ),
    },
    {
      id: 'client',
      kind: 'text',
      step: 'explain',
      title: bi('Клиент просит, сервер отвечает', 'The client asks, the server answers'),
      body: bi(
        'Программа, которая обращается к серверу, называется [[orient.client-request|клиентом]], а её просьба — запросом. Ваш браузер тоже клиент: когда вы открываете каталог, он отправляет серверу магазина несколько строк текста, смысл которых сводится к просьбе «дайте, пожалуйста, страницу /catalog». Сервер находит нужные данные, составляет из них страницу и присылает ответ. Ответ начинается с числа, по которому клиент понимает, чем закончилось дело: 200 означает, что всё в порядке, 404 — что такой страницы нет, а 503 — что сервер перегружен.\n\nЗапомните, что разговор всегда начинает клиент. Сервер сам никому не пишет и даже не знает о вашем существовании, пока не придёт ваш запрос.\n\nОдин сервер обслуживает многих клиентов, и отсюда вырастает главная забота тех, кто следит за серверами. Если программа тратит на запрос пять миллисекунд, за секунду она успевает ответить на двести запросов. Пока в секунду приходит пятьдесят запросов, ожидание почти незаметно, меньше двух миллисекунд. Когда их приходит сто девяносто, запросы выстраиваются в очередь, и ожидание растёт гораздо быстрее, чем число покупателей. А если приходит больше двухсот, очередь переполняется, и часть людей получает ответ 503.',
        'A program that sends something to a server is called a [[orient.client-request|client]], and the message it sends is called a request. Your browser is a client. When you open the catalogue, the browser sends the shop’s server a few lines of text that mean “please send me the page /catalog”. The server finds the data, puts the page together and sends an answer. The answer starts with a number that tells the client the result: 200 means everything is fine, 404 means there is no such page, and 503 means the server is too busy.\n\nOne rule is important: the client always speaks first. A server never sends anything on its own. It does not even know about you until your request arrives.\n\nOne server answers many clients, and this is the main problem for the people who run servers. Say the program needs five milliseconds for one request. Then it can answer two hundred requests per second. With fifty requests per second, people wait less than two milliseconds and do not notice it. With one hundred and ninety requests per second, requests start to wait in a queue, and the waiting time grows much faster than the number of shoppers. With more than two hundred requests per second, the queue becomes full, and some people get the answer 503.',
      ),
    },
    {
      id: 'look-intro',
      kind: 'text',
      step: 'look',
      title: bi('Путь запроса от браузера до сервера и обратно', 'The path of a request to the server and back'),
      body: bi(
        'Схема ниже показывает один запрос: вы открываете каталог чайного магазина, и браузер просит у сервера страницу /catalog. Сначала на схеме только ваш браузер. Остальные участники появляются, когда до них доходит запрос: сеть провайдеров, другие покупатели, которые в ту же секунду открывают тот же каталог, и сервер магазина, обведённый пунктиром. На сервере работают три части: очередь, в которой запросы ждут, пока программа освободится, сама программа магазина и каталог с ценами.',
        'The diagram below shows one request. You open the tea shop’s catalogue, and the browser asks the server for /catalog. At first you see only your browser. The other parts appear when the request reaches them: the network of the internet providers, other shoppers who open the catalogue at the same second, and the shop’s server with a dashed border. Inside the server you will see its queue, its program and the catalogue.',
      ),
    },
    { id: 'look', kind: 'explainer', step: 'look', explainer: 'orient.request', howto: bi('Схема листается так же, как в первом уроке. Карточка на линии здесь сначала несёт запрос `GET /catalog`, потом цены из каталога, а в конце ответ «200 OK» со страницей. Под схемой растёт водопад, то есть столбик полосок, похожий на расписание дня: каждому шагу, который занял время, соответствует своя полоска, и чем дольше шаг, тем она длиннее.\n\nКогда пройдёте запрос до конца, откройте «Параметры». Приведите в магазин толпу покупателей, сначала сто девяносто в секунду, потом больше двухсот, и следите за полоской очереди в водопаде. Перенесите сервер за океан и посмотрите, какая полоска выросла теперь, а потом добавьте второй сервер. Напоследок включите по очереди обе поломки в блоке «Сломать», остановленную программу и перерубленный кабель, и сравните, как быстро браузер узнаёт о беде в каждом случае и какое сообщение при этом печатает.', 'Go through the diagram step by step, as in the first lesson. The card on the line first carries the request `GET /catalog`, then the prices from the catalogue, and at the end the answer “200 OK” with the page. Under the diagram you will see a “waterfall”: a list of bars, like a timetable for one day. Every step that takes time has its own bar, and a longer step has a longer bar.\n\nWhen the request has come back, open “Parameters”. Add a crowd of shoppers: first one hundred and ninety per second, then more than two hundred. Watch the queue bar in the waterfall. Then move the server to the other side of the ocean and see which bar grows. Then add a second server. At the end, open “Break it” and turn on the two problems one by one: the stopped program and the cut cable. Compare how fast the browser finds out about each problem and which message it shows.'), caption: bi('Сообщения, которые вы видели при поломках, пригодятся сразу. В заданиях ниже вы сами отправите запрос командой `curl` и увидите ответ сервера таким, каким его получает браузер. А когда нарочно ошибётесь в имени, `curl` напечатает третье сообщение, которого на схеме не было, потому что запрос не дойдёт даже до сети магазина.', 'The error messages from the broken diagram are useful right now. Below you will send a request with `curl` and see the answer exactly as the browser gets it. When you make a typo in the name on purpose, `curl` shows a third message that was not in the diagram: in this case the request is never sent.') },
    {
      id: 'try',
      kind: 'terminal',
      step: 'try',
      machine: 'sim',
      setup: laptop(),
      intro: bi('Перед вами учебный ноутбук. Команда `curl` работает как клиент без окон, то есть отправляет запрос и печатает ответ сервера как есть, текстом.', 'This is the training laptop. `curl` is a client without windows: it sends a request and prints the server’s answer as plain text.'),
      tasks: [
        {
          id: 'page',
          prompt: bi('Попросите у сервера магазина главную страницу командой `curl https://shop.example/`. Браузер нарисовал бы из этого текста страницу с заголовком Catalog.', 'Ask the shop’s server for the main page: `curl https://shop.example/`. A browser would draw a page headed Catalog from this text.'),
          check: { stdout: /<h1>Catalog<\/h1>/ },
          chips: 'curl https://shop.example/',
          docRef: man('curl.1'),
          concepts: ['orient.client-request', 'orient.server'],
          hints: { H1: bi('Напечатайте адрес целиком, вместе с `https://` и косой чертой в конце.', 'The whole address, with `https://` and the slash at the end.') },
        },
        {
          id: 'status',
          prompt: bi('Теперь попросите только начало ответа, без самой страницы, командой `curl -I https://shop.example/`. Найдите число в первой строке. Что сервер сообщил о вашем запросе?', 'Now only the beginning of the answer, without the page: `curl -I https://shop.example/`. Find the number in the first line: what did the server say about the request?'),
          check: { stdout: /HTTP\/1\.1 200 OK/ },
          chips: 'curl -I https://shop.example/',
          docRef: man('curl.1', 'OPTIONS', '-I'),
          concepts: ['orient.client-request'],
          hints: { H1: bi('В `-I` стоит заглавная буква i. Эта опция просит показать только заголовки ответа.', '`-I` is a capital i: “show only the headers of the answer”.') },
        },
        {
          id: 'typo',
          prompt: bi('Ошибитесь нарочно и запросите `https://shop.exmaple/` с опечаткой в имени. Какую ошибку напечатал клиент и почему запрос так и не дошёл до сервера?', 'Make a typo on purpose and request `https://shop.exmaple/`. Which error does the client show, and why does the request never reach the server?'),
          check: { stdout: /Could not resolve host/ },
          chips: 'curl https://shop.exmaple/',
          concepts: ['orient.client-request', 'orient.network'],
          hints: { H1: bi('Клиент сначала ищет адрес по имени. Такого имени нет, а значит, нет и адреса, по которому можно найти сервер.', 'First the client looks for the address that belongs to the name. This name does not exist, so the client cannot find any server.') },
        },
      ],
    },
    {
      id: 'programmer',
      kind: 'callout',
      tone: 'note',
      levels: ['experienced'],
      title: bi('Если вы программист', 'If you are a programmer'),
      body: bi(
        'Пока в очереди есть место, ожидание на схеме считается по простейшей модели с одним обработчиком, которую в теории очередей обозначают M/M/1. Запросы приходят случайно, в среднем λ запросов в секунду, обработчик успевает μ запросов в секунду, и среднее время, которое запрос проводит на сервере вместе с ожиданием, равно 1/(μ − λ). При μ = 200 и λ = 190 это 100 мс, хотя сама обработка занимает 5 мс. Из формулы следует практическое правило: держать загрузку заметно ниже ста процентов и судить о сервере по времени ответа, а не по средней загрузке процессора.\n\nОтказ и тишина различаются и на уровне сетевых сообщений. На остановленную программу система сервера сразу отвечает сбросом соединения (`TCP RST`), и `curl` за один путь туда и обратно печатает ошибку 7, `Connection refused`. Запрос, пропавший в сети, не получает ничего, и `curl` ждёт, пока не истечёт время ожидания, а потом сообщает `timed out`. Если предел задан опцией `--connect-timeout 5`, ожидание займёт пять секунд и `curl` завершится с кодом 28. Вопрос «чем connection refused отличается от timeout» часто задают на первом собеседовании, и ответ на него говорит, где искать: в первом случае на самой машине, во втором на пути к ней.',
        'While the queue has room, the wait in the diagram follows the simplest single-server model, written M/M/1 in queueing theory. Requests arrive at random, λ a second on average, the server manages μ a second, and the mean time a request spends on the server, waiting included, is 1/(μ − λ). With μ = 200 and λ = 190 this is 100 ms, though the processing itself takes 5 ms. A practical rule follows from the formula: keep the load well below one hundred per cent and judge a server by its response time rather than by its average processor load.\n\nA refusal and silence also differ at the level of network messages. For a stopped program the server’s system answers at once with a connection reset (`TCP RST`), and `curl` prints error 7, `Connection refused`, after one trip there and back. A request lost in the network gets nothing, and `curl` waits until the waiting time runs out and then reports `timed out`. If the limit is set with `--connect-timeout 5`, the wait takes five seconds and `curl` exits with code 28. The question “how does connection refused differ from a timeout” often comes up in a first interview, and the answer tells you where to look: on the machine itself in the first case, on the way to it in the second.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверьте себя', 'Check yourself'), items: requestsQuiz.map((q) => q.id) },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'why',
      step: 'review',
      title: bi('Итог', 'Summary'),
      body: bi(
        'Сервером называют и машину, которая без перерыва обслуживает другие компьютеры, и программу на ней, которая отвечает на их запросы. Разговор начинает клиент своим запросом, а сервер отвечает числом и данными. Один сервер обслуживает многих клиентов. Когда загрузка подходит к пределу, ожидание резко растёт, а за пределом начинаются ошибки.',
        'A server is a machine that works for others all the time, together with the program on it that answers requests. The client always speaks first and sends a request, and the server answers with a number and data. One server answers many clients. When the load gets close to the limit, waiting time grows very fast, and above the limit people get errors.',
      ),
    },
  ],
};
