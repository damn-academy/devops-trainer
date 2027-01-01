// csintro.parser — «Разборщик» (plan, module 20, lesson 20.2). The string
// of an expression lies at the top as a row of characters. The tokenizer, a
// two-state automaton of module 14, walks along it: a pointer moves under
// the characters, the automaton's current state lights up, and each finished
// token drops into the tray as a card. Then the recursive parser builds the
// tree from the cards: every node appears at the moment its grammar rule
// finishes it, so multiplication ends up below addition. Last, the
// interpreter computes the tree from the leaves up, and each value climbs to
// its parent. The knob chooses the expression; «Сломать» gives every sign the
// same priority, and the tree and its value change while Python's answer
// stays the same.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { evaluate, parse, postOrder, tokenize, type AutoState, type Node, type Tok } from '../core';

export const EXPRS: Record<string, string> = {
  e1: '2 + 3 * (4 - 1)',
  e2: '7 + 6 * 2 - 1',
  e3: '(2 + 3) * 4',
  e4: '8 - 3 - 2',
  e5: '12 / 4 / 3',
};

export interface PS {
  src: string;
  phase: 'start' | 'tokens' | 'tree' | 'eval' | 'done';
  /** Characters read so far and the automaton state. */
  pos: number;
  state: AutoState;
  toks: Tok[];
  /** The index of the token just given out. */
  fresh?: number;
  /** Nodes built so far (by id) and the node just built or computed. */
  built: number[];
  hot?: number;
  values: Record<number, number>;
  tree?: Node;
  flat: boolean;
  value?: number;
  python?: number;
}

export const fmtNum = (v: number, lang: 'ru' | 'en') => {
  const s = String(Math.round(v * 1000) / 1000);
  return (lang === 'ru' ? s.replace('.', ',') : s).replace('-', '−');
};
const num = (v: number): Bi => bi(fmtNum(v, 'ru'), fmtNum(v, 'en'));
export const sign = (op: string) => (op === '-' ? '−' : op === '*' ? '×' : op === '/' ? '÷' : '+');
const OPNAME: Record<string, Bi> = { '+': bi('сложения', 'addition'), '-': bi('вычитания', 'subtraction'), '*': bi('умножения', 'multiplication'), '/': bi('деления', 'division') };

export function exprText(n: Node): string {
  if (n.kind === 'num') return String(n.value);
  const side = (c: Node) => (c.kind === 'op' ? `(${exprText(c)})` : exprText(c));
  return `${side(n.left)} ${sign(n.op)} ${side(n.right)}`;
}

export function parserRun(p: Params, broken: Set<string>): Frame<PS>[] {
  const src = EXPRS[String(p.expr)] ?? EXPRS.e1;
  const flat = broken.has('flat');
  const tk = tokenize(src);
  const pr = parse(tk.tokens, flat);
  const tree = pr.tree!;
  const python = evaluate(parse(tk.tokens, false).tree!);
  const frames: Frame<PS>[] = [];
  const base: PS = { src, phase: 'start', pos: 0, state: 'start', toks: [], built: [], values: {}, flat };
  frames.push({ id: 'start', focus: 'source', state: base, caption: bi(
    `Разборщику дали строку «${src}». Для машины это пока только символы, такие же, как буквы в письме. Сначала лексический анализатор пройдёт по строке слева направо и разрежет её на лексемы: числа, знаки и скобки.`,
    `The parser has been given the string “${src}”. For the machine these are still just characters, like the letters of a letter. First the tokenizer walks along the string from left to right and cuts it into tokens: numbers, signs and brackets.`) });
  // ── tokens: one frame per token given out ──
  const toks: Tok[] = [];
  let spaceTold = false;
  for (const st of tk.steps) {
    for (const tok of st.emitted) {
      toks.push(tok);
      const s: PS = { ...base, phase: 'tokens', pos: tok.kind === 'num' ? st.pos : tok.to, state: st.to, toks: [...toks], fresh: toks.length - 1 };
      const hadSpace = !spaceTold && src.slice(0, s.pos).includes(' ');
      if (hadSpace) spaceTold = true;
      const spaceNote = hadSpace ? bi(' Пробелы автомат пропускает: лексемами они не становятся.', ' The automaton skips spaces: they do not become tokens.') : bi('', '');
      const cap = tok.kind === 'num'
        ? (tok.text.length > 1
          ? bi(`Автомат прочитал цифры ${tok.text} в состоянии «внутри числа», а на следующем символе понял, что число кончилось, вернулся в состояние «между лексемами» и выдал одну лексему-число ${tok.text}.`, `The automaton read the digits ${tok.text} in the state “inside a number”, and at the next character it saw that the number had ended, went back to the state “between tokens” and gave out one number token ${tok.text}.`)
          : bi(`Цифра ${tok.text} перевела автомат в состояние «внутри числа». Следующий символ уже не цифра, поэтому автомат вернулся в состояние «между лексемами» и выдал лексему-число ${tok.text}.`, `The digit ${tok.text} moved the automaton into the state “inside a number”. The next character is not a digit, so the automaton went back to “between tokens” and gave out the number token ${tok.text}.`))
        : tok.kind === 'op'
          ? bi(`Знак ${tok.text} в состоянии «между лексемами» сразу становится лексемой, и автомат остаётся в том же состоянии.`, `The sign ${tok.text} in the state “between tokens” becomes a token at once, and the automaton stays in the same state.`)
          : bi(`Скобка ${tok.text} тоже становится отдельной лексемой: по скобкам разборщик поймёт, какие части выражения собирать вместе.`, `The bracket ${tok.text} becomes a separate token too: the brackets tell the parser which parts of the expression belong together.`);
      frames.push({ id: `tok${toks.length}`, focus: 'automaton', state: s, caption: bi(cap.ru + spaceNote.ru, cap.en + spaceNote.en) });
    }
  }
  const tokDone: PS = { ...base, phase: 'tokens', pos: src.length, state: 'start', toks: [...toks] };
  frames.push({ id: 'tokens', focus: 'tokens', state: tokDone, caption: bi(
    `Строка превратилась в ${toks.length} лексем. Теперь работает разборщик: он читает лексемы по грамматике и строит из них дерево. ${flat ? 'В этом прогоне грамматика разборщика сломана: все знаки для него одного старшинства.' : 'По грамматике выражение состоит из слагаемых, соединённых знаками + и −, а слагаемое состоит из множителей, соединённых знаками × и ÷.'}`,
    `The string has become ${toks.length} tokens. Now the parser works: it reads the tokens by the grammar and builds a tree from them. ${flat ? 'In this run the parser’s grammar is broken: all signs have the same priority for it.' : 'By the grammar, an expression consists of terms joined by + and −, and a term consists of factors joined by × and ÷.'}`) });
  // ── tree: one frame per node built ──
  const built: number[] = [];
  for (const b of pr.built) {
    built.push(b.node.id);
    const s: PS = { ...tokDone, phase: 'tree', built: [...built], hot: b.node.id, tree };
    const n = b.node;
    let cap: Bi;
    if (n.kind === 'num') cap = bi(`Правило «множитель» прочитало лексему ${n.value} и сделало из неё лист дерева.`, `The rule “factor” read the token ${n.value} and made a leaf of the tree from it.`);
    else {
      const l = exprText(n.left), r = exprText(n.right);
      const opn = OPNAME[n.op];
      if (b.rule === 'term') cap = bi(`Правило «слагаемое» увидело знак ${sign(n.op)}, прочитало следующий множитель и собрало узел ${opn.ru}: слева ${l}, справа ${r}. Умножение и деление собираются внутри слагаемого, поэтому этот узел окажется ниже сложения и вычитания и выполнится раньше них.`, `The rule “term” saw the sign ${sign(n.op)}, read the next factor and built a node of ${opn.en}: ${l} on the left and ${r} on the right. Multiplication and division are collected inside a term, so this node ends up below addition and subtraction and is carried out before them.`);
      else if (b.rule === 'expr') cap = bi(`Правило «выражение» увидело знак ${sign(n.op)} и собрало узел ${opn.ru}: слева ${l}, справа ${r}. Знаки одного старшинства собираются слева направо, поэтому всё, что собрано раньше, уходит в левое поддерево.`, `The rule “expression” saw the sign ${sign(n.op)} and built a node of ${opn.en}: ${l} on the left and ${r} on the right. Signs of equal priority are collected from left to right, so everything built earlier goes into the left subtree.`);
      else cap = bi(`Сломанная грамматика не различает старшинство знаков, поэтому разборщик сразу собрал узел ${opn.ru} из того, что успел прочитать: слева ${l}, справа ${r}. Человек начал бы с умножения, а этот разборщик идёт строго слева направо.`, `The broken grammar does not tell the priority of signs apart, so the parser at once built a node of ${opn.en} from what it had read: ${l} on the left and ${r} on the right. A person would start with multiplication, but this parser goes strictly from left to right.`);
    }
    frames.push({ id: `node${b.node.id}`, focus: 'tree', state: s, caption: cap });
  }
  // ── eval: the interpreter, leaves first ──
  const values: Record<number, number> = {};
  for (const n of postOrder(tree)) if (n.kind === 'num') values[n.id] = n.value;
  const treeDone: PS = { ...tokDone, phase: 'tree', built: [...built], tree, values: { ...values } };
  frames.push({ id: 'tree', focus: 'tree', state: treeDone, caption: bi(
    `Дерево готово: в листьях стоят числа, в узлах знаки, а в корне ${tree.kind === 'op' ? `стоит узел ${OPNAME[tree.op].ru}` : 'стоит число'}, то есть действие, которое выполнится последним. Скобок в дереве нет, потому что их работу сделала форма дерева.`,
    `The tree is ready: numbers stand in the leaves, signs in the nodes, and at the root stands ${tree.kind === 'op' ? `the node of ${OPNAME[tree.op].en}` : 'a number'}, the operation carried out last. The tree has no brackets, because the shape of the tree has done their job.`) });
  for (const n of postOrder(tree)) {
    if (n.kind !== 'op') continue;
    values[n.id] = evaluate(n);
    const s: PS = { ...treeDone, phase: 'eval', values: { ...values }, hot: n.id };
    const a = evaluate(n.left), b = evaluate(n.right), v = values[n.id];
    frames.push({ id: `eval${n.id}`, focus: 'tree', state: s, caption: bi(
      `Интерпретатор вычисляет узел ${OPNAME[n.op].ru}. Значения обоих детей уже известны: ${fmtNum(a, 'ru')} ${sign(n.op)} ${fmtNum(b, 'ru')} = ${fmtNum(v, 'ru')}, и это число поднимается к родителю.`,
      `The interpreter computes the node of ${OPNAME[n.op].en}. The values of both children are already known: ${fmtNum(a, 'en')} ${sign(n.op)} ${fmtNum(b, 'en')} = ${fmtNum(v, 'en')}, and this number climbs to the parent.`) });
  }
  const value = evaluate(tree);
  const done: PS = { ...treeDone, phase: 'done', values: { ...values }, value, python, hot: tree.id };
  const same = Math.abs(value - python) < 1e-9;
  frames.push({
    id: 'done', focus: 'value', state: done,
    caption: same
      ? bi(`Значение выражения равно ${fmtNum(value, 'ru')}, и Python для этой строки печатает то же число. Порядок действий задала форма дерева, которую построила грамматика.`, `The value of the expression is ${fmtNum(value, 'en')}, and Python prints the same number for this string. The order of operations was set by the shape of the tree that the grammar built.`)
      : bi(`Дерево без старшинства знаков дало ${fmtNum(value, 'ru')}, а Python для той же строки печатает ${fmtNum(python, 'ru')}. Лексемы остались прежними, а ошиблась грамматика: она собрала дерево другой формы, и действия выполнились в другом порядке.`, `The tree without priorities gave ${fmtNum(value, 'en')}, while Python prints ${fmtNum(python, 'en')} for the same string. The tokens stayed the same; the grammar was wrong: it built a tree of a different shape, and the operations ran in a different order.`),
    ...(same ? {} : { stop: { tool: `python3 -c "print(${src})"\n${String(python)}`, note: bi('Так такую ошибку и замечают: собственный калькулятор расходится с эталоном на выражении, где порядок действий важен. В лабораторной модуля проверка сравнит ваш калькулятор с функцией `eval` из Python на ста таких строках.', 'This is how such a bug is noticed: your own calculator disagrees with a reference on an expression where the order of operations matters. In the module’s lab the check compares your calculator with Python’s `eval` function on a hundred such strings.') } }),
  });
  return frames;
}

// ── drawing ──

interface Lay { W: number; H: number; srcY: number; autoX: number; autoY: number; trayX: number; trayY: number; trayW: number; treeY: number; treeH: number; cw: number }

function layout(narrow: boolean): Lay {
  return narrow
    ? { W: 380, H: 650, srcY: 18, autoX: 46, autoY: 100, trayX: 26, trayY: 218, trayW: 330, treeY: 338, treeH: 260, cw: 22 }
    : { W: 860, H: 470, srcY: 18, autoX: 20, autoY: 104, trayX: 360, trayY: 108, trayW: 480, treeY: 222, treeH: 200, cw: 30 };
}

function positions(tree: Node, L: Lay): Map<number, [number, number]> {
  const order: Node[] = [];
  const depth = new Map<number, number>();
  const walk = (n: Node, d: number) => {
    depth.set(n.id, d);
    if (n.kind === 'op') walk(n.left, d + 1);
    order.push(n);
    if (n.kind === 'op') walk(n.right, d + 1);
  };
  walk(tree, 0);
  const maxD = Math.max(...depth.values());
  const pos = new Map<number, [number, number]>();
  const left = 34, right = L.W - 90;
  order.forEach((n, i) => {
    const x = order.length === 1 ? L.W / 2 : left + (i * (right - left)) / (order.length - 1);
    const y = L.treeY + 24 + (depth.get(n.id)! * (L.treeH - 40)) / Math.max(1, maxD);
    pos.set(n.id, [x, y]);
  });
  return pos;
}

function* nodes(n: Node): Generator<Node> {
  yield n;
  if (n.kind === 'op') {
    yield* nodes(n.left);
    yield* nodes(n.right);
  }
}

export const parserScene: Scene<PS> = {
  id: 'csintro.parser',
  title: bi('Разборщик', 'The parser'),
  summary: bi(
    'Строка выражения проходит три стадии. Автомат лексического анализатора режет её на лексемы, разборщик собирает из лексем дерево по грамматике, в которой умножение старше сложения, а интерпретатор вычисляет дерево от листьев к корню. Янтарным выделено то, что появилось на текущем шаге, а зелёные таблички показывают вычисленные значения узлов.',
    'The string of an expression goes through three stages. The tokenizer’s automaton cuts it into tokens, the parser builds a tree from the tokens by a grammar in which multiplication comes before addition, and the interpreter computes the tree from the leaves to the root. Amber marks what appeared at the current step, and the green labels show the computed values of the nodes.'),
  legend: [
    { cls: 'sw-warn', text: bi('появилось на этом шаге', 'appeared at this step') },
    { cls: 'sw-ok', text: bi('вычисленное значение узла', 'the computed value of a node') },
  ],
  knobs: [{ id: 'expr', label: bi('Какое выражение разбирает программа', 'Which expression the program parses'), kind: 'choice', default: 'e1', options: Object.entries(EXPRS).map(([id, s]) => ({ id, label: bi(s, s) })) }],
  breaks: [{ id: 'flat', label: bi('Разборщик забыл, что умножение и деление выполняются раньше сложения и вычитания', 'The parser forgot that multiplication and division come before addition and subtraction') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите первый разбор до конца.', 'The break opens once you have watched the first parse to the end.'),
  asks: [{
    id: 'root',
    prompt: bi('Какой знак окажется в корне дерева выражения 7 + 6 × 2 − 1, то есть выполнится последним?', 'Which sign ends up at the root of the tree of 7 + 6 × 2 − 1, that is, is carried out last?'),
    options: [{ id: '-', text: bi('вычитание', 'subtraction') }, { id: '+', text: bi('сложение', 'addition') }, { id: '*', text: bi('умножение', 'multiplication') }],
    trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'expr' && c.value === 'e2' && !broken?.has('flat'),
    resolve: (frames) => {
      const tr = frames[frames.length - 1].state.tree;
      return tr && tr.kind === 'op' ? tr.op : '-';
    },
    why: bi('Сложение и вычитание одного старшинства и собираются слева направо, поэтому сначала собирается 7 + 6 × 2, а вычитание единицы, которое стоит правее, оказывается в корне.', 'Addition and subtraction have equal priority and are collected from left to right, so 7 + 6 × 2 is built first, and the subtraction of one, which stands further right, ends up at the root.'),
  }],
  cards: {
    source: { title: bi('Строка выражения', 'The expression string'), what: bi('Текст, который ввёл человек. Для программы это последовательность символов, и смысла у неё пока нет.', 'The text a person typed. For the program it is a sequence of characters that has no meaning yet.'), who: bi('Ручка «Какое выражение разбирает программа».', 'The knob “Which expression the program parses”.'), whoLabel: bi('Что меняет', 'What changes it') },
    automaton: { title: bi('Автомат лексического анализатора', 'The tokenizer’s automaton'), what: bi('Конечный автомат из модуля 14 с двумя состояниями: «между лексемами» и «внутри числа». Цифра в первом состоянии начинает число, а любой другой символ во втором состоянии заканчивает его.', 'A finite automaton of module 14 with two states: “between tokens” and “inside a number”. A digit in the first state begins a number, and any other character in the second state ends it.'), who: bi('В уроке вы напишете его функцией `tokens`.', 'In the lesson you write it as the function `tokens`.'), whoLabel: bi('Где в коде', 'Where in code') },
    tokens: { title: bi('Лексемы', 'Tokens'), what: bi('Кусочки строки, с которыми работает разборщик: числа, знаки и скобки. Пробелов среди них нет.', 'The pieces of the string the parser works with: numbers, signs and brackets. There are no spaces among them.'), who: bi('Выдаёт автомат, по одной лексеме за раз.', 'The automaton gives them out, one token at a time.') },
    tree: { title: bi('Дерево разбора', 'The parse tree'), what: bi('В листьях стоят числа, в узлах знаки. Чем ниже узел, тем раньше выполняется его действие, поэтому форма дерева задаёт порядок действий без скобок.', 'Numbers stand in the leaves, signs in the nodes. The lower a node, the earlier its operation runs, so the shape of the tree sets the order of operations without brackets.'), who: bi('Строит рекурсивный разборщик по грамматике; в уроке это функция `parse`.', 'The recursive parser builds it by the grammar; in the lesson it is the function `parse`.') },
    value: { title: bi('Значение и проверка', 'The value and the check'), what: bi('Число, которое интерпретатор получил в корне, и число, которое печатает Python для той же строки.', 'The number the interpreter got at the root, and the number Python prints for the same string.'), who: bi('Интерпретатор, функция `evaluate` урока 20.3.', 'The interpreter, the function `evaluate` of lesson 20.3.') },
  },
  size: (narrow) => { const L = layout(narrow); return { w: L.W, h: L.H }; },
  run: parserRun,
  draw(g, f, v) {
    const s = f.state;
    const L = layout(v.narrow);
    // The source string as a row of character cells; the part already read is pale.
    const chars = [...s.src];
    const x0 = Math.max(10, (L.W - chars.length * L.cw) / 2);
    const cells = chars.flatMap((c, i) => {
      const read = s.phase !== 'start' && i < s.pos;
      return [rect(x0 + i * L.cw, L.srcY, L.cw - 2, 34, read ? 'box pale' : 'box', 3), text(x0 + i * L.cw + (L.cw - 2) / 2, L.srcY + 23, c === ' ' ? '·' : c, 'dx-mono', 0, 'middle')];
    });
    const ptr = s.phase === 'tokens' && s.fresh !== undefined ? [line([x0 + s.pos * L.cw - 1, L.srcY - 6], [x0 + s.pos * L.cw - 1, L.srcY + 42], 'beam')] : [];
    g.append(el('source', parserScene, '', ...cells, ...ptr, text(x0, L.srcY + 56, t(bi('строка, которую ввёл человек', 'the string a person typed')), 'dx-small dx-muted')));
    // The automaton: two states, the current one lit.
    const active = s.phase === 'tokens' || s.phase === 'start';
    const st = (x: number, label: Bi, on: boolean) => [rect(x, L.autoY, 128, 44, on && active ? 'box-proc' : 'box', 22), text(x + 64, L.autoY + 27, t(label), 'dx-small', 0, 'middle')];
    g.append(el('automaton', parserScene, active ? '' : 'pale',
      ...st(L.autoX, bi('между лексемами', 'between tokens'), s.state === 'start'),
      ...st(L.autoX + 160, bi('внутри числа', 'inside a number'), s.state === 'num'),
      line([L.autoX + 128, L.autoY + 14], [L.autoX + 160, L.autoY + 14], 'wire'),
      line([L.autoX + 160, L.autoY + 32], [L.autoX + 128, L.autoY + 32], 'wire'),
      text(L.autoX + 144, L.autoY - 4, t(bi('цифра', 'digit')), 'dx-small dx-muted', 0, 'middle'),
      text(L.autoX + 144, L.autoY + 58, t(bi('не цифра', 'not a digit')), 'dx-small dx-muted', 0, 'middle'),
      text(L.autoX, L.autoY + 84, t(bi('лексический анализатор', 'the tokenizer')), 'dx-small dx-muted')));
    // The tray of token cards.
    const per = Math.max(1, Math.floor(L.trayW / 48));
    const cards = s.toks.flatMap((tok, i) => {
      const x = L.trayX + (i % per) * 48, y = L.trayY + Math.floor(i / per) * 40;
      return [rect(x, y, 42, 32, i === s.fresh ? 'box-warn' : 'box', 5), text(x + 21, y + 21, tok.text, 'dx-mono', 0, 'middle')];
    });
    g.append(el('tokens', parserScene, s.toks.length ? '' : 'pale', rect(L.trayX - 6, L.trayY - 8, L.trayW + 6, 88, 'box pale', 6), ...cards,
      text(L.trayX, L.trayY + 96, t(bi(`лексемы: ${s.toks.length}`, `tokens: ${s.toks.length}`)), 'dx-small dx-muted')));
    // The tree: nodes appear as they are built; values sit beside computed nodes.
    if (s.tree && s.built.length) {
      const pos = positions(s.tree, L);
      const have = new Set(s.built);
      const parts: SVGElement[] = [];
      for (const n of nodes(s.tree)) {
        if (!have.has(n.id) || n.kind !== 'op') continue;
        for (const c of [n.left, n.right]) if (have.has(c.id)) parts.push(line(pos.get(n.id)!, pos.get(c.id)!, 'wire'));
      }
      for (const n of nodes(s.tree)) {
        if (!have.has(n.id)) continue;
        const [x, y] = pos.get(n.id)!;
        parts.push(rect(x - 18, y - 16, 36, 32, n.id === s.hot ? 'box-warn' : n.kind === 'op' ? 'box-proc' : 'box', 16), text(x, y + 6, n.kind === 'num' ? String(n.value) : sign(n.op), 'dx-mono', 0, 'middle'));
        const val = s.values[n.id];
        if (val !== undefined && n.kind === 'op') parts.push(rect(x + 20, y - 12, 52, 24, 'box-ok', 4), text(x + 46, y + 5, `= ${t(num(val))}`, 'dx-small', 0, 'middle'));
      }
      g.append(el('tree', parserScene, '', ...parts));
    } else g.append(el('tree', parserScene, 'pale', rect(20, L.treeY, L.W - 40, L.treeH, 'box pale', 8), text(L.W / 2, L.treeY + L.treeH / 2, t(bi('здесь появится дерево разбора', 'the parse tree will appear here')), 'dx-small dx-muted', 0, 'middle')));
    if (s.phase === 'done' && s.value !== undefined) {
      const ok = Math.abs(s.value - (s.python ?? s.value)) < 1e-9;
      const msg = ok ? bi(`значение ${fmtNum(s.value, 'ru')}, Python: ${fmtNum(s.python!, 'ru')}`, `value ${fmtNum(s.value, 'en')}, Python: ${fmtNum(s.python!, 'en')}`) : bi(`дерево дало ${fmtNum(s.value, 'ru')}, а Python печатает ${fmtNum(s.python!, 'ru')}`, `the tree gave ${fmtNum(s.value, 'en')}, Python prints ${fmtNum(s.python!, 'en')}`);
      const w = v.narrow ? 340 : 330;
      g.append(el('value', parserScene, 'dx-pop', rect(L.W - w - 20, L.H - 40, w, 30, ok ? 'box-ok' : 'box-err', 6), text(L.W - 20 - w / 2, L.H - 20, t(msg), 'dx-small', 0, 'middle')));
    }
  },
  delta: (_a, next, c) => {
    if (c.kind === 'param') return bi(`Теперь программа разбирает выражение «${next[0].state.src}», и разбор начинается сначала.`, `Now the program parses the expression “${next[0].state.src}”, and the parse starts over.`);
    if (c.kind === 'break') return c.on ? bi('Грамматика разборщика сломана: все знаки теперь одного старшинства и собираются строго слева направо.', 'The parser’s grammar is broken: all signs now have the same priority and are collected strictly from left to right.') : bi('Грамматика снова различает старшинство: умножение и деление собираются раньше сложения и вычитания.', 'The grammar tells priorities apart again: multiplication and division are collected before addition and subtraction.');
    return null;
  },
  jump: (c, frames) => (c.kind === 'break' ? frames.findIndex((f) => f.id === 'tokens') : c.kind === 'param' ? 0 : undefined),
  done: bi('Выберите другое выражение и сравните формы деревьев: у «8 − 3 − 2» в корне оказывается правое вычитание, а скобки в «(2 + 3) × 4» опускают сложение ниже умножения. Потом включите поломку и найдите выражение, на котором дерево без старшинства даёт неверный ответ.', 'Choose another expression and compare the shapes of the trees: in “8 − 3 − 2” the right subtraction ends up at the root, and the brackets in “(2 + 3) × 4” move the addition below the multiplication. Then turn the break on and find an expression on which the tree without priorities gives a wrong answer.'),
};
