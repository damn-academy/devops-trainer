// The widget `lambda`: a reducer of lambda terms. The term is shown as a
// line and as a tree; every redex in the line is a button that contracts
// it, and every definition (TRUE, PLUS, 3) is a button that unfolds it. In a
// beta step copies of the argument fly to the places of the bound variable
// and the λ disappears; when substitution would capture a variable, the
// bound variable is renamed first and the caption says why. The strategy
// switch picks normal or applicative order for "Step" and "To normal
// form". A normal form is recognised: "this is 3".
//
//   { kind: 'widget', widget: 'lambda', props: { id: 'l1', term: 'PLUS 2 3' } }

import { evaluateCheck } from '../../core/check';
import { calm, h } from '../../core/dom';
import { bi, pluralRu, t, type Bi } from '../../core/i18n';
import { renderMd } from '../../core/markdown';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { checkDefinitions, type LambdaReport, type LambdaTask } from './check';
import { lambdaFacts } from './facts';
import { LIBRARY_SRC } from './library';
import { allRedexes, contract, findRedex, recognize, SIZE_LIMIT, STEP_LIMIT, type Contraction, type Env, type Path, type Redex, type Strategy } from './reduce';
import { alphaEq, LambdaSyntaxError, needsParensAsArg, needsParensAsFn, parse, parseDefs, show, size, type Term } from './term';
import './lambda.css';

export interface LambdaGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface LambdaWidgetProps {
  id: string;
  title?: Bi;
  prompt?: Bi;
  term?: string;
  strategy?: Strategy;
  /** The learner's definitions, NAME = term per line. */
  defs?: string;
  /** Show the definitions editor (default: when there is a task). */
  editDefs?: boolean;
  /** Library names available (all when undefined). */
  library?: string[];
  task?: LambdaTask;
  goals?: LambdaGoal[];
  machine?: string;
  /** `tree`: only the term and its tree, for a lesson that has not taught reduction yet (no redexes, no evaluation buttons). */
  view?: 'tree';
}

const T = {
  term: bi('Терм', 'Term'),
  enter: bi('Ввести терм', 'Enter the term'),
  step: bi('Шаг', 'Step'),
  toNf: bi('До нормальной формы', 'To normal form'),
  back: bi('Назад', 'Back'),
  reset: bi('Сброс', 'Reset'),
  check: bi('Проверить', 'Check'),
  normal: bi('нормальный порядок', 'normal order'),
  applicative: bi('аппликативный порядок', 'applicative order'),
  order: bi('Порядок вычисления', 'Evaluation order'),
  tree: bi('Дерево терма', 'Tree of the term'),
  treeBig: bi('Терм слишком велик для дерева ({n} узлов); строка выше показывает его целиком.', 'The term is too large for a tree ({n} nodes); the line above shows all of it.'),
  defs: bi('Ваши определения (ИМЯ = терм, по одному в строке)', 'Your definitions (NAME = term, one per line)'),
  library: bi('Библиотека определений', 'Library of definitions'),
  counters: bi('Шагов бета-редукции: {s} · развёрнуто определений: {u} · узлов в терме: {n}', 'Beta steps: {s} · definitions unfolded: {u} · nodes in the term: {n}'),
  ready: bi('Щёлкните по подсвеченному редексу, чтобы сократить его, или нажмите «Шаг»: машина выберет редекс по выбранному порядку.', 'Click a highlighted redex to contract it, or press Step: the reducer picks a redex by the chosen order.'),
  beta: bi('Функция λ{x} применена к аргументу {arg}: {copies}, и λ{x} исчезла.', 'The function λ{x} was applied to the argument {arg}: {copies}, and λ{x} disappeared.'),
  copiesN: bi('аргумент подставлен на {n} {places} переменной {x} в теле', 'the argument was put in {n} {places} of the variable {x} in the body'),
  copies0: bi('переменной {x} в теле нет, поэтому аргумент отброшен', 'the body does not contain {x}, so the argument was dropped'),
  renamed: bi('Чтобы свободная переменная {from} аргумента не оказалась связанной внутри тела, связанная переменная {from} сначала переименована в {to}. ', 'So that the free variable {from} of the argument is not captured inside the body, the bound variable {from} was first renamed to {to}. '),
  delta: bi('Определение {name} развёрнуто: на его место встало его тело {body}.', 'The definition {name} was unfolded: its body {body} took its place.'),
  nf: bi('Терм в нормальной форме: редексов в нём больше нет.', 'The term is in normal form: it has no more redexes.'),
  is: bi(' Это {names}.', ' This is {names}.'),
  loop: bi('После шага терм не изменился: этот терм сводится к самому себе бесконечно, нормальной формы нет.', 'After the step the term is the same: this term reduces to itself forever, it has no normal form.'),
  limit: bi('Не дошло до нормальной формы за 10 000 шагов.', 'Did not reach a normal form within 10,000 steps.'),
  big: bi('Терм разросся больше чем до 50 000 узлов, не дойдя до нормальной формы.', 'The term grew beyond 50,000 nodes before reaching a normal form.'),
  defErr: bi('Строка {line}: {msg}', 'Line {line}: {msg}'),
  passed: bi('Проверка пройдена: {p} из {n} выражений.', 'Check passed: {p} of {n} expressions.'),
  failed: bi('Проверка не пройдена: {p} из {n} выражений.', 'Check failed: {p} of {n} expressions.'),
  goals: bi('Цели', 'Goals'),
  allDone: bi('Все цели выполнены.', 'All goals are done.'),
  redexBtn: bi('сократить редекс', 'contract the redex'),
  noRedex: bi('В этом терме нет ни одного применения λ-функции к аргументу, поэтому вычислять в нём нечего.', 'This term has no application of a λ-function to an argument, so there is nothing to evaluate in it.'),
  lamBtn: bi('Вставить букву λ', 'Insert the letter λ'),
  lamHint: bi('Букву λ вставляет кнопка «λ», а ещё её можно набрать обратной косой чертой `\\`.', 'The button “λ” inserts the letter λ, and you can also type it as a backslash `\\`.'),
  treeCap: bi('Дерево показывает, как читается терм {t}: корень сверху, и каждая ветка — это часть терма.', 'The tree shows how the term {t} is read: the root is at the top, and every branch is a part of the term.'),
  treeNodes: bi('Узлов в терме: {n}', 'Nodes in the term: {n}'),
  legLam: bi('λx — функция с параметром x; её единственная ветка — тело функции', 'λx — a function with the parameter x; its only branch is the body of the function'),
  legApp: bi('@ — применение: левая ветка — функция, правая — аргумент', '@ — an application: the left branch is the function, the right one the argument'),
  legVar: bi('кружок без веток — переменная', 'a circle without branches — a variable'),
  defBtn: bi('развернуть определение', 'unfold the definition'),
};

const fmt = (b: Bi, v: Record<string, string | number>) => t(b).replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
const clip = (s: string, n = 48) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const key = (p: Path) => p.join('');

export function mountLambda(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = rawProps as LambdaWidgetProps;
  const machineId = props.machine ?? props.id;
  const showDefs = props.editDefs ?? !!props.task;
  let strategy: Strategy = props.strategy ?? 'normal';
  let defsSrc = props.defs ?? '';
  let env: Env = { defs: {}, allowed: props.library };
  let start: Term = parse(props.term ?? 'PLUS 2 3');
  let term: Term = start;
  let history: { term: Term; steps: number; unfoldings: number }[] = [];
  let steps = 0;
  let unfoldings = 0;
  /** The caption before any step: it speaks of a highlighted redex only when there is one to highlight. */
  const readyCaption = (): string => {
    if (props.view === 'tree') return fmt(T.treeCap, { t: clip(show(term), 40) });
    return findRedex(term, strategy, env) ? t(T.ready) : t(T.noRedex);
  };
  let caption = readyCaption();
  let stopped: 'loop' | 'limit' | 'size' | null = null;
  let report: LambdaReport | null = null;
  let busy = false;
  const passedGoals = new Set<string>();

  // ── layout ──
  const btn = (label: Bi, on: () => void, cls = '') => h(`button.btn${cls}`, { type: 'button', onclick: on }, t(label));
  const termIn = h('input.lm-input', { type: 'text', value: show(start), 'aria-label': t(T.term), spellcheck: 'false' }) as HTMLInputElement;
  termIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enter();
  });
  // The backslash is the usual way to type λ on a keyboard: it turns into λ as it is typed.
  termIn.addEventListener('input', () => {
    if (!termIn.value.includes('\\')) return;
    const at = termIn.selectionStart ?? termIn.value.length;
    termIn.value = termIn.value.replace(/\\/g, 'λ');
    termIn.setSelectionRange(at, at);
  });
  const lamBtn = h('button.btn.lm-lambtn', { type: 'button', 'aria-label': t(T.lamBtn), title: t(T.lamBtn), onclick: () => {
    const a = termIn.selectionStart ?? termIn.value.length;
    const b = termIn.selectionEnd ?? a;
    termIn.value = `${termIn.value.slice(0, a)}λ${termIn.value.slice(b)}`;
    termIn.focus();
    termIn.setSelectionRange(a + 1, a + 1);
  } }, 'λ');
  const treeOnly = props.view === 'tree';
  const termErr = h('p.lm-err', { 'aria-live': 'polite' });
  const radios = (['normal', 'applicative'] as Strategy[]).map((s) => {
    const r = h('input', { type: 'radio', name: `lm-order-${props.id}`, value: s, ...(s === strategy ? { checked: true } : {}) }) as HTMLInputElement;
    r.addEventListener('change', () => {
      strategy = s;
      renderAll();
    });
    return h('label.lm-radio', {}, r, ' ', t(s === 'normal' ? T.normal : T.applicative));
  });
  const bStep = btn(T.step, () => doStep(), '.primary');
  const bNf = btn(T.toNf, () => toNormal());
  const bBack = btn(T.back, () => doBack());
  const bReset = btn(T.reset, () => resetTo(start));
  const bCheck = props.task ? btn(T.check, () => doCheck()) : null;
  const live = h('p.lm-caption', { 'aria-live': 'polite' });
  const line = h('div.lm-line', { 'aria-label': t(T.term) });
  const counters = h('p.lm-counters.muted');
  const treeBox = h('div.lm-tree');
  const defsArea = h('textarea.lm-defs', { rows: 5, spellcheck: 'false', 'aria-label': t(T.defs) }) as HTMLTextAreaElement;
  defsArea.value = defsSrc;
  defsArea.addEventListener('change', () => applyDefs());
  const defsMsg = h('div.lm-defsmsg', { 'aria-live': 'polite' });
  const libBox = h('details.lm-lib', {}, h('summary', {}, t(T.library)), h('dl', {}, ...Object.entries(LIBRARY_SRC).filter(([k]) => !props.library || props.library.includes(k)).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]), h('dt', {}, '0, 1, 2, …'), h('dd', {}, t(bi('числа Чёрча: n = λf.λx.f (f … (f x)), функция f применена n раз', 'Church numerals: n = λf.λx.f (f … (f x)), with f applied n times')))));
  const reportBox = h('div.lm-report', { 'aria-live': 'polite' });
  const goalsBox = h('div.lm-goals');
  el.append(
    h('div.lm', {},
      props.title ? h('h3.lm-title', {}, t(props.title)) : null,
      props.prompt ? h('div.lm-prompt') : null,
      h('div.lm-inputrow', {}, h('label', {}, t(T.term), ' ', termIn), lamBtn, btn(T.enter, () => enter())),
      h('p.lm-hint.muted', {}, renderMd(t(T.lamHint))), termErr,
      showDefs ? h('div.lm-defsbox', {}, h('label', {}, t(T.defs), defsArea), defsMsg) : null,
      treeOnly ? null : h('fieldset.lm-order', {}, h('legend', {}, t(T.order)), ...radios),
      treeOnly ? null : h('div.lm-toolbar', {}, bStep, bNf, bBack, bReset, bCheck),
      live, line, counters,
      h('details.lm-treebox', { open: true }, h('summary', {}, t(T.tree)), treeBox,
        h('ul.lm-legend', {}, h('li', {}, t(T.legLam)), h('li', {}, t(T.legApp)), h('li', {}, t(T.legVar)))),
      treeOnly ? null : libBox, reportBox, goalsBox),
  );
  if (props.prompt) (el.querySelector('.lm-prompt') as HTMLElement).replaceChildren(renderMd(t(props.prompt)));

  // ── line view with clickable redexes ──
  function renderTerm(tm: Term, highlight: Path | null): HTMLElement {
    const redexes = new Map(treeOnly ? [] : allRedexes(tm, env).map((r) => [key(r.path), r]));
    const next = stopped || treeOnly ? null : findRedex(tm, strategy, env);
    // scope: variable name → key of the redex whose λ binds it (null for any other λ), so copies can fly to the right places.
    const go = (x: Term, path: Path, scope: Map<string, string | null>): HTMLElement => {
      const k = key(path);
      const r = redexes.get(k);
      let node: HTMLElement;
      switch (x.t) {
        case 'var': {
          const b = scope.get(x.name);
          node = h('span.lm-var', { 'data-path': k, ...(b ? { 'data-bound': b } : {}) }, x.name);
          break;
        }
        case 'def':
          node = r ? h('button.lm-def', { type: 'button', 'data-path': k, 'aria-label': `${x.name}: ${t(T.defBtn)}`, onclick: () => apply(r) }, x.name) : h('span.lm-def', { 'data-path': k }, x.name);
          break;
        case 'lam':
          node = h('span.lm-lam', { 'data-path': k }, h('span.lm-binder', {}, `λ${x.param}.`), go(x.body, [...path, 'b'], new Map(scope).set(x.param, null)));
          break;
        case 'app': {
          const isRedex = r?.kind === 'beta' && x.fn.t === 'lam';
          let fnInner: HTMLElement;
          if (isRedex && x.fn.t === 'lam') fnInner = h('span.lm-lam', { 'data-path': `${k}f` }, h('span.lm-binder.redex-binder', {}, `λ${x.fn.param}.`), go(x.fn.body, [...path, 'f', 'b'], new Map(scope).set(x.fn.param, k)));
          else fnInner = go(x.fn, [...path, 'f'], scope);
          const fnEl = needsParensAsFn(x.fn) ? h('span', {}, '(', fnInner, ')') : fnInner;
          const argInner = go(x.arg, [...path, 'a'], scope);
          if (isRedex) argInner.setAttribute('data-arg', k);
          const argEl = needsParensAsArg(x.arg) ? h('span', {}, '(', argInner, ')') : argInner;
          node = h('span.lm-app', { 'data-path': k }, fnEl, ' ', argEl);
          if (isRedex && r) {
            const rr = r;
            node = h('span.lm-redex', { class: next && key(next.path) === k ? 'next' : '', 'data-redex': k, role: 'button', tabindex: 0, 'aria-label': `${clip(show(x), 60)}: ${t(T.redexBtn)}` }, node);
            node.addEventListener('click', (e) => {
              e.stopPropagation();
              apply(rr);
            });
            node.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                apply(rr);
              }
            });
          }
          break;
        }
      }
      if (highlight && key(highlight) === k) node.classList.add('changed');
      return node;
    };
    return go(tm, [], new Map());
  }

  // ── tree ──
  function renderTree(tm: Term): void {
    const n = size(tm);
    if (n > 90) {
      treeBox.replaceChildren(h('p.muted', {}, fmt(T.treeBig, { n })));
      return;
    }
    const NS = 'http://www.w3.org/2000/svg';
    let leaf = 0;
    type P = { x: number; y: number; label: string; kind: string; kids: P[] };
    const lay = (x: Term, depth: number): P => {
      if (x.t === 'var' || x.t === 'def') return { x: leaf++ * 34 + 20, y: depth * 46 + 22, label: x.name, kind: x.t, kids: [] };
      const kids = x.t === 'lam' ? [lay(x.body, depth + 1)] : [lay(x.fn, depth + 1), lay(x.arg, depth + 1)];
      const xs = kids.map((k) => k.x);
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: depth * 46 + 22, label: x.t === 'lam' ? `λ${x.param}` : '@', kind: x.t, kids };
    };
    const root = lay(tm, 0);
    let maxY = 0;
    const walkY = (p: P) => {
      maxY = Math.max(maxY, p.y);
      p.kids.forEach(walkY);
    };
    walkY(root);
    const svg = document.createElementNS(NS, 'svg');
    const vbw = Math.max(60, leaf * 34 + 6);
    svg.setAttribute('viewBox', `0 0 ${vbw} ${maxY + 26}`);
    // A small tree is drawn at a reading size rather than stretched to the full width.
    svg.setAttribute('width', String(Math.round(vbw * 1.5)));
    svg.setAttribute('class', 'lm-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${t(T.tree)}: ${show(tm)}`);
    const draw = (p: P) => {
      for (const k of p.kids) {
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', String(p.x));
        l.setAttribute('y1', String(p.y));
        l.setAttribute('x2', String(k.x));
        l.setAttribute('y2', String(k.y));
        svg.append(l);
        draw(k);
      }
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `lm-tn ${p.kind}`);
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', String(p.x));
      c.setAttribute('cy', String(p.y));
      c.setAttribute('r', '14');
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', String(p.x));
      tx.setAttribute('y', String(p.y + 4));
      tx.setAttribute('text-anchor', 'middle');
      tx.textContent = p.label.length > 5 ? p.label.slice(0, 4) + '…' : p.label;
      const tip = document.createElementNS(NS, 'title');
      tip.textContent = p.kind === 'app' ? t(bi('применение: слева функция, справа аргумент', 'application: the function on the left, the argument on the right')) : p.kind === 'lam' ? t(bi(`функция с параметром ${p.label.slice(1)}`, `a function with the parameter ${p.label.slice(1)}`)) : p.label;
      g.append(tip, c, tx);
      svg.append(g);
    };
    draw(root);
    treeBox.replaceChildren(svg);
  }

  function renderAll(changed: Path | null = null): void {
    line.replaceChildren(renderTerm(term, changed));
    counters.textContent = treeOnly ? fmt(T.treeNodes, { n: size(term) }) : fmt(T.counters, { s: steps, u: unfoldings, n: size(term) });
    renderTree(term);
    live.textContent = caption;
    const nf = !findRedex(term, strategy, env);
    bStep.toggleAttribute('disabled', nf || !!stopped || busy);
    bNf.toggleAttribute('disabled', nf || !!stopped || busy);
    bBack.toggleAttribute('disabled', !history.length || busy);
  }

  // ── reduction ──
  function captionOf(c: Contraction): string {
    if (c.kind === 'delta') return fmt(T.delta, { name: c.def!, body: clip(show(bodyOf(c))) });
    const copies = c.copies ?? 0;
    const arg = clip(show(c.arg!));
    const what = copies
      ? fmt(T.copiesN, { n: copies, places: t(bi(pluralRu(copies, ['место', 'места', 'мест']), copies === 1 ? 'place' : 'places')), x: c.param! })
      : fmt(T.copies0, { x: c.param! });
    const ren = c.renamed.map((r) => fmt(T.renamed, { from: r.from, to: r.to })).join('');
    return ren + fmt(T.beta, { x: c.param!, arg, copies: what });
  }
  function bodyOf(c: Contraction): Term {
    let cur = c.term;
    for (const d of c.path) cur = d === 'f' && cur.t === 'app' ? cur.fn : d === 'a' && cur.t === 'app' ? cur.arg : cur.t === 'lam' ? cur.body : cur;
    return cur;
  }

  function finishCaption(): void {
    if (!findRedex(term, strategy, env)) {
      const names = recognize(term, env);
      caption += ` ${t(T.nf)}${names.length ? fmt(T.is, { names: names.join(', ') }) : ''}`;
    }
  }

  function apply(r: Redex): void {
    if (busy) return;
    const prev = term;
    const c = contract(term, r, env);
    const commit = () => {
      history.push({ term: prev, steps, unfoldings });
      term = c.term;
      if (c.kind === 'beta') steps++;
      else unfoldings++;
      caption = captionOf(c);
      stopped = null;
      if (c.kind === 'beta' && alphaEq(term, prev)) {
        stopped = 'loop';
        caption += ` ${t(T.loop)}`;
      } else if (size(term) > SIZE_LIMIT) {
        stopped = 'size';
        caption += ` ${t(T.big)}`;
      } else finishCaption();
      busy = false;
      renderAll(r.path);
      afterChange();
    };
    if (c.kind === 'beta' && !calm()) {
      busy = true;
      flyCopies(key(r.path), commit);
    } else commit();
  }

  function flyCopies(k: string, done: () => void): void {
    const argEl = line.querySelector(`[data-arg="${k}"]`) as HTMLElement | null;
    const targets = [...line.querySelectorAll(`[data-bound="${k}"]`)] as HTMLElement[];
    if (!argEl || typeof argEl.animate !== 'function') {
      done();
      return;
    }
    argEl.classList.add('flying-src');
    const ar = argEl.getBoundingClientRect();
    let left = targets.length;
    if (!left) {
      argEl.animate([{ opacity: 1 }, { opacity: 0.1 }], { duration: 380 }).onfinish = done;
      return;
    }
    for (const tg of targets) {
      const tr = tg.getBoundingClientRect();
      const clone = h('span.lm-fly', { 'aria-hidden': 'true' }, clip(argEl.textContent ?? '', 24));
      document.body.append(clone);
      clone.style.left = `${ar.left + window.scrollX}px`;
      clone.style.top = `${ar.top + window.scrollY}px`;
      const a = clone.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${tr.left - ar.left}px, ${tr.top - ar.top}px)`, opacity: 0.9 }], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)' });
      a.onfinish = () => {
        clone.remove();
        if (--left === 0) done();
      };
      a.oncancel = a.onfinish;
    }
  }

  function doStep(): void {
    const r = findRedex(term, strategy, env);
    if (r) apply(r);
  }

  function toNormal(): void {
    if (busy) return;
    history.push({ term, steps, unfoldings });
    const startSteps = steps;
    let guard = 0;
    for (;;) {
      const r = findRedex(term, strategy, env);
      if (!r) {
        caption = '';
        finishCaption();
        caption = caption.trim();
        stopped = null;
        break;
      }
      if (steps - startSteps >= STEP_LIMIT || guard++ > STEP_LIMIT * 5) {
        stopped = 'limit';
        caption = t(T.limit);
        break;
      }
      const prev = term;
      const c = contract(term, r, env);
      term = c.term;
      if (c.kind === 'beta') {
        steps++;
        if (size(term) === size(prev) && alphaEq(term, prev)) {
          stopped = 'loop';
          caption = t(T.loop);
          break;
        }
      } else unfoldings++;
      if (size(term) > SIZE_LIMIT) {
        stopped = 'size';
        caption = t(T.big);
        break;
      }
    }
    renderAll();
    afterChange();
  }

  function doBack(): void {
    const h0 = history.pop();
    if (!h0) return;
    term = h0.term;
    steps = h0.steps;
    unfoldings = h0.unfoldings;
    stopped = null;
    caption = readyCaption();
    renderAll();
  }

  function resetTo(tm: Term): void {
    term = tm;
    history = [];
    steps = 0;
    unfoldings = 0;
    stopped = null;
    caption = readyCaption();
    renderAll();
    afterChange();
  }

  function enter(): void {
    termErr.textContent = '';
    try {
      start = parse(termIn.value);
      resetTo(start);
      // The tree view has nothing to evaluate: a term the learner typed and read as a tree is the whole exercise.
      if (props.view === 'tree') ctx.complete();
    } catch (e) {
      termErr.textContent = e instanceof LambdaSyntaxError ? t(e.msg) : String(e);
    }
  }

  function applyDefs(): void {
    defsSrc = defsArea.value;
    const r = parseDefs(defsSrc);
    defsMsg.replaceChildren(...r.errors.map((e) => h('p.lm-err', {}, fmt(T.defErr, { line: e.line, msg: t(e.msg) }))));
    env = { defs: r.defs, allowed: props.library };
    renderAll();
  }

  // ── checks, facts, goals ──
  function doCheck(): void {
    if (!props.task) return;
    applyDefs();
    report = checkDefinitions(props.task, defsArea.value);
    reportBox.replaceChildren(
      h('p.lm-verdict', { class: report.pass ? 'ok' : 'fail' }, fmt(report.pass ? T.passed : T.failed, { p: report.passed, n: report.total })),
      ...report.errors.map((e) => h('p.lm-err', {}, e.line ? fmt(T.defErr, { line: e.line, msg: t(e.msg) }) : t(e.msg))),
      ...report.cases.filter((x) => !x.pass).slice(0, ctx.exam ? 1 : 3).map((x) => h('p.lm-case', {}, h('code', {}, x.expr), ': ', x.why ? t(x.why) : '')),
    );
    afterChange();
  }

  function goals(): LambdaGoal[] {
    if (props.goals) return props.goals;
    if (props.task) return [{ id: props.task.id, label: bi('Проверка задания пройдена', 'The task check passes'), check: { when: `lambda.passed has '${props.task.id}'` } }];
    return [];
  }

  function afterChange(): void {
    const normal = !findRedex(term, strategy, env);
    const facts = lambdaFacts(machineId, {
      term: show(term),
      steps,
      unfoldings,
      normal,
      recognized: normal ? recognize(term, env) : [],
      strategy,
      tasks: report ? [{ id: report.id, pass: report.pass, passed: report.passed, total: report.total }] : [],
    });
    ctx.reportFacts?.({ [machineId]: facts });
    const gs = goals();
    for (const g of gs) if (evaluateCheck(g.check, facts).pass) passedGoals.add(g.id);
    goalsBox.replaceChildren();
    if (gs.length) {
      goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g) => h('li', { class: passedGoals.has(g.id) ? 'done' : '' }, `${passedGoals.has(g.id) ? '✓' : '○'} ${t(g.label)}`))));
      if (gs.every((g) => passedGoals.has(g.id))) {
        goalsBox.append(h('p.lm-ok', {}, t(T.allDone)));
        ctx.complete();
      }
    } else if (normal && steps > 0) ctx.complete();
  }

  if (defsSrc) applyDefs();
  renderAll();
  afterChange();

  return {
    dispose() {
      document.querySelectorAll('.lm-fly').forEach((x) => x.remove());
    },
    describe() {
      return `${t(T.term)}: ${show(term)}. ${caption}`;
    },
  };
}
