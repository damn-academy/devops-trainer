// The csintro final project layer of the code runner (engine/code/extensions.ts):
// the objective goals of the four projects of plan §7.1, which the runner's
// own tests cannot check because they need timing, sizes, operation counts
// or the Turing machine engine. The Python side is py/project_check.py; it
// runs the learner's program in a namespace of its own and compares the
// answers with reference answers computed from fixed seeds.
//
//   layer:csintro.project.router  100 queries on two generated cities (300
//     and 800 crossings): `fastest`, `fewest` and `detour` must return a
//     valid path of the best length; with `timed`, nine queries on a city of
//     2 000 crossings must each take at most `seconds`.
//   layer:csintro.project.archive  `which`: 'round' (30 texts, including
//     the empty and one-character ones, come back unchanged), 'ratio' (the
//     archive of each reference catalogue, Russian and English, is at most
//     `ratio` of its size in UTF-8) or 'damage' (a flipped bit or a cut
//     archive makes `decompress` raise an error instead of returning
//     another text).
//   layer:csintro.project.turing  `which`: 'interp' (the learner's `run`
//     gives the same configurations as the engine's TM class, engine/tm/
//     core.ts, on 20 random machines generated here), 'add', 'abc' or
//     'mine' (the learner's machines on test tapes).
//   layer:csintro.project.search  `which`: 'ok' (50 queries in both
//     languages give the reference ranking), 'speed' (the search through
//     the index executes at least `factor` times fewer lines of Python than
//     a full scan of the catalogue, counted with sys.settrace) or 'suggest'
//     (a word with one typo gets a catalogue word at edit distance 1).
//
// The module `library` (py/library.py) gives the learner and the checks the
// same generated catalogue of invented books.

import { bi, type Bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import type { CaseReport, LayerTest, Plain, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';
import { TM, type TMSpec } from '../../../engine/tm/core';
import CHECK_PY from './py/project_check.py?raw';
import LIBRARY_PY from './py/library.py?raw';

export const PROJECT = ['csintro.project'];

const report = (t: LayerTest, title: Bi, cases: CaseReport[], total = cases.length, passed = cases.filter((c) => c.pass).length): TestReport => ({
  id: t.id, kind: t.kind, title, pass: total > 0 && passed === total && cases.every((c) => c.pass), total, passed, cases, ms: 0,
});

const say = (ru: string, en: string): CaseReport => ({ pass: false, say: bi(ru, en) });
const good = (ru: string, en: string): CaseReport => ({ pass: true, say: bi(ru, en) });

/** A status the Python side returns for a program that did not get to the checks. */
function early(status: string, rest: unknown[]): CaseReport | undefined {
  if (status === 'error') return say(`Программа завершилась ошибкой: ${rest[0]}.`, `The program ended with an error: ${rest[0]}.`);
  if (status === 'nofn') return say(`В программе нет функции \`${rest[0]}\`, а проверка вызывает эту функцию.`, `The program has no function \`${rest[0]}\`, and the check calls that function.`);
  if (status === 'machine') return say(`Машина \`${rest[0]}\` не найдена или записана не в формате задания: словарь с ключами \`'start'\` и \`'rules'\`, где каждое правило имеет вид \`(состояние, символ): (символ, ход, состояние)\`, а ход — одна из букв \`'L'\`, \`'R'\` и \`'N'\`.`, `The machine \`${rest[0]}\` is missing or not in the task's format: a dictionary with the keys \`'start'\` and \`'rules'\`, where every rule looks like \`(state, symbol): (symbol, move, state)\` and the move is one of \`'L'\`, \`'R'\` and \`'N'\`.`);
  if (status === 'tapes') return say('`MINE_TAPES` должен быть списком хотя бы из трёх строк, и на каждой из них проверка запустит вашу машину.', '`MINE_TAPES` must be a list of at least three strings, and the check runs your machine on each of them.');
  if (status === 'copy') return say(`Машина \`MINE\` совпадает с машиной \`${rest[0]}\`, а третья машина должна решать свою задачу.`, `The machine \`MINE\` is the same as \`${rest[0]}\`, and the third machine has to solve a task of its own.`);
  return undefined;
}

async function call(api: LayerApi, fn: string, args: Plain[]): Promise<{ status: string; rest: unknown[] } | { fail: CaseReport }> {
  const h = await api.define({ lang: 'python', src: CHECK_PY });
  const r = await api.call(h, fn, args.map((a) => fromPlain(a)));
  if (!r.ok) {
    const e = r.error;
    if (e?.type === 'TimeLimit' || /time/i.test(e?.type ?? '')) return { fail: say('Проверка не дождалась ответа: функция работает дольше пяти секунд на одном наборе запросов.', 'The check did not get an answer: the function runs for more than five seconds on one set of queries.') };
    return { fail: { pass: false, ...(e ? { error: e } : {}) } };
  }
  const [status, ...rest] = toJS(r.value as Val) as [string, ...unknown[]];
  return { status, rest };
}

const num = (x: number, d: number, lang: 'ru' | 'en') => (lang === 'ru' ? x.toFixed(d).replace('.', ',') : x.toFixed(d));

/** The Russian form of a noun after the number n: one, few, many. */
const pl = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};

// ── router ──

export interface RouterTest extends LayerTest {
  kind: 'layer:csintro.project.router';
  /** Cities as [seed, crossings, queries of each kind: fastest, fewest, detour]. */
  cities: [number, number, [number, number, number]][];
  timed?: { seed: number; n: number; perKind: number; seconds: number };
}

const KINDS = ['fastest', 'fewest', 'detour'] as const;
const KIND_RU: Record<string, string> = { fastest: 'самый быстрый путь', fewest: 'путь через меньше всего перекрёстков', detour: 'объезд закрытой улицы' };
const KIND_EN: Record<string, string> = { fastest: 'the fastest route', fewest: 'the route through the fewest crossings', detour: 'the detour round a closed street' };

function routeWhy(kind: string, a: number, c: number, closed: number[] | null, bad: unknown[]): CaseReport {
  const [why, x, y] = bad as [string, unknown, unknown];
  const q = (lang: 'ru' | 'en') => lang === 'ru'
    ? `Запрос «${KIND_RU[kind]}» от перекрёстка ${a} до перекрёстка ${c}${closed ? ` при закрытой улице ${closed[0]}–${closed[1]}` : ''}: `
    : `The query “${KIND_EN[kind]}” from crossing ${a} to crossing ${c}${closed ? ` with the street ${closed[0]}–${closed[1]} closed` : ''}: `;
  const tail: Bi =
    why === 'none' ? bi('функция вернула None, хотя путь есть.', 'the function returned None, although there is a route.')
    : why === 'nopath' ? bi('пути нет, и функция должна вернуть None.', 'there is no route, and the function must return None.')
    : why === 'type' ? bi(`функция должна вернуть список номеров перекрёстков, а вернула ${x}.`, `the function must return a list of crossing numbers, but it returned ${x}.`)
    : why === 'ends' ? bi(`путь должен начинаться в ${a} и кончаться в ${c}, а он идёт от ${x} до ${y}.`, `the route must start at ${a} and end at ${c}, but it goes from ${x} to ${y}.`)
    : why === 'noedge' ? bi(`в пути есть переход ${x}–${y}, а такой улицы на карте нет.`, `the route steps from ${x} to ${y}, and the map has no such street.`)
    : why === 'closed' ? bi(`путь проходит по закрытой улице ${x}–${y}.`, `the route uses the closed street ${x}–${y}.`)
    : kind === 'fewest' ? bi(`путь проходит ${x} ${pl(Number(x), 'улицу', 'улицы', 'улиц')}, а можно обойтись ${y} ${pl(Number(y), 'улицей', 'улицами', 'улицами')}.`, `the route takes ${x} streets, but ${y} are enough.`)
    : bi(`путь занимает ${x} мин, а самый быстрый — ${y} мин.`, `the route takes ${x} min, and the fastest takes ${y} min.`);
  return { pass: false, say: bi(q('ru') + tail.ru, q('en') + tail.en) };
}

async function router(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as RouterTest;
  if (t.timed) {
    const { seed, n, perKind, seconds } = t.timed;
    const title = bi(`Скорость на карте из ${n.toLocaleString('ru-RU').replace(/\s/g, ' ')} перекрёстков`, `Speed on a map of ${n.toLocaleString('en-US')} crossings`);
    const cases: CaseReport[] = [];
    let slowest = 0;
    for (const kind of KINDS)
      for (let i = 0; i < perKind; i++) {
        const r = await call(api, '__router', [api.src, seed, n, kind, 1, i, true]);
        if ('fail' in r) return report(t, title, [r.fail]);
        const e = early(r.status, r.rest);
        if (e) return report(t, title, [e]);
        const [[a, c, closed, bad, sec]] = r.rest[0] as [number, number, number[] | null, unknown[] | null, number][];
        if (bad) return report(t, title, [routeWhy(kind, a, c, closed, bad)]);
        slowest = Math.max(slowest, sec);
        if (sec > seconds) cases.push(say(
          `Запрос «${KIND_RU[kind]}» от ${a} до ${c} занял ${num(sec, 2, 'ru')} с, а допустимо не больше ${num(seconds, 1, 'ru')} с. Подумайте, что ваша программа делает для каждого перекрёстка и нельзя ли находить следующий перекрёсток быстрее.`,
          `The query “${KIND_EN[kind]}” from ${a} to ${c} took ${num(sec, 2, 'en')} s, and at most ${num(seconds, 1, 'en')} s is allowed. Think about what your program does for every crossing and whether the next crossing can be found faster.`));
      }
    if (!cases.length) cases.push(good(`Все ${KINDS.length * perKind} ${pl(KINDS.length * perKind, 'запрос', 'запроса', 'запросов')} получили верный ответ, самый долгий занял ${num(slowest, 3, 'ru')} с при пределе ${num(seconds, 1, 'ru')} с.`, `All ${KINDS.length * perKind} queries got a right answer; the slowest took ${num(slowest, 3, 'en')} s with a limit of ${num(seconds, 1, 'en')} s.`));
    return report(t, title, cases, KINDS.length * perKind, KINDS.length * perKind - cases.filter((x) => !x.pass).length);
  }
  const total = t.cities.reduce((sum, [, , per]) => sum + per[0] + per[1] + per[2], 0);
  const title = bi(`Верность на ${total} запросах`, `Correctness on ${total} queries`);
  const failed: CaseReport[] = [];
  let right = 0;
  for (const [seed, n, per] of t.cities)
    for (const [k, kind] of KINDS.entries()) {
      const r = await call(api, '__router', [api.src, seed, n, kind, per[k], 0, false]);
      if ('fail' in r) return report(t, title, [r.fail], total, right);
      const e = early(r.status, r.rest);
      if (e) return report(t, title, [e], total, right);
      for (const [a, c, closed, bad] of r.rest[0] as [number, number, number[] | null, unknown[] | null, number][]) {
        if (!bad) right++;
        else if (failed.length < 3) failed.push(routeWhy(kind, a, c, closed, bad));
      }
    }
  const head = right === total ? good(`Все ${total} ${pl(total, 'запрос', 'запроса', 'запросов')} получили верный ответ.`, `All ${total} queries got a right answer.`) : say(`Верных ответов: ${right} из ${total}. Первые ошибки показаны ниже.`, `${right} of ${total} queries got a right answer. The first mistakes are below.`);
  return report(t, title, [head, ...failed], total, right);
}

// ── archive ──

export interface ArchiveTest extends LayerTest {
  kind: 'layer:csintro.project.archive';
  which: 'round' | 'ratio' | 'damage';
  ratio?: number;
}

async function archive(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as ArchiveTest;
  const titles = {
    round: bi('Распаковка возвращает исходный текст', 'Unpacking returns the original text'),
    ratio: bi(`Размер архива эталонного каталога не больше ${num(t.ratio ?? 0.6, 1, 'ru')} исходного`, `The archive of the reference catalogue is at most ${num(t.ratio ?? 0.6, 1, 'en')} of the original`),
    damage: bi('Повреждённый архив распознаётся', 'A damaged archive is recognised'),
  };
  const title = titles[t.which];
  const r = await call(api, t.which === 'round' ? '__arch_round' : t.which === 'ratio' ? '__arch_ratio' : '__arch_damage', [api.src]);
  if ('fail' in r) return report(t, title, [r.fail]);
  const e = early(r.status, r.rest);
  if (e) return report(t, title, [e]);
  const rows = r.rest[0] as unknown[][];
  if (t.which === 'round') {
    const bad = rows.filter((x) => x[2]);
    const cases = bad.slice(0, 3).map(([i, len, why, info]) => say(
      why === 'type' ? `Текст ${Number(i) + 1} (${len} знаков): \`compress\` должна вернуть байты (bytes), а вернула ${info}.` : why === 'error' ? `Текст ${Number(i) + 1} (${len} знаков): упаковка или распаковка завершилась ошибкой ${info}.` : `Текст ${Number(i) + 1} (${len} знаков, начало ${info}): после распаковки получился другой текст.`,
      why === 'type' ? `Text ${Number(i) + 1} (${len} characters): \`compress\` must return bytes, but it returned ${info}.` : why === 'error' ? `Text ${Number(i) + 1} (${len} characters): packing or unpacking ended with the error ${info}.` : `Text ${Number(i) + 1} (${len} characters, starting ${info}): unpacking gave a different text.`));
    const head = bad.length ? say(`Без изменений вернулись тексты: ${rows.length - bad.length} из ${rows.length}. Среди текстов есть пустой текст и текст из одного знака.`, `${rows.length - bad.length} of ${rows.length} texts came back unchanged; they include the empty text and a one-character text.`) : good(`Все ${rows.length} ${pl(rows.length, 'текст', 'текста', 'текстов')} вернулись без изменений, включая пустой текст и текст из одного знака.`, `All ${rows.length} texts came back unchanged, including the empty text and a one-character text.`);
    return report(t, title, [head, ...cases], rows.length, rows.length - bad.length);
  }
  if (t.which === 'ratio') {
    const limit = t.ratio ?? 0.6;
    const cases = rows.map(([lang, size, packed, why]) => {
      const name = lang === 'ru' ? ['русского каталога', 'the Russian catalogue'] : ['английского каталога', 'the English catalogue'];
      if (why === 'type') return say(`Архив ${name[0]}: \`compress\` должна вернуть байты (bytes).`, `The archive of ${name[1]}: \`compress\` must return bytes.`);
      if (why) return say(`Архив ${name[0]} распаковывается в другой текст.`, `The archive of ${name[1]} unpacks into a different text.`);
      const q = Number(packed) / Number(size);
      const text = (l: 'ru' | 'en') => l === 'ru'
        ? `Архив ${name[0]} занимает ${packed} байт из ${size}, это ${num(q, 3, 'ru')} исходного размера при пределе ${num(limit, 1, 'ru')}.`
        : `The archive of ${name[1]} takes ${packed} of ${size} bytes, ${num(q, 3, 'en')} of the original size with a limit of ${num(limit, 1, 'en')}.`;
      return { pass: q <= limit, say: bi(text('ru') + (q <= limit ? '' : ' Частым знакам нужны короткие коды, а таблица кодов должна занимать немного места.'), text('en') + (q <= limit ? '' : ' Frequent characters need short codes, and the code table should take little space.')) } as CaseReport;
    });
    return report(t, title, cases);
  }
  const bad = rows.filter((x) => x[3]);
  const cases = bad.slice(0, 3).map(([how, k, len]) => say(
    how === 'cut' ? `Архив из ${len} байт обрезали на последний байт, а \`decompress\` вернула другой текст вместо ошибки.` : `В архиве из ${len} байт изменили один бит в байте ${k}, а \`decompress\` вернула другой текст вместо ошибки.`,
    how === 'cut' ? `An archive of ${len} bytes lost its last byte, and \`decompress\` returned a different text instead of an error.` : `One bit was changed in byte ${k} of an archive of ${len} bytes, and \`decompress\` returned a different text instead of an error.`));
  const head = bad.length
    ? say(`Повреждение замечено в ${rows.length - bad.length} из ${rows.length} случаев. Чтобы замечать любое, сохраните в архиве контрольную сумму исходных байтов и сверяйте её при распаковке.`, `The damage was noticed in ${rows.length - bad.length} of ${rows.length} cases. To notice any of it, store a checksum of the original bytes in the archive and compare it when unpacking.`)
    : good(`Все ${rows.length} ${pl(rows.length, 'повреждённый архив распознан', 'повреждённых архива распознаны', 'повреждённых архивов распознаны')}: распаковка завершилась ошибкой.`, `All ${rows.length} damaged archives are recognised: unpacking ended with an error.`);
  return report(t, title, [head, ...cases], rows.length, rows.length - bad.length);
}

// ── Turing machines ──

export interface TuringTest extends LayerTest {
  kind: 'layer:csintro.project.turing';
  which: 'interp' | 'add' | 'abc' | 'mine';
  seed?: number;
  count?: number;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RandomMachine {
  start: string;
  rules: [string, string, string, string, string][];
  tape: string;
  limit: number;
  expect: [string, number, [number, string][]][];
}

/** Random machines over the symbols _, 0 and 1, run by the engine's TM class to get the configurations after every step. */
export function randomMachines(seed: number, count: number): RandomMachine[] {
  const r = rng(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const out: RandomMachine[] = [];
  for (let i = 0; i < count; i++) {
    const states = Array.from({ length: 2 + Math.floor(r() * 3) }, (_, k) => `q${k}`);
    const rules: RandomMachine['rules'] = [];
    for (const s of states) for (const c of ['_', '0', '1']) if (r() < 0.8) rules.push([s, c, pick(['_', '0', '1']), pick(['L', 'R', 'R', 'L', 'N']), pick(states)]);
    const tape = Array.from({ length: Math.floor(r() * 7) }, () => pick(['0', '1'])).join('');
    const table: TMSpec['table'] = Object.fromEntries(states.map((s) => [s, {}]));
    for (const [s, c, w, m, n] of rules) table[s][c] = { write: [w], move: [m === 'L' ? -1 : m === 'R' ? 1 : 0], next: n };
    const spec: TMSpec = { mode: 'tm', tapes: 1, blank: '_', start: 'q0', input: tape, accept: [], states, table };
    const tm = new TM(spec, tape);
    const conf = (): RandomMachine['expect'][number] => [tm.state, tm.heads[0], [...tm.tapes[0].entries()].filter(([, v]) => v !== '_').sort((x, y) => x[0] - y[0])];
    const expect = [conf()];
    const limit = 40;
    for (let k = 0; k < limit && tm.ruleNow(); k++) {
      tm.step();
      expect.push(conf());
    }
    out.push({ start: 'q0', rules, tape, limit, expect });
  }
  return out;
}

const machinePlain = (m: RandomMachine): Plain => ({ start: m.start, rules: m.rules, tape: m.tape, limit: m.limit, expect: m.expect as unknown as Plain });

async function turing(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as TuringTest;
  const titles = {
    interp: bi(`Интерпретатор на ${t.count ?? 20} случайных машинах`, `The interpreter on ${t.count ?? 20} random machines`),
    add: bi('Машина ADD складывает двоичные числа', 'The machine ADD adds binary numbers'),
    abc: bi('Машина ABC распознаёт aⁿbⁿcⁿ', 'The machine ABC recognises aⁿbⁿcⁿ'),
    mine: bi('Своя машина MINE останавливается на своих лентах', 'Your machine MINE halts on its tapes'),
  };
  const title = titles[t.which];
  if (t.which === 'interp') {
    const ms = randomMachines(t.seed ?? 1936, t.count ?? 20);
    const r = await call(api, '__tm_interp', [api.src, ms.map(machinePlain)]);
    if ('fail' in r) return report(t, title, [r.fail]);
    const e = early(r.status, r.rest);
    if (e) return report(t, title, [e]);
    const rows = r.rest[0] as unknown[][];
    const bad = rows.filter((x) => x[1]);
    const cases = bad.slice(0, 2).map(([i, why, a, b, c]) => {
      const m = ms[Number(i)];
      const rules = m.rules.map(([s, ch, w, mv, n]) => `(${s}, ${ch}) → (${w}, ${mv}, ${n})`).join('; ');
      const head = (l: 'ru' | 'en') => l === 'ru' ? `Машина ${Number(i) + 1} с правилами ${rules}, лента «${m.tape}», предел ${m.limit} шагов: ` : `Machine ${Number(i) + 1} with the rules ${rules}, tape “${m.tape}”, limit ${m.limit} steps: `;
      const tail: Bi = why === 'error' ? bi(`функция \`run\` завершилась ошибкой ${a}.`, `the function \`run\` ended with the error ${a}.`)
        : why === 'short' ? bi(`ваш список содержит ${a} конфигураций, а должен ${b}: первая конфигурация — начальная, а затем по одной после каждого шага до остановки или предела.`, `your list has ${a} configurations, but it should have ${b}: the first is the starting one, then one after every step until the machine halts or reaches the limit.`)
        : why === 'long' ? bi(`ваш список содержит ${a} конфигураций, а должен ${b}: машина останавливается, когда для её состояния и символа под головкой нет правила, и шагов не бывает больше предела.`, `your list has ${a} configurations, but it should have ${b}: the machine halts when no rule fits its state and the symbol under the head, and there are never more steps than the limit.`)
        : bi(`после шага ${a} у вас конфигурация ${b}, а движок машин Тьюринга получил ${c}.`, `after step ${a} you have the configuration ${b}, while the Turing machine engine got ${c}.`);
      return say(head('ru') + tail.ru, head('en') + tail.en);
    });
    const headCase = bad.length ? say(`Конфигурации совпали у ${rows.length - bad.length} из ${rows.length} машин.`, `The configurations of ${rows.length - bad.length} of ${rows.length} machines match.`) : good(`Все ${rows.length} ${pl(rows.length, 'машина дала', 'машины дали', 'машин дали')} те же конфигурации, что и движок машин Тьюринга.`, `All ${rows.length} machines gave the same configurations as the Turing machine engine.`);
    return report(t, title, [headCase, ...cases], rows.length, rows.length - bad.length);
  }
  const r = await call(api, '__tm_machines', [api.src, t.which]);
  if ('fail' in r) return report(t, title, [r.fail]);
  const e = early(r.status, r.rest);
  if (e) return report(t, title, [e]);
  const rows = r.rest[0] as unknown[][];
  const bad = rows.filter((x) => x[1]);
  const cases = bad.slice(0, 3).map((row) => {
    const [tape, why] = row as [string, string];
    if (why === 'loop') return say(`На ленте «${tape}» машина не остановилась за 20 000 шагов.`, `On the tape “${tape}” the machine did not halt in 20,000 steps.`);
    if (t.which === 'add') return say(`На ленте «${tape}» на ленте осталось «${row[2]}», а сумма в двоичной записи — «${(() => { const [a, b] = tape.split('+'); return (parseInt(a, 2) + parseInt(b, 2)).toString(2); })()}». Кроме суммы, на ленте не должно остаться других знаков.`, `On the tape “${tape}” the tape holds “${row[2]}”, and the sum in binary is “${(() => { const [a, b] = tape.split('+'); return (parseInt(a, 2) + parseInt(b, 2)).toString(2); })()}”. Nothing but the sum may remain on the tape.`);
    return say(`На ленте «${tape}» машина остановилась в состоянии ${row[2]}, а должна в состоянии ${row[3]}.`, `On the tape “${tape}” the machine halted in the state ${row[2]}, but it should halt in ${row[3]}.`);
  });
  const headCase = bad.length ? say(`Пройдено лент: ${rows.length - bad.length} из ${rows.length}.`, `${rows.length - bad.length} of ${rows.length} tapes pass.`) : good(`Все ${rows.length} ${pl(rows.length, 'лента пройдена', 'ленты пройдены', 'лент пройдены')}.`, `All ${rows.length} tapes pass.`);
  return report(t, title, [headCase, ...cases], rows.length, rows.length - bad.length);
}

// ── search ──

export interface SearchTest extends LayerTest {
  kind: 'layer:csintro.project.search';
  which: 'ok' | 'speed' | 'suggest';
  factor?: number;
}

async function search(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as SearchTest;
  const factor = t.factor ?? 20;
  const titles = {
    ok: bi('Верность на 50 запросах', 'Correctness on 50 queries'),
    speed: bi(`Поиск по индексу быстрее полного перебора не меньше чем в ${factor} раз`, `Search through the index at least ${factor} times faster than a full scan`),
    suggest: bi('Подсказка при опечатке', 'A suggestion for a typo'),
  };
  const title = titles[t.which];
  if (t.which === 'ok') {
    const failed: CaseReport[] = [];
    let right = 0;
    let total = 0;
    for (const [lang, seed] of [['ru', 2], ['en', 2]] as const) {
      const r = await call(api, '__search_ok', [api.src, lang, seed, 25]);
      if ('fail' in r) return report(t, title, [r.fail]);
      const e = early(r.status, r.rest);
      if (e) return report(t, title, [e]);
      for (const [q, why, got, want] of r.rest[0] as [string, string | null, unknown, number[]][]) {
        total++;
        if (!why) right++;
        else if (failed.length < 3) failed.push(say(
          why === 'type' ? `Запрос «${q}»: \`search\` должна вернуть список номеров книг, а вернула ${got}.` : `Запрос «${q}»: получено [${(got as number[]).join(', ')}], а верный ответ — [${want.join(', ')}].`,
          why === 'type' ? `The query “${q}”: \`search\` must return a list of book numbers, but it returned ${got}.` : `The query “${q}”: got [${(got as number[]).join(', ')}], and the right answer is [${want.join(', ')}].`));
      }
    }
    const head = right === total ? good(`Все ${total} ${pl(total, 'запрос дал', 'запроса дали', 'запросов дали')} верный список книг в верном порядке.`, `All ${total} queries gave the right list of books in the right order.`) : say(`Верных ответов: ${right} из ${total}. Первые ошибки показаны ниже.`, `${right} of ${total} queries got a right answer. The first mistakes are below.`);
    return report(t, title, [head, ...failed], total, right);
  }
  if (t.which === 'speed') {
    const r = await call(api, '__search_speed', [api.src]);
    if ('fail' in r) return report(t, title, [r.fail]);
    const e = early(r.status, r.rest);
    if (e) return report(t, title, [e]);
    const [mine, base, wrong] = r.rest as [number, number, string | null];
    if (wrong) return report(t, title, [say(`На запросе «${wrong}» поиск вернул неверный список, поэтому скорость не сравнивается.`, `On the query “${wrong}” the search returned a wrong list, so its speed is not compared.`)]);
    const q = base / Math.max(1, mine);
    const text = (l: 'ru' | 'en') => l === 'ru'
      ? `На 10 запросах ваша функция \`search\` выполнила ${mine} ${pl(mine, 'строку', 'строки', 'строк')} Python, а полный перебор каталога — ${base} ${pl(base, 'строку', 'строки', 'строк')}, то есть в ${num(q, 1, 'ru')} раза больше при нужных ${factor}.`
      : `On 10 queries your function \`search\` executed ${mine} lines of Python, and a full scan of the catalogue executed ${base}, ${num(q, 1, 'en')} times more with ${factor} needed.`;
    const tail = q >= factor ? bi('', '') : bi(' Поиск должен брать готовые списки книг для каждого слова из индекса, а не просматривать все книги.', ' The search should take the ready lists of books for each word from the index instead of looking through every book.');
    return report(t, title, [{ pass: q >= factor, say: bi(text('ru') + tail.ru, text('en') + tail.en) }]);
  }
  const r = await call(api, '__search_suggest', [api.src]);
  if ('fail' in r) return report(t, title, [r.fail]);
  const e = early(r.status, r.rest);
  if (e) return report(t, title, [e]);
  const rows = r.rest[0] as [string, string | null, string, string][];
  const bad = rows.filter((x) => x[1]);
  const cases = bad.slice(0, 3).map(([typo, , got, w]) => say(`Для слова «${typo}» подсказка вернула ${got}, а в каталоге есть, например, слово «${w}» на расстоянии 1.`, `For the word “${typo}” the suggestion returned ${got}, and the catalogue has, for example, the word “${w}” at distance 1.`));
  const head = bad.length ? say(`Подсказка верна для ${rows.length - bad.length} из ${rows.length} опечаток.`, `The suggestion is right for ${rows.length - bad.length} of ${rows.length} typos.`) : good(`Для всех ${rows.length} опечаток подсказка нашла слово каталога на расстоянии 1.`, `For all ${rows.length} typos the suggestion found a catalogue word at distance 1.`);
  return report(t, title, [head, ...cases], rows.length, rows.length - bad.length);
}

registerLayer({
  id: 'csintro.project',
  langs: ['python'],
  python: { library: LIBRARY_PY },
  checks: {
    'layer:csintro.project.router': router,
    'layer:csintro.project.archive': archive,
    'layer:csintro.project.turing': turing,
    'layer:csintro.project.search': search,
  },
});
