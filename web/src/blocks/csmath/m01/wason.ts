// csmath.m01.wason — «Карточки Уэйсона» (lesson 1.2). Four cards lie on the
// table: a letter on one side, a number on the other. The rule says «if one
// side has a vowel, the other side has an even number». The learner picks the
// cards to turn, then turns them; for every card the model says whether
// turning it could have refuted the rule. After the turn the same choice is
// shown as the table of the implication P → Q: only the row «true → false»
// refutes it, and only the vowel and the odd number can turn out to be that
// row. The task is the selection task of P. C. Wason (1968).

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

export type CardId = 'E' | 'K' | '4' | '7';
export const CARDS: CardId[] = ['E', 'K', '4', '7'];
const VOWELS = 'AEIOUY';

/** The hidden sides of the cards in two deals: one where the rule holds and one where it fails. */
export const DEALS: Record<'holds' | 'fails', Record<CardId, string>> = {
  holds: { E: '2', K: '7', '4': 'A', '7': 'M' },
  fails: { E: '9', K: '4', '4': 'M', '7': 'U' },
};

const isLetter = (s: string) => /[A-Z]/.test(s);
const isVowel = (s: string) => VOWELS.includes(s);
const isEven = (s: string) => Number(s) % 2 === 0;

/** Could turning this card refute the rule, whatever is on its back? */
export function canRefute(c: CardId): boolean {
  // P: vowel, Q: even. Refuting needs P true and Q false on the same card.
  return isLetter(c) ? isVowel(c) : !isEven(c);
}

/** Does this card, with its hidden side, break the rule? */
export function breaks(c: CardId, back: string): boolean {
  const letter = isLetter(c) ? c : back;
  const num = isLetter(c) ? back : c;
  return isVowel(letter) && !isEven(num);
}

export interface WState {
  chosen: CardId[];
  /** Cards shown back side up. */
  turned: CardId[];
  deal: 'holds' | 'fails';
  /** The card the frame is about. */
  card?: CardId;
  table: boolean;
}

const cardName = (c: CardId): Bi => (isLetter(c) ? fmt(bi('карточка с буквой {c}', 'the card with the letter {c}'), { c }) : fmt(bi('карточка с числом {c}', 'the card with the number {c}'), { c }));

export function wasonRun(p: Params): Frame<WState>[] {
  const chosen = CARDS.filter((c) => !!p[`c${c}`]);
  const deal = (String(p.deal) === 'fails' ? 'fails' : 'holds') as WState['deal'];
  const base = { chosen, deal, table: false };
  const frames: Frame<WState>[] = [
    {
      id: 'choose',
      caption: chosen.length
        ? fmt(bi('Вы отметили: {list}. Нажмите «Перевернуть все», и модель покажет оборотные стороны и скажет про каждую карточку, могла ли она опровергнуть правило.', 'You marked: {list}. Press Turn them all, and the model will show the backs and say for each card whether it could have refuted the rule.'), { list: chosen.join(', ') })
        : bi('На столе четыре карточки, у каждой с одной стороны буква, с другой число. Правило звучит так: «если на одной стороне гласная, то на другой чётное число». Отметьте переключателями те карточки, которые нужно перевернуть, чтобы проверить правило, и не больше.', 'Four cards lie on the table, each with a letter on one side and a number on the other. The rule says: “if one side has a vowel, the other side has an even number”. Mark with the switches the cards you need to turn to test the rule, and no more.'),
      focus: 'cards',
      state: { ...base, turned: [] },
    },
  ];
  if (!p.flipped) return frames;
  const turned: CardId[] = [];
  for (const c of CARDS) {
    turned.push(c);
    const back = DEALS[deal][c];
    const could = canRefute(c);
    const broke = breaks(c, back);
    const reason: Bi = isLetter(c)
      ? isVowel(c)
        ? bi('на ней гласная, и если на обороте нечётное число, правило нарушено', 'it has a vowel, and if the back has an odd number, the rule is broken')
        : bi('на ней согласная, а правило ничего не говорит о согласных: на обороте может быть любое число', 'it has a consonant, and the rule says nothing about consonants: any number may be on the back')
      : isEven(c)
        ? bi('на ней чётное число, а правило не запрещает чётному числу стоять рядом с согласной', 'it has an even number, and the rule does not forbid an even number next to a consonant')
        : bi('на ней нечётное число, и если на обороте гласная, правило нарушено', 'it has an odd number, and if the back has a vowel, the rule is broken');
    frames.push({
      id: `turn-${c}`,
      caption: fmt(
        bi('Перевёрнута {name}, и на её обороте {back}. {verdict} {mark}', 'Turn {name}: its back shows {back}. {verdict} {mark}'),
        {
          name: t(cardName(c)),
          back,
          verdict: t(fmt(could ? bi('Эта карточка могла опровергнуть правило, потому что {r}.', 'This card could have refuted the rule, because {r}.') : bi('Эта карточка не могла опровергнуть правило, потому что {r}.', 'This card could not have refuted the rule, because {r}.'), { r: t(reason) })),
          mark: t(broke ? bi('На этой карточке правило нарушено.', 'On this card the rule is broken.') : chosen.includes(c) ? (could ? bi('Вы её отметили, и правильно.', 'You marked it, and rightly so.') : bi('Вы её отметили, но переворачивать её было незачем.', 'You marked it, but there was no need to turn it.')) : could ? bi('Вы её пропустили, а без неё проверка неполна.', 'You skipped it, and without it the test is incomplete.') : bi('Вы её не отметили, и правильно.', 'You did not mark it, and rightly so.')),
        },
      ),
      focus: `card-${c}`,
      state: { ...base, turned: [...turned], card: c },
    });
  }
  const right = CARDS.filter(canRefute);
  const ok = chosen.length === right.length && right.every((c) => chosen.includes(c));
  frames.push({
    id: 'table',
    caption: fmt(
      bi('Правило имеет вид «если P, то Q», где P — «на карточке гласная», а Q — «на карточке чётное число». Такое правило ложно только в одной строке таблицы: P истинно, а Q ложно. Эту строку может скрывать только карточка, у которой P уже истинно (гласная E) или Q уже ложно (нечётное число 7). {res}', 'The rule has the form “if P then Q”, where P is “the card has a vowel” and Q is “the card has an even number”. Such a rule is false in only one row of the table: P true and Q false. Only a card where P is already true (the vowel E) or Q is already false (the odd number 7) can hide that row. {res}'),
      { res: t(ok ? bi('Вы выбрали ровно эти две карточки.', 'You chose exactly these two cards.') : chosen.length ? fmt(bi('Вы выбрали {c}, а нужно было выбрать E и 7.', 'You chose {c}, while E and 7 were needed.'), { c: chosen.join(', ') }) : bi('Вы не выбрали ни одной карточки, а нужно было выбрать E и 7.', 'You chose no card, while E and 7 were needed.')) },
    ),
    focus: 'table',
    state: { ...base, turned: [...CARDS], table: true },
  });
  return frames;
}

export const wasonScene: Scene<WState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m01.wason',
  title: bi('Карточки Уэйсона', 'Wason’s cards'),
  summary: bi(
    'На столе лежат четыре карточки с буквой на одной стороне и числом на другой, и к ним дано правило «если на одной стороне гласная, то на другой чётное число». Вы выбираете, какие карточки перевернуть, переворачиваете их, а модель говорит про каждую, могла ли она опровергнуть правило, и показывает тот же выбор в таблице импликации.',
    'Four cards lie on the table, each with a letter on one side and a number on the other, and they come with the rule “if one side has a vowel, the other side has an even number”. You choose which cards to turn, turn them, and the model says for each whether it could have refuted the rule and shows the same choice in the table of the implication.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('карточка, которую вы отметили', 'a card you marked') },
    { cls: 'sw-err', text: bi('карточка, на которой правило нарушено', 'a card on which the rule is broken') },
  ],
  knobs: [
    ...CARDS.map((c) => ({ id: `c${c}`, label: fmt(bi('Перевернуть карточку {c}', 'Turn the card {c}'), { c }), kind: 'toggle' as const, default: false, group: bi('Ваш выбор', 'Your choice') })),
    {
      id: 'deal', label: bi('Оборотные стороны', 'The backs'), kind: 'choice', default: 'holds', group: bi('Раздача', 'The deal'),
      options: [
        { id: 'holds', label: bi('Раздача, где правило выполнено', 'A deal where the rule holds') },
        { id: 'fails', label: bi('Раздача, где правило нарушено', 'A deal where the rule fails') },
      ],
    },
    { id: 'flipped', label: bi('Перевёрнуты', 'Turned'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'flip', label: bi('Перевернуть все', 'Turn them all'), when: (p) => !p.flipped, apply: (p) => ({ ...p, flipped: true }) },
    { id: 'again', label: bi('Положить карточки обратно', 'Put the cards back'), when: (p) => !!p.flipped, apply: (p) => ({ ...p, flipped: false }) },
  ],
  asks: [
    {
      id: 'which',
      prompt: bi('Какие карточки нужно перевернуть, чтобы проверить правило?', 'Which cards must be turned to test the rule?'),
      options: [
        { id: 'E7', text: bi('E и 7', 'E and 7') },
        { id: 'E4', text: bi('E и 4', 'E and 4') },
        { id: 'E', text: bi('Только E', 'Only E') },
        { id: 'all', text: bi('Все четыре', 'All four') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'flip',
      resolve: () => 'E7',
      why: bi('Правило нарушает только карточка, у которой гласная и нечётное число. Гласную может скрывать карточка 7, а нечётное число — карточка E. Карточка 4 ничего не решает: с согласной на обороте она не нарушает правило, потому что правило говорит только о гласных.', 'Only a card with a vowel and an odd number breaks the rule. The card 7 may hide a vowel, and the card E may hide an odd number. The card 4 decides nothing: with a consonant on its back it does not break the rule, because the rule speaks only about vowels.'),
    },
  ],
  cards: {
    cards: { title: bi('Карточки', 'The cards'), what: bi('У каждой карточки с одной стороны буква, а с другой число. Видна только одна сторона, и правило можно проверить, лишь перевернув карточку.', 'Each card has a letter on one side and a number on the other. Only one side is visible, and the rule can be tested only by turning a card.'), who: bi('Раздачу выбираете вы ручкой «Оборотные стороны».', 'You choose the deal with the knob The backs.'), whoLabel: bi('Кто раскладывает', 'Who deals them') },
    ...Object.fromEntries(CARDS.map((c) => [`card-${c}`, { title: cardName(c), what: canRefute(c) ? bi('Эта карточка может опровергнуть правило: на её обороте может оказаться то, что вместе с видимой стороной даёт строку «истина → ложь».', 'This card can refute the rule: its back may hold what, together with the visible side, makes the row “true → false”.') : bi('Эта карточка не может опровергнуть правило: что бы ни было на обороте, строки «истина → ложь» не получится.', 'This card cannot refute the rule: whatever is on the back, the row “true → false” cannot appear.'), who: bi('Карточки переворачиваете вы кнопкой «Перевернуть все».', 'You turn the cards with the Turn them all button.'), whoLabel: bi('Кто переворачивает', 'Who turns it') }])),
    table: { title: bi('Таблица импликации', 'The table of the implication'), what: bi('В таблице четыре строки, по одной на каждое сочетание значений P и Q. Импликация P → Q ложна только в строке, где P истинно, а Q ложно; в остальных трёх она истинна.', 'The table has four rows, one for each combination of the values of P and Q. The implication P → Q is false only in the row where P is true and Q is false; in the other three it is true.'), who: bi('Её показывает модель после того, как карточки перевёрнуты.', 'The model shows it after the cards are turned.'), whoLabel: bi('Кто показывает', 'Who shows it') },
  },
  size: (n) => (n ? { w: 380, h: 520 } : { w: 860, h: 300 }),
  run: (p) => wasonRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const W = n ? 70 : 96, H = n ? 100 : 136, gap = n ? 18 : 28;
    const x0 = n ? 20 : 30, y0 = n ? 40 : 50;
    g.append(text(x0, y0 - 18, t(bi('Правило: если на одной стороне гласная, то на другой чётное число', 'Rule: if one side has a vowel, the other side has an even number')), 'dx-small', n ? 46 : 0));
    const all = el('cards', wasonScene, '');
    g.append(all);
    CARDS.forEach((c, i) => {
      const x = x0 + i * (W + gap);
      const y = y0 + (n ? 26 : 10);
      const turned = st.turned.includes(c);
      const back = DEALS[st.deal][c];
      const broke = turned && breaks(c, back);
      const cls = broke ? 'box-err' : st.chosen.includes(c) ? 'box-warn' : 'box';
      g.append(el(`card-${c}`, wasonScene, st.card === c ? 'dx-pop' : '', rect(x, y, W, H, cls, 8), text(x + W / 2, y + H / 2 + 10, turned ? back : c, 'dx-big dx-mono', 0, 'middle'), text(x + W / 2, y + H + 18, t(turned ? bi('оборот', 'back') : bi('лицо', 'face')), 'dx-small dx-muted', 0, 'middle')));
    });
    if (st.table) {
      const tx = n ? 40 : 470, ty = n ? 230 : 60, cw = n ? 90 : 100, rh = 30;
      const tab = el('table', wasonScene, '');
      ['P', 'Q', 'P → Q'].forEach((h, j) => tab.append(text(tx + j * cw + cw / 2, ty, h, 'dx-small dx-mono', 0, 'middle')));
      [[1, 1, 1], [1, 0, 0], [0, 1, 1], [0, 0, 1]].forEach((r, i) => {
        const y = ty + 10 + i * rh;
        tab.append(rect(tx - 4, y, 3 * cw + 8, rh - 4, r[2] === 0 ? 'box-err' : 'box', 4));
        r.forEach((x, j) => tab.append(text(tx + j * cw + cw / 2, y + rh / 2 + 3, String(x), 'dx-mono', 0, 'middle')));
      });
      tab.append(text(tx, ty + 10 + 4 * rh + 16, t(bi('У карточки E высказывание P истинно, и оборот решает, истинно ли Q. У карточки 7 высказывание Q ложно, и оборот решает, истинно ли P.', 'On the card E, P is true, and the back decides whether Q is true. On the card 7, Q is false, and the back decides whether P is true.')), 'dx-small', n ? 44 : 50));
      g.append(tab);
    }
  },
  delta(_prev, next, c) {
    if (c.kind === 'action' && c.id === 'flip') return bi('Карточки перевёрнуты. Пройдите шаги, и модель скажет про каждую, могла ли она опровергнуть правило.', 'The cards are turned. Step through, and the model will say for each whether it could have refuted the rule.');
    if (c.kind === 'param' && c.id === 'deal') return next.some((f) => f.state.turned.some((x) => breaks(x, DEALS[f.state.deal][x]))) ? bi('В этой раздаче правило нарушено, и нарушение найдёт только тот, кто перевернул нужную карточку.', 'In this deal the rule fails, and only someone who turned the right card will find the failure.') : bi('В этой раздаче правило выполнено.', 'In this deal the rule holds.');
    return null;
  },
  done: bi('Выберите раздачу, где правило нарушено, и проверьте, какая из карточек E и 7 это показывает. Карточки K и 4 в обеих раздачах ничего не решают.', 'Choose the deal where the rule fails and check which of the cards E and 7 shows it. The cards K and 4 decide nothing in either deal.'),
};
