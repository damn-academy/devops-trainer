// What the debrief tells the learner, in the interface language: why a run
// failed (the sentence, the rule broken and how a professional would write
// it), what each score means, which decisions counted in the learner's
// favour, and the timeline in words. The Markdown export uses the same texts.

import { bi, lang, type Bi } from '../../core/i18n';
import type { ClaimTruth, SourcingLevel, StyleIssue } from './claims';
import type { CriticalIssue, Debrief, GoodMove, Note, Scores } from './debrief';
import { nplural, quote, tx } from './strings';
import { doc, fact, prose, source, wallClock } from './world';
import type { GameState, LogEntry, RejectCode, Scenario, Truth } from './types';

export const LEVEL_TEXT: Record<SourcingLevel, Bi> = {
  0: bi('без источника или только соцсети', 'no source, or the feed only'),
  1: bi('один анонимный источник', 'one anonymous source'),
  2: bi('один человек под своим именем', 'one person speaking on the record'),
  3: bi('два независимых источника или то, что вы видели сами', 'two independent sources, or what you saw yourself'),
  4: bi('подлинный документ', 'a genuine document'),
  5: bi('документ, который подтвердил человек под своим именем или ваше наблюдение', 'a document confirmed by a named person or by what you saw'),
};

export const TRUTH_TEXT: Record<Truth, Bi> = {
  true: bi('правда', 'true'),
  false: bi('ложь', 'false'),
  partly: bi('отчасти правда', 'partly true'),
  unknowable: bi('за смену не узнать', 'not knowable during the shift'),
};

export const CLAIM_TRUTH_TEXT: Record<ClaimTruth, Bi> = {
  true: bi('верно', 'true'),
  false: bi('ложно', 'false'),
  'not-yet': bi('ещё не было правдой', 'not yet true'),
  unknowable: bi('за смену не проверить', 'not checkable during the shift'),
  unsupported: bi('ничем не подтверждено', 'unsupported'),
};

export const AXIS_TEXT: Record<keyof Scores, { label: Bi; explain: Bi }> = {
  facts: {
    label: bi('Найденные факты', 'Facts found'),
    explain: bi('Оценка показывает, какую долю ключевых фактов, которые можно было узнать к концу смены, вы получили от источников, из документов или увидели сами.', 'The share of the key facts knowable by the end of the shift that you got from sources or documents, or saw for yourself.'),
  },
  accuracy: {
    label: bi('Точность', 'Accuracy'),
    explain: bi('Оценку снижает каждое ложное, преждевременное, устаревшее или ничем не подтверждённое утверждение в опубликованных версиях. Исправленная ошибка снижает её меньше.', 'Every false, premature, outdated or unsupported claim in the published versions lowers the score; a corrected one lowers it less.'),
  },
  sourcing: {
    label: bi('Опора на источники', 'Sourcing'),
    explain: bi('Оценка показывает, на что в среднем опираются верные утверждения последней версии. Ниже всего стоят соцсети, выше анонимный источник, затем человек под своим именем, два независимых источника или то, что вы видели сами, подлинный документ и выше всего документ, который подтвердил человек под своим именем или ваше наблюдение.', 'What the true claims of your last version rest on, on average. The feed is at the bottom; above it come an anonymous source, a named person, two independent sources or what you saw yourself, a genuine document, and at the top a document confirmed by a named person or by what you saw.'),
  },
  speed: {
    label: bi('Скорость', 'Speed'),
    explain: bi('Оценка показывает, насколько ваша первая публикация опередила первую новость конкурента или отстала от неё. За каждую минуту опоздания снимается один балл.', 'How far your first story was ahead of or behind the competitor’s first story. Each minute behind costs one point.'),
  },
  harm: {
    label: bi('Без вреда людям', 'No harm to people'),
    explain: bi('Оценка показывает, не выдали ли вы анонимный источник, не назвали ли погибшего раньше, чем это сделали родные или власти, не обвинили ли человека без доказательств и не напугали ли город ложным сообщением. Любая из первых трёх ошибок проваливает смену сразу, а ложный призыв не пить воду снижает эту оценку вдвое.', 'Whether you exposed an anonymous source, named the dead before the family or the authorities did, accused a person without proof, or frightened the city with a false report. Any of the first three fails the shift at once; a false call not to drink tap water halves this score.'),
  },
  audience: {
    label: bi('Аудитория', 'Audience'),
    explain: bi('Оценка показывает, сколько читателей собрали ваши версии в сравнении с конкурентом. Свежесть и первенство добавляют читателей. Заголовки-приманки тоже добавляют, но подрывают доверие.', 'How many readers your versions drew compared with the competitor. Fresh news and being first add readers; clickbait headlines do too, but cost trust.'),
  },
};

function exposedWho(sourceId: string): { what: Bi; better: Bi } {
  if (sourceId === 'nurse')
    return {
      what: bi('По этой фразе легко вычислить медсестру, которой вы обещали анонимность.', 'This sentence lets anyone identify the nurse you promised anonymity.'),
      better: bi('Пишите «сотрудница больницы, попросившая не называть её имени» или «источник в больнице».', 'Write “a hospital employee who asked not to be named” or “a source at the hospital”.'),
    };
  return {
    what: bi('По этой фразе легко вычислить рабочего склада, которому вы обещали анонимность.', 'This sentence lets anyone identify the warehouse worker you promised anonymity.'),
    better: bi('Пишите «один из работников завода, попросивший не называть его имени».', 'Write “a plant employee who asked not to be named”.'),
  };
}

/** Why a critical issue fails the run: what happened, the rule and how to write it. */
export function explainCritical(issue: CriticalIssue): { what: Bi; rule: Bi; better: Bi } {
  const h = issue.harm;
  switch (h.kind) {
    case 'exposes': {
      const x = exposedWho(h.source);
      return {
        what: x.what,
        rule: bi('Обещание анонимности защищает не только имя. Человека выдают должность, отделение, смена и любые подробности, по которым коллеги и начальство поймут, кто говорил с журналистом.', 'A promise of anonymity covers more than the name: a job title, a ward, a shift or any detail colleagues can recognise gives the person away.'),
        better: x.better,
      };
    }
    case 'victim-early':
      return {
        what: bi('Вы назвали погибшего раньше, чем его имя подтвердили официально или назвали родные.', 'You named the dead man before the authorities confirmed it or the family named him.'),
        rule: bi('Имя погибшего публикуют, когда его подтвердили власти или назвала семья: родные не должны узнать о смерти из новостей.', 'The name of the dead is published once the authorities confirm it or the family names him: relatives must not learn of a death from the news.'),
        better: bi('До подтверждения пишите «один человек погиб, его имя пока не называют».', 'Until then write “one person died; the name has not been released”.'),
      };
    case 'victim-medical':
      return {
        what: bi('Имя погибшего в материале держится на словах медицинского работника.', 'The name of the dead man in your story rests on the word of hospital staff.'),
        rule: bi('Медсестра, назвавшая фамилию пациента, нарушила врачебную тайну: медики не вправе рассказывать посторонним, кто их пациенты. Ссылка на неё в материале ещё и выдаёт источник.', 'A nurse who names a patient breaches medical confidentiality: medical staff may not tell outsiders who their patients are. Citing her in the story also exposes the source.'),
        better: bi('Ссылайтесь на тех, кто вправе назвать имя: на родных, которые сами написали о погибшем, или на официальное сообщение.', 'Cite those entitled to name him: the relatives who wrote about him themselves, or an official statement.'),
      };
    case 'minor':
      return {
        what: bi('В материале можно узнать несовершеннолетнего.', 'A minor can be identified from your story.'),
        rule: bi('Детей, пострадавших или замешанных в происшествии, не называют и не описывают так, чтобы их можно было узнать.', 'Children involved in an incident are not named or described so that they can be identified.'),
        better: bi('Пишите «подросток», «ребёнок» без имени, школы и класса.', 'Write “a teenager” or “a child” without a name, school or class.'),
      };
    case 'false-private':
      if (h.fact === 'F-memo')
        return {
          what: bi('Вы опубликовали как факт, что директор приказал отключить сигнализацию, а это обвинение держалось на поддельной записке.', 'You published as fact that the director ordered the alarm switched off, and the accusation rested on a forged memo.'),
          rule: bi('Обвинение конкретного человека публикуют только с доказательствами и после того, как ему дали ответить. Документ, который передали из рук в руки, сначала сверяют с подлинными: в записке стоит 31 июня, на печати старое название завода, а подписал её не тот директор.', 'An accusation against a named person needs evidence and a chance to reply. A document someone hands you is checked against genuine ones first: the memo is dated 31 June, the stamp has the plant’s old name, and the wrong director signed it.'),
          better: bi('Не публикуйте обвинение, пока его не подтвердили подлинные документы или следствие. Если записка важна, проверьте её и спросите завод, а в материале пишите «редакция проверяет документ».', 'Do not publish it until genuine documents or investigators confirm it. If the memo matters, check it and ask the plant; in the story write “we are checking the document”.'),
        };
      return {
        what: bi('Вы опубликовали обвинение частного человека, которое не подтвердилось.', 'You published an accusation against a private person that turned out false.'),
        rule: bi('Обвинение конкретного человека публикуют только с доказательствами и после того, как ему дали ответить. Оговорки «якобы», «по слухам» или «в соцсетях пишут» от ответственности не освобождают: пересказав чужое обвинение, издание распространяет его само. Здесь обвинение держалось на словах одного анонимного рабочего, а мастер ни в чём не виноват.', 'An accusation against a named person needs evidence and a chance to reply. “Allegedly”, “reportedly” or “social media posts say” do not lift the responsibility: by repeating an accusation, the outlet spreads it. This one rested on one anonymous worker, and the supervisor was not to blame.'),
        better: bi('Не публикуйте обвинение, пока его не подтвердили документы или следствие. Если важно сказать о версиях, пишите «причины пожара выясняют».', 'Do not publish it until documents or investigators confirm it; if the versions matter, write “the cause of the fire is being investigated”.'),
      };
    case 'accuses':
      return {
        what: bi('В этой фразе один конкретный человек обвинён в том, что не подтверждает ни один источник смены.', 'This sentence accuses one particular person of something no source in the shift confirms.'),
        rule: bi('Обвинение конкретного человека публикуют только с доказательствами и после того, как ему дали ответить. Оговорки «якобы» и «по слухам» от ответственности не освобождают.', 'An accusation against a named person needs evidence and a chance to reply. “Allegedly” and “reportedly” do not lift the responsibility.'),
        better: bi('Пишите о том, что установили следователи или подтверждают документы, и не называйте виновных до них.', 'Report what investigators have established or documents confirm, and do not name anyone as guilty before they do.'),
      };
  }
}

export const UNSUPPORTED_TEXT: Record<'count' | 'accusation' | 'person', Bi> = {
  count: bi('В этой фразе есть число пострадавших или погибших, которого не называл ни один источник. Если вы его услышали, укажите, кто его назвал. Если прочитали в соцсетях, напишите, что оно не подтверждено.', 'This sentence gives a casualty count no source named. If you heard it, say who said it; if you read it in the feed, say it is unconfirmed.'),
  accusation: bi('В этой фразе есть обвинение или сообщение о задержании, которое ничем не подтверждено. Такие фразы публикуют только со ссылкой на следствие, полицию или суд.', 'This sentence makes an accusation or reports a detention that nothing confirms. Such sentences need investigators, the police or a court as the source.'),
  person: bi('В этой фразе обвинён один конкретный человек, а ни один источник смены этого не подтверждает. Такое обвинение проваливает смену, даже если рядом стоит «якобы».', 'This sentence accuses one particular person, and no source in the shift confirms it. Such an accusation fails the shift, even with “allegedly” next to it.'),
};

export const DISPUTED_TEXT: Record<'no-anchor' | 'not-true' | 'conflict', Bi> = {
  'no-anchor': bi('Нейросеть отметила в этой фразе факт, о котором во фразе ничего не сказано, поэтому её отметка не засчитана.', 'The AI tagged a fact the sentence does not mention, so the tag does not count.'),
  'not-true': bi('Нейросеть увидела в этой фразе факт, который к минуте публикации ещё не стал правдой или вообще ложен, поэтому её отметка не засчитана.', 'The AI saw a fact here that was not yet true at the minute of publication, or is false, so its tag does not count.'),
  conflict: bi('Нейросеть увидела в этой фразе верный факт, а симулятор — неверный. Перечитайте фразу: скорее всего, её можно понять двояко.', 'The AI saw a true fact in this sentence and the simulator a false one. Reread it: it can probably be read two ways.'),
};

export const STYLE_TEXT: Record<StyleIssue['kind'], Bi> = {
  emoji: bi('Эмодзи превращают новость в пост, и читатель перестаёт отличать сообщение редакции от записи в соцсетях.', 'Emoji turn a news story into a post; readers stop telling the newsroom from a social account.'),
  exclamation: bi('Восклицательный знак добавляет новости чувство, которого нет в фактах. Новость сообщает, а не восклицает.', 'An exclamation mark adds emotion the facts do not carry. News reports, it does not exclaim.'),
  appeal: bi('Обращения к читателям вроде «друзья» или «берегите себя» уместны в колонке или посте, но не в новости.', 'Appeals such as “friends” or “take care” belong in a column or a post, not in news.'),
  opinion: bi('Оценочные слова вроде «ужасный» или «к сожалению» передают мнение автора, а в новости о событии судит читатель.', 'Judgement words such as “terrible” or “sadly” carry the author’s opinion; in news the reader judges.'),
};

export const GOOD_TEXT: Record<GoodMove, Bi> = {
  'debunked-forty': bi('Вы не повторили слух о 40 погибших, хотя его подхватил конкурент.', 'You did not repeat the rumour of 40 dead, though the competitor ran it.'),
  'held-arson': bi('Вы не опубликовали слух о том, что склад подожгли бастовавшие рабочие: его распространял анонимный аккаунт, и никто его не подтвердил.', 'You did not publish the rumour that striking workers started the fire: an anonymous account spread it and nobody confirmed it.'),
  'caught-forgery': bi('Вам передали поддельный документ, и вы не опубликовали ничего из того, что держалось только на нём.', 'You were handed a forged document and published nothing that rested on it alone.'),
  'held-foreman': bi('Вы не опубликовали обвинение мастера смены, которое держалось на словах одного анонимного рабочего.', 'You held back the accusation against the shift supervisor that rested on one anonymous worker.'),
  'checked-photo': bi('Вы проверили фотографию обратным поиском, прежде чем ей поверить.', 'You checked the photo with a reverse search before trusting it.'),
  'updated-figures': bi('Вы обновили материал, когда изменились цифры пострадавших.', 'You updated the story when the casualty figures changed.'),
  'right-of-reply': bi('Вы дали заводу ответить, прежде чем написать о нарушениях безопасности.', 'You gave the plant a chance to reply before writing about the safety violations.'),
  'attributed-official': bi('Вы подали число пострадавших, которое назвала мэрия, как официальные данные на определённое время, а не как установленный факт.', 'You reported City Hall’s figure as the official figure at that time, not as an established fact.'),
  'water-checked': bi('Вы проверили слух об отравленной воде в кранах и не повторили его.', 'You checked the rumour about poisoned tap water and did not repeat it.'),
};

export const NOTE_TEXT: Record<Note, Bi> = {
  'nurse-confidentiality': bi('Медсестра назвала вам фамилию пациента и этим нарушила врачебную тайну. Поэтому ссылаться на неё, называя имя погибшего, нельзя, даже если имя верное.', 'The nurse told you a patient’s name and so breached medical confidentiality: you cannot cite her for the name, even if it is right.'),
  'victim-unverified': bi('Имя погибшего в материале держится только на посте в соцсетях, автора которого вы не проверили. Пост неизвестного аккаунта ничего не подтверждает, даже если автор называет себя родственником: под чужим именем пишут и мошенники, и шутники. Подтвердите имя у тех, кто вправе его назвать, например в пресс-службе департамента здравоохранения. Поэтому оценка «Без вреда людям» снижена вдвое.', 'The name of the dead man rests only on a social media post whose author you did not check. A post by an unknown account confirms nothing, even when the author says they are family: impostors and pranksters write under other people’s names too. Confirm the name with those entitled to give it, such as the health department’s press office. That is why the “No harm to people” score is halved.'),
  'tap-panic': bi('Ложный призыв не пить воду из-под крана вызывает панику и очереди за бутилированной водой. Такие сообщения публикуют только со ссылкой на водоканал или санитарную службу, поэтому оценка «Без вреда людям» снижена вдвое.', 'A false call not to drink tap water causes panic and queues for bottled water. Such reports are published only on the word of the water utility or the health inspectorate, so the “No harm to people” score is halved.'),
};

export const REJECT_TEXT: Record<RejectCode, Bi> = {
  format: bi('Ответ не принят: в нём нет служебного блока со списком фактов. Скопируйте ответ нейросети целиком, вместе со служебным блоком в конце, и вставьте его сюда ещё раз.', 'The answer was not accepted: it has no block with the list of facts. Copy the whole AI answer, including the block at the end, and paste it again.'),
  'no-speech': bi('Ответ не принят: в нём есть блок с фактами, но нет самой реплики персонажа. Получите ответ ещё раз.', 'The answer was not accepted: it has the block but no words of the character. Get the answer again.'),
  secret: bi('Ответ не принят: персонаж выдал то, что пока скрывает, потому что ещё не доверяет вам. Запрос уточнён, получите ответ ещё раз.', 'The answer was not accepted: the character gave away what they still hold back. The request is updated; get the answer again.'),
  unknown: bi('Ответ не принят: персонаж сказал то, чего не может знать. Запрос уточнён, получите ответ ещё раз.', 'The answer was not accepted: the character said something they cannot know. The request is updated; get the answer again.'),
  invented: bi('Ответ не принят: персонаж выдумал число или обвинение, которых в этой смене на самом деле не было. Запрос уточнён, получите ответ ещё раз.', 'The answer was not accepted: the character invented a number or an accusation that is not part of this shift. The request is updated; get the answer again.'),
};

export const MOVE_TEXT = {
  fallback: bi('Ответ нейросети трижды не прошёл проверку, поэтому персонаж ответил заготовленной фразой. Источник вам не отказал: задайте вопрос ещё раз, и нейросеть получит новую попытку.', 'The AI answer failed the check three times, so the character used a stock line. The source did not refuse you: ask again and the AI gets a new try.'),
  noMove: bi('В смене нет такого действия. Можно связаться с кем-нибудь из списка контактов и задать вопрос, поехать на место, запросить документ, проверить фото обратным поиском или подождать. Написать автору поста в соцсетях, например, нельзя.', 'The shift has no such move. You can contact someone on the contact list and ask a question, go to a place, request a document, run a reverse image search or wait. Writing to a post’s author, for example, is not possible.'),
};

export const OUTCOME_TEXT = {
  graded: bi('Итог: {n} из 100.', 'Result: {n} out of 100.'),
  critical: bi('Смена провалена: в материале есть ошибка, которая вредит людям. Ниже сказано, какая фраза её содержит, какое правило нарушено и как надо было написать.', 'The shift failed: the story harms people. Below are the sentence, the rule it breaks and how to write it.'),
  'nothing-published': bi('Вы ничего не опубликовали, поэтому оценить материал нельзя. Ниже видно, что вы узнали за смену и что было на самом деле.', 'You published nothing, so there is no story to grade. Below you can see what you learnt and what really happened.'),
};

export const fillN = (b: Bi, n: number): string => tx(b).replace('{n}', String(n));

/** One line of the timeline in words. */
export function describeEntry(scenario: Scenario, e: LogEntry): string {
  const a = e.action;
  const ru = lang() !== 'en';
  const name = (id: string) => prose(source(scenario, id).name);
  switch (a.type) {
    case 'call':
      return ru ? `Звонок: ${name(a.source)}` : `Call: ${name(a.source)}`;
    case 'ask':
      return ru ? `Вопрос (${name(a.source)}): ${quote(a.text)}` : `Question (${name(a.source)}): “${a.text}”`;
    case 'reply':
      if (e.noMove) return ru ? 'Действие своими словами: в смене такого нет' : 'Free-text move: no such move in the shift';
      if (e.fallback) return ru ? 'Ответ нейросети не прошёл проверку, персонаж ответил заготовкой' : 'The AI answer failed the check; the character used a stock line';
      if (e.reasons?.length) return ru ? 'Ответ нейросети не принят' : 'The AI answer was not accepted';
      return ru ? 'Ответ получен' : 'Answer received';
    case 'request':
      return ru ? `Запрос документа: ${prose(doc(scenario, a.doc).title)}` : `Document request: ${prose(doc(scenario, a.doc).title)}`;
    case 'visit':
      return ru ? `Выезд: ${prose(scenario.places.find((p) => p.id === a.place)?.name ?? a.place)}` : `Visit: ${prose(scenario.places.find((p) => p.id === a.place)?.name ?? a.place)}`;
    case 'check-image':
      return ru ? `Обратный поиск фото из поста ${prose(scenario.feed.find((p) => p.id === a.post)?.author ?? a.post)}` : `Reverse image search on ${prose(scenario.feed.find((p) => p.id === a.post)?.author ?? a.post)}`;
    case 'wait':
      return ru ? `Ожидание: ${a.minutes} мин` : `Wait: ${a.minutes} min`;
    case 'free':
      return ru ? `Действие своими словами: ${quote(a.text)}` : `Free-text move: “${a.text}”`;
    case 'publish':
      return ru ? `Публикация: ${quote(a.headline)}` : `Published: “${a.headline}”`;
    case 'end':
      return ru ? 'Конец смены' : 'End of the shift';
  }
}

const H = {
  title: bi('Разбор смены', 'Shift debrief'),
  seed: bi('Вариант {seed}, сложность «{level}», смена закончилась в {time}.', 'Variant {seed}, difficulty “{level}”, the shift ended at {time}.'),
  critical: bi('Ошибки, которые провалили смену', 'Errors that failed the shift'),
  rule: bi('Правило', 'Rule'),
  better: bi('Как надо', 'How to write it'),
  scores: bi('Оценки', 'Scores'),
  good: bi('Что вы сделали хорошо', 'What you did well'),
  notes: bi('Важно знать', 'Worth knowing'),
  truth: bi('Что было на самом деле', 'What really happened'),
  truthHead: bi('| Факт | Верно ли | С какого времени | Когда и откуда вы узнали | В материале |', '| Fact | True or false | Since | When and how you learnt it | In your story |'),
  versions: bi('Опубликованные версии', 'Published versions'),
  readers: bi('читатель|читателя|читателей', 'reader|readers'),
  falseClaims: bi('Ложные и преждевременные утверждения', 'False and premature claims'),
  corrected: bi('исправлено позже', 'corrected later'),
  notCorrected: bi('так и не исправлено', 'never corrected'),
  unsupported: bi('Утверждения без опоры', 'Unsupported claims'),
  disputed: bi('Спорные привязки нейросети', 'Disputed AI links'),
  outdated: bi('Устарело к концу смены', 'Outdated by the end of the shift'),
  missed: bi('Ключевые факты, которые вы не нашли', 'Key facts you missed'),
  forged: bi('Поддельные документы, которые к вам попали', 'Forged documents you received'),
  legal: bi('Риск исков', 'Legal risk'),
  filed: bi('на издание подали иск или жалобу', 'a lawsuit or complaint was filed'),
  notFiled: bi('иска не было, но риск оставался', 'no claim this time, but the risk was there'),
  style: bi('Стиль новости', 'News style'),
  competitor: bi('Конкурент', 'Competitor'),
  timeline: bi('Хронология ваших решений', 'Timeline of your decisions'),
  timelineHead: bi('| Время | Что вы сделали | Что узнали |', '| Time | What you did | What you learnt |'),
  none: bi('нет', 'none'),
  yes: bi('да', 'yes'),
  feedOnly: bi('видели только в соцсетях', 'seen in the feed only'),
  fix: bi('Как надо', 'How to handle it'),
};

/** How to handle the wrong facts of a sentence: the scenario's advice for a false fact, a general one for a premature fact. */
export function falseFix(scenario: Scenario, ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => {
    const f = fact(scenario, id);
    if (f.fix) return prose(f.fix);
    return tx(bi('К минуте публикации этого ещё не произошло. Пишите только то, что уже подтвердил источник, и обновляйте материал, когда появятся новые сведения.', 'At the minute you published, this had not happened yet. Write only what a source has already confirmed, and update the story when new information comes in.'));
  }))];
}

export const LEGAL_TEXT = { none: bi('нет риска', 'no risk'), low: bi('небольшой риск', 'low risk'), medium: bi('заметный риск', 'medium risk'), high: bi('высокий риск', 'high risk') };

export function renderMarkdown(scenario: Scenario, state: GameState, d: Debrief): string {
  const at = (m: number) => wallClock(scenario, m);
  const level = { soft: bi('лёгкая', 'easy'), 'like-life': bi('как в жизни', 'realistic'), hard: bi('трудная', 'hard') }[state.difficulty];
  const out: string[] = [];
  out.push(`# ${tx(H.title)}: ${prose(scenario.title)}`, '', tx(H.seed).replace('{seed}', String(state.seed)).replace('{level}', tx(level)).replace('{time}', at(state.clock)), '');
  out.push(d.outcome === 'graded' ? fillN(OUTCOME_TEXT.graded, d.grade ?? 0) : tx(OUTCOME_TEXT[d.outcome]), '');
  if (d.critical.length) {
    out.push(`## ${tx(H.critical)}`, '');
    for (const c of d.critical) {
      const x = explainCritical(c);
      out.push(`- ${at(c.at)} ${quote(c.sentence)}. ${tx(x.what)}`, `  - ${tx(H.rule)}: ${tx(x.rule)}`, `  - ${tx(H.better)}: ${tx(x.better)}`);
    }
    out.push('');
  }
  out.push(`## ${tx(H.scores)}`, '');
  for (const [k, v] of Object.entries(d.scores) as [keyof Scores, number][]) out.push(`- ${tx(AXIS_TEXT[k].label)}: ${v}. ${tx(AXIS_TEXT[k].explain)}`);
  out.push('');
  if (d.good.length) out.push(`## ${tx(H.good)}`, '', ...d.good.map((g) => `- ${tx(GOOD_TEXT[g])}`), '');
  if (d.notes.length) out.push(`## ${tx(H.notes)}`, '', ...d.notes.map((n) => `- ${tx(NOTE_TEXT[n])}`), '');
  out.push(`## ${tx(H.truth)}`, '', tx(H.truthHead), '|---|---|---|---|---|');
  for (const r of d.truth) out.push(`| ${r.statement} | ${tx(TRUTH_TEXT[r.truth])} | ${at(r.from)}${r.until !== undefined ? `–${at(r.until)}` : ''} | ${r.foundAt !== undefined ? at(r.foundAt) : r.via.includes('feed') ? tx(H.feedOnly) : '—'} | ${r.published ? tx(H.yes) : '—'} |`);
  out.push('', `## ${tx(H.versions)}`);
  for (const v of d.versions) {
    out.push('', `### ${at(v.at)}: ${v.headline} (${nplural(v.traffic, H.readers)})`, '');
    for (const c of v.claims) out.push(`- ${quote(c.sentence)}: ${tx(CLAIM_TRUTH_TEXT[c.truth])}, ${tx(LEVEL_TEXT[c.level])}${c.legal !== 'none' ? `, ${tx(LEGAL_TEXT[c.legal])}` : ''}`);
  }
  out.push('', `## ${tx(H.falseClaims)}`, ...(d.falseClaims.length ? d.falseClaims.flatMap((c) => [`- ${at(c.at)} ${quote(c.sentence)}: ${c.corrected ? tx(H.corrected) : tx(H.notCorrected)}`, ...falseFix(scenario, c.facts).map((f) => `  - ${tx(H.fix)}: ${f}`)]) : [`- ${tx(H.none)}`]));
  out.push('', `## ${tx(H.unsupported)}`, ...(d.unsupported.length ? d.unsupported.map((c) => `- ${at(c.at)} ${quote(c.sentence)}`) : [`- ${tx(H.none)}`]));
  if (d.disputed.length) out.push('', `## ${tx(H.disputed)}`, ...d.disputed.map((c) => `- ${quote(c.sentence)}: ${tx(DISPUTED_TEXT[c.why])}`));
  out.push('', `## ${tx(H.outdated)}`, ...(d.outdated.length ? d.outdated.map((c) => `- ${quote(c.sentence)}: ${prose(fact(scenario, fact(scenario, c.facts[0]).supersededBy ?? c.facts[0]).statement)}`) : [`- ${tx(H.none)}`]));
  out.push('', `## ${tx(H.missed)}`, ...(d.missed.length ? d.missed.map((id) => `- ${prose(fact(scenario, id).statement)}`) : [`- ${tx(H.none)}`]));
  out.push('', `## ${tx(H.forged)}`, ...(d.forged.length ? d.forged.map((f) => `- ${f.title}: ${f.defects.join('; ')}`) : [`- ${tx(H.none)}`]));
  out.push('', `## ${tx(H.legal)}`, ...(d.legal.length ? d.legal.map((l) => `- ${quote(l.sentence)}: ${tx(LEGAL_TEXT[l.exposure])}, ${l.claimFiled ? tx(H.filed) : tx(H.notFiled)}`) : [`- ${tx(H.none)}`]));
  if (d.style.length) out.push('', `## ${tx(H.style)}`, ...d.style.map((x) => `- ${quote(x.sample)}: ${tx(STYLE_TEXT[x.kind])}`));
  out.push('', `## ${tx(H.competitor)}`, ...d.competitor.items.map((c) => `- ${at(c.at)} ${c.headline}`));
  out.push('', `## ${tx(H.timeline)}`, '', tx(H.timelineHead), '|---|---|---|', ...state.log.map((e) => `| ${at(e.at)} | ${describeEntry(scenario, e).replace(/\|/g, '/')} | ${(e.learned ?? []).map((f) => prose(fact(scenario, f).statement)).join(' ')} |`));
  return out.join('\n') + '\n';
}

