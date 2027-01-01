// csintro.change — «Размен» (plan, module 13, lesson 13.1). The learner
// makes up an amount from coins by hand, and next to the hand the greedy
// algorithm takes the largest coin that still fits, one coin per step with
// a sentence about each step. With the coins 1, 2, 5, 10 the greedy count is
// always the fewest; the coin set 1, 3, 4 is the «сломай» of the model: for
// 6 the greedy algorithm takes 4 + 1 + 1, while 3 + 3 needs two coins. When
// the hand reaches the amount, the model compares the three counts: the
// learner's, the greedy one and the fewest possible (found by trying all
// amounts from 0 upwards, which the lesson does not need to explain yet).

import { h } from '../../../../core/dom';
import { bi, fmt, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { bestChange, greedyChange } from './core';
import './m13.css';

export const COIN_SETS: { id: string; coins: number[]; label: ReturnType<typeof bi> }[] = [
  { id: 'std', coins: [10, 5, 2, 1], label: bi('монеты 1, 2, 5 и 10', 'coins 1, 2, 5 and 10') },
  { id: 'odd', coins: [4, 3, 1], label: bi('сломанный набор монет 1, 3 и 4', 'a broken set: coins 1, 3 and 4') },
];

export interface ChangeProps { set?: 'std' | 'odd'; amount?: number }

function mountChange(el: HTMLElement, p: ChangeProps, ctx: WidgetCtx): Mounted {
  let set = COIN_SETS.find((x) => x.id === (p.set ?? 'std'))!;
  let amount = p.amount ?? 18;
  let hand: number[] = [];
  let greedyShown = 0;

  const setSel = h('select', { onchange: (e: Event) => { set = COIN_SETS.find((x) => x.id === (e.target as HTMLSelectElement).value)!; restart(); } },
    ...COIN_SETS.map((c) => h('option', { value: c.id, ...(c.id === set.id ? { selected: true } : {}) }, t(c.label)))) as HTMLSelectElement;
  const amountIn = h('input', { type: 'number', min: '1', max: '40', value: String(amount), inputmode: 'numeric', onchange: (e: Event) => { amount = Math.max(1, Math.min(40, Number((e.target as HTMLInputElement).value) || 1)); (e.target as HTMLInputElement).value = String(amount); restart(); } }) as HTMLInputElement;
  const coinBtns = h('div.m13-row', { role: 'group', 'aria-label': t(bi('Монеты в руку', 'Coins into the hand')) });
  const handBox = h('div.m13-coins', { 'aria-label': t(bi('Ваша рука', 'Your hand')) });
  const handSum = h('p.m13-count');
  const greedyBox = h('div.m13-coins', { 'aria-label': t(bi('Монеты жадного алгоритма', 'The greedy algorithm’s coins')) });
  const greedyNote = h('p.m13-count');
  const status = h('p.m13-status', { role: 'status', 'aria-live': 'polite' });
  const btnUndo = h('button.btn.btn-ghost', { type: 'button', onclick: () => { hand.pop(); draw(); } }, t(bi('Убрать последнюю', 'Remove the last one')));
  const btnClear = h('button.btn.btn-ghost', { type: 'button', onclick: () => { hand = []; draw(); } }, t(bi('Очистить руку', 'Empty the hand')));
  const btnGreedy = h('button.btn', { type: 'button', onclick: () => greedyStep() }, t(bi('Шаг жадного алгоритма', 'Greedy algorithm step')));

  el.append(h('div.m13-w', {},
    h('div.m13-knobs', {},
      h('label.m13-knob', {}, t(bi('Набор монет', 'Coin set')), setSel),
      h('label.m13-knob', {}, t(bi('Сумма', 'Amount')), amountIn)),
    h('div.m13-two', {},
      h('section.m13-panel', {}, h('h4', {}, t(bi('Ваша рука', 'Your hand'))), coinBtns, handBox, handSum, h('div.m13-row', {}, btnUndo, btnClear)),
      h('section.m13-panel', {}, h('h4', {}, t(bi('Жадный алгоритм', 'The greedy algorithm'))), h('div.m13-row', {}, btnGreedy), greedyBox, greedyNote)),
    status));

  const coin = (v: number, cls = '') => h(`span.m13-coin${cls}`, {}, String(v));

  function restart() {
    hand = [];
    greedyShown = 0;
    draw();
    status.textContent = t(fmt(bi('Наберите сумму {a} из монет, нажимая на монеты над рукой. Жадный алгоритм в соседней панели «Жадный алгоритм» каждый раз берёт самую крупную монету, которая ещё помещается.', 'Make up the amount {a} from coins by pressing the coins above the hand. The greedy algorithm in the neighbouring panel «The greedy algorithm» always takes the largest coin that still fits.'), { a: amount }));
  }

  function greedyStep() {
    const g = greedyChange(set.coins, amount) ?? [];
    if (greedyShown >= g.length) return;
    greedyShown++;
    const left = amount - g.slice(0, greedyShown).reduce((a, b) => a + b, 0);
    const c = g[greedyShown - 1];
    status.textContent = left
      ? t(fmt(bi('Жадный алгоритм взял монету {c}, потому что это самая крупная монета, которая не больше остатка. Осталось набрать {l}.', 'The greedy algorithm took the coin {c}, because it is the largest coin no greater than the remainder. {l} is left to make up.'), { c, l: left }))
      : t(fmt(bi('Жадный алгоритм взял монету {c} и набрал сумму; всего монет у него: {n}. Алгоритм ни разу не передумал, потому что взятую монету он уже не возвращает.', 'The greedy algorithm took the coin {c} and made up the amount; its coins in all: {n}. The algorithm never changed its mind, because it never gives back a coin once taken.'), { c, n: g.length }));
    draw();
    if (!left) compare();
  }

  function add(v: number) {
    const sum = hand.reduce((a, b) => a + b, 0);
    if (sum + v > amount) { status.textContent = t(fmt(bi('Монета {v} не помещается, потому что до суммы осталось набрать {l}.', 'The coin {v} does not fit, because only {l} is left to make up.'), { v, l: amount - sum })); return; }
    hand.push(v);
    draw();
    if (sum + v === amount) compare();
    else status.textContent = t(fmt(bi('В руке набрано {s} из {a}.', '{s} of {a} in the hand.'), { s: sum + v, a: amount }));
  }

  function compare() {
    const sum = hand.reduce((a, b) => a + b, 0);
    const g = greedyChange(set.coins, amount) ?? [];
    const best = bestChange(set.coins, amount) ?? [];
    if (sum === amount && greedyShown < g.length) {
      // The hand is full but the greedy side is not: say so instead of leaving the last «N of M» line.
      status.textContent = t(fmt(bi('Вы набрали сумму {a}, монет в руке: {n}. Теперь нажимайте «Шаг жадного алгоритма», чтобы сравнить свой набор с жадным.', 'You have made up the amount {a} with {n} coins in the hand. Now press «Greedy algorithm step» to compare your set with the greedy one.'), { a: amount, n: hand.length }));
      return;
    }
    if (sum !== amount || greedyShown < g.length) return;
    const yours = hand.length;
    let msg;
    if (g.length > best.length)
      msg = fmt(bi('Монет в вашей руке: {y}, у жадного алгоритма: {g}, а наименьшее возможное число монет равно {b} ({bs}). Жадный выбор самой крупной монеты здесь ошибся: взяв её, алгоритм лишил себя лучшего продолжения.', 'Coins in your hand: {y}; coins of the greedy algorithm: {g}; the fewest possible number of coins is {b} ({bs}). The greedy choice of the largest coin went wrong here: by taking it, the algorithm cut itself off from the better continuation.'), { y: yours, g: g.length, b: best.length, bs: best.join(' + ') });
    else
      msg = fmt(bi('Монет в вашей руке: {y}, у жадного алгоритма: {g}, и жадный алгоритм обошёлся наименьшим возможным числом монет. С набором 1, 2, 5, 10 жадный алгоритм всегда даёт наименьшее число монет; попробуйте сломанный набор 1, 3, 4 и сумму 6.', 'Coins in your hand: {y}; coins of the greedy algorithm: {g}, and the greedy algorithm used the fewest coins possible. With the set 1, 2, 5, 10 the greedy algorithm always gives the fewest coins; try the broken set 1, 3, 4 and the amount 6.'), { y: yours, g: g.length });
    status.textContent = t(msg);
    ctx.record({ kind: 'x.csintro.change.compared', set: set.id, amount, yours, greedy: g.length, best: best.length } as never);
    ctx.complete();
  }

  function draw() {
    coinBtns.replaceChildren(...[...set.coins].sort((a, b) => a - b).map((v) => h('button.btn.btn-ghost.m13-coinbtn', { type: 'button', 'aria-label': t(fmt(bi('Добавить монету {v}', 'Add the coin {v}'), { v })), onclick: () => add(v) }, String(v))));
    handBox.replaceChildren(...(hand.length ? hand.map((v) => coin(v)) : [h('span.m13-muted', {}, t(bi('пусто', 'empty')))]));
    const sum = hand.reduce((a, b) => a + b, 0);
    handSum.textContent = t(fmt(bi('Набрано {s} из {a}, монет: {n}', 'Sum {s} of {a}, coins: {n}'), { s: sum, a: amount, n: hand.length }));
    const g = greedyChange(set.coins, amount) ?? [];
    greedyBox.replaceChildren(...(greedyShown ? g.slice(0, greedyShown).map((v) => coin(v, '.is-greedy')) : [h('span.m13-muted', {}, t(bi('алгоритм ещё не начал', 'not started yet')))]));
    greedyNote.textContent = t(fmt(bi('Набрано {s} из {a}, монет: {n}', '{s} of {a} made up, coins: {n}'), { s: g.slice(0, greedyShown).reduce((a, b) => a + b, 0), a: amount, n: greedyShown }));
    (btnGreedy as HTMLButtonElement).disabled = greedyShown >= g.length;
  }

  restart();
  return { dispose: () => el.replaceChildren(), describe: () => `${handSum.textContent} ${greedyNote.textContent} ${status.textContent}` };
}

export const changeWidget: WidgetReg = {
  id: 'csintro.change',
  mount: (el, props, ctx) => mountChange(el, (props ?? {}) as ChangeProps, ctx),
};
