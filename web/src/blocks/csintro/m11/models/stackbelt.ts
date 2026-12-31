// csintro.stackbelt — «Стопка и лента» (plan, module 11, lesson 11.2). Two
// structures side by side, fed by the same button. On the left the returns
// pile: a new item goes on top and the top item is taken first (a stack). On
// the right the order belt: a new order goes to the back and the front order
// is taken first (a queue). The «сломай» switch makes the belt take from the
// back as a pile does, and the taken list shows that the earliest order waits
// for ever. The second mode fills the pile with the calls of the recursive
// factorial from module 6: the call stack is a stack too.

import { h } from '../../../../core/dom';
import { bi, fmt, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import './m11.css';

const T = {
  pile: bi('Стопка возвратов', 'The returns pile'),
  belt: bi('Лента заказов', 'The order belt'),
  calls: bi('Стек вызовов', 'The call stack'),
  add: bi('Пришла вещь', 'An item arrives'),
  take: bi('Работник берёт вещь', 'A worker takes an item'),
  addCall: bi('Вызвать fact ещё раз', 'Call fact once more'),
  takeCall: bi('Вернуть результат', 'Return the result'),
  reset: bi('Начать заново', 'Start again'),
  mode: bi('Что лежит в стопке', 'What the pile holds'),
  modeItems: bi('Возвраты склада', 'Warehouse returns'),
  modeCalls: bi('Вызовы функции fact', 'Calls of the function fact'),
  broken: bi('Сломать ленту: брать заказ с конца, как из стопки', 'Break the belt: take an order from the back, as from a pile'),
  top: bi('верх: берут отсюда', 'top: taken from here'),
  front: bi('начало: берут отсюда', 'front: taken from here'),
  frontBroken: bi('начало', 'front'),
  back: bi('конец: кладут сюда', 'back: put here'),
  backBroken: bi('конец: кладут и берут здесь', 'back: put and taken here'),
  takenPile: bi('Взяты из стопки: {xs}', 'Taken from the pile: {xs}'),
  takenBelt: bi('Взяты с ленты: {xs}', 'Taken from the belt: {xs}'),
  none: bi('пока ничего', 'nothing yet'),
  start: bi('Нажмите «Пришла вещь» несколько раз, а потом «Работник берёт вещь»: вещи приходят в обе структуры одновременно, а забирают их по-разному.', 'Press “An item arrives” a few times, then “A worker takes an item”: the items arrive in both structures at once, but they are taken differently.'),
  startCalls: bi('Нажмите «Вызвать fact ещё раз»: первым будет вызов fact(4).', 'Press “Call fact once more”: the first call will be fact(4).'),
  added: bi('Вещь {x} легла на верх стопки и встала в конец ленты.', 'Item {x} went onto the top of the pile and to the back of the belt.'),
  took: bi('Из стопки взяли {a}: эта вещь пришла последней. С ленты взяли {b}: этот заказ ждал дольше всех.', 'From the pile {a} was taken: this item arrived last. From the belt {b} was taken: this order had waited longest.'),
  tookBroken: bi('Из стопки взяли {a}, и с ленты тоже взяли {b}, то есть последний пришедший заказ. Заказ {old} ждёт с самого начала, и пока заказы приходят, его очередь не наступит: так ломается очередь, которую обслуживают как стопку.', 'From the pile {a} was taken, and from the belt {b} as well, that is, the order that arrived last. Order {old} has waited since the very start, and as long as orders keep coming, its turn will never arrive: this is how a queue breaks when it is served like a pile.'),
  empty: bi('Брать нечего: обе структуры пусты.', 'There is nothing to take: both structures are empty.'),
  callFirst: bi('Вызван fact(4). Чтобы ответить, ему нужен результат fact(3).', 'fact(4) is called. To answer, it needs the result of fact(3).'),
  callAdded: bi('fact({n}) не может ответить сразу и вызывает fact({m}): новый вызов ложится на верх стека, а fact({n}) ждёт под ним.', 'fact({n}) cannot answer at once and calls fact({m}): the new call goes onto the top of the stack, and fact({n}) waits beneath it.'),
  callBase: bi('fact(1) отвечает сразу, поэтому глубже вызывать нечего. Теперь вызовы будут возвращаться сверху вниз.', 'fact(1) answers at once, so there is nothing deeper to call. Now the calls will return from the top down.'),
  callDeeper: bi('Глубже вызывать нечего: fact(1) отвечает сразу. Нажмите «Вернуть результат».', 'There is nothing deeper to call: fact(1) answers at once. Press “Return the result”.'),
  callNotYet: bi('Верхний вызов ещё не может вернуть результат: ему нужен вызов поменьше. Сначала дойдите до fact(1).', 'The top call cannot return a result yet: it needs a smaller call. First get down to fact(1).'),
  callDone: bi('Вызов {c} вернул {v} и снят с верха стека. Ответ получает вызов, лежащий под ним, то есть сделанный раньше.', 'The call {c} returned {v} and was taken off the top of the stack. The answer goes to the call lying beneath it, that is, the one made earlier.'),
  callAll: bi('Последним вернулся самый первый вызов: fact(4) = 24. Стек вызовов из модуля 6 устроен как эта стопка: вызов, сделанный последним, заканчивается первым.', 'The very first call returned last: fact(4) = 24. The call stack from module 6 works like this pile: the call made last finishes first.'),
};

function mountStackBelt(el: HTMLElement, ctx: WidgetCtx): Mounted {
  let next = 1;
  let pile: string[] = [];
  let belt: string[] = [];
  let takenPile: string[] = [];
  let takenBelt: string[] = [];
  let broken = false;
  let mode: 'items' | 'calls' = 'items';
  let calls: { n: number; got?: number }[] = [];
  let lastNew = '';

  const status = h('p.m11-status', { role: 'status', 'aria-live': 'polite' }, t(T.start));
  const pileBox = h('div.m11-pile', { role: 'list', 'aria-label': t(T.pile) });
  const beltBox = h('div.m11-belt', { role: 'list', 'aria-label': t(T.belt) });
  const outPile = h('p.m11-out');
  const outBelt = h('p.m11-out');
  const pileTitle = h('h4', {}, t(T.pile));
  const beltPanel = h('div.m11-panel', {}, h('h4', {}, t(T.belt)), beltBox, outBelt);
  const btnAdd = h('button.btn', { type: 'button', onclick: () => add() }, t(T.add));
  const btnTake = h('button.btn.btn-ghost', { type: 'button', onclick: () => take() }, t(T.take));
  const btnReset = h('button.btn.btn-ghost', { type: 'button', onclick: () => reset() }, t(T.reset));
  const modeSel = h('select', { onchange: (e: Event) => { mode = (e.target as HTMLSelectElement).value as 'items' | 'calls'; reset(); } },
    h('option', { value: 'items' }, t(T.modeItems)), h('option', { value: 'calls' }, t(T.modeCalls))) as HTMLSelectElement;
  const brk = h('input', { type: 'checkbox', onchange: (e: Event) => { broken = (e.target as HTMLInputElement).checked; reset(); } }) as HTMLInputElement;
  const brkLabel = h('label.m11-check', {}, brk, t(T.broken));

  el.append(h('div.m11-w', {},
    h('div.m11-knobs', {}, h('label.m11-knob', {}, t(T.mode), modeSel), brkLabel),
    h('div.m11-buttons', {}, btnAdd, btnTake, btnReset),
    h('div.m11-pair', {}, h('div.m11-panel', {}, pileTitle, pileBox, outPile), beltPanel),
    status));

  function reset() {
    next = 1; pile = []; belt = []; takenPile = []; takenBelt = []; calls = []; lastNew = '';
    status.textContent = t(mode === 'calls' ? T.startCalls : T.start);
    draw();
  }

  function add() {
    if (mode === 'calls') {
      if (calls.length && calls[calls.length - 1].n === 1) return void (status.textContent = t(T.callDeeper));
      if (calls.some((c) => c.got !== undefined)) return void (status.textContent = t(T.callDeeper));
      const n = 4 - calls.length;
      calls.push({ n });
      lastNew = `fact(${n})`;
      status.textContent = n === 1 ? t(T.callBase) : calls.length > 1 ? t(fmt(T.callAdded, { n: n + 1, m: n })) : t(T.callFirst);
      draw();
      return;
    }
    const x = `R${next++}`;
    pile.push(x);
    belt.push(x);
    lastNew = x;
    status.textContent = t(fmt(T.added, { x }));
    draw();
  }

  function take() {
    if (mode === 'calls') {
      if (!calls.length) return void (status.textContent = t(T.empty));
      const top = calls[calls.length - 1];
      if (top.n !== 1 && top.got === undefined) return void (status.textContent = t(T.callNotYet));
      calls.pop();
      const v = top.n === 1 ? 1 : top.n * (top.got as number);
      if (calls.length) calls[calls.length - 1].got = v;
      lastNew = '';
      status.textContent = calls.length ? t(fmt(T.callDone, { c: `fact(${top.n})`, v })) : t(T.callAll);
      if (!calls.length) { ctx.record({ kind: 'x.csintro.stackbelt.calls' } as never); ctx.complete(); }
      draw();
      return;
    }
    if (!pile.length) return void (status.textContent = t(T.empty));
    const a = pile.pop()!;
    const b = broken ? belt.pop()! : belt.shift()!;
    takenPile.push(a);
    takenBelt.push(b);
    lastNew = '';
    status.textContent = broken && belt.length ? t(fmt(T.tookBroken, { a, b, old: belt[0] })) : t(fmt(T.took, { a, b }));
    if (takenPile.length >= 3) { ctx.record({ kind: 'x.csintro.stackbelt.taken', broken } as never); ctx.complete(); }
    draw();
  }

  function draw() {
    const calling = mode === 'calls';
    pileTitle.textContent = t(calling ? T.calls : T.pile);
    btnAdd.textContent = t(calling ? T.addCall : T.add);
    btnTake.textContent = t(calling ? T.takeCall : T.take);
    beltPanel.hidden = calling;
    brkLabel.hidden = calling;
    const items = calling ? calls.map((c) => `fact(${c.n})${c.got !== undefined ? ` ← ${c.got}` : ''}`) : pile;
    pileBox.replaceChildren(...items.map((x, i) => {
      const top = i === items.length - 1;
      const fresh = lastNew !== '' && x.split(' ')[0] === lastNew;
      return h(`div.m11-item${top ? '.is-top' : ''}${fresh ? '.is-new' : ''}`, { role: 'listitem' }, x, top ? h('span.m11-end', {}, ` · ${t(T.top)}`) : null);
    }));
    beltBox.replaceChildren(
      h('span.m11-end', {}, `${t(broken ? T.frontBroken : T.front)} ←`),
      ...belt.map((x, i) => h(`span.m11-item${(broken ? i === belt.length - 1 : i === 0) ? '.is-top' : ''}${x === lastNew ? '.is-new' : ''}`, { role: 'listitem' }, x)),
      h('span.m11-end', {}, `← ${t(broken ? T.backBroken : T.back)}`));
    outPile.textContent = calling ? '' : t(fmt(T.takenPile, { xs: takenPile.join(', ') || t(T.none) }));
    outBelt.textContent = t(fmt(T.takenBelt, { xs: takenBelt.join(', ') || t(T.none) }));
  }

  reset();
  return {
    dispose: () => el.replaceChildren(),
    describe: () => [outPile.textContent, outBelt.textContent, status.textContent].filter(Boolean).join(' '),
  };
}

export const stackbeltWidget: WidgetReg = {
  id: 'csintro.stackbelt',
  mount: (el, _props, ctx) => mountStackBelt(el, ctx),
};
