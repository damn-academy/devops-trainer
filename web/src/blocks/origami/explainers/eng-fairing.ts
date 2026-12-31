// origami.x.eng-fairing — packing a panel under a rocket fairing. A square
// panel has to ride under the fairing of an imaginary rocket and open in
// orbit. The model tries four ways and shows, for each, the packed size
// beside the fairing's silhouette and how many separate motions the panel
// needs to open: no folds at all, an accordion in one direction, a map fold
// (an accordion, then the strip folded again across) and the Miura pattern.
// The packed sizes come from the same exact geometry as the Miura panel
// (eng-miura.ts): the accordion is the 90° case of the pattern, the map is
// that accordion folded once more, and the Miura sheet folds to 85°.
//
// The rocket and its fairing are imaginary (the lesson is not about one
// launcher): usable height 10 m, the diameter is a knob. The cell of the
// pattern is 0.5 m. Break: opening the map in the wrong order, the first
// fold before the second, which the stacked layers do not allow.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { faces2, flat, geo, poly, rad, sub, type Cam, type Face3, type V3, engRegister } from './eng-kit';
import { miura, miuraBox, miuraDraw } from './eng-miura';

export const CELL = 0.5; // m
export const FAIRING_H = 10; // m, usable height of the imaginary fairing
const GAMMA = 70;

export type Method = 'flat' | 'accordion' | 'map' | 'miura';

export interface Packed { dims: [number, number, number]; motions: number }

/** Packed size (metres, sorted from the largest) and the number of separate motions to open, for a panel of side P. */
export function packed(method: Method, P: number, theta = 85, theta2 = 85): Packed {
  const n = Math.max(2, Math.round(P / CELL));
  const sort = (d: number[]): [number, number, number] => d.sort((a, b) => b - a) as [number, number, number];
  if (method === 'flat') return { dims: sort([P, P, 0.01]), motions: 0 };
  if (method === 'accordion') {
    const b = miuraBox(miura(n, n, 90, theta, CELL, CELL));
    return { dims: sort([b.w, b.l, b.h]), motions: 1 };
  }
  if (method === 'map') {
    const b = miuraBox(miura(n, n, 90, 85, CELL, CELL));
    // The strip (length b.w, width b.l, height b.h) is folded again across, in panels one cell long.
    const along = n * CELL * Math.cos(rad(theta2));
    const up = Math.max(b.h, CELL * Math.sin(rad(theta2)));
    return { dims: sort([Math.max(along, CELL * 0.2), b.l + 0.01, up]), motions: 2 };
  }
  const b = miuraBox(miura(n, n, GAMMA, theta, CELL, CELL));
  return { dims: sort([b.w, b.l, b.h]), motions: 1 };
}

/** Does a packed box fit: the longest side along the rocket axis, the other two inside the circle of the fairing. */
export function fits(p: Packed, D: number): { ok: boolean; why: 'long' | 'wide' | null } {
  const [a, b, c] = p.dims;
  if (a > FAIRING_H) return { ok: false, why: 'long' };
  if (Math.hypot(b, c) > D) return { ok: false, why: 'wide' };
  return { ok: true, why: null };
}

export interface FState { method: Method; theta: number; theta2: number; phase: string; wrongOrder?: boolean }

const m1 = (x: number) => x.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
const e1 = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 1 });

export function runFairing(p: Params, broken: Set<string>): Frame<FState>[] {
  const P = Number(p.panel), D = Number(p.diameter);
  const fr: Frame<FState>[] = [];
  const st = (method: Method, theta: number, theta2: number, phase: string, extra: Partial<FState> = {}): FState => ({ method, theta, theta2, phase, ...extra });
  const fl = packed('flat', P), ac = packed('accordion', P), mp = packed('map', P), mi = packed('miura', P);
  fr.push({ id: 'flat', focus: 'panel', state: st('flat', 0, 0, 'flat'), caption: bi(
    `Панель со стороной ${m1(P)} м нужно доставить на орбиту под обтекателем условной ракеты диаметром ${m1(D)} м. Без складок она ${fits(fl, D).ok ? 'помещается, но только потому, что меньше обтекателя' : 'не помещается, потому что обтекатель уже панели'}.`,
    `A panel ${e1(P)} m on a side has to reach orbit under the fairing of an imaginary rocket ${e1(D)} m across. Without folds it ${fits(fl, D).ok ? 'fits, but only because it is smaller than the fairing' : 'does not fit: the fairing is narrower than the panel'}.`) });
  fr.push({ id: 'acc-fold', focus: 'panel', state: st('accordion', 50, 0, 'fold'), caption: bi('Первый способ — гармошка: складки идут в одном направлении, и панель сжимается только поперёк этих складок, а вдоль них сохраняет прежнюю длину.', 'The first way is an accordion: the creases run in one direction, and the panel shrinks only across them while keeping its full length along them.') });
  const facc = fits(ac, D);
  fr.push({ id: 'acc-packed', focus: 'box', state: st('accordion', 85, 0, 'packed'), caption: bi(
    `Гармошка сложена в полосу длиной ${m1(ac.dims[0])} м. ${facc.ok ? 'Полоса встаёт вдоль оси ракеты, и её раскрывают одним движением.' : facc.why === 'long' ? `Полоса длиннее полезной высоты обтекателя (${FAIRING_H} м), и под ним она не помещается.` : 'Полоса шире обтекателя.'}`,
    `The accordion is folded into a strip ${e1(ac.dims[0])} m long. ${facc.ok ? 'The strip stands along the rocket’s axis and opens in one motion.' : facc.why === 'long' ? `The strip is longer than the usable height of the fairing (${FAIRING_H} m) and does not fit under it.` : 'The strip is wider than the fairing.'}`) });
  fr.push({ id: 'map-fold', focus: 'panel', state: st('map', 85, 45, 'fold'), caption: bi('Второй способ — как дорожная карта: полосу из сложенных слоёв складывают ещё раз, поперёк первых складок. Новые складки проходят сразу через все слои.', 'The second way is like a road map: the strip of folded layers is folded once more, across the first creases. The new creases go through all the layers at once.') });
  const fmap = fits(mp, D);
  fr.push({ id: 'map-packed', focus: 'motions', state: st('map', 85, 85, 'packed'), caption: bi(
    `Карта сложена в блок ${m1(mp.dims[0])} × ${m1(mp.dims[1])} × ${m1(mp.dims[2])} м и ${fmap.ok ? 'помещается' : 'всё равно не помещается'}. Но раскрывать её придётся в два приёма и строго в обратном порядке: сначала вторые складки, потом первые, а значит, нужны два привода.`,
    `The map is folded into a block ${e1(mp.dims[0])} × ${e1(mp.dims[1])} × ${e1(mp.dims[2])} m and ${fmap.ok ? 'fits' : 'still does not fit'}. But it has to open in two stages and strictly in reverse order, first the second creases and then the first, which takes two drives.`) });
  if (broken.has('order')) {
    fr.push({ id: 'map-wrong', focus: 'motions', state: st('map', 85, 85, 'wrong', { wrongOrder: true }), caption: bi('Пробуем раскрыть карту в неправильном порядке и тянем сначала за первые складки. Они спрятаны внутри стопки, которую держат вторые складки, и повернуться не могут.', 'We try to open the map in the wrong order and pull the first creases first. They are hidden inside the stack that the second creases hold together, and they cannot turn.'),
      stop: { tool: 'stage 1 locked: stage 2 still folded', note: bi('Сложенную в два приёма карту раскрывают только в обратном порядке. Для спутника это значит два привода и строгую последовательность команд, а сбой первой команды оставляет панель сложенной.', 'A map folded in two stages opens only in reverse order. For a satellite this means two drives and a strict order of commands, and a failure of the first command leaves the panel folded.') } });
    return fr;
  }
  fr.push({ id: 'miura-fold', focus: 'panel', state: st('miura', 45, 0, 'fold'), caption: bi(`Третий способ — узор Миуры с параллелограммами под углом ${GAMMA}°. Все складки поворачиваются одновременно, и панель сжимается сразу в двух направлениях.`, `The third way is the Miura pattern with parallelograms at ${GAMMA}°. All creases turn at once, and the panel shrinks in two directions together.`) });
  const fmi = fits(mi, D);
  fr.push({ id: 'miura-packed', focus: 'motions', state: st('miura', 85, 0, 'packed'), caption: bi(
    `Панель с узором Миуры сложена в блок ${m1(mi.dims[0])} × ${m1(mi.dims[1])} × ${m1(mi.dims[2])} м и ${fmi.ok ? 'помещается под обтекателем' : 'пока не помещается, попробуйте панель поменьше или обтекатель пошире'}. Блок крупнее, чем у карты, зато раскрывается одним движением, если развести два противоположных угла.`,
    `The Miura panel is folded into a block ${e1(mi.dims[0])} × ${e1(mi.dims[1])} × ${e1(mi.dims[2])} m and ${fmi.ok ? 'fits under the fairing' : 'does not fit yet; try a smaller panel or a wider fairing'}. The block is larger than the map’s, but it opens in one motion when two opposite corners are pulled apart.`) });
  return fr;
}

const knobs: Knob[] = [
  { id: 'panel', label: bi('Сторона панели', 'Panel side'), kind: 'range', default: 12, min: 4, max: 20, step: 1, unit: bi('м', 'm'), group: bi('Груз', 'Payload') },
  { id: 'diameter', label: bi('Диаметр обтекателя', 'Fairing diameter'), kind: 'range', default: 4, min: 3, max: 5, step: 0.5, unit: bi('м', 'm'), group: bi('Ракета', 'Rocket') },
];

const asks: Ask[] = [{
  id: 'motions',
  prompt: bi('Панель с узором Миуры сложена. Сколько отдельных движений понадобится, чтобы раскрыть её на орбите?', 'The Miura panel is folded. How many separate motions will it take to open it in orbit?'),
  options: [
    { id: 'one', text: bi('одно', 'one') },
    { id: 'two', text: bi('два, как у карты', 'two, as for the map') },
    { id: 'many', text: bi('по одному на каждую складку', 'one for every crease') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'miura-packed',
  resolve: () => 'one',
  why: bi('Грани узора Миуры жёсткие, а складки связаны так, что у всего листа одна степень свободы. Поэтому раскрытие двух противоположных углов поворачивает все складки сразу.', 'The facets of the Miura pattern are rigid, and the creases are linked so that the whole sheet has one degree of freedom. So pulling two opposite corners apart turns every crease at once.'),
}];

const cards: Scene<FState>['cards'] = {
  panel: { title: bi('Панель', 'The panel'), what: bi('Квадратная панель, которую нужно сложить для запуска и раскрыть на орбите. Это может быть солнечная батарея или мембрана антенны.', 'A square panel that has to be folded for launch and opened in orbit. It could be a solar array or an antenna membrane.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Ручка «Сторона панели» и способ складывания, который показывает текущий шаг.', 'The «Panel side» knob and the folding method of the current step.') },
  fairing: { title: bi('Обтекатель', 'The fairing'), what: bi('Носовая часть ракеты, под которой груз проходит атмосферу. Груз должен поместиться в её диаметр и полезную высоту.', 'The nose of the rocket that shields the payload through the atmosphere. The payload has to fit its diameter and usable height.'), whoLabel: bi('В модели', 'In the model'), who: bi('Ракета в модели условная, полезная высота её обтекателя 10 м, а диаметр задаёт ручка.', 'The rocket is imaginary: the usable height is 10 m, and the knob sets the diameter.') },
  box: { title: bi('Сложенный груз', 'The packed payload'), what: bi('Блок, в который сложилась панель, в том же масштабе, что обтекатель. Самой длинной стороной он встаёт вдоль оси ракеты.', 'The block the panel folded into, at the same scale as the fairing. It stands with its longest side along the rocket’s axis.'), whoLabel: bi('Цвет', 'Colour'), who: bi('Зелёная рамка значит, что блок помещается, красная значит, что не помещается.', 'A green frame means the block fits, a red one means it does not.') },
  motions: { title: bi('Движения для раскрытия', 'Motions to open'), what: bi('Сколько отдельных движений, а значит и приводов, нужно, чтобы раскрыть сложенную панель.', 'How many separate motions, and so how many drives, it takes to open the folded panel.'), whoLabel: bi('Почему важно', 'Why it matters'), who: bi('Каждый привод добавляет массу и может отказать, поэтому инженеры стараются обойтись меньшим числом движений.', 'Every drive adds mass and can fail, so engineers try to manage with fewer motions.') },
  size: { title: bi('Размер блока', 'Block size'), what: bi('Три размера сложенного блока в метрах, от большего к меньшему.', 'The three sizes of the packed block in metres, from the largest.'), whoLabel: bi('Как считается', 'How it is computed'), who: bi('По точной геометрии узора Миуры (Шенк и Гест, 2013) при ячейке 0,5 м.', 'From the exact geometry of the Miura pattern (Schenk and Guest, 2013) with a 0.5 m cell.') },
};

function accordionFaces(n: number, len: number, width: number, theta: number, c0: V3): Face3[] {
  const fs: Face3[] = [];
  const x = (k: number) => k * len * Math.cos(rad(theta));
  const z = (k: number) => (k % 2 ? len * Math.sin(rad(theta)) : 0);
  for (let k = 0; k < n; k++) fs.push({ id: `s${k}`, pts: [[x(k), 0, z(k)], [x(k + 1), 0, z(k + 1)], [x(k + 1), width, z(k + 1)], [x(k), width, z(k)]].map((q) => sub(q as V3, c0)) });
  return fs;
}

export const fairingScene: Scene<FState> = {
  id: 'origami.x.eng-fairing',
  title: bi('Сложить большое в маленькое: панель под обтекателем', 'Packing big into small: a panel under the fairing'),
  summary: bi('Четыре способа уложить панель под обтекатель ракеты: без складок, гармошкой, как карту и узором Миуры, с размером и числом движений для каждого.', 'Four ways to pack a panel under a rocket fairing, with no folds, as an accordion, as a map and with the Miura pattern, each with its size and the number of motions.'),
  knobs,
  breaks: [{ id: 'order', label: bi('Раскрыть карту не в том порядке', 'Open the map in the wrong order') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 600 } : { w: 760, h: 460 }),
  run: runFairing,
  objects(f, v) {
    const P = Number(v.p.panel), D = Number(v.p.diameter);
    const st = f.state;
    const out: Obj[] = [];
    // The drawing shows at most 10 cells per side; the sizes below are computed for the real panel.
    const n = Math.min(10, Math.max(2, Math.round(P / CELL)));
    const scale = (v.narrow ? 170 : 250) / (n * 1.25);
    const cam: Cam = v.narrow ? { yaw: 32, pitch: 38, scale, cx: 120, cy: 160 } : { yaw: 32, pitch: 38, scale, cx: 240, cy: 230 };
    if (st.method === 'flat') {
      out.push(miuraDraw('panel', n, n, 90, 0, cam, { creases: false, card: 'panel' }));
    } else if (st.method === 'accordion') {
      out.push(miuraDraw('panel', n, n, 90, st.theta, cam, { card: 'panel' }));
    } else if (st.method === 'miura') {
      out.push(miuraDraw('panel', n, n, GAMMA, st.theta, cam, { card: 'panel' }));
    } else {
      // The strip of stacked layers (one cell wide after the first accordion) folded again across.
      const strip = miuraBox(miura(n, n, 90, 85, CELL, CELL));
      const w = Math.max(strip.l, 0.08) / CELL;
      const c0: V3 = [(n * Math.cos(rad(st.theta2))) / 2, w / 2, Math.sin(rad(st.theta2)) / 2];
      out.push(geo('panel', faces2(accordionFaces(n, 1, w, st.theta2, c0), cam), [], { card: 'panel' }));
    }
    // The fairing: side view on the right, metres to pixels.
    const H = v.narrow ? 250 : 380;
    const k = (H - 40) / (FAIRING_H + 2.5);
    const fx = v.narrow ? 250 : 600, fy = v.narrow ? 330 : 50;
    const r = (D / 2) * k, top = fy + 2.5 * k, bottom = fy + (FAIRING_H + 2.5) * k;
    const shell = poly([[fx - r, bottom], [fx - r, top], [fx, fy], [fx + r, top], [fx + r, bottom]]);
    out.push(flat('fairing', [{ id: 'shell', d: shell, cls: 'eng-fairing' }, { id: 'base', d: poly([[fx - r - 8, bottom], [fx + r + 8, bottom]]), cls: 'eng-axis' }], { card: 'fairing' }));
    const pk = packed(st.method, P, st.method === 'map' ? 85 : st.theta, st.theta2);
    const fit = fits(pk, D);
    const showBox = st.phase === 'packed' || st.phase === 'flat' || st.phase === 'wrong';
    if (showBox && st.method !== 'flat') {
      const bw = Math.min(Math.hypot(pk.dims[1], pk.dims[2]) * k, (v.narrow ? 100 : 150));
      const bh = Math.min(pk.dims[0] * k, bottom - fy + 10);
      out.push(flat('box', [{ id: 'b', d: poly([[fx - bw / 2, bottom - 2], [fx - bw / 2, bottom - 2 - bh], [fx + bw / 2, bottom - 2 - bh], [fx + bw / 2, bottom - 2]], true), cls: `eng-fairing ${fit.ok ? 'eng-fit' : 'eng-nofit'}` }], { card: 'box' }));
    }
    out.push({ key: 'dim-d', kind: 'text', x: fx - 60, y: bottom + 4, w: 120, h: 16, label: `⌀ ${D.toLocaleString(t(bi('ru-RU', 'en-US')))} ${t(bi('м', 'm'))}`, card: 'fairing', props: { anchor: 'middle', size: 'small' } });
    out.push({ key: 'dim-h', kind: 'text', x: fx + r + 6, y: (top + bottom) / 2 - 8, w: 50, h: 16, label: `${FAIRING_H} ${t(bi('м', 'm'))}`, card: 'fairing', props: { size: 'small' } });
    out.push({ key: 'fit', kind: 'chip', x: fx - 70, y: v.narrow ? 300 : 440 - 20, w: 140, h: 24, label: showBox ? (fit.ok ? t(bi('помещается', 'fits')) : t(bi('не помещается', 'does not fit'))) : t(bi('складываем…', 'folding…')), state: showBox && !fit.ok ? 'err' : undefined, card: 'box', props: { fam: showBox && fit.ok ? 'node' : 'neutral' } });
    const cx0 = v.narrow ? 16 : 20, cy0 = v.narrow ? 330 : 360;
    out.push({ key: 'c-motions', kind: 'counter', x: cx0, y: cy0, w: 150, h: 40, label: t(bi('движений для раскрытия', 'motions to open')), card: 'motions', props: { n: pk.motions } });
    out.push({ key: 'c-size', kind: 'text', x: cx0, y: cy0 + (v.narrow ? 56 : 50), w: v.narrow ? 200 : 300, h: 16, label: `${t(bi('блок', 'block'))} ${pk.dims.map((d) => d.toLocaleString(t(bi('ru-RU', 'en-US')), { maximumFractionDigits: 1 })).join(' × ')} ${t(bi('м', 'm'))}`, card: 'size', props: { mono: true } });
    if (st.wrongOrder) out.push({ key: 'locked', kind: 'chip', x: v.narrow ? 16 : 120, y: v.narrow ? 280 : 60, w: 200, h: 26, label: t(bi('первые складки заперты', 'first creases locked')), state: 'err', card: 'motions', props: { fam: 'neutral' } });
    return out;
  },
  done: bi('Просмотр завершён. Увеличьте панель до 20 м или сузьте обтекатель и посмотрите, какой способ ещё помещается.', 'Walkthrough complete. Grow the panel to 20 m or narrow the fairing and see which method still fits.'),
};

export const fairingExplainer = engRegister(fairingScene, ['origami.deployable-structure', 'origami.miura-ori']);
