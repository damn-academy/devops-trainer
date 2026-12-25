// en-b1.x.minds — two heads and the article between them, a living model of
// the English article for learners whose language has none. On the left is
// you, the speaker, with a thought bubble of what you are talking about; on
// the right is your listener, with a thought bubble of what they already
// know. Between them the noun passes three questions, each one a gate that
// lights up in turn:
//   is it a name? → no article (Leo, London);
//   does the listener know which one? → the (mentioned before, the only one
//     in the situation, or the words after it say which);
//   is it one countable thing? → a or an; otherwise, a plural or an
//     uncountable noun → no article.
// When you say a or an, a copy of the thing flies into the listener's head,
// so the next time the same question answers "yes" and the noun takes the.
// For places (school, bed) one more gate comes first: are you there for what
// the place is for? Then there is no article at all.
// "A common mistake" plays the slips of Russian speakers: no article at all,
// the for something the listener has never heard of (the listener asks
// "Which one?"), a before an uncountable noun, the with things in general,
// and the in "go to bed".

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type MindCase = 'first' | 'only' | 'which' | 'general' | 'stuff' | 'place';
export type MindSetting = 'work' | 'home';
export type Gate = 'purpose' | 'name' | 'known' | 'one';
export type Article = 'a' | 'an' | 'the' | 'zero';

/** One example of a case: the thing in the speaker's head, the sentence, and the follow-up that shows the contrast. */
interface Example {
  /** The scene in one line: where you are and who you talk to. */
  scene: Bi;
  /** The thing as a card in the speaker's head. */
  thing: string;
  /** The noun itself, quoted as a word in the captions. */
  noun: string;
  /** The thing in the listener's head when the listener knows it from the start (only, which). */
  shared?: string;
  /** The words after the noun that say which (which). */
  which?: string;
  /** The sentence the case builds, with its article. */
  says: string;
  article: Article;
  /** The second sentence: the same thing mentioned again, or the contrast. */
  then?: string;
  thenArticle?: Article;
  /** The slips: no article, the for something new, a before uncountable, the in general, the in a set phrase. */
  drop?: string;
  theNew?: string;
  aStuff?: string;
  theGeneral?: string;
  thePlace?: string;
  /** What the listener asks when the sentence goes wrong ("Which dog?"). */
  huh?: string;
}

export const MINDS: Record<MindCase, Record<MindSetting, Example>> = {
  first: {
    work: { scene: bi('Вы рассказываете коллеге, что в офисе появился новый принтер.', 'You tell a colleague that the office has a new printer.'), thing: 'a new printer', noun: 'printer', says: 'We’ve got a new printer.', article: 'a', then: 'The printer is next to the kitchen.', thenArticle: 'the', drop: 'We’ve got new printer.', theNew: 'We’ve got the new printer.', huh: 'Which printer?' },
    home: { scene: bi('Вы рассказываете другу, что видели в парке собаку.', 'You tell a friend about a dog you saw in the park.'), thing: 'a dog in the park', noun: 'dog', says: 'I saw a dog in the park.', article: 'a', then: 'The dog was huge.', thenArticle: 'the', drop: 'I saw dog in the park.', theNew: 'I saw the dog in the park.', huh: 'Which dog?' },
  },
  only: {
    work: { scene: bi('Вы первый день в новом офисе и спрашиваете коллегу, где кухня. Кухня в офисе одна, и оба вы это знаете.', 'It is your first day in a new office, and you ask a colleague where the kitchen is. The office has one kitchen, and you both know it.'), thing: 'the kitchen', noun: 'kitchen', shared: 'the office kitchen', says: 'Where is the kitchen?', article: 'the', drop: 'Where is kitchen?' },
    home: { scene: bi('Вы спрашиваете соседку по квартире про молоко. Холодильник в квартире один.', 'You ask your flatmate about the milk. There is one fridge in the flat.'), thing: 'the fridge', noun: 'fridge', shared: 'our fridge', says: 'Is there any milk in the fridge?', article: 'the', drop: 'Is there any milk in fridge?' },
  },
  which: {
    work: { scene: bi('Вы показываете новой коллеге, кто есть кто в офисе.', 'You show a new colleague who is who in the office.'), thing: 'a colleague', noun: 'colleague', which: 'who sits by the window', says: 'Sam is the colleague who sits by the window.', article: 'the', drop: 'Sam is colleague who sits by the window.' },
    home: { scene: bi('Клэр рассказывает подруге о больнице, где лежал Лео.', 'Clare tells a friend about the hospital where Leo stayed.'), thing: 'a nurse', noun: 'nurse', which: 'who looked after Leo', says: 'She was the nurse who looked after Leo.', article: 'the', drop: 'She was nurse who looked after Leo.' },
  },
  general: {
    work: { scene: bi('Вы обсуждаете с коллегой, чем угостить клиентов на встрече.', 'You and a colleague decide what food to order for a meeting with clients.'), thing: 'clients (all of them)', noun: 'clients', says: 'Clients always like sandwiches.', article: 'zero', then: 'The clients who came on Tuesday loved them.', thenArticle: 'the', theGeneral: 'The clients always like sandwiches.', huh: 'Which clients?' },
    home: { scene: bi('Клэр думает о том, как Лео радуется гипсу на руке.', 'Clare thinks about how happy Leo is with the cast on his arm.'), thing: 'life (in general)', noun: 'life', says: 'Life is strange like that.', article: 'zero', then: 'The life of a child is full of surprises.', thenArticle: 'the', theGeneral: 'The life is strange like that.', huh: 'Whose life?' },
  },
  stuff: {
    work: { scene: bi('Вы просите опытного коллегу помочь с новой программой.', 'You ask an experienced colleague for help with new software.'), thing: 'advice', noun: 'advice', says: 'I need advice about the new software.', article: 'zero', then: 'Thanks, the advice was really useful.', thenArticle: 'the', aStuff: 'I need an advice about the new software.' },
    home: { scene: bi('Вы пишете соседке по квартире, что купить по дороге домой.', 'You text your flatmate what to buy on the way home.'), thing: 'bread', noun: 'bread', says: 'Can you buy bread on your way home?', article: 'zero', then: 'The bread was still warm!', thenArticle: 'the', aStuff: 'Can you buy a bread on your way home?' },
  },
  place: {
    work: { scene: bi('Клэр рассказывает коллеге о своём утре: дочь в школе, а сама Клэр ходила в школу сына за учебниками.', 'Clare tells a colleague about her morning: her daughter is at school, and Clare went to her son’s school to collect his books.'), thing: 'school', noun: 'school', says: 'Mia goes to school by bus.', article: 'zero', then: 'Clare went to the school to collect Leo’s books.', thenArticle: 'the', thePlace: 'Mia goes to the school by bus.', huh: 'Is she going there to study?' },
    home: { scene: bi('Клэр рассказывает, как Лео провёл вечер дома после больницы.', 'Clare tells how Leo spent the evening at home after hospital.'), thing: 'bed', noun: 'bed', says: 'Leo went to bed at eight.', article: 'zero', then: 'His comic was on the bed.', thenArticle: 'the', thePlace: 'Leo went to the bed at eight.', huh: 'Did he go and stand next to it?' },
  },
};

/** The final sentence of a run without a mistake: the contrast sentence when the case has one, else the sentence itself. */
export function mindsSentence(c: MindCase, s: MindSetting): string {
  const ex = MINDS[c][s];
  return ex.then ?? ex.says;
}

/** The article that a sentence's key noun takes, as a word to show on the stamp. */
const articleWord = (a: Article) => (a === 'zero' ? t(bi('без артикля', 'no article')) : a);

export interface MState {
  c: MindCase;
  s: MindSetting;
  stage: 'intro' | 'gate' | 'said' | 'then' | 'done';
  /** The gate lit now, and its answer. */
  gate?: Gate;
  yes?: boolean;
  /** The things in the listener's head. */
  heard: string[];
  /** The sentence under the heads. */
  text: string;
  article?: Article;
  broken?: boolean;
  /** What the listener asks back when the article misleads them. */
  huh?: string;
}

const q = (s: string) => `«${s}»`;

/** The gates a case goes through, in order. */
export function gatesOf(c: MindCase): Gate[] {
  return c === 'place' ? ['purpose', 'name', 'known', 'one'] : ['name', 'known', 'one'];
}

/** The question each gate asks, as the chip on the drawing (English, like the language it is about). */
export const GATE_TEXT: Record<Gate, Bi> = {
  purpose: bi('Вы там ради того, для чего это место существует? → без артикля', 'There for what the place is for? → no article'),
  name: bi('Это имя или название? → обычно без артикля', 'Is it a name? → usually no article'),
  known: bi('Слушатель знает, о каком предмете речь? → the', 'Does the listener know which one? → the'),
  one: bi('Это один предмет, который можно посчитать? → a / an', 'Is it one thing you can count? → a / an'),
};

export function runMinds(p: Params, broken: Set<string>): Frame<MState>[] {
  const c = String(p.case ?? 'first') as MindCase;
  const s = String(p.setting ?? 'work') as MindSetting;
  const ex = MINDS[c][s];
  const st = (stage: MState['stage'], heard: string[], text: string, extra: Partial<MState> = {}): MState => ({ c, s, stage, heard, text, ...extra });
  const frames: Frame<MState>[] = [];
  const shared = ex.shared ? [ex.shared] : [];
  frames.push({ id: 'intro', focus: 'speaker', caption: bi(`${ex.scene.ru} В голове у вас то, что по-английски называется ${q(ex.noun)}, и вам нужно решить, какое слово поставить перед этим существительным. В голове у слушателя ${shared.length ? `уже есть ${q(ex.shared!)}: это видно из ситуации` : 'этого пока нет'}. Сейчас существительное пройдёт через вопросы посередине.`, `${ex.scene.en} You have “${ex.noun}” in mind, and you need to choose the word before this noun. Your listener’s head ${shared.length ? `already holds “${ex.shared}”: the situation shows it` : 'does not hold it yet'}. Now the noun goes through the questions in the middle.`), state: st('intro', shared, '?') });

  const gate = (g: Gate, yes: boolean, caption: Bi, heard: string[], extra: Partial<MState> = {}) => frames.push({ id: `gate-${g}`, focus: `gate-${g}`, caption, state: st('gate', heard, '?', { gate: g, yes, ...extra }) });
  const stop = (id: string, text: string, caption: Bi, right: string, extra: Partial<MState> = {}) => {
    frames.push({ id, focus: 'sentence', caption, state: st('done', extra.heard ?? shared, text, { broken: true, ...extra }), stop: { tool: text, note: bi(`Верно: ${q(right)}`, `Right: “${right}”`) } });
  };

  if (c === 'place') {
    gate('purpose', true, bi(`Первый вопрос для мест: вы там ради того, для чего это место существует? Да: ${s === 'work' ? 'Мия ездит в школу учиться, как ученица' : 'Лео ложится в кровать спать'}. Тогда артикль не нужен, и остальные вопросы не задаются.`, `The first question for places: are you there for what the place is for? Yes: ${s === 'work' ? 'Mia goes to school to learn, as a pupil' : 'Leo goes to bed to sleep'}. Then there is no article, and the other questions are not asked.`), shared);
    if (broken.has('the-place')) {
      stop('b-the-place', ex.thePlace!, bi(`Хочется поставить the по привычке: ${q(ex.thePlace!)} Но с the слушатель слышит само здание или предмет, а не его назначение, и переспрашивает: ${q(ex.huh!)} Когда место используют по назначению, артикль не ставят.`, `It is tempting to add the out of habit: “${ex.thePlace}” But with the the listener hears the building or the thing itself, not what it is for, and asks: “${ex.huh}” When you use a place for what it is for, there is no article.`), ex.says, { huh: ex.huh, article: 'the' });
      return frames;
    }
    frames.push({ id: 'said', focus: 'sentence', caption: bi(`Предложение готово: ${q(ex.says)} Перед ${ex.thing} нет ни a, ни the, потому что речь о назначении места, а не о здании или предмете.`, `The sentence is ready: “${ex.says}” There is no a and no the before ${ex.thing}, because it is about what the place is for, not the building or the thing.`), state: st('said', shared, ex.says, { article: 'zero' }) });
    gate('purpose', false, bi(`Теперь другая фраза: ${q(ex.then!)} Здесь ${s === 'work' ? 'Клэр идёт в школу не учиться, а за учебниками' : 'речь о самой кровати как о предмете, а не о сне'}. Ответ на первый вопрос «нет», и существительное идёт к обычным вопросам.`, `Now another sentence: “${ex.then}” Here ${s === 'work' ? 'Clare goes to the school not to learn but to collect books' : 'it is about the bed itself as a thing, not about sleep'}. The answer to the first question is no, so the noun goes on to the usual questions.`), shared);
    const known = [s === 'work' ? 'Leo’s school' : 'Leo’s bed'];
    gate('known', true, bi(`Слушатель знает, о каком предмете речь? Да: ${s === 'work' ? 'слушатель понимает, что речь о школе, где учится сын Клэр' : 'речь о кровати Лео, в которую он только что лёг'}. Это знание появилось в облачке слушателя, поэтому нужен the.`, `Does the listener know which one? Yes: ${s === 'work' ? 'the listener understands it is the school where Clare’s son studies' : 'it is Leo’s bed, the one he has just gone to'}. It is now in the listener’s bubble, so the.`), known);
    frames.push({ id: 'then', focus: 'sentence', caption: bi(`Вторая фраза готова: ${q(ex.then!)} Одно и то же слово получает артикль или остаётся без него в зависимости от того, говорят ли о назначении места или о самом здании и предмете.`, `The second sentence is ready: “${ex.then}” The same word takes an article or none, depending on whether you mean what the place is for or the building or thing itself.`), state: st('then', known, ex.then!, { article: 'the' }) });
    frames.push({ id: 'done', focus: 'stamp', caption: bi(`Итог: когда место служит тому, для чего оно существует, перед ${ex.noun} артикль не ставят, а когда речь о самом здании или предмете, ставят the.`, `In short: ${ex.thing} for what it is for takes no article; ${ex.thing} as a building or a thing takes the.`), state: st('done', known, ex.then!, { article: 'the' }) });
    return frames;
  }

  gate('name', false, bi(`Первый вопрос: это имя или название, как Leo или London? Нет, ${q(ex.noun)} — обычное существительное, поэтому оно идёт к следующему вопросу.`, `The first question: is it a name, like Leo or London? No: “${ex.noun}” is an ordinary noun, so it goes on to the next question.`), shared);

  if (c === 'only' || c === 'which') {
    const why = c === 'only'
      ? bi(`Да: ${s === 'work' ? 'кухня в офисе одна' : 'холодильник в квартире один'}, и слушатель это знает, поэтому понимает, о ${s === 'work' ? 'какой' : 'каком'} речь, хотя вы о ${s === 'work' ? 'ней' : 'нём'} ещё не говорили.`, `Yes: there is only one ${ex.noun} here, and the listener knows it, so they know which one you mean, though you have not mentioned it.`)
      : bi(`Да, хотя раньше вы о нём не говорили: слова после существительного, ${q(ex.which!)}, сами говорят, о ком идёт речь.`, `Yes, though you have not mentioned it before: the words after the noun, “${ex.which}”, say which one you mean.`);
    const heard = c === 'which' ? [`${ex.thing.replace(/^a /, 'the ')} ${ex.which}`] : shared;
    gate('known', true, bi(`Второй вопрос: знает ли слушатель, ${c === 'which' ? 'о ком' : 'о каком предмете'} речь? ${why.ru} Поэтому нужен the.`, `The second question: does the listener know which one? ${why.en} So the.`), heard);
    if (broken.has('drop')) {
      stop('b-drop', ex.drop!, bi(`В русском языке артиклей нет, и существительное хочется сказать без артикля: ${q(ex.drop!)} Но исчисляемое существительное в единственном числе в английском не стоит без артикля: перед ним всегда a, an, the или слово вроде my, this, our.`, `Many learners whose language has no articles leave the article out: “${ex.drop}” But in English one countable noun never stands alone: it always has a, an, the or a word like my, this or our in front.`), ex.says, { heard });
      return frames;
    }
    frames.push({ id: 'said', focus: 'sentence', caption: bi(`Предложение готово: ${q(ex.says)}`, `The sentence is ready: “${ex.says}”`), state: st('said', heard, ex.says, { article: 'the' }) });
    frames.push({ id: 'done', focus: 'stamp', caption: bi(`Итог: слушатель знает, о каком предмете речь, поэтому нужен the. ${c === 'only' ? 'Это знание дала сама ситуация: такой предмет здесь один.' : 'Это знание дали слова после существительного.'}`, `In short: the listener knows which one, so the. ${c === 'only' ? 'The situation told them: there is only one here.' : 'The words after the noun told them.'}`), state: st('done', heard, ex.says, { article: 'the' }) });
    return frames;
  }

  // first, general, stuff: the listener does not know which one yet.
  const plain = ex.thing.replace(/^(a|an) /, '').replace(/ \(.*\)$/, '');
  gate('known', false, c === 'general'
    ? bi(`Второй вопрос: знает ли слушатель, о ком или о чём речь? ${s === 'home' ? 'Здесь вы говорите не о чьей-то определённой жизни, а о жизни вообще' : 'Здесь вы говорите не о каких-то определённых клиентах, а о клиентах вообще'}. Узнавать слушателю нечего, поэтому ответ «нет».`, `The second question: does the listener know which ones? ${s === 'home' ? 'You are not talking about one particular life but about life in general' : 'You are not talking about particular clients but about all of them, clients in general'}. There are no particular ones for the listener to pick out, so the answer is no.`)
    : bi(`Второй вопрос: знает ли слушатель, о каком предмете речь? Нет: в его голове пусто, вы говорите об этом впервые.`, `The second question: does the listener know which one? No: their head is empty, and you are mentioning it for the first time.`), []);
  if (broken.has('the-new') && c === 'first') {
    stop('b-the-new', ex.theNew!, bi(`Хочется поставить the, ведь вы-то знаете, о чём говорите: ${q(ex.theNew!)} Но the обещает слушателю, что он тоже знает, о каком предмете речь. Он ищет это в своей голове, ничего не находит и переспрашивает: ${q(ex.huh!)}`, `It is tempting to say the, because you know what you mean: “${ex.theNew}” But the promises the listener that they know which one too. They search their head, find nothing and ask: “${ex.huh}”`), ex.says, { heard: [], huh: ex.huh, article: 'the' });
    return frames;
  }
  if (broken.has('the-general') && c === 'general') {
    stop('b-the-general', ex.theGeneral!, bi(`Хочется подчеркнуть, о чём речь, и поставить the: ${q(ex.theGeneral!)} Но the указывает слушателю на что-то определённое, и он переспрашивает: ${q(ex.huh!)} О том, что верно вообще, говорят без артикля.`, `It is tempting to add the to show what you are talking about: “${ex.theGeneral}” But the points to particular ones, so the listener asks: “${ex.huh}” For what is true in general, use no article.`), ex.says, { heard: [], huh: ex.huh, article: 'the' });
    return frames;
  }
  const one = c === 'first';
  gate('one', one, one
    ? bi(`Третий вопрос: это один предмет, который можно посчитать? Да: ${s === 'work' ? 'принтер' : 'собака'} — один предмет, и его можно посчитать. Поэтому a, а перед гласным звуком an.`, `The third question: is it one thing you can count? Yes: it is one ${ex.noun}, and you can count it. So a, or an before a vowel sound.`)
    : c === 'general'
      ? bi(`Третий вопрос: это один предмет, который можно посчитать? Нет: ${s === 'home' ? 'life здесь неисчисляемое, как жизнь вообще' : 'clients стоит во множественном числе'}. Значит, артикль не нужен.`, `The third question: is it one thing you can count? No: ${s === 'home' ? 'life here is uncountable, life in general' : 'clients is plural'}. So there is no article.`)
      : bi(`Третий вопрос: это один предмет, который можно посчитать? Нет: ${plain} — неисчисляемое существительное, и a перед ним не ставят; если нужно посчитать, говорят ${s === 'work' ? 'a piece of advice' : 'a loaf of bread'}. Значит, артикля нет.`, `The third question: is it one thing you can count? No: ${plain} is uncountable, so it never takes a; to count it, say ${s === 'work' ? 'a piece of advice' : 'a loaf of bread'}. So there is no article.`), []);
  if (broken.has('drop') && c === 'first') {
    stop('b-drop', ex.drop!, bi(`В русском языке артиклей нет, и существительное хочется сказать без артикля: ${q(ex.drop!)} Но исчисляемое существительное в единственном числе в английском не стоит без артикля. Слушатель поймёт фразу, но она прозвучит неряшливо, и он не услышит сигнала, который даёт a: «это для тебя новое».`, `Many learners whose language has no articles leave the article out: “${ex.drop}” But in English one countable noun never stands alone. The listener will understand, but the sentence sounds careless, and it loses the signal that a gives: “this is new for you”.`), ex.says, { heard: [] });
    return frames;
  }
  if (broken.has('a-stuff') && c === 'stuff') {
    stop('b-a-stuff', ex.aStuff!, bi(`По-русски «совет» и «хлеб» можно посчитать, и хочется поставить a: ${q(ex.aStuff!)} Но в английском ${plain} неисчисляемое, и a перед ним не ставят. Если нужно посчитать, говорят ${s === 'work' ? 'a piece of advice' : 'a loaf of bread'}.`, `It is tempting to add a: “${ex.aStuff}” But ${plain} is uncountable in English, so it never takes a. To count it, say ${s === 'work' ? 'a piece of advice' : 'a loaf of bread'}.`), ex.says, { heard: [] });
    return frames;
  }
  const heard1 = [one ? ex.thing.replace(/^(a|an) /, 'the ') : ''].filter(Boolean);
  frames.push({ id: 'said', focus: 'sentence', caption: one
    ? bi(`Предложение готово: ${q(ex.says)} Как только вы его сказали, копия предмета перелетает в голову слушателя: теперь он знает, о чём речь.`, `The sentence is ready: “${ex.says}” As soon as you say it, a copy of the thing flies into the listener’s head: now they know what you mean.`)
    : c === 'general'
      ? bi(`Предложение готово: ${q(ex.says)} Это мысль обо всех сразу, поэтому в голове слушателя не появляется ничего определённого.`, `The sentence is ready: “${ex.says}” It is about all of them at once, so nothing particular appears in the listener’s head.`)
      : bi(`Предложение готово: ${q(ex.says)} ${s === 'work' ? 'Вы просите какой-нибудь совет, а не определённый' : 'Вы просите купить какой-нибудь хлеб, а не определённый'}, поэтому в голове слушателя пока ничего определённого не появляется.`, `The sentence is ready: “${ex.says}” You ask for ${s === 'work' ? 'some advice, not a particular piece of it' : 'some bread, not a particular loaf'}, so nothing particular appears in the listener’s head yet.`),
  state: st('said', heard1, ex.says, { article: ex.article }) });
  if (ex.then) {
    // A short name of the particular ones, so that it fits one card on a phone too.
    const heard2 = c === 'general' ? [s === 'work' ? 'the clients from Tuesday' : 'the life of a child'] : c === 'stuff' ? [s === 'work' ? 'the advice you got' : 'the bread she bought'] : heard1;
    frames.push({ id: 'then', focus: 'sentence', caption: c === 'general'
      ? bi(`А теперь о чём-то определённом: ${q(ex.then)} Слова после существительного уточняют, о ком или о чём речь, слушатель это понимает, и поэтому нужен the.`, `Now about particular ones: “${ex.then}” The words after the noun say which, the listener knows it, so the.`)
      : c === 'stuff'
        ? bi(`${s === 'work' ? 'Коллега дал вам совет, и теперь оба знаете, о каком совете речь' : 'Соседка купила хлеб, и теперь обе знаете, о каком хлебе речь'}: ${q(ex.then)} Ответ на второй вопрос теперь «да», поэтому нужен the.`, `${s === 'work' ? 'Your colleague gave you advice, and now you both know which advice you mean' : 'Your flatmate bought the bread, and now you both know which bread you mean'}: “${ex.then}” The answer to the second question is yes now, so the.`)
        : bi(`Вы говорите о том же второй раз: ${q(ex.then)} Ответ на второй вопрос теперь «да», потому что предмет уже есть в голове слушателя, и поэтому нужен the.`, `You mention the same thing again: “${ex.then}” The answer to the second question is yes now, because the listener’s head holds it, so the.`),
    state: st('then', heard2, ex.then, { article: 'the', gate: 'known', yes: true }) });
  }
  frames.push({ id: 'done', focus: 'stamp', caption: one
    ? bi('Итог: в первый раз a, потому что слушатель этого ещё не знает, а потом the, потому что теперь знает.', 'In short: a the first time, because the listener does not know it yet, then the, because now they do.')
    : c === 'general'
      ? bi('Итог: о том, что верно вообще, говорят без артикля, а об определённых — с the.', 'In short: no article for what is true in general, the for particular ones.')
      : bi(`Итог: неисчисляемое существительное в первый раз идёт без артикля, никогда с a, а когда слушатель уже знает, о чём речь, — с the.`, 'In short: an uncountable noun takes no article the first time, never a, and the once the listener knows what you mean.'),
  state: st('done', frames[frames.length - 1].state.heard, mindsSentence(c, s), { article: ex.then ? ex.thenArticle : ex.article }) });
  return frames;
}

const CASES: { id: MindCase; label: Bi }[] = [
  { id: 'first', label: bi('новое для слушателя, потом то же ещё раз', 'new for the listener, then the same again') },
  { id: 'only', label: bi('такой предмет здесь один', 'the only one in the situation') },
  { id: 'which', label: bi('слова после существительного говорят, какой', 'the words after the noun say which') },
  { id: 'general', label: bi('обо всех сразу, вообще', 'about all of them, in general') },
  { id: 'stuff', label: bi('то, что нельзя посчитать', 'something you cannot count') },
  { id: 'place', label: bi('место, куда ходят по назначению: школа, кровать', 'a place for what it is for: school, bed') },
];

const knobs: Knob[] = [
  { id: 'case', label: bi('О чём вы говорите', 'What you are talking about'), kind: 'choice', default: 'first', when: (p) => !p.fixedCase, options: CASES },
  { id: 'setting', label: bi('Где разговор', 'Where you are'), kind: 'choice', default: 'work', options: [
    { id: 'work', label: bi('на работе', 'at work') },
    { id: 'home', label: bi('дома и с друзьями', 'at home and with friends') },
  ] },
];

const asks: Ask[] = [
  {
    id: 'first-a',
    prompt: bi('Посмотрите на облачко слушателя и на само существительное. Какое слово встанет перед ним?', 'Look at the listener’s bubble and at the noun itself. Which word goes before it?'),
    options: [
      { id: 'a', text: bi('a', 'a') },
      { id: 'the', text: bi('the', 'the') },
      { id: 'zero', text: bi('ничего', 'nothing') },
    ],
    trigger: (ch, p) => ch.kind === 'frame' && ch.id === 'gate-one' && (p.case ?? 'first') === 'first',
    resolve: () => 'a',
    why: bi('Для слушателя предмет новый, и он один, поэтому a. The говорит слушателю «ты знаешь, какой», а здесь он не знает. Без артикля исчисляемое существительное в единственном числе здесь не стоит.', 'The thing is new for the listener and it is one thing, so a. The tells the listener “you know which one”, and here they do not. A singular countable noun cannot stand alone here.'),
  },
  {
    id: 'general-zero',
    prompt: bi('Посмотрите на фразу, которую вы собираетесь сказать. Что встанет перед существительным?', 'Look at the sentence you are about to say. What goes before the noun?'),
    options: [
      { id: 'the', text: bi('the', 'the') },
      { id: 'zero', text: bi('ничего', 'nothing') },
      { id: 'a', text: bi('a', 'a') },
    ],
    trigger: (ch, p) => ch.kind === 'frame' && ch.id === 'gate-one' && p.case === 'general',
    resolve: () => 'zero',
    why: bi('О том, что верно вообще, здесь говорят без артикля: Clients like sandwiches, Life is strange. The указал бы на каких-то определённых людей или предметы. A тоже может говорить о любом представителе вида (A client likes good food), но только с одним исчисляемым существительным, а clients стоит во множественном числе, life неисчисляемое.', 'For what is true in general, these sentences take no article: Clients like sandwiches, Life is strange. The would point to particular ones. A can also mean any one of a kind (A client likes good food), but only with one countable noun, and clients is plural, life is uncountable.'),
  },
  {
    id: 'place-zero',
    prompt: bi('Сначала первая фраза: человек идёт в это место ради того, для чего оно существует (Мия едет в школу учиться, Лео ложится спать). Что встанет перед словом, которое называет место, в этой фразе?', 'First the first sentence: someone goes to this place for what it is for (Mia goes to school to learn, Leo goes to bed to sleep). What goes before the word for the place in this sentence?'),
    options: [
      { id: 'the', text: bi('the', 'the') },
      { id: 'a', text: bi('a', 'a') },
      { id: 'zero', text: bi('ничего', 'nothing') },
    ],
    trigger: (ch, p) => ch.kind === 'frame' && ch.id === 'gate-purpose' && p.case === 'place',
    resolve: () => 'zero',
    why: bi('Когда место используют по назначению (учиться, спать, работать, лечиться), артикль не ставят: go to school, go to bed. The появляется, когда речь о самом здании или предмете.', 'When you use a place for what it is for (to learn, sleep, work or be treated), there is no article: go to school, go to bed. The appears when you mean the building or the thing itself.'),
  },
];

const cards: Scene<MState>['cards'] = {
  speaker: { title: bi('Вы, говорящий', 'You, the speaker'), what: bi('В облачке над говорящим то, о чём он хочет сказать. Говорящий всегда знает, о чём речь, поэтому артикль выбирают не по его знанию, а по знанию слушателя.', 'The bubble above the speaker holds what they want to talk about. The speaker always knows what they mean, so the article depends not on what the speaker knows but on what the listener knows.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Пример задают поля «О чём вы говорите» и «Где разговор» над схемой.', 'The “What you are talking about” and “Where you are” fields above the diagram choose the example.') },
  listener: { title: bi('Слушатель', 'Your listener'), what: bi('В облачке над слушателем то, что он уже знает: о чём вы говорили раньше и что ясно из самой ситуации. Если нужное там есть, ставят the; если нет, вещь для него новая.', 'The bubble above the listener holds what they already know: what you have mentioned and what the situation makes clear. If the thing is there, use the; if not, it is new for them.'), whoLabel: bi('Что его наполняет', 'What fills it'), who: bi('Ваши слова: после a предмет перелетает в голову слушателя. И сама ситуация: обоим известно, что кухня в офисе одна.', 'Your words: after a, the thing flies into the listener’s head. And the situation: you both know the office has only one kitchen.') },
  gate: { title: bi('Вопрос', 'A question'), what: bi('Существительное проходит вопросы сверху вниз. Первый вопрос, на который ответ «да», выбирает слово: имя обычно идёт без артикля (кроме названий вроде the Netherlands и the Thames), то, что слушатель знает, получает the, а один предмет, который можно посчитать, получает a или an. Если на все вопросы ответ «нет», артикль не нужен.', 'The noun goes through the questions from top to bottom. The first question answered yes chooses the word: a name usually takes no article (except names like the Netherlands and the Thames), something the listener knows takes the, one countable thing takes a or an. If every answer is no, there is no article.'), whoLabel: bi('Когда вопросов четыре', 'When there are four questions'), who: bi('В уроке о местах (школа, больница, кровать, работа) сверху стоит ещё один вопрос, о назначении места: если вы там ради того, для чего это место существует, артикль не нужен.', 'In the lesson on places (school, hospital, bed, work) one more question comes first, about what the place is for: if you are there for that, there is no article.') },
  sentence: { title: bi('Предложение', 'The sentence'), what: bi('Внизу стоит предложение, которое получилось. Слово перед существительным говорит слушателю, знает ли он, о чём речь.', 'The sentence you end up with. The word before the noun tells the listener whether they know what you mean.'), whoLabel: bi('Как оно построено', 'How it is built'), who: bi('A или an ставят перед тем, что для слушателя ново, the — перед тем, что он знает, а без артикля говорят о том, что верно вообще, о неисчисляемом в первый раз и об именах.', 'a or an: new for the listener; the: known; no article: in general, uncountable the first time, or a name.') },
  stamp: { title: bi('Итог', 'The result'), what: bi('Печать называет слово, которое встало перед существительным. Если фраз было две и артикли в них разные, печать показывает оба: сначала в первой фразе, потом во второй.', 'The stamp names the word in front of the noun. When there were two sentences with different articles, it shows both: the first sentence, then the second.'), whoLabel: bi('Что его задаёт', 'What sets it'), who: bi('Слово на печати задают ответы на вопросы посередине.', 'The answers to the questions in the middle decide the word on the stamp.') },
};

export const mindsScene: Scene<MState> = {
  id: 'en-b1.x.minds',
  title: bi('Две головы: какой артикль выбрать', 'Two heads: choosing the article'),
  summary: bi('Слева стоите вы, говорящий, справа — ваш слушатель, и над каждым висит облачко с тем, что он знает. Посередине стоят вопросы, через которые проходит существительное: подсвеченный вопрос задаётся сейчас, а над ним появляется ответ «да» или «нет». Внизу появляется предложение, которое получается. Когда вы говорите a, предмет перелетает в голову слушателя, и в следующий раз он идёт с the. Красная рамка отмечает ошибку, а вопрос слушателя показывает, что он понял не то.', 'You, the speaker, are on the left, and your listener is on the right; above each of you is a bubble with what you know. In the middle are the questions the noun goes through: the highlighted one is asked now, and its yes or no appears above it. At the bottom is the sentence you get. When you say a, the thing flies into the listener’s head, and next time it takes the. A red frame marks a mistake, and the listener’s question shows that they understood something else.'),
  knobs,
  breaks: [
    { id: 'drop', label: bi('Не ставить артикль совсем, как по-русски', 'Leave the article out, as in languages without articles'), when: (p) => ['first', 'only', 'which'].includes(String(p.case ?? 'first')) },
    { id: 'the-new', label: bi('Поставить the перед тем, о чём слушатель не слышал', 'Say the about something the listener has never heard of'), when: (p) => (p.case ?? 'first') === 'first' },
    { id: 'a-stuff', label: bi('Поставить a перед неисчисляемым существительным', 'Put a before an uncountable noun'), when: (p) => p.case === 'stuff' },
    { id: 'the-general', label: bi('Поставить the, когда речь обо всех вообще', 'Put the before things in general'), when: (p) => p.case === 'general' },
    { id: 'the-place', label: bi('Поставить the перед местом, куда идут по назначению', 'Put the before a place used for what it is for'), when: (p) => p.case === 'place' },
  ],
  exclusiveBreaks: bi('без ошибки', 'no mistake'),
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  // The kit's own line about a stopped run speaks of breaks and failures; a language learner chose a mistake.
  doneFor: (frames) => {
    const stopAt = frames.findIndex((x) => x.stop);
    return stopAt >= 0
      ? { ok: false, text: bi(`Просмотр завершён. На шаге ${stopAt + 1} видно, что не так в этой фразе. Выберите в разделе «Частая ошибка» пункт «без ошибки», чтобы увидеть, как сказать правильно.`, `Walkthrough complete. Step ${stopAt + 1} shows what is wrong with this sentence. Choose “no mistake” under “A common mistake” to see how to say it correctly.`) }
      : { ok: true, text: bi('Просмотр завершён. Можно выбрать другой пример или частую ошибку и сравнить.', 'Walkthrough complete. You can choose another example or a common mistake and compare.') };
  },
  compactPhone: true,
  size: (narrow) => (narrow ? { w: 390, h: 640 } : { w: 800, h: 420 }),
  run: runMinds,
  objects(f, v) {
    const st = f.state;
    const ex = MINDS[st.c][st.s];
    const out: Obj[] = [];
    const n = v.narrow;
    // The two heads with their bubbles.
    const sp = n ? { x: 10, y: 50, w: 180, h: 150 } : { x: 20, y: 50, w: 220, h: 200 };
    const li = n ? { x: 200, y: 50, w: 180, h: 150 } : { x: 560, y: 50, w: 220, h: 200 };
    out.push({ key: 'speaker', kind: 'box', ...sp, label: t(bi('Вы', 'You')), sub: t(bi('то, о чём вы говорите', 'what you are talking about')), card: 'speaker', props: { fam: 'flow' } });
    out.push({ key: 'thing', kind: 'card', x: sp.x + 10, y: sp.y + (n ? 62 : 70), w: sp.w - 20, h: 28, label: wrapText(st.stage === 'intro' || st.stage === 'gate' || st.broken ? ex.thing.replace(/^(?:a|an|the)\s+/, '') : ex.thing, n ? 24 : 30)[0], card: 'speaker' });
    if (ex.which) out.push({ key: 'which', kind: 'text', x: sp.x + 10, y: sp.y + (n ? 98 : 108), w: sp.w - 20, label: ex.which, card: 'speaker', state: 'muted', props: { size: 'small', wrap: n ? 26 : 32 } });
    out.push({ key: 'listener', kind: 'box', ...li, label: t(bi('Слушатель', 'Your listener')), sub: t(bi('то, что он уже знает', 'what they already know')), card: 'listener', props: { fam: 'store' } });
    st.heard.forEach((h, i) => out.push({ key: `heard-${h}`, kind: 'card', x: li.x + 10, y: li.y + (n ? 62 : 70) + i * 34, w: li.w - 20, h: 28, label: wrapText(h, n ? 24 : 30)[0], card: 'listener', from: st.stage === 'said' && i === st.heard.length - 1 && !ex.shared ? 'thing' : undefined }));
    if (!st.heard.length) out.push({ key: 'empty', kind: 'text', x: li.x + 10, y: li.y + (n ? 70 : 80), w: li.w - 20, label: t(bi('пока пусто', 'nothing yet')), card: 'listener', state: 'muted', props: { size: 'small' } });
    if (st.huh) out.push({ key: 'huh', kind: 'chip', x: li.x + 10, y: li.y + li.h - (n ? 44 : 50), w: li.w - 20, h: n ? 36 : 40, label: wrapText(st.huh, n ? 24 : 30).join('\n'), state: 'err', card: 'listener', props: { fam: 'neutral' } });
    // The questions in the middle.
    const gates = gatesOf(st.c);
    const gx = n ? 10 : 255, gw = n ? 370 : 290;
    const gy0 = n ? 212 : 50;
    const gh = n ? 40 : 44;
    // The gap between the questions holds the yes or no of the question being asked.
    const gap = n ? 14 : 16;
    gates.forEach((g, i) => {
      const lit = st.gate === g;
      out.push({ key: `gate-${g}`, kind: 'chip', x: gx, y: gy0 + i * (gh + gap), w: gw, h: gh, label: wrapText(t(GATE_TEXT[g]), n ? 50 : 40).join('\n'), card: 'gate', state: lit ? (st.yes ? undefined : 'warn') : undefined, cls: lit ? undefined : 'sc-off', props: { fam: lit ? (st.yes ? 'store' : 'neutral') : 'neutral' } });
    });
    if (st.gate) {
      const i = gates.indexOf(st.gate);
      out.push({ key: 'answer', kind: 'text', x: gx + gw - (n ? 50 : 54), y: gy0 + i * (gh + gap) - 13, w: 50, label: st.yes ? t(bi('да', 'yes')) : t(bi('нет', 'no')), state: st.yes ? 'ok' : 'muted', card: 'gate', props: { size: 'small', mono: true } });
    }
    // The sentence at the bottom.
    const sy = n ? 212 + gates.length * (gh + gap) + 10 : 290;
    out.push({ key: 'sentence', kind: 'chip', x: n ? 10 : 20, y: sy, w: n ? 370 : 760, h: 50, label: wrapText(st.text, n ? 44 : 90).join('\n'), state: st.broken ? 'err' : st.stage === 'intro' || st.stage === 'gate' ? 'warn' : undefined, card: 'sentence', props: { fam: 'flow' } });
    if (st.article && (st.stage === 'said' || st.stage === 'then' || st.stage === 'done')) {
      out.push({ key: 'article', kind: 'text', x: n ? 10 : 20, y: sy + 58, w: n ? 370 : 760, label: t(bi(`перед существительным: ${articleWord(st.article)}`, `before the noun: ${articleWord(st.article)}`)), state: st.broken ? 'err' : 'ok', card: 'sentence', props: { size: 'small', mono: true } });
    }
    if (st.stage === 'done') {
      // Two sentences with different articles (a, then the; no article, then the) put both on the stamp.
      const words = ex.then && !st.broken && ex.article !== ex.thenArticle ? `${articleWord(ex.article)} → ${articleWord(ex.thenArticle!)}` : articleWord(st.article ?? 'zero');
      const name = st.broken ? t(bi('ОШИБКА', 'A MISTAKE')) : t(bi(`ИТОГ: ${words.toUpperCase()}`, `RESULT: ${words.toUpperCase()}`));
      // Under the sentence, on the right, so it covers neither head nor its title.
      out.push({ key: 'stamp', kind: 'stamp', x: n ? 110 : 460, y: sy + (n ? 80 : 60), w: n ? 270 : 320, h: 30, label: name, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'sentence' });
    }
    return out;
  },
};

export const mindsExplainer: ExplainerReg = {
  id: mindsScene.id,
  title: mindsScene.title,
  block: 'en-b1',
  summary: mindsScene.summary,
  mount: (el, ctx) => mountScene(mindsScene, el, ctx),
};
