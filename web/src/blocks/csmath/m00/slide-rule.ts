// csmath.m00.slide-rule — «Логарифмическая линейка» (lesson 0.4а). Two
// scales from 1 to 10, one above the other; the upper one slides. The learner
// puts the start of the upper scale over a on the lower scale and reads,
// under b of the upper scale, the number on the lower one: it is a·b, because
// on these scales the distance from 1 to x is log₁₀ x, and adding distances
// adds logarithms. The break «Равномерная шкала» spaces the marks evenly:
// the same movement then adds the numbers (a + b − 1) instead of multiplying.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { scalePos, slideRead } from './logic';

export interface SlideState {
  a: number;
  b: number;
  uniform: boolean;
  phase: 'start' | 'slide' | 'read';
  value: number;
  off: boolean;
}

const N = (v: number): Bi => {
  const r = Math.round(v * 100) / 100;
  return bi(String(r).replace('.', ','), String(r));
};

const MARKS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
const MAIN = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

export function slideRun(p: Params, broken: Set<string>): Frame<SlideState>[] {
  const a = Number(p.a), b = Number(p.b);
  const uniform = broken.has('uniform');
  const r = slideRead(a, b, uniform);
  const base = { a, b, uniform, value: r.value, off: r.off };
  const dist = uniform ? bi('обычному расстоянию', 'the ordinary distance') : bi('логарифму', 'the logarithm');
  return [
    {
      id: 'start',
      caption: fmt(bi('Две шкалы от 1 до 10 стоят одна под другой, их единицы совпадают. На каждой расстояние от 1 до числа x равно {d} числа x, поэтому деления сгущаются к 10.', 'Two scales from 1 to 10 stand one under the other with their 1s aligned. On each the distance from 1 to the number x equals {d} of x, so the marks crowd together towards 10.'), { d: t(uniform ? bi('доле (x − 1)/9 длины', 'the fraction (x − 1)/9 of the length') : bi('log₁₀ x в долях длины', 'log₁₀ x as a fraction of the length')) }),
      focus: 'lower',
      state: { ...base, phase: 'start' },
    },
    {
      id: 'slide',
      caption: fmt(bi('Верхняя шкала сдвинулась так, что её 1 стоит над {a} нижней шкалы. Сдвиг равен расстоянию от 1 до {a}, то есть {d} числа {a}.', 'The upper scale has slid so that its 1 stands over {a} of the lower scale. The shift equals the distance from 1 to {a}, that is {d} of {a}.'), { a: t(N(a)), d: t(dist) }),
      focus: 'upper',
      state: { ...base, phase: 'slide' },
    },
    {
      id: 'read',
      caption: r.off
        ? fmt(bi('Под числом {b} верхней шкалы нижней шкалы уже нет: ответ {v} больше 10 и уходит за её край. На настоящей линейке тогда ставят над a не 1, а 10 верхней шкалы и помнят, что ответ надо умножить на 10.', 'Under {b} of the upper scale there is no lower scale left: the answer {v} is above 10 and runs off its end. On a real slide rule one then puts the 10 of the upper scale over a, not the 1, and remembers to multiply the answer by 10.'), { b: t(N(b)), v: t(N(r.value)) })
        : uniform
          ? fmt(bi('Под числом {b} верхней шкалы на нижней шкале читаем {v}. На равномерной шкале расстояния складываются как сами числа, поэтому получилось {a} + {b} − 1, а не произведение.', 'Under {b} of the upper scale we read {v} on the lower one. On an even scale distances add like the numbers themselves: we got {a} + {b} − 1, not the product at all.'), { a: t(N(a)), b: t(N(b)), v: t(N(r.value)) })
          : fmt(bi('Под числом {b} верхней шкалы на нижней шкале читаем {v}. Расстояния сложились: log {a} + log {b} = log {v}, поэтому {a}·{b} = {v}. Умножение превратилось в сложение длин.', 'Under {b} of the upper scale we read {v} on the lower one. The distances added: log {a} + log {b} = log {v}, so {a}·{b} = {v}. Multiplication turned into adding lengths.'), { a: t(N(a)), b: t(N(b)), v: t(N(r.value)) }),
      focus: 'cursor',
      state: { ...base, phase: 'read' },
    },
  ];
}

export const slideRuleScene: Scene<SlideState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m00.slide-rule',
  title: bi('Логарифмическая линейка', 'The slide rule'),
  summary: bi(
    'Модель состоит из двух шкал от 1 до 10: нижняя шкала неподвижна, а верхняя сдвигается. Деления расставлены так, что расстояние от 1 до числа равно его логарифму по основанию 10. Синяя скобка показывает сдвиг верхней шкалы, зелёная скобка показывает расстояние от 1 до b на верхней шкале, а красная черта обозначает визир, под которым читают ответ.',
    'Two scales from 1 to 10: the lower one stays put, the upper one slides. The marks are placed so that the distance from 1 to a number equals its base-10 logarithm. The blue bracket shows the shift of the upper scale, the green one the distance from 1 to b on the upper scale, and the red line is the cursor under which the answer is read.',
  ),
  legend: [
    { cls: 'sw-upper', text: bi('сдвиг верхней шкалы: расстояние от 1 до a', 'the shift of the upper scale: the distance from 1 to a') },
    { cls: 'sw-ok', text: bi('расстояние от 1 до b на верхней шкале', 'the distance from 1 to b on the upper scale') },
    { cls: 'sw-err', text: bi('визир, под которым читают ответ', 'the cursor: the answer is read under it') },
  ],
  knobs: [
    { id: 'a', label: bi('Первый множитель a', 'First factor a'), kind: 'choice', default: '2', options: [1.5, 2, 2.5, 3, 4, 5].map((x) => ({ id: String(x), label: N(x) })) },
    { id: 'b', label: bi('Второй множитель b', 'Second factor b'), kind: 'choice', default: '3', options: [1.5, 2, 3, 4, 5].map((x) => ({ id: String(x), label: N(x) })) },
  ],
  breaks: [{ id: 'uniform', label: bi('Равномерная шкала: деления на равных расстояниях', 'Even scale: marks at equal distances') }],
  breakTitle: bi('Сломайте линейку', 'Break the slide rule'),
  asks: [
    {
      id: 'read',
      prompt: bi('Единица верхней шкалы стоит над 2 нижней. Какое число окажется на нижней шкале под 4 верхней?', 'The 1 of the upper scale stands over 2 of the lower one. Which number will be on the lower scale under 4 of the upper one?'),
      options: [
        { id: '8', text: bi('8', '8') },
        { id: '6', text: bi('6', '6') },
        { id: '5', text: bi('5', '5') },
      ],
      trigger: (c, p, broken) => c.kind === 'frame' && c.id === 'read' && Number(p.a) === 2 && Number(p.b) === 4 && !broken?.has('uniform'),
      resolve: (f) => String(Math.round(f[f.length - 1].state.value)),
      why: bi('Расстояния на этих шкалах — логарифмы: log 2 + log 4 = log 8. Число 6 получилось бы, если бы складывались сами числа, а число 5 получилось бы на равномерной шкале, где 2 + 4 − 1 = 5.', 'The distances on these scales are logarithms: log 2 + log 4 = log 8. The number 6 would come from adding the numbers themselves, and 5 from the even scale, where 2 + 4 − 1 = 5.'),
    },
  ],
  cards: {
    lower: { title: bi('Нижняя шкала', 'The lower scale'), what: bi('Это неподвижная шкала от 1 до 10. На ней ставят первый множитель и на ней же читают ответ.', 'The fixed scale from 1 to 10. The first factor is set on it, and the answer is read on it too.'), who: bi('Деления расставляет правило «расстояние от 1 равно логарифму», а в режиме поломки деления стоят через равные шаги.', 'The marks are placed by the rule “the distance from 1 equals the logarithm”; in the broken mode, by equal steps.'), whoLabel: bi('Что задаёт деления', 'What sets the marks') },
    upper: { title: bi('Верхняя шкала', 'The upper scale'), what: bi('Это такая же шкала, только подвижная. Её 1 ставят над первым множителем; так к расстоянию log a прибавляется расстояние log b.', 'The same scale, only it moves. Its 1 is put over the first factor; this adds the distance log b to the distance log a.'), who: bi('Вы двигаете её ручкой «Первый множитель a».', 'You move it with the knob First factor a.'), whoLabel: bi('Кто двигает', 'Who moves it') },
    cursor: { title: bi('Визир', 'The cursor'), what: bi('Визир — тонкая черта поперёк обеих шкал. Её ставят на второй множитель верхней шкалы и читают под ней число нижней шкалы.', 'A thin line across both scales. It is put on the second factor of the upper scale, and the number of the lower scale is read under it.'), who: bi('Вы ставите его ручкой «Второй множитель b».', 'You set it with the knob Second factor b.'), whoLabel: bi('Кто ставит', 'Who sets it') },
  },
  size: (n) => (n ? { w: 380, h: 300 } : { w: 820, h: 260 }),
  run: (p, broken) => slideRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const s = f.state;
    const x0 = 30, len = n ? 320 : 700;
    const lowY = n ? 170 : 150, upY = lowY - 46;
    const X = (x: number) => x0 + scalePos(x, s.uniform) * len;
    const shift = s.phase === 'start' ? 0 : scalePos(s.a, s.uniform) * len;
    const lower = el('lower', slideRuleScene, f.focus === 'lower' ? 'dx-focus' : '', rect(x0 - 10, lowY, len + 20, 40, 'sheet', 3));
    for (const m of MARKS) {
      const h = MAIN.has(m) ? 14 : 8;
      lower.append(line([X(m), lowY], [X(m), lowY + h], 'wire-thin'));
      if (MAIN.has(m) && (!n || m !== 9)) lower.append(text(X(m), lowY + 30, String(m), 'dx-small dx-mono', 0, 'middle'));
    }
    lower.append(text(x0 - 10, lowY + 56, t(bi('нижняя шкала (неподвижная)', 'lower scale (fixed)')), 'dx-small dx-muted'));
    g.append(lower);
    const upper = el('upper', slideRuleScene, f.focus === 'upper' ? 'dx-focus' : '', rect(x0 - 10 + shift, upY, len + 20, 40, 'sheet-upper', 3));
    for (const m of MARKS) {
      const px = X(m) + shift;
      const h = MAIN.has(m) ? 14 : 8;
      upper.append(line([px, upY + 40 - h], [px, upY + 40], 'wire-thin'));
      if (MAIN.has(m) && (!n || m !== 9)) upper.append(text(px, upY + 18, String(m), 'dx-small dx-mono', 0, 'middle'));
    }
    upper.append(text(x0 - 10 + shift, upY - 8, t(bi('верхняя шкала (подвижная)', 'upper scale (sliding)')), 'dx-small dx-muted'));
    g.append(upper);
    if (s.phase !== 'start') {
      g.append(line([X(1), upY - 26], [X(s.a), upY - 26], 'beam-c'));
      g.append(text((X(1) + X(s.a)) / 2, upY - 32, `log ${t(N(s.a))}`, 'dx-small', 0, 'middle'));
    }
    if (s.phase === 'read') {
      const cx = X(1) + shift + scalePos(s.b, s.uniform) * len;
      g.append(line([X(1) + shift, lowY + 62], [cx, lowY + 62], 'wire'));
      g.append(text((X(1) + shift + cx) / 2, lowY + 76, `log ${t(N(s.b))}`, 'dx-small', 0, 'middle'));
      g.append(el('cursor', slideRuleScene, 'dx-focus', line([cx, upY - 14], [cx, lowY + 48], 'line-max'), text(Math.min(cx + 6, x0 + len - 60), upY - 14, s.off ? t(bi('за краем', 'off the end')) : `= ${t(N(s.value))}`, s.off ? 'dx-big dx-errt' : 'dx-big', 0, 'start')));
    }
  },
  delta(prev, next, c) {
    if (c.kind === 'break') return c.on ? bi('Деления теперь стоят на равных расстояниях. Линейка двигается так же, но расстояния уже не логарифмы, и вместо произведения она показывает a + b − 1.', 'The marks now stand at equal distances. The rule moves the same way, but the distances are no longer logarithms, and instead of the product it shows a + b − 1.') : bi('Деления снова логарифмические: расстояния складываются как логарифмы, и линейка снова умножает.', 'The marks are logarithmic again: distances add as logarithms, and the rule multiplies again.');
    if (c.kind === 'param') {
      const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
      if (a && b) return fmt(bi('Множители теперь {a} и {b}, и линейка показывает {v}.', 'The factors are now {a} and {b}, and the rule shows {v}.'), { a: t(N(b.a)), b: t(N(b.b)), v: b.off ? t(bi('выход за край шкалы', 'a reading off the end of the scale')) : t(N(b.value)) });
    }
    return null;
  },
  done: bi('Включите поломку «Равномерная шкала» и умножьте 2 на 4: линейка покажет 5. Логарифмические деления нужны для того, чтобы сложение длин означало умножение чисел.', 'Turn on the break Even scale and multiply 2 by 4: the rule shows 5. Logarithmic marks are needed so that adding lengths means multiplying numbers.'),
};
