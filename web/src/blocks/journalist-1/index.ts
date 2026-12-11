// Course 1 of the hidden journalist profession, «Новости» / "News" (plan:
// ~/projects/damn-academy/journalist-profession/PLAN.ru.md, course 1): what
// makes an event news, fact and opinion, attribution, quotes, the lede, the
// structure of a story, numbers, headlines, updates and corrections, and a
// test assignment of the kind newsrooms give applicants, in two parts: the story
// and its update after new facts. Every theory lesson ends with a trainer on the
// newsroom engine (drills, headline, quote and story desks, the lede and pyramid
// trainers of course 0) and is followed by a writing task (news.write), checked
// by the engine first and then by the learner's AI with a rubric. The course
// opens with a short history segment, as every course of the profession does. Not in the catalog (hidden:
// true); reachable by #/profession/journalist and #/course/journalist-1. The
// Russian and English halves are full versions of the same lessons.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';

const sources: Sources = {
  en: [
    { title: 'AP Stylebook — Associated Press', url: 'https://www.apstylebook.com/' },
    { title: 'Inverted pyramid (journalism) — Wikipedia', url: 'https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)' },
    { title: 'Corrections and clarifications — the Guardian’s editorial code', url: 'https://www.theguardian.com/info/2015/aug/05/the-guardians-editorial-code' },
    { title: 'Reporting numbers — BBC Editorial Guidelines', url: 'https://www.bbc.co.uk/editorialguidelines/guidelines/accuracy/' },
  ],
  ru: [
    { title: 'AP Stylebook — справочник агентства Associated Press (на английском)', url: 'https://www.apstylebook.com/' },
    { title: 'Перевёрнутая пирамида — Википедия (статья на английском)', url: 'https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)' },
    { title: 'Поправки и уточнения — редакционный кодекс газеты The Guardian (на английском)', url: 'https://www.theguardian.com/info/2015/aug/05/the-guardians-editorial-code' },
    { title: 'Точность и числа — редакционные правила Би-би-си (на английском)', url: 'https://www.bbc.co.uk/editorialguidelines/guidelines/accuracy/' },
  ],
};

function lesson(l: Omit<Lesson, 'block' | 'tier' | 'introduces' | 'uses' | 'sources'>): Lesson {
  return { block: 'journalist-1', tier: 'core', introduces: [], uses: [], sources, ...l };
}

const write = (task: string) => ({ id: 'write', kind: 'widget' as const, step: 'practice' as const, widget: 'news.write', props: { task } });
const drill = (set: string, id = 'trainer') => ({ id, kind: 'widget' as const, step: 'practice' as const, widget: 'news.drill', props: { set } });

export const JOURNALIST1_LESSONS: Lesson[] = [
  lesson({
    id: 'journalist-1.history',
    title: bi('Откуда взялась перевёрнутая пирамида', 'Where the inverted pyramid came from'),
    summary: bi('Как газеты XIX века рассказывали новости по порядку событий и начало какой депеши 1865 года называют одним из первых прямых лидов.', 'How 19th-century papers told the news in the order of events, and which 1865 dispatch is cited as one of the first straight ledes.'),
    minutes: 20,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Газеты середины XIX века часто рассказывали о событии в том порядке, в каком оно происходило: сначала кто собрался и о чём говорили, а в конце — что решили. Читателю, который хотел узнать главное, приходилось дочитывать заметку до последнего абзаца. Форма, в которой главное стоит в первой фразе (о ней подробно рассказывает [вводный курс](#/course/journalist-0)), появилась позже, и историки журналистики до сих пор спорят, откуда она взялась. Первую фразу, которая сразу сообщает главное, называют прямым лидом. История этой формы объясняет, почему редакторы так настаивают на ней: она родилась из нужды читателя узнать главное, не дочитывая до конца.',
        'Newspapers of the mid-19th century often told the story of an event in the order it happened: first who gathered and what was said, and only at the end what was decided. A reader who wanted the news had to read to the last paragraph. The form you know from the [introductory course](#/course/journalist-0), with the news in the first sentence, came later, and historians of journalism still argue about where it came from. An opening sentence that gives the news at once is called a straight lede. The history of this form explains why editors insist on it: it grew out of readers’ need to learn the news without reading to the end.') },
      { id: 'stanton', kind: 'text', step: 'explain', body: bi(
        'Одним из ранних образцов прямого лида часто называют депешу военного министра США Эдвина Стэнтона. Вечером 14 апреля 1865 года в вашингтонском театре Форда стреляли в президента Авраама Линкольна. Ночью Стэнтон рассылал телеграммы, в том числе генералу Джону Диксу в Нью-Йорк, а газеты их перепечатывали. Утром 15 апреля The New York Times опубликовала депешу, первая фраза которой сообщала главное: когда и где это случилось, кто был рядом с президентом и что в него выстрелил убийца. Историк Дэвид Миндич в книге «Just the Facts» («Только факты», 1998) приводит эту депешу как пример того, как сухой официальный отчёт приучал газеты к новой форме.\n\nЧасто рассказывают и другую историю: будто перевёрнутую пирамиду придумали военные корреспонденты Гражданской войны в США, потому что телеграф работал ненадёжно и главное старались передать первым, пока линию не оборвали. Историки сомневаются в этой версии: группа исследователей под руководством Эррико в 1997 году просмотрела выборку газет 1865 года и не нашла в ней ни одной заметки, которая начиналась бы с главного, а историк Хорст Пётткер считает, что форма утвердилась лишь к середине 1890-х годов. Откуда бы ни взялась эта форма, ей полторы сотни лет, и она по-прежнему отвечает на первый вопрос читателя: «Что случилось?» В задании ниже вы перепишете в прямой лид заметку, сочинённую в манере газет того времени.',
        'A dispatch by Edwin Stanton, the US Secretary of War, is often cited as one of the earliest straight ledes. On the evening of 14 April 1865 President Abraham Lincoln was shot at Ford’s Theatre in Washington. During the night Stanton sent telegrams, including one to General John Dix in New York, and the papers printed them. On the morning of 15 April The New York Times published a dispatch whose first sentence gave the news: when and where it happened, who was with the President, and that an assassin had shot him. The historian David Mindich, in his book “Just the Facts” (1998), cites this dispatch as an example of how a dry official report taught newspapers a new form.\n\nAnother story is often told: that the inverted pyramid was invented by American Civil War correspondents, because the telegraph was unreliable and they sent the news first in case the line was cut. Historians doubt it: in 1997 a group of researchers led by Errico went through a sample of 1865 newspapers and found no story that opened with the news, and the historian Horst Pöttker dates the spread of the form to the mid-1890s. Wherever it came from, the 150-year-old form still answers the reader’s first question: what happened? In the task below you rewrite a report written in the manner of that time as a straight lede.') },
      write('w.history'),
    ],
  }),
  lesson({
    id: 'journalist-1.newsworth',
    title: bi('Что делает событие новостью', 'What makes an event news'),
    summary: bi('По каким признакам редакция отбирает события и почему пресс-релиз ещё не новость.', 'How a newsroom chooses which events to cover, and why a press release is not yet news.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Утром в почту городского издания приходит несколько десятков писем: пресс-релизы, жалобы читателей, приглашения, слухи из чатов. Написать обо всём редакция не успеет, да и читателю не нужно знать обо всём. Первое, чему учится репортёр, — за минуту решить, есть ли в письме новость, и если есть, то какая.\n\nНовостью событие делает не громкость, а то, что оно меняет для читателей. Редакторы проверяют это несколькими вопросами. Касается ли событие многих людей и насколько сильно? Произошло ли оно сейчас или только что стало известно? Случилось ли оно рядом, в городе, где живут читатели? Необычно ли оно, не повторяется ли каждый год? Есть ли в нём конфликт, решение власти или бюджетные деньги? Чем больше ответов «да», тем важнее новость.',
        'Every morning a city news site receives dozens of emails: press releases, readers’ complaints, invitations, rumours from chats. The newsroom cannot write about all of it, and readers do not need all of it. The first thing a reporter learns is to decide within a minute whether an item holds news, and if so, which news.\n\nWhat makes an event news is not how loud it is but what it changes for readers. Editors test it with a few questions. Does it affect many people, and how much? Did it happen now, or has it only just come to light? Did it happen close by, in the city where readers live? Is it unusual, or does it come round every year? Does it involve a conflict, a decision or public money? The more answers are “yes”, the more important the story.') },
      { id: 'release', kind: 'text', step: 'explain', body: bi(
        'Пресс-релиз, письмо читателя и пост в соцсетях — это не новости, а поводы. Пресс-релиз пишет тот, кому выгодно, чтобы о нём написали, поэтому в нём часто есть реклама и нет главного. Письмо читателя бывает первым сигналом о большой беде, а бывает частной обидой. Пост в чате может оказаться правдой, а может оказаться выдумкой. Из каждого такого повода новость получается только после проверки: репортёр звонит, запрашивает документы и выясняет, сколько людей затронуто.\n\nПоэтому у репортёра есть три варианта решения. Если повод пришёл от того, кто за событие отвечает, и касается многих людей, готовят материал. Если повод интересный, но не подтверждён, сначала проверяют. Если событие ничего не меняет для читателей, его откладывают, сколько бы раз о нём ни написали в пресс-релизах. Все задания этого курса происходят в Нордвике, вымышленном городе вымышленной страны, где расплачиваются нордами.',
        'A press release, a reader’s letter and a social media post are not news but leads. A press release is written by someone who wants coverage, so it often contains advertising and leaves out the main point. A reader’s letter may be the first sign of a big problem, or a private grievance. A post in a chat may turn out to be true, or invented. Any of these becomes news only after checking: the reporter calls, requests documents and finds out how many people are affected.\n\nSo a reporter has three choices, not two. If the lead comes from whoever is responsible for the event and affects many people, the story gets written. If the lead is interesting but unconfirmed, it is checked first. If the event changes nothing for readers, it is set aside, however many press releases mention it. Every task in this course is set in Nordwick, a made-up city in a made-up country whose currency is the nord.') },
      drill('news1.triage'),
    ],
  }),
  lesson({
    id: 'journalist-1.newsworth-write',
    title: bi('Практика: новость из пресс-релиза', 'Practice: news from a press release'),
    summary: bi('Найти в пресс-релизе то, что важно читателям, и написать об этом короткую новость без рекламы.', 'Find what matters to readers in a press release and write a short item without the advertising.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Пресс-релиз пишет тот, кому выгодно, чтобы о нём написали, и главное в нём часто стоит в середине, после рекламы. Сейчас вы сделаете то, что репортёр делает каждое утро: найдёте в пресс-релизе новость для читателей и напишете её коротко, со ссылкой на источник. Тренажёр проверит, стоит ли главное в первой фразе, назван ли источник, на месте ли все сведения, важные для жителей, верно ли указано, на сколько процентов вырастет тариф, и не осталось ли в тексте рекламы. Затем нейросеть оценит, удачно ли выбрано главное и ясно ли написан текст.',
        'A press release is written by someone who wants coverage, and its news often sits in the middle, after the advertising. Here you do what a reporter does every morning: find the news for readers in a press release and write it briefly, with its source. The trainer checks that the news is in the first sentence, that the source is named, that everything residents need is there, that the figure is right and that no advertising is left. Then the AI grades whether you chose the right main point and wrote it clearly.') },
      write('w.release'),
    ],
  }),
  lesson({
    id: 'journalist-1.fact-opinion',
    title: bi('Факт, мнение и прогноз', 'Fact, opinion and forecast'),
    summary: bi('Как отличить проверяемый факт от оценки, обещания и слуха и как оценка пробирается в новость одним словом.', 'How to tell a checkable fact from a judgement, a promise or a rumour, and how a judgement slips into news in a single word.'),
    minutes: 30,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Многие начинающие авторы проваливают первое тестовое задание в редакции из-за одного слова. Они пишут, что совет «со скрипом» утвердил бюджет или что «горожане возмущены», и редактор возвращает текст с пометкой «откуда это известно?». Новость отличается от поста и колонки тем, что в ней сообщают только то, что можно проверить, а оценки приписывают тем, кто их высказал.',
        'Many beginners fail their first newsroom test assignment over a single word. They write that the council “grudgingly” passed the budget or that “residents are outraged”, and the editor sends the text back asking “how do we know?”. News differs from a post or a column in that it reports only what can be checked, and judgements are attributed to whoever made them.') },
      { id: 'kinds', kind: 'text', step: 'explain', body: bi(
        'Факт можно проверить: по документу, по записи, своими глазами. «Совет утвердил бюджет 21 голосом из 25» — факт, его подтверждает протокол заседания. Мнение или оценку проверить нельзя: верна ли оценка «бюджет неудачный», зависит от того, кто судит и по какому признаку. Прогноз и обещание говорят о будущем: «мост откроют до конца года» станет фактом или неправдой только в конце года.\n\nВ новости бывают все три вида утверждений, но каждый подаётся по-своему. Факт сообщают от редакции и указывают, откуда он известен. Мнение и прогноз приписывают человеку: «бюджет неудачный, считает депутат Берг», «мост откроют до конца года, пообещал мэр». Хуже всего, когда оценка спрятана в факте: в предложении «скандальный депутат Орлов проголосовал против» голосование — факт, а «скандальный» — ярлык автора, и читатель примет его за общеизвестную истину. Такие слова из новости убирают или заменяют тем, что за ними стоит: вместо «со скрипом» пишут «после трёхчасового спора». Оценка прячется и в глаголе речи: «посетовал», «признал», «проговорился» сообщают не только слова человека, но и мнение автора о нём, поэтому в новости пишут «сказал». Подробнее об этом рассказывает урок об атрибуции.',
        'A fact can be checked: against a document, a recording or what you saw yourself. “The council passed the budget by 21 votes to 4” is a fact; the minutes confirm it. An opinion or judgement cannot be checked: whether “the budget is poor” depends on who is judging and by what standard. A forecast or a promise is about the future: “the bridge will open before the end of the year” becomes true or false only at the end of the year.\n\nA news story can contain all three, but each is handled differently. A fact is stated by the newsroom, with where it comes from. An opinion or a forecast is attributed to a person: “the budget is poor, says councillor Berg”, “the bridge will open before the end of the year, the mayor promised”. The worst case is a judgement hidden inside a fact. In “the controversial councillor Orlov voted against”, the vote is a fact and “controversial” is the writer’s label, which readers will take as common knowledge. Such words are cut, or replaced with what lies behind them: instead of “grudgingly”, write “after a three-hour debate”. A judgement can also hide in a speech verb: “complained”, “admitted” and “let slip” report not only the words but the writer’s view of the speaker, so news uses “said”. The lesson on attribution covers this in more detail.') },
      { id: 'rumour', kind: 'text', step: 'explain', body: bi(
        'Есть и четвёртый вид утверждений — слух. Слух похож на факт, но у него нет ни автора, который за него отвечает, ни документа: «говорят, что мэр уходит в отставку», «в чате пишут, что мост закроют на год». Слух не публикуют как факт, даже если его повторяют сотни людей. Его проверяют у того, кого он касается. Если же слух уже разошёлся и пугает людей, о нём пишут как о слухе: кто его распространяет, что говорят о нём те, кто отвечает за дело и подтвердилось ли хоть что-нибудь.',
        'There is a fourth kind of claim: the rumour. A rumour looks like a fact, but it has neither an author who answers for it nor a document: “people are saying the mayor will resign”, “someone in a local group chat says the bridge will close for a year”. A rumour is not published as fact, however many people repeat it. It is checked with whoever it concerns. If a rumour has already spread and is frightening people, it is reported as a rumour: who is spreading it, what the people responsible say about it, and whether any of it has been confirmed.') },
      drill('news1.fact-opinion'),
    ],
  }),
  lesson({
    id: 'journalist-1.fact-opinion-write',
    title: bi('Практика: заметка без оценок', 'Practice: a story without judgements'),
    summary: bi('Переписать заметку внештатного автора в новость: факты оставить, мнения приписать говорившим, оценки убрать.', 'Rewrite a freelancer’s draft as news: keep the facts, attribute the opinions, cut the judgements.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Заметки с оценками приходят в редакцию постоянно: от внештатных авторов, от новичков, из пресс-релизов. Редактор не выбрасывает такую заметку, а переписывает её. Он сверяет каждое утверждение с записями репортёра, оставляет факты, приписывает мнения тем, кто их высказал, а оценки автора заменяет тем, что за ними стоит. Тренажёр проверит, что факты на месте, что мнение о деньгах на дороги и обещание о мосте приписаны говорившим, что в тексте не осталось ярлыков и что неверные утверждения черновика не перешли в новость. Затем нейросеть оценит, насколько текст беспристрастен.',
        'Drafts full of judgements reach newsrooms all the time: from freelancers, from beginners, from press releases. An editor does not throw such a draft away but rewrites it. They check every claim against the reporter’s notes, keep the facts, hand opinions back to whoever voiced them and replace the writer’s judgements with what lies behind them. The trainer checks that the facts are there, that the view on road money and the promise about the bridge are attributed, that no labels are left and that the draft’s false claims have not crept into the news. Then the AI grades how neutral the text is.') },
      write('w.neutral'),
    ],
  }),
  lesson({
    id: 'journalist-1.attribution',
    title: bi('Как указать, кто это сказал', 'Attribution: who said it'),
    summary: bi('Как называть источник, какие глаголы речи нейтральны и когда допустим источник без имени.', 'How to name a source, which speech verbs are neutral, and when an unnamed source is acceptable.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Атрибуцией называют указание на то, откуда в материале взялось утверждение: «сообщила пресс-служба мэрии», «по данным водоканала», «рассказал пожарный на месте». Читатель не может сам позвонить в мэрию, и атрибуция говорит ему, кому редакция поверила и насколько надёжен источник. Без неё любая цифра превращается в слова автора, а ошибка источника становится ошибкой издания.',
        'Attribution tells readers where a claim in a story came from: “the city hall press office said”, “according to the water utility”, “a firefighter at the scene said”. Readers cannot call the city hall themselves, so attribution tells them whom the newsroom believed and how reliable that source is. Without it, any figure becomes the writer’s own word, and a source’s mistake becomes the outlet’s mistake.') },
      { id: 'verbs', kind: 'text', step: 'explain', body: bi(
        'Нейтральнее всего звучат глаголы «сказал», «сообщил», «рассказал» и обороты «по данным», «по словам». Они передают, что человек говорил, и ничего не добавляют от автора. Глаголы «признался», «пожаловался», «проговорился», «похвастался» оценивают говорящего: «признался» значит, что человек скрывал что-то постыдное, «пожаловался» рисует его нытиком. Если вы не можете доказать, что человек скрывал или жаловался, такой глагол обвиняет его без доказательств. Глагол «заявил» в русских новостях привычен, когда речь идёт об официальном выступлении, а слова, сказанные в обычном разговоре, лучше передавать глаголом «сказал».\n\nРазмытая атрибуция почти так же плоха, как её отсутствие. «Эксперты считают», «как сообщают источники», «как известно» ничего не говорят читателю: неизвестно, кто эти эксперты и откуда источники знают. Анонимный источник допустим, когда иначе информацию не получить и человеку грозят неприятности за разговор с прессой. Редакция при этом знает, кто он, проверяет его слова и объясняет читателю, почему имя не названо: «сотрудник мэрии, попросивший не называть его имени, потому что не уполномочен говорить с прессой». Подробности, по которым человека легко узнать, не пишут: если в отделе два сотрудника и описание указывает на одного из них, анонимность ничего не стоит. Обычно хватает места работы, например «сотрудник мэрии».',
        'The most neutral verbs are “said”, “told” and “reported”, and the most neutral phrase is “according to”. They convey what someone said and add nothing from the writer. Verbs such as “admitted”, “complained”, “let slip”, “boasted” and even “claimed” judge the speaker: “admitted” implies that the person was hiding something shameful, “complained” paints them as a whiner, and “claimed” hints that they are lying. If you cannot show that the person was hiding something or complaining, the verb accuses them without evidence.\n\nVague attribution is nearly as bad as none. “Experts believe”, “sources say” and “as is well known” tell readers nothing: they do not know who the experts are or how the sources know. An anonymous source is acceptable when the information cannot be had any other way and the person would get into trouble for talking to the press. The newsroom then knows who it is, checks what they say and tells readers why the name is withheld: “a city hall employee who asked not to be named because he is not authorised to speak to the press”. Details that would give the person away stay out of the story: if a department has two staff and the description points to one of them, the anonymity is worth nothing. The workplace is usually enough, as in “a city hall employee”.') },
      drill('news1.attribution'),
    ],
  }),
  lesson({
    id: 'journalist-1.attribution-write',
    title: bi('Практика: новость из нескольких источников', 'Practice: a story from several sources'),
    summary: bi('Написать новость об обрушении крыши рынка, назвав источник у каждого утверждения и не выдав источник без имени.', 'Write a story about a market roof collapse with a source for every claim, without giving away an unnamed source.'),
    minutes: 50,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'После обрушения, аварии или пожара сведения поступают от разных людей: от полиции, от свидетелей, от человека, который просит не называть его имени, из чатов. Каждому из этих источников читатель верит по-разному, поэтому в новости у каждого утверждения стоит свой источник. Тренажёр проверит, назван ли источник у важных утверждений, объяснено ли, почему один источник остался без имени, и не выдан ли этот человек подробностями. Ещё он проверит, не подана ли версия из чата как факт и упомянуты ли запрос в мэрию и ответ на него.',
        'After a collapse, a crash or a fire, information comes from many directions: the police, witnesses, someone who asks not to be named, chats. Readers trust each of these sources differently, so in a news story every claim carries its own source. The trainer checks that important claims name their sources, that the story explains why one source is unnamed and does not give that person away with details. It also checks that the version circulating in the chat is not stated as fact and that the story mentions the request to the city hall and whether it was answered.') },
      write('w.sourcing'),
    ],
  }),
  lesson({
    id: 'journalist-1.quotes',
    title: bi('Прямая и косвенная речь в новости', 'Quotes: direct and indirect speech'),
    summary: bi('Когда цитировать дословно, когда пересказывать и как цитата, вырванная из фразы, меняет её смысл.', 'When to quote word for word, when to paraphrase, and how a quote cut out of its sentence changes its meaning.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Цитата — единственное место в новости, где говорит не редакция, а сам человек. Поэтому за неточную цитату редакции отвечают строже, чем за неточный пересказ: человек может сказать «я этого не говорил», и запись разговора покажет, кто прав.',
        'A quote is the one place in a news story where the person speaks, not the newsroom. That is why newsrooms answer for an inaccurate quote more strictly than for an inaccurate paraphrase: the person can say “I never said that”, and the recording will show who is right.') },
      { id: 'rules', kind: 'text', step: 'explain', body: bi(
        'Прямая речь стоит в кавычках и передаёт слова человека дословно. Её берут, когда важно, как именно человек сказал: обещание, признание вины, живая подробность, которая в пересказе пропадёт. Цифры, даты и сухие сведения удобнее передать косвенной речью, без кавычек: «по словам директора, ремонт закончат к ноябрю». Косвенная речь тоже должна быть точной, но в ней можно сократить и переставить слова, а в прямой нельзя.\n\nСамая коварная ошибка — цитата, которая дословна, но вырвана из фразы. Если директор сказала «если город оплатит ночную смену, мы закончим к ноябрю», то цитата «мы закончим к ноябрю» состоит из её слов, но превращает условное обещание в твёрдое. Через полгода, когда мост не откроется, читатели обвинят директора во лжи, а виновата будет редакция. Условие, оговорку и «но» оставляют рядом с цитатой, в самой цитате или в пересказе. Глагол речи при цитате выбирают по правилам прошлого урока: «сказала», «объяснила», а не «призналась».',
        'Direct speech goes in quotation marks and gives the person’s words exactly. Use it when how something was said matters: a promise, an admission, a vivid detail that a paraphrase would kill. Figures, dates and dry information read better as indirect speech, without quotation marks: “the head of the company said the work would be finished by November”. Indirect speech must be accurate too, but you may shorten and reorder the words; in direct speech you may not.\n\nThe most treacherous error is a quote that is word for word but cut out of its sentence. If the head of a company said “if the city pays for a night shift, we will finish by November”, the quote “we will finish by November” uses her words but turns a conditional promise into a firm one. Six months later, when the bridge is still closed, readers will call her a liar, and the fault will be the newsroom’s. The condition, the caveat or the “but” stays next to the quote, inside it or in the paraphrase. The speech verb follows the rules of the previous lesson: “said” or “explained”, not “admitted”.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.quote' },
    ],
  }),
  lesson({
    id: 'journalist-1.quotes-write',
    title: bi('Практика: новость по расшифровке выступления', 'Practice: a story from a transcript'),
    summary: bi('Написать новость по расшифровке выступления: выбрать цитату, пересказать числа и не потерять условие и отрицание.', 'Write a story from a transcript: choose a quote, paraphrase the figures and keep the condition and the negation.'),
    minutes: 50,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'В уроке о цитатах вы писали абзац с одной цитатой. Теперь у вас расшифровка целого выступления, а в ней две ловушки, на которых ошибаются и опытные репортёры: условие, которое легко отрезать от обещания, и отрицание, которое легко потерять. Тренажёр сверит каждую цитату с расшифровкой слово в слово, проверит, что ни цитаты, ни пересказ не меняют смысла сказанного, и найдёт глаголы, которые оценивают говорящего.',
        'In the lesson on quotes you wrote a paragraph with one quote. Now you have the transcript of a whole speech, with two traps that catch experienced reporters too: a condition that is easy to cut off a promise, and a negation that is easy to lose. The trainer checks every quote against the transcript word for word, checks that neither the quotes nor the paraphrase change the meaning, and finds verbs that judge the speaker.') },
      write('w.quotes'),
    ],
  }),
  lesson({
    id: 'journalist-1.lede',
    title: bi('Как сообщить главное в первой фразе', 'The lede: the news in the first sentence'),
    summary: bi('Из каких вопросов складывается лид, какие лиды не работают и как написать лид за полторы минуты.', 'Which questions a lede answers, which ledes do not work, and how to write one in ninety seconds.'),
    minutes: 30,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Во [вводном курсе](#/course/journalist-0) вы уже писали лид, первую фразу новости, которая несёт главное. Здесь разберём, почему одни лиды работают, а другие нет. Лид проверяют пятью вопросами: что случилось, с кем, где, когда и откуда это известно. На шестой вопрос, «почему», отвечают в лиде, если ответ короткий, а если длинный, то во втором абзаце.',
        'In the [introductory course](#/course/journalist-0) you already wrote a lede, the first sentence of a news story, which carries the news. This lesson looks at why some ledes work and others do not. A lede is tested with five questions: what happened, to whom, where, when, and how we know. The sixth, why, is answered in the lede if the answer is short, and otherwise in the second paragraph.') },
      { id: 'errors', kind: 'text', step: 'explain', body: bi(
        'У слабых лидов бывает несколько типичных ошибок. Лид-календарь начинается с того, что «состоялось заседание» или «прошла встреча»: заседание проходит каждую неделю, а новость в том, что на нём решили. Лид-загадка задаёт читателю вопрос, хотя тот пришёл за ответом. В перегруженный лид втиснуты пять фактов, и ни один не запоминается. Бывает, что главное спрятано в конце длинной фразы, за названием зала и датой ремонта. А лид без источника звучит уверенно, но не говорит, откуда редакция это знает.\n\nНе каждую новость открывают прямым лидом. В репортаже и истории о человеке лид бывает отложенным: текст начинается со сцены, а главное сообщают во втором или третьем абзаце. Для срочной новости, которую читают с телефона на ходу, отложенный лид почти всегда ошибка. В тренажёре после разбора чужих лидов вы напишете два своих лида: о решении совета и о закрытом катке.',
        'Weak ledes share a few typical problems. A calendar lede opens with “a meeting was held”: the council meets every week, and the news is what it decided. A riddle lede asks the reader a question when they came for an answer. An overloaded lede crams in five facts and none of them sticks. Sometimes the news is hidden at the end of a long sentence, behind the name of the room and the date of its refurbishment. And a lede without a source sounds confident but does not say how the newsroom knows.\n\nNot every story opens with a straight lede. A feature or a profile may use a delayed lede: the text opens with a scene, and the news comes in the second or third paragraph. For breaking news read on a phone on the move, a delayed lede is almost always a mistake. In the trainers you first judge other people’s ledes and then write your own, this time about a council decision and a closed ice rink.') },
      drill('news1.lede-errors'),
      { id: 'timed', kind: 'widget', step: 'practice', widget: 'news.lede', props: { items: ['lede.fare', 'lede.rink'] } },
    ],
  }),
  lesson({
    id: 'journalist-1.lede-write',
    title: bi('Практика: три слабых лида', 'Practice: three weak ledes'),
    summary: bi('Переписать лид-календарь, лид-загадку и лид, где главное спрятано за подробностями.', 'Rewrite a calendar lede, a riddle lede and a lede that buries the news in detail.'),
    minutes: 40,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Редакторы чаще переписывают чужие лиды, чем пишут свои с нуля: новичок приносит текст, где главное спрятано в конце, или начинает новость о решении комиссии с того, что заседание состоялось. Здесь три таких лида, по одному на каждую ошибку из урока: календарь, загадка и главное, спрятанное за подробностями. Для каждого лида даны факты, из которых он написан. Тренажёр проверит каждый новый лид отдельно, а нейросеть оценит все три вместе.',
        'Editors rewrite other people’s ledes more often than they write their own from scratch: a beginner brings a text with the news at the end, or opens a story about a committee decision by saying that a meeting took place. Here are three such ledes, one for each error from the lesson: the calendar, the riddle and the news buried in detail. Each comes with the facts it was written from. The trainer checks each new lede separately, and the AI grades all three together.') },
      write('w.ledes'),
    ],
  }),
  lesson({
    id: 'journalist-1.structure',
    title: bi('Из чего состоит новость', 'How a news story is built'),
    summary: bi('Лид, второй абзац, цитата, подробности и предыстория: порядок, который позволяет сократить текст с конца, и случаи, когда пирамиду нарушают.', 'Lede, second paragraph, quote, details and background: an order that lets the story be cut from the bottom, and when to break it.'),
    minutes: 35,
    sections: [
      { id: 'parts', kind: 'text', step: 'explain', body: bi(
        'Во [вводном курсе](#/course/journalist-0) вы расставляли абзацы перевёрнутой пирамидой: главное наверху, подробности ниже, чтобы текст можно было сократить с конца. У новостной заметки обычно пять частей, и стоят они в таком порядке. Лид сообщает главное. Второй абзац отвечает на вопрос, который у читателя появится сразу после лида: что это значит для него, кого касается, сохранятся ли льготы. Третьим часто идёт цитата человека, который принял решение или пострадал от него: она добавляет голос и объясняет причины. Затем идут подробности и мнения других сторон, например тех, кто голосовал против. В конце стоит предыстория: что было раньше и как часто такое случается.\n\nТакой порядок не догма, но у него есть проверка. Отрежьте от текста последний абзац, потом ещё один: если после каждого сокращения читатель по-прежнему знает главное, порядок верный. Если же после сокращения из текста пропали сведения о том, кого касается решение, значит, этот абзац стоит слишком низко.',
        'In the [introductory course](#/course/journalist-0) you arranged paragraphs as an inverted pyramid: the main facts on top and the details below, so the story can be cut from the bottom. A news story usually has five parts, in this order. The lede gives the news. The second paragraph answers the question readers will ask straight after the lede: what does it mean for me, whom does it affect, do the discounts stay. A quote often comes third, from whoever made the decision or was hit by it; it adds a voice and explains the reasons. Then come the details and the other sides’ views, such as those who voted against. The background comes last: what happened before and how often this happens.\n\nThe order is not dogma, but it can be tested. Cut the last paragraph, then another: if after each cut readers still know the main point, the order is right. If a cut loses whom the decision affects, that paragraph is too low.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.pyramid', props: { item: 'pyramid.fare' } },
      { id: 'break', kind: 'text', step: 'explain', body: bi(
        'Перевёрнутую пирамиду нарушают сознательно, когда другая форма лучше служит читателю. В репортаже и очерке о человеке текст начинают со сцены, а главное сообщают во втором или третьем абзаце: такую форму называют отложенным лидом. Когда читателю важно не только то, чем всё кончилось, но и то, как это происходило, например в истории о долгом судебном деле или о ночи, когда спасатели выводили людей из горящего дома, берут смешанную форму, которую иногда называют «песочными часами». Главное сообщают в лиде, как в пирамиде, а затем рассказывают события по порядку. Срочную новость, которую читают на ходу, по-прежнему пишут пирамидой, потому что у читателя нет времени читать сцену, прежде чем он узнает главное.',
        'The inverted pyramid is broken on purpose when another form serves readers better. A feature or a profile opens with a scene and gives the news in the second or third paragraph: this is called a delayed lede. When readers care not only about how things ended but also about how they unfolded, as in a long court case or a night when rescuers got people out of a burning building, a mixed form, sometimes called the hourglass, is used. The news goes in the lede, as in a pyramid, and then the events are told in order. Breaking news read on the move is still written as a pyramid, because readers have no time to wait for a scene.') },
      drill('news1.forms', 'forms'),
    ],
  }),
  lesson({
    id: 'journalist-1.structure-write',
    title: bi('Практика: новость, которую можно сократить', 'Practice: a story that can be cut'),
    summary: bi('Написать новость из четырёх и более абзацев по убыванию важности и проверить её сокращением снизу.', 'Write a story of four or more paragraphs in order of importance and test it by cutting from the bottom.'),
    minutes: 55,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Во [вводном курсе](#/course/journalist-0) вы расставляли готовые абзацы, а теперь напишете их сами. Тренажёр проверит, что главное стоит в первых абзацах, а предыстория в конце, что у причины решения назван источник и что у торговцев, недовольных решением, есть свой голос. Затем он сократит ваш текст снизу по одному абзацу и покажет, какие важные сведения пропадают с каждым сокращением, так что вы сами увидите, где порядок нарушен.',
        'In the [introductory course](#/course/journalist-0) you arranged ready-made paragraphs; now you write them yourself. The trainer checks that the essentials are in the first paragraphs and the background at the end, that the reason for the decision has a source, and that the traders who oppose the decision have a voice. Then it cuts your story from the bottom one paragraph at a time and shows which important facts each cut loses, so you can see for yourself where the order breaks.') },
      write('w.structure'),
    ],
  }),
  lesson({
    id: 'journalist-1.numbers',
    title: bi('Числа в новостях', 'Numbers in the news'),
    summary: bi('Проценты и процентные пункты, «в разы», маленькие числа, среднее и медиана, расчёт на жителя и «до 5000 человек».', 'Percentages and percentage points, “times”, small numbers, mean and median, per-head rates and “up to 5,000 people”.'),
    minutes: 35,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Число в новости выглядит самым надёжным утверждением, и поэтому ошибка в нём опаснее всего: читатель ей верит. Большинство таких ошибок не арифметические, а смысловые. Автор посчитал верно, но выбрал не ту цифру или подал её так, что читатель понял неверно.',
        'A number looks like the most solid claim in a story, which is why an error in it does the most damage: readers believe it. Most such errors are not arithmetic but about meaning. The writer calculated correctly but chose the wrong figure, or presented it so that readers misread it.') },
      { id: 'rules', kind: 'text', step: 'explain', body: bi(
        'Число в новости может быть неверным, а может быть верным, но вводить в заблуждение. Неверное число не сходится с источником или посчитано с ошибкой. Число, которое вводит в заблуждение, само по себе правильно, но подано так, что читатель сделает неверный вывод: например, «вдвое» о росте с двух случаев до четырёх. Рост в процентах считают от старого значения: если проезд стоил 50 нордов, а стал 56, он подорожал на 6 ÷ 50 = 0,12, то есть на 12 %. Во сколько раз выросло число, считают делением нового значения на старое: смета, которая выросла с 60 до 84 млн, выросла в 84 ÷ 60 = 1,4 раза, то есть на 40 %. Норд — денежная единица той вымышленной страны, в которой находится Нордвик. Когда меняется сама доля, например безработица выросла с 4 до 6 %, разницу называют процентными пунктами: доля выросла на 2 процентных пункта, или на 50 %. Фраза «выросла на 2 %» здесь ошибочна, хотя её пишут постоянно.\n\nКогда речь идёт о маленьких числах, слова «вдвое» и «в разы» пугают читателя, но ничего ему не сообщают: две кражи в ноябре и четыре в декабре — это не волна преступности. В таких случаях пишут сами числа. Среднее тянут вверх несколько больших значений: если пяти директорам удвоили зарплату, а трёмстам работникам нет, средняя зарплата вырастет, хотя у большинства ничего не изменилось. Медиана, то есть значение посередине списка, покажет это честнее. Районы и города разного размера сравнивают в расчёте на жителя, например на 1000 жителей, иначе в большом районе всегда «больше» всего. Если же оценки расходятся, как у полиции и организаторов митинга, дают обе цифры с источниками, а не «до 5000 человек».',
        'A number in a story can be wrong, or it can be right but misleading. A wrong number does not match its source or was miscalculated. A misleading number is correct in itself but presented so that readers draw the wrong conclusion, such as “doubled” for a rise from two cases to four. Percentage growth is measured from the old value: if a fare was 50 nords and is now 56, it rose by 6 ÷ 50 = 0.12, that is, by 12%. How many times larger a number has become is found by dividing the new value by the old one: an estimate that grew from 60 to 84 million is 84 ÷ 60 = 1.4 times the old one, that is, 40% higher. The nord is the currency of the fictional country where Nordwick lies. When a rate itself changes, for example unemployment rising from 4% to 6%, the difference is in percentage points: the rate rose by 2 percentage points, or by 50%. “Rose by 2%” is wrong here, though it is written all the time.\n\n“Doubled” and “several times” alarm readers and say nothing when the numbers are small: two burglaries in November and four in December are not a crime wave. In such cases, give the numbers themselves. A few large values pull the mean up: if five directors have their pay doubled and three hundred workers do not, mean pay rises although nothing changed for most people. The median, the value in the middle of the list, shows that more fairly. Districts and towns of different size are compared per head, for example per 1,000 residents, or the bigger district always has “more” of everything. Finally, when estimates differ, as between the police and a rally’s organisers, give both figures with their sources, not “up to 5,000 people”.') },
      drill('news1.numbers'),
    ],
  }),
  lesson({
    id: 'journalist-1.numbers-write',
    title: bi('Практика: новость с числами', 'Practice: a story with numbers'),
    summary: bi('Написать новость по справке полиции: процент, процентный пункт, расчёт на 1000 жителей и маленькие числа.', 'Write a story from police figures: percentages, percentage points, rates per 1,000 residents and small numbers.'),
    minutes: 50,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Справка с числами — частый повод для новости и такой же частый повод для поправки. В этой справке спрятаны четыре ловушки из урока о числах: процент и процентный пункт, «вдвое» на маленьких числах, сравнение районов разного размера и рост, который легко посчитать не от того значения. Тренажёр проверит, что вы назвали нужные числа и не попали ни в одну ловушку, а нейросеть оценит, поймёт ли читатель, много краж или мало.',
        'A set of figures is a common reason for a story and an equally common reason for a correction. These figures hide four traps from the lesson on numbers: percentages and percentage points, “doubled” with small numbers, comparing districts of different size, and a rise that is easy to measure from the wrong base. The trainer checks that you give the numbers that matter and fall into none of the traps, and the AI grades whether readers can tell if the numbers are large or small.') },
      write('w.numbers'),
    ],
  }),
  lesson({
    id: 'journalist-1.headlines',
    title: bi('Как написать заголовок новости', 'Headlines'),
    summary: bi('Каким должен быть заголовок новости, что добавляет подзаголовок, чем вредит кликбейт, почему заголовок-вопрос почти всегда обман и как редакции сравнивают два заголовка.', 'What a news headline must do, what the subhead adds, how clickbait does harm, why a question headline is nearly always a trick, and how newsrooms compare two headlines.'),
    minutes: 45,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Большинство людей видят только заголовок: в ленте соцсети, в поиске, в уведомлении на телефоне. Для них заголовок и есть вся новость. Поэтому заголовок должен быть точным сам по себе, без текста под ним, и не обещать больше, чем в тексте есть.',
        'Most people see only the headline: in a social feed, in search results, in a phone notification. For them the headline is the whole story. So a headline must be accurate on its own, without the text below it, and must not promise more than the story delivers.') },
      { id: 'rules', kind: 'text', step: 'explain', body: bi(
        'Хороший новостной заголовок сообщает главное, обычно с глаголом: «Проезд в автобусах подорожает с 1 марта на 12 %». Он короткий, не длиннее 80 знаков, то есть занимает на экране телефона не больше двух строк, и в нём нет оценок, восклицаний и эмодзи. Есть и заголовки, которые верны, но ничего не сообщают, например «Городской совет провёл очередное заседание»: читатель не узнаёт из них, ради чего стоит читать дальше. Кликбейтом называют заголовок-приманку: он прячет новость, чтобы читатель щёлкнул по ссылке, например «Вы не поверите, сколько будет стоить проезд». Такой приём срабатывает один раз, а потом читатель перестаёт верить изданию. Заголовок-вопрос вроде «Проезд подорожает вдвое?», на который текст отвечает «нет», позволяет сказать неправду, формально её не утверждая, и редакторы не любят его по той же причине, что и кликбейт: он подрывает доверие к изданию.\n\nЗаголовок, который противоречит тексту, — такая же ошибка, как неверная цифра в тексте, и её исправляют поправкой. Слух в заголовке нельзя подавать как факт даже со ссылкой: заголовок «Бассейн закрывают навсегда» читатель запомнит, а опровержение в третьем абзаце не прочтёт. ',
        'A good news headline states the main point, usually with a verb: “Bus fares to rise 12% from 1 March”. It is short, no longer than 80 characters, which is at most two lines on a phone, and has no judgements, exclamations or emoji. Some headlines are true but say nothing, such as “City council holds another meeting”: readers learn nothing that would make them read on. Clickbait is a headline used as bait: it hides the news to make readers click, as in “You won’t believe what a bus ride will cost”. The trick works once; after that readers stop trusting the site. A question headline such as “Will bus fares double?”, which the story answers with “no”, suggests something false without actually saying it, and editors dislike it for the same reason as clickbait: it erodes trust in the site.\n\nA headline that contradicts the story is an error just like a wrong figure in the text, and it is fixed with a correction. A rumour must not appear in a headline as fact, even attributed: readers will remember “Pool closing for good” and never read the denial in the third paragraph. ') },
      { id: 'subhead', kind: 'text', step: 'explain', body: bi(
        'Под заголовком обычно стоит подзаголовок: одна-две строки, которые сообщают второе по важности, например кого касается решение или что останется прежним. Подзаголовок не повторяет заголовок другими словами, иначе читатель потратит время и ничего нового не узнает. Для уведомления на телефон новость сокращают ещё сильнее: в нём остаются предмет новости и день, с которого всё изменится, а подробности читатель узнает, когда откроет материал.\n\nСначала вы разберёте заголовки к одной новости, затем напишете свой, и нейросеть оценит его точность и ясность, подкрепив оценку цитатой.',
        'Below the headline there is usually a subhead (British papers call it a standfirst): a line or two giving the second most important point, such as whom the decision affects or what stays the same. A subhead does not repeat the headline in other words, or readers spend time and learn nothing new. A push notification cuts the story down even further: it keeps what the story is about and the day the change takes effect, and readers get the details when they open the story.\n\nFirst you judge headlines for one story, then write your own, and the AI grades its accuracy and clarity, backing each score with a quote.') },
      drill('news1.headline-errors'),
      { id: 'desk', kind: 'widget', step: 'practice', widget: 'news.headline' },
      { id: 'ab', kind: 'text', step: 'explain', body: bi(
        'Многие редакции проверяют заголовки на читателях: показывают одной половине аудитории один вариант, другой — второй, и смотрят, какой открывают чаще. Такая проверка называется A/B-тестом. Опасность в том, что по одним щелчкам почти всегда побеждает приманка. Поэтому редакция смотрит ещё и на то, сколько людей узнали новость из заголовка, не открывая её, и сколько открыли и разочаровались. Ниже вы сравните два своих заголовка на модели читателей и увидите, как это выглядит.',
        'Many newsrooms test headlines on readers: they show one variant to half the audience and another to the other half, and see which gets opened more. This is called an A/B test. The danger is that on clicks alone bait nearly always wins. So a newsroom also looks at how many people learned the news from the headline without opening the story, and how many opened it and were let down. Below you compare two headlines of your own on a reader model and see what that looks like.') },
      { id: 'abtest', kind: 'widget', step: 'practice', widget: 'news.abtest' },
    ],
  }),
  lesson({
    id: 'journalist-1.headlines-write',
    title: bi('Практика: заголовок, подзаголовок и уведомление', 'Practice: headline, subhead and notification'),
    summary: bi('Написать к одной новости заголовок, подзаголовок и уведомление на телефон.', 'Write a headline, a subhead and a phone notification for one story.'),
    minutes: 40,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Одну и ту же новость читатель встречает в трёх видах: как заголовок на главной странице сайта, как подзаголовок под ним и как уведомление на экране телефона. У каждой строки своя длина и своя работа. Тренажёр проверит, что заголовок сообщает главное и не повторяет слух, что подзаголовок добавляет новое, а не пересказывает заголовок, и что уведомление коротко говорит, о чём новость и с какого дня начнутся перемены.',
        'Readers meet the same story in different places: a headline on the home page, a subhead below it, a push notification on a phone screen. Each line has its own length and its own job. The trainer checks that the headline states the news and does not repeat the rumour, that the subhead adds something instead of restating the headline, and that the notification says briefly what the story is about and when the change takes effect.') },
      write('w.headlines'),
    ],
  }),
  lesson({
    id: 'journalist-1.updates',
    title: bi('Обновления и поправки', 'Updates and corrections'),
    summary: bi('Что делать, когда события пошли дальше, когда ошиблась редакция и когда ложна вся основа материала.', 'What to do when events move on, when the newsroom made a mistake, and when the whole basis of a story is false.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Новость на сайте не застывает после публикации. Пожар потушили, число пострадавших выросло, мэрия перенесла дату, и материал нужно менять. А иногда выясняется, что ошиблась сама редакция. От того, как издание обращается с изменениями, зависит, будут ли ему верить в следующий раз.',
        'A news story on a website does not freeze once it is published. The fire is put out, the number of injured rises, the city hall moves a date, and the story has to change. And sometimes it turns out the newsroom itself got something wrong. How an outlet handles changes decides whether readers trust it next time.') },
      { id: 'kinds', kind: 'text', step: 'explain', body: bi(
        'Обновление пишут, когда материал был верен, а события пошли дальше. Новое добавляют в начало текста и ставят отметку «обновлено» со временем, чтобы читатель видел, что изменилось. Поправку пишут, когда в опубликованном тексте оказалась ошибка: неверное число, перепутанное имя, заголовок, который противоречит тексту. Неважно, ошибся ли сам репортёр или ошибку принёс источник, например ведомство, которое потом исправило свой пресс-релиз: читатель получил неверные сведения от издания, и издание должно его об этом известить. В таком случае в поправке можно сказать, откуда взялась ошибка: «В первой версии говорилось, что ремонт моста обойдётся в 12 млн нордов. Это число было неверным в пресс-релизе департамента транспорта, на самом деле ремонт обойдётся в 21 млн». Ошибку исправляют, а внизу материала объясняют, что было неверно и как правильно. Исправлять ошибку незаметно нельзя: читатели, которые видели неверную версию, должны узнать, что она была неверной. Уточнение нужно, когда факты верны, но формулировка двусмысленна и читатели поняли её по-разному.\n\nЕсли ложной оказалась основа материала, например документ, на котором он построен, исправить одну фразу нельзя. Материал снимают или заменяют объяснением, что произошло, но не удаляют так, будто его не было. Несогласие читателя с событием, о котором вы написали, не повод менять материал: его мнение можно опубликовать как письмо. Ответ человека, которого материал обвиняет, лучше получить до публикации, а если он пришёл позже, его дописывают как обновление.',
        'An update is for when the story was right and events moved on. The new facts go at the top, marked “updated” with the time, so readers see what changed. A correction is for when the published story turns out to contain an error: a wrong number, a mixed-up name, a headline that contradicts the story. It makes no difference whether the reporter made the mistake or a source did, such as a department that later corrects its press release: readers got wrong information from the outlet, and the outlet must tell them. The correction may then say where the error came from: “An earlier version of this story said the bridge repairs would cost 12 million nords. The figure was wrong in the transport department’s press release; the repairs will cost 21 million.” The error is fixed, and a note at the bottom says what was wrong and what is right. Fixing an error without a note is not allowed: readers who saw the wrong version need to learn that it was wrong. A clarification is for when the facts are right but the wording is ambiguous and readers took it in different ways.\n\nIf the basis of a story turns out to be false, such as the document it rests on, fixing one sentence is not enough. The story is withdrawn or replaced with an explanation of what happened, never deleted without a trace. A reader disagreeing with the event you reported is no reason to change the story; their view can run as a letter. The response of someone the story accuses is best obtained before publication; if it arrives later, it is added as an update.') },
      drill('news1.corrections'),
    ],
  }),
  lesson({
    id: 'journalist-1.updates-write',
    title: bi('Практика: обновление и поправка', 'Practice: an update and a correction'),
    summary: bi('Обновить утреннюю новость новыми сведениями и написать поправку к ошибке, которую сделала редакция.', 'Update a morning story with new information and write a correction for the newsroom’s error.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Утренняя новость к вечеру устарела, и в ней к тому же нашлась ошибка. Такое случается в любой редакции, и читатели судят издание не по тому, что оно ошиблось, а по тому, как оно исправило ошибку. Вам нужно сделать две разные вещи: обновить текст, потому что события пошли дальше, и написать поправку, потому что ошиблась редакция. Тренажёр проверит, что новое стоит наверху и отмечено, что неверное число исправлено в тексте и что поправка называет, что было неверно и как правильно.',
        'By the evening the morning story is out of date, and an error has turned up in it as well. This happens in every newsroom, and readers judge an outlet not by whether it makes mistakes but by how it fixes them. You need to do two different things: update the story, because events moved on, and write a correction, because the newsroom got something wrong. The trainer checks that the new information is on top and marked, that the wrong figure is fixed in the text, and that the correction says what was wrong and what is right.') },
      write('w.update'),
    ],
  }),
  lesson({
    id: 'journalist-1.test',
    title: bi('Итоговое задание, часть 1: новость для тестового в редакцию', 'Final assignment, part 1: a newsroom test story'),
    summary: bi('Новость из четырёх материалов со слухом, обвинением и сметой, как в настоящем тестовом задании.', 'A news story from four materials with a rumour, an accusation and an estimate, as in a real newsroom test.'),
    minutes: 60,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi(
        'Городские издания часто дают соискателю тестовое задание: пакет материалов и час на новость. Редактор смотрит не на красоту слога, а на то, чему был посвящён этот курс. Есть ли главное в первой фразе и назван ли источник? Не подан ли слух как факт? Верно ли посчитаны числа? Дословны ли цитаты и не оценивает ли автор людей глаголами? Получила ли слово сторона, которую обвиняют? Нет ли в тексте оценок, восклицаний и обращений к читателю?\n\nВ этом задании вы пишете новость о закрытии школы на ремонт по четырём материалам. Тренажёр проверит всё, что можно проверить точно, и покажет, какое правило нарушено и в какой фразе. Затем нейросеть оценит порядок абзацев, ясность и беспристрастность по отношению к сторонам, подкрепив каждую оценку цитатой из вашего текста. Черновик сохраняется, пока вы пишете, так что задание можно отложить и вернуться к нему. Урок засчитывается, когда новость проходит все проверки тренажёра. После этого откройте вторую часть задания: через два дня после публикации придут новые факты, и новость придётся обновить.',
        'City news sites often give applicants a test: a set of materials and an hour to write a story. The editor looks not at fine writing but at what this course was about. Is the news in the first sentence, with its source? Is any rumour stated as fact? Are the numbers right? Are quotes word for word, and does the writer avoid judging people with verbs? Does the accused side get its say? Is the text free of judgements, exclamations and appeals to readers?\n\nIn this assignment you write a story about a school closing for repairs from four materials. The engine checks everything that can be checked exactly and shows which rule was broken and in which sentence. Then the AI grades the order of paragraphs, clarity and fairness, backing each score with a quote from your text. Your draft is saved as you type, so you can put the assignment aside and come back to it. The lesson counts as done when the story passes all the engine’s checks. Then open part 2 of the assignment: two days after publication new facts arrive, and the story has to be updated.') },
      { id: 'desk', kind: 'widget', step: 'practice', widget: 'news.story' },
    ],
  }),
  lesson({
    id: 'journalist-1.test-update',
    title: bi('Итоговое задание, часть 2: обновление после публикации', 'Final assignment, part 2: updating the published story'),
    summary: bi('Через два дня после публикации пришли новые факты: обновить новость о школе и, если нужно, написать поправку.', 'Two days after publication new facts arrive: update the school story and, if needed, write a correction.'),
    minutes: 55,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi(
        'В редакции работа над новостью не кончается публикацией. Через два дня после того, как вышла ваша новость о школе № 14, управление образования перенесло дату закрытия и сообщило, что в его пресс-релизе было неверное число учеников, а директор школы Марта Ли перенесла отправление автобуса. Обновите материал так, как сделал бы опытный репортёр. Новые сведения нужно внести в текст, чтобы он не противоречил сам себе, а сверху поставить отметку об обновлении. Если в опубликованной версии было число, которое оказалось неверным, внизу нужна поправка, даже если ошибку принёс источник, а если такого числа не было, поправка не нужна.\n\nТренажёр сверит обновлённый текст с новыми материалами и снова проверит всё, что проверял в первой части, а нейросеть оценит, видно ли читателю, что изменилось, и честно ли названа ошибка. Тренажёр берёт текст, который прошёл проверки первой части, поэтому начать можно только после неё.',
        'In a newsroom, work on a story does not end with publication. Two days after your story about School No. 14 came out, the education department moved the closing date and said its press release had the wrong number of pupils, and the head teacher, Marta Lee, moved the bus for older pupils. Update the story as an experienced reporter would. Work the new information into the text so that it does not contradict itself, and put an update line at the top. If the published version had a figure that turned out to be wrong, add a correction at the bottom, even if the error came from a source; if it had no such figure, no correction is needed.\n\nThe trainer checks the updated text against the new materials and runs all the part 1 checks again, and the AI grades whether readers can see what changed and whether the error is named honestly. The trainer works on the text that passed part 1, so this part opens only after it.') },
      { id: 'desk', kind: 'widget', step: 'practice', widget: 'news.update' },
    ],
  }),
];

const block: Block = {
  id: 'journalist-1',
  order: 1101,
  hidden: true,
  title: bi('Новости', 'News'),
  summary: bi(
    'Курс 1 профессии «Журналист»: что делает событие новостью, факт, мнение и слух, атрибуция и цитаты, лид и структура заметки, числа, заголовки и подзаголовки, обновления и поправки. К каждой теме есть письменное задание, а в конце — тестовое задание из двух частей: новость и её обновление после новых фактов.',
    'Course 1 of the journalist profession: what makes news, fact, opinion and rumour, attribution and quotes, the lede and the structure of a story, numbers, headlines and subheads, updates and corrections. Every topic has a writing task, and the course ends with a two-part test assignment: a story and its update after new facts.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Первое знакомство с журналистикой', 'First contact with journalism'),
    intermediate: bi('Пишете тексты, но не новости', 'You write, but not news'),
    experienced: bi('Работали в редакции', 'You have worked in a newsroom'),
  },
  modules: [{ title: bi('Курс 1. Новости', 'Course 1. News'), lessons: JOURNALIST1_LESSONS.map((l) => l.id) }],
  lessons: JOURNALIST1_LESSONS.map((l) => l.id),
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: JOURNALIST1_LESSONS });
