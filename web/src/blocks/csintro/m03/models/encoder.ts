// csintro.encoder — «Кодирующая машина» (plan, module 3, lessons 3.1 and
// 3.2). On the left the learner's text, one card per character; in the
// middle each character's number in the common table (its code point); on
// the right the bytes the chosen encoding writes for it. Characters the
// encoding has no place for turn red. With «show the bits» every byte is
// eight lamps, and in UTF-8 the marker bits at the top of each byte are
// coloured. The last step hands the bytes to a reader that may use another
// encoding: then «привет» comes back as «РїСЂРёРІРµС‚», and the learner gets
// the text back by choosing the reading that matches the writing.

import { h } from '../../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { decodeBytes, encodeCp, hex2, uplus, utf8Marker, type EncId } from './codec';

export interface EncRow {
  ch: string;
  cp: number;
  bytes: number[] | null;
}

export interface ES {
  rows: EncRow[];
  /** Characters encoded so far. */
  done: number;
  /** The text as the reader sees it, in the last step. */
  read: string | null;
}

const ENC_LABEL: Record<EncId, Bi> = {
  ascii: bi('ASCII', 'ASCII'),
  cp1252: bi('Windows-1252 (западная Европа)', 'Windows-1252 (Western Europe)'),
  cp1251: bi('Windows-1251 (кириллица)', 'Windows-1251 (Cyrillic)'),
  utf8: bi('UTF-8', 'UTF-8'),
  utf16: bi('UTF-16', 'UTF-16'),
};
const ENC_SHORT: Record<EncId, string> = { ascii: 'ASCII', cp1252: 'Windows-1252', cp1251: 'Windows-1251', utf8: 'UTF-8', utf16: 'UTF-16' };

export const MAX_CHARS = 8;
export const PRESETS = ['Привет', 'Grüße', 'Hello!', '日本', 'café 🚋', 'ёлка'];

export function encRows(txt: string, enc: EncId): EncRow[] {
  return [...txt].slice(0, MAX_CHARS).map((ch) => {
    const cp = ch.codePointAt(0)!;
    return { ch, cp, bytes: encodeCp(cp, enc) };
  });
}

const encOf = (p: Params): EncId => (String(p.enc ?? 'utf8') as EncId);
const readOf = (p: Params): EncId => (p.readAs === 'same' || !p.readAs ? encOf(p) : (String(p.readAs) as EncId));

export function encoderRun(p: Params): Frame<ES>[] {
  const enc = encOf(p);
  const txt = String(p.text ?? 'Привет') || ' ';
  const rows = encRows(txt, enc);
  const frames: Frame<ES>[] = [];
  frames.push({
    id: 'start',
    focus: 'text',
    caption: fmt(bi('Текст «{t}» лежит на столе машины, и в нём {n} {w}. Машина будет записывать знаки по одному в кодировке {e}.', 'The text “{t}” lies on the machine’s table and has {n} {we}. The machine will write the characters one by one in the {e} encoding.'), { t: rows.map((r) => r.ch).join(''), n: rows.length, w: pluralRu(rows.length, ['знак', 'знака', 'знаков']), we: rows.length === 1 ? 'character' : 'characters', e: ENC_SHORT[enc] }),
    state: { rows, done: 0, read: null },
  });
  rows.forEach((r, k) => {
    let caption: Bi;
    if (!r.bytes) caption = fmt(bi('Знак «{c}» имеет в общей таблице номер {u} (десятичное {d}), но в кодировке {e} для него нет места. Машина не может его записать, и знак краснеет.', 'The character “{c}” has the number {u} in the common table (decimal {d}), but the {e} encoding has no place for it. The machine cannot write it, and the character turns red.'), { c: r.ch, u: uplus(r.cp), d: r.cp, e: ENC_SHORT[enc] });
    else caption = fmt(bi('Знак «{c}» имеет номер {u} (десятичное {d}). Кодировка {e} записывает его {n}: {b}.', 'The character “{c}” has the number {u} (decimal {d}). The {e} encoding writes it as {nen}: {b}.'), { c: r.ch, u: uplus(r.cp), d: r.cp, e: ENC_SHORT[enc], n: ['', 'одним байтом', 'двумя байтами', 'тремя байтами', 'четырьмя байтами'][r.bytes.length], nen: r.bytes.length === 1 ? 'one byte' : `${r.bytes.length} bytes`, b: r.bytes.map(hex2).join(' ') });
    frames.push({ id: `c${k}`, focus: r.bytes ? 'bytes' : 'text', caption, state: { rows, done: k + 1, read: null } });
  });
  const bytes = rows.flatMap((r) => r.bytes ?? []);
  const reader = readOf(p);
  const read = decodeBytes(bytes, reader);
  const lost = rows.some((r) => !r.bytes);
  const same = read === rows.map((r) => r.ch).join('');
  let caption: Bi;
  const bw = pluralRu(bytes.length, ['байт', 'байта', 'байтов']), bwe = bytes.length === 1 ? 'byte' : 'bytes';
  if (lost) caption = fmt(bi('Машина передала получателю {n} {bw}, но знаки, которых нет в {e}, записать не удалось, поэтому текст дошёл неполным: «{r}».', 'The machine handed the reader {n} {bwe}, but the characters that {e} lacks could not be written, so the text arrived incomplete: “{r}”.'), { n: bytes.length, bw, bwe, e: ENC_SHORT[enc], r: read });
  else if (same) caption = fmt(bi('Получатель принял {n} {bw} и читает их в той же кодировке {e}: каждый байт он понимает так же, как его записали, и текст «{r}» вернулся без потерь.', 'The reader got {n} {bwe} and reads them in the same {e} encoding: it understands each byte the way it was written, and the text “{r}” came back without loss.'), { n: bytes.length, bw, bwe, e: ENC_SHORT[reader], r: read });
  else caption = fmt(bi('Получатель принял те же {n} {bw}, но читает их как {e2}, хотя записаны они в {e}. Каждый байт он сверяет со своей таблицей, и вместо исходного текста получается «{r}». Байты не испортились: испортилась договорённость о том, что они значат.', 'The reader got the same {n} {bwe} but reads them as {e2}, although they were written in {e}. It looks each byte up in its own table, and instead of the original text it gets “{r}”. The bytes are not damaged: what broke is the agreement on what they mean.'), { n: bytes.length, bw, bwe, e: ENC_SHORT[enc], e2: ENC_SHORT[reader], r: read });
  frames.push({ id: 'read', focus: 'reader', caption, state: { rows, done: rows.length, read } });
  return frames;
}

export function mojibake(frames: Frame<ES>[]): 'same' | 'garbled' | 'lost' {
  const last = frames[frames.length - 1].state;
  if (last.rows.some((r) => !r.bytes)) return 'lost';
  return last.read === last.rows.map((r) => r.ch).join('') ? 'same' : 'garbled';
}

export const encoderScene: Scene<ES> = {
  id: 'csintro.encoder',
  title: bi('Кодирующая машина', 'The encoding machine'),
  summary: bi(
    'Машина берёт текст по одному знаку, находит номер знака в общей таблице и записывает его байтами выбранной кодировки. В конце байты принимает получатель, и если он читает их в другой кодировке, текст превращается в «кракозябры».',
    'The machine takes a text one character at a time, finds the character’s number in the common table and writes it as bytes of the chosen encoding. At the end a reader gets the bytes, and if it reads them in another encoding, the text turns into mojibake.'),
  legend: [
    { cls: 'sw-warn', text: bi('горящая лампа означает бит 1, тёмная лампа означает бит 0', 'a lit lamp is the bit 1, a dark lamp is the bit 0') },
    { cls: 'sw-ok', text: bi('служебные биты UTF-8: метка начала знака и его длины', 'UTF-8 marker bits: the start of a character and its length') },
    { cls: 'sw-run', text: bi('метка байта-продолжения 10', 'the marker 10 of a continuation byte') },
    { cls: 'sw-err', text: bi('знак, для которого в кодировке нет места', 'a character the encoding has no place for') },
  ],
  knobs: [
    { id: 'text', label: bi('Текст', 'Text'), kind: 'choice', default: 'Привет', hidden: true },
    { id: 'enc', label: bi('Чем записывать', 'Write with'), kind: 'choice', default: 'utf8', options: (['ascii', 'cp1252', 'cp1251', 'utf8', 'utf16'] as EncId[]).map((id) => ({ id, label: ENC_LABEL[id] })) },
    { id: 'bits', label: bi('Показать биты каждого байта', 'Show the bits of each byte'), kind: 'toggle', default: false },
    { id: 'readAs', label: bi('Как читает получатель', 'How the reader reads'), kind: 'choice', default: 'same', options: [{ id: 'same', label: bi('в той же кодировке', 'in the same encoding') }, ...(['cp1252', 'cp1251', 'utf8', 'utf16'] as EncId[]).map((id) => ({ id, label: ENC_LABEL[id] }))] },
  ],
  asks: [
    {
      id: 'misread',
      prompt: bi('Байты остаются прежними, но получатель теперь читает их в другой кодировке. Что он увидит?', 'The bytes stay the same, but the reader now reads them in another encoding. What will it see?'),
      options: [
        { id: 'same', text: bi('Тот же текст: байты ведь не изменились', 'The same text: the bytes have not changed') },
        { id: 'garbled', text: bi('Другие знаки вместо исходного текста', 'Other characters instead of the original text') },
        { id: 'lost', text: bi('Ничего: машина не сможет записать текст', 'Nothing: the machine cannot write the text') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'readAs' && c.value !== 'same' && c.value !== p.enc,
      resolve: (f) => mojibake(f),
      why: bi('Сам по себе байт означает только число. Какой знак за ним стоит, решает таблица получателя, и у разных кодировок таблицы разные.', 'A byte on its own is only a number. Which character it stands for is decided by the reader’s table, and different encodings have different tables.'),
    },
    {
      id: 'ascii',
      prompt: bi('Машина переходит на ASCII. Что будет с текстом «Привет»?', 'The machine switches to ASCII. What happens to the text “Привет”?'),
      options: [
        { id: 'lost', text: bi('Буквы покраснеют: в ASCII для них нет места', 'The letters turn red: ASCII has no place for them') },
        { id: 'same', text: bi('Каждая буква займёт один байт, и текст дойдёт целым', 'Each letter takes one byte, and the text arrives whole') },
        { id: 'garbled', text: bi('Буквы запишутся, но прочитаются другими знаками', 'The letters are written but read back as other characters') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'enc' && c.value === 'ascii' && /[А-яЁё]/.test(String(p.text ?? '')),
      resolve: (f) => mojibake(f),
      why: bi('В ASCII 128 кодов: латинские буквы, цифры, знаки препинания и управляющие коды. Кириллицы в нём нет.', 'ASCII has 128 codes: Latin letters, digits, punctuation and control codes. It has no Cyrillic.'),
    },
  ],
  cards: {
    text: { title: bi('Текст', 'The text'), what: bi('Знаки, которые нужно записать. Машина берёт их по одному слева направо.', 'The characters to be written. The machine takes them one by one from left to right.'), who: bi('Текст вписывают в поле под схемой или выбирают одно из готовых слов.', 'The text is typed into the field under the diagram or picked from the ready words.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    cp: { title: bi('Номер знака', 'The character’s number'), what: bi('Номер знака в общей таблице всех письменностей. Его пишут как U+ и четыре или больше шестнадцатеричных цифр, а рядом стоит то же число в десятичной записи. Номер не зависит от кодировки: кодировка решает только, какими байтами его записать.', 'The character’s number in the common table of all scripts. It is written as U+ and four or more hexadecimal digits, with the same number in decimal next to it. The number does not depend on the encoding: the encoding only decides which bytes write it down.'), who: bi('Номер находит машина в общей таблице.', 'The machine finds it in the common table.'), whoLabel: bi('Кто находит', 'Who finds it') },
    bytes: { title: bi('Байты', 'The bytes'), what: bi('То, что на самом деле попадает в файл или в провод: числа от 0 до 255, записанные двумя шестнадцатеричными цифрами. Одной кодировке на знак хватает одного байта, другой нужно до четырёх.', 'What really goes into a file or down a wire: numbers from 0 to 255 written as two hexadecimal digits. One encoding needs one byte per character, another needs up to four.'), who: bi('Байты записывает машина по правилам выбранной кодировки.', 'The machine writes them by the rules of the chosen encoding.'), whoLabel: bi('Кто записывает', 'Who writes them') },
    lamps: { title: bi('Биты байта', 'The bits of a byte'), what: bi('Восемь ламп одного байта, старший бит слева. В UTF-8 верхние биты служебные: 0 в начале значит «знак из одного байта», 110, 1110 и 11110 означают «начало знака из двух, трёх или четырёх байтов», а 10 означает «продолжение предыдущего знака». Остальные биты хранят номер знака.', 'The eight lamps of one byte, the highest bit on the left. In UTF-8 the top bits are markers: 0 at the start means “a one-byte character”, 110, 1110 and 11110 mean “the start of a character of two, three or four bytes”, and 10 means “a continuation of the previous character”. The other bits are the bits of the character’s number.'), who: bi('Лампы включаются переключателем «Показать биты каждого байта».', 'They are turned on with the switch “Show the bits of each byte”.'), whoLabel: bi('Как увидеть', 'How to see them') },
    reader: { title: bi('Получатель', 'The reader'), what: bi('Тот, кто получил байты: другая программа, браузер, почтовый клиент. Он видит только байты и превращает их в знаки по таблице своей кодировки. Если его кодировка не та, которой писали, он видит другие знаки.', 'Whoever got the bytes: another program, a browser, a mail client. It sees only the bytes and turns them into characters by the table of its own encoding. If its encoding is not the one used for writing, it sees other characters.'), who: bi('Кодировку получателя меняет ручка «Как читает получатель».', 'Its encoding is changed with the knob “How the reader reads”.'), whoLabel: bi('Как управлять', 'How to control it') },
  },
  size: (n) => (n ? { w: 380, h: 120 + MAX_CHARS * 58 } : { w: 860, h: 110 + MAX_CHARS * 40 }),
  run: (p) => encoderRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const bits = !!v.p.bits;
    const enc = encOf(v.p);
    const rowH = n ? 58 : 40;
    g.append(text(20, 22, t(bi('знак', 'char')), 'dx-small dx-muted'));
    g.append(text(n ? 70 : 90, 22, t(bi('номер', 'number')), 'dx-small dx-muted'));
    if (!n) g.append(text(250, 22, t(bi('байты', 'bytes')), 'dx-small dx-muted'));
    st.rows.forEach((r, k) => {
      const y = 36 + k * rowH;
      const active = k === st.done - 1 && f.id !== 'read';
      const shown = k < st.done;
      const bad = shown && !r.bytes;
      g.append(el('text', encoderScene, '', rect(16, y, 52, 30, bad ? 'box-err' : active ? 'box-proc' : 'box', 6), text(42, y + 21, r.ch, 'dx-big', 0, 'middle')));
      if (!shown) return;
      g.append(el('cp', encoderScene, '', text(n ? 76 : 86, y + 13, uplus(r.cp), 'dx-mono dx-small'), text(n ? 76 : 86, y + 27, String(r.cp), 'dx-mono dx-small dx-muted')));
      if (!r.bytes) {
        g.append(el('bytes', encoderScene, '', text(n ? 150 : 250, y + 20, t(bi('нет места в этой кодировке', 'no place in this encoding')), 'dx-small dx-errt')));
        return;
      }
      const bx = n ? 150 : 250;
      if (!n) g.append(line([200, y + 15], [bx - 8, y + 15], 'wire-thin'));
      r.bytes.forEach((b, j) => {
        if (bits) {
          const w = n ? 8 * 7 + 6 : 8 * 13 + 14;
          const x = (n ? 16 : bx) + j * (w + 6);
          const yy = n ? y + 34 : y;
          const lampW = n ? 6 : 11;
          const grp = el('lamps', encoderScene, '');
          const mark = enc === 'utf8' ? utf8Marker(j, r.bytes!.length) : 0;
          if (mark) grp.append(rect(x - 2, yy - 2, mark * (lampW + 2) + 2, n ? 14 : 18, j > 0 && r.bytes!.length > 1 ? 'box-proc' : 'box-ok', 3));
          for (let q = 0; q < 8; q++) {
            const on = (b >> (7 - q)) & 1;
            grp.append(rect(x + q * (lampW + 2), yy, lampW, n ? 10 : 14, on ? 'box-warn' : 'box', 2));
          }
          grp.append(text(x + (8 * (lampW + 2)) / 2, yy + (n ? 22 : 28), hex2(b), 'dx-mono dx-small', 0, 'middle'));
          g.append(grp);
        } else {
          g.append(el('bytes', encoderScene, '', rect(bx + j * 46, y + 2, 40, 26, active ? 'box-warn' : 'box-proc', 4), text(bx + j * 46 + 20, y + 20, hex2(b), 'dx-mono', 0, 'middle')));
        }
      });
    });
    if (st.read !== null) {
      const y = 40 + st.rows.length * rowH;
      const ok = mojibake([f]) === 'same';
      g.append(el('reader', encoderScene, '', rect(16, y, n ? 348 : 820, 50, ok ? 'box-ok' : 'box-err', 8),
        text(28, y + 18, t(fmt(bi('получатель читает как {e}:', 'the reader reads as {e}:'), { e: ENC_SHORT[readOf(v.p)] })), 'dx-small dx-muted'),
        text(28, y + 40, st.read, 'dx-big')));
    }
  },
  below(_f, p, api) {
    const set = (v: string) => api.change({ kind: 'param', id: 'text', value: [...v].slice(0, MAX_CHARS).join('') || ' ' });
    const input = h('input.dx-text', { type: 'text', value: String(p.text ?? ''), maxlength: 16, 'aria-label': t(bi('Текст для машины', 'Text for the machine')), 'data-dx-key': 'enc-text', onchange: (e: Event) => set((e.target as HTMLInputElement).value) }) as HTMLInputElement;
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Текст для записи (до 8 знаков; чтобы записать его, нажмите Enter)', 'Text to write (up to 8 characters; press Enter to write it)'))),
      h('div.dx-cmds', {}, input,
        ...PRESETS.map((w) => h('button.btn.small', { type: 'button', 'data-dx-key': `preset-${w}`, 'aria-pressed': String(p.text === w), onclick: () => set(w) }, w))));
  },
  delta(prev, next, c) {
    if (c.kind === 'param' && c.id === 'text') return bi('Машина начинает записывать новый текст с первого знака.', 'The machine starts writing the new text from the first character.');
    if (c.kind === 'param' && c.id === 'enc') {
      const a = next[next.length - 1].state.rows.reduce((s, r) => s + (r.bytes?.length ?? 0), 0);
      const lost = next[next.length - 1].state.rows.filter((r) => !r.bytes).length;
      return lost
        ? fmt(bi('В новой кодировке не нашлось места для части знаков текста ({l}), и эти знаки покраснели.', 'The new encoding has no place for some of the characters ({l}), and they turned red.'), { l: lost })
        : fmt(bi('Те же знаки с теми же номерами теперь записаны другими байтами, и всего их {a} {w}.', 'The same characters with the same numbers are now written with other bytes, {a} {we} in all.'), { a, w: pluralRu(a, ['байт', 'байта', 'байтов']), we: a === 1 ? 'byte' : 'bytes' });
    }
    if (c.kind === 'param' && c.id === 'readAs') {
      const m = mojibake(next);
      return m === 'same' ? bi('Получатель читает в той кодировке, в которой писали, и текст вернулся без потерь.', 'The reader reads in the encoding used for writing, and the text came back without loss.') : bi('Получатель читает те же байты по другой таблице и видит другие знаки.', 'The reader reads the same bytes by another table and sees other characters.');
    }
    void prev;
    return null;
  },
  jump: (c, frames) => (c.kind === 'param' && c.id === 'readAs' ? frames.length - 1 : undefined),
  done: bi('Запишите «Привет» в UTF-8 и прочитайте как Windows-1251, а потом наоборот. Затем верните получателю ту же кодировку и посмотрите, как текст восстанавливается.', 'Write “Привет” in UTF-8 and read it as Windows-1251, then the other way round. Then give the reader the same encoding back and watch the text recover.'),
};
