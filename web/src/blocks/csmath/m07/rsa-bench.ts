// csmath.m07.rsa-bench — «Верстак RSA» (lessons 7.3 and 7.4). Six boxes
// p, q, n, φ(n), e, d fill one by one as the key is built; then encryption
// runs on a dial of n marks: the hand jumps along m, m², m³, … up to mᵉ = c,
// and decryption repeats this from c for d jumps and comes back to m. The
// knob «Сценарий» switches to four attacks on textbook RSA: a small modulus,
// e = 3 and three recipients (Håstad), a common modulus and multiplying the
// ciphertext by 2ᵉ. The break «p = q» builds the key from one prime twice:
// the formula (p − 1)(q − 1) is then not φ(n), and decryption misses.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { commonModulus, crtBig, egcd, exactRoot, gcd, inverse, orbit, powmod, smallestFactor } from './logic';
import '../csmath.css';
import './m07.css';
import { sup } from '../shared';

export const PRIMES = [5, 7, 11, 13, 17, 19, 23];
export const HASTAD = { ns: [253, 493, 1927], m: 200 };
export const COMMON = { p: 11, q: 17, e1: 3, e2: 7 };

type BoxId = 'p' | 'q' | 'n' | 'phi' | 'e' | 'd';

export interface BenchState {
  scenario: string;
  boxes: Partial<Record<BoxId, string>>;
  /** The box that was just filled (it is drawn in amber). */
  hot: BoxId | null;
  /** The dial: its size, the visited points in order and where the hand is. */
  dial: { n: number; trail: number[]; hand: number | null; from: number | null } | null;
  /** Lines of the attacker's notebook. */
  notes: string[];
  ok: boolean | null;
}

const big = (x: number | bigint) => String(x);

/** The chosen e if it has an inverse modulo φ, else the first exponent that does (attack scenarios need a working key). */
export function usableE(e: number, phi: number): { e: number; d: number } {
  for (const x of [e, 3, 5, 7, 11, 13, 17, 19, 23]) {
    const d = inverse(x, phi);
    if (d !== null && d > 1) return { e: x, d };
  }
  return { e: 1, d: 1 };
}

export function benchRun(p: Params, broken: Set<string>): Frame<BenchState>[] {
  const scenario = String(p.scenario ?? 'build');
  const P = Number(p.p ?? 11), Q0 = Number(p.q ?? 17), e = Number(p.e ?? 3), m0 = Math.round(Number(p.m ?? 12));
  const same = broken.has('same');
  const Q = same ? P : Q0;
  const n = P * Q;
  const phi = (P - 1) * (Q - 1);
  const m = m0 % n;
  const base: BenchState = { scenario, boxes: {}, hot: null, dial: null, notes: [], ok: null };
  const frames: Frame<BenchState>[] = [];
  const push = (id: string, caption: ReturnType<typeof bi>, focus: string, s: Partial<BenchState>) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, ...s, boxes: { ...prev.boxes, ...(s.boxes ?? {}) } } });
  };
  if (scenario === 'build') {
    push('pq', same ? fmt(bi('Поломка: вместо двух разных простых взято одно дважды, p = q = {p}.', 'The break: instead of two different primes one prime is taken twice, p = q = {p}.'), { p: big(P) }) : fmt(bi('Выбраны два простых числа: p = {p} и q = {q}. Их держат в тайне.', 'Two primes are chosen: p = {p} and q = {q}. They are kept secret.'), { p: big(P), q: big(Q) }), 'p', { boxes: { p: big(P), q: big(Q) }, hot: 'q' });
    if (P === Q0 && !same) {
      push('equal', bi('p и q совпали. Выберите разные простые числа: иначе n = p² и разложить его можно, просто взяв квадратный корень.', 'p and q are equal. Choose different primes: otherwise n = p², and anyone factors it by taking a square root.'), 'p', { ok: false });
      return frames;
    }
    push('n', fmt(bi('Модуль n = p·q = {n}. Его публикуют: это часть открытого ключа.', 'The modulus n = p·q = {n}. It is published: it is part of the public key.'), { n: big(n) }), 'n', { boxes: { n: big(n) }, hot: 'n' });
    push('phi', fmt(bi('φ(n) = (p − 1)(q − 1) = {f}: столько чисел от 1 до n взаимно просты с n. Это число тайное.', 'φ(n) = (p − 1)(q − 1) = {f}: that many numbers from 1 to n are coprime to n. This number is secret.'), { f: big(phi) }), 'phi', { boxes: { phi: big(phi) }, hot: 'phi' });
    const d = inverse(e, phi);
    if (d === null) {
      push('e-bad', fmt(bi('Показатель e = {e} не подходит: НОД({e}, {f}) = {g}, и обратного к e по модулю φ(n) нет. Выберите другое e.', 'The exponent e = {e} does not fit: gcd({e}, {f}) = {g}, and e has no inverse modulo φ(n). Choose another e.'), { e: big(e), f: big(phi), g: big(gcd(e, phi)) }), 'e', { boxes: { e: `${e} ✗` }, hot: 'e', ok: false });
      return frames;
    }
    push('e', fmt(bi('Открытый показатель e = {e}: НОД({e}, {f}) = 1, значит, у e есть обратный по модулю φ(n). Открытый ключ — пара (n, e) = ({n}, {e}).', 'The public exponent e = {e}: gcd({e}, {f}) = 1, so e has an inverse modulo φ(n). The public key is the pair (n, e) = ({n}, {e}).'), { e: big(e), f: big(phi), n: big(n) }), 'e', { boxes: { e: big(e) }, hot: 'e' });
    const k = (e * d - 1) / phi;
    push('d', fmt(bi('Закрытый показатель d = {d}: e·d = {ed} = 1 + {k}·{f}, то есть e·d ≡ 1 (mod φ(n)).', 'The private exponent d = {d}: e·d = {ed} = 1 + {k}·{f}, that is, e·d ≡ 1 (mod φ(n)).'), { d: big(d), ed: big(e * d), k: big(k), f: big(phi) }), 'd', { boxes: { d: big(d) }, hot: 'd' });
    const enc = orbit(m, e, n);
    const c = enc[enc.length - 1];
    push('enc', fmt(bi('Шифрование: сообщение m = {m} возводится в степень e по модулю n. Стрелка на циферблате из {n} {nn} прыгает по точкам m, m², …, и после {e} {en} останавливается на c = {c}.', 'Encryption: the message m = {m} is raised to the power e modulo n. The hand on the dial of {n} marks jumps along m, m², …, and after {e} jumps it stops at c = {c}.'), { m: big(m), n: big(n), nn: pluralRu(Number(n), ['деления', 'делений', 'делений']), e: big(e), en: pluralRu(Number(e), ['прыжка', 'прыжков', 'прыжков']), c: big(c) }), 'dial', { hot: null, dial: { n, trail: enc, hand: c, from: m } });
    const dec = orbit(c, d, n);
    const back = dec[dec.length - 1];
    const ok = back === m;
    push('dec', ok
      ? fmt(bi('Расшифрование: та же операция с d. Из c = {c} стрелка делает {d} {dn} и возвращается в m = {m}, потому что cᵈ = mᵉᵈ = m·(mᵠ⁽ⁿ⁾)ᵏ ≡ m (mod n), где k = {k}.', 'Decryption: the same operation with d. From c = {c} the hand makes {d} jumps and comes back to m = {m}, because cᵈ = mᵉᵈ = m·(mᵠ⁽ⁿ⁾)ᵏ ≡ m (mod n), where k = {k}.'), { c: big(c), d: big(d), dn: pluralRu(Number(d), ['прыжок', 'прыжка', 'прыжков']), m: big(m), k: big(k) })
      : fmt(bi('Расшифрование не вернуло сообщение: из c = {c} стрелка после {d} {dn} пришла в {b}, а не в {m}. При p = q формула (p − 1)(q − 1) не равна φ(n) = p(p − 1) = {t}, поэтому d посчитан неверно.', 'Decryption did not bring the message back: from c = {c} after {d} jumps the hand came to {b}, not to {m}. With p = q the formula (p − 1)(q − 1) is not φ(n) = p(p − 1) = {t}, so d was computed wrongly.'), { c: big(c), d: big(d), dn: pluralRu(Number(d), ['прыжка', 'прыжков', 'прыжков']), b: big(back), m: big(m), t: big(P * (P - 1)) }), 'dial', { dial: { n, trail: dec, hand: back, from: c }, ok });
    return frames;
  }
  if (scenario === 'small') {
    const { e: ee, d: key } = usableE(e, phi);
    const c = Number(powmod(BigInt(m), BigInt(ee), BigInt(n)));
    push('given', fmt(bi('Ева знает открытый ключ (n, e) = ({n}, {e}) и перехватила шифротекст c = {c}.', 'Eve knows the public key (n, e) = ({n}, {e}) and has intercepted the ciphertext c = {c}.'), { n: big(n), e: big(ee), c: big(c) }), 'n', { boxes: { n: big(n), e: big(ee) }, hot: 'n', notes: [`c = ${c}`] });
    const f = smallestFactor(n);
    push('factor', fmt(bi('Модуль маленький, и Ева делит его на 2, 3, 5, … по очереди. Делитель {f} находится сразу: n = {f}·{g}.', 'The modulus is small, so Eve divides it by 2, 3, 5, … in turn. The divisor {f} turns up at once: n = {f}·{g}.'), { f: big(f), g: big(n / f) }), 'p', { boxes: { p: big(f), q: big(n / f) }, hot: 'p', notes: [`c = ${c}`, `n = ${f}·${n / f}`] });
    push('key', fmt(bi('Теперь Ева считает φ(n) = {f} и d = e⁻¹ mod φ(n) = {d} так же, как владелец ключа.', 'Now Eve computes φ(n) = {f} and d = e⁻¹ mod φ(n) = {d} just as the key owner does.'), { f: big(phi), d: big(key) }), 'd', { boxes: { phi: big(phi), d: big(key) }, hot: 'd' });
    push('read', fmt(bi('cᵈ mod n = {m}: Ева прочитала сообщение. Настоящий модуль RSA длиной 2048 битов так не разложить: делителей пришлось бы перебирать больше, чем атомов во Вселенной.', 'cᵈ mod n = {m}: Eve has read the message. A real RSA modulus of 2048 bits cannot be factored this way: there would be more divisors to try than atoms in the universe.'), { m: big(m) }), 'dial', { notes: [`c = ${c}`, `n = ${f}·${n / f}`, `m = ${m}`], ok: true });
    return frames;
  }
  if (scenario === 'hastad') {
    const cs = HASTAD.ns.map((x) => Number(powmod(BigInt(HASTAD.m), 3n, BigInt(x))));
    push('given', fmt(bi('Одно и то же сообщение m ушло трём получателям с e = 3 и модулями {a}, {b}, {c}. Ева перехватила три шифротекста: {x}, {y}, {z}.', 'One and the same message m went to three recipients with e = 3 and the moduli {a}, {b}, {c}. Eve intercepted three ciphertexts: {x}, {y}, {z}.'), { a: big(HASTAD.ns[0]), b: big(HASTAD.ns[1]), c: big(HASTAD.ns[2]), x: big(cs[0]), y: big(cs[1]), z: big(cs[2]) }), 'e', { boxes: { e: '3' }, hot: 'e', notes: HASTAD.ns.map((x, i) => `m³ ≡ ${cs[i]} (mod ${x})`) });
    const N = HASTAD.ns.reduce((a, b) => a * b, 1);
    const x = crtBig(cs.map(BigInt), HASTAD.ns.map(BigInt));
    push('crt', fmt(bi('Модули попарно взаимно просты, и китайская теорема об остатках склеивает три сравнения в одно: m³ ≡ {x} (mod {N}).', 'The moduli are pairwise coprime, and the Chinese remainder theorem glues the three congruences into one: m³ ≡ {x} (mod {N}).'), { x: big(x), N: big(N) }), 'n', { boxes: { n: big(N) }, hot: 'n', notes: [`m³ ≡ ${x} (mod ${N})`] });
    const r = exactRoot(x, 3);
    push('root', fmt(bi('Но m меньше каждого модуля, поэтому m³ меньше их произведения, и сравнение — это просто равенство m³ = {x}. Кубический корень из целого числа считается обычным способом: m = {m}. Ключи не понадобились.', 'But m is smaller than each modulus, so m³ is smaller than their product, and the congruence is just the equality m³ = {x}. The cube root of a whole number is computed in the ordinary way: m = {m}. No keys were needed.'), { x: big(x), m: big(r ?? 0n) }), 'dial', { notes: [`m³ = ${x}`, `m = ${r}`], ok: r === BigInt(HASTAD.m) });
    return frames;
  }
  if (scenario === 'common') {
    const nn = COMMON.p * COMMON.q;
    const c1 = powmod(BigInt(m), BigInt(COMMON.e1), BigInt(nn)), c2 = powmod(BigInt(m), BigInt(COMMON.e2), BigInt(nn));
    push('given', fmt(bi('Двум сотрудникам выдали ключи с общим модулем n = {n} и разными показателями e₁ = {a} и e₂ = {b}. Одно сообщение зашифровали для обоих: c₁ = {x}, c₂ = {y}.', 'Two employees got keys with a common modulus n = {n} and different exponents e₁ = {a} and e₂ = {b}. One message was encrypted for both: c₁ = {x}, c₂ = {y}.'), { n: big(nn), a: big(COMMON.e1), b: big(COMMON.e2), x: big(c1), y: big(c2) }), 'n', { boxes: { n: big(nn), e: `${COMMON.e1}, ${COMMON.e2}` }, hot: 'n', notes: [`c₁ = ${c1}`, `c₂ = ${c2}`] });
    const { x: s1, y: s2 } = egcd(COMMON.e1, COMMON.e2);
    push('bezout', fmt(bi('НОД({a}, {b}) = 1, и расширенный алгоритм Евклида даёт s·e₁ + t·e₂ = 1 при s = {s}, t = {t}.', 'gcd({a}, {b}) = 1, and the extended Euclidean algorithm gives s·e₁ + t·e₂ = 1 with s = {s}, t = {t}.'), { a: big(COMMON.e1), b: big(COMMON.e2), s: big(s1), t: big(s2) }), 'e', { notes: [`c₁ = ${c1}`, `c₂ = ${c2}`, `${s1}·${COMMON.e1} + ${s2}·${COMMON.e2} = 1`] });
    const r = commonModulus(c1, c2, BigInt(COMMON.e1), BigInt(COMMON.e2), BigInt(nn));
    push('read', fmt(bi('Тогда c₁ˢ·c₂ᵗ равно m в степени s·e₁ + t·e₂ = 1, то есть m (mod n). Отрицательная степень — это степень обратного по модулю n. Ева получает m = {m}, не разлагая n.', 'Then c₁ˢ·c₂ᵗ is m to the power s·e₁ + t·e₂ = 1, that is, m (mod n). A negative power is a power of the inverse modulo n. Eve gets m = {m} without factoring n.'), { m: big(r) }), 'dial', { notes: [`c₁${sup(s1)}·c₂${sup(s2)} ≡ ${r}`], ok: r === BigInt(m) });
    return frames;
  }
  // scenario === 'malleable'
  const { e: ee, d: dd } = usableE(e, phi);
  const c = Number(powmod(BigInt(m), BigInt(ee), BigInt(n)));
  const c2 = (c * Number(powmod(2n, BigInt(ee), BigInt(n)))) % n;
  const m2 = Number(powmod(BigInt(c2), BigInt(dd), BigInt(n)));
  push('given', fmt(bi('Ева перехватила шифротекст c = {c} для ключа ({n}, {e}). Расшифровать его она не может.', 'Eve intercepted the ciphertext c = {c} for the key ({n}, {e}). She cannot decrypt it.'), { c: big(c), n: big(n), e: big(ee) }), 'n', { boxes: { n: big(n), e: big(ee) }, hot: 'n', notes: [`c = ${c}`] });
  push('twist', fmt(bi('Зато она умножает его на 2ᵉ mod n и получает c′ = {x}. Это шифротекст сообщения 2m, потому что (2m)ᵉ = 2ᵉ·mᵉ.', 'Instead she multiplies it by 2ᵉ mod n and gets c′ = {x}. That is the ciphertext of the message 2m, because (2m)ᵉ = 2ᵉ·mᵉ.'), { x: big(c2) }), 'e', { notes: [`c = ${c}`, `c′ = c·2ᵉ mod n = ${c2}`] });
  const back = (m2 * (inverse(2, n) as number)) % n;
  push('oracle', fmt(bi('Сервис, который расшифровывает всё, что не похоже на перехваченное, возвращает Еве {y}. Она делит на 2 по модулю n и получает m = {m}. Без дополнения шифротекст можно менять с предсказуемым результатом.', 'A service that decrypts anything that does not look like the intercepted ciphertext returns {y} to Eve. She divides by 2 modulo n and gets m = {m}. Without padding a ciphertext can be changed with a predictable result.'), { y: big(m2), m: big(back) }), 'dial', { notes: [`c = ${c}`, `c′ = ${c2}`, `2m ≡ ${m2}`, `m = ${back}`], ok: back === m });
  return frames;
}

const BOXES: { id: BoxId; label: string }[] = [
  { id: 'p', label: 'p' }, { id: 'q', label: 'q' }, { id: 'n', label: 'n = p·q' },
  { id: 'phi', label: 'φ(n)' }, { id: 'e', label: 'e' }, { id: 'd', label: 'd' },
];
const SECRET: Record<BoxId, boolean> = { p: true, q: true, n: false, phi: true, e: false, d: true };

export const benchScene: Scene<BenchState> = {
  id: 'csmath.m07.rsa-bench',
  title: bi('Верстак RSA', 'The RSA workbench'),
  summary: bi(
    'Слева шесть ящиков: p, q, n, φ(n), e и d. Открытые ящики n и e обведены сплошной рамкой, тайные — пунктиром; только что заполненный ящик янтарный. Справа циферблат из n делений: стрелка прыгает по степеням сообщения: каждый прыжок — умножение на m по модулю n. Короткий путь нарисован линиями, у длинного видны только точки, в которых побывала стрелка. В режимах атаки справа ещё блокнот Евы.',
    'On the left are six boxes: p, q, n, φ(n), e and d. The public boxes n and e have a solid frame, the secret ones a dashed frame; the box just filled is amber. On the right is a dial of n marks: the hand jumps along the powers of the message: every jump is a multiplication by m modulo n. A short path is drawn with lines, and a long one shows only the points the hand visited. In the attack modes Eve’s notebook is there too.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('ящик, заполненный на этом шаге', 'the box filled at this step') },
    { cls: 'sw-ok', text: bi('стрелка вернулась к сообщению или атака удалась', 'the hand came back to the message or the attack worked') },
    { cls: 'sw-err', text: bi('ключ не построен или расшифрование промахнулось', 'the key is not built or decryption missed') },
  ],
  knobs: [
    { id: 'scenario', label: bi('Сценарий', 'Scenario'), kind: 'choice', default: 'build', options: [{ id: 'build', label: bi('построить ключ и зашифровать', 'build a key and encrypt') }, { id: 'small', label: bi('атака: маленький n', 'attack: a small n') }, { id: 'hastad', label: bi('атака: e = 3 и три получателя', 'attack: e = 3 and three recipients') }, { id: 'common', label: bi('атака: общий модуль', 'attack: a common modulus') }, { id: 'malleable', label: bi('атака: умножить на 2ᵉ', 'attack: multiply by 2ᵉ') }] },
    { id: 'p', label: bi('Простое p', 'Prime p'), kind: 'choice', default: '11', options: PRIMES.map((x) => ({ id: String(x), label: bi(String(x), String(x)) })), when: (p) => !['hastad', 'common'].includes(String(p.scenario ?? 'build')) },
    { id: 'q', label: bi('Простое q', 'Prime q'), kind: 'choice', default: '17', options: PRIMES.map((x) => ({ id: String(x), label: bi(String(x), String(x)) })), when: (p) => !['hastad', 'common'].includes(String(p.scenario ?? 'build')) },
    { id: 'e', label: bi('Открытый показатель e', 'Public exponent e'), kind: 'choice', default: '3', options: [3, 5, 7, 17].map((x) => ({ id: String(x), label: bi(String(x), String(x)) })), when: (p) => !['hastad', 'common'].includes(String(p.scenario ?? 'build')) },
    { id: 'm', label: bi('Сообщение m', 'Message m'), kind: 'range', default: 12, min: 2, max: 34, step: 1, when: (p) => String(p.scenario ?? 'build') !== 'hastad' },
  ],
  breaks: [{ id: 'same', label: bi('p = q: одно простое число дважды', 'p = q: one prime twice') }],
  breakTitle: bi('Сломайте ключ', 'Break the key'),
  asks: [
    {
      id: 'e5',
      prompt: bi('p = 11, q = 17. Получится ли ключ с открытым показателем e = 5?', 'p = 11, q = 17. Will a key with the public exponent e = 5 work?'),
      options: [
        { id: 'no', text: bi('Нет: у 5 не будет обратного по модулю φ(n)', 'No: 5 will have no inverse modulo φ(n)') },
        { id: 'yes', text: bi('Да: 5 — простое число', 'Yes: 5 is prime') },
        { id: 'big', text: bi('Да, но d получится больше n', 'Yes, but d will be larger than n') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'e' && c.value === '5' && String(p.p ?? '11') === '11' && String(p.q ?? '17') === '17' && String(p.scenario ?? 'build') === 'build',
      resolve: (f) => (f.some((x) => x.id === 'e-bad') ? 'no' : 'yes'),
      why: bi('φ(187) = 10·16 = 160, и НОД(5, 160) = 5. Обратного к 5 по модулю 160 нет, поэтому d не существует. Простота e не помогает: важен общий делитель с φ(n), а не с n.', 'φ(187) = 10·16 = 160, and gcd(5, 160) = 5. 5 has no inverse modulo 160, so d does not exist. That e is prime does not help: what matters is a common divisor with φ(n), not with n.'),
    },
  ],
  cards: {
    p: { title: bi('Простые p и q', 'The primes p and q'), what: bi('Тайна владельца ключа. Кто знает p и q, тот за секунду посчитает φ(n) и d.', 'The key owner’s secret. Whoever knows p and q computes φ(n) and d in a second.'), who: bi('Ручки «Простое p» и «Простое q».', 'The knobs Prime p and Prime q.'), whoLabel: bi('Что меняет', 'What changes it') },
    q: { title: bi('Простое q', 'The prime q'), what: bi('Второе простое число; должно отличаться от p.', 'The second prime; it must differ from p.'), who: bi('Ручка «Простое q».', 'The knob Prime q.'), whoLabel: bi('Что меняет', 'What changes it') },
    n: { title: bi('Модуль n', 'The modulus n'), what: bi('Произведение p·q, открытая часть ключа. Вся стойкость RSA в том, что по n трудно найти p и q.', 'The product p·q, the public part of the key. All of RSA’s security lies in how hard it is to find p and q from n.'), who: bi('Считает модель.', 'The model computes it.'), whoLabel: bi('Кто считает', 'Who computes it') },
    phi: { title: bi('φ(n)', 'φ(n)'), what: bi('Для n = p·q с разными простыми φ(n) = (p − 1)(q − 1). По теореме Эйлера mᵠ⁽ⁿ⁾ ≡ 1 (mod n) для m, взаимно простого с n.', 'For n = p·q with different primes φ(n) = (p − 1)(q − 1). By Euler’s theorem mᵠ⁽ⁿ⁾ ≡ 1 (mod n) for m coprime to n.'), who: bi('Считает модель.', 'The model computes it.'), whoLabel: bi('Кто считает', 'Who computes it') },
    e: { title: bi('Открытый показатель e', 'The public exponent e'), what: bi('Должен быть взаимно прост с φ(n), иначе обратного нет. На практике берут e = 65537.', 'It must be coprime to φ(n), or there is no inverse. In practice e = 65537 is used.'), who: bi('Ручка «Открытый показатель e».', 'The knob Public exponent e.'), whoLabel: bi('Что меняет', 'What changes it') },
    d: { title: bi('Закрытый показатель d', 'The private exponent d'), what: bi('Обратный к e по модулю φ(n): e·d = 1 + k·φ(n). Находится расширенным алгоритмом Евклида.', 'The inverse of e modulo φ(n): e·d = 1 + k·φ(n). The extended Euclidean algorithm finds it.'), who: bi('Считает модель.', 'The model computes it.'), whoLabel: bi('Кто считает', 'Who computes it') },
    dial: { title: bi('Циферблат из n делений', 'The dial of n marks'), what: bi('Каждый прыжок стрелки — умножение на одно и то же число по модулю n. После e прыжков из m стрелка стоит на шифротексте, после d прыжков из него — снова на m.', 'Every jump of the hand is a multiplication by one and the same number modulo n. After e jumps from m the hand is at the ciphertext, and after d jumps from there it is at m again.'), who: bi('Ручка «Сообщение m».', 'The knob Message m.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  firstTouch: (p) => (String(p.scenario ?? 'build') === 'build' ? 'knob-e' : 'knob-scenario'),
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 600 } : { w: 760, h: 380 }),
  run: benchRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const bw = nw ? 112 : 128, bh = 46, cols = nw ? 3 : 2;
    BOXES.forEach((b, i) => {
      const x = 10 + (i % cols) * (bw + 10), y = 14 + Math.floor(i / cols) * (bh + 26);
      const val = s.boxes[b.id];
      const cls = s.hot === b.id ? 'box box-warn' : val?.includes('✗') ? 'box box-err' : val ? 'box box-proc' : 'cm-sq-a';
      const r = rect(x, y, bw, bh, cls, 6);
      if (SECRET[b.id]) r.setAttribute('stroke-dasharray', '5 3');
      g.append(el(b.id === 'q' ? 'q' : b.id, benchScene, f.focus === b.id ? 'dx-focus' : '', r, text(x + 8, y - 5, b.label, 'dx-small'), text(x + bw / 2, y + bh / 2 + 6, val ?? '', 'dx-big dx-mono', bw - 8, 'middle')));
    });
    const cx = nw ? 190 : 560, cy = nw ? 380 : 190, R = nw ? 120 : 150;
    if (s.dial) {
      const d = s.dial;
      const at = (k: number): [number, number] => {
        const a = (2 * Math.PI * k) / d.n - Math.PI / 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };
      const grp = el('dial', benchScene, f.focus === 'dial' ? 'dx-focus' : '');
      const ring = rect(cx - R, cy - R, 2 * R, 2 * R, 'cm-sq-a', R);
      grp.append(ring);
      // A short run shows every jump as a chord; a long one only the remainders it visits, or the chords would hide the dial.
      const pts = [d.from ?? 0, ...d.trail.slice(0, 60)];
      if (d.trail.length <= 12) for (let i = 1; i < pts.length; i++) grp.append(line(at(pts[i - 1]), at(pts[i]), 'wire'));
      for (const k of d.trail.slice(0, 60)) {
        const [x, y] = at(k);
        grp.append(rect(x - 3, y - 3, 6, 6, 'box box-proc', 3));
      }
      if (d.from !== null) {
        const [x, y] = at(d.from);
        grp.append(rect(x - 7, y - 7, 14, 14, 'box box-ok', 7), text(x, y - 11, String(d.from), 'dx-small dx-mono', 0, 'middle'));
      }
      if (d.hand !== null) {
        const [x, y] = at(d.hand);
        grp.append(line([cx, cy], [x, y], s.ok === false ? 'wire-err' : 'wire'), rect(x - 7, y - 7, 14, 14, s.ok === false ? 'box box-err' : s.ok ? 'box box-ok' : 'box box-warn', 7), text(x, y + 22, String(d.hand), 'dx-big dx-mono', 0, 'middle'));
      }
      if (d.trail.length > 60) grp.append(text(cx, cy + R + 22, t(fmt(bi('показаны первые 60 прыжков из {k}', 'the first 60 of {k} jumps are shown'), { k: String(d.trail.length) })), 'dx-small dx-muted', 0, 'middle'));
      grp.append(text(cx, cy - R - 10, t(fmt(bi('циферблат из {n} {nn}', 'a dial of {n} marks'), { n: String(d.n), nn: pluralRu(d.n, ['деления', 'делений', 'делений']) })), 'dx-small', 0, 'middle'));
      g.append(grp);
    }
    if (s.notes.length) {
      const nx = nw ? 10 : 330, ny = nw ? 200 : s.dial ? 250 : 40;
      const grp = el('dial', benchScene, '', text(nx, ny, t(bi('Блокнот Евы', 'Eve’s notebook')), 'dx-big'));
      s.notes.forEach((nt, i) => grp.append(text(nx, ny + 24 + i * 20, nt, 'dx-small dx-mono')));
      if (s.ok !== null) grp.append(text(nx, ny + 30 + s.notes.length * 20, t(s.ok ? bi('сообщение восстановлено', 'the message is recovered') : bi('атака не удалась', 'the attack failed')), s.ok ? 'dx-big' : 'dx-big dx-errt'));
      g.append(grp);
    }
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    if (c.id === 'scenario') return bi('Сценарий сменился. Пройдите его шаги и следите за блокнотом Евы.', 'The scenario has changed. Step through it and watch Eve’s notebook.');
    if (s.scenario === 'build' && s.ok === false && !s.dial) return bi('С этими p, q и e ключ не строится; карточка шага объясняет почему.', 'With these p, q and e no key can be built; the step caption explains why.');
    return bi('Ключ пересчитан. Пройдите шаги заново и посмотрите, куда придёт стрелка.', 'The key is recomputed. Step through again and see where the hand ends up.');
  },
  done: bi('Постройте ключ при p = 11, q = 17, e = 3 и проследите, как стрелка уходит от m и возвращается. Затем поставьте e = 5. Потом пройдите все четыре атаки и для каждой назовите ошибку в использовании RSA, которой она пользуется.', 'Build a key with p = 11, q = 17, e = 3 and follow the hand away from m and back. Then set e = 5. After that, go through all four attacks and name for each the mistake in using RSA that it takes advantage of.'),
};
