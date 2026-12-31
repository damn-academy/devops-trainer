// csintro.sampling — «Оцифровка звука» (plan, module 3, lesson 3.3). A
// synthesised tone (not a recording) runs across a window of 20 ms. The
// knob «samples per second» puts vertical sampling lines on it, the knob
// «bits per sample» puts horizontal levels; every sample is rounded to the
// nearest level, and the rebuilt signal is drawn as steps over the original
// and can be played next to it. Below twice the tone's frequency the samples
// fit a slower wave better than the real one: the model draws that wave and
// names the effect, the sampling theorem, as a simplification.

import { h } from '../../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export const WINDOW_MS = 20;

export interface SS {
  stage: 'wave' | 'samples' | 'levels' | 'rebuilt';
  samples: { t: number; v: number; q: number }[];
}

/** Round a value of −1…1 to the nearest of 2^bits levels spread evenly over −1…1. */
export function quantize(v: number, bits: number): number {
  const n = 2 ** bits;
  const step = 2 / (n - 1);
  return Math.max(-1, Math.min(1, -1 + Math.round((v + 1) / step) * step));
}

/** The frequency the samples look like: the tone folded into 0…rate/2 (signed, for the phase). */
export function aliasOf(freq: number, rate: number): number {
  return freq - rate * Math.round(freq / rate);
}

export const AMP = 0.9;

export function sampleTone(freq: number, rate: number, bits: number, ms = WINDOW_MS): SS['samples'] {
  const out: SS['samples'] = [];
  const count = Math.floor((ms / 1000) * rate);
  for (let k = 0; k <= count; k++) {
    const tt = k / rate;
    const v = AMP * Math.sin(2 * Math.PI * freq * tt);
    out.push({ t: tt, v, q: quantize(v, bits) });
  }
  return out;
}

const P = (p: Params) => ({ freq: Number(p.freq ?? 440), rate: Number(p.rate ?? 8000), bits: Number(p.bits ?? 8) });

export function samplingRun(p: Params): Frame<SS>[] {
  const { freq, rate, bits } = P(p);
  const samples = sampleTone(freq, rate, bits);
  const alias = Math.abs(aliasOf(freq, rate));
  const fold = rate < 2 * freq;
  const frames: Frame<SS>[] = [
    { id: 'wave', focus: 'wave', state: { stage: 'wave', samples }, caption: fmt(bi('Звук состоит из плавных колебаний давления воздуха. На схеме показан синтезированный чистый тон частотой {f} Гц: за 20 миллисекунд он совершает {cr} {cw}. Чтобы записать его битами, нужны числа, а кривая непрерывна.', 'Sound is made of smooth swings of air pressure. The diagram shows a synthesised pure tone of {f} Hz: in 20 milliseconds it makes {c} swings. To write it in bits we need numbers, and the curve is continuous.'), { f: freq, c: Math.round(freq * 0.02 * 10) / 10, cr: String(Math.round(freq * 0.02 * 10) / 10).replace('.', ','), cw: Number.isInteger(Math.round(freq * 0.02 * 10) / 10) ? pluralRu(Math.round(freq * 0.02), ['колебание', 'колебания', 'колебаний']) : 'колебания' }) },
    { id: 'samples', focus: 'samples', state: { stage: 'samples', samples }, caption: fmt(bi('Сначала идёт дискретизация: {r} раз в секунду прибор измеряет высоту кривой. В окно длиной 20 миллисекунд попадает {n} {w}, а всё, что происходит между отсчётами, пропадает.', 'Sampling: {r} times a second the device measures the height of the curve. In the 20-millisecond window that is {n} samples; whatever happens between them is lost.'), { r: rate, n: samples.length, w: pluralRu(samples.length, ['отсчёт', 'отсчёта', 'отсчётов']) }) },
    { id: 'levels', focus: 'levels', state: { stage: 'levels', samples }, caption: fmt(bi('Затем идёт квантование: каждый отсчёт округляется до ближайшего из {l} уровней, потому что на отсчёт отведено {b} {bw}. Каждая точка сдвигается к ближайшей горизонтальной линии.', 'Quantisation: each sample is rounded to the nearest of {l} levels, because a sample gets {b} bits. The dot moves to its horizontal line.'), { l: 2 ** bits, b: bits, bw: pluralRu(bits, ['бит', 'бита', 'бит']) }) },
  ];
  let caption: Bi;
  if (fold) caption = fmt(bi('Отсчётов меньше, чем два на колебание ({r} в секунду при тоне {f} Гц). Через точки проходит более медленная волна в {a} Гц, и восстановленный звук будет ниже настоящего. Это наложение частот: по теореме отсчётов, которую курс приводит без доказательства, частота дискретизации должна быть больше удвоенной частоты сигнала.', 'There are fewer than two samples per swing ({r} a second for a {f} Hz tone). A slower wave of {a} Hz passes through the dots, and the rebuilt sound will be lower than the real one. This is aliasing: by the sampling theorem, which the course gives without proof, the sample rate has to exceed twice the frequency of the signal.'), { r: rate, f: freq, a: Math.round(alias) });
  else if (bits <= 4) caption = fmt(bi('Ступеньки повторяют волну, но при {b} битах уровней всего {l}, и разница между ступеньками и кривой слышна как треск квантования. Одна секунда такой записи занимает {r} × {b} = {s} бит.', 'The steps follow the wave, but with {b} bits there are only {l} levels, and the gap between the steps and the curve is heard as quantisation crackle. One second of such a recording takes {r} × {b} = {s} bits.'), { b: bits, l: 2 ** bits, r: rate, s: rate * bits });
  else caption = fmt(bi('Восстановленный сигнал, то есть ступеньки из отсчётов, почти совпадает с исходной волной. Одна секунда такой записи занимает {r} отсчётов × {b} бит = {s} бит, то есть {B} байтов на один канал.', 'The rebuilt signal, steps made of the samples, nearly matches the original wave. One second of such a recording takes {r} samples × {b} bits = {s} bits, that is {B} bytes for one channel.'), { r: rate, b: bits, s: rate * bits, B: (rate * bits) / 8 });
  frames.push({ id: 'rebuilt', focus: fold ? 'alias' : 'rebuilt', state: { stage: 'rebuilt', samples }, caption });
  return frames;
}

export function outcome(p: Params): 'ok' | 'crackle' | 'alias' {
  const { freq, rate, bits } = P(p);
  if (rate < 2 * freq) return 'alias';
  return bits <= 4 ? 'crackle' : 'ok';
}

// ── sound ──

let audio: AudioContext | null = null;
function play(p: Params, rebuilt: boolean): void {
  const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  audio ??= new AC();
  const { freq, rate, bits } = P(p);
  const sr = audio.sampleRate;
  const len = Math.floor(sr * 1.2);
  const buf = audio.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const tt = i / sr;
    let v: number;
    if (!rebuilt) v = AMP * Math.sin(2 * Math.PI * freq * tt);
    else {
      const k = Math.floor(tt * rate);
      v = quantize(AMP * Math.sin((2 * Math.PI * freq * k) / rate), bits);
    }
    const fade = Math.min(1, i / 800, (len - i) / 800);
    d[i] = 0.2 * v * fade;
  }
  const src = audio.createBufferSource();
  src.buffer = buf;
  src.connect(audio.destination);
  src.start();
}

export const samplingScene: Scene<SS> = {
  id: 'csintro.sampling',
  title: bi('Оцифровка звука', 'Digitising sound'),
  summary: bi(
    'Схема показывает синтезированный тон длиной 20 миллисекунд. Ручка «Отсчётов в секунду» ставит вертикальные линии измерений, ручка «Бит на отсчёт» ставит горизонтальные уровни, а ступеньки поверх волны показывают, что останется от звука после записи. Исходный тон и запись можно послушать кнопками под схемой.',
    'The diagram shows a synthesised tone 20 milliseconds long. The knob “Samples per second” draws the vertical lines of the measurements, the knob “Bits per sample” draws the horizontal levels, and the steps over the wave show what is left of the sound after recording. The buttons under the diagram play the original tone and the recording.'),
  legend: [
    { cls: 'sw-run', text: bi('исходная волна', 'the original wave') },
    { cls: 'sw-warn', text: bi('отсчёты и восстановленные ступеньки', 'the samples and the rebuilt steps') },
    { cls: 'sw-err', text: bi('волна, которую на самом деле описывают отсчёты, при наложении частот', 'the wave the samples really describe, when aliasing happens') },
  ],
  knobs: [
    { id: 'freq', label: bi('Частота тона', 'Tone frequency'), kind: 'choice', default: '440', options: [{ id: '220', label: bi('220 Гц', '220 Hz') }, { id: '440', label: bi('440 Гц', '440 Hz') }, { id: '1000', label: bi('1000 Гц', '1000 Hz') }] },
    { id: 'rate', label: bi('Отсчётов в секунду (частота дискретизации)', 'Samples per second (sample rate)'), kind: 'choice', default: '8000', options: ['44100', '8000', '1500', '1200', '600'].map((r) => ({ id: r, label: bi(`${r} Гц`, `${r} Hz`) })) },
    { id: 'bits', label: bi('Бит на отсчёт', 'Bits per sample'), kind: 'choice', default: '8', options: ['16', '8', '4', '3', '2'].map((b) => ({ id: b, label: bi(b, b) })) },
  ],
  asks: [
    {
      id: 'alias',
      prompt: bi('Частота дискретизации падает до 600 Гц при тоне 440 Гц. Что будет со звуком после записи?', 'The sample rate drops to 600 Hz for a 440 Hz tone. What happens to the sound after recording?'),
      options: [{ id: 'alias', text: bi('Он станет ниже: точки опишут более медленную волну', 'It gets lower: the dots describe a slower wave') }, { id: 'ok', text: bi('Звук останется тем же, только тише', 'The sound stays the same, only quieter') }, { id: 'crackle', text: bi('Высота та же, но появится треск', 'Same pitch, but crackle appears') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'rate' && c.value === '600' && String(p.freq) === '440',
      resolve: (_f, p) => outcome(p),
      why: bi('На одно колебание тона 440 Гц приходится меньше двух отсчётов, и через отсчёты проходит волна в 600 − 440 = 160 Гц.', 'One swing of a 440 Hz tone gets fewer than two samples, and a wave of 600 − 440 = 160 Hz passes through the samples.'),
    },
  ],
  cards: {
    wave: { title: bi('Исходная волна', 'The original wave'), what: bi('Волна показывает, как давление воздуха меняется во времени. Частота волны равна числу колебаний в секунду и измеряется в герцах: чем выше частота, тем выше звук. Волна синтезирована по формуле синуса, это не запись голоса.', 'The wave shows how air pressure changes over time. Its frequency is the number of swings a second, measured in hertz: the higher the frequency, the higher the sound. The wave is synthesised from a sine formula; it is not a voice recording.'), who: bi('Частоту меняет ручка «Частота тона».', 'The frequency is changed with the knob “Tone frequency”.'), whoLabel: bi('Как изменить', 'How to change it') },
    samples: { title: bi('Отсчёты', 'The samples'), what: bi('Отсчётами называют измерения высоты волны через равные промежутки времени. Компакт-диск делает 44 100 измерений в секунду, а старый телефон делает 8000.', 'Measurements of the wave’s height at equal intervals. A compact disc takes 44,100 measurements a second, an old telephone 8000.'), who: bi('Число отсчётов меняет ручка «Отсчётов в секунду (частота дискретизации)».', 'The number of samples is changed with the knob “Samples per second (sample rate)”.'), whoLabel: bi('Как изменить', 'How to change it') },
    levels: { title: bi('Уровни квантования', 'The quantisation levels'), what: bi('Уровнями называют числа, которыми можно записать отсчёт. При n битах уровней 2ⁿ: при 16 битах их 65 536, а при 2 битах всего 4.', 'The levels are the numbers a sample can be written with. With n bits there are 2ⁿ of them: 65,536 with 16 bits, only 4 with 2 bits.'), who: bi('Число уровней меняет ручка «Бит на отсчёт».', 'The number of levels is changed with the knob “Bits per sample”.'), whoLabel: bi('Как изменить', 'How to change it') },
    rebuilt: { title: bi('Восстановленный сигнал', 'The rebuilt signal'), what: bi('Восстановленный сигнал воспроизведёт динамик: каждый отсчёт держится до следующего отсчёта. Отличие от исходной волны и есть потеря при оцифровке.', 'The rebuilt signal is what a speaker will play: each sample is held until the next one. The difference from the original wave is what digitising loses.'), who: bi('Сигнал можно послушать кнопкой «Послушать запись» под схемой.', 'You can hear the signal with the button “Play the recording” under the diagram.'), whoLabel: bi('Как послушать', 'How to hear it') },
    alias: { title: bi('Ложная волна', 'The false wave'), what: bi('Если отсчётов меньше двух на колебание, через них проходит волна меньшей частоты. Запись не может отличить её от настоящей и воспроизводит её.', 'With fewer than two samples per swing, a wave of lower frequency passes through them. The recording cannot tell it from the real one and plays it back.'), who: bi('Ложная волна появляется, когда частота дискретизации меньше удвоенной частоты тона.', 'The false wave appears when the sample rate is below twice the tone frequency.'), whoLabel: bi('Когда появляется', 'When it appears') },
  },
  size: (n) => (n ? { w: 380, h: 300 } : { w: 860, h: 320 }),
  run: (p) => samplingRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const { freq, rate, bits } = P(v.p);
    const W = n ? 340 : 800, H = n ? 220 : 240, ox = 20, oy = 30;
    const X = (tt: number) => ox + (tt * 1000 / WINDOW_MS) * W;
    const Y = (val: number) => oy + H / 2 - (val * H) / 2;
    g.append(rect(ox, oy, W, H, 'box', 4));
    g.append(text(ox, oy - 10, t(bi('20 миллисекунд звука', '20 milliseconds of sound')), 'dx-small dx-muted'));
    const st = f.state;
    // levels
    if (st.stage === 'levels' || st.stage === 'rebuilt') {
      const n2 = 2 ** bits;
      const lv = el('levels', samplingScene, '');
      if (n2 <= 32) for (let k = 0; k < n2; k++) lv.append(line([ox, Y(-1 + (2 * k) / (n2 - 1))], [ox + W, Y(-1 + (2 * k) / (n2 - 1))], 'wire-dash'));
      else lv.append(text(ox + W - 6, oy + 14, t(fmt(bi('{l} уровней: линии слишком густые, чтобы их рисовать', '{l} levels, too dense to draw'), { l: n2 })), 'dx-small dx-muted', 0, 'end'));
      g.append(lv);
    }
    // the wave
    let d = '';
    for (let i = 0; i <= 400; i++) {
      const tt = (i / 400) * (WINDOW_MS / 1000);
      d += `${i ? 'L' : 'M'}${X(tt).toFixed(1)} ${Y(AMP * Math.sin(2 * Math.PI * freq * tt)).toFixed(1)}`;
    }
    const wave = path(d, 'wire');
    wave.setAttribute('style', 'stroke:var(--c-ok)');
    g.append(el('wave', samplingScene, '', wave));
    if (st.stage === 'wave') return;
    const few = st.samples.length <= 200;
    const sm = el('samples', samplingScene, '');
    for (const s of st.samples) {
      if (few) sm.append(line([X(s.t), oy], [X(s.t), oy + H], 'wire-thin'));
      const val = st.stage === 'samples' ? s.v : s.q;
      if (few) sm.append(rect(X(s.t) - 3, Y(val) - 3, 6, 6, 'box-warn', 3));
    }
    if (!few) sm.append(text(ox + 6, oy + H - 8, t(fmt(bi('{n} {w}: линии слились', '{n} samples: the lines merge'), { n: st.samples.length, w: pluralRu(st.samples.length, ['отсчёт', 'отсчёта', 'отсчётов']) })), 'dx-small dx-muted'));
    g.append(sm);
    if (st.stage !== 'rebuilt') return;
    let sd = '';
    st.samples.forEach((s, k) => {
      const x1 = X(s.t), x2 = X(Math.min(WINDOW_MS / 1000, s.t + 1 / rate));
      sd += `${k ? 'L' : 'M'}${x1.toFixed(1)} ${Y(s.q).toFixed(1)}L${x2.toFixed(1)} ${Y(s.q).toFixed(1)}`;
    });
    const steps = path(sd, 'wire');
    steps.setAttribute('style', 'stroke:var(--c-warn);stroke-width:2.4');
    g.append(el('rebuilt', samplingScene, '', steps));
    if (rate < 2 * freq) {
      const a = aliasOf(freq, rate);
      let ad = '';
      for (let i = 0; i <= 300; i++) {
        const tt = (i / 300) * (WINDOW_MS / 1000);
        ad += `${i ? 'L' : 'M'}${X(tt).toFixed(1)} ${Y(AMP * Math.sin(2 * Math.PI * a * tt)).toFixed(1)}`;
      }
      g.append(el('alias', samplingScene, '', path(ad, 'wire-err'), text(ox + W - 6, oy + H + 18, t(fmt(bi('отсчёты описывают волну {a} Гц', 'the samples describe a {a} Hz wave'), { a: Math.round(Math.abs(a)) })), 'dx-small dx-errt', 0, 'end')));
    }
  },
  below(_f, p) {
    const o = outcome(p);
    const say: Record<string, Bi> = {
      ok: bi('На слух запись почти не отличается от исходного тона.', 'By ear the recording hardly differs from the original tone.'),
      crackle: bi('На слух запись звучит тем же тоном, но с хриплым треском квантования.', 'By ear the recording has the same pitch but a hoarse quantisation crackle.'),
      alias: bi('На слух запись звучит заметно ниже исходного тона: слышна ложная, более медленная волна.', 'By ear the recording sounds clearly lower than the original tone: the false, slower wave is heard.'),
    };
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Послушать (тихо, 1 секунда)', 'Listen (quietly, 1 second)'))),
      h('div.dx-cmds', {},
        h('button.btn.small', { type: 'button', 'data-dx-key': 'play-orig', onclick: () => play(p, false) }, t(bi('Исходный тон', 'Original tone'))),
        h('button.btn.small', { type: 'button', 'data-dx-key': 'play-rec', onclick: () => play(p, true) }, t(bi('Послушать запись', 'Play the recording')))),
      h('p.dx-small', {}, t(say[o])));
  },
  delta(_a, _b, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const o = outcome(p1);
    return o === 'alias' ? bi('Отсчётов стало меньше двух на колебание, и через них проходит ложная медленная волна.', 'There are now fewer than two samples per swing, and a false slow wave passes through them.')
      : o === 'crackle' ? bi('Частота дискретизации достаточна, но уровней мало, и ступеньки заметно отходят от волны.', 'The sample rate is enough, but there are few levels, and the steps stray visibly from the wave.')
        : bi('Отсчётов и уровней достаточно, и ступеньки близко повторяют волну.', 'There are enough samples and levels, and the steps follow the wave closely.');
  },
  jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
  done: bi('Найдите самую низкую частоту дискретизации, при которой тон 1000 Гц ещё звучит верно, и сравните её с удвоенной частотой тона.', 'Find the lowest sample rate at which the 1000 Hz tone still sounds right, and compare it with twice the tone frequency.'),
};
