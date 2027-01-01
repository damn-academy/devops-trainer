// The platform catalog: professions and courses are the two structural units
// of the site. A profession is the big track (theory, practice, exams) that
// can lead to changing careers; a course is a smaller standalone unit that
// does not imply entering a profession. A workshop is a hands-on session of
// an hour or two, run live by a presenter or alone. Every product belongs to
// one category, by which the catalog filters and groups. A tool is an open
// project of the academy rather than a course (the Kubernetes Time Machine);
// tools make the Projects section of home and the #/projects page. Hidden
// products stay reachable by direct link but do not appear on the catalog page.

import { bi, type Bi } from './i18n';
import type { Route } from './router';

/** One level of a track: a course (block) of its own, delivered or still to come. */
export interface TrackLevel {
  /** The block id of the level course. */
  block: string;
  /** The level's short name: "B1". */
  name: string;
  title: Bi;
  summary: Bi;
  /** Platform hours planned for the level. */
  hours: number;
  /** Not built yet: shown on the track as coming. */
  coming?: boolean;
}

/** The catalog's categories, shared by professions, courses, tracks and workshops, in display order. */
export const CATEGORIES = [
  { id: 'infra', title: bi('Инфраструктура и DevOps', 'Infrastructure and DevOps') },
  { id: 'tools', title: bi('Инструменты разработчика', 'Developer tools') },
  { id: 'business', title: bi('Бизнес', 'Business') },
  { id: 'languages', title: bi('Языки', 'Languages') },
  { id: 'text-media', title: bi('Тексты и медиа', 'Text and media') },
  { id: 'arts', title: bi('Искусство и ремёсла', 'Arts and crafts') },
  { id: 'science', title: bi('Наука', 'Science') },
] as const satisfies readonly { id: string; title: Bi }[];

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export function categoryById(id: string): (typeof CATEGORIES)[number] | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

/** One time and place a workshop was held. */
export interface WorkshopRun {
  place: Bi;
  /** YYYY-MM-DD. */
  date: string;
}

/** What a workshop page shows besides the title and summary. */
export interface WorkshopInfo {
  /** Length in minutes. */
  minutes: number;
  level: Bi;
  /** What the participants build. */
  builds: Bi;
  /** What a participant should know or bring, one item each. */
  prerequisites: Bi[];
  /** Where and when the workshop was held, newest first. */
  held: WorkshopRun[];
  /** What the participants learn, one concept or group of concepts each. */
  learn?: Bi[];
  /** How the session is laid out: the minutes and the title of each part, in order. */
  plan?: { minutes: string; title: Bi }[];
  /** Old #/lab/<id> addresses (printed QR codes) that now open the workshop's interactive part. */
  formerLabIds?: string[];
  /** Old ids of the workshop: #/workshop/<old id>[/run|/host] moves to the same page under the current id. */
  formerIds?: string[];
}

export interface Product {
  /**
   * profession: a route of blocks that leads to a new job; course: one block;
   * track: a route of level courses (General English A1–C2) taken in order,
   * without the promise of a career change; workshop: a hands-on session of
   * an hour or two, run live with a presenter or alone (see `workshop`);
   * tool: an interactive instrument with its own pages (the Kubernetes Time Machine).
   */
  kind: 'profession' | 'course' | 'track' | 'workshop' | 'tool';
  id: string;
  title: Bi;
  summary: Bi;
  /** The catalog category; the catalog filters and groups by it. */
  category: CategoryId;
  hidden?: boolean;
  subtitle?: Bi;
  /** A short line for the catalog card; the full summary stays for page descriptions. */
  card?: Bi;
  /** For a workshop: its facts. */
  workshop?: WorkshopInfo;
  /** For a profession without a route map: its courses, in order. */
  courses?: string[];
  /** The levels of a track, in order. */
  levels?: TrackLevel[];
  /** A course that is a level of a track: the track's id (for the breadcrumb). */
  track?: string;
}

export const PRODUCTS: Product[] = [
  {
    kind: 'profession',
    id: 'devops',
    category: 'infra',
    title: bi('DevOps-инженер', 'DevOps engineer'),
    summary: bi(
      'Профессия целиком: от первой команды в терминале до Kubernetes в облаке. Теория, практика на настоящих машинах, проверки уровня и экзамены.',
      'The whole profession: from your first command in the terminal to Kubernetes in the cloud. Theory, practice on real machines, level checks and exams.',
    ),
  },
  {
    kind: 'profession',
    id: 'proofreader',
    category: 'text-media',
    hidden: true,
    title: bi('Корректор', 'Proofreader of Russian text'),
    summary: bi(
      'Профессия для тех, кто хочет вычитывать тексты за деньги или для себя: книги, газеты, рассылки, документацию и тексты, которые написала нейросеть. В неё входят нормы и справочники, орфография, пунктуация, грамматика, типографика и вычитка на экране и в вёрстке. Открыты модули о работе корректора, о нормах и справочниках, об орфографии, пунктуации и типографике: теория с примерами и тренажёры, а в упражнениях на вычитку у каждого ученика свой вариант ошибок. Опытный корректор может начать с проверки модулей о работе корректора, о нормах и о пунктуации и не проходить их уроки. Модули о грамматических ошибках и о процессе корректуры выходят следом. Стилистическая и структурная правка и работа с автором войдут в следующую профессию — «Литературный редактор», а приметы текста нейросети уже разбирает урок «Редактура» курса «Нейросети в производстве контента».',
      'A profession for anyone who wants to proofread Russian text, for pay or for themselves: books, newspapers, newsletters, documentation and AI-generated text. It covers norms and reference books, spelling, punctuation, grammar, typography and proofreading on screen and in layout. The modules on the proofreader’s job, norms and reference books, spelling, punctuation and typography are open, with theory, examples and trainers, and the proofreading exercises give every learner their own set of errors. An experienced proofreader can start with the checks of the modules on the job, on norms and on punctuation and skip their lessons. The modules on grammar and usage errors and on the proofreading process are coming next. Stylistic and structural editing and work with authors belong to the next profession, Literary editor, and the telltale signs of AI-written text are covered in the Editing lesson of the course “AI in content production”.',
    ),
  },
  {
    kind: 'profession',
    id: 'journalist',
    category: 'text-media',
    hidden: true,
    title: bi('Журналист', 'Journalist'),
    summary: bi(
      'Профессия целиком: от новостной заметки до расследования, от проверки фактов до работы главного редактора, с практикой в симуляторе редакции.',
      'The whole profession: from a news item to an investigation, from fact-checking to running a newsroom, with practice in a newsroom simulator.',
    ),
    courses: ['journalist-0', 'journalist-1', 'journalist-2'],
  },
  {
    kind: 'course',
    id: 'journalist-0',
    category: 'text-media',
    hidden: true,
    title: bi('Что делает журналист', 'What a journalist does'),
    summary: bi(
      'Вводный курс профессии «Журналист»: как устроена редакция, три тренажёра (лид, перевёрнутая пирамида и фактчекинг) и итоговая смена в симуляторе редакции.',
      'Course 0 of the journalist profession: how a newsroom works, three exercises (the lede, the inverted pyramid and fact-checking) and a final shift in the newsroom simulator.',
    ),
  },
  {
    kind: 'course',
    id: 'journalist-1',
    category: 'text-media',
    hidden: true,
    title: bi('Новости', 'News'),
    summary: bi(
      'Курс 1 профессии «Журналист»: как отобрать новость, отделить факт от мнения и слуха, назвать источник, процитировать человека, написать лид и заголовок, не ошибиться в числах и исправить ошибку. К каждой теме есть письменное задание, а в конце — тестовое задание, как при приёме в редакцию, и обновление новости после новых фактов.',
      'Course 1 of the journalist profession: choosing news, separating fact from opinion and rumour, naming sources, quoting people, writing the lede and the headline, getting numbers right and correcting mistakes. Every topic has a writing task, and the course ends with a test assignment of the kind newsrooms give applicants and an update of the story after new facts.',
    ),
  },
  {
    kind: 'course',
    id: 'journalist-2',
    category: 'text-media',
    hidden: true,
    title: bi('Источники и интервью', 'Sources and interviews'),
    summary: bi(
      'Курс 2 профессии «Журналист»: у кого искать ответ и чем заинтересован каждый источник, как договориться об условиях разговора, как подготовить вопросы, разговорить уклончивого собеседника и выдержать враждебного, как говорить с детьми и пострадавшими и не исказить слова в расшифровке. В курсе два интервью, где вы сами выбираете вопросы, и письменное задание к каждой теме.',
      'Course 2 of the journalist profession: whom to ask and what each source has at stake, how to agree the terms of a conversation, how to prepare questions, get an evasive person to answer and stay calm with a hostile one, how to talk to children and victims, and how not to distort words in a transcript. The course has two interviews in which you choose the questions, and a writing task for every topic.',
    ),
  },
  {
    "kind": "course",
    "id": "marketing",
    "title": {
      "ru": "Маркетинг инфраструктурного продукта",
      "en": "Infrastructure Product Marketing"
    },
    "card": { "ru": "Позиционирование, площадки от LinkedIn до Хабра, блог, поиск, рассылки и реклама. В конце — квартал в отделе маркетинга.", "en": "Positioning, platforms from LinkedIn to Habr, a blog, search, newsletters and ads. Ends with a quarter in a marketing department." },
    "summary": {
      "ru": "Как продвигать открытый инфраструктурный продукт среди инженеров и руководителей: позиционирование, площадки от LinkedIn и Reddit до Hacker News и Хабра, технический блог, поиск и ответы нейросетей, рассылки, свой подкаст, платная реклама и сайт. Все цифры и правила площадок — на конец 2026 года, со ссылками на источники. В конце курса вы проводите квартал в отделе маркетинга в симуляторе, где исход решений зависит и от вас, и от рынка.",
      "en": "How to promote an open infrastructure product to engineers and executives: positioning, platforms from LinkedIn and Reddit to Hacker News and Habr, a technical blog, search and AI answers, newsletters, your own podcast, paid advertising and websites. All figures and platform rules are current as of late 2026, with links to sources. The course ends with a simulated quarter in the marketing department, where outcomes depend on both you and the market."
    },
    "subtitle": {
      "ru": "Для маркетологов, основателей и инженеров DevRel компаний, которые делают Kubernetes-платформы, базы данных, сети и другую инфраструктуру.",
      "en": "For marketers, founders and DevRel engineers at companies building Kubernetes platforms, databases, networks and other infrastructure."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "sales",
    "title": {
      "ru": "Продажи",
      "en": "Sales"
    },
    "card": { "ru": "Сложная сделка, закупочный центр, регионы и Dream 100: как основателю продавать инфраструктуру крупным компаниям.", "en": "Complex deals, the buying centre, regions and Dream 100: how a founder sells infrastructure to large companies." },
    "summary": {
      "ru": "Как продавать инфраструктуру крупным компаниям: сложная сделка и закупочный центр, типы компаний и регионы, тактика касаний и продажи силами основателя. Отдельный модуль Dream 100 учит вести сотню целевых компаний: учёт людей и отношений, сигналы и переходы, связку почты и личных сообщений, личные встречи на конференциях и в офисах и переезд основателя в США. Модуль о партнёрах разбирает по шагам сделку через интегратора: деньги партнёра, регистрацию сделки, конфликты каналов и разделение поддержки.",
      "en": "How to sell infrastructure to large companies: complex deals and buying centres, company types and regions, outreach tactics and founder-led sales. A separate Dream 100 module teaches you to manage a hundred target accounts: tracking people and relationships, signals and transitions, combining email and direct messages, meeting in person at conferences and offices, and a founder’s move to the US. The partner module walks through a deal via an integrator step by step: the partner’s money, deal registration, channel conflicts and the split of support."
    },
    "subtitle": {
      "ru": "Для основателей и первых продавцов инфраструктурных компаний, которые продают сами.",
      "en": "For founders and early salespeople at infrastructure companies who sell themselves."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "product",
    "title": {
      "ru": "Продукт",
      "en": "Product"
    },
    "card": { "ru": "Категория, граница открытой и платной версии, цена и сигналы сообщества. В конце — продуктовый квартал.", "en": "Category, the open and paid boundary, pricing and community signals. Ends with a product quarter." },
    "summary": {
      "ru": "Как управлять продуктом, вокруг которого есть открытый проект и сообщество: категория и клин, двигатели роста, граница открытой и платной версии, путь от ранних пользователей к прагматикам, первые минуты с продуктом, документация, непрерывное открытие продукта, открытая дорожная карта и сигналы сообщества. В конце — продуктовый квартал в симуляторе.",
      "en": "How to manage a product with an open project and community around it: category and wedge, growth engines, the boundary between open and paid editions, the journey from early adopters to pragmatists, the first minutes with the product, documentation, continuous product discovery, an open roadmap and community signals. The course ends with a simulated product quarter."
    },
    "subtitle": {
      "ru": "Для продуктовых менеджеров и технических основателей инфраструктурных и open-source продуктов.",
      "en": "For product managers and technical founders of infrastructure and open-source products."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "metrics",
    "title": {
      "ru": "Метрики маркетинга, продаж и продукта",
      "en": "Marketing, sales and product metrics"
    },
    "card": {
      "ru": "Как считать воронку, атрибуцию, прогноз, ARR, удержание и активацию так, чтобы все отделы получали одинаковые числа.",
      "en": "How to calculate the funnel, attribution, forecasts, ARR, retention and activation so that every department gets the same numbers."
    },
    "summary": {
      "ru": "Сквозной курс о метриках инфраструктурной компании с открытой версией, облачным сервисом и отделом продаж: определения и когорты, воронка от посетителя до расширения, атрибуция и эксперименты, воронка сделок и прогноз, повторяющаяся выручка и эффективность роста, активация, PQA и выручка от потребления, дашборды и единый источник истины. Все формулы показаны на сквозных учебных примерах, а публичные цифры компаний разобраны по первоисточникам.",
      "en": "An end-to-end course on metrics for an infrastructure company with an open edition, a cloud service and a sales team: definitions and cohorts, the funnel from visitor to expansion, attribution and experiments, sales pipeline and forecasting, recurring revenue and growth efficiency, activation, PQA and consumption revenue, dashboards and a single source of truth. Every formula is illustrated through connected teaching examples, and public company figures are examined using primary sources."
    },
    "subtitle": {
      "ru": "Для маркетологов, руководителей продаж, продакт-менеджеров, аналитиков и основателей.",
      "en": "For marketers, sales leaders, product managers, analysts and founders."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "events",
    "title": {
      "ru": "События и выступления",
      "en": "Events and talks"
    },
    "card": { "ru": "Портфель событий под профиль клиента, вебинары, митапы, доклады, своя конференция и стенд, и окупилось ли это.", "en": "An event portfolio built on the customer profile, webinars, meetups, talks, your own conference and booth, and whether it paid off." },
    "summary": {
      "ru": "Как получать пользу от событий в любом сегменте инфраструктуры: портфель площадок от конференций облачных провайдеров и отраслевых событий вроде PGConf, SREcon, RSAC и NANOG до пользовательских конференций вендоров и местных сообществ, вебинары, онлайн-воркшопы с лабораторией, митапы как ежедневная работа, заявки и доклады, своя конференция очно и онлайн, что фонды дают проекту для событий, работа на стенде и конференция без стенда. Отдельно — как считать, окупилось ли событие, и почему число сканов бейджей ничего не говорит. В конце — подготовка к KubeCon за восемь недель в симуляторе.",
      "en": "How to benefit from events in any infrastructure segment: a portfolio of venues from cloud provider conferences and industry events such as PGConf, SREcon, RSAC and NANOG to vendor user conferences and local communities, webinars, online workshops with labs, meetups as daily work, proposals and talks, running your own conference in person and online, what foundations offer a project for events, staffing a booth and attending a conference without one. A separate focus is calculating whether an event paid off and why badge scan counts tell you nothing. The course ends with eight weeks of KubeCon preparation in a simulator."
    },
    "subtitle": {
      "ru": "Для DevRel, маркетологов, основателей и инженеров-докладчиков.",
      "en": "For DevRel professionals, marketers, founders and engineers who give talks."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "oss",
    "title": {
      "ru": "Open source: проект, сообщество и управление",
      "en": "Open source: project, community and governance"
    },
    "card": { "ru": "Управление открытым проектом, сообщество, выбор фонда и его стоимость, кризисы. В конце — год в инкубаторе.", "en": "Governing an open project, community, choosing a foundation and its cost, crises. Ends with a year in the incubator." },
    "summary": {
      "ru": "Как развивать открытый проект, который создала или поддерживает компания: модели заработка и уроки смены лицензий, управление проектом и нейтральность, участники и менторство, сообщество, выбор юридического дома проекта среди фондов — ASF, Linux Foundation и её отраслевых фондов, Eclipse, NumFOCUS, Conservancy, — права и стоимость передачи на три года, уровни зрелости и льготы на примере CNCF, сигналы использования и кризисы. В конце — год проекта в инкубаторе CNCF в симуляторе.",
      "en": "How to develop an open project created or supported by a company: revenue models and lessons from license changes, project governance and neutrality, contributors and mentorship, community, choosing a legal home for the project among foundations—ASF, the Linux Foundation and its sub-foundations, Eclipse, NumFOCUS, Conservancy—the rights and three-year cost of a transfer, maturity levels and benefits using CNCF as the example, usage signals and crises. The course ends with a simulated year for a project in the CNCF incubator."
    },
    "subtitle": {
      "ru": "Для мейнтейнеров, основателей и руководителей сообщества открытых инфраструктурных проектов.",
      "en": "For maintainers, founders and community leaders of open infrastructure projects."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "strategy",
    "title": {
      "ru": "Стратегия и экосистема",
      "en": "Strategy and ecosystem"
    },
    "card": { "ru": "Категория, рыночные события от смены лицензий до суверенности, партнёры, стандарты и агенты.", "en": "Category, market events from license changes to sovereignty, partners, standards and agents." },
    "summary": {
      "ru": "Долгая стратегия инфраструктурной компании: как рынок учится называть вашу задачу, как превращать рыночные события в проверенные предложения — смены лицензий и условий у VMware, Oracle, Terraform, Redis и Elasticsearch, стоимость наблюдаемости, возврат из облака, дефицит ускорителей, агенты, инциденты доверия и суверенная инфраструктура в разных регионах, — встроенная дистрибуция и партнёры, комиссии маркетплейсов облаков, стандарты, сертификация и обучение, нейросети и агенты как советчики и исполнители.",
      "en": "The long-term strategy of an infrastructure company: how the market learns to name your problem, how to turn market events into tested offers—license and term changes at VMware, Oracle, Terraform, Redis and Elasticsearch, observability costs, cloud repatriation, accelerator scarcity, agents, trust incidents and sovereign infrastructure across regions—embedded distribution and partners, cloud marketplace fees, standards, certification and training, AI and agents as advisers and executors."
    },
    "subtitle": {
      "ru": "Для основателей и руководителей, которые отвечают за положение компании на рынке на годы вперёд.",
      "en": "For founders and executives responsible for the company’s position in the market for years to come."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "finance",
    "category": "business",
    "title": {
      "ru": "Финансы и учёт для основателя",
      "en": "Finance for founders"
    },
    "card": {
      "ru": "Отчёты, деньги, метрики, модель, раунды и налоги американского стартапа на одном сквозном примере с таблицами и калькуляторами.",
      "en": "Statements, cash, metrics, modeling, funding rounds and US startup taxes through one worked example with spreadsheets and calculators."
    },
    "summary": {
      "ru": "Финансы американского стартапа для основателя без финансового образования: P&L, баланс и движение денег на сквозном примере, закрытие месяца и контроль, прогноз денег на тринадцать недель, метрики подписочного бизнеса, финансовая модель от найма, SAFE и пул опционов, признание выручки, федеральные налоги, Делавэр и штаты, инструменты, автоматизация и дашборд основателя.",
      "en": "US startup finance for founders without a finance background: P&L, balance sheet and cash flow through a worked example, month-end close and controls, a thirteen-week cash forecast, subscription business metrics, a hiring-driven financial model, SAFEs and option pools, revenue recognition, federal, Delaware and state taxes, tools, automation and the founder’s dashboard."
    },
    "subtitle": {
      "ru": "Для основателей и операционных директоров американских стартапов, которые хотят понимать свои цифры без бухгалтерского образования.",
      "en": "For founders and COOs of US startups who want to understand their numbers without an accounting background."
    }
  },
  {
    "kind": "course",
    "id": "pr",
    "title": {
      "ru": "PR и коммуникации",
      "en": "PR and communications"
    },
    "card": { "ru": "Аналитики и пресса, первые сутки кризиса и публичность основателя. В конце — неделя кризиса.", "en": "Analysts and the press, the first day of a crisis and the founder in public. Ends with a crisis week." },
    "summary": {
      "ru": "Как работать с аналитиками и прессой и проходить кризисы: брифинги Gartner и правила цитирования, когда пресс-релиз полезен и сколько стоит рассылка, эксклюзивы и эмбарго, первые сутки кризиса и первое заявление, публичность основателя. В конце — неделя кризиса в симуляторе.",
      "en": "How to work with analysts and the press and navigate crises: Gartner briefings and citation rules, when a press release is useful and how much distribution costs, exclusives and embargoes, the first twenty-four hours of a crisis and the first statement, founder visibility. The course ends with a week of crisis in the simulator."
    },
    "subtitle": {
      "ru": "Для тех, кто говорит от имени компании: основателей, руководителей маркетинга и пресс-служб.",
      "en": "For people who speak on behalf of the company: founders, marketing leaders and press teams."
    },
    "category": "business"
  },
  {
    "kind": "course",
    "id": "aicontent",
    "title": {
      "ru": "Нейросети в производстве контента",
      "en": "AI in content production"
    },
    "card": {
      "ru": "Как делать статьи, видео, подкасты, ботов и интерактив с нейросетями: брифы, исследования, редактура, проверки и публикация на реальных проектах.",
      "en": "How to create articles, videos, podcasts, bots and interactive content with AI: briefs, research, editing, checks and publishing on real projects."
    },
    "summary": {
      "ru": "Как производить контент с нейросетями так, чтобы его не было стыдно публиковать: роли редактора и нейросетей, брифы и журналы, исследование до текста, редактура и проверки, иллюстрации, видео и звук, превращение записи в статью, боты и интерактивные материалы, публикация, правила площадок и инструменты. Примеры в курсе взяты из реальных проектов: учебной платформы, музыкальных лонгридов, технического подкаста и статей для Хабра.",
      "en": "How to produce content with AI that you can be proud to publish: the roles of editors and AI, briefs and logs, research before writing, editing and checks, illustrations, video and audio, turning recordings into articles, bots and interactive material, publishing, platform rules and tools. The examples come from real projects: a learning platform, music longreads, a technical podcast and Habr articles."
    },
    "subtitle": {
      "ru": "Для редакторов, контент-маркетологов, авторов технических блогов и продюсеров видео и подкастов.",
      "en": "For editors, content marketers, technical bloggers and video and podcast producers."
    },
    "category": "text-media"
  },
  {
    kind: 'course',
    id: 'csintro',
    category: 'science',
    hidden: true,
    title: bi('Введение в информатику', 'Introduction to computer science'),
    card: bi(
      'Информация и её кодирование, логика и схемы, программы на Python с первого урока, цена алгоритмов, структуры данных, машина Тьюринга и пределы вычислимого, а в конце карта всей информатики.',
      'Information and how it is encoded, logic and circuits, Python programs from the first lesson, the cost of algorithms, data structures, the Turing machine and the limits of computation, and at the end a map of all of computer science.',
    ),
    summary: bi(
      'Курс отвечает на три вопроса, на которые опирается вся информатика: что такое информация и как машина её хранит, что такое алгоритм и сколько он стоит, и что вообще можно вычислить. С первого урока вы пишете программы на Python прямо в браузере, без установки, а трудные идеи трогаете руками: машину из правил, условную машину, которая показывает память программы по шагам, гонки сортировок, поиск на графе и машину Тьюринга. История идей рассказана там, где идея появляется: от Лейбница и Бэббиджа через Буля, Тьюринга и Шеннона до современных машин. В конце курса у вас будет карта всей информатики, где у каждой области есть переход в глубокий курс.',
      'The course answers three questions all of computer science rests on: what information is and how a machine stores it, what an algorithm is and what it costs, and what can be computed at all. From the first lesson you write Python programs right in the browser, with nothing to install, and you touch the hard ideas with your own hands: a machine made of rules, a notional machine that shows a program’s memory step by step, sorting races, graph search and the Turing machine. The history of each idea is told where the idea appears, from Leibniz and Babbage through Boole, Turing and Shannon to modern machines. At the end you get a map of all of computer science, where each area leads on to a deep course.',
    ),
    subtitle: bi('Для взрослых, которые никогда не программировали, для тех, кто пишет код, но информатику не учил, и для тех, кто хочет освежить теорию по первоисточникам.', 'For adults who have never programmed, for those who write code but never studied computer science, and for those who want to refresh the theory from the original sources.'),
  },
  {
    kind: 'course',
    id: 'csmath',
    category: 'science',
    hidden: true,
    title: bi('Математика для информатики и ИИ', 'Mathematics for computer science and AI'),
    card: bi(
      'Логика и доказательства, числа и шифры, комбинаторика и графы, вероятность, линейная алгебра, анализ, статистика, оптимизация и теория информации: математика, на которой стоят алгоритмы, криптография и машинное обучение.',
      'Logic and proofs, numbers and ciphers, combinatorics and graphs, probability, linear algebra, calculus, statistics, optimization and information theory: the mathematics that algorithms, cryptography and machine learning stand on.',
    ),
    summary: bi(
      'Курс ведёт от школьной алгебры к математике обучающейся машины. Сначала он возвращает числа, функции и графики, затем учит языку логики и доказательствам, числам и шифрам, счёту и графам, вероятности, линейной алгебре, анализу, статистике, оптимизации и теории информации, а в последнем модуле вы с нуля выводите линейную и логистическую регрессию и обратное распространение ошибки. Каждую трудную идею вы трогаете на живой модели, ответы и доказательства проверяются автоматически, а в лабораторных вы пишете на Python то, что модуль объяснил. Курс служит фундаментом для курсов по алгоритмам и по ИИ.',
      'The course leads from school algebra to the mathematics of a learning machine. It first brings back numbers, functions and graphs, then teaches the language of logic and proofs, numbers and ciphers, counting and graphs, probability, linear algebra, calculus, statistics, optimization and information theory, and in the last module you derive linear and logistic regression and backpropagation from scratch. You touch every hard idea on a living model, answers and proofs are checked automatically, and in the labs you write in Python what the module has explained. The course is the foundation for the algorithms and AI courses.',
    ),
    subtitle: bi('Для программистов, аналитиков и инженеров, которым математика нужна для работы, и для тех, кто школьную математику забыл или не любил.', 'For programmers, analysts and engineers who need mathematics for their work, and for those who forgot or disliked school mathematics.'),
  },
  {
    kind: 'course',
    id: 'arch',
    category: 'science',
    hidden: true,
    title: bi('Архитектура компьютера', 'Computer architecture'),
    card: bi(
      'От электрона в кремнии через транзистор, вентиль и сумматор к процессору, который вы соберёте сами, а дальше к кэшам, видеокартам и ускорителям нейросетей. Всё можно потрогать на живых моделях, в симуляторе схем и в настоящем Linux во вкладке.',
      'From an electron in silicon through the transistor, the gate and the adder to a processor you build yourself, and on to caches, graphics cards and neural network accelerators. You can touch everything on living models, in a circuit simulator and in real Linux in a browser tab.',
    ),
    summary: bi(
      'Курс поднимается по лестнице машин, из которых состоит компьютер. Он начинается с того, как разность потенциалов в кристалле кремния становится единицей, затем учит собирать из транзисторов вентили, из вентилей сумматоры и триггеры, а из них процессор подмножества RISC-V, который исполняет ваши программы. Дальше курс объясняет, как процессор выполняет несколько команд за такт, как устроены кэши, виртуальная память и шины, как биты становятся картинкой и звуком, как видеокарта и ускорители нейросетей умножают матрицы и какие другие способы считать люди уже пробовали. История вычислительной техники проходит через все модули как цепочка причин и следствий.',
      'The course climbs the ladder of machines a computer is made of. It starts with how a voltage in a silicon crystal becomes a one, then teaches you to build gates from transistors, adders and flip-flops from gates, and from those a processor for a subset of RISC-V that runs your programs. Then it explains how a processor runs several instructions per cycle, how caches, virtual memory and buses work, how bits become a picture and sound, how graphics cards and neural network accelerators multiply matrices, and which other ways of computing people have already tried. The history of computing runs through every module as a chain of causes and consequences.',
    ),
    subtitle: bi('Для тех, кто пишет программы или чинит серверы и хочет понимать, что происходит под ними, и для любого взрослого, которому интересно, как устроен компьютер: программировать и помнить физику заранее не нужно.', 'For those who write programs or run servers and want to understand what happens underneath, and for any adult curious about how a computer works: you do not need to program or remember physics beforehand.'),
  },
  {
    "kind": "course",
    "id": "scithink",
    "title": {
      "ru": "Научное мышление",
      "en": "Scientific thinking"
    },
    "card": { "ru": "Как отличить доказательство от убедительной истории: частоты, причины, исследования и цифры.", "en": "How to tell evidence from a convincing story: base rates, causes, studies and numbers." },
    "summary": {
      "ru": "Как проверять утверждения и не обманываться: уверенность и проверка, базовая ставка, совпадение и причина, исследования в новостях, калибровка собственных оценок, байесовский пересчёт, фейки, манипуляции с цифрами и почему эксперты промахиваются. Курс пригодится каждому, кто читает отчёты, бенчмарки и чужие случаи успеха.",
      "en": "How to check claims and avoid fooling yourself: confidence versus checking, base rates, coincidence and cause, studies in the news, calibrating your own estimates, Bayesian updating, fakes, number tricks and why experts miss. Useful to anyone who reads reports, benchmarks and other people's success stories."
    },
    "subtitle": {
      "ru": "Для всех, кто принимает решения по данным и хочет отличать доказательство от убедительной истории.",
      "en": "For anyone who makes decisions from data and wants to tell evidence from a persuasive story."
    },
    "category": "science"
  },
  {
    kind: 'course',
    id: 'vim',
    category: 'tools',
    hidden: true,
    title: bi('Vim и Neovim: от грамматики до своего плагина', 'Vim and Neovim: from the grammar to your own plugin'),
    card: bi('Правка как язык, справка редактора, макросы, работа на сервере, настройка и свой плагин в настоящих Vim и Neovim.', 'Editing as a language, the editor’s help, macros, work on a server, configuration and your own plugin in real Vim and Neovim.'),
    summary: bi(
      'Курс для тех, кто уже работает в Linux и знает Vim в лучшем случае до `:wq`. Правка строится как язык из операторов, движений и текстовых объектов, ответы ищутся во встроенной справке, а дальше идут поиск и замена, макросы, работа с проектом, редактор на чужом сервере, настройка и свой плагин. Общее ядро одинаково для Vim и Neovim, потом курс разветвляется. Практика идёт в настоящих Vim и Neovim прямо во вкладке браузера, поэтому для курса нужен компьютер с клавиатурой; на телефоне доступен только разбор команд Vim и Emacs, где особые клавиши вынесены на экранные кнопки.',
      'A course for people who already work in Linux and know Vim at best up to `:wq`. Editing is built as a language of operators, motions and text objects, answers come from the built-in help, and then come search and substitution, macros, working with a project, the editor on someone else’s server, configuration and your own plugin. The common core is the same for Vim and Neovim, then the course branches. Practice runs in real Vim and Neovim right in the browser tab, so the course needs a computer with a keyboard; on a phone only the Vim and Emacs command walkthrough is available, with the special keys as on-screen buttons.',
    ),
    subtitle: bi('Для инженеров, которые правят конфиги на серверах, пользуются Vim годами без системы или переходят на Neovim.', 'For engineers who edit configs on servers, have used Vim for years without a system, or are moving to Neovim.'),
  },
  {
    kind: 'course',
    id: 'origami',
    category: 'arts',
    title: bi('Оригами: от первого сгиба до собственных моделей', 'Origami: from the first fold to your own models'),
    card: bi(
      'Схемы в нотации Ёсидзавы — Рэндлетта, базовые формы, модули, тесселяции, математика складывания и собственные модели; каждую схему можно посмотреть в объёме шаг за шагом.',
      'Diagrams in Yoshizawa–Randlett notation, bases, modular models, tessellations, the mathematics of folding and your own designs; every diagram can be watched folding in 3D step by step.',
    ),
    summary: bi(
      'Курс ведёт от первого сгиба долиной до моделей, которые ученик придумывает и чертит сам. Он учит читать схемы в нотации Ёсидзавы — Рэндлетта, складывать девять базовых форм и все стандартные приёмы, собирать модульные многогранники и кусудамы, складывать тесселяции и кривые сгибы, а затем объясняет, почему одни схемы сгибов складываются, а другие нет, и как проектируют модели методом кругов и рек. Каждая схема курса проверена движком, который складывает её из плоского листа, а кнопка «Смотреть сборку» показывает каждый шаг на объёмной модели. Каталог из трёхсот с лишним моделей открыт с первого дня: любую можно сложить сразу, а страница модели ведёт на уроки нужных приёмов.',
      'The course leads from the first valley fold to models the learner designs and draws on their own. It teaches how to read diagrams in Yoshizawa–Randlett notation, fold the nine bases and every standard technique, assemble modular polyhedra and kusudamas, fold tessellations and curved creases, and then explains why some crease patterns fold flat and others do not, and how models are designed with circles and rivers. Every diagram of the course is checked by an engine that folds it from the flat sheet, and the “Watch it fold” button shows each step on a 3D model. A catalogue of more than three hundred models is open from day one: any of them can be folded right away, and a model’s page links to the lessons of the techniques it needs.',
    ),
    subtitle: bi(
      'Для взрослых, которые никогда не складывали ничего сложнее самолётика, и для тех, кто складывает по схемам и хочет придумывать свои модели. Курс можно проходить по порядку, а можно открыть [каталог из трёхсот моделей](/ru/origami/models) и сложить любую сразу: страница модели покажет схему, сборку в объёме и уроки нужных приёмов. Курс проходят для удовольствия, без оценок и отметок о прохождении.',
      'For adults who have never folded anything harder than a paper plane, and for those who fold from diagrams and want to design their own models. Take the course in order, or open the [catalogue of three hundred models](/en/origami/models) and fold any of them straight away: a model’s page shows the diagram, the fold in 3D and the lessons for the techniques it needs. The course is taken for pleasure, with no grades and no progress marks.',
    ),
  },
  {
    kind: 'course',
    id: 'deep',
    category: 'infra',
    title: bi('Kubernetes Deep Dive', 'Kubernetes Deep Dive'),
    card: bi(
      'Как Kubernetes устроен изнутри: от контейнера в ядре Linux до control plane, сети, хранилищ, доступа и своих операторов. Задания выполняются на настоящем kube-apiserver прямо в браузере.',
      'How Kubernetes works on the inside: from the container in the Linux kernel to the control plane, networking, storage, access and your own operators. The tasks run on a real kube-apiserver in your browser.',
    ),
    summary: bi(
      'Как Kubernetes устроен изнутри, начиная с контейнера: пространства имён, корень контейнера из слоёв образа, контрольные группы, сеть контейнера и программа runc, которая собирает из всего этого контейнер.',
      'How Kubernetes works on the inside, starting with the container: namespaces, a root made of image layers, control groups, the container network and the runc runtime.',
    ),
  },
  {
    kind: 'course',
    id: 'cozystack-fundamentals',
    category: 'infra',
    hidden: true,
    title: bi('Основы Cozystack', 'Cozystack Fundamentals'),
    card: bi(
      'Что такое платформа для построения облаков, из каких слоёв состоит Cozystack, как устроены тенанты и каталог. Вы заказываете базу данных и виртуальную машину в настоящей консоли Cozystack, которая работает прямо в браузере.',
      'What a platform for building clouds is, the layers of Cozystack, its tenants and catalog. You order a database and a virtual machine in the real Cozystack console, running right in your browser.',
    ),
    summary: bi(
      'Курс о том, что такое Cozystack — платформа для построения облаков: из каких слоёв она состоит, как устроены тенанты и каталог приложений. Вы заказываете базу данных и виртуальную машину в настоящей консоли Cozystack и через kubectl, а потом выводите узел на обслуживание и выключаете его. Платформа с тремя узлами работает прямо во вкладке браузера.',
      'A course on what Cozystack is, a platform for building clouds: the layers it is made of, how tenants and the application catalog work. You order a database and a virtual machine in the real Cozystack console and with kubectl, then take a node down for maintenance and power one off. A platform with three nodes runs right in your browser tab.',
    ),
    subtitle: bi('Для инженеров, архитекторов и всех, кто выбирает платформу или начинает с ней работать. Пригодятся основы Linux и Kubernetes из профессии DevOps, а лабораторные запускают Cozystack во вкладке браузера на компьютере, без своих серверов. Руководителю, который выбирает платформу, хватит урока [«Почему облако строят на Kubernetes»](/ru/lesson/cozystack-fundamentals.why-kubernetes) со сравнением Cozystack с OpenStack, Proxmox и VMware и урока [«Что руководителю нужно знать о данных, безопасности и цене»](/ru/lesson/cozystack-fundamentals.choosing-platform), а подробности для службы безопасности дают уроки [«Как платформа хранит тома и файлы»](/ru/lesson/cozystack-fundamentals.storage) и [«Сеть и наблюдение»](/ru/lesson/cozystack-fundamentals.network-observability). Администратору VMware или Proxmox, который не работал с Kubernetes, первый урок курса [«Что продаёт облако»](/ru/lesson/cozystack-fundamentals.cloud-services) называет семь уроков Kubernetes, с которых стоит начать, и модули курса, нужные для переезда машин. Разработчик, которому нужно только заказать базу данных для своего сервиса, может начать с модуля 4, прочитав перед ним урок [«Тенант как единица изоляции»](/ru/lesson/cozystack-fundamentals.tenants) и раздел об уровнях доступа урока [«Квоты и уровни доступа»](/ru/lesson/cozystack-fundamentals.quotas-access).', 'For engineers, architects and anyone choosing the platform or starting with it. The basics of Linux and Kubernetes from the DevOps profession help, and the labs run Cozystack in a browser tab on a computer, with no servers of your own. A manager choosing a platform needs only the lesson [“Why clouds are built on Kubernetes”](/en/lesson/cozystack-fundamentals.why-kubernetes), which compares Cozystack with OpenStack, Proxmox and VMware, and the lesson [“What a decision-maker needs to know about data, security and cost”](/en/lesson/cozystack-fundamentals.choosing-platform), while the lessons [“How the platform stores volumes and files”](/en/lesson/cozystack-fundamentals.storage) and [“Networking and observability”](/en/lesson/cozystack-fundamentals.network-observability) give the details for the security team. For a VMware or Proxmox administrator who has not worked with Kubernetes, the first lesson of the course, [“What a cloud sells”](/en/lesson/cozystack-fundamentals.cloud-services), names the seven Kubernetes lessons to start with and the modules of the course needed to move machines. A developer who only needs to order a database for a service can start at module 4 after reading the lesson [“The tenant, the unit of isolation”](/en/lesson/cozystack-fundamentals.tenants) and the part on access levels in the lesson [“Quotas and access levels”](/en/lesson/cozystack-fundamentals.quotas-access).'),
  },
  {
    kind: 'course',
    id: 'cozystack-app-teams',
    category: 'infra',
    hidden: true,
    title: bi('Cozystack для команд приложений', 'Cozystack for Application Teams'),
    card: bi(
      'Как команде запустить свой сервис на Cozystack с правами одного тенанта: базы, кэш, очереди, бакеты, пароли, резервные копии, машина, свой кластер Kubernetes, публикация, GitOps и поиск неисправностей.',
      'How a team runs its service on Cozystack with the rights of one tenant: databases, cache, queues, buckets, passwords, backups, a machine, its own Kubernetes cluster, exposure, GitOps and troubleshooting.',
    ),
    summary: bi(
      'Курс для команды, которая запускает свой сервис на Cozystack с правами одного тенанта: базы данных, кэш, очереди и бакеты, пароли и резервные копии, виртуальная машина и свой кластер Kubernetes, публикация наружу, GitOps, метрики, журналы и поиск неисправностей. Платформа с тремя узлами работает во вкладке браузера.',
      'A course for a team that runs its service on Cozystack with the rights of one tenant: databases, a cache, queues and buckets, passwords and backups, a virtual machine and a Kubernetes cluster of its own, exposing services, GitOps, metrics, logs and troubleshooting. A platform with three nodes runs in your browser tab.',
    ),
    // The first paragraph of the course page, written for the manager who chooses training for a team (persona report reviews/C1/15-olga).
    subtitle: bi(
      'Курс для разработчиков и руководителей команд, которые переносят свои сервисы на Cozystack — платформу для построения облаков. После курса команда сама заказывает и меняет базы данных, кэш, очереди сообщений, бакеты для файлов и виртуальные машины, заводит собственный кластер Kubernetes, открывает сервис пользователям, делает резервные копии и восстанавливает из них данные, и для всего этого ей не нужно писать заявки администраторам платформы. Команда понимает, где кончаются её права, и по состоянию приложений отличает неполадку, которую исправит сама, от той, о которой нужно сообщить команде платформы. Всё это отрабатывается на платформе из трёх узлов, которая работает во вкладке браузера, а экзамен засчитывает не ответы на вопросы, а состояние платформы после работы ученика. Руководителю, который выбирает обучение для команды, достаточно прочитать итоговый урок «Курс в одной картине и экзамен».',
      'A course for developers and team leads who are moving their services to Cozystack, a platform for building clouds. After the course a team orders and changes databases, a cache, message queues, buckets for files and virtual machines on its own, runs a Kubernetes cluster of its own, opens a service to its users, takes backups and restores data from them, all without filing requests to the platform administrators. The team knows where its rights end, and from the state of its applications it tells a fault it can fix itself from one it must report to the platform team. All of this is practised on a three-node platform that runs in a browser tab, and the exam counts the state of the platform after the learner’s work, not answers to questions. A manager choosing training for a team needs to read only the closing lesson, “The course in one picture and the exam”.',
    ),
  },
  {
    kind: 'course',
    id: 'cozystack-platform-operator',
    category: 'infra',
    hidden: true,
    title: bi('Оператор платформы Cozystack', 'Cozystack Platform Operator'),
    card: bi(
      'Как платформенной команде обслуживать Cozystack для своей компании или внешних клиентов: пакеты платформы, дерево тенантов, подключение и отключение клиентов, квоты, доступ, каталог, резервные копии, здоровье и ёмкость, кластеры и машины клиентов, разбор обращений.',
      'How a platform team runs Cozystack for its company or for external customers: platform packages, the tenant tree, onboarding and offboarding customers, quotas, access, the catalog, backups, health and capacity, customers’ clusters and machines, working tickets.',
    ),
    summary: bi(
      'Курс для платформенной команды, которая обслуживает Cozystack для своей компании или для внешних клиентов. Он разбирает, как платформа собрана из пакетов, как строить дерево тенантов, подключать и отключать клиентов, раздавать квоты и доступ через Keycloak, вести каталог и резервные копии как услугу, следить за здоровьем и ёмкостью платформы, обслуживать кластеры и машины клиентов и разбирать обращения. Платформа с тремя узлами работает во вкладке браузера.',
      'A course for a platform team that runs Cozystack for its company or for external customers: how the platform is built from packages, the tenant tree, onboarding and offboarding customers, quotas, access through Keycloak, the catalog, backups as a service, platform health and capacity, customers’ clusters and virtual machines, and working tickets. A platform with three nodes runs in your browser tab.',
    ),
    subtitle: bi(
      'Курс для инженеров платформенных команд и провайдеров, которые обслуживают Cozystack — платформу для построения облаков — для отделов своей компании или для внешних клиентов. Перед ним нужно пройти курс «Cozystack для команд приложений»: этот курс продолжает его с той стороны, где работает платформенная команда. Курс пользуется словами RoleBinding, SubjectAccessReview, CRD и контроллер без объяснения, поэтому нужно знать RBAC, CRD и контроллеры Kubernetes на уровне модулей 7 и 8 курса Kubernetes Deep Dive. После курса вы читаете платформу по её пакетам и HelmRelease, строите дерево тенантов с квотами, подключаете и отключаете клиентов, выдаёте доступ и разбираете обращения клиентов по настоящим сообщениям платформы.',
      'A course for engineers on platform teams and at providers who run Cozystack, a platform for building clouds, for the departments of their company or for external customers. Take the “Cozystack for Application Teams” course first: this course picks up where it left off, from the platform team’s side. The course uses the words RoleBinding, SubjectAccessReview, CRD and controller without explaining them, so you need to know Kubernetes RBAC, CRDs and controllers at the level of modules 7 and 8 of Kubernetes Deep Dive. After the course you can read the platform’s state from its packages and HelmReleases, build a tenant tree with quotas, onboard and offboard customers, grant access and work customers’ tickets from the platform’s real messages.',
    ),
  },
  {
    kind: 'track',
    id: 'english',
    category: 'languages',
    title: bi('Общий английский: от A1 до C2', 'General English: A1 to C2'),
    card: bi('Шесть уровней по шкале CEFR, от первых фраз до свободного владения. Грамматика объясняется на живых моделях, слух тренируется на записях, темп и паузы вашей речи разбираются по записи голоса, а говорить вы учитесь в разговоре с нейросетью.', 'Six CEFR levels, from first phrases to mastery: grammar as living models, listening, your pace and pauses checked from a recording of your voice and conversation with an AI.'),
    summary: bi('Линейка общего английского из шести курсов-уровней по шкале CEFR, которые проходятся по порядку.', 'General English: six level courses on the CEFR scale, taken in order.'),
    levels: [
      { block: 'en-a1', name: 'A1', hours: 55, coming: true, title: bi('A1: первые шаги', 'A1: first steps'), summary: bi('Как познакомиться, назвать числа и время, рассказать о семье, сделать покупку и задать простой вопрос.', 'Introductions, numbers, time, family, shopping and simple questions.') },
      { block: 'en-a2', name: 'A2', hours: 70, coming: true, title: bi('A2: повседневная жизнь', 'A2: everyday life'), summary: bi('Как рассказать о прошлом и планах, о поездках и работе, сравнить, попросить и посоветовать.', 'The past and plans, travel, work, comparisons, requests and advice.') },
      { block: 'en-b1', name: 'B1', hours: 90, title: bi('B1: самостоятельный пользователь', 'B1: independent user'), summary: bi('Как рассказать историю о прошлом, объяснить, как что устроено, построить предположение, передать чужие слова и поспорить.', 'Stories about the past, processes, hypotheticals, reported speech and discussion.') },
      { block: 'en-b2', name: 'B2', hours: 100, coming: true, title: bi('B2: уверенный пользователь', 'B2: confident user'), summary: bi('Сложные времена и модальные глаголы, аргументация, деловая переписка и естественная разговорная речь.', 'Complex tenses and modality, argument, business writing and natural speech.') },
      { block: 'en-c1', name: 'C1', hours: 103, coming: true, title: bi('C1: профессиональное владение', 'C1: proficient user'), summary: bi('Регистр и стиль, идиомы, академическое письмо и публичные выступления.', 'Register and style, idiom, academic writing and public speaking.') },
      { block: 'en-c2', name: 'C2', hours: 100, coming: true, title: bi('C2: свободное владение', 'C2: mastery'), summary: bi('Тонкие оттенки значения, литература, юмор и речь носителей в любом темпе.', 'Shades of meaning, literature, humour and native speech at any pace.') },
    ],
  },
  {
    kind: 'course',
    id: 'en-b1',
    hidden: true,
    track: 'english',
    category: 'languages',
    title: bi('Английский B1: самостоятельный пользователь', 'English B1: independent user'),
    summary: bi('Курс уровня B1 в линейке общего английского.', 'The B1 level of General English.'),
    subtitle: bi('Правила даются по-английски, а краткий пересказ по-русски открывается кнопкой «Кратко по-русски». Открыты все десять модулей уровня: от модуля «Что с вами уже случалось» до модуля «Спор и обсуждение».', 'Rules and explanations are in English. All ten modules of B1 are open, from “Life so far” to “Discussion”.'),
  },
  {
    kind: 'workshop',
    id: 'kubernetes-in-90-minutes',
    category: 'infra',
    title: bi("Kubernetes за 90 минут: namespaces, reconcile loop, операторы, автомасштабирование и GitOps", 'Kubernetes in 90 minutes: namespaces, the reconcile loop, operators, autoscaling and GitOps'),
    card: bi("Воркшоп на живом кластере Kubernetes во вкладке браузера. Вы запустите базу данных, которой управляет оператор, и своё приложение, переведёте приложение на GitOps и автомасштабирование, а потом выключите узел, удалите всё и восстановите.",
      'A workshop on a live Kubernetes cluster in your browser tab. You run a database managed by an operator and your own app, move the app to GitOps and autoscaling, then power off a node, delete everything and bring it back.',
    ),
    summary: bi("Воркшоп идёт на живом кластере Kubernetes, который работает в этой вкладке браузера: три узла, оператор баз данных, GitOps и автомасштабирование. Вы построите маленькое облако для приложения доставки еды DuckEats, нагрузите его, выключите один из узлов, удалите всё и восстановите. Опыт с Kubernetes не нужен: каждое понятие, каждая команда и каждая строка файлов YAML объясняются по ходу работы.",
      'The workshop runs on a live Kubernetes cluster inside this browser tab, with three nodes, a database operator, GitOps and autoscaling. You build a small cloud for the DuckEats food delivery app, load it, power off one of its nodes, delete everything and bring it back. You need no Kubernetes experience: every concept, every command and every line of YAML is explained as you go.',
    ),
    workshop: {
      minutes: 90,
      level: bi("Опыт работы с Kubernetes не нужен", 'No Kubernetes experience needed'),
      builds: bi("Маленькое облако для приложения доставки еды. В нём работают кластер PostgreSQL под управлением оператора и приложение, которое вы сначала запускаете сами, а потом передаёте Flux, чтобы тот разворачивал его из git. К ним вы добавите автомасштабирование, резервные копии в объектном хранилище и восстановление базы на заданный момент времени.",
        'A small cloud for a food delivery app: a PostgreSQL cluster run by an operator, an app you run yourself and then let Flux deploy from git, an autoscaler, backups to object storage and a restore to a point in time.',
      ),
      learn: [
        bi("Что такое кластер, узел и под и как Deployment и ReplicaSet держат нужное число копий программы", 'What a cluster, a node and a pod are, and how a Deployment and a ReplicaSet keep the right number of copies of a program running'),
        bi("Как устроен reconcile loop: контроллер сравнивает желаемое состояние с настоящим и устраняет разницу, откуда бы это состояние ни пришло, из команды или из файла", 'How the reconcile loop works: a controller compares the desired state with the current one and removes the difference, whether that state came from a command or a file'),
        bi("Как устроена команда kubectl, как следить за кластером командами с флагом -w и что делает каждая строка файла YAML", 'How a kubectl command is built, how to watch the cluster with -w, and what each line of a YAML file does'),
        bi("Что такое пространство имён (namespace) и зачем приложение, Flux и резервные копии лежат в разных пространствах", 'What a namespace is and why the app, Flux and the backups live in different ones'),
        bi("Чем оператор отличается от обычного контроллера и как он превращает одно описание в базу данных из трёх экземпляров вместе с Secret и Service", 'How an operator differs from an ordinary controller and turns one description into a database of three instances with its Secret and Services'),
        bi("Как запустить своё приложение: образ, пароль из Secret, запросы ресурсов, проверки здоровья, журнал и Service", 'How to run your own app: the image, a password from a Secret, resource requests, health checks, the log and a Service'),
        bi("Как Flux по принципу GitOps берёт приложение под управление и отменяет ручные правки, сверяя кластер с git", 'How Flux, following GitOps, takes the app over and undoes changes made by hand by comparing the cluster with git'),
        bi("Как метрики и HorizontalPodAutoscaler меняют число копий под нагрузкой", 'How metrics and the HorizontalPodAutoscaler change the number of copies under load'),
        bi("Что происходит, когда сервер выключается, и как база переключается на реплику", 'What happens when a server powers off, and how the database fails over to a replica'),
        bi("Как резервные копии и журнал изменений базы возвращают данные на нужный момент времени", 'How backups and the database\'s change log bring the data back to a chosen moment'),
      ],
      plan: [
        { minutes: '0–14', title: bi("Настоящий кластер и reconcile loop", 'A real cluster and the reconcile loop') },
        { minutes: '14–28', title: bi("Пространства имён и оператор базы данных", 'Namespaces and a database operator') },
        { minutes: '28–38', title: bi("Своё приложение в кластере", 'Your own app in the cluster') },
        { minutes: '38–48', title: bi("Приложение приходит из git", 'The app comes from git') },
        { minutes: '48–60', title: bi("Автомасштабирование — это цикл с обратной связью", 'Autoscaling is a feedback loop') },
        { minutes: '60–68', title: bi("Выдернуть вилку из розетки", 'Pull the plug') },
        { minutes: '68–86', title: bi("Где хранится состояние", 'Where state lives') },
        { minutes: '86–90', title: bi("Что вы увидели", 'What you saw') },
      ],
      prerequisites: [
        bi("Ноутбук с браузером и около 1,5\u00a0ГБ свободной памяти", 'A laptop with a desktop browser and about 1.5 GB of free memory'),
        bi("Умение набирать команды в терминале; всё остальное объясняется по ходу работы", 'Basic comfort with typing commands in a terminal; everything else is explained as you go'),
      ],
      held: [{ place: bi("Технологический институт Стивенса", 'Stevens Institute of Technology'), date: '2026-12-10' }],
      formerLabIds: ['cloud-90'],
      formerIds: ['build-and-break-a-cloud'],
    },
  },
  {
    kind: 'tool',
    id: 'time-machine',
    category: 'infra',
    title: bi('Машина времени Kubernetes', 'Kubernetes Time Machine'),
    card: bi(
      'Все версии Kubernetes от v0.2 (2014 год) до v1.38 запускаются прямо в браузере, и у каждой версии есть песочница с её настоящим control plane. Десять задач проводят вас по версиям и показывают, как одну и ту же работу делали в разные годы, а карта возможностей и сравнение версий показывают, когда каждая возможность появилась, стала стабильной и была удалена.',
      'Every Kubernetes version from v0.2 (2014) to v1.38 runs right in your browser, each with a sandbox holding its real control plane. Ten tasks take you through the versions and show how the same job was done in different years, while the feature map and the version comparison show when each feature appeared, became stable and was removed.',
    ),
    summary: bi(
      'Все минорные версии Kubernetes от v0.2 (2014 год) до v1.38 (2026 год) на одной шкале. На странице каждой версии есть ссылки на её документацию и заметки о выпуске, а в песочнице работает настоящий kube-apiserver той версии с её скедулером, контроллерами и командной строкой той эпохи.',
      'Every minor version of Kubernetes from v0.2 (2014) to v1.38 (2026) on one timeline. Each version’s page links its documentation and release notes, and its sandbox runs that version’s real kube-apiserver with its scheduler, controllers and the command-line tool of its time.',
    ),
  },
];

export const visibleProducts = (kind: Product['kind']): Product[] => PRODUCTS.filter((p) => p.kind === kind && !p.hidden);

export function productRoute(p: Product): Route {
  if (p.kind === 'profession') return { name: 'profession', id: p.id };
  if (p.kind === 'track') return { name: 'track', id: p.id };
  if (p.kind === 'workshop') return { name: 'workshop', id: p.id };
  // The only tool so far; a second one gets its own route here.
  if (p.kind === 'tool') return { name: 'time-machine' };
  return { name: 'course', id: p.id };
}

/** The track a level course belongs to. */
export function trackOf(courseId: string): Product | undefined {
  return PRODUCTS.find((p) => p.kind === 'track' && p.levels?.some((l) => l.block === courseId));
}

export function productById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

/** The first visible profession — pages that belong to a profession breadcrumb to it. */
export function defaultProfession(): Product | undefined {
  return visibleProducts('profession')[0];
}

/** What a category means, for the categories whose section carries a line under its title. */
export const CATEGORY_SUMMARY: Partial<Record<CategoryId, Bi>> = {
  business: bi('Курсы для тех, кто продвигает, продаёт и развивает открытый инфраструктурный продукт: каждый можно проходить отдельно, а вместе они складываются в работу компании от продукта до продаж.', 'Courses for people who promote, sell and develop an open infrastructure product: each stands on its own, and together they cover a company’s work from product to sales'),
  languages: bi('Школа иностранных языков с линейками уровней и курсами по отдельным навыкам.', 'The language school: level tracks and skill courses.'),
};

/** The order of the business courses inside their category. */
const BUSINESS_ORDER = ['marketing', 'sales', 'product', 'metrics', 'events', 'oss', 'strategy', 'finance', 'pr'];

export interface CatalogGroup {
  category: CategoryId;
  title: Bi;
  summary?: Bi;
  products: Product[];
}

/** Products grouped by category, in category order; empty categories are left out. */
export function catalogGroups(products: Product[]): CatalogGroup[] {
  return CATEGORIES.map((c) => {
    const inside = products.filter((p) => p.category === c.id);
    if (c.id === 'business') inside.sort((a, b) => BUSINESS_ORDER.indexOf(a.id) - BUSINESS_ORDER.indexOf(b.id));
    return { category: c.id, title: c.title, summary: CATEGORY_SUMMARY[c.id], products: inside };
  }).filter((g) => g.products.length > 0);
}

