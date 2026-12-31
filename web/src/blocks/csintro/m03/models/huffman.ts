// csintro.huffman — «Дерево Хаффмана» (plan, module 3, lesson 3.5). The
// letters of a phrase lie on the table as cards with their counts. One step
// takes the two lightest cards and joins them under a new card that weighs
// their sum; the tree grows from the bottom up until one card is left. Then
// the codes are read off the tree (left 0, right 1), and the line at the
// bottom compares the length of the coded phrase with eight bits per letter.
// The break joins the two heaviest cards instead: the codes still decode, but
// the coded phrase gets longer.

import { h } from '../../../../core/dom';
import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface HNode {
  id: number;
  w: number;
  /** The letter of a leaf, or null. */
  ch: string | null;
  kids?: [HNode, HNode];
}

export interface HS {
  pool: HNode[];
  /** Codes once one card is left. */
  codes: Record<string, string> | null;
  bits: number | null;
  merged: [HNode, HNode] | null;
  total: number;
  leaves: string[];
}

export function counts(txt: string): [string, number][] {
  const m = new Map<string, number>();
  for (const ch of txt) m.set(ch, (m.get(ch) ?? 0) + 1);
  return [...m.entries()];
}

const lighter = (a: HNode, b: HNode) => a.w - b.w || a.id - b.id;

/** All merges of the phrase: the pool before each merge and the pair merged. */
export function huffmanSteps(txt: string, heavy = false): { pools: HNode[][]; pairs: [HNode, HNode][] } {
  let id = 0;
  let pool: HNode[] = counts(txt).map(([ch, w]) => ({ id: id++, w, ch }));
  const pools = [pool];
  const pairs: [HNode, HNode][] = [];
  while (pool.length > 1) {
    const sorted = [...pool].sort(lighter);
    const [a, b] = heavy ? [sorted[sorted.length - 2], sorted[sorted.length - 1]] : [sorted[0], sorted[1]];
    const node: HNode = { id: id++, w: a.w + b.w, ch: null, kids: [a, b] };
    pool = [...pool.filter((x) => x !== a && x !== b), node];
    pools.push(pool);
    pairs.push([a, b]);
  }
  return { pools, pairs };
}

export function codesOf(root: HNode): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (n: HNode, code: string) => {
    if (n.ch !== null) out[n.ch] = code || '0';
    else { walk(n.kids![0], code + '0'); walk(n.kids![1], code + '1'); }
  };
  walk(root, '');
  return out;
}

export const codedBits = (txt: string, codes: Record<string, string>) => [...txt].reduce((s, ch) => s + codes[ch].length, 0);

/** Leaves in the order the final tree draws them, so that no branches cross. */
function leafOrder(root: HNode): string[] {
  const out: string[] = [];
  const walk = (n: HNode): void => { if (n.ch !== null) out.push(n.ch); else { walk(n.kids![0]); walk(n.kids![1]); } };
  walk(root);
  return out;
}

export const PHRASES = ['abracadabra', 'mississippi', 'banana bandana', 'tram tram tram'];
export const MAX_LEN = 24;
export const show = (ch: string) => (ch === ' ' ? '␣' : ch);

export function huffmanRun(p: Params, broken: Set<string>): Frame<HS>[] {
  const txt = String(p.text ?? 'abracadabra') || 'a';
  const heavy = broken.has('heavy');
  const { pools, pairs } = huffmanSteps(txt, heavy);
  const steps = Math.min(Number(p.steps ?? 0), pairs.length);
  const leaves = leafOrder(pools[pools.length - 1][0]);
  const total = [...txt].length;
  const frames: Frame<HS>[] = [{
    id: 'table', focus: 'cards',
    caption: fmt(bi('На столе {n} {w}, по одной на каждую разную букву фразы «{t}». Число на карточке показывает, сколько раз буква встречается во фразе. Нажмите «Соединить две самые лёгкие».', 'There are {n} {we} on the table, one for each different letter of the phrase “{t}”. The number on a card is how many times the letter occurs. Press “Join the two lightest”.'), { n: pools[0].length, w: pluralRu(pools[0].length, ['карточка', 'карточки', 'карточек']), we: pools[0].length === 1 ? 'card' : 'cards', t: txt }),
    state: { pool: pools[0], codes: null, bits: null, merged: null, total, leaves },
  }];
  for (let k = 0; k < steps; k++) {
    const [a, b] = pairs[k];
    const name = (x: HNode) => (x.ch !== null ? `«${show(x.ch)}» (${x.w})` : `${x.w}`);
    frames.push({
      id: `m${k}`, focus: 'cards',
      caption: heavy
        ? fmt(bi('Соединяем две самые тяжёлые карточки, {a} и {b}, под новой карточкой весом {s}. Так делать не следует: лёгкие буквы останутся внизу, и их коды выйдут длинными.', 'We join the two heaviest cards, {a} and {b}, under a new card weighing {s}. This is the wrong way: the light letters stay at the bottom, and their codes come out long.'), { a: name(a), b: name(b), s: a.w + b.w })
        : fmt(bi('Две самые лёгкие карточки, {a} и {b}, встают под новую карточку весом {s}. Чем раньше буква попала под карточку, тем глубже она окажется в дереве и тем длиннее будет её код.', 'The two lightest cards, {a} and {b}, go under a new card weighing {s}. The earlier a letter goes under a card, the deeper it ends up in the tree and the longer its code will be.'), { a: name(a), b: name(b), s: a.w + b.w }),
      state: { pool: pools[k + 1], codes: null, bits: null, merged: [a, b], total, leaves },
    });
  }
  if (steps === pairs.length) {
    const codes = codesOf(pools[pools.length - 1][0]);
    const bits = codedBits(txt, codes);
    frames.push({
      id: 'codes', focus: 'codes',
      caption: fmt(bi('На столе осталась одна карточка, и она стала корнем дерева. Путь от корня к букве даёт код этой буквы: шаг влево означает 0, а шаг вправо означает 1. Фраза из {n} {w} занимает {b} бит, а при восьми битах на букву заняла бы {a} бит. Ни один код не служит началом другого, поэтому биты читаются без разделителей.', 'One card is left on the table, and it has become the root of the tree. The path from the root to a letter gives that letter’s code: a step left means 0, and a step right means 1. The phrase of {n} letters takes {b} bits, while at eight bits per letter it would take {a}. No code is the beginning of another, so the bits are read without separators.'), { n: total, w: pluralRu(total, ['буквы', 'букв', 'букв']), b: bits, a: total * 8 }),
      state: { pool: pools[pools.length - 1], codes, bits, merged: null, total, leaves },
    });
  }
  return frames;
}

/** The coded length of the right tree and the wrong one, for the break's question. */
export function lengths(txt: string): { right: number; heavy: number } {
  const len = (heavy: boolean) => { const { pools } = huffmanSteps(txt, heavy); return codedBits(txt, codesOf(pools[pools.length - 1][0])); };
  return { right: len(false), heavy: len(true) };
}

export const huffmanScene: Scene<HS> = {
  id: 'csintro.huffman',
  title: bi('Дерево Хаффмана', 'The Huffman tree'),
  summary: bi(
    'Буквы фразы лежат на столе карточками с числом повторов. Каждый шаг соединяет две самые лёгкие карточки под новой, дерево растёт снизу вверх, а когда остаётся одна карточка, по дереву читаются коды букв: частым буквам достаются короткие коды.',
    'The letters of a phrase lie on the table as cards with their counts. Each step joins the two lightest cards under a new one, the tree grows from the bottom up, and when one card is left the letters’ codes are read off the tree: frequent letters get short codes.'),
  legend: [
    { cls: 'sw-warn', text: bi('две карточки, соединённые на этом шаге', 'the two cards joined at this step') },
    { cls: 'sw-ok', text: bi('карточки, которые ещё лежат на столе', 'the cards still lying on the table') },
  ],
  knobs: [
    { id: 'text', label: bi('Фраза', 'Phrase'), kind: 'choice', default: 'abracadabra', hidden: true },
    { id: 'steps', label: bi('Соединений', 'Joins'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [
    { id: 'merge', label: bi('Соединить две самые лёгкие', 'Join the two lightest'), apply: (p) => ({ ...p, steps: Number(p.steps ?? 0) + 1 }), when: (p) => Number(p.steps ?? 0) < counts(String(p.text ?? 'abracadabra')).length - 1 },
    { id: 'all', label: bi('Достроить дерево', 'Finish the tree'), apply: (p) => ({ ...p, steps: 99 }), when: (p) => Number(p.steps ?? 0) < counts(String(p.text ?? 'abracadabra')).length - 1 },
    { id: 'reset', label: bi('Разложить карточки заново', 'Lay the cards out again'), apply: (p) => ({ ...p, steps: 0 }) },
  ],
  breaks: [{ id: 'heavy', label: bi('Соединять две самые тяжёлые карточки, а не лёгкие', 'Join the two heaviest cards instead of the lightest') }],
  breakTitle: bi('Сломать: неверный выбор пары', 'Break it: the wrong choice of pair'),
  asks: [{
    id: 'heavy',
    prompt: bi('Дерево построят, соединяя каждый раз две самые тяжёлые карточки. Какой станет длина закодированной фразы?', 'The tree will be built by always joining the two heaviest cards. How long will the coded phrase be?'),
    options: [{ id: 'longer', text: bi('Длиннее, чем у дерева из лёгких пар', 'Longer than with the tree of light pairs') }, { id: 'same', text: bi('Такой же: дерево всё равно содержит все буквы', 'The same: the tree still holds all the letters') }, { id: 'shorter', text: bi('Короче', 'Shorter') }],
    trigger: (c) => c.kind === 'break' && c.id === 'heavy' && c.on,
    resolve: (_f, p) => { const l = lengths(String(p.text ?? 'abracadabra')); return l.heavy > l.right ? 'longer' : l.heavy === l.right ? 'same' : 'shorter'; },
    why: bi('Карточка, соединённая раньше, оказывается глубже. Если первыми соединять частые буквы, то длинные коды достанутся им, а повторяются эти буквы чаще всего.', 'A card joined earlier ends up deeper. If the frequent letters are joined first, the long codes go to them, and those letters repeat most often.'),
  }],
  cards: {
    cards: { title: bi('Карточки на столе', 'The cards on the table'), what: bi('Каждая карточка обозначает букву с числом её повторов или уже собранное поддерево с суммой весов. Самые лёгкие карточки соединяются первыми.', 'Each card stands for a letter with its count, or for a subtree already built, with the sum of the weights. The lightest cards are joined first.'), who: bi('Карточки соединяет кнопка «Соединить две самые лёгкие».', 'The button “Join the two lightest” joins the cards.'), whoLabel: bi('Как соединить', 'How to join them') },
    tree: { title: bi('Дерево', 'The tree'), what: bi('Дерево растёт снизу вверх: буквы стоят внизу, а корень наверху. Глубина буквы равна длине её кода.', 'The tree grows from the bottom up: the letters are at the bottom, and the root is at the top. A letter’s depth equals the length of its code.'), who: bi('Каждый шаг кладёт одну новую карточку над двумя прежними.', 'Each step puts one new card over two earlier ones.'), whoLabel: bi('Как растёт', 'How it grows') },
    codes: { title: bi('Коды и длина', 'The codes and the length'), what: bi('Код буквы записывает путь к ней от корня: шаг влево даёт 0, а шаг вправо даёт 1. Длина фразы в битах равна сумме длин кодов всех её букв, а рядом для сравнения показана длина при восьми битах на букву, как в ASCII.', 'A letter’s code records the path to it from the root: a step left gives 0, and a step right gives 1. The length of the phrase in bits is the sum of the code lengths of all its letters, and next to it, for comparison, is the length at eight bits per letter, as in ASCII.'), who: bi('Коды появляются, когда на столе остаётся одна карточка.', 'The codes appear when one card is left on the table.'), whoLabel: bi('Когда появляются', 'When they appear') },
  },
  size: (n) => (n ? { w: 380, h: 480 } : { w: 860, h: 400 }),
  run: (p, broken) => huffmanRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const W = n ? 360 : 820;
    const slot = W / Math.max(1, st.leaves.length);
    const baseY = n ? 300 : 280, rowH = n ? 34 : 40;
    const xOf = new Map<number, number>();
    const height = (x: HNode): number => (x.ch !== null ? 0 : 1 + Math.max(height(x.kids![0]), height(x.kids![1])));
    const place = (x: HNode): number => {
      const val = x.ch !== null ? 10 + slot * (st.leaves.indexOf(x.ch) + 0.5) : (place(x.kids![0]) + place(x.kids![1])) / 2;
      xOf.set(x.id, val);
      return val;
    };
    st.pool.forEach(place);
    const merged = new Set(st.merged?.map((x) => x.id) ?? []);
    const tree = el('tree', huffmanScene, '');
    const draw = (x: HNode, depthFromTop: number | null) => {
      const hx = xOf.get(x.id)!, hy = baseY - height(x) * rowH;
      if (x.kids) {
        x.kids.forEach((k, i) => {
          const kx = xOf.get(k.id)!, ky = baseY - height(k) * rowH;
          tree.append(line([hx, hy + 12], [kx, ky - 12], 'wire-thin'));
          if (st.codes) tree.append(text((hx + kx) / 2 + (i ? 6 : -10), (hy + ky) / 2, String(i), 'dx-mono dx-small dx-muted'));
          draw(k, depthFromTop === null ? null : depthFromTop + 1);
        });
      }
      const cw = Math.min(46, slot - 4);
      const cls = merged.has(x.id) ? 'box-warn' : st.pool.includes(x) ? 'box-ok' : 'box';
      tree.append(rect(hx - cw / 2, hy - 13, cw, 26, cls, 5));
      tree.append(text(hx, hy + 5, x.ch !== null ? `${show(x.ch)}:${x.w}` : String(x.w), 'dx-mono dx-small', 0, 'middle'));
    };
    st.pool.forEach((x) => draw(x, null));
    g.append(el('cards', huffmanScene, '', text(10, 18, t(fmt(bi('на столе карточек: {n}', 'cards on the table: {n}'), { n: st.pool.length })), 'dx-small dx-muted')));
    g.append(tree);
    if (st.codes) {
      const cy = baseY + 36;
      const grp = el('codes', huffmanScene, '');
      st.leaves.forEach((ch) => grp.append(text(10 + slot * (st.leaves.indexOf(ch) + 0.5), cy, st.codes![ch], 'dx-mono dx-small', 0, 'middle')));
      grp.append(text(10, cy + 34, t(fmt(bi('кодом Хаффмана: {b} бит · по 8 бит на букву: {a} бит', 'Huffman code: {b} bits · 8 bits per letter: {a} bits'), { b: st.bits!, a: st.total * 8 })), 'dx-small'));
      g.append(grp);
    }
  },
  below(_f, p, api) {
    const set = (val: string) => api.change({ kind: 'param', id: 'text', value: [...val].slice(0, MAX_LEN).join('') || 'a' }, { steps: 0 });
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Фраза (до 24 знаков; чтобы разложить карточки, нажмите Enter)', 'Phrase (up to 24 characters; press Enter to lay out the cards)'))),
      h('div.dx-cmds', {},
        h('input.dx-text', { type: 'text', value: String(p.text ?? ''), maxlength: MAX_LEN, 'aria-label': t(bi('Фраза для дерева', 'Phrase for the tree')), 'data-dx-key': 'h-text', onchange: (e: Event) => set((e.target as HTMLInputElement).value) }),
        ...PHRASES.map((w) => h('button.btn.small', { type: 'button', 'data-dx-key': `h-${w}`, 'aria-pressed': String(p.text === w), onclick: () => set(w) }, w))));
  },
  delta(_a, next, c, _p0, p1) {
    if (c.kind === 'break') {
      const l = lengths(String(p1.text ?? 'abracadabra'));
      return c.on ? fmt(bi('Теперь первыми соединяются тяжёлые карточки: готовая фраза займёт {h} бит вместо {r}.', 'Now the heavy cards are joined first: the finished phrase will take {h} bits instead of {r}.'), { h: l.heavy, r: l.right }) : bi('Снова соединяются самые лёгкие карточки.', 'The lightest cards are joined again.');
    }
    if (c.kind === 'param' && c.id === 'text') return bi('Для новой фразы карточки разложены заново.', 'The cards are laid out again for the new phrase.');
    void next;
    return null;
  },
  jump: (_c, frames) => frames.length - 1,
  done: bi('Включите поломку и сравните длину фразы с деревом из лёгких пар, а потом впишите свою фразу, где одна буква повторяется гораздо чаще остальных.', 'Turn on the break and compare the phrase’s length with the tree of light pairs, then type a phrase of your own where one letter repeats far more often than the others.'),
};
