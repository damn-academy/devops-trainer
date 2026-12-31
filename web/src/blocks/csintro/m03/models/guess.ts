// csintro.guess — «Угадай число» (plan, module 3, lesson 3.7). The model
// has thought of a number from 1 to 64; the learner asks «is it greater than
// X?», and the strip of 64 cells greys out what the answer rules out. Asking
// about the middle each time finds any number in six questions, because each
// answer halves what is left. In the second mode the model thinks of a letter
// whose letters are not equally likely: asking so that each answer halves the
// probability, not the number of letters, needs fewer questions on average,
// and that average is the entropy of the source.

import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
/** Probabilities in 128ths: 1/2, 1/4, … 1/128, 1/128. */
export const WEIGHTS = [64, 32, 16, 8, 4, 2, 1, 1];

export interface GQ {
  /** The question in words and its answer. */
  q: Bi;
  yes: boolean;
  /** What is still possible after the answer: numbers lo..hi, or letter indices. */
  lo: number;
  hi: number;
  left?: number[];
}

export interface GS {
  mode: 'number' | 'letter';
  secret: number;
  asked: GQ[];
  solved: boolean;
  avg?: { equal: number; smart: number; entropy: number };
}

export function numberGame(secret: number, xs: number[]): GQ[] {
  let lo = 1, hi = 64;
  return xs.map((x) => {
    const yes = secret > x;
    if (yes) lo = Math.max(lo, x + 1); else hi = Math.min(hi, x);
    return { q: fmt(bi('Больше ли {x}?', 'Is it greater than {x}?'), { x }), yes, lo, hi };
  });
}

/** Questions of a strategy for one letter: split the remaining letters in two halves, by count or by probability. */
export function letterGame(secret: number, smart: boolean): GQ[] {
  let left = LETTERS.map((_, i) => i);
  const out: GQ[] = [];
  while (left.length > 1) {
    let cut: number;
    if (smart) {
      const total = left.reduce((s, i) => s + WEIGHTS[i], 0);
      let acc = 0;
      cut = 0;
      while (cut < left.length - 1 && acc + WEIGHTS[left[cut]] <= total / 2) acc += WEIGHTS[left[cut++]];
      cut = Math.max(1, cut);
    } else cut = Math.floor(left.length / 2);
    const first = left.slice(0, cut);
    const yes = first.includes(secret);
    const names = first.map((i) => LETTERS[i]).join(', ');
    out.push({ q: fmt(bi(first.length === 1 ? 'Это {l}?' : 'Это одна из букв {l}?', first.length === 1 ? 'Is it {l}?' : 'Is it one of {l}?'), { l: names }), yes, lo: 0, hi: 0, left: (left = yes ? first : left.slice(cut)) });
  }
  return out;
}

export function averages(): { equal: number; smart: number; entropy: number } {
  const avg = (smart: boolean) => LETTERS.reduce((s, _, i) => s + (WEIGHTS[i] / 128) * letterGame(i, smart).length, 0);
  const entropy = WEIGHTS.reduce((s, w) => s - (w / 128) * Math.log2(w / 128), 0);
  return { equal: avg(false), smart: avg(true), entropy };
}

const ru2 = (x: number) => x.toFixed(2).replace('.', ',');

export const parseAsked = (s: unknown) => String(s ?? '').split(',').filter(Boolean).map(Number);

export function guessRun(p: Params): Frame<GS>[] {
  const mode = p.mode === 'letter' ? 'letter' : 'number';
  if (mode === 'number') {
    const secret = Number(p.secret ?? 37);
    const qs = numberGame(secret, parseAsked(p.asked));
    const frames: Frame<GS>[] = [{ id: 'start', focus: 'strip', caption: bi('Модель загадала целое число от 1 до 64. Выберите ручкой число X и нажмите «Спросить»: модель ответит «да» или «нет» на вопрос, больше ли загаданное число, чем X.', 'The model has thought of a whole number from 1 to 64. Choose a number X with the knob and press “Ask”: the model will answer yes or no to the question whether its number is greater than X.'), state: { mode, secret, asked: [], solved: false } }];
    qs.forEach((q, k) => {
      const solved = q.lo === q.hi;
      const left = q.hi - q.lo + 1;
      frames.push({
        id: `q${k}`, focus: solved ? 'count' : 'strip', state: { mode, secret, asked: qs.slice(0, k + 1), solved },
        caption: solved
          ? fmt(bi('{q} — {a}. Осталось одно число, {s}: оно найдено за {k} {qw}. Шести вопросов хватает всегда, если каждый делит оставшиеся числа пополам: 64 → 32 → 16 → 8 → 4 → 2 → 1. Значит, выбор одного числа из 64 стоит 6 бит.', '{qe} {ae}. One number is left, {s}: found in {k} questions. Six questions are always enough if each halves the remaining numbers: 64 → 32 → 16 → 8 → 4 → 2 → 1. So a choice of one number out of 64 is worth 6 bits.'), { q: q.q.ru, qe: q.q.en, a: q.yes ? 'да' : 'нет', ae: q.yes ? 'Yes' : 'No', s: q.lo, k: k + 1, qw: pluralRu(k + 1, ['вопрос', 'вопроса', 'вопросов']) })
          : fmt(bi('{q} — {a}. Осталось {n} {w}, от {lo} до {hi}.', '{qe} {ae}. {n} {we} left, from {lo} to {hi}.'), { q: q.q.ru, qe: q.q.en, a: q.yes ? 'да' : 'нет', ae: q.yes ? 'Yes' : 'No', n: left, w: left % 10 === 1 && left % 100 !== 11 ? 'число' : [2, 3, 4].includes(left % 10) && ![12, 13, 14].includes(left % 100) ? 'числа' : 'чисел', we: left === 1 ? 'number' : 'numbers', lo: q.lo, hi: q.hi }),
      });
    });
    return frames;
  }
  const secret = Number(p.letter ?? 2);
  const smart = p.strategy !== 'equal';
  const qs = letterGame(secret, smart);
  const avg = averages();
  const frames: Frame<GS>[] = [{ id: 'start', focus: 'letters', caption: bi('Теперь модель загадывает букву, и буквы встречаются неодинаково часто: буква A выпадает в половине случаев, буква B выпадает в четверти случаев, и так далее до букв G и H, каждая из которых выпадает с вероятностью 1/128. Вопросы можно задавать о любых наборах букв.', 'Now the model picks a letter, and the letters are not equally frequent: A comes up half the time, B a quarter of the time, and so on down to G and H, which come up with a probability of 1/128 each. Questions may be asked about any set of letters.'), state: { mode, secret, asked: [], solved: false } }];
  qs.forEach((q, k) => frames.push({ id: `q${k}`, focus: 'letters', state: { mode, secret, asked: qs.slice(0, k + 1), solved: k === qs.length - 1 }, caption: fmt(bi('{q} — {a}.', '{qe} {ae}.'), { q: q.q.ru, qe: q.q.en, a: q.yes ? 'да' : 'нет', ae: q.yes ? 'Yes' : 'No' }) }));
  frames.push({
    id: 'avg', focus: 'count', state: { mode, secret, asked: qs, solved: true, avg },
    caption: fmt(bi('Буква {l} найдена за {k} {qw}. В среднем по многим играм деление букв поровну требует {e} вопроса, а деление вероятности поровну требует {s}. Меньше в среднем не выйдет ни при какой стратегии: это число и есть энтропия источника, {h} бита на букву.', 'The letter {l} was found in {k} {qe2}. On average over many games, splitting the letters evenly takes {ee} questions, and splitting the probability evenly takes {se}. No strategy can do better on average: this number is the entropy of the source, {he} bits per letter.'), { l: LETTERS[secret], k: qs.length, qw: pluralRu(qs.length, ['вопрос', 'вопроса', 'вопросов']), qe2: qs.length === 1 ? 'question' : 'questions', e: ru2(avg.equal), s: ru2(avg.smart), h: ru2(avg.entropy), ee: avg.equal.toFixed(2), se: avg.smart.toFixed(2), he: avg.entropy.toFixed(2) }),
  });
  return frames;
}

const nextSecret = (s: number) => ((s * 37 + 11) % 64) + 1;
/** The next letter, drawn with the letters' probabilities from a fixed sequence. */
const nextLetter = (p: Params) => {
  const k = (Number(p.draw ?? 0) + 1) % 128;
  const r = (k * 83) % 128;
  let acc = 0;
  for (let i = 0; i < WEIGHTS.length; i++) { acc += WEIGHTS[i]; if (r < acc) return { letter: i, draw: k }; }
  return { letter: 7, draw: k };
};

export const guessScene: Scene<GS> = {
  id: 'csintro.guess',
  title: bi('Угадай число', 'Guess the number'),
  summary: bi(
    'Модель загадала число от 1 до 64, а вы задаёте вопросы «больше ли X?». Полоса из 64 клеток гаснет по мере ответов. Во втором режиме модель загадывает букву с неравными частотами, и выгоднее делить пополам не буквы, а их вероятность.',
    'The model has thought of a number from 1 to 64, and you ask “is it greater than X?”. The strip of 64 cells goes dark as answers come in. In the second mode the model picks a letter with unequal frequencies, and it pays to halve not the letters but their probability.'),
  legend: [
    { cls: 'sw-ok', text: bi('ещё возможные числа или буквы', 'numbers or letters still possible') },
    { cls: 'sw-pale', text: bi('числа или буквы, исключённые ответами', 'numbers or letters ruled out by the answers') },
  ],
  knobs: [
    { id: 'mode', label: bi('Что загадано', 'What is picked'), kind: 'choice', default: 'number', options: [{ id: 'number', label: bi('число от 1 до 64', 'a number from 1 to 64') }, { id: 'letter', label: bi('буква с неравными частотами', 'a letter with unequal frequencies') }] },
    { id: 'x', label: bi('Число X в вопросе «больше ли X?»', 'The number X in “is it greater than X?”'), kind: 'range', default: 32, min: 1, max: 63, step: 1, when: (p) => p.mode !== 'letter' },
    { id: 'strategy', label: bi('Как делить буквы', 'How to split the letters'), kind: 'choice', default: 'smart', options: [{ id: 'equal', label: bi('поровну по числу букв', 'evenly by count') }, { id: 'smart', label: bi('поровну по вероятности', 'evenly by probability') }], when: (p) => p.mode === 'letter' },
    { id: 'secret', label: bi('Загаданное число', 'Secret number'), kind: 'range', default: 37, hidden: true },
    { id: 'asked', label: bi('Вопросы', 'Questions'), kind: 'choice', default: '', hidden: true },
    { id: 'letter', label: bi('Загаданная буква', 'Secret letter'), kind: 'range', default: 2, hidden: true },
    { id: 'draw', label: bi('Розыгрыш', 'Draw'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [
    { id: 'ask', label: bi('Спросить', 'Ask'), apply: (p) => ({ ...p, asked: [...parseAsked(p.asked), Number(p.x ?? 32)].join(',') }), when: (p) => p.mode !== 'letter' && !solvedNumber(p) },
    { id: 'half', label: bi('Спросить о середине', 'Ask about the middle'), apply: (p) => { const q = numberGame(Number(p.secret ?? 37), parseAsked(p.asked)); const last = q[q.length - 1]; const lo = last?.lo ?? 1, hi = last?.hi ?? 64; const x = Math.floor((lo + hi - 1) / 2); return { ...p, x, asked: [...parseAsked(p.asked), x].join(',') }; }, when: (p) => p.mode !== 'letter' && !solvedNumber(p) },
    { id: 'new', label: bi('Загадать заново', 'Pick again'), apply: (p) => (p.mode === 'letter' ? { ...p, ...nextLetter(p) } : { ...p, secret: nextSecret(Number(p.secret ?? 37)), asked: '' }) },
  ],
  asks: [{
    id: 'six',
    prompt: bi('Сколько вопросов «больше ли X?» хватит, чтобы найти любое число от 1 до 64, если каждый раз спрашивать о середине?', 'How many questions “is it greater than X?” are enough to find any number from 1 to 64 if you always ask about the middle?'),
    options: [{ id: '6', text: bi('6', '6') }, { id: '32', text: bi('32', '32') }, { id: '8', text: bi('8', '8') }],
    trigger: (c) => c.kind === 'action' && c.id === 'half',
    resolve: () => '6',
    why: bi('Каждый ответ оставляет половину оставшихся чисел: 64, 32, 16, 8, 4, 2, 1, то есть шесть делений пополам.', 'Each answer leaves half of the remaining numbers: 64, 32, 16, 8, 4, 2, 1, that is, six halvings.'),
  }],
  cards: {
    strip: { title: bi('Полоса чисел', 'The strip of numbers'), what: bi('Полоса состоит из 64 клеток, по одной на каждое возможное число. После каждого ответа гаснут клетки, которые ответ исключил.', 'The strip has 64 cells, one for each possible number. After each answer the cells the answer rules out go dark.'), who: bi('Клетки гасят ответы модели.', 'The model’s answers turn the cells dark.'), whoLabel: bi('Что меняет', 'What changes it') },
    letters: { title: bi('Буквы и их частоты', 'The letters and their frequencies'), what: bi('Ширина полосы буквы равна её вероятности. Вопрос делит буквы на две группы; умный вопрос делает группы равными по вероятности, а не по числу букв.', 'The width of a letter’s strip equals its probability. A question splits the letters into two groups; a good question makes the groups equal in probability, not in the number of letters.'), who: bi('Способ деления выбирают ручкой «Как делить буквы».', 'The way of splitting is chosen with the knob “How to split the letters”.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Счётчик вопросов', 'The question counter'), what: bi('Счётчик показывает, сколько вопросов уже задано. Каждый ответ «да» или «нет» несёт не больше одного бита, поэтому вопросов нужно не меньше, чем битов информации в загаданном числе или букве.', 'The counter shows how many questions have been asked. Each yes-or-no answer carries at most one bit, so you need at least as many questions as there are bits of information in what was picked.'), who: bi('Счётчик растёт с каждым заданным вопросом.', 'The counter grows with each question asked.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (n) => (n ? { w: 380, h: 330 } : { w: 860, h: 260 }),
  run: (p) => guessRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const last = st.asked[st.asked.length - 1];
    if (st.mode === 'number') {
      const lo = last?.lo ?? 1, hi = last?.hi ?? 64;
      const perRow = n ? 16 : 32, cw = n ? 21 : 25;
      const grp = el('strip', guessScene, '');
      for (let k = 1; k <= 64; k++) {
        const x = 20 + ((k - 1) % perRow) * cw, y = 30 + Math.floor((k - 1) / perRow) * 34;
        const alive = k >= lo && k <= hi;
        const c = rect(x, y, cw - 3, 28, alive ? (st.solved ? 'box-warn' : 'box-ok') : 'box', 4);
        if (!alive) c.setAttribute('style', 'opacity:0.35');
        grp.append(c, text(x + (cw - 3) / 2, y + 18, String(k), 'dx-small dx-mono', 0, 'middle'));
      }
      g.append(grp);
    } else {
      const W = n ? 340 : 800;
      const alive = new Set(last?.left ?? LETTERS.map((_, i) => i));
      const grp = el('letters', guessScene, '');
      let x = 20;
      LETTERS.forEach((l, i) => {
        const w = Math.max(14, (WEIGHTS[i] / 128) * W);
        const c = rect(x, 40, w - 2, 50, alive.has(i) ? (st.solved && i === st.secret ? 'box-warn' : 'box-ok') : 'box', 3);
        if (!alive.has(i)) c.setAttribute('style', 'opacity:0.35');
        grp.append(c, text(x + w / 2, 70, l, 'dx-mono', 0, 'middle'));
        if (w > 40) grp.append(text(x + w / 2, 106, `${WEIGHTS[i]}/128`, 'dx-small dx-muted', 0, 'middle'));
        x += w;
      });
      g.append(grp);
    }
    const y = n ? 190 : 120;
    const cnt = el('count', guessScene, '', text(20, y + 20, t(fmt(bi('вопросов задано: {k}', 'questions asked: {k}'), { k: st.asked.length })), 'dx-big'));
    st.asked.slice(-4).forEach((q, i) => cnt.append(text(20, y + 46 + i * 18, `${t(q.q)} — ${t(q.yes ? bi('да', 'yes') : bi('нет', 'no'))}`, 'dx-small dx-mono')));
    if (st.avg) cnt.append(text(n ? 20 : 420, n ? y + 130 : y + 20, t(fmt(bi('в среднем: поровну по числу — {e}, по вероятности — {s}', 'on average: evenly by count {ee}, by probability {se}'), { e: ru2(st.avg.equal), s: ru2(st.avg.smart), ee: st.avg.equal.toFixed(2), se: st.avg.smart.toFixed(2) })), 'dx-small'));
    g.append(cnt);
  },
  delta(_a, next, c) {
    if (c.kind === 'action' && (c.id === 'ask' || c.id === 'half')) {
      const st = next[next.length - 1].state;
      const q = st.asked[st.asked.length - 1];
      return q ? (st.solved ? bi('Число найдено.', 'The number is found.') : fmt(bi('Осталось {n} {w}.', '{n} possible numbers are left.'), { n: q.hi - q.lo + 1, w: pluralRu(q.hi - q.lo + 1, ['возможное число', 'возможных числа', 'возможных чисел']) })) : null;
    }
    if (c.kind === 'param' && c.id === 'strategy') return c.value === 'smart' ? bi('Теперь каждый вопрос делит пополам вероятность: частая буква A отделяется первым же вопросом.', 'Now each question halves the probability: the frequent letter A is split off by the very first question.') : bi('Теперь каждый вопрос делит пополам число букв, не глядя на частоты.', 'Now each question halves the number of letters, ignoring the frequencies.');
    if (c.kind === 'action' && c.id === 'new') return bi('Модель загадала новое число или новую букву.', 'The model has picked a new number or a new letter.');
    return null;
  },
  jump: (_c, frames) => frames.length - 1,
  done: bi('Найдите число, спрашивая не о середине, а о краю, например «больше ли 60?», и сравните число вопросов. Затем переключитесь на буквы и сравните две стратегии.', 'Find the number by asking not about the middle but near the edge, say “is it greater than 60?”, and compare the number of questions. Then switch to letters and compare the two strategies.'),
};

function solvedNumber(p: Params): boolean {
  const q = numberGame(Number(p.secret ?? 37), parseAsked(p.asked));
  const last = q[q.length - 1];
  return !!last && last.lo === last.hi;
}
