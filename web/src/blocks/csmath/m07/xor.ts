// csmath.m07.xor — «Ленты XOR» (lesson 7.1). Three views of one mechanism.
// «Ленты»: the message «KEY!» as 32 bits, a random key of 32 bits and the
// ciphertext; the learner flips one key bit and sees exactly one ciphertext
// bit flip, then applies the key again and gets the message back.
// «Картинка»: a 32 × 32 picture XOR a random key looks like noise.
// «Дважды»: two pictures encrypted with the same key; XOR of the two
// ciphertexts cancels the key, and the outlines of both pictures appear.
// The break «короткий ключ» repeats one row of 32 key bits on every row of
// the picture, and the outline shows through a single ciphertext.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { SIDE, charBits, picture, randomBits, xorBits } from './logic';
import '../csmath.css';
import './m07.css';

export const MESSAGE = 'KEY!';
const KEY_SEED = 2024;

export interface XorState {
  view: 'tapes' | 'picture' | 'twice';
  /** Tapes: message, key and ciphertext bits (32 each); which rows are shown. */
  msg: number[];
  key: number[];
  cipher: number[];
  show: ('msg' | 'key' | 'cipher' | 'back')[];
  flipped: number;
  /** Pictures: up to three grids with their captions. */
  grids: { px: number[]; label: string }[];
  shortKey: boolean;
}

/** The key of the picture views: random, or one random row repeated (the break). */
export function pictureKey(shortKey: boolean): number[] {
  if (!shortKey) return randomBits(SIDE * SIDE, KEY_SEED);
  const row = randomBits(SIDE, KEY_SEED);
  return Array.from({ length: SIDE * SIDE }, (_, i) => row[i % SIDE]);
}

export function xorRun(p: Params, broken: Set<string>): Frame<XorState>[] {
  const view = (String(p.view ?? 'tapes') as XorState['view']);
  const shortKey = broken.has('short');
  const msg = [...MESSAGE].flatMap(charBits);
  const flipped = Math.max(0, Math.min(32, Math.round(Number(p.flip ?? 0)))) - 1;
  const key = randomBits(32, KEY_SEED).map((b, i) => (i === flipped ? 1 - b : b));
  const cipher = xorBits(msg, key);
  const base: XorState = { view, msg, key, cipher, show: [], flipped, grids: [], shortKey };
  if (view === 'tapes') {
    const ones = cipher.reduce((a, b) => a + b, 0);
    return [
      { id: 'msg', caption: bi('Верхняя лента — сообщение «KEY!»: по 8 битов на каждый символ, всего 32 бита.', 'The top tape is the message “KEY!”: 8 bits per character, 32 bits in all.'), focus: 'msg', state: { ...base, show: ['msg'] } },
      { id: 'key', caption: bi('Под ним ключ: 32 случайных бита, столько же, сколько в сообщении.', 'Below it is the key: 32 random bits, as many as in the message.'), focus: 'key', state: { ...base, show: ['msg', 'key'] } },
      { id: 'cipher', caption: fmt(bi('Третья лента — шифротекст: в каждом столбце бит сообщения сложен с битом ключа по XOR. Где у ключа 1, бит сообщения перевернулся, где 0, остался. Единиц в шифротексте {k} из 32.', 'The third tape is the ciphertext: in every column the message bit is XORed with the key bit. Where the key has 1, the message bit flipped; where it has 0, it stayed. The ciphertext has {k} ones out of 32.'), { k: String(ones) }), focus: 'cipher', state: { ...base, show: ['msg', 'key', 'cipher'] } },
      { id: 'back', caption: bi('Получатель складывает шифротекст с тем же ключом ещё раз: каждый бит ключа, сложенный с собой, даёт 0, и на нижней ленте снова «KEY!».', 'The recipient XORs the ciphertext with the same key once more: every key bit XORed with itself gives 0, and the bottom tape reads “KEY!” again.'), focus: 'back', state: { ...base, show: ['msg', 'key', 'cipher', 'back'] } },
    ];
  }
  const k = pictureKey(shortKey);
  const ring = picture('ring'), cross = picture('cross');
  const c1 = xorBits(ring, k), c2 = xorBits(cross, k);
  if (view === 'picture') {
    return [
      { id: 'pic', caption: bi('Сообщение — картинка 32 × 32 пикселя: кольцо. Чёрный пиксель — бит 1, белый — бит 0.', 'The message is a picture of 32 × 32 pixels: a ring. A black pixel is bit 1, a white one is bit 0.'), focus: 'grids', state: { ...base, grids: [{ px: ring, label: t(bi('сообщение', 'message')) }] } },
      { id: 'key', caption: shortKey ? bi('Ключ сломан: одна строка из 32 случайных битов повторена на всех 32 строках. Поэтому все строки ключа одинаковы.', 'The key is broken: one row of 32 random bits is repeated on all 32 rows. So all rows of the key are the same.') : bi('Ключ — 1024 случайных бита, столько же, сколько пикселей.', 'The key is 1024 random bits, as many as there are pixels.'), focus: 'grids', state: { ...base, grids: [{ px: ring, label: t(bi('сообщение', 'message')) }, { px: k, label: t(bi('ключ', 'key')) }] } },
      { id: 'c', caption: shortKey ? bi('В шифротексте видно кольцо: каждый столбец перевёрнут целиком или не тронут, а границы кольца проходят по строкам и остаются на месте. Короткий ключ выдал картинку уже в одном шифротексте.', 'The ring shows in the ciphertext: every column is flipped as a whole or left alone, and the edges of the ring run along the rows and stay in place. The short key gave the picture away in a single ciphertext.') : bi('Шифротекст: каждый пиксель кольца сложен по XOR со своим битом ключа. Получился шум, в котором нет и следа кольца.', 'The ciphertext: every pixel of the ring is XORed with its own key bit. The result is noise with no trace of the ring.'), focus: 'grids', state: { ...base, grids: [{ px: ring, label: t(bi('сообщение', 'message')) }, { px: k, label: t(bi('ключ', 'key')) }, { px: c1, label: t(bi('шифротекст', 'ciphertext')) }] } },
    ];
  }
  return [
    { id: 'c1', caption: bi('Первое сообщение — кольцо — зашифровано ключом. Ева перехватила шифротекст и видит шум.', 'The first message, a ring, is encrypted with the key. Eve intercepted the ciphertext and sees noise.'), focus: 'grids', state: { ...base, grids: [{ px: c1, label: t(bi('шифротекст 1', 'ciphertext 1')) }] } },
    { id: 'c2', caption: bi('Второе сообщение — крест в рамке — зашифровано тем же ключом. Второй шифротекст тоже выглядит шумом.', 'The second message, a cross in a frame, is encrypted with the same key. The second ciphertext looks like noise too.'), focus: 'grids', state: { ...base, grids: [{ px: c1, label: t(bi('шифротекст 1', 'ciphertext 1')) }, { px: c2, label: t(bi('шифротекст 2', 'ciphertext 2')) }] } },
    { id: 'x', caption: bi('Ева складывает два шифротекста по XOR. Ключ входит в оба и сокращается: (m₁ ⊕ k) ⊕ (m₂ ⊕ k) = m₁ ⊕ m₂. На третьей картинке проступают кольцо и крест, наложенные друг на друга, хотя ключа Ева так и не узнала.', 'Eve XORs the two ciphertexts. The key is in both and cancels: (m₁ ⊕ k) ⊕ (m₂ ⊕ k) = m₁ ⊕ m₂. The ring and the cross show through on the third picture, laid over each other, although Eve never learnt the key.'), focus: 'grids', state: { ...base, grids: [{ px: c1, label: t(bi('шифротекст 1', 'ciphertext 1')) }, { px: c2, label: t(bi('шифротекст 2', 'ciphertext 2')) }, { px: xorBits(c1, c2), label: t(bi('XOR двух шифротекстов', 'XOR of the two')) }] } },
  ];
}

const ROWS: { id: 'msg' | 'key' | 'cipher' | 'back'; label: ReturnType<typeof bi> }[] = [
  { id: 'msg', label: bi('сообщение', 'message') },
  { id: 'key', label: bi('ключ', 'key') },
  { id: 'cipher', label: bi('шифротекст', 'ciphertext') },
  { id: 'back', label: bi('расшифровка', 'decrypted') },
];

export const xorScene: Scene<XorState> = {
  id: 'csmath.m07.xor',
  title: bi('Ленты XOR', 'XOR tapes'),
  summary: bi(
    'В режиме «Ленты» сверху вниз идут сообщение, ключ и шифротекст по 32 бита; бит 1 закрашен. Ручка «Перевернуть бит ключа в столбце» меняет один бит ключа, и в шифротексте переворачивается бит в том же столбце, отмеченный рамкой. В режимах «Картинка» и «Дважды» те же действия идут над картинками 32 × 32 пикселя.',
    'In the Tapes view the message, the key and the ciphertext, 32 bits each, run from top to bottom; bit 1 is filled. The knob Flip the key bit in column changes one bit of the key, and the ciphertext bit in the same column, marked with a frame, flips. The Picture and Twice views do the same with pictures of 32 × 32 pixels.',
  ),
  legend: [
    { cls: 'm7-bit1', text: bi('бит 1 (чёрный пиксель)', 'bit 1 (a black pixel)') },
    { cls: 'm7-bit0', text: bi('бит 0 (белый пиксель)', 'bit 0 (a white pixel)') },
    { cls: 'sw-warn', text: bi('столбец перевёрнутого бита ключа', 'the column of the flipped key bit') },
  ],
  knobs: [
    { id: 'view', label: bi('Что шифруем', 'What we encrypt'), kind: 'choice', default: 'tapes', options: [{ id: 'tapes', label: bi('Ленты: слово из 4 букв', 'Tapes: a 4-letter word') }, { id: 'picture', label: bi('Картинка', 'Picture') }, { id: 'twice', label: bi('Дважды одним ключом', 'Twice with one key') }] },
    { id: 'flip', label: bi('Перевернуть бит ключа в столбце (0 — не трогать)', 'Flip the key bit in column (0 — leave the key alone)'), kind: 'range', default: 0, min: 0, max: 32, step: 1, when: (p) => String(p.view ?? 'tapes') === 'tapes' },
  ],
  breaks: [{ id: 'short', label: bi('Короткий ключ: одна строка из 32 битов на всю картинку', 'A short key: one row of 32 bits for the whole picture') }],
  breakTitle: bi('Сломайте ключ', 'Break the key'),
  asks: [
    {
      id: 'twice',
      prompt: bi('Ева сложит по XOR два шифротекста, сделанных одним и тем же ключом. Что окажется на третьей картинке?', 'Eve will XOR two ciphertexts made with one and the same key. What will the third picture show?'),
      options: [
        { id: 'both', text: bi('Обе картинки, наложенные друг на друга', 'Both pictures laid over each other') },
        { id: 'noise', text: bi('Снова шум', 'Noise again') },
        { id: 'key', text: bi('Ключ', 'The key') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'view' && c.value === 'twice',
      resolve: () => 'both',
      why: bi('Каждый бит ключа входит в оба шифротекста и при сложении даёт k ⊕ k = 0. Остаётся m₁ ⊕ m₂: там, где картинки различаются, пиксель чёрный, и контуры обеих видны. Поэтому одноразовый блокнот одноразовый.', 'Every key bit is in both ciphertexts and adding them gives k ⊕ k = 0. What remains is m₁ ⊕ m₂: where the pictures differ the pixel is black, and the outlines of both show. That is why the one-time pad is used once.'),
    },
  ],
  cards: {
    msg: { title: bi('Сообщение', 'The message'), what: bi('Слово «KEY!» в кодах ASCII: K = 75 = 01001011, E = 69, Y = 89, ! = 33.', 'The word “KEY!” in ASCII codes: K = 75 = 01001011, E = 69, Y = 89, ! = 33.'), who: bi('Задаёт модель.', 'The model sets it.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
    key: { title: bi('Ключ', 'The key'), what: bi('Случайные биты той же длины, что сообщение. Ключ знают только отправитель и получатель.', 'Random bits of the same length as the message. Only the sender and the recipient know the key.'), who: bi('Ручка «Перевернуть бит ключа».', 'The knob Flip a key bit.'), whoLabel: bi('Что меняет', 'What changes it') },
    cipher: { title: bi('Шифротекст', 'The ciphertext'), what: bi('Сообщение ⊕ ключ. Каждый бит шифротекста зависит только от бита сообщения и бита ключа в том же столбце.', 'Message ⊕ key. Every ciphertext bit depends only on the message bit and the key bit in the same column.'), who: bi('Считает модель.', 'The model computes it.'), whoLabel: bi('Кто считает', 'Who computes it') },
    back: { title: bi('Расшифрование', 'Decryption'), what: bi('Шифротекст ⊕ ключ = сообщение ⊕ ключ ⊕ ключ = сообщение, потому что x ⊕ x = 0.', 'Ciphertext ⊕ key = message ⊕ key ⊕ key = message, because x ⊕ x = 0.'), who: bi('Получатель, у которого есть ключ.', 'The recipient, who has the key.'), whoLabel: bi('Кто делает', 'Who does it') },
    grids: { title: bi('Картинки', 'The pictures'), what: bi('Каждый пиксель — один бит. Шифруют картинку так же, как ленту: пиксель за пикселем, по XOR с битом ключа.', 'Every pixel is one bit. A picture is encrypted like a tape: pixel by pixel, XOR with a key bit.'), who: bi('Ручка «Что шифруем» и поломка «Короткий ключ».', 'The knob What we encrypt and the break A short key.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  firstTouch: 'knob-view',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 370 } : { w: 760, h: 330 }),
  run: xorRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    if (s.view === 'tapes') {
      const per = nw ? 16 : 32, cw = nw ? 20 : 19, x0 = nw ? 38 : 110, rowH = nw ? 26 : 28;
      const blocks = nw ? 2 : 1;
      let y = nw ? 24 : 30;
      const colX = (i: number) => x0 + i * cw + (i >= 8 ? 4 * Math.floor(i / 8) : 0) + (cw - 3) / 2;
      // Wide: column numbers above the tapes. Narrow: each half-row says which columns it holds.
      if (!nw) for (let i = 0; i < per; i++) if (i % 4 === 0 || i === per - 1) g.append(text(colX(i), 16, String(i + 1), 'dx-small dx-muted', 0, 'middle'));
      for (const r of ROWS) {
        if (!s.show.includes(r.id)) continue;
        const bits = r.id === 'msg' || r.id === 'back' ? s.msg : r.id === 'key' ? s.key : s.cipher;
        const grp = el(r.id, xorScene, f.focus === r.id ? 'dx-focus' : '');
        grp.append(text(nw ? 8 : 10, y + (nw ? -4 : 15), t(r.label), 'dx-small'));
        for (let bl = 0; bl < blocks; bl++) {
          const yy = y + (nw ? 2 + bl * rowH : 0);
          if (nw) grp.append(text(2, yy + rowH / 2, bl === 0 ? '1–16' : '17–32', 'dx-small dx-muted'));
          for (let i = 0; i < per; i++) {
            const k = bl * per + i;
            const hot = s.flipped === k && (r.id === 'key' || r.id === 'cipher');
            grp.append(rect(x0 + i * cw + (i >= 8 ? 4 * Math.floor(i / 8) : 0), yy, cw - 3, rowH - 6, hot ? 'box box-warn' : bits[k] ? 'm7-bit1' : 'cm-sq-a', 2));
            grp.append(text(x0 + i * cw + (i >= 8 ? 4 * Math.floor(i / 8) : 0) + (cw - 3) / 2, yy + rowH / 2 + 1, String(bits[k]), `dx-small dx-mono ${bits[k] && !hot ? 'm7-inv' : ''}`.trim(), 0, 'middle'));
          }
        }
        g.append(grp);
        y += nw ? 2 * rowH + 22 : rowH + 14;
      }
      if (s.show.includes('back')) g.append(text(nw ? 8 : 110, y + 14, t(bi('читается снова: KEY!', 'reads again: KEY!')), 'dx-big'));
      return;
    }
    const cell = nw ? 3.4 : 6.5, gap = nw ? 14 : 24, side = SIDE * cell;
    s.grids.forEach((gr, gi) => {
      const col = nw ? gi % 2 : gi, row = nw ? Math.floor(gi / 2) : 0;
      const gx = 10 + col * (side + gap), gy = 30 + row * (side + 46);
      const grp = el('grids', xorScene, f.focus === 'grids' ? 'dx-focus' : '');
      grp.append(rect(gx - 2, gy - 2, side + 4, side + 4, 'cm-sq-a', 2));
      for (let i = 0; i < SIDE * SIDE; i++) if (gr.px[i]) grp.append(rect(gx + (i % SIDE) * cell, gy + Math.floor(i / SIDE) * cell, cell, cell, 'm7-px', 0));
      grp.append(text(gx, gy - 8, gr.label, 'dx-small'));
      g.append(grp);
    });
  },
  delta(prev, next, c) {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b || c.kind !== 'param' || c.id !== 'flip' || b.flipped < 0) return null;
    return fmt(bi('Бит ключа в столбце {k} перевернулся, и в шифротексте перевернулся бит в том же столбце, а остальные 31 бит не изменились.', 'The key bit in column {k} flipped, and the ciphertext bit in the same column flipped too, while the other 31 bits did not change.'), { k: String(b.flipped + 1) });
  },
  done: bi('Переверните в режиме «Ленты» несколько битов ключа и следите за столбцом в рамке. Потом выберите «Дважды одним ключом» и пройдите шаги до третьей картинки. Наконец включите поломку «Короткий ключ» в режиме «Картинка».', 'In the Tapes view flip a few key bits and watch the framed column. Then choose Twice with one key and step to the third picture. Finally, turn on the break A short key in the Picture view.'),
};
