// Module 2 of English B1, "Narratives": telling a story about the past so
// that the listener can follow it. Past simple, past continuous and past
// perfect, used to, linking words, chunking in speech, phrasal verbs of
// journeys and a dialogue that ends in a role-play.
//
// Two layers (core/instruction.ts): the English material is target language
// and is never translated; the explanation layer follows the B1 policy, an
// English rule box with a Russian summary under «Подробнее». Quiz prompts and
// explanations are English at B1 in both interfaces: the quiz engine takes a
// Bi, so they are passed with the same text in both halves (`same`).

import { bi, type Bi } from '../../core/i18n';
import type { Lesson, QuizItem, Section, Sources } from '../../core/types';
import { shuffle } from '../../engine/quiz/shuffle';
import { clipText, COURSE, DIALOGUE, PARTICLES, PHRASAL, PHRASAL_SENTENCES, SPEAKERS, TRIP_SCENARIO, WORDS } from './data';

const BLOCK = 'en-b1';
/** Target-language text in a slot typed as Bi (quiz prompts and explanations at B1). */
const same = (s: string): Bi => ({ ru: s, en: s });

const text = (id: string, ru: string, en: string, step: Section['step'] = 'hook'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });
const rule = (id: string, title: string, ruleMd: string, ru: string, examples: string[]): Section => ({ id, kind: 'widget', step: 'explain', widget: 'lang.rule', props: { cefr: 'B1', title, rule: ruleMd, ru, examples } });
const widget = (id: string, name: string, props: unknown, step: Section['step'] = 'practice'): Section => ({ id, kind: 'widget', step, widget: name, props });
const quiz = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });

let mcqCount = 0;
/**
 * A choice question. The quiz shows options in a shuffle keyed by the item id,
 * so the right option is placed in the source order that puts it on screen in
 * slot 1, 2, 3 in turn (tests/quiz-position-balance.test.ts).
 */
function mcq(id: string, prompt: string, right: string, wrong: [string, string][], explain: string): QuizItem {
  const full = `${BLOCK}.${id}`;
  const correct = { id: 'a', text: right, correct: true };
  const others = wrong.map(([w, why], i) => ({ id: String.fromCharCode(98 + i), text: w, why: same(why) }));
  const target = mcqCount++ % (others.length + 1);
  const orders = Array.from({ length: others.length + 1 }, (_, at) => [...others.slice(0, at), correct, ...others.slice(at)]);
  const options = orders.find((o) => shuffle(o, full).findIndex((x) => x === correct) === target) ?? orders[0];
  return { id: full, kind: 'mcq', prompt: same(prompt), explain: same(explain), options };
}

const CAMBRIDGE = 'https://dictionary.cambridge.org/grammar/british-grammar/';
const src = (en: [string, string][], ru: [string, string][]): Sources => ({ en: en.map(([title, url]) => ({ title, url })), ru: ru.map(([title, url]) => ({ title, url })) });
const KOKORO: [string, string] = ['Kokoro-82M: the speech model that voices the lessons', 'https://huggingface.co/hexgrad/Kokoro-82M'];

const lesson = (id: string, title: Bi, summary: Bi, minutes: number, sections: Section[], sources: Sources): Lesson => ({ id: `${BLOCK}.${id}`, block: BLOCK, title, summary, minutes, introduces: [], uses: [], tier: 'core', sections, sources });

export const LESSONS: Lesson[] = [
  lesson('porto', bi('Выходные в Порту', 'A weekend in Porto'), bi('Рассказ о выходных в Порту на слух и десять слов, которые пригодятся в ваших собственных историях.', 'A story about a trip, by ear, and ten words for telling one.'), 25, [
    text('hook', 'В этом модуле вы научитесь рассказывать о прошлом так, чтобы слушатель не терял нить: что случилось, что происходило вокруг и что было до этого. Модуль начинается с рассказа. Послушайте его один раз без текста, а потом откройте текст и послушайте ещё раз.', 'In this module you learn to tell a story about the past so that the listener can follow it: what happened, what was going on around it and what had happened before. It starts with a story. Listen to it once without the text, then open the transcript and listen again.'),
    widget('listen', 'audio.player', { course: COURSE, clip: 'story-porto', transcript: 'hidden' }, 'look'),
    quiz('check', [
      mcq('porto.rain', 'What were they doing when it started to rain?', 'Walking along the river', [['Drinking hot chocolate', 'They drank hot chocolate later, in the café, after the rain had started.'], ['Dancing in the old town', 'The dancing was at the festival, after the rain stopped.']], 'The story says: “we were walking along the river when it started to rain”. The past continuous gives the background; the past simple gives the event that interrupted it.'),
      mcq('porto.festival', 'What had happened by the time the rain stopped?', 'The festival had started', [['The café had closed', 'The café was closed later, when they ran back for the phone.'], ['Dan had found his phone', 'Dan realised he had left his phone only after the festival began.']], '“By the time the rain stopped, the festival had already started”: the past perfect shows the earlier of two past events.'),
      mcq('porto.end', 'How did the story end?', 'The owner opened the door for them', [['They bought a new phone', 'The story does not mention a new phone.'], ['They waited until the morning', 'The owner was still inside, so they did not have to wait.']], 'In the end, the owner was still inside, cleaning the tables, and she opened the door for them.'),
    ]),
    text('words', 'Десять слов из этого рассказа и из диалога в конце модуля попадут в ваш словарь. Сначала вы будете узнавать слово, а на следующих повторениях вспоминать его по значению и писать на слух. Каждая карточка возвращается тогда, когда слово пора вспомнить.', 'Ten words from the story and the dialogue later in the module go into your dictionary. First you recognise a word; in later reviews you recall it from its meaning and write it by ear. A card comes back when it is time to recall the word.', 'explain'),
    widget('vocab', 'lang.vocab', { course: COURSE, items: WORDS }),
  ], src([['Cambridge Dictionary: past simple', `${CAMBRIDGE}past-simple-i-worked`], KOKORO], [['Past Simple — native-english.ru', 'https://www.native-english.ru/grammar/past-simple']])),

  lesson('background', bi('Фон и события', 'Background and events'), bi('Past simple для событий рассказа и past continuous для фона, на котором они происходят.', 'The past simple for events and the past continuous for the background.'), 25, [
    text('hook', 'В рассказе одни глаголы двигают историю вперёд, а другие рисуют обстановку, в которой всё произошло. В английском для этих двух ролей нужны разные времена.', 'In a story some verbs move the action forward and others paint the scene where it happens. English uses different tenses for them.'),
    rule('rule', 'Past simple and past continuous', 'Use the **past simple** for the events of the story, one after another: *We ran into a café. The owner told us about a festival.*\n\nUse the **past continuous** (*was/were + -ing*) for an action that was in progress around a moment in the past: the background. A past simple event often interrupts it: *We were walking along the river when it started to rain.*\n\n*While* usually goes with the background action, *when* with the event.', 'Past simple рассказывает о событиях истории одно за другим: «Мы забежали в кафе. Хозяйка рассказала нам о фестивале». Past continuous (was/were + -ing) описывает действие, которое шло вокруг какого-то момента в прошлом, то есть фон. Событие в past simple часто прерывает этот фон: «Мы шли вдоль реки, когда начался дождь». While обычно присоединяет фоновое действие, а when присоединяет событие.', ['We **were walking** along the river when it **started** to rain.', 'While we **were drinking** hot chocolate, the owner **told** us about a festival.']),
    { id: 'timeline', kind: 'explainer', step: 'try', explainer: 'en-b1.x.timeline', params: { shape: 'span', place: 'at' }, howto: bi('Нажимайте «Дальше» и следите за линией времени. Потом переключите событие на точку или перетащите его влево и посмотрите, как от этого меняется время глагола.', 'Press Next and watch the line of time. Then switch the event to a point, or drag it to the left, and see how the tense changes.') },
    quiz('practice', [
      mcq('bg.1', 'I ___ dinner when my phone rang.', 'was cooking', [['cooked', 'The past simple would mean you cooked after the phone rang, as the next event.'], ['had cooked', 'The past perfect would mean dinner was already finished before the call.']], 'The cooking was in progress when the call interrupted it: the past continuous.'),
      mcq('bg.2', 'When we arrived at the station, we ___ a taxi to the hotel.', 'took', [['were taking', 'The past continuous would describe a background action, but taking the taxi is the next step of the story.'], ['had taken', 'The past perfect would put the taxi before the arrival.']], 'One event after another: the past simple.'),
      mcq('bg.3', 'It was a beautiful morning. The sun ___ and people were sitting outside the cafés.', 'was shining', [['shone', 'The past simple is possible in literature, but the scene is described as background here, next to “were sitting”.'], ['had shone', 'Nothing here happened before another past moment.']], 'Two background actions side by side: the past continuous.'),
    ]),
  ], src([['Cambridge Dictionary: past continuous', `${CAMBRIDGE}past-continuous-i-was-working`], ['Cambridge Dictionary: while', `${CAMBRIDGE}while`]], [['Past Continuous — native-english.ru', 'https://www.native-english.ru/grammar/past-continuous']])),

  lesson('past-perfect', bi('Прошлое раньше прошлого', 'The past before the past'), bi('Past perfect для события, которое закончилось раньше момента, о котором идёт рассказ.', 'The past perfect for an event that was over before the moment of the story.'), 25, [
    text('hook', 'В русском языке хватает одного прошедшего времени, а английский отделяет момент рассказа от того, что случилось до него. Если перепутать времена, слушатель поймёт события в другом порядке.', 'Russian manages with one past tense, while English separates the moment of the story from what happened before it. Mix them up, and the listener hears the events in another order.'),
    rule('rule', 'Past perfect: had + past participle', 'A story has a **reference point**: the moment it is talking about (*when we got back*, *by the time the rain stopped*). For an event that was **over before** that point, use the **past perfect**: *had + past participle*.\n\n*When we got back, the café **had closed**.* (It was closed when we arrived.)\n\n*When we got back, the café **closed**.* (It closed as we arrived.)\n\nWith *by the time*, *already* and *just* the past perfect is almost always needed.', 'У рассказа есть точка отсчёта, то есть момент, о котором идёт речь: «когда мы вернулись», «к тому времени, как кончился дождь». Для события, которое закончилось раньше этой точки, нужен past perfect: had и третья форма глагола. When we got back, the café had closed значит, что кафе уже было закрыто, когда мы пришли. When we got back, the café closed значит, что кафе закрылось в ту минуту, когда мы вернулись. С by the time, already и just past perfect нужен почти всегда.', ['By the time the rain **stopped**, the festival **had** already **started**.', 'Dan realised that he **had left** his phone in the café.']),
    { id: 'timeline', kind: 'explainer', step: 'try', explainer: 'en-b1.x.timeline', params: { shape: 'point', place: 'before' }, howto: bi('Пройдите шаги схемы и ответьте на вопрос. Затем включите переключатель «Рассказать раннее событие в past simple» и посмотрите, как изменится смысл.', 'Go through the steps and answer the question. Then turn on “Tell an earlier event in the past simple” and see what happens to the meaning.') },
    quiz('practice', [
      mcq('pp.1', 'When I got to the cinema, the film ___. I missed the beginning.', 'had already started', [['already started', 'Without “had”, the film starts as you arrive, so you would not miss the beginning.'], ['was starting', 'The past continuous would mean it was just in the middle of starting.']], 'The start of the film was before your arrival, and you missed it: the past perfect.'),
      mcq('pp.2', 'She was nervous because she ___ before.', 'had never flown', [['never flew', 'The flights before this one are earlier than the moment of the story: English needs the past perfect.'], ['was never flying', 'The past continuous does not describe experience up to a past moment.']], 'Experience up to a past moment is told with the past perfect.'),
      mcq('pp.3', 'We ___ our tickets, so we went straight to the gate.', 'had printed', [['were printing', 'They were not in the middle of printing: the printing was finished.'], ['print', 'The story is in the past.']], 'The printing was done before they went to the gate: the past perfect.'),
    ]),
  ], src([['Cambridge Dictionary: past perfect simple', `${CAMBRIDGE}past-perfect-simple`], ['Cambridge Dictionary: past perfect continuous', `${CAMBRIDGE}past-perfect-continuous-i-had-been-working`]], [['Past Perfect — native-english.ru', 'https://www.native-english.ru/grammar/past-perfect']])),

  lesson('used-to', bi('Used to: привычки, которых больше нет', 'Used to: habits that are over'), bi('Used to для привычек и состояний прошлого, которых сейчас уже нет.', 'Used to for past habits and states that are not true now.'), 20, [
    text('hook', 'Рассказ часто начинается с того, как было раньше: «мы всегда ездили…», «я думал…». Для такого прошлого в английском есть отдельная конструкция.', 'A story often starts with how things were before: “we always went…”, “I thought…”. English has a separate structure for that kind of past.'),
    rule('rule', 'Used to + verb', 'Use **used to + verb** for habits and states in the past that are **not true now**: *We used to travel by coach, but now we usually fly.*\n\nThe question is *Did you use to…?* and the negative *didn’t use to* (no *-d*).\n\nFor one event, or when you say how many times, use the past simple: *We went to Porto twice*, not *used to go twice*.\n\nDo not confuse it with *be used to + -ing* (be familiar with something).', 'Used to и глагол описывают привычку или состояние в прошлом, которых сейчас уже нет: «Раньше мы ездили автобусом, а теперь обычно летаем». В вопросе говорят Did you use to…?, в отрицании didn’t use to, оба раза без -d. Если событие было одно или названо, сколько раз оно случалось, нужен past simple: We went to Porto twice, а не used to go twice. Не путайте эту конструкцию с be used to и формой на -ing, которая значит «быть привычным к чему-то».', ['We **used to think** that holidays were about seeing famous places.', 'I **didn’t use to like** flying, but now I don’t mind it.']),
    { id: 'timeline', kind: 'explainer', step: 'try', explainer: 'en-b1.x.timeline', params: { shape: 'habit', place: 'before' }, howto: bi('Посмотрите, как привычка выглядит на линии времени, и сравните её с одним событием, отмеченным точкой.', 'See how a habit looks on the line of time, and compare it with a single point event.') },
    quiz('practice', [
      mcq('ut.1', 'When I was a child, we ___ to the seaside every summer.', 'used to go', [['use to go', 'In a positive sentence the form is “used to”.'], ['were used to going', '“Be used to + -ing” means being familiar with something, not a past habit.']], 'A repeated habit that is over now: used to.'),
      mcq('ut.2', 'We ___ to Edinburgh three times last year.', 'went', [['used to go', 'When you say how many times, use the past simple, not used to.'], ['were going', 'Nothing here is in progress around a moment.']], 'A number of times: the past simple.'),
      mcq('ut.3', '___ live near the sea?', 'Did you use to', [['Did you used to', 'After “did” the form is “use to”, without -d.'], ['Used you to', 'This old form is very rare in modern English.']], 'Questions: Did you use to…?'),
    ]),
  ], src([['Cambridge Dictionary: used to', `${CAMBRIDGE}used-to`]], [['Used to — native-english.ru', 'https://www.native-english.ru/grammar/modal-verb-used-to']])),

  lesson('linking', bi('Связки в рассказе', 'Linking a story'), bi('Связки when, while, as soon as, by the time, then, eventually и in the end.', 'When, while, as soon as, by the time, then, eventually, in the end.'), 20, [
    text('hook', 'Связки сообщают слушателю, в каком порядке шли события и какое из них важнее. Без связок рассказ превращается в список отдельных фраз.', 'Linking words tell the listener in which order things happened and which matters more. Without them a story turns into a list of sentences.'),
    rule('rule', 'Linking words for stories', '**Time:** *when* (an event), *while* / *as* (something in progress), *as soon as* (immediately after), *by the time* (before or at that moment, often with the past perfect), *then*, *after that*.\n\n**The end:** *eventually* (after a long time or problems), *in the end* (the final result), *finally* (the last in a list or after a long wait).\n\n**Contrast and result:** *although*, *but*, *so*.', 'Время показывают when, когда речь о событии, while и as, когда речь о том, что шло в это время, as soon as в значении «сразу после», by the time в значении «к тому моменту или раньше него», чаще всего вместе с past perfect, а также then и after that в значении «потом». Конец истории отмечают eventually, то есть «в конце концов, после долгого времени или трудностей», in the end, то есть «в итоге», и finally, которое значит «наконец» после долгого ожидания или «последним» в перечне. Противопоставление и результат выражают although, but и so.', ['**As soon as** we arrived, it started to rain.', '**By the time** we found the hotel, it **had got** dark.', 'We got lost twice, but **eventually** we found the way.']),
    quiz('practice', [
      { id: `${BLOCK}.ln.order`, kind: 'order', prompt: same('Put the story in order.'), explain: same('“Then” and “in the end” show the order; “by the time” refers back to the arrival.'), steps: [
        { id: '1', text: 'We set off early in the morning.' },
        { id: '2', text: 'While we were driving through the mountains, the car broke down.' },
        { id: '3', text: 'Then we waited two hours for a mechanic.' },
        { id: '4', text: 'By the time we arrived, the hotel had closed its kitchen.' },
        { id: '5', text: 'In the end, we had pizza in our room and laughed about it.' },
      ] },
      mcq('ln.1', '___ we got off the plane, we turned on our phones.', 'As soon as', [['While', '“While” needs an action in progress; getting off the plane is a short event here.'], ['Eventually', '“Eventually” starts a main clause and means “after a long time”.']], 'Immediately after an event: as soon as.'),
      mcq('ln.2', 'We were lost for hours. ___, a farmer showed us the way.', 'Eventually', [['As soon as', '“As soon as” must join two clauses in one sentence.'], ['While', '“While” joins an action in progress to another one in the same sentence.']], 'After a long time and problems: eventually.'),
    ]),
  ], src([['Cambridge Dictionary: linking words and expressions', `${CAMBRIDGE}linking-words-and-expressions`], ['Cambridge Dictionary: as soon as', `${CAMBRIDGE}as-soon-as`]], [['Подчинительные союзы — native-english.ru', 'https://www.native-english.ru/grammar/subordinating-conjunctions']])),

  lesson('dictation', bi('Диктант: опоздали на поезд', 'Dictation: a missed train'), bi('Пять фраз на слух и текст с пропусками на месте слабых форм had, was и to.', 'Five sentences by ear, and gaps on the weak forms of had, was and to.'), 25, [
    text('hook', 'В живой речи служебные слова почти проглатываются: had звучит как [əd], was как [wəz], а to как [tə]. Диктант учит слышать эти слова, и каждую фразу в нём можно прослушать три раза.', 'In natural speech small grammar words are almost swallowed: had sounds like /əd/, was like /wəz/, to like /tə/. The dictation trains you to hear them; you can play each sentence three times.'),
    widget('dictation', 'lang.dictation', { course: COURSE, plays: 3, items: [1, 2, 3, 4, 5].map((n) => ({ clip: `dict-${n}`, text: clipText(`dict-${n}`) })) }),
    rule('weak', 'Weak forms in narratives', 'In the middle of a sentence these words are usually **weak**: the vowel becomes /ə/.\n\n*had* /həd, əd/ — *the train **had** left* sounds like “the train’d left”\n\n*was* /wəz/, *were* /wə/, *to* /tə/, *an* /ən/, *and* /ən/\n\nThey are strong only at the end of a sentence or when you stress them: *Yes, it **was**!*', 'В середине фразы эти слова обычно звучат в слабой форме, и гласная в них превращается в нейтральный звук [ə]. Had звучит как [həd] или [əd], поэтому the train had left слышится как the train’d left. Was звучит как [wəz], were как [wə], to как [tə], an и and как [ən]. Полную форму эти слова получают только в конце фразы или под ударением: Yes, it was!', ['The train **had** just left.', 'I **was** really annoyed.']),
    widget('gaps', 'lang.gaps', { course: COURSE, clip: 'gaps-station', text: 'When I got to the station, the train [had|’d|\'d] just left. I [was] really annoyed, because I [had] got up at six [to] catch it. A man [was] standing next to me, and he said there was another train in half [an] hour. We started talking, [and] it turned out that we [were] going to the same conference.' }),
  ], src([['Cambridge Dictionary: past perfect simple', `${CAMBRIDGE}past-perfect-simple`], KOKORO], [['Past Perfect — native-english.ru', 'https://www.native-english.ru/grammar/past-perfect']])),

  lesson('shadowing', bi('Паузы и смысловые группы', 'Pausing and chunking'), bi('Повторение фраз за диктором с разбором ваших пауз и темпа.', 'Shadowing the speaker, with feedback on your pauses and pace.'), 25, [
    rule('rule', 'Chunking: where to pause', 'English speakers group words into **chunks** of meaning and pause **between** them, not inside: *By the time the rain stopped | the festival had already started.*\n\nA pause after a time clause (*when…*, *by the time…*) or before *and*, *but*, *so* sounds natural. A pause between *the* and its noun, or in the middle of a verb phrase (*had | started*), sounds like hesitation.\n\nInside a chunk the words are linked and the small ones are weak.', 'Носители делят фразу на смысловые группы и делают паузы между группами, а не внутри них: By the time the rain stopped | the festival had already started. Пауза после придаточного времени (when…, by the time…) или перед and, but и so звучит естественно. Пауза между артиклем и существительным или посреди глагольной формы (had | started) звучит как запинка. Внутри группы слова сливаются, а служебные звучат в слабой форме.', ['We were walking along the river **|** when it started to rain.', 'By the time the rain stopped **|** the festival had already started.']),
    widget('shadow', 'lang.shadowing', { course: COURSE, cefr: 'B1', items: [{ clip: 'shadow-1' }, { clip: 'shadow-2' }, { clip: 'shadow-3' }, { clip: 'shadow-4' }] }),
  ], src([['Cambridge Dictionary: intonation', `${CAMBRIDGE}intonation`], KOKORO], [['Английская фонология — Википедия', 'https://ru.wikipedia.org/wiki/Английская_фонология']])),

  lesson('phrasal', bi('Фразовые глаголы в дороге', 'Phrasal verbs for journeys'), bi('Восемь фразовых глаголов о поездках, разложенных по направлению частицы.', 'Eight phrasal verbs, sorted by the direction of their particle.'), 20, [
    rule('rule', 'The particle shows a direction', 'In a phrasal verb the **particle** often keeps its sense of direction: *off* is away from a place (*set off*, *take off*), *in* and *out* are into and out of a place (*check in*, *check out*), *back* returns (*get back*), *down* goes down and out of order (*break down*), *up* reaches an end point (*end up*).\n\nOne particle can have several meanings: *out* in *check out* is leaving, in *run out of* it is “until nothing is left”.\n\nThink of the direction first, and the verb is easier to remember.', 'Во фразовом глаголе частица часто сохраняет значение направления. Off значит «прочь от места» (set off, take off), in и out значат «внутрь» и «наружу» (check in, check out), back значит «обратно» (get back), down значит «вниз» и «из строя» (break down), а up означает движение до конечной точки (end up). У одной частицы бывает несколько значений: out в check out означает уход, а в run out of значит «пока ничего не останется». Если сначала представить направление, глагол запоминается легче.', ['We **set off** at six to catch the ferry.', 'We **ran out of** money on the last day.']),
    widget('phrasal', 'lang.phrasal', { meanings: PARTICLES, verbs: PHRASAL, sentences: PHRASAL_SENTENCES }),
  ], src([['Cambridge Dictionary: phrasal verbs', `${CAMBRIDGE}phrasal-verbs`]], [['Фразовый глагол — Википедия', 'https://ru.wikipedia.org/wiki/Фразовый_глагол']])),

  lesson('trip-dialogue', bi('Рассказ другу о поездке', 'Telling a friend about a trip'), bi('Диалог в три шага: повторить за диктором, ответить с исчезающими подсказками и поговорить свободно.', 'A dialogue in three steps: repeat after the speaker, answer with fading prompts, then talk freely.'), 30, [
    text('hook', 'Рассказ о поездке — один из самых частых разговоров в жизни. Сначала вы выучите готовый диалог так, чтобы фразы приходили сами, а потом расскажете свою историю собеседнику, который каждый раз задаёт немного другие вопросы.', 'Telling someone about a trip is one of the most common conversations. First you learn a model dialogue until the phrases come by themselves; then you tell your own story to a partner who asks slightly different questions every time.'),
    widget('dialogue', 'lang.dialogue', { course: COURSE, speakers: SPEAKERS, learner: 'george', lines: DIALOGUE, scenario: TRIP_SCENARIO }),
    text('review', 'В конце модуля повторите слова: карточки, которым пора вернуться, ждут вас ниже.', 'At the end of the module, review the words: the cards that are due are waiting.', 'review'),
    widget('vocab', 'lang.vocab', { course: COURSE, items: WORDS }, 'review'),
  ], src([['Cambridge Dictionary: past perfect simple', `${CAMBRIDGE}past-perfect-simple`], KOKORO], [['Past Perfect — native-english.ru', 'https://www.native-english.ru/grammar/past-perfect']])),
];
