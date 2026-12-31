import { registerFeedbackSnapshot } from '../engine/feedback/data';
// The practical exam runner (10 §6, §7; 01 §13.3). A timed scenario in the
// sandbox, auto-graded by state predicates; only the built-in documentation
// of the allowed sources is open (DL5); the mentor is off. The variant comes
// from a seed (pools of alternative tasks). Two modes: "exam" (word of
// honour: documentation only; closes the block) and "training" (any helpers,
// a full review, does not close the block). At the end: two "explain"
// questions (weight 0, the interview-readiness mark), the result, the path
// through the documentation, and a protocol to download.

import { referenceAnswer } from '../engine/quiz/review';
import { ActiveTimer } from '../core/active-timer';
import { readDraft, writeDraft, clearDraft } from '../core/draft';
import { renderInline } from '../core/markdown';
import { clear, put, downloadFile, h, icon } from '../core/dom';
import { bi, count, fmt, lang, t, UI, type Bi } from '../core/i18n';
import { registry } from '../core/registry';
import { href } from '../core/router';
import { store } from '../core/store';
import type { Exam, ExamTask, Facts, Mounted, RealTask } from '../core/types';
import { openDoc } from '../engine/docs/viewer';
import { examGate, newSeed, pickExplain, retakeSeed, pickTasks, protocol, scoreExam, type ExamProtocol } from '../engine/quiz/exam';
import { mountQuiz } from '../engine/quiz/render';
import { blockCrumbs, conceptLink, emptyState, levelFor, prose, setTitle, type Page } from './common';
import { productById } from '../core/products';
import { isQuizCheck } from './status';
import { mountRealCard, mountRealLab, realHowTo, type RealCardView, type RealGoalNote } from './real/panel';
import { mountLab } from './terminal-section';
import './exam.css';
import { addedLexItems, vocabOfLessons } from '../engine/lang/vocab';
import { LEX_ADD } from '../engine/lang/lexicon';
import { crumbProfession } from './common';
import { loadDraft } from '../engine/trainers/storage';

/** Exams of a block: the one named in Block.exam first, then any other exam whose `block` is this block. */
export function examsOfBlock(blockId: string): Exam[] {
  const b = registry.blocks.get(blockId);
  const all = [...registry.exams.values()].filter((e) => e.block === blockId || e.id === b?.exam);
  return all.sort((a, c) => Number(c.id === b?.exam) - Number(a.id === b?.exam) || a.id.localeCompare(c.id));
}

/** The honesty note of an exam; `unit` is what a passed exam closes: the block of a profession or the whole course. */
export const honesty = (unit: Bi = bi('блок', 'the block')) => bi(
  `Мы не следим за вами и не проверяем, открыта ли у вас другая вкладка. Экзамен проверяет состояние системы, а не текст: сервис либо отвечает, либо нет. Встроенный наставник здесь выключен, открыта только официальная документация, как на настоящей работе. Выберите режим честно. «Экзамен» — вы работаете только с документацией; так вы узнаете, где вы на самом деле, и закроете ${unit.ru}. «Тренировка» — с любыми помощниками; вы получите полный разбор, но ${unit.ru} не закроется. Если нейросеть сделает задание за вас, вы получите зелёную галочку и не получите умения, а на собеседовании вас попросят сделать то же самое при всех. Оба режима нормальные: тренировка ничем не наказывается.`,
  `We do not watch you and do not check whether another tab is open. The exam checks the state of the system, not text: the service either answers or it does not. The built-in mentor is off here and only the official documentation is open, as at a real job. Choose the mode honestly. “Exam”: you work with the documentation only; this shows where you really are and closes ${unit.en}. “Training”: any helpers you like; you get a full review, but ${unit.en} does not close. If an AI does the task for you, you get a green tick and no skill, and at the interview you will be asked to do the same thing in front of people. Both modes are normal: training is never penalised.`,
);
export const HONESTY = honesty();

/** The free answer in a check: written without help, graded afterwards by the learner's AI or by the learner, at most half of it then. */
export const CHECK_WRITE_NOTE = bi(
  'Свободный ответ и в режиме «Экзамен» вы пишете сами. Готовый текст можно отдать своей нейросети: она не помогает писать, а только оценивает текст по рубрике, и с её оценкой задание может принести полный балл. Если нейросети нет, оцените текст сами по той же рубрике; тогда задание принесёт не больше половины своих баллов, потому что собственные ошибки трудно заметить.',
  'In “Exam” mode you still write the free answer on your own. You may then give the finished text to your AI: it does not help you write, it only grades the text on the rubric, and with its grade the task can earn full points. Without an AI, grade the text yourself on the same rubric; the task then earns at most half its points, because your own mistakes are hard to see.',
);

export const CHECK_HONESTY = bi(
  'Мы не следим за вами и не проверяем, открыта ли у вас другая вкладка. Проверка показывает, что вы умеете без подсказок. Выберите режим честно. В режиме «Экзамен» вы отвечаете сами, без словаря, переводчика и нейросетей: так вы узнаете свой настоящий уровень, а сданная проверка засчитает уроки модуля. В режиме «Тренировка» можно пользоваться чем угодно, и после каждого ответа вы увидите разбор, но тренировочная попытка в курс не засчитывается. Оба режима допустимы, и за тренировку баллы не снимаются.',
  'We do not watch you and do not check whether another tab is open. The check shows what you can do without help. Choose the mode honestly. In “Exam” mode you answer on your own, without a dictionary, a translator or AI: this shows your real level, and if you pass, the lessons of the module count as done. In “Training” mode you may use anything and see a review after each answer, but a training attempt does not count towards the course. Both modes are fine: training is never penalised.',
);

const E = {
  exam: bi('Экзамен', 'Exam'),
  training: bi('Тренировка', 'Training'),
  docs: bi('Документация', 'Documentation'),
  allowed: bi('Открыта документация', 'Documentation open'),
  minutes: bi('мин', 'min'),
  soft: bi('Мягкий таймер: время пишется в протокол, но не обрывает экзамен.', 'Soft timer: your time is recorded with your results, but the exam does not stop when it runs out.'),
  softCheck: bi('Таймер мягкий: время записывается в результаты, но проверку не прерывает.', 'Soft timer: your time is recorded with your results, but the check does not stop when it runs out.'),
  hard: bi('Жёсткий таймер: когда время выйдет, работа сдаётся сама.', 'Hard timer: when time is up the work is submitted automatically.'),
  clockWaits: bi('Время пойдёт, когда платформа будет готова', 'The clock starts when the platform is ready'),
  tasksWait: bi('Пока платформа готовится, задания и вопросы закрыты: они откроются, когда платформа будет готова, и в ту же минуту пойдут часы экзамена.', 'While the platform is being prepared, the tasks and questions are closed: they open when the platform is ready, and the exam clock starts at the same moment.'),
  pass: bi('Зачёт: {p}\u00a0% и все критические задачи.', 'Pass mark: {p}% and every critical task.'),
  passOnly: bi('Зачёт: {p}\u00a0%.', 'Pass mark: {p}%.'),
  critical: bi('критическая: без неё экзамен не сдан', 'critical: the exam fails without it'),
  beyond: bi('вне курса', 'beyond the course'),
  pts: bi('балл.', 'pts'),
  earned: bi('{n} из {of}', '{n} of {of}'),
  yourText: bi('Ваш текст', 'Your text'),
  gate: bi('Пересдача новым вариантом откроется {d}. Тренировка открыта всегда.', 'You can retake it with a new set of tasks on {d}. Training is always open.'),
  passedBefore: bi('Экзамен уже сдан. Можно пройти его ещё раз новым вариантом.', 'You have already passed this exam. You can take it again with a new set of tasks.'),
  passedBeforeCheck: bi('Проверка уже сдана. Её можно пройти ещё раз с новыми вопросами.', 'You have already passed this check. You can take it again with new questions.'),
  gateCheck: bi('Пересдать проверку с новыми вопросами можно будет {d}. Тренировка открыта всегда.', 'You can retake the check with new questions on {d}. Training is always open.'),
  submit: bi('Сдать практику', 'Submit the practical part'),
  explainH: bi('Два вопроса, как на собеседовании', 'Two questions, as at an interview'),
  explainNext: bi('Когда вы нажмёте «Сдать практику», экзамен задаст ещё {n} «объясните»: ответьте на них своими словами и сравните ответ с эталоном. Баллов эти вопросы не приносят.', 'When you press “Submit the practical part”, the exam asks {n} of the “explain” kind: answer them in your own words and compare the answer with the reference. These questions earn no points.'),
  explainLede: bi('Ответьте своими словами, затем отметьте, какие ключевые пункты вы действительно назвали. Пункт засчитывается, если вы передали его суть, а точные названия и порядок не важны. В балл экзамена это не входит: если в каждом ответе вы назвали не меньше трёх четвертей пунктов, протокол получает отметку «готовность к собеседованию».', 'Answer in your own words, then tick the key points you really covered. A point counts if you got its substance across; exact names and order do not matter. This does not count towards the exam score: if each answer covers at least three quarters of its points, the report gets the interview-readiness mark.'),
  points: bi('Ключевые пункты', 'Key points'),
  finish: bi('Завершить', 'Finish'),
  passed: bi('Экзамен сдан', 'Exam passed'),
  failed: bi('Экзамен пока не сдан', 'Exam not passed yet'),
  trainingDone: bi('Тренировка завершена', 'Training finished'),
  threshold: bi('порог', 'pass mark'),
  notCritical: bi('не все критические задачи', 'not every critical task'),
  notRequired: bi('свободный ответ не засчитан, а без него проверка не сдаётся', 'the free answer did not count, and the check cannot be passed without it'),
  ready: bi('Готовность к собеседованию по блоку: отмечена.', 'Interview readiness for the block: marked.'),
  notReady: bi('Готовность к собеседованию: пока нет — назовите больше ключевых пунктов.', 'Interview readiness: not yet — cover more of the key points.'),
  trail: bi('Где вы искали', 'Where you looked'),
  noTrail: bi('Документацию во время экзамена вы не открывали.', 'No documentation was opened during the exam.'),
  gaps: bi('Перед пересдачей повторите', 'Before the retake, review'),
  toReview: bi('Серия повторения на 15 минут', 'A 15-minute review series'),
  protocol: bi('Скачать протокол', 'Download the record'),
  results: bi('Скачать результаты', 'Download your results'),
  print: bi('Печать', 'Print'),
  notCert: bi('Протокол — не сертификат: работодателю нужен репозиторий, который можно открыть, и человек, который его объяснит.', 'This record is not a certificate: an employer needs a repository to open and a person who can explain it.'),
  time: bi('время', 'time'),
  over: bi('сверх нормы', 'over the time limit'),
  task: bi('Задача', 'Task'),
  question: bi('Задание', 'Question'),
  story: bi('Ситуация', 'The situation'),
  back: bi('К блоку', 'Back to the block'),
  backCourse: bi('К курсу', 'Back to the course'),
  backProfession: bi('К профессии', 'Back to the profession'),
  submitCheck: bi('Завершить проверку', 'Finish the check'),
  listenHow: bi('Это вопрос на слух. Нажмите ▶ и послушайте запись, а потом ответьте на вопрос под ней. Текста записи на экране нет, а прослушать её можно всего {n}, поэтому слушайте внимательно с первого раза; ставить запись на паузу можно сколько угодно.', 'This is a listening question. Press ▶ and listen, then answer the question below. The recording has no text on screen, and you can play it {n} at most, so listen carefully the first time; you can pause as often as you like.'),
  checkPassed: bi('Проверка сдана', 'Check passed'),
  checkFailed: bi('Проверка пока не сдана', 'Check not passed yet'),
  wordsAdded: bi('Слова и фразовые глаголы модуля добавлены в ваш словарь: они будут возвращаться на странице «Повторение».', 'The words and phrasal verbs of the module are now in your word list: they will come back on the Review page.'),
  resumeHint: bi('У вас есть начатая попытка, записано ответов: {n}. Нажмите «Экзамен», чтобы продолжить её с того же места.', 'You have a started attempt with {n} answers saved. Press “Exam” to continue it where you left off.'),
  credited: bi('Уроки этого модуля засчитаны: на странице курса у них стоит отметка «засчитан проверкой модуля».', 'The lessons of this module now count as done: the course page marks them as credited by the module check.'),
  requiredOpen: bi('Свободный ответ пока не засчитан, а без него проверку не завершить. Допишите текст, нажмите «Проверить текст», а затем получите оценку по рубрике от своей нейросети или оцените текст сами. После этого снова нажмите «Завершить проверку».', 'The free answer does not count yet, and the check cannot be finished without it. Finish the text, press “Check the text” and get it graded on the rubric, by your AI or by yourself. Then press “Finish the check” again.'),
  again: bi('Пройти проверку ещё раз', 'Take the check again'),
  toIntro: bi('К описанию экзамена', 'To the exam description'),
  checked: bi('Что проверялось', 'What was checked'),
  goalOk: bi('выполнено', 'done'),
  goalMissed: bi('не выполнено', 'not done'),
  goalNoFacts: bi('Платформа не прислала фактов для этой проверки до конца попытки.', 'The platform sent no facts for this check before the attempt ended.'),
  goalNotReached: bi('К моменту сдачи платформа не пришла в это состояние.', 'By the time you submitted, the platform had not reached this state.'),
  solution: bi('Как решают эту задачу', 'How this task is solved'),
  shownAgain: bi('Это итог вашей последней попытки.', 'This is the result of your last attempt.'),
};

/** The result of the last finished attempt of a check, kept so that a reload shows it again instead of asking for the mode. */
interface LastResult { mode: 'exam' | 'training'; seed: string; started: string; finished: string; results: [string, number][]; answers: [string, unknown][]; explain: ExamProtocol['explain']; wordsAdded?: number; goals?: [string, RealGoalNote[]][] }

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString(lang() === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

function taskTitle(x: ExamTask): string {
  return t(x.kind === 'quiz' ? x.item.prompt : x.kind === 'task' ? x.task.prompt : x.kind === 'write' ? x.write.brief : x.real.prompt);
}

function taskConcepts(x: ExamTask): string[] {
  return (x.kind === 'quiz' ? x.item.concepts : x.kind === 'task' ? x.task.concepts : x.kind === 'write' ? x.write.concepts : x.real.concepts) ?? [];
}

/** The in-tab lab of an exam (Exam.inTab): the widget reports facts of its machines, the real cards judge them. */
function mountTabLab(exam: Exam, onFacts: (m: Record<string, Facts>) => void, tasks: string[] = [], onReady?: () => void): { el: HTMLElement; mounted: Mounted; reportsReady: boolean } | null {
  const inTab = exam.inTab;
  const w = inTab ? registry.widgets.get(inTab.widget) : undefined;
  if (!inTab || !w) return null;
  const el = h('div.widget-host.ex2-tablab');
  let feedbackFacts: unknown = null;
  const unregisterFeedback = registerFeedbackSnapshot(el, () => ({ facts: feedbackFacts }));
  // The props go to the widget as the exam wrote them: the drawn task ids travel in ctx.examTasks, because
  // a lab's own `tasks` prop holds goals with checks, and replacing it with ids broke every in-tab lab (learner reports of 29.12.2026).
  const mounted = w.mount(el, inTab.props ?? {}, { exam: true, examTasks: tasks, level: 'experienced', complete() {}, record: (e) => store.record(e), openDoc: (r) => openDoc(r, { mode: 'exam', allowed: exam.allowedDocs, via: 'exam' }), reportFacts: facts => { feedbackFacts = facts; onFacts(facts); }, ready: () => onReady?.() });
  return { el, mounted: { ...mounted, dispose() { unregisterFeedback(); mounted.dispose(); } }, reportsReady: !!w.reportsReady };
}

/** What a real task that did not fully count checked: every goal with its state and, for a missed one, why; then the reference solution. */
function realReview(task: RealTask, notes: RealGoalNote[] | undefined): HTMLElement | null {
  const goals = task.goals ?? [];
  if (!goals.length && !task.solution) return null;
  const byId = new Map((notes ?? []).map((n) => [n.id, n]));
  return h(
    'div.assessment-reference.ex2-real-review',
    {},
    goals.length ? h('strong', {}, t(E.checked)) : null,
    goals.length
      ? h('ul.ex2-goals', {}, ...goals.map((g) => {
          const n = byId.get(g.id);
          const held = !!n?.held;
          const why = held ? null : n?.say ? t(n.say) : t(!n || n.waiting ? E.goalNoFacts : E.goalNotReached);
          return h('li', { class: held ? 'ok' : 'miss' }, h('span.st-icon', { 'aria-hidden': 'true' }, held ? '✓' : '⨯'), h('span.sr-only', {}, `${t(held ? E.goalOk : E.goalMissed)}: `), ...renderInline(t(g.label)), why ? h('span.why', {}, ' ', ...renderInline(why)) : null);
        }))
      : null,
    task.solution ? h('strong', {}, t(E.solution)) : null,
    task.solution ? prose(task.solution) : null,
  );
}

export function examPage(id: string): Page {
  const exam = registry.exams.get(id);
  if (!exam) return { el: emptyState(UI.notFound, undefined, { label: UI.backHome, href: href({ name: 'home' }) }) };
  setTitle(t(exam.title));
  const block = registry.blocks.get(exam.block);
  const root = h('div.exam.ex2');
  const mounts: Mounted[] = [];
  const disposeAll = () => mounts.splice(0).forEach((m) => m.dispose());
  const product = productById(exam.block);
  const check = isQuizCheck(exam);
  const crumbs = () => product ? blockCrumbs(exam.block) : h('nav.crumbs', {}, crumbProfession(), block ? [' › ', h('a', { href: href({ name: 'block', id: block.id }) }, t(block.title))] : null);
  const backHref = product?.kind === 'course' ? href({ name: 'course', id: exam.block }) : product?.kind === 'profession' ? href({ name: 'profession', id: exam.block }) : block ? href({ name: 'block', id: block.id }) : null;

  const intro = () => {
    disposeAll();
    clear(root);
    const gate = examGate(store.state.exams[exam.id] ?? [], new Date(), exam.retakeHours, exam.tasks.some((x) => x.required));
    const sample = pickTasks(exam, 'preview');
    const critical = sample.filter((x) => x.critical).length;
    put(root, 
      crumbs(),
      h('h1', {}, t(exam.title)),
      prose(exam.intro),
      exam.story ? h('aside.ex2-story', {}, h('h2', {}, t(E.story)), prose(exam.story)) : null,
      h(
        'ul.ex2-facts',
        {},
        exam.minutes ? h('li', {}, icon('bolt'), ' ', `${exam.minutes}\u00a0${t(E.minutes)}. `, t(exam.hardTimer ? E.hard : check ? E.softCheck : E.soft)) : null,
        h('li', {}, icon('check'), ' ', t(fmt(critical ? E.pass : E.passOnly, { p: Math.round(exam.pass * 100) })), critical ? ` ${count(critical, ['критическая задача', 'критические задачи', 'критических задач'], ['critical task', 'critical tasks'])}.` : ''),
        exam.allowedDocs.length ? h('li', {}, icon('doc'), ' ', `${t(E.allowed)}: `, exam.allowedDocs.join(', ')) : null,
      ),
      h('blockquote.ex2-honesty', {}, t(check ? CHECK_HONESTY : product?.kind === 'course' ? honesty(bi('курс', 'the course')) : HONESTY)),
      check && exam.tasks.some((x) => x.kind === 'write') ? h('p.ex2-honesty-write', {}, t(CHECK_WRITE_NOTE)) : null,
      // A started attempt waits behind the same button: say so, and how much is already saved.
      (() => {
        const saved = readDraft<{ answers?: [string, unknown][] }>(`exam/${exam.id}/exam`);
        if (!check || !saved) return null;
        return h('p.small.ex2-resume', { role: 'status' }, t(fmt(E.resumeHint, { n: saved.answers?.length ?? 0 })));
      })(),
      gate.passed ? h('p.small', {}, t(check ? E.passedBeforeCheck : E.passedBefore)) : null,
      !gate.allowed && gate.opensAt ? h('p.small.muted', {}, t(fmt(check ? E.gateCheck : E.gate, { d: fmtDate(gate.opensAt) }))) : null,
      h(
        'div.row',
        {},
        h('button.btn.primary', { type: 'button', disabled: !gate.allowed, onclick: () => run('exam') }, t(E.exam)),
        h('button.btn.ghost', { type: 'button', onclick: () => run('training') }, t(E.training)),
      ),
    );
  };

  // The answers of the attempt, kept for the result page, which shows the learner's own wrong choices.
  let lastAnswers = new Map<string, unknown>();
  let lastGoals = new Map<string, RealGoalNote[]>();
  const run = (mode: 'exam' | 'training') => {
    disposeAll();
    clear(root);
    // A new attempt replaces the result kept from the last one.
    clearDraft(`exam/${exam.id}/last`);
    const key = `exam/${exam.id}/${mode}`;
    const draft = readDraft<{ seed: string; started: string; results: [string, number][]; answers?: [string, unknown][]; elapsedMs?: number; plays?: [string, number][]; waitedMs?: number; goals?: [string, RealGoalNote[]][] }>(key);
    const seed = draft?.seed ?? (mode === 'exam' ? retakeSeed(exam, store.state.exams[exam.id] ?? []) : newSeed());
    const tasks = pickTasks(exam, seed);
    const started = draft ? new Date(draft.started) : new Date();
    const results = new Map<string, number>(draft?.results ?? tasks.map((x) => [x.id, 0]));
    const canPause = exam.id === 'final.exam.oncall';
    const activeTimer = new ActiveTimer(draft?.elapsedMs ?? (draft ? Date.now() - started.getTime() : 0));
    // Listens used by the listening questions: kept with the attempt, so a reload does not give them back.
    const plays = new Map<string, number>(draft?.plays ?? []);
    // What the learner answered, by task: a quiz keeps its answer so that a reload shows it again; a free answer is marked once it is graded.
    const answers = new Map<string, unknown>(draft?.answers ?? []);
    lastAnswers = answers;
    // The state of each goal of the real tasks, kept so that the result says what did not hold (p35 №12).
    const goals = new Map<string, RealGoalNote[]>(draft?.goals ?? []);
    lastGoals = goals;
    // An in-tab platform boots and prepares the drawn tasks before the learner can work, which took minutes in
    // the C2 exam (review round 29.12.2026, СЕР-2/4): the clock does not count that time, on the first load and
    // on every reload of a saved attempt, once the widget says it reports readiness (WidgetReg.reportsReady).
    let waitedMs = draft?.waitedMs ?? 0;
    let waitingSince: number | null = exam.inTab ? Date.now() : null;
    const waiting = () => (waitingSince === null ? 0 : Date.now() - waitingSince);
    const save = () => writeDraft(key, { seed, started: started.toISOString(), results: [...results], answers: [...answers], ...(canPause ? { elapsedMs: activeTimer.elapsed() } : {}), ...(plays.size ? { plays: [...plays] } : {}), ...(goals.size ? { goals: [...goals] } : {}), ...(waitedMs || waitingSince !== null ? { waitedMs: waitedMs + waiting() } : {}) });
    const setResult = (id: string, score: number) => { results.set(id, score); save(); };
    save();
    let submitted = false;
    const timer = h('span.exam-timer', { 'aria-live': 'off' });
    const tick = () => {
      if (waitingSince !== null) {
        timer.textContent = t(E.clockWaits);
        timer.classList.remove('over');
        return;
      }
      const elapsed = Math.max(0, (canPause ? activeTimer.elapsed() : Date.now() - started.getTime()) - waitedMs) / 60000;
      if (canPause) save();
      if (!exam.minutes) {
        timer.textContent = `${Math.floor(elapsed)} ${t(E.minutes)}`;
        return;
      }
      if (exam.hardTimer) {
        const left = Math.max(0, exam.minutes - elapsed);
        timer.textContent = `${Math.floor(left)}:${String(Math.floor((left % 1) * 60)).padStart(2, '0')}`;
        timer.classList.toggle('over', left <= 10);
        if (left <= 0 && !submitted) submit(true);
      } else {
        timer.textContent = `${Math.floor(elapsed)} / ${exam.minutes}\u00a0${t(E.minutes)}`;
        // The timer keeps its colour until the last ten minutes (10 §6.6).
        timer.classList.toggle('over', exam.minutes - elapsed <= 10);
      }
    };
    const iv = window.setInterval(tick, 1000);
    mounts.push({ dispose: () => clearInterval(iv) });
    const docsBtn = check ? null : h('button.btn.ghost.small', { type: 'button', onclick: () => openDoc({}, { mode: 'exam', allowed: exam.allowedDocs, via: 'exam' }) }, icon('doc'), t(E.docs));
    const list = h('ol.exam-tasks.ex2-tasks');
    const realCards: RealCardView[] = [];
    // With an in-tab lab the machines report their facts themselves: no paste panel.
    const lab = exam.real && !exam.inTab ? mountRealLab({ ...exam, real: exam.real }, seed, (m) => realCards.forEach((c) => c.update(m))) : null;
    if (lab) mounts.push(lab);
    // While the platform is prepared the clock stands, so the tasks and questions wait as well: answers saved
    // during the preparation were time the clock did not count (persona round 29.12.2026, p35 №20, p36 №21).
    const waitNote = h('p.small.ex2-wait', { role: 'status' }, t(E.tasksWait));
    // The submit button is built after the cards; a widget that reports ready while mounting comes before it.
    let built = false;
    const lockTasks = () => {
      if (!built) return;
      const w = waitingSince !== null;
      list.toggleAttribute('inert', w);
      list.setAttribute('aria-busy', String(w));
      waitNote.hidden = !w;
      (submitBtn as HTMLButtonElement).disabled = w;
    };
    const platformReady = () => {
      if (waitingSince === null) return;
      waitedMs += waiting();
      waitingSince = null;
      save();
      tick();
      lockTasks();
    };
    const tabLab = mountTabLab(exam, (m) => realCards.forEach((c) => c.update(m)), tasks.map((x) => x.id), platformReady);
    if (tabLab) mounts.push(tabLab.mounted);
    // A listening question: a recording without a transcript above the question, with a limited number of plays.
    const mountListen = (host: HTMLElement, id: string, l: import('../core/types').ExamListen) => {
      const slot = h('div.ex2-listen');
      host.append(h('p.task-guide.ex2-listen-how', {}, t(fmt(E.listenHow, { n: count(l.plays, ['раз', 'раза', 'раз'], ['time', 'times']) }))), slot);
      let player: Mounted | null = null;
      let gone = false;
      void import('../engine/audio/player').then(({ mountPlayer }) => {
        if (gone) return;
        player = mountPlayer(slot, { course: l.course, clip: l.clip, transcript: 'none', compact: true, maxPlays: l.plays, usedPlays: plays.get(id) ?? 0, onCount: (n) => { plays.set(id, n); save(); } });
      });
      mounts.push({ dispose: () => { gone = true; player?.dispose(); } });
    };
    // The terminal tasks share one explanation, above the first of them.
    const firstLab = tasks.findIndex((x) => x.kind !== 'quiz' && x.kind !== 'real');
    tasks.forEach((task, i) => {
      const host = h('div');
      const tags = [count(task.weight, ['балл', 'балла', 'баллов'], ['point', 'points']), task.critical ? t(E.critical) : '', task.beyond ? t(E.beyond) : ''].filter(Boolean).join(' · ');
      list.append(h('li.ex2-card', { 'data-feedback-id': task.id, 'data-critical': task.critical ? 'true' : undefined }, h('p.ex2-card-head', {}, h('span', {}, `${t(check ? E.question : E.task)}\u00a0${i + 1}`), h('span.muted', {}, tags)), host));
      if (task.kind === 'quiz') {
        if (task.listen) mountListen(host, task.id, task.listen);
        // The quiz clears its own root, so it gets one under the recording.
        const quizHost = h('div');
        host.append(quizHost);
        mounts.push(mountQuiz(quizHost, task.item, { context: 'exam', feedback: mode === 'training', md: (b) => prose(b), saved: answers.get(task.id), onAnswered: (g, _first, a) => { answers.set(task.id, a); setResult(task.id, g.correct ? 1 : g.score); } }));
        // A quiz check explains how to answer once, above the first question, not under each of them.
        if (check && i > 0) quizHost.querySelector<HTMLElement>('.task-guide')?.setAttribute('hidden', '');
      }
      else if (task.kind === 'write') {
        // A free answer: the engine checks it, the learner's AI (or the learner, on the rubric) grades it.
        const write = task.write;
        const slot = h('div');
        host.append(slot);
        let mounted: Mounted | null = null;
        let gone = false;
        void import('../engine/lang/write').then(({ mountWriting }) => {
          if (gone) return;
          mounted = mountWriting(slot, write as unknown as import('../engine/lang/write').WriteTask, { draftKey: `exam/${exam.id}/${seed}/${task.id}`, exam: mode === 'exam', onScore: (sc) => { if (sc === null) { results.delete(task.id); answers.delete(task.id); save(); } else { answers.set(task.id, true); setResult(task.id, sc); } } });
        });
        mounts.push({ dispose: () => { gone = true; mounted?.dispose(); } });
      }
      else if (task.kind === 'real') {
        const card = mountRealCard(task.real, { feedback: mode === 'training', onScore: (sc) => setResult(task.id, sc), onGoals: (notes) => { if (JSON.stringify(goals.get(task.id)) !== JSON.stringify(notes)) { goals.set(task.id, notes); save(); } }, where: exam.inTab ? 'tab' : 'own', machines: () => lab?.el ?? tabLab?.el ?? null, howAbove: true });
        realCards.push(card);
        put(host, prose(task.real.prompt), card.el);
      } else
        mounts.push(
          mountLab(host, {
            key: `exam/${exam.id}/${seed}/${task.id}`,
            setup: task.setup,
            tasks: [task.task],
            level: levelFor(exam.block),
            block: exam.block,
            index: 0,
            count: 1,
            exam: mode === 'exam',
            guide: i === firstLab,
            onTaskPass: () => setResult(task.id, 1),
          }),
        );
    });
    const submitBtn = h('button.btn.primary', { type: 'button', onclick: () => submit() }, t(check ? E.submitCheck : E.submit));
    built = true;
    lockTasks();
    // A widget that never says it is ready (or no widget) starts the clock at once, as before.
    if (!tabLab?.reportsReady) platformReady();
    // The explain questions come only after the practice is submitted: say so where the learner looks for them.
    const explainCount = check ? 0 : pickExplain(exam, seed).length;
    const explainNote = explainCount ? h('p.small.ex2-explain-next', {}, t(fmt(E.explainNext, { n: count(explainCount, ['вопрос', 'вопроса', 'вопросов'], ['question', 'questions']) }))) : null;
    let warned = false;
    const submit = (force = false) => {
      if (submitted) return;
      // A check finished with questions left unanswered: say so once before it is graded.
      // Results start at 0 for every task, so an answer is known by the answers map, not by a result.
      const open = check ? tasks.filter((x) => (x.kind === 'quiz' || x.kind === 'write') && !answers.has(x.id)).length : 0;
      // A required task that earned nothing (the free answer of a module check) keeps the attempt open in "Exam" mode:
      // finishing without it would only lock the retake for a day (review rounds of modules 6 and 7, 24.12.2026).
      const requiredOpen = check && mode === 'exam' && !force ? tasks.filter((x) => x.required && (results.get(x.id) ?? 0) <= 0) : [];
      if (requiredOpen.length) {
        root.querySelector('.ex2-required')?.remove();
        submitBtn.before(h('p.small.ex2-required', { role: 'alert' }, t(E.requiredOpen)));
        list.querySelector<HTMLElement>(`[data-feedback-id="${CSS.escape(requiredOpen[0].id)}"]`)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
        return;
      }
      if (open && !warned && !force) {
        warned = true;
        submitBtn.before(h('p.small.ex2-open', { role: 'status' }, t(fmt(bi('Без ответа осталось вопросов: {n}. Они будут засчитаны как неверные. Чтобы всё равно завершить проверку, нажмите кнопку ещё раз.', 'Questions without an answer: {n}. They count as wrong. To finish the check anyway, press the button again.'), { n: open }))));
        return;
      }
      submitted = true;
      disposeAll();
      // The protocol counts the attempt from the moment the clock started, without the platform's preparation.
      explainStep(mode, seed, tasks, results, new Date(started.getTime() + waitedMs + waiting()));
    };
    const pauseBtn = canPause ? h('button.btn', { type: 'button', onclick: () => {
      activeTimer.toggle();
      save();
      for (const child of [...root.children]) if (!child.classList.contains('exam-head') && !child.classList.contains('exam-pause-note')) (child as HTMLElement).inert = activeTimer.paused;
      pauseBtn!.textContent = t(activeTimer.paused ? bi('Продолжить попытку', 'Resume attempt') : bi('Приостановить попытку', 'Pause attempt'));
    } }, t(bi('Приостановить попытку', 'Pause attempt'))) : null;
    put(root, h('header.exam-head', {}, h('h1', {}, t(exam.title)), h('span.badge', {}, t(mode === 'exam' ? E.exam : E.training)), timer, docsBtn, pauseBtn), canPause ? h('p.exam-pause-note', {}, t(bi('На выполнение отведено 60 минут активной работы: попытку можно приостановить и продолжить позже, а задания во время паузы недоступны.', 'You have 60 minutes of active work: pause and resume later; tasks are unavailable while paused.'))) : null, draft ? h('p.exam-resumed', { role: 'status' }, t(bi('Вы продолжаете сохранённую попытку: выполненные задания восстановлены.', 'You are continuing a saved attempt: completed tasks have been restored.'))) : null, exam.story ? h('details.ex2-story-mini', {}, h('summary', {}, t(E.story)), prose(exam.story)) : null, lab?.el ?? null, tabLab?.el ?? null, tasks.some((x) => x.kind === 'real') ? realHowTo(exam.inTab ? 'tab' : 'own', exam.inTab?.how) : null, waitNote, list, explainNote, submitBtn);
  };

  const explainStep = (mode: 'exam' | 'training', seed: string, tasks: ExamTask[], results: Map<string, number>, started: Date) => {
    const finished = new Date();
    const qs = pickExplain(exam, seed);
    if (!qs.length) return result(mode, seed, tasks, results, started, finished, []);
    clear(root);
    const covered = new Map<string, Set<number>>(qs.map((q) => [q.id, new Set()]));
    put(root, 
      h('h1', {}, t(E.explainH)),
      h('p.lede', {}, t(E.explainLede)),
      ...qs.map((q) =>
        h(
          'section.ex2-explain',
          {},
          prose(q.prompt),
          // How many points the reference holds, so the learner knows how full an answer is expected (persona round 24.12.2026).
          h('p.small.muted.ex2-expect', {}, t(fmt(bi('В эталонном ответе {n}.', 'The reference answer has {n}.'), { n: count(q.keyPoints.length, ['ключевой пункт', 'ключевых пункта', 'ключевых пунктов'], ['key point', 'key points']) }))),
          h('textarea.ex2-answer', { rows: 5, 'aria-label': t(q.prompt) }),
          h('button.btn.ghost', { type: 'button', onclick: (e: Event) => { const button = e.currentTarget as HTMLElement; (button.nextElementSibling as HTMLElement).hidden = false; button.remove(); } }, t(bi('Сравнить с эталоном', 'Compare with the reference'))),
          h(
            'fieldset.ex2-points',
            { hidden: true },
            h('legend', {}, t(E.points)),
            ...q.keyPoints.map((kp, i) => {
              const box = h('input', { type: 'checkbox' }) as HTMLInputElement;
              box.addEventListener('change', () => (box.checked ? covered.get(q.id)!.add(i) : covered.get(q.id)!.delete(i)));
              return h('label.ex2-point', {}, box, h('span', {}, ...renderInline(t(kp))));
            }),
          ),
        ),
      ),
      h('button.btn.primary', { type: 'button', onclick: () => result(mode, seed, tasks, results, started, finished, qs.map((q) => ({ id: q.id, covered: covered.get(q.id)!.size, of: q.keyPoints.length }))) }, t(E.finish)),
    );
  };

  const result = (mode: 'exam' | 'training', seed: string, tasks: ExamTask[], results: Map<string, number>, started: Date, finished: Date, explain: ExamProtocol['explain'], replay?: LastResult) => {
    clearDraft(`exam/${exam.id}/${mode}`);
    const s = scoreExam(exam, tasks, results);
    // A replay after a reload shows the kept result again; it records nothing and adds no words.
    if (!replay) store.record({ kind: 'exam.result', exam: exam.id, mode, score: s.score, passed: mode === 'exam' && s.passed, seed, ...(s.requiredFailed.length ? {} : { complete: true }) });
    // A passed module check credits its lessons, so the words of those lessons go into the dictionary as if the lessons were opened.
    let wordsAdded = replay?.wordsAdded ?? 0;
    if (!replay && check && mode === 'exam' && s.passed) {
      const mod = registry.blocks.get(exam.block)?.modules?.find((m) => m.exam === exam.id);
      const added = addedLexItems();
      const lessons = (mod?.lessons ?? []).map((id) => registry.lessons.get(id)).filter((l): l is NonNullable<typeof l> => !!l);
      for (const items of vocabOfLessons(lessons).values())
        for (const it of items) if (!added.has(it.id)) { store.record({ kind: LEX_ADD, item: it.id, source: exam.id }); wordsAdded++; }
    }
    // The result is kept for every exam, so a reload or the page in the other language shows the same protocol
    // (p36 №24: the English page of a passed Russian exam showed only the intro).
    if (!replay) writeDraft(`exam/${exam.id}/last`, { mode, seed, started: started.toISOString(), finished: finished.toISOString(), results: [...results], answers: [...lastAnswers], explain, ...(wordsAdded ? { wordsAdded } : {}), ...(lastGoals.size ? { goals: [...lastGoals] } : {}) } satisfies LastResult);
    const minutes = Math.max(1, Math.round((finished.getTime() - started.getTime()) / 60000));
    const docOpens = store.state.docTrail.filter((d) => d.at >= started.toISOString() && d.at <= finished.toISOString());
    const proto = protocol({
      exam: exam.id,
      title: t(exam.title),
      seed,
      mode,
      started: started.toISOString(),
      finished: finished.toISOString(),
      minutes,
      overTime: !!exam.minutes && minutes > exam.minutes,
      score: s.score,
      passed: mode === 'exam' && s.passed,
      checks: tasks.map((x) => ({ id: x.id, title: taskTitle(x), weight: x.weight, critical: !!x.critical, beyond: !!x.beyond, result: results.get(x.id) ?? 0, ...(x.kind === 'real' && lastGoals.has(x.id) ? { goals: lastGoals.get(x.id)!.map((g) => ({ id: g.id, held: g.held })) } : {}) })),
      docOpens,
      explain,
      env: exam.inTab ? 'tab' : exam.real ? 'vm' : 'sim',
    });
    const gaps = [...new Set(tasks.filter((x) => (results.get(x.id) ?? 0) < 1).flatMap(taskConcepts))];
    clear(root);
    // The result opens at its title and score, not where the last question was.
    requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    put(root, 
      crumbs(),
      replay ? h('p.small.muted.ex2-replay', { role: 'status' }, t(E.shownAgain)) : null,
      h('h1', {}, t(mode === 'training' ? E.trainingDone : s.passed ? (check ? E.checkPassed : E.passed) : (check ? E.checkFailed : E.failed))),
      h(
        'p.lede.ex2-score',
        {},
        lang() === 'ru' ? `${Math.round(s.score * 100)}\u00a0% · ${t(E.threshold)} ${Math.round(exam.pass * 100)}\u00a0%` : `${Math.round(s.score * 100)}% · ${t(E.threshold)} ${Math.round(exam.pass * 100)}%`,
        s.criticalOk ? '' : ` · ${t(E.notCritical)}`,
        s.requiredFailed.length ? ` · ${t(E.notRequired)}` : '',
        ` · ${t(E.time)} ${minutes}\u00a0${t(E.minutes)}`,
        proto.overTime ? ` (${t(E.over)})` : '',
      ),
      h(
        'ul.placement-results.ex2-results',
        {},
        // Missed tasks come first, so a learner sees what to review without scrolling past the right ones.
        // The class is "miss", not "skip": .skip is the global skip link, which is moved off screen.
        ...[...tasks].sort((a, b) => Number((results.get(a.id) ?? 0) >= 1) - Number((results.get(b.id) ?? 0) >= 1)).map((x) => {
          const r = results.get(x.id) ?? 0;
          const ok = r >= 1;
          // A task scored in part (a free answer graded on a rubric) says how much it earned, not just a cross.
          const part = r > 0 && r < 1;
          const earned = Math.round(r * x.weight * 10) / 10;
          // Every task says what it earned out of what it was worth: a bare «— 1 point» under a wrong answer read as a point taken away (persona Denis, round of module 9).
          const worth = t(fmt(E.earned, { n: String(earned).replace('.', lang() === 'ru' ? ',' : '.'), of: count(x.weight, ['балла', 'баллов', 'баллов'], ['point', 'points']) }));
          // A free answer shows its short title and the learner's own text, not the whole brief with its «in the box below».
          const written = x.kind === 'write' ? loadDraft<string>(`exam/${exam.id}/${seed}/${x.id}`, '') : '';
          // A title with paragraphs or a code block (the alert table of a question) keeps them; one line stays inline.
          const title = taskTitle(x);
          const head = x.kind === 'write' ? [h('strong', {}, t(x.write.title)), written.trim() ? h('details.ex2-written', {}, h('summary.small', {}, t(E.yourText)), h('p.small', { lang: 'en' }, written)) : null] : /\n\s*\n|```/.test(title) ? [prose(title, 'prose ex2-title')] : renderInline(title);
          return h('li', { class: ok ? 'ok' : part ? 'part' : x.critical ? 'err' : 'miss' }, h('span.st-icon', { 'aria-hidden': 'true' }, ok ? '✓' : part ? '◐' : '⨯'), h('div', {}, ...head, x.kind === 'quiz' ? referenceAnswer(x.item, lastAnswers.get(x.id)) : null, x.kind === 'real' && !ok ? realReview(x.real, lastGoals.get(x.id)) : null), h('span.muted.small', {}, ` — ${worth}${x.critical ? ', ' + t(E.critical) : ''}${x.beyond ? ', ' + t(E.beyond) : ''}`));
        }),
      ),
      explain.length ? h('p', {}, t(proto.readinessMark ? E.ready : E.notReady)) : null,
      check && mode === 'exam' && s.passed && product?.kind === 'course' ? h('p', {}, t(E.credited)) : null,
      wordsAdded ? h('p', {}, t(E.wordsAdded)) : null,
      check ? null : h(
        'section.ex2-trail',
        {},
        h('h2', {}, t(E.trail)),
        docOpens.length ? h('ol.small', {}, ...docOpens.map((d) => h('li', {}, h('code', {}, d.page), d.anchor ? ` › ${d.anchor}` : '', h('span.muted', {}, ` · ${new Date(d.at).toLocaleTimeString(lang() === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}`)))) : h('p.small.muted', {}, t(E.noTrail)),
      ),
      gaps.length
        ? h('section.ex2-gaps', {}, h('h2', {}, t(E.gaps)), h('p', {}, ...gaps.flatMap((c, i) => [i ? ', ' : '', registry.concepts.has(c) ? conceptLink(c) : c])), h('a.btn.ghost', { href: href({ name: 'review' }) }, icon('repeat'), t(E.toReview)))
        : null,
      h(
        'div.row.ex2-proto',
        {},
        h('button.btn', { type: 'button', onclick: () => downloadFile(`protocol-${exam.id}-${proto.finished.slice(0, 10)}.json`, JSON.stringify(proto, null, 2)) }, icon('download'), t(check ? E.results : E.protocol)),
        h('button.btn.ghost', { type: 'button', onclick: () => window.print() }, t(E.print)),
        h('button.btn.ghost.ex2-again', { type: 'button', onclick: () => { clearDraft(`exam/${exam.id}/last`); intro(); } }, t(check ? E.again : E.toIntro)),
        backHref ? h('a.btn.ghost', { href: backHref }, t(product?.kind === 'course' ? E.backCourse : product?.kind === 'profession' ? E.backProfession : E.back)) : null,
      ),
      check ? null : h('p.small.muted', {}, t(E.notCert)),
    );
  };

  // A check finished before a reload shows its result again, not the choice of mode (review rounds of modules 4, 6 and 7).
  const last = readDraft<LastResult>(`exam/${exam.id}/last`);
  const inProgress = readDraft(`exam/${exam.id}/exam`) || readDraft(`exam/${exam.id}/training`);
  if (last && !inProgress && Array.isArray(last.results)) {
    const tasks = pickTasks(exam, last.seed);
    lastAnswers = new Map(last.answers ?? []);
    lastGoals = new Map(last.goals ?? []);
    result(last.mode, last.seed, tasks, new Map(last.results), new Date(last.started), new Date(last.finished), last.explain ?? [], last);
  } else intro();
  return { el: root, dispose: disposeAll };
}
