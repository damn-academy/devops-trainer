// csmath.m02.mirror — «Зеркало импликации» (lesson 2.2). The implication «if
// it rains, the asphalt is wet» is written on two plates, P and Q. The learner
// swaps the plates (the converse), negates both (the inverse) or does both
// (the contrapositive), and four weather pictures show which of them the
// current statement forbids. A statement is equivalent to the original when
// it forbids exactly the same picture: only the contrapositive does.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

/** The four weathers: rain or not, wet asphalt or not. */
export const PICTURES: { id: string; rain: boolean; wet: boolean; name: Bi }[] = [
  { id: 'rw', rain: true, wet: true, name: bi('дождь, асфальт мокрый', 'rain, wet asphalt') },
  { id: 'rd', rain: true, wet: false, name: bi('дождь, а асфальт сухой (над ним навес)', 'rain, yet the asphalt is dry (an awning over it)') },
  { id: 'nw', rain: false, wet: true, name: bi('дождя нет, а асфальт мокрый (прошла поливальная машина)', 'no rain, yet the asphalt is wet (a street sprinkler passed)') },
  { id: 'nd', rain: false, wet: false, name: bi('дождя нет, асфальт сухой', 'no rain, dry asphalt') },
];

export type Form = 'original' | 'converse' | 'inverse' | 'contrapositive';
export const formOf = (swap: boolean, neg: boolean): Form => (swap ? (neg ? 'contrapositive' : 'converse') : neg ? 'inverse' : 'original');

const FORM_TEXT: Record<Form, { stmt: Bi; name: Bi }> = {
  original: { stmt: bi('если идёт дождь, то асфальт мокрый', 'if it rains, the asphalt is wet'), name: bi('исходное утверждение P → Q', 'the original statement P → Q') },
  converse: { stmt: bi('если асфальт мокрый, то идёт дождь', 'if the asphalt is wet, it rains'), name: bi('обратное утверждение Q → P', 'the converse Q → P') },
  inverse: { stmt: bi('если дождя нет, то асфальт сухой', 'if it does not rain, the asphalt is dry'), name: bi('противоположное утверждение ¬P → ¬Q', 'the inverse ¬P → ¬Q') },
  contrapositive: { stmt: bi('если асфальт сухой, то дождя нет', 'if the asphalt is dry, it does not rain'), name: bi('контрапозиция ¬Q → ¬P', 'the contrapositive ¬Q → ¬P') },
};

/** Does the statement in this form forbid this picture (premise true, conclusion false)? */
export function forbids(form: Form, rain: boolean, wet: boolean): boolean {
  switch (form) {
    case 'original': return rain && !wet;
    case 'converse': return wet && !rain;
    case 'inverse': return !rain && wet;
    case 'contrapositive': return !wet && rain;
  }
}

export interface MirrorState { form: Form; checked: number; }

export function mirrorRun(p: Params): Frame<MirrorState>[] {
  const form = formOf(!!p.swap, !!p.neg);
  const frames: Frame<MirrorState>[] = [{
    id: 'plates',
    caption: fmt(bi('На табличках написано {name}: «{s}». Пройдите по четырём картинкам погоды и посмотрите, какую из них это утверждение запрещает.', 'The plates say {name}: “{s}”. Go through the four weather pictures and see which of them this statement forbids.'), { name: t(FORM_TEXT[form].name), s: t(FORM_TEXT[form].stmt) }),
    focus: 'plates',
    state: { form, checked: 0 },
  }];
  PICTURES.forEach((pic, i) => {
    const f = forbids(form, pic.rain, pic.wet);
    const o = forbids('original', pic.rain, pic.wet);
    frames.push({
      id: `pic-${pic.id}`,
      caption: fmt(bi('Картинка «{n}»: утверждение её {v}. Исходное утверждение её {o}.', 'The picture “{n}”: the statement {v} it. The original statement {o} it.'), { n: t(pic.name), v: t(f ? bi('запрещает', 'forbids') : bi('допускает', 'allows')), o: t(o ? bi('тоже запрещает', 'also forbids') : bi('допускает', 'allows')) }),
      focus: `pic-${pic.id}`,
      state: { form, checked: i + 1 },
    });
  });
  const same = PICTURES.every((pic) => forbids(form, pic.rain, pic.wet) === forbids('original', pic.rain, pic.wet));
  frames.push({
    id: 'verdict',
    caption: form === 'original'
      ? bi('Исходное утверждение запрещает одну картинку: дождь идёт, а асфальт сухой. Переверните таблички и сравните.', 'The original statement forbids one picture: it rains and the asphalt is dry. Turn the plates and compare.')
      : same
        ? fmt(bi('{name} запрещает ту же самую картинку, что и исходное, и допускает те же три. Значит, оно равносильно исходному: это одно и то же утверждение, записанное по-другому.', '{name} forbids the same picture as the original and allows the same three. So it is equivalent to the original: the same statement written differently.'), { name: t(FORM_TEXT[form].name) })
        : fmt(bi('{name} запрещает другую картинку: дождя нет, а асфальт мокрый. Исходное утверждение эту картинку допускает, поэтому они не равносильны, и из одного нельзя вывести другое.', '{name} forbids a different picture: no rain, yet the asphalt is wet. The original allows that picture, so they are not equivalent, and one cannot be derived from the other.'), { name: t(FORM_TEXT[form].name) }),
    focus: 'pictures',
    state: { form, checked: 4 },
  });
  return frames;
}

export const mirrorScene: Scene<MirrorState> = {
  id: 'csmath.m02.mirror',
  title: bi('Зеркало импликации', 'The mirror of an implication'),
  summary: bi(
    'Импликация «если идёт дождь, то асфальт мокрый» записана на двух табличках. Таблички можно поменять местами, можно приписать к обеим «не», а можно сделать и то и другое. Под табличками четыре картинки погоды, и модель показывает, какую из них запрещает получившееся утверждение. Равносильно исходному только то утверждение, которое запрещает ту же картинку.',
    'The implication “if it rains, the asphalt is wet” is written on two plates. The plates can be swapped, both can be given a “not”, or both can be done. Under the plates are four weather pictures, and the model shows which of them the resulting statement forbids. Only a statement that forbids the same picture is equivalent to the original.',
  ),
  legend: [
    { cls: 'sw-err', text: bi('картинка, которую утверждение запрещает', 'a picture the statement forbids') },
    { cls: 'sw-ok', text: bi('картинка, которую утверждение допускает', 'a picture the statement allows') },
  ],
  knobs: [
    { id: 'swap', label: bi('Поменять таблички местами', 'Swap the plates'), kind: 'toggle', default: false, group: bi('Таблички', 'The plates') },
    { id: 'neg', label: bi('Приписать «не» к обеим табличкам', 'Add “not” to both plates'), kind: 'toggle', default: false, group: bi('Таблички', 'The plates') },
  ],
  asks: [
    {
      id: 'contra',
      prompt: bi('Таблички поменяли местами и к обеим приписали «не»: «если асфальт сухой, то дождя нет». Равносильно ли это исходному утверждению?', 'The plates are swapped and both have a “not”: “if the asphalt is dry, it does not rain”. Is this equivalent to the original statement?'),
      options: [{ id: 'yes', text: bi('Да', 'Yes') }, { id: 'no', text: bi('Нет', 'No') }],
      trigger: (c, p) => c.kind === 'param' && c.value === true && ((c.id === 'swap' && !!p.neg) || (c.id === 'neg' && !!p.swap)),
      resolve: (f) => (PICTURES.every((pic) => forbids(f[0].state.form, pic.rain, pic.wet) === forbids('original', pic.rain, pic.wet)) ? 'yes' : 'no'),
      why: bi('Оба утверждения запрещают одну и ту же картинку: дождь идёт, а асфальт сухой. Поэтому вместо P → Q можно доказывать ¬Q → ¬P, и это иногда проще.', 'Both statements forbid the same picture: it rains and the asphalt is dry. So instead of P → Q one may prove ¬Q → ¬P, which is sometimes easier.'),
    },
  ],
  cards: {
    plates: { title: bi('Таблички P и Q', 'The plates P and Q'), what: bi('Левая табличка — посылка импликации, правая — заключение. Утверждение запрещает только картинку, где посылка истинна, а заключение ложно.', 'The left plate is the premise of the implication, the right one the conclusion. The statement forbids only the picture where the premise is true and the conclusion false.'), who: bi('Таблички переворачиваете вы переключателями.', 'You turn the plates with the toggles.'), whoLabel: bi('Кто меняет', 'Who changes them') },
    pictures: { title: bi('Четыре картинки погоды', 'Four weather pictures'), what: bi('Все четыре сочетания: есть дождь или нет и мокрый асфальт или сухой. Это четыре строки таблицы истинности для P и Q.', 'All four combinations: rain or not, and wet or dry asphalt. These are the four rows of the truth table for P and Q.'), who: bi('Их проверяет модель.', 'The model checks them.'), whoLabel: bi('Кто проверяет', 'Who checks them') },
    ...Object.fromEntries(PICTURES.map((pic) => [`pic-${pic.id}`, { title: pic.name, what: bi(`Дождь: ${pic.rain ? 'да' : 'нет'}, асфальт: ${pic.wet ? 'мокрый' : 'сухой'}.`, `Rain: ${pic.rain ? 'yes' : 'no'}, asphalt: ${pic.wet ? 'wet' : 'dry'}.`), who: bi('Модель проверяет, запрещает ли её утверждение на табличках.', 'The model checks whether the statement on the plates forbids it.'), whoLabel: bi('Кто проверяет', 'Who checks it') }])),
  },
  size: (n) => (n ? { w: 380, h: 520 } : { w: 860, h: 300 }),
  run: (p) => mirrorRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const swap = st.form === 'converse' || st.form === 'contrapositive';
    const neg = st.form === 'inverse' || st.form === 'contrapositive';
    const P = t(neg ? bi('дождя нет', 'it does not rain') : bi('идёт дождь', 'it rains'));
    const Q = t(neg ? bi('асфальт сухой', 'the asphalt is dry') : bi('асфальт мокрый', 'the asphalt is wet'));
    const [left, right] = swap ? [Q, P] : [P, Q];
    const px = n ? 20 : 120, py = 20, pw = n ? 150 : 220;
    const plates = el('plates', mirrorScene, '');
    plates.append(rect(px, py, pw, 50, 'box-proc', 8), text(px + pw / 2, py + 30, `${t(bi('если', 'if'))} ${left}`, 'dx-small', 0, 'middle'));
    plates.append(text(px + pw + (n ? 20 : 40), py + 30, '→', 'dx-big', 0, 'middle'));
    plates.append(rect(px + pw + (n ? 40 : 80), py, pw, 50, 'box-proc', 8), text(px + pw + (n ? 40 : 80) + pw / 2, py + 30, `${t(bi('то', 'then'))} ${right}`, 'dx-small', 0, 'middle'));
    g.append(plates);
    const all = el('pictures', mirrorScene, '');
    g.append(all);
    PICTURES.forEach((pic, i) => {
      const w = n ? 165 : 190, hgt = n ? 150 : 170;
      const x = n ? 20 + (i % 2) * (w + 10) : 20 + i * (w + 12);
      const y = n ? 100 + Math.floor(i / 2) * (hgt + 16) : 100;
      const shown = st.checked > i;
      const bad = forbids(st.form, pic.rain, pic.wet);
      const grp = el(`pic-${pic.id}`, mirrorScene, st.checked === i + 1 ? 'dx-pop' : '', rect(x, y, w, hgt, shown ? (bad ? 'box-err' : 'box-ok') : 'box', 8));
      // a cloud with drops, or a sun
      if (pic.rain) {
        grp.append(rect(x + w / 2 - 34, y + 14, 68, 22, 'box-ns', 11));
        for (let k = 0; k < 4; k++) grp.append(line([x + w / 2 - 24 + k * 16, y + 42], [x + w / 2 - 28 + k * 16, y + 54], 'wire'));
      } else grp.append(rect(x + w / 2 - 14, y + 16, 28, 28, 'box-warn', 14));
      // asphalt: a dark strip with a puddle when wet
      grp.append(rect(x + 14, y + hgt - 56, w - 28, 24, 'box-kernel', 3));
      if (pic.wet) grp.append(rect(x + w / 2 - 26, y + hgt - 50, 52, 10, 'box-ns', 5));
      grp.append(text(x + w / 2, y + hgt - 14, shown ? t(bad ? bi('запрещено', 'forbidden') : bi('допустимо', 'allowed')) : '?', 'dx-small', 0, 'middle'));
      grp.append(text(x + w / 2, y + 78, t(bi(pic.rain ? 'дождь' : 'нет дождя', pic.rain ? 'rain' : 'no rain')), 'dx-small dx-muted', 0, 'middle'));
      grp.append(text(x + w / 2, y + 96, t(bi(pic.wet ? 'мокро' : 'сухо', pic.wet ? 'wet' : 'dry')), 'dx-small dx-muted', 0, 'middle'));
      g.append(grp);
    });
  },
  delta(_prev, next) {
    return fmt(bi('На табличках теперь {name}.', 'The plates now hold {name}.'), { name: t(FORM_TEXT[next[0].state.form].name) });
  },
  done: bi('Переберите все четыре положения табличек. Исходное утверждение и контрапозиция запрещают одну картинку, обратное и противоположное — другую, поэтому обратное и противоположное равносильны друг другу, но не исходному.', 'Try all four positions of the plates. The original and the contrapositive forbid one picture, the converse and the inverse another, so the converse and the inverse are equivalent to each other but not to the original.'),
};
