// en-b1.x.which — which one?, a living model of relative clauses. Your
// listener sees a group of three: three colleagues, three lamps, three
// cafés, three neighbours. You start a sentence with a noun ("the
// colleague…"), and the listener still does not know which one you mean, so
// all three stay lit. Then the sentence is built one part at a time:
//   the relative word joins the clause to the noun (who for people, which
//     or that for things, where for places, whose for what belongs to
//     someone), and inside the clause it stands for the noun, so he, it or
//     there is not repeated;
//   the clause works as a filter: the candidates it does not fit fade, and
//     one stays lit; this is a defining clause, it says which one;
//   the pronoun may be left out when it is the object of the clause (the
//     lamp (that) George made), not when it is the subject (the colleague
//     who runs the warehouse).
// "What your listener knows" switches to a name the listener already knows
// (Marco, the blue lamp, Café Rio, Ana): the other candidates fade at once,
// and the clause, between commas, only adds a note; nothing is filtered, the
// word is never that and never left out. "A common mistake" plays the
// pronoun repeated in the clause, which for a person, who's for whose and
// that after a comma.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type WhichSituation = 'people' | 'things' | 'places' | 'whose';
export type WhichKind = 'defining' | 'nondefining';
/** The part of the clause the relative word is: its subject (who runs), its object (that George made), a place (where we have lunch) or an owner (whose dog). */
export type WhichRole = 'subject' | 'object' | 'place' | 'owner';

interface Candidate { name: string; fact: string }
interface Sit {
  /** The group the listener sees, in both languages. */
  group: Bi;
  candidates: [Candidate, Candidate, Candidate];
  /** The candidate the sentence is about. */
  target: number;
  /** The noun that starts the defining sentence, and the relative word. */
  noun: string;
  word: string;
  /** The clause after the relative word. */
  clause: string;
  role: WhichRole;
  defining: string;
  /** The defining sentence with the pronoun left out (object clauses only). */
  dropped?: string;
  /** The pronoun the clause must not repeat, and the sentence that repeats it. */
  extraWord: string;
  extra: string;
  /** The clause with the pronoun repeated, as the caption quotes it. */
  insideWrong: string;
  /** The non-defining sentence and its parts. */
  name: string;
  nonWord: string;
  nonClause: string;
  nondefining: string;
  commaThat: string;
  /** Situation-only mistakes. */
  whichPerson?: string;
  whos?: string;
  /** Russian forms for the captions: «три коллеги», «из трёх коллег», «к одной», «двое других». */
  three: string;
  ofThree: string;
  toOne: string;
  others: string;
  /** Russian description of the situation for the captions. */
  ru: string;
  en: string;
}

export const WHICH: Record<WhichSituation, Sit> = {
  people: {
    group: bi('три коллеги в офисе', 'three colleagues in the office'),
    candidates: [{ name: 'Marco', fact: 'runs the warehouse' }, { name: 'Sofia', fact: 'knows everything about invoices' }, { name: 'Rita', fact: 'answers the phones' }],
    target: 0,
    noun: 'the colleague', word: 'who', clause: 'runs the warehouse', role: 'subject',
    defining: 'The colleague who runs the warehouse is Marco.',
    insideWrong: 'the colleague who he runs the warehouse', extraWord: 'he', extra: 'The colleague who he runs the warehouse is Marco.',
    name: 'Marco', nonWord: 'who', nonClause: 'runs the warehouse',
    nondefining: 'Marco, who runs the warehouse, is the man you call when an order is late.',
    commaThat: 'Marco, that runs the warehouse, is the man you call when an order is late.',
    whichPerson: 'The colleague which runs the warehouse is Marco.',
    three: 'три коллеги', ofThree: 'из трёх коллег', toOne: 'к одному', others: 'двое других',
    ru: 'Эмма показывает новой коллеге Хане офис, а в комнате работают трое',
    en: 'Emma is showing Hana, a new colleague, around the office, and three people are working in the room',
  },
  things: {
    group: bi('три лампы на полке в Lumen', 'three lamps on a shelf at Lumen'),
    candidates: [{ name: 'the blue lamp', fact: 'George made it' }, { name: 'the white lamp', fact: 'Emma bought it in Porto' }, { name: 'the green lamp', fact: 'Marta designed it' }],
    target: 0,
    noun: 'the lamp', word: 'that', clause: 'George made', role: 'object',
    defining: 'The lamp that George made is the blue one.',
    dropped: 'The lamp George made is the blue one.',
    insideWrong: 'the lamp that George made it', extraWord: 'it', extra: 'The lamp that George made it is the blue one.',
    name: 'The blue lamp', nonWord: 'which', nonClause: 'George made',
    nondefining: 'The blue lamp, which George made, is on Marta’s desk now.',
    commaThat: 'The blue lamp, that George made, is on Marta’s desk now.',
    three: 'три лампы', ofThree: 'из трёх ламп', toOne: 'к одной', others: 'две другие',
    ru: 'Марта спрашивает о лампе, а на полке стоят три',
    en: 'Marta asks about a lamp, and there are three on the shelf',
  },
  places: {
    group: bi('три кафе рядом с работой', 'three cafés near work'),
    candidates: [{ name: 'Café Rio', fact: 'we have lunch there' }, { name: 'the river café', fact: 'it opens at six' }, { name: 'the station café', fact: 'it is always full' }],
    target: 0,
    noun: 'the café', word: 'where', clause: 'we have lunch', role: 'place',
    defining: 'The café where we have lunch is round the corner.',
    insideWrong: 'the café where we have lunch there', extraWord: 'there', extra: 'The café where we have lunch there is round the corner.',
    name: 'Café Rio', nonWord: 'where', nonClause: 'we have lunch',
    nondefining: 'Café Rio, where we have lunch, is round the corner.',
    commaThat: 'Café Rio, that we have lunch in, is round the corner.',
    three: 'три кафе', ofThree: 'из трёх кафе', toOne: 'к одному', others: 'два других',
    ru: 'Хана спрашивает, где все обедают, а рядом с работой три кафе',
    en: 'Hana asks where everybody has lunch, and there are three cafés near work',
  },
  whose: {
    group: bi('три соседа по дому', 'three neighbours in the building'),
    candidates: [{ name: 'Ana', fact: 'her dog barks at night' }, { name: 'Mr Silva', fact: 'his bike is in the hall' }, { name: 'Tom', fact: 'he plays the guitar' }],
    target: 0,
    noun: 'the neighbour', word: 'whose', clause: 'dog barks at night', role: 'owner',
    defining: 'The neighbour whose dog barks at night is Ana.',
    insideWrong: 'the neighbour whose her dog barks at night', extraWord: 'her', extra: 'The neighbour whose her dog barks at night is Ana.',
    name: 'Ana', nonWord: 'whose', nonClause: 'dog barks at night',
    nondefining: 'Ana, whose dog barks at night, lives downstairs.',
    commaThat: 'Ana, that her dog barks at night, lives downstairs.',
    whos: 'The neighbour who’s dog barks at night is Ana.',
    three: 'трёх соседей', ofThree: 'из трёх соседей', toOne: 'к одной', others: 'двое других',
    ru: 'вы рассказываете подруге о соседях, а их в доме трое',
    en: 'you tell a friend about your neighbours, and there are three in the building',
  },
};

/** The finished sentence for the current choice: the text of the last frame. */
export function whichSentence(sit: WhichSituation, kind: WhichKind): string {
  return kind === 'defining' ? WHICH[sit].defining : WHICH[sit].nondefining;
}

export type Stage = 'noun' | 'word' | 'clause' | 'inside' | 'drop' | 'keep' | 'name' | 'note' | 'done';
export interface Tag { id: Stage; text: string }
export interface WState { sit: WhichSituation; kind: WhichKind; stage: Stage; text: string; lit: boolean[]; tags: Tag[]; note?: string; broken?: boolean }

const q = (s: string) => `«${s}»`;
const WORD_WHY: Record<WhichRole, Bi> = {
  subject: bi('Коллега — человек, поэтому придаточное начинается с who (можно и с that). Which говорят только о предметах и животных.', 'A colleague is a person, so the clause starts with who (that is possible too). Which is only for things and animals.'),
  object: bi('Лампа — предмет, поэтому придаточное начинается с that или which. Who говорят только о людях.', 'A lamp is a thing, so the clause starts with that or which. Who is only for people.'),
  place: bi('Кафе — место, и в придаточном говорится, что в нём происходит, поэтому придаточное начинается с where, то есть «в котором».', 'A café is a place, and the clause says what happens in it, so the clause starts with where, which means “in which”.'),
  owner: bi('Собака принадлежит соседке, поэтому придаточное начинается с whose, то есть «чей», и сразу за ним стоит то, что принадлежит: whose dog.', 'The dog belongs to the neighbour, so the clause starts with whose, and the thing that belongs comes straight after it: whose dog.'),
};

export function runWhich(p: Params, broken: Set<string>): Frame<WState>[] {
  const sit = String(p.situation ?? 'people') as WhichSituation;
  const kind = String(p.kind ?? 'defining') as WhichKind;
  const S = WHICH[sit];
  const all = [true, true, true];
  const only = S.candidates.map((_, i) => i === S.target);
  const target = S.candidates[S.target];
  const st = (stage: Stage, text: string, lit: boolean[], tags: Tag[], extra: Partial<WState> = {}): WState => ({ sit, kind, stage, text, lit, tags, ...extra });
  const frames: Frame<WState>[] = [];

  if (kind === 'defining') {
    const start = `${S.noun[0].toUpperCase()}${S.noun.slice(1)}…`;
    const withWord = `${start.replace('…', '')} ${S.word}…`;
    const withClause = `${start.replace('…', '')} ${S.word} ${S.clause}…`;
    const tags: Tag[] = [];
    frames.push({ id: 'noun', focus: 'group', caption: bi(`Ситуация такая: ${S.ru}. Вы начинаете фразу словами ${q(start)}, и слушатель видит перед собой ${S.three}. Одно существительное не говорит, о ком или о чём речь, поэтому подсвечены все три.`, `The situation: ${S.en}. You start with “${start}”, and your listener sees three of them. The noun alone does not say which one you mean, so all three are still lit.`), state: st('noun', start, all, []) });
    tags.push({ id: 'word', text: `${S.noun} + ${S.word}` });
    frames.push({ id: 'word', focus: 'tag-0', caption: bi(`Чтобы сказать, какой именно, к существительному присоединяют придаточное. ${t(WORD_WHY[S.role])}`, `To say which one, you join a clause to the noun. ${WORD_WHY[S.role].en}`), state: st('word', withWord, all, [...tags]) });
    if (broken.has('which-person') && S.whichPerson) {
      tags[tags.length - 1] = { id: 'word', text: `${S.noun} + which` };
      frames.push({ id: 'b-which', focus: 'sentence', caption: bi(`По-русски и о людях, и о вещах говорят «который», и рука сама пишет which: ${q(S.whichPerson)} Слушатель поймёт фразу, но услышит ошибку: which говорят о предметах и животных, а о людях говорят who или that.`, `Many languages have one word for both people and things, so learners write which: “${S.whichPerson}” Listeners understand, but they hear a mistake: which is for things and animals, and people take who or that.`), state: st('done', S.whichPerson, all, [...tags], { broken: true }), stop: { tool: S.whichPerson, note: bi(`Верно: ${S.defining}`, `Right: ${S.defining}`) } });
      return frames;
    }
    if (broken.has('whos') && S.whos) {
      frames.push({ id: 'b-whos', focus: 'sentence', caption: bi(`Whose и who’s звучат одинаково, и на письме их легко спутать: ${q(S.whos)} Но who’s значит who is или who has, и фраза получается «соседка, кто есть собака». Когда что-то принадлежит человеку, пишут whose.`, `Whose and who’s sound the same, so they are easy to mix up in writing: “${S.whos}” But who’s means who is or who has, so the sentence says “the neighbour who is dog”. When something belongs to someone, write whose.`), state: st('done', S.whos, all, [...tags], { broken: true }), stop: { tool: S.whos, note: bi(`Верно: ${S.defining}`, `Right: ${S.defining}`) } });
      return frames;
    }
    tags.push({ id: 'clause', text: `${S.word} ${S.clause}` });
    frames.push({ id: 'clause', focus: `cand-${S.target}`, caption: bi(`Придаточное ${q(`${S.word} ${S.clause}`)} работает как сито: ${S.ofThree} оно подходит только ${S.toOne}, ${q(target.name)}, а ${S.others} гаснут. Теперь слушатель знает, о ком или о чём речь. Поэтому такое придаточное и называют определяющим (defining clause): без него непонятно, какой именно, и запятыми его не отделяют.`, `The clause “${S.word} ${S.clause}” works like a filter: of the three, it fits only ${target.name}, and the other two fade. Now your listener knows which one you mean. This is why it is called a defining clause: without it, nobody knows which one, so it takes no commas.`), state: st('clause', withClause, only, [...tags]) });
    if (broken.has('extra')) {
      frames.push({ id: 'b-extra', focus: 'sentence', caption: bi(`В небрежной речи лишнее местоимение иногда добавляют и по-русски («который он…»), и эта привычка переходит в английский: ${q(S.extra)} Но ${S.word} уже заменяет ${S.noun} внутри придаточного, поэтому ${S.extraWord} здесь лишнее, и носитель языка услышит ошибку.`, `Some learners repeat the person or thing inside the clause: “${S.extra}” But ${S.word} already stands for ${S.noun} inside the clause, so ${S.extraWord} is one word too many, and listeners hear a mistake.`), state: st('done', S.extra, only, [...tags], { broken: true }), stop: { tool: S.extra, note: bi(`Верно: ${S.defining}`, `Right: ${S.defining}`) } });
      return frames;
    }
    tags.push({ id: 'inside', text: `${S.word} = ${S.noun} (no ${S.extraWord})` });
    frames.push({ id: 'inside', focus: `tag-${tags.length - 1}`, caption: bi(`Внутри придаточного ${S.role === 'owner' || S.role === 'place' ? `${S.word} уже стоит на месте ${S.extraWord}, поэтому ${S.extraWord} не добавляют` : `${S.word} уже заменяет ${S.noun}, поэтому ${S.extraWord} не повторяют`}: ${q(`${S.noun} ${S.word} ${S.clause}`)}, а не ${q(S.insideWrong)}.`, `Inside the clause ${S.role === 'owner' || S.role === 'place' ? `${S.word} already takes the place of ${S.extraWord}, so ${S.extraWord} is not added` : `${S.word} already stands for ${S.noun}, so ${S.extraWord} is not repeated`}: “${S.noun} ${S.word} ${S.clause}”, not “${S.insideWrong}”.`), state: st('inside', withClause, only, [...tags]) });
    if (p.drop === 'off') {
      // The lesson on defining clauses comes before the one on leaving the word out, so its model ends here.
    } else if (S.role === 'object' && S.dropped) {
      tags.push({ id: 'drop', text: `(${S.word}) ${S.clause}` });
      frames.push({ id: 'drop', focus: `tag-${tags.length - 1}`, caption: bi(`В придаточном ${q(`${S.word} ${S.clause}`)} подлежащее George, а that — дополнение: Джордж сделал лампу. Когда относительное слово служит дополнением, его можно опустить, и в разговоре его чаще опускают: ${q(S.dropped)}`, `In “${S.word} ${S.clause}” the subject is George, and that is the object: George made the lamp. When the relative word is the object, you can leave it out, and in speech people usually do: “${S.dropped}”`), state: st('drop', S.dropped, only, [...tags]) });
    } else {
      const keep: Record<WhichRole, Bi> = {
        subject: bi(`В придаточном ${q(`${S.word} ${S.clause}`)} who — подлежащее: это он заведует складом. Подлежащее опустить нельзя, иначе фраза сломается: ${q('The colleague runs the warehouse is Marco')} не по-английски.`, `In “${S.word} ${S.clause}”, who is the subject: it stands for the colleague, and the colleague runs the warehouse. A subject cannot be left out, or the sentence breaks: “The colleague runs the warehouse is Marco” is not English.`),
        object: bi('', ''),
        place: bi(`Where означает «в котором», и без него фраза сломается. Можно сказать и иначе, с предлогом в конце: ${q('the café we have lunch in')}, но не ${q('the café we have lunch')}.`, `Where means “in which”, and without it the sentence breaks. You can say it another way, with the preposition at the end: “the café we have lunch in”, but not “the café we have lunch”.`),
        owner: bi(`Whose не опускают никогда, и за ним сразу идёт то, что принадлежит: whose dog, а не whose her dog.`, `Whose is never left out, and the thing that belongs comes straight after it: whose dog, not whose her dog.`),
      };
      tags.push({ id: 'keep', text: `${S.word}: ${t(bi('не опускается', 'stays'))}` });
      frames.push({ id: 'keep', focus: `tag-${tags.length - 1}`, caption: keep[S.role], state: st('keep', withClause, only, [...tags]) });
    }
    const final = S.defining;
    const dropped = p.drop === 'off' ? undefined : S.dropped;
    frames.push({ id: 'done', focus: 'stamp', caption: bi(`Получилось определяющее придаточное (defining relative clause): ${q(final)}${dropped ? ` Без that: ${q(dropped)}` : ''}`, `This is a defining relative clause: “${final}”${dropped ? ` Without that: “${dropped}”` : ''}`), state: st('done', final, only, [...tags]) });
    return frames;
  }

  // Non-defining: the listener already knows who or what by its name.
  const tags: Tag[] = [];
  frames.push({ id: 'name', focus: `cand-${S.target}`, caption: bi(`Ситуация такая: ${S.ru}. Но теперь вы сразу называете ${q(S.name)}, и слушатель уже знает, о ком или о чём речь, поэтому ${S.others} гаснут сразу. Придаточному здесь не из чего выбирать.`, `The situation: ${S.en}. But now you say “${S.name}” at once, so your listener already knows which one you mean, and the other two fade straight away. There is nobody left for a clause to choose.`), state: st('name', `${S.name}…`, only, []) });
  tags.push({ id: 'word', text: `, ${S.nonWord} … ,` });
  if (broken.has('comma-that')) {
    frames.push({ id: 'b-comma-that', focus: 'sentence', caption: bi(`По-русски перед «который» всегда ставят запятую, и после запятой хочется написать that: ${q(S.commaThat)} Но после запятой that не ставят: придаточное между запятыми начинается с who, which, whose или where.`, `Some learners put that after the comma: “${S.commaThat}” But a clause between commas never starts with that: it takes who, which, whose or where.`), state: st('done', S.commaThat, only, [...tags], { broken: true }), stop: { tool: S.commaThat, note: bi(`Верно: ${S.nondefining}`, `Right: ${S.nondefining}`) } });
    return frames;
  }
  const withComma = `${S.name}, ${S.nonWord} ${S.nonClause}, …`;
  frames.push({ id: 'word', focus: 'tag-0', caption: bi(`Придаточное добавляет сведения о том, что уже названо (${q(S.name)}), и стоит между запятыми. Начинается оно с ${S.nonWord}: после запятой ставят who, which, whose или where, но никогда that, и опустить это слово нельзя.`, `The clause adds information about the one already named (“${S.name}”) and goes between commas. It starts with ${S.nonWord}: after a comma English uses who, which, whose or where, never that, and the word cannot be left out.`), state: st('word', withComma, only, [...tags]) });
  tags.push({ id: 'note', text: `+ ${S.nonClause}` });
  frames.push({ id: 'note', focus: 'note', caption: bi(`Посмотрите на группу: в ней ничего не изменилось, потому что придаточное никого не выбирает, а только прикрепляет записку к тому, что уже названо. Без него фраза всё равно понятна: ${q(S.nondefining.replace(`, ${S.nonWord} ${S.nonClause},`, ''))} Такое придаточное называют неопределяющим (non-defining clause), и в речи его отделяют короткими паузами на месте запятых.`, `Look at the group: nothing changes in it, because the clause chooses nobody; it only pins a note to the one already named. Without it the sentence still works: “${S.nondefining.replace(`, ${S.nonWord} ${S.nonClause},`, '')}” This is a non-defining clause, and in speech you hear a short pause at each comma.`), state: st('note', withComma, only, [...tags], { note: `${S.nonWord} ${S.nonClause}` }) });
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Получилось неопределяющее придаточное (non-defining relative clause): ${q(S.nondefining)}`, `This is a non-defining relative clause: “${S.nondefining}”`), state: st('done', S.nondefining, only, [...tags], { note: `${S.nonWord} ${S.nonClause}` }) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'situation', label: bi('О ком или о чём речь', 'Who or what you talk about'), kind: 'choice', default: 'people', options: [
    { id: 'people', label: bi('коллеги в офисе (who)', 'colleagues in the office (who)') },
    { id: 'things', label: bi('лампы на полке (that, which)', 'lamps on a shelf (that, which)') },
    { id: 'places', label: bi('кафе рядом с работой (where)', 'cafés near work (where)') },
    { id: 'whose', label: bi('соседи по дому (whose)', 'neighbours in the building (whose)') },
  ] },
  { id: 'kind', label: bi('Что уже знает слушатель', 'What your listener knows'), kind: 'choice', default: 'defining', options: [
    { id: 'defining', label: bi('не знает, о ком речь: придаточное выбирает', 'does not know which one: the clause chooses') },
    { id: 'nondefining', label: bi('уже знает, вы назвали имя: придаточное добавляет', 'knows which one (you said the name): the clause adds') },
  ] },
];

const asks: Ask[] = [
  {
    id: 'word-who',
    prompt: bi('Какое слово присоединит придаточное «… runs the warehouse» к the colleague?', 'Which word joins the clause “… runs the warehouse” to the colleague?'),
    options: [
      { id: 'which', text: bi('which', 'which') },
      { id: 'what', text: bi('what', 'what') },
      { id: 'who', text: bi('who', 'who') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'word' && String(p.situation ?? 'people') === 'people' && (p.kind ?? 'defining') === 'defining',
    resolve: () => 'who',
    why: bi('Colleague — человек, поэтому придаточное начинается с who (или that). Which говорят о предметах, а what после существительного не ставят.', 'A colleague is a person, so the clause starts with who (or that). Which is for things, and what never follows a noun.'),
  },
  {
    id: 'drop-object',
    prompt: bi('Во фразе «The lamp that George made is the blue one» подлежащее придаточного — George. Можно ли опустить that?', 'In “The lamp that George made is the blue one”, the subject of the clause is George. Can you leave out that?'),
    options: [
      { id: 'no', text: bi('нет', 'no') },
      { id: 'which', text: bi('только если заменить на which', 'only if it changes to which') },
      { id: 'yes', text: bi('да', 'yes') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'drop' && String(p.situation ?? 'people') === 'things',
    resolve: () => 'yes',
    why: bi('That здесь дополнение: Джордж сделал лампу. Относительное слово-дополнение в определяющем придаточном можно опустить, а подлежащее нельзя.', 'That is the object here: George made the lamp. In a defining clause the relative word can be left out when it is the object, not when it is the subject.'),
  },
  {
    id: 'keep-subject',
    prompt: bi('Во фразе «The colleague who runs the warehouse is Marco» можно ли опустить who?', 'In “The colleague who runs the warehouse is Marco”, can you leave out who?'),
    options: [
      { id: 'yes', text: bi('да', 'yes') },
      { id: 'which', text: bi('нет, но его нужно заменить на which', 'no, but it must change to which') },
      { id: 'no', text: bi('нет', 'no') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'keep' && String(p.situation ?? 'people') === 'people' && (p.kind ?? 'defining') === 'defining',
    resolve: () => 'no',
    why: bi('Who здесь подлежащее: это он заведует складом, и без who у runs нет подлежащего. Подлежащее придаточного не опускают, а which о людях не говорят.', 'Who is the subject here: it stands for the colleague, who runs the warehouse, and without who the verb runs has no subject. The subject of a clause is not left out, and which is not used for people.'),
  },
  {
    id: 'note-filters',
    prompt: bi('Вы уже назвали имя, а потом добавили придаточное между запятыми. Изменит ли оно, о ком или о чём речь?', 'You have said the name, then added a clause between commas. Does the clause change which one you mean?'),
    options: [
      { id: 'yes', text: bi('да, оно выберет одного из трёх', 'yes, it picks one of the three') },
      { id: 'no', text: bi('нет', 'no') },
      { id: 'more', text: bi('да, снова подсветятся все три', 'yes, all three light up again') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'note' && p.kind === 'nondefining',
    resolve: () => 'no',
    why: bi('Имя уже сказало, о ком речь, поэтому придаточное между запятыми никого не выбирает, а только добавляет сведения о том, кто уже назван.', 'The name already said which one, so a clause between commas chooses nobody; it only adds information about the one already named.'),
  },
];

const cards: Scene<WState>['cards'] = {
  group: { title: bi('Что видит слушатель', 'What your listener sees'), what: bi('Три человека, предмета или места, о которых может идти речь. Подсвечены те, о ком слушатель ещё может подумать; погасшие он уже исключил.', 'Three people, things or places you might mean. The lit ones are those your listener can still think of; the faded ones are ruled out.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «О ком или о чём речь».', 'The “Who or what you talk about” switch.') },
  cand: { title: bi('Один из трёх', 'One of the three'), what: bi('Под именем написано, чем он отличается от других. Придаточное, которое говорит именно это, оставит подсвеченным только его.', 'Under the name is what makes this one different. A clause that says it leaves only this one lit.'), whoLabel: bi('Когда гаснет', 'When it fades'), who: bi('Когда фраза уже исключила его: определяющее придаточное говорит о другом или вы назвали другое имя.', 'When the sentence has ruled it out: a defining clause says something else, or you said another name.') },
  sentence: { title: bi('Ваша фраза', 'Your sentence'), what: bi('Фраза, которую вы говорите слушателю. На каждом шаге к ней добавляется одна часть, а плашки под ней называют, что добавилось.', 'The sentence you say to your listener. At each step one part is added, and the tags below it name what was added.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Оба переключателя над схемой.', 'Both switches above the diagram.') },
  word: { title: bi('Относительное слово', 'The relative word'), what: bi('Who говорят о людях, which о предметах и животных, that о тех и других в определяющем придаточном, where о местах, whose о том, что кому-то принадлежит.', 'Who is for people, which for things and animals, that for both in a defining clause, where for places, whose for what belongs to someone.'), whoLabel: bi('Что важно', 'What matters'), who: bi('Внутри придаточного это слово уже заменяет существительное, поэтому he, it или there существительное не повторяют.', 'Inside the clause the word already stands for the noun, so no he, it or there repeats the noun.') },
  clause: { title: bi('Определяющее придаточное', 'A defining clause'), what: bi('Придаточное без запятых говорит, какой именно, и исключает остальных. Без него фраза теряет смысл: непонятно, о ком речь.', 'A clause without commas says which one and rules out the others. Without it the sentence loses its meaning: nobody knows which one.'), whoLabel: bi('Пример', 'Example'), who: bi('The colleague who runs the warehouse is Marco.', 'The colleague who runs the warehouse is Marco.') },
  inside: { title: bi('Без повторного местоимения', 'No repeated pronoun'), what: bi('Внутри придаточного не повторяют he, she, it, them или there: the lamp that George made, а не that George made it.', 'Inside the clause he, she, it, them or there is not repeated: the lamp that George made, not that George made it.'), whoLabel: bi('Почему', 'Why'), who: bi('Относительное слово уже занимает это место в придаточном.', 'The relative word already takes that place in the clause.') },
  drop: { title: bi('Слово можно опустить', 'The word can go'), what: bi('Если относительное слово — дополнение и за ним стоит подлежащее, его можно опустить: the lamp (that) George made, the form (that) you need.', 'When the relative word is the object and a subject follows it, it can be left out: the lamp (that) George made, the form (that) you need.'), whoLabel: bi('Когда нельзя', 'When it cannot go'), who: bi('Когда оно подлежащее (who runs) и в придаточном между запятыми.', 'When it is the subject (who runs), and in a clause between commas.') },
  keep: { title: bi('Слово остаётся', 'The word stays'), what: bi('Подлежащее придаточного (who runs), where и whose не опускают.', 'The subject of the clause (who runs), where and whose are not left out.'), whoLabel: bi('Почему', 'Why'), who: bi('Без них фраза ломается: у глагола нет подлежащего или пропадает смысл «в котором», «чей».', 'Without them the sentence breaks: the verb has no subject, or the meaning “in which” or “whose” is lost.') },
  note: { title: bi('Записка между запятыми', 'A note between commas'), what: bi('Неопределяющее придаточное прикрепляет сведения к тому, кто уже назван. Оно стоит между запятыми, начинается с who, which, whose или where, но не с that, и в речи его отделяют паузами.', 'A non-defining clause pins information to someone already named. It goes between commas, starts with who, which, whose or where but not that, and in speech it has a pause at each comma.'), whoLabel: bi('Что важно', 'What matters'), who: bi('Его можно убрать, и фраза останется понятной.', 'You can take it out, and the sentence still makes sense.') },
  stamp: { title: bi('Вид придаточного', 'The kind of clause'), what: bi('Определяющее придаточное говорит, какой именно, и стоит без запятых. Неопределяющее добавляет сведения о том, что уже названо, и стоит между запятыми.', 'A defining clause says which one and has no commas. A non-defining clause adds information about the one already named and goes between commas.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «Что уже знает слушатель».', 'The “What your listener knows” switch.') },
};

export const whichScene: Scene<WState> = {
  id: 'en-b1.x.which',
  title: bi('Какой именно: как придаточное выбирает одного из трёх', 'Which one: how a relative clause picks one of three'),
  summary: bi('Слева три человека, предмета или места, которые видит слушатель; подсвечены те, о ком он ещё может подумать, а погасшие он уже исключил. Справа ваша фраза: на каждом шаге в неё добавляется одна часть, и подсвеченная плашка под фразой называет, что добавилось. Определяющее придаточное гасит тех, о ком речь не идёт, а придаточное между запятыми прикрепляет записку к тому, что уже названо. Красная фраза отмечает ошибку.', 'On the left are three people, things or places your listener sees; the lit ones are those the listener can still think of, and the faded ones are ruled out. On the right is your sentence: at each step one part is added, and the highlighted tag under it names what was added. A defining clause makes the others fade, and a clause between commas pins a note to the one already named. A red sentence marks a mistake.'),
  knobs,
  breaks: [
    { id: 'extra', label: bi('Повторить местоимение в придаточном (who he runs, that George made it)', 'Repeat a pronoun inside the clause (who he runs, that George made it)'), when: (p) => (p.kind ?? 'defining') === 'defining' },
    { id: 'which-person', label: bi('Сказать which о человеке', 'Use which for a person'), when: (p) => (p.kind ?? 'defining') === 'defining' && (p.situation ?? 'people') === 'people' },
    { id: 'whos', label: bi('Написать who’s вместо whose', 'Write who’s for whose'), when: (p) => (p.kind ?? 'defining') === 'defining' && p.situation === 'whose' },
    { id: 'comma-that', label: bi('Поставить that после запятой', 'Put that after the comma'), when: (p) => p.kind === 'nondefining' && p.situation !== 'whose' },
  ],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  doneFor: (frames) => {
    const at = frames.findIndex((x) => x.stop);
    return at < 0 ? null : { ok: false, text: bi(`Это фраза с частой ошибкой: что в ней не так, объясняет шаг ${at + 1}. Снимите галочку ошибки, чтобы увидеть верную фразу.`, `This is the sentence with a common mistake: step ${at + 1} explains what is wrong with it. Untick the mistake to see the right sentence.`) };
  },
  // A new situation or a new listener is a new story: it is shown from the first step, with its own questions.
  jump: (c) => (c.kind === 'param' ? 0 : undefined),
  size: (narrow) => (narrow ? { w: 390, h: 560 } : { w: 800, h: 340 }),
  run: runWhich,
  objects(f, v) {
    const st = f.state;
    const S = WHICH[st.sit];
    const out: Obj[] = [];
    const W = v.narrow ? 390 : 800;
    const groupBox = v.narrow ? { x: 10, y: 52, w: 370, h: 214 } : { x: 20, y: 56, w: 330, h: 236 };
    out.push({ key: 'group', kind: 'box', ...groupBox, label: t(bi('слушатель видит: ', 'your listener sees: ')) + t(S.group), card: 'group', props: { fam: 'neutral' } });
    S.candidates.forEach((c, i) => {
      const y = groupBox.y + 40 + i * (v.narrow ? 56 : 64);
      out.push({ key: `cand-${i}`, kind: 'box', x: groupBox.x + 12, y, w: groupBox.w - 24, h: v.narrow ? 48 : 54, label: c.name, sub: c.fact, state: st.lit[i] ? undefined : 'off', card: 'cand', props: { fam: st.lit[i] && st.lit.filter(Boolean).length === 1 ? 'store' : 'flow' } });
    });
    if (st.note) {
      const c = out.find((o) => o.key === `cand-${S.target}`)!;
      // The whole clause, on two lines when it is long: a note cut in the middle of a word says nothing.
      const nw = v.narrow ? 196 : 190;
      out.push({ key: 'note', kind: 'chip', x: (c.x ?? 0) + (c.w ?? 0) - nw + 6, y: (c.y ?? 0) - 18, w: nw, h: 38, label: wrapText(`, ${st.note},`, 26).join('\n'), card: 'note', props: { fam: 'store' } });
    }
    const right = v.narrow ? { x: 10, y: 278, w: 370 } : { x: 370, y: 56, w: 410 };
    out.push({ key: 'sentence', kind: 'chip', x: right.x, y: right.y, w: right.w, h: v.narrow ? 58 : 64, label: wrapText(st.text, v.narrow ? 44 : 50).join('\n'), state: st.broken ? 'err' : st.stage === 'noun' || st.stage === 'name' ? 'warn' : undefined, card: 'sentence', props: { fam: 'flow' } });
    st.tags.forEach((g, i) => {
      out.push({ key: `tag-${i}`, kind: 'chip', x: right.x, y: right.y + (v.narrow ? 70 : 78) + i * 34, w: right.w, h: 28, label: g.text, card: g.id === 'drop' ? 'drop' : g.id === 'keep' ? 'keep' : g.id === 'inside' ? 'inside' : g.id === 'clause' ? 'clause' : g.id === 'note' ? 'note' : 'word', props: { fam: g.id === 'drop' ? 'neutral' : 'store' } });
    });
    if (st.stage === 'done') {
      const name = st.broken ? t(bi('ОШИБКА В ПРИДАТОЧНОМ', 'A MISTAKE')) : st.kind === 'defining' ? 'DEFINING CLAUSE' : 'NON-DEFINING CLAUSE';
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 8, w: v.narrow ? 260 : 300, h: 34, label: name, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'sentence' });
      if (!st.broken) out.push({ key: 'form', kind: 'text', card: 'stamp', x: 20, y: v.narrow ? 514 : 312, w: W - 40, label: st.kind === 'defining' ? 'noun + who / which / that / where / whose + clause (no commas)' : 'name, + who / which / whose / where + clause, (never that)', state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 38 : 100 } });
    }
    return out;
  },
};

export const whichExplainer: ExplainerReg = {
  id: whichScene.id,
  title: whichScene.title,
  block: 'en-b1',
  summary: whichScene.summary,
  mount: (el, ctx) => mountScene(whichScene, el, ctx),
};
