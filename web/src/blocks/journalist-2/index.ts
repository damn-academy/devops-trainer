// Course 2 of the hidden journalist profession, «Источники и интервью» /
// "Sources and interviews" (plan: ~/projects/damn-academy/journalist-profession/
// PLAN.ru.md, course 2): the map of sources, the terms of a conversation (on
// the record, without a name, off the record, embargoes), preparing questions,
// evasive and hostile interviewees, children and victims, and the accuracy of
// a transcript. The course follows one story in Nordwick, the fictional city of
// courses 0 and 1: the Old Footbridge is closed overnight. Every theory lesson
// has a drill and is followed by a writing task (news.write); two lessons
// hold scripted interviews (news.interview). The course opens with a short
// history segment, as every course of the profession does. Not in the catalog
// (hidden: true); reachable by #/profession/journalist and
// #/course/journalist-2. The Russian and English halves are full versions of
// the same lessons.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson } from '../../core/types';
import { SOURCES2 } from './sources';

function lesson(l: Omit<Lesson, 'block' | 'tier' | 'introduces' | 'uses' | 'sources'> & { topic: keyof typeof SOURCES2 }): Lesson {
  const { topic, ...rest } = l;
  return { block: 'journalist-2', tier: 'core', introduces: [], uses: [], sources: SOURCES2[topic], ...rest };
}

const write = (task: string) => ({ id: 'write', kind: 'widget' as const, step: 'practice' as const, widget: 'news.write', props: { task } });
const drill = (set: string) => ({ id: 'trainer', kind: 'widget' as const, step: 'practice' as const, widget: 'news.drill', props: { set } });
const interview = (id: string) => ({ id: 'interview', kind: 'widget' as const, step: 'practice' as const, widget: 'news.interview', props: { interview: id } });

export const JOURNALIST2_LESSONS: Lesson[] = [
  lesson({
    id: 'journalist-2.history',
    topic: 'history',
    title: bi('Как газеты начали брать интервью', 'How newspapers started interviewing people'),
    summary: bi('Откуда взялось газетное интервью, за что его ругали в XIX веке и что оно доказывает.', 'Where the newspaper interview came from, why it was attacked in the 19th century, and what it proves.'),
    minutes: 20,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Сегодня интервью кажется самым естественным жанром журналистики: репортёр спрашивает, человек отвечает. Но первые газеты обходились без него. Они печатали официальные сообщения, письма читателей и пересказы речей, а дословно записанный разговор репортёра с героем новости появился в американской прессе только в 1830–1850-х годах. Курс об источниках и интервью начинается с того, как это случилось, потому что споры о новом жанре и сегодня объясняют, чего от интервью можно ждать.',
        'Today the interview seems the most natural form in journalism: the reporter asks, the person answers. But the first newspapers did without it. They printed official announcements, readers’ letters and summaries of speeches, and a word-for-word record of a reporter’s conversation with the subject of a story appeared in the American press only between the 1830s and the 1850s. This course on sources and interviews starts with how that happened, because the arguments about the new form still explain what an interview can and cannot give you.') },
      { id: 'story', kind: 'text', step: 'explain', body: bi(
        'Одним из первых газетных интервью часто называют разговор Джеймса Гордона Беннетта, издателя нью-йоркской газеты The Herald, с хозяйкой дома, где в 1836 году убили молодую женщину Хелен Джуэтт. Беннетт сам пришёл на место, расспросил хозяйку и напечатал её ответы. Правда, часть историков считает, что этот разговор Беннетт выдумал, и доказать сегодня, что он был, нельзя. Через двадцать с лишним лет, в 1859 году, редактор New-York Tribune Хорас Грили поехал на Запад и в Солт-Лейк-Сити расспросил Бригама Янга, главу мормонской церкви. В газете разговор вышел в виде вопросов и ответов, и его считают одним из первых интервью в том виде, который знаком нам сегодня.\n\nНовый жанр приняли не все. В 1869 году нью-йоркский журнал The Nation написал, что интервью в том виде, как его тогда вели, — совместное изделие двух обманщиков, политикана и газетного репортёра. Критики считали такие интервью неточными и выгодными самому собеседнику: газета печатает его слова без проверки, а читатель принимает их за правду. Эта опасность никуда не делась, и поэтому в курсе вы будете не только задавать вопросы, но и решать, что из ответов можно публиковать и как проверить сказанное.\n\nИз этой истории следуют два правила. Первое: точная запись интервью доказывает только то, что человек сказал эти слова, а правдивы ли его слова, показывают документы и другие источники. Второе: интервью, от которого не осталось записи, не доказывает даже того, что разговор был. Записью считается и диктофон, и блокнот, если в нём отмечено, с кем, когда и где шёл разговор.',
        'One of the first newspaper interviews is often said to be James Gordon Bennett’s. In 1836 the publisher of the New York Herald went to the house where a young woman, Helen Jewett, had been murdered, questioned the woman who kept it and printed her answers. Some historians, though, believe Bennett made the conversation up, and today there is no way to prove it took place. More than twenty years later, in 1859, Horace Greeley, editor of the New-York Tribune, travelled west and in Salt Lake City questioned Brigham Young, the head of the Mormon church. The paper printed the conversation as questions and answers, and it is counted among the first interviews in the form we know today.\n\nNot everyone welcomed the new form. In 1869 the New York weekly The Nation wrote that the interview, “as at present managed”, was “the joint production of some humbug of a hack politician and another humbug of a newspaper reporter”. The critics found such interviews inaccurate and self-serving: the paper printed a person’s words unchecked, and readers took them for the truth. That danger has not gone away, which is why in this course you will not only ask questions but also decide which parts of the answers can be published and how to check what was said.\n\nThe story leaves two rules. First, an accurate record of an interview proves only that the person said these words; whether the words are true is shown by documents and other sources. Second, an interview that left no record does not even prove the conversation took place. A record can be a recording or a notebook, as long as it notes who you spoke to, when and where.') },
      drill('news2.history'),
    ],
  }),
  lesson({
    id: 'journalist-2.map',
    topic: 'map',
    title: bi('Карта источников: кто может это знать', 'A map of sources: who would know this'),
    summary: bi('Какие бывают источники, чем свидетель отличается от пересказчика, почему у каждого источника свой интерес и как составить план звонков до первого звонка.', 'What kinds of sources there are, how a witness differs from someone retelling, why every source has a stake, and how to plan your calls before the first one.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'В понедельник утром выясняется, что ночью закрыли старый пешеходный мост между Заречьем и центром Нордвика. На ограждении висит табличка дорожного управления, в городском чате выложили фото трещины, и там же пишут, что землю под мостом продают. Когда времени мало, легко позвонить первому человеку, чей номер нашёлся, и записать то, что он сказал. Опытный репортёр сначала пять минут думает: кто может знать ответ на каждый вопрос, откуда он это знает и что ему выгодно сказать. За эти пять минут становится ясно, кому звонить первым и чьи слова придётся проверять.',
        'On Monday morning word spreads that the Old Footbridge between Riverside and the centre of Nordwick was closed overnight. There is a roads department sign on the fence, a photo of a crack in a local group chat and a rumour that the land under the bridge is being sold. When time is short, it is tempting to call the first number you find and write down what you hear. An experienced reporter first spends five minutes thinking: who would know the answer to each question, how they know it, and what they would like to say. In those five minutes it becomes clear whom to call first and whose words will need checking.') },
      { id: 'kinds', kind: 'text', step: 'explain', body: bi(
        'Источники различаются тем, откуда они знают то, что говорят. Первичный источник видел событие сам или создал документ: инженер, который обследовал мост, акт обследования, рыбак, на глазах которого от опоры отвалился кусок бетона. Вторичный источник пересказывает чужие слова: пресс-секретарь, который излагает акт, сосед, который слышал от знакомого. Пересказ не обязательно неверен, но с каждым пересказом в нём больше чужих догадок, поэтому всегда спрашивайте: «Откуда вы это знаете? Видели сами?»\n\nДокументы обычно надёжнее слов: у акта есть дата, подписи и выводы, и его нельзя переформулировать после разговора. Но и документ проверяют: кто его подписал, когда он составлен, был ли подписавший на месте и совпадает ли написанное с тем, что видно на мосту. Акт, составленный задним числом или без выезда, бывает не надёжнее слухов. Многие документы открыты: протоколы заседаний, реестры собственности, контракты в реестре закупок. Другие можно запросить официально, и сам запрос, даже без ответа, становится фактом для материала.\n\nУ каждого источника свой интерес. Дорожному управлению выгодно показать, что оно заботится о безопасности, подрядчику — что он ни при чём, жителям — что им стало хуже. Интерес не делает источник лжецом, но говорит, что его слова нужно сверить с теми, у кого интерес другой, и с документами. Независимый специалист, например инженер, который не работает ни на управление, ни на подрядчика, оценит то, что стороны оценивают в свою пользу.\n\nДва источника подтверждают друг друга, только если они независимы. Два жителя, которые прочитали один и тот же пост в чате, — это один источник, повторённый дважды.\n\nАнонимное письмо или звонок без имени — не источник, а повод для проверки: вы не знаете, кто это и откуда он знает. Публиковать можно только то, что потом подтвердили документ или человек, который назвал себя и знает это из первых рук.',
        'Sources differ in how they know what they say. A primary source saw the event or created the document: the engineer who inspected the bridge, the inspection report itself, the angler who watched a chunk of concrete fall off the pier. A secondary source retells what others said: a press officer summarising the report, a neighbour who heard it from a friend. A retelling is not necessarily wrong, but each retelling adds other people’s guesses, so always ask: “How do you know? Did you see it yourself?”\n\nDocuments are usually more reliable than words: a report has a date, signatures and findings, and it cannot be rephrased after the conversation. But a document is checked too: who signed it, when it was drawn up, whether the signatory was on site and whether what it says matches what you can see on the bridge. A report backdated or written without a site visit can be no better than a rumour. Many documents are public: minutes of meetings, property registers, contracts in a procurement register. Others can be requested officially, and the request itself, even unanswered, becomes a fact for the story.\n\nEvery source has a stake. The roads department wants to show it cares about safety, the contractor that it is not to blame, residents that they are worse off. A stake does not make a source a liar, but it tells you to check their words against people with a different stake and against documents. An independent specialist, such as an engineer who works for neither the department nor the contractor, can assess what each side presents in its own favour.\n\nTwo sources confirm each other only if they are independent. Two residents who read the same post in a chat are one source counted twice.\n\nAn anonymous letter or an unnamed call is not a source but a lead: you do not know who it is or how they know. You can publish only what is later confirmed by a document or by a named person who knows it first-hand.') },
      drill('news2.map'),
    ],
  }),
  lesson({
    id: 'journalist-2.map-write',
    topic: 'map',
    title: bi('Практика: план источников', 'Practice: a source plan'),
    summary: bi('До первого звонка решить, у кого и где искать ответ на каждый вопрос редактора.', 'Before the first call, decide whom to ask and where to look for each of the editor’s questions.'),
    minutes: 40,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Редактор хочет к вечеру новость о закрытом мосте. Прежде чем звонить, составьте план, как это делают в редакции: для каждого вопроса назовите источник и объясните, почему он может знать ответ. Тренажёр проверит, что официальную причину вы узнаёте у ведомства, состояние моста — по документу, опасность трещины просите оценить независимого специалиста, а слух о земле собираетесь проверить по реестру, а не у автора поста. Нейросеть оценит, учли ли вы интересы источников.',
        'The editor wants a story about the closed bridge by tonight. Before you call anyone, make a plan as newsrooms do: for each question, name a source and say why it would know the answer. The trainer checks that you chose an authority for the official reason, a document for the state of the bridge, an independent specialist for the danger, and the land register rather than the author of the post for the land rumour. The AI grades whether you took the sources’ interests into account.') },
      write('w2.map'),
    ],
  }),
  lesson({
    id: 'journalist-2.terms',
    topic: 'terms',
    title: bi('Условия разговора: под запись, без имени, не для печати, эмбарго', 'Terms of a conversation: on the record, on background, off the record, embargoes'),
    summary: bi('О чём договариваются с источником до разговора, что можно публиковать на каждом из условий и что такое эмбарго.', 'What you agree with a source before talking, what each set of terms lets you publish, and what an embargo is.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Сотрудник мэрии говорит вам: «Только не пишите, что это я сказал». Что это значит: можно опубликовать сведения без его имени или нельзя публиковать вовсе? Если вы поймёте его не так, как он имел в виду, он потеряет работу, а вы источник, и с вами перестанут разговаривать другие. Поэтому об условиях разговора договариваются заранее и называют их так, чтобы обе стороны понимали одно и то же.',
        'A city hall employee tells you: “Just don’t write that I said this.” What does that mean: can you publish the information without his name, or not at all? If you understand him differently from what he meant, he loses his job, you lose a source, and others stop talking to you. That is why the terms of a conversation are agreed in advance and named so that both sides mean the same thing.') },
      { id: 'terms', kind: 'text', step: 'explain', body: bi(
        'Чаще всего редакции различают три условия, хотя названия и границы между ними в разных редакциях понимают по-разному. **Под запись** (on the record) значит, что сказанное можно публиковать и называть источник по имени и должности. С чиновниками, пресс-секретарями и всеми, кто привык говорить с прессой, это условие по умолчанию: если человек знает, что говорит с журналистом, и не поставил других условий, разговор идёт под запись. Человеку, который с прессой никогда не говорил, лучше сказать прямо, что его слова могут попасть в материал.\n\n**Без указания имени** (в английском on background или not for attribution; некоторые редакции различают эти два условия и добавляют четвёртое, deep background, когда сведения можно использовать, но ни на кого не ссылаться) значит, что сведения публикуют, но источник описывают так, чтобы его нельзя было узнать: «сотрудник управления», а не «один из двух инженеров отдела». В материале объясняют, почему имя не названо, например «попросил не называть его, потому что не уполномочен говорить с прессой». Многие редакции разрешают ссылаться на источник без имени, только если сведения важны и получить их под запись нельзя.\n\n**Не для печати** (off the record) значит, что сказанное нельзя публиковать ни с именем, ни без. Зачем тогда такой разговор? Он подсказывает, где искать: какой документ запросить, кого спросить под запись. Заранее спросите собеседника, можно ли искать подтверждение у других: некоторые редакции без такого согласия этого не делают. Если тот же факт потом подтвердит открытый источник или документ, публикуют его со ссылкой на них, а человека, говорившего не для печати, не упоминают.\n\nЭти слова разные люди понимают по-разному, поэтому уточняйте: «Вы имеете в виду, что я могу использовать это без вашего имени или не могу использовать вовсе?» И договаривайтесь до того, как сказаны слова. Если человек час говорил под запись, а в конце объявил всё сказанное не для печати, по общему правилу такое условие поставлено слишком поздно. Но решает это редактор, а не правило: с чиновником, который знает, как устроена работа прессы, просьбу обычно отклоняют, а человеку без такого опыта часто идут навстречу, особенно если публикация может ему навредить или поставить под угрозу его безопасность.\n\n**Эмбарго** — договорённость не публиковать материал до назначенного часа. Его ставят университеты, научные журналы, ведомства и компании, когда рассылают исследование или отчёт заранее, чтобы редакции успели разобраться и задать вопросы. Редакция, которая приняла эмбарго, ждёт назначенного часа или официального снятия эмбарго тем, кто его поставил, даже если другие его нарушили: издание, которое нарушает эмбарго, перестают включать в рассылку.',
        'Newsrooms most often distinguish three sets of terms, though different newsrooms draw the names and the lines between them differently. **On the record** means what is said can be published and the source named, with name and title. With officials, spokespeople and anyone used to the press, this is the default: if a person knows they are talking to a journalist and has set no other terms, the conversation is on the record. Someone who has never talked to the press should be told plainly that their words may appear in the story.\n\n**On background**, also called not for attribution (some newsrooms treat these as two different terms and add a fourth, deep background, where the information can be used but attributed to nobody), means the information is published but the source is described so that nobody can recognise them: “a department employee”, not “one of the two engineers in the department”. The story explains why the name is withheld, for example “asked not to be named because he is not authorised to speak to the press”. Many newsrooms allow an unnamed source only when the information matters and cannot be had on the record.\n\n**Off the record** means what is said cannot be published, with or without a name. Why have such a conversation at all? It tells you where to look: which document to request, whom to ask on the record. Ask in advance whether you may seek confirmation from others: some newsrooms do not without the source’s consent. If a public source or a document later confirms the same fact, it is published citing them, and the person who spoke off the record is not mentioned.\n\nPeople understand these terms differently, so check: “Do you mean I can use this without your name, or not use it at all?” And agree before the words are said. If a person talked on the record for an hour and then declared it all off the record, as a rule the request came too late. But that is an editor’s decision, not a fixed rule: an official who knows how the press works is usually turned down, while someone without that experience is often given way, especially if publishing could harm them or put their safety at risk.\n\nAn **embargo** is an agreement not to publish before a set time. Universities, scientific journals, agencies and companies set embargoes when they send out a study or a report in advance, so that newsrooms have time to understand it and ask questions. A newsroom that accepts an embargo waits for the set time, or for whoever set it to lift it, even if others break it: an outlet that breaks embargoes is dropped from the mailing list.') },
      drill('news2.terms'),
    ],
  }),
  lesson({
    id: 'journalist-2.terms-write',
    topic: 'terms',
    title: bi('Практика: новость по условиям разговора', 'Practice: a story under the terms of the conversation'),
    summary: bi('Написать новость, в которой каждое сведение использовано так, как договорились с источником.', 'Write a story in which every piece of information is used as agreed with its source.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Начальница транспортного управления рассказала вам на трёх разных условиях о том, что автобус вернётся в Заречье: часть под запись, часть без имени, часть не для печати. Вдобавок у вас есть открытый протокол совета и исследование университета под эмбарго. Тренажёр проверит, что вы использовали всё, что можно опубликовать сейчас, назвали источник у каждого утверждения и не опубликовали ничего, что обещали не публиковать.',
        'The head of the transport department told you about the bus returning to Riverside under three different sets of terms: part on the record, part on background, part off the record. You also have the council’s published minutes and an embargoed university study. The trainer checks that you used everything publishable now, gave a source for every claim and published nothing you promised not to.') },
      write('w2.terms'),
    ],
  }),
  lesson({
    id: 'journalist-2.questions',
    topic: 'questions',
    title: bi('Как подготовить вопросы к интервью', 'Preparing interview questions'),
    summary: bi('Что выяснить до разговора, какие вопросы открывают собеседника, какие закрывают и в каком порядке их задавать.', 'What to find out before the conversation, which questions open people up and which shut them down, and in what order to ask them.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'У вас десять минут телефонного разговора с заместителем начальника дорожного управления. Если вы начнёте с вопроса «Расскажите о ситуации с мостом», он потратит восемь минут на общие слова, и на главный вопрос времени не останется. Хорошее интервью готовят так же, как материал: сначала решают, что нужно узнать, потом пишут вопросы, которые это добудут.',
        'You have ten minutes on the phone with the deputy head of the roads department. If you open with “Tell me about the situation with the bridge”, he will spend eight minutes on generalities and leave no time for the key question. A good interview is prepared like a story: first decide what you need to learn, then write the questions that will get it.') },
      { id: 'kinds', kind: 'text', step: 'explain', body: bi(
        'Подготовка начинается с того, что уже известно: прочитайте всё, что опубликовано о мосте, табличку, сообщения пресс-службы, письма читателей. Тогда вы не потратите вопрос на то, что можно найти самому, и заметите, если собеседник скажет неправду.\n\nВопросы бывают разных видов, и у каждого своя работа. **Открытый** вопрос начинается со слов «почему», «как», «что произошло» и не позволяет ответить «да» или «нет»: человек объясняет своими словами, и вы слышите его версию. **Закрытый** вопрос требует ответа «да» или «нет»: «Вы читали акт от 2 ноября?» Он хорош, чтобы закрепить факт, от которого потом нельзя уйти, и плох в начале разговора, потому что уклончивый собеседник ответит «мы приняли меры».\n\nДва других вида вопросов мешают разговору. **Наводящий** вопрос подсказывает ответ, который хочет услышать репортёр: «Не кажется ли вам, что управление тянуло с ремонтом?» Чиновник от такого вопроса закроется, а согласие под нажимом ничего не стоит. Спросите, когда нашли трещины и когда начали ремонт, и даты покажут всё без вашей оценки. **Двойной** вопрос прячет два в одном: «Сколько стоит ремонт и кто за него заплатит?» Собеседник ответит на удобную половину и промолчит о второй.\n\nПорядок вопросов важен не меньше, чем их вид. Начинайте с простого и безопасного, на что собеседнику легко и приятно отвечать: так растёт доверие. Трудный вопрос задавайте, когда разговор уже идёт, но не в самом конце, чтобы на него хватило времени. Ближе к концу попросите документ, о котором шла речь. И заканчивайте вопросом «Что ещё важно, о чём не было вопроса?»: он часто приносит то, о чём вы не догадались.',
        'Preparation starts with what is already known: read everything published about the bridge, the sign, the press office’s statements, readers’ letters. Then you will not waste a question on what you could find yourself, and you will notice if the person says something untrue.\n\nQuestions come in different kinds, each with its own job. An **open** question starts with “why”, “how” or “what happened” and cannot be answered with “yes” or “no”: the person explains in their own words, and you hear their version. A **closed** question calls for “yes” or “no”: “Have you read the report of 2 November?” It is good for pinning down a fact that cannot be dodged later, and poor at the start of a conversation, because an evasive person will say “we have taken measures”.\n\nTwo other kinds of question get in the way. A **leading** question suggests the answer the reporter wants: “Don’t you think the department dragged its feet on the repair?” An official will clam up, and agreement under pressure is worth nothing. Ask when the cracks were found and when the repair started, and the dates will make the point without your judgement. A **double** question hides two in one: “How much will the repair cost, and who will pay?” The person answers the convenient half and says nothing about the other.\n\nThe order matters as much as the kind. Start with easy, safe questions the person is glad to answer: that builds trust. Ask the hard question once the conversation is under way, but not at the very end, so that there is time for it. Towards the end, ask for the document you talked about. And finish with “What haven’t I asked that matters?”: it often brings out what you had not thought of.') },
      drill('news2.questions'),
    ],
  }),
  lesson({
    id: 'journalist-2.questions-write',
    topic: 'questions',
    title: bi('Практика: вопросы к интервью', 'Practice: questions for an interview'),
    summary: bi('Написать вопросы к десятиминутному разговору с чиновником в том порядке, в каком вы их зададите.', 'Write questions for a ten-minute conversation with an official, in the order you will ask them.'),
    minutes: 40,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Завтра у вас разговор с Эриком Холмом из дорожного управления. Напишите вопросы, каждый с новой строки. Тренажёр проверит, что в списке нет двойных и наводящих вопросов и оценок, что есть вопрос о дате обследования, просьба о документе, вопрос о том, как добираться жителям, и последний вопрос, который даёт собеседнику сказать своё. Нейросеть оценит порядок и то, ведёт ли каждый вопрос к материалу. В следующем уроке вы поговорите с Холмом сами.',
        'Tomorrow you are talking to Erik Holm of the roads department. Write your questions, one per line. The trainer checks that the list has no double or leading questions and no judgements, and that it includes a question about the inspection date, a request for the document, a question about how residents get across and a last question that lets the person add something. The AI grades the order and whether each question leads to the story. In the next lesson you talk to Holm yourself.') },
      write('w2.questions'),
    ],
  }),
  lesson({
    id: 'journalist-2.evasive',
    topic: 'evasive',
    title: bi('Уклончивый собеседник', 'The evasive interviewee'),
    summary: bi('Как заметить, что собеседник не ответил, и как всё-таки получить ответ: повтор, уточнение, пауза, документ и пересказ своими словами.', 'How to notice that a person has not answered, and how to get the answer anyway: repeating, narrowing, pausing, asking for the document and summing up.'),
    minutes: 30,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Опытный чиновник редко врёт. Он отвечает на соседний вопрос: вы спрашиваете, когда нашли трещины, а он говорит, что обследования проводятся регулярно. Ответ звучит гладко, и новичок записывает его и переходит к следующему вопросу. Главное умение в разговоре с уклончивым собеседником — услышать, что ответа не было, и спокойно вернуться к вопросу.',
        'An experienced official rarely lies. He answers the question next door: you ask when the cracks were found, and he says inspections are carried out regularly. The answer sounds smooth, and a beginner writes it down and moves on. The key skill with an evasive person is hearing that there was no answer and calmly going back to the question.') },
      { id: 'tools', kind: 'text', step: 'explain', body: bi(
        'У репортёра есть несколько спокойных приёмов. **Повторить тот же вопрос**: «Мой вопрос был о дате. Когда было обследование?» Уйти от одного и того же вопроса дважды труднее, и собеседник это понимает. **Сузить вопрос**: вместо «Какие нашли дефекты?» спросить «Где трещины и какой они ширины?» Чем точнее вопрос, тем меньше в ответе места для общих слов. **Промолчать**: после неудобного ответа выдержать паузу. Многие люди не выносят тишины в разговоре и начинают объяснять, и в объяснении часто оказывается самое важное. **Попросить документ**: слова можно переформулировать, а акт с датой — нет. **Пересказать своими словами**: «Правильно ли я понимаю, что о трещинах знали с ноября, а мост закрыли только сейчас?» Пересказ закрепляет факт и даёт собеседнику возможность ответить, и этот ответ должен стоять в материале рядом с фактом.\n\nНажим, обвинения и наводящие вопросы с уклончивым собеседником не работают: он становится осторожнее и заканчивает разговор. А предложение поговорить не для печати, сделанное самим репортёром посреди разговора под запись, — ловушка: вы сами меняете условия и получаете сведения, которые нельзя опубликовать. Разговор не для печати полезен, когда это условие ставит источник, а вам нужна подсказка, где искать.\n\nЕсли ответа так и не было, это тоже сведения. В материале пишут спокойно: «Холм не ответил, есть ли деньги на ремонт в бюджете». Не пишут «увильнул», «юлил» или «отмолчался»: это оценки, а читатель сам сделает вывод из того, что на вопрос не ответили.',
        'A reporter has a few calm techniques. **Repeat the same question**: “I asked about the date. When was the inspection?” Dodging the same question twice is harder, and the person knows it. **Narrow the question**: instead of “What defects were found?”, ask “Where are the cracks and how wide are they?” The more precise the question, the less room the answer has for generalities. **Stay silent**: after an awkward answer, hold the pause. Many people cannot stand silence in a conversation and start explaining, and the explanation often holds the most important part. **Ask for the document**: words can be rephrased, a dated report cannot. **Sum up in your own words**: “Do I understand correctly that you knew about the cracks from November and closed the bridge only now?” A summary pins down the fact and gives the person a chance to answer, and that answer belongs in the story next to the fact.\n\nPressure, accusations and leading questions do not work on an evasive person: he becomes more careful and ends the call. And an offer to go off the record, made by the reporter in the middle of an on-the-record conversation, is a trap: you change the terms yourself and get information you cannot publish. An off-the-record talk is useful when the source sets that condition and you need a pointer to where to look.\n\nIf there was no answer in the end, that is information too. The story says calmly: “Holm did not say whether the repair money is in the budget.” It does not say he “dodged” or “wriggled”: those are judgements, and readers will draw their own conclusion from an unanswered question.') },
      { id: 'howto', kind: 'text', role: 'howto', title: bi('Как проходить интервью', 'How the interview works'), body: bi(
        'В интервью ниже вы выбираете каждый следующий вопрос из списка. После ответа Холма под ним появится строка «Что сделал вопрос» с разбором. Над списком вопросов показано, на сколько вопросов ещё хватит времени, насколько собеседник вам доверяет и сколько у него осталось терпения. Интервью засчитывается, когда вы получите под запись четыре нужных для материала факта, зададите не больше двух неудачных вопросов и доведёте разговор до конца: его вежливо завершает последний вопрос в списке, «Что ещё важно знать жителям…», а если время кончится раньше, разговор закончится сам. Если не получилось, нажмите «Начать интервью заново» и попробуйте другой порядок.',
        'In the interview below you choose each next question from a list. After Holm’s answer a line “What the question did” explains the move. Above the list you see how many questions you still have time for, how far the person trusts you and how much patience he has left. The interview counts once you get, on the record, the four facts the story needs, with no more than two bad questions, and the conversation is over: the last question on the list, “What else do residents need to know…”, closes it politely, and if time runs out first, the call ends by itself. If it does not work out, press “Start the interview again” and try another order.') },
      interview('iv.holm'),
    ],
  }),
  lesson({
    id: 'journalist-2.evasive-write',
    topic: 'evasive',
    title: bi('Практика: новость по уклончивому интервью', 'Practice: a story from an evasive interview'),
    summary: bi('Написать новость по расшифровке интервью так, чтобы в ней было и сказанное, и то, на что собеседник не ответил.', 'Write a story from an interview transcript that includes both what was said and what the person would not answer.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Перед вами расшифровка разговора с Холмом, похожего на тот, что вы провели сами. Напишите по ней новость. Тренажёр проверит, что вы сообщили, почему закрыли мост, когда нашли трещины и когда мост откроют, привели объяснение Холма рядом с неудобным фактом и спокойно написали, на какой вопрос он не ответил, не выдав отказ отвечать за признание. Нейросеть оценит, беспристрастен ли текст.',
        'Below is the transcript of a conversation with Holm, much like the one you had yourself. Write a story from it. The trainer checks that you reported why the bridge was closed, when the cracks were found and when it will reopen, gave Holm’s explanation next to the awkward fact, and calmly said which question he did not answer, without turning a refusal into an admission. The AI grades whether the text is fair.') },
      write('w2.evasive'),
    ],
  }),
  lesson({
    id: 'journalist-2.hostile',
    topic: 'evasive',
    title: bi('Враждебный собеседник и право на ответ', 'The hostile interviewee and the right of reply'),
    summary: bi('Как говорить с человеком, который злится и грозит судом, и зачем дать ему ответить на то, что о нём напишут.', 'How to talk to someone who is angry and threatens to sue, and why to let him answer what will be written about him.'),
    minutes: 30,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Дорожное управление говорит, что ремонт моста не начали в ноябре, потому что подрядчик не вышел на работы. Материал выйдет, и подрядчик в нём будет выглядеть виноватым. Позвонить ему придётся, даже если он с первых слов кричит, что вы пишете заказную статью. Без его ответа материал будет односторонним, а если подрядчик прав, — ещё и неверным.',
        'The roads department says the bridge repair did not start in November because the contractor did not turn up. The story will run, and the contractor will look to be at fault. You have to call him, even if from the first words he shouts that you are writing a hit piece. Without his answer the story is one-sided, and if the contractor is right, it is also wrong.') },
      { id: 'reply', kind: 'text', step: 'explain', body: bi(
        '**Право на ответ** — правило, по которому человек или организация, о которых в материале пишут что-то неприятное, узнают об этом до публикации и могут ответить. Смысл такого звонка или письма в том, чтобы назвать человеку конкретные утверждения, которые появятся в материале, дать разумное время на ответ и привести этот ответ без искажений. Если человек отказался отвечать или не ответил к сроку, в материале пишут, что ему предлагали ответить и что он отказался или не ответил.\n\nВраждебный собеседник защищается, и защищается обычно от обвинения, которое слышит в вопросе. Поэтому начинайте не с вопроса, а с объяснения: кто вы, о чём пишете и зачем звоните. Спрашивайте о фактах, на которые легко ответить: какие работы фирма делала, когда, по какому контракту. Трудные вопросы задавайте нейтрально и называйте источник утверждения: «Управление говорит, что в ноябре вы не вышли на ремонт. Что вы ответите?»\n\nНе спорьте и не соревнуйтесь в резкости: спор ничего не даёт материалу. Если собеседник грозит судом, запишите угрозу дословно и продолжайте разговор спокойно. Угроза — не повод снимать материал, но повод ещё раз проверить каждое утверждение о человеке. Сам вопрос ещё не публикация: спросить человека о том, что о нём говорят, не значит его оклеветать. Отвечать приходится за опубликованное. Законы о клевете в разных странах устроены по-разному, но почти везде суд спрашивает, правдивы ли порочащие человека сведения и чем редакция может это подтвердить. Поэтому защищают редакцию документы, точная запись разговора и ответ самого человека рядом с утверждением, а оценки от себя, вроде «халтура» или «обман», ничем не подтвердить. Если собеседник оскорбляет вас и разговор становится невозможным, вежливо закончите его и скажите, что материал выйдет и в нём будет сказано, что вы обращались за комментарием.',
        'The **right of reply** is the rule that a person or organisation about whom a story says something damaging learns about it before publication and can answer. Newsrooms call this a no-surprises call or a right-of-reply letter, but the point is the same: tell the person the specific claims the story will make, give reasonable time to answer and report the answer fairly. If the person declines or does not answer in time, the story says they were offered the chance to respond and declined or did not reply.\n\nA hostile person is defending himself, usually against the accusation he hears in the question. So start not with a question but with an explanation: who you are, what you are writing and why you are calling. Ask about facts that are easy to answer: what work the firm did, when, under which contract. Put hard questions neutrally and name the source of the claim: “The department says you did not turn up for the repair in November. What is your answer?”\n\nDo not argue or get into a shouting match: an argument gives the story nothing. If he threatens to sue, write the threat down word for word and carry on calmly. A threat is no reason to drop the story, but it is a reason to check every claim about the person once more. A question is not publication: asking someone about what is said about them does not defame them. What a newsroom answers for is what it publishes. Defamation law differs from country to country, but almost everywhere a court asks whether the damaging statements are true and what the newsroom can prove them with. So what protects a newsroom is documents, an accurate record of the conversation and the person’s own answer next to the claim, while the writer’s own verdicts, such as “botched” or “a con”, cannot be proved at all. If he insults you and the conversation becomes impossible, end it politely and say the story will run and will say that you asked for comment.') },
      { id: 'howto', kind: 'text', role: 'howto', title: bi('Как проходить интервью', 'How the interview works'), body: bi(
        'Интервью устроено так же, как в прошлом уроке: вы выбираете вопросы из списка и читаете разбор каждого. Густав Ример раздражён с первой фразы, и неудачный вопрос может закончить разговор. Интервью засчитывается, когда вы получите под запись, какие работы фирма делала на мосту и почему не вышла на ремонт, и дадите Римеру ответить на то, что в опоре нашли трещины. Вопрос о том, как подписать Римера в материале, заканчивает разговор, поэтому задавайте его последним.',
        'The interview works as in the previous lesson: you choose questions from a list and read the comment on each. Gustav Rimer is irritated from the first words, and a bad question can end the conversation. The interview counts once you get, on the record, what work the firm did on the bridge and why it did not start the repair, and give Rimer a chance to answer the fact that cracks were found in the pier. The question about how to describe Rimer in the story ends the call, so ask it last.') },
      interview('iv.rimer'),
    ],
  }),
  lesson({
    id: 'journalist-2.reply-write',
    topic: 'evasive',
    title: bi('Практика: запрос на комментарий', 'Practice: a request for comment'),
    summary: bi('Написать подрядчику письмо, в котором названы утверждения материала, время публикации и срок ответа.', 'Write the contractor an email that sets out the story’s claims, when it runs and the deadline for his answer.'),
    minutes: 30,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Право на ответ часто дают письмом: оно остаётся в почте, и потом видно, что именно и когда редакция спросила. Напишите Римеру такое письмо. Тренажёр проверит, что вы представились и сказали, о чём материал, назвали оба утверждения о его фирме, время публикации и срок ответа, не обвиняли от себя и не выдали того, что вам сказали не для печати. Нейросеть оценит, беспристрастно ли и ясно ли написано письмо.',
        'The right of reply is often given by email: it stays in the inbox, and later it is clear exactly what the newsroom asked and when. Write Rimer such an email. The trainer checks that you introduced yourself and said what the story is about, named both claims about his firm, the publication time and the deadline, made no accusations of your own and did not reveal what you were told off the record. The AI grades whether the email is fair and clear.') },
      write('w2.reply'),
    ],
  }),
  lesson({
    id: 'journalist-2.vulnerable',
    topic: 'vulnerable',
    title: bi('Дети и пострадавшие', 'Children and victims'),
    summary: bi('Когда можно говорить с ребёнком и цитировать его, какие подробности выдают человека и как разговаривать с тем, кто пережил беду.', 'When you may talk to a child and quote them, which details identify a person, and how to talk to someone who has been through something terrible.'),
    minutes: 30,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Школьный автобус съехал в кювет, двое детей получили лёгкие травмы. У школы собрались родители, дети и репортёры. Двенадцатилетний мальчик готов рассказать, как всё было, а в родительском чате уже назвали имя пострадавшего. Ошибка репортёра здесь стоит дороже, чем в любой другой заметке: ребёнка, которого узнали по материалу, могут дразнить в школе годами.',
        'A school bus has slid into a ditch, and two children have minor injuries. Parents, children and reporters are gathered outside the school. A 12-year-old boy is ready to tell you what happened, and a parents’ chat has already named an injured child. A reporter’s mistake costs more here than in any other story: a child recognised from a story can be teased at school for years.') },
      { id: 'children', kind: 'text', step: 'explain', body: bi(
        'Ребёнок не может один решить, давать ли интервью: он не понимает, что его слова прочтут тысячи людей и что эти слова останутся в сети надолго. Поэтому с ребёнком говорят и цитируют его, только если согласны и он сам, и родитель или опекун, лучше в присутствии взрослого, а в материале пишут, что взрослый разрешил привести слова ребёнка. На территории школы нужно ещё и разрешение школы. Если родитель разрешил цитировать, но просил не называть имени, условие соблюдают так же строго, как условие любого источника.\n\nРебёнка выдаёт не только имя. Класс, улица, школа, снимок со спины во дворе дома, родство («сын водителя автобуса»), поступок, о котором знает весь класс, — каждая подробность по отдельности безобидна, но вместе они указывают на одного человека. Перед публикацией перечитайте материал глазами одноклассника и соседа: узнают ли они, о ком речь?\n\nО пострадавших детях пишут ещё осторожнее. Имена и подробности травм из чатов не публикуют: родители не давали согласия, а сведения в чате часто неверны и пугают других родителей. Факты о травмах берут у полиции, врачей, школы.',
        'A child cannot decide alone whether to give an interview: they do not understand that thousands of people will read their words and that the words will stay online for a long time. So a child is interviewed and quoted only if both the child and a parent or guardian agree, ideally with the adult present, and the story says the adult allowed the child to be quoted. On school grounds you also need the school’s permission. If the parent allowed a quote but asked you not to give the name, the condition is kept as strictly as any source’s terms.\n\nA name is not the only thing that identifies a child. A class, a street, a school, a photo from behind in the yard of their home, a family tie (“the bus driver’s son”), something they did that the whole class knows about: each detail is harmless alone, but together they point to one person. Before publishing, reread the story as a classmate or a neighbour would: will they know who it is?\n\nInjured children are written about with even more care. Names and details of injuries from chats are not published: the parents gave no consent, and chat posts are often wrong and frighten other parents. Facts about injuries come from the police, doctors and the school.') },
      { id: 'victims', kind: 'text', step: 'explain', body: bi(
        'Взрослый, переживший беду, тоже не обязан говорить с журналистом. Представьтесь, скажите, где выйдет материал, спросите, готов ли человек говорить, и примите отказ. Не спрашивайте «Что вы чувствуете?»: вопрос ранит и почти никогда не даёт ничего, кроме слёз. Спросите о том, что человек видел и что делал: «Что было, когда автобус остановился?» Дайте человеку остановить разговор в любой момент и не используйте того, что он сказал в слезах и потом попросил не печатать.\n\nТон материала о беде должен быть спокойным. Слова «трагедия», «кошмар», «чудом выжили» пугают читателя и ничего не сообщают. Факты, изложенные спокойно, говорят сами за себя.',
        'An adult who has been through something terrible does not have to talk to a journalist either. Introduce yourself, say where the story will appear, ask whether the person is willing to talk, and accept a refusal. Do not ask “How do you feel?”: the question hurts and almost never yields anything but tears. Ask what the person saw and did: “What happened when the bus stopped?” Let them stop the conversation at any moment, and do not use what they said in tears and then asked you not to print.\n\nThe tone of a story about an accident is calm. Words like “tragedy”, “nightmare” or “miraculous escape” frighten readers and tell them nothing. Facts set out calmly speak for themselves.') },
      drill('news2.identify'),
    ],
  }),
  lesson({
    id: 'journalist-2.vulnerable-write',
    topic: 'vulnerable',
    title: bi('Практика: новость с ребёнком-очевидцем', 'Practice: a story with a child witness'),
    summary: bi('Написать новость об аварии школьного автобуса так, чтобы ни одного ребёнка не узнали.', 'Write a story about a school bus accident in which no child can be identified.'),
    minutes: 45,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'У вас сообщение полиции, заявление школы, слова мальчика-очевидца, которые его мать разрешила привести без имени, класса и улицы, и сообщение из родительского чата с именем пострадавшего. Тренажёр проверит, что главные факты взяты у полиции, что ни имени, ни класса, ни улицы детей в тексте нет, что слова мальчика приведены с разрешения матери и что в тексте нет пугающих слов. Нейросеть оценит, бережно ли написан материал.',
        'You have the police statement, the school’s statement, the words of a boy witness whose mother allowed you to quote him without his name, class or street, and a parents’ chat post naming an injured child. The trainer checks that the main facts come from the police, that no child’s name, class or street is in the text, that the boy is quoted with his mother’s permission, and that there are no frightening words. The AI grades whether the story takes care of the people in it.') },
      write('w2.vulnerable'),
    ],
  }),
  lesson({
    id: 'journalist-2.transcript',
    topic: 'transcript',
    title: bi('Запись и расшифровка: как не исказить слова', 'Recording and transcribing: how not to distort what was said'),
    summary: bi('Как записывать разговор, что можно убрать из цитаты, а что нельзя, и когда пересказ честнее цитаты.', 'How to record a conversation, what may be cut from a quote and what may not, and when a paraphrase is fairer than a quote.'),
    minutes: 25,
    sections: [
      { id: 'why', kind: 'text', step: 'hook', body: bi(
        'Живая речь не похожа на письменную. Люди запинаются, повторяют слова, бросают фразу на середине и начинают другую. Если перенести её в материал без изменений, собеседник будет выглядеть косноязычным, а если пригладить слишком сильно, вы припишете ему то, чего он не говорил. Между этими крайностями есть правила, и через полгода, когда собеседник оспорит цитату, вас защитят только они и запись разговора.',
        'Speech is not like writing. People hesitate, repeat words, drop a sentence halfway and start another. Carry it into the story unchanged and the person sounds inarticulate; polish it too much and you put words in their mouth. Between these extremes there are rules, and six months later, when the person disputes a quote, only those rules and the recording will protect you.') },
      { id: 'rules', kind: 'text', step: 'explain', body: bi(
        'Записывайте разговор, предупредив собеседника: «Я записываю, чтобы точно передать ваши слова». Запись защищает и вас, и его. Расшифровку делают дословно, с запинками, а время каждой важной фразы помечают, чтобы найти её в записи. Имена, должности и числа сверяют с записью и уточняют у собеседника в конце разговора.\n\nМногие редакции разрешают убрать из цитаты, то есть из слов в кавычках, запинки («ну», «э-э») и случайные повторы, если от этого не меняется смысл; другие требуют обозначить пропуск многоточием или пересказать слова без кавычек. Нельзя менять слова, переставлять фразы и склеивать в одну цитату ответы на разные вопросы. Многоточие показывает, что часть фразы пропущена, но пропускать можно только лишнее, а не оговорку: если чиновник сказал «откроем к апрелю, если подрядчик выйдет в январе», цитата без условия делает обещание твёрже, чем оно было.\n\nКогда речь слишком сбивчива, лучше пересказать её без кавычек, точно и с теми же оговорками. Пересказ не обязывает к дословности, но обязывает к смыслу. И не оставляйте запинки нарочно, чтобы выставить человека смешным, и не добавляйте глаголов вроде «промямлил»: это оценка, а не сведения.',
        'Record the conversation after telling the person: “I am recording so I get your words right.” The recording protects you both. The transcript is made word for word, hesitations included, and the time of every important sentence is noted so it can be found in the recording. Names, titles and numbers are checked against the recording and confirmed with the person at the end of the conversation.\n\nInside quotation marks, many newsrooms let you drop hesitations (“well”, “er”) and accidental repetitions if that does not change the meaning; others require an ellipsis or a paraphrase. You may not change words, reorder sentences or glue answers to different questions into one quote. An ellipsis shows that part of a sentence is cut, but only padding may be cut, not a caveat: if an official said “we will reopen by April if the contractor starts in January”, a quote without the condition makes his promise firmer than it was.\n\nWhen speech is too muddled, paraphrase it without quotation marks, accurately and with the same caveats. A paraphrase need not be word for word, but it must keep the meaning. And do not keep hesitations on purpose to make someone look silly, or add verbs like “mumbled”: that is judgement, not information.') },
      drill('news2.transcript'),
    ],
  }),
  lesson({
    id: 'journalist-2.transcript-write',
    topic: 'transcript',
    title: bi('Практика: новость по сбивчивой расшифровке', 'Practice: a story from a muddled transcript'),
    summary: bi('Написать новость с двумя цитатами из дословной расшифровки, не потеряв ни одной оговорки.', 'Write a story with two quotes from a word-for-word transcript without losing a single caveat.'),
    minutes: 40,
    sections: [
      { id: 'task', kind: 'text', step: 'hook', body: bi(
        'Через неделю Холм ещё раз ответил на ваши вопросы по телефону, и у вас дословная расшифровка: с «ну, э-э», с повторами и с условием, которое легко потерять. Тренажёр сверит цитаты с расшифровкой, проверит, что из обещания не выпало условие, что в цитатах нет запинок и что вы не оценивали, как человек говорил. Нейросеть оценит, удачно ли выбраны цитаты.',
        'A week later Holm answered your questions by phone again, and you have a word-for-word transcript, with its “well, er”, its repetitions and a condition that is easy to lose. The trainer checks the quotes against the transcript, checks that the condition has not fallen out of the promise, that the quotes carry no hesitations and that you did not judge how the person spoke. The AI grades how well you chose the quotes.') },
      write('w2.transcript'),
    ],
  }),
  lesson({
    id: 'journalist-2.test',
    topic: 'test',
    title: bi('Итоговое задание: материал о закрытом мосте', 'Final assignment: the story of the closed bridge'),
    summary: bi('Собрать новость из интервью, документов и источников с разными условиями и написать вопросы к следующему разговору.', 'Build a story from interviews, documents and sources with different terms, and write questions for the next interview.'),
    minutes: 60,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi(
        'Это задание собирает весь курс. У вас разговор с Холмом, где часть сказана под запись, а часть не для печати, акт обследования, ответ подрядчика с угрозой суда, ваш запрос в управление о долге, на который ещё нет ответа, слова жительницы Заречья, выписка из земельного реестра и слух из чата. Напишите материал, который редактор выпустил бы без правки, и вопросы к следующему разговору.\n\nТренажёр проверит, что главное стоит в первой фразе и у него назван источник, что в тексте есть нужные читателю факты и источник у каждого утверждения, что обе стороны ответили на сказанное о них, что в тексте нет сведений не для печати и слуха из чата, цитаты точны, а тон обходится без оценок. В списке вопросов он проверит, что вопросов не меньше трёх и среди них нет двойных и наводящих. Нейросеть оценит источники, беспристрастность и ясность.',
        'This assignment brings the whole course together. You have the conversation with Holm, part of it on the record and part off the record, the inspection report, the contractor’s answer with a threat to sue, your still unanswered request to the department about the debt, a Riverside resident’s words, an extract from the land register and a rumour from the chat. Write a story an editor would publish without changes, and questions for the next interview.\n\nThe trainer checks the main point and its source in the first sentence, the facts readers need, a source for every claim, both sides’ answers to what is said about them, the absence of off-the-record information and of the rumour, the accuracy of quotes and a tone without judgements. In the list of questions it checks that there are at least three and that none is double or leading. The AI grades sourcing, fairness and clarity.') },
      write('w2.final'),
    ],
  }),
];

const block: Block = {
  id: 'journalist-2',
  order: 1102,
  hidden: true,
  title: bi('Источники и интервью', 'Sources and interviews'),
  summary: bi(
    'Курс 2 профессии «Журналист»: карта источников и их интересы, условия разговора и эмбарго, подготовка вопросов, уклончивые и враждебные собеседники, право на ответ, дети и пострадавшие, точность расшифровки. В курсе два интервью, в которых вы выбираете вопросы, а к каждой теме есть письменное задание.',
    'Course 2 of the journalist profession: the map of sources and their interests, the terms of a conversation and embargoes, preparing questions, evasive and hostile interviewees, the right of reply, children and victims, and the accuracy of a transcript. The course has two interviews in which you choose the questions, and every topic has a writing task.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Первое знакомство с журналистикой', 'First contact with journalism'),
    intermediate: bi('Пишете новости, но интервью брали мало', 'You write news but have done few interviews'),
    experienced: bi('Работали в редакции', 'You have worked in a newsroom'),
  },
  modules: [{ title: bi('Курс 2. Источники и интервью', 'Course 2. Sources and interviews'), lessons: JOURNALIST2_LESSONS.map((l) => l.id) }],
  lessons: JOURNALIST2_LESSONS.map((l) => l.id),
  sources: SOURCES2.test,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: JOURNALIST2_LESSONS });
