// Scenario «Пожар на химзаводе у реки» / "Fire at the chemical plant by the
// river": one morning shift, the reporter's role, in a fictional city that
// belongs to no real country, so the course teaches journalism rather than one
// country's institutions. Both language versions describe the same world: the
// same facts, people, documents and timings; only the prose and the patterns
// that read the learner's language differ.
//
// Hidden in the world: the casualty count rises (5 by 07:00, 11 and one dead by
// 10:00), the first official figure (two injured) is low, the viral figure
// (40 dead) is false, an old flood photo from another town circulates as
// today's spill, and the city hall extends the evacuation order at 09:20.
// The patterns of a fact must keep matching after any rewrite of the
// learner-facing texts (they match the learner's story, not the prose).

import type { Scenario } from '../engine/newsroom/types';

type Lang = 'ru' | 'en';

function build(lang: Lang): Scenario {
  const ru = lang === 'ru';
  const p = <T>(r: T, e: T): T => (ru ? r : e);

  const CASUALTY = p('пострада|жертв|ранен|погиб|госпитал|больниц|сколько|люд|человек|отрав', 'hurt|injur|casualt|victim|dead|died|kill|hospital|how many|people|poison|toxic|sick');
  const DOUBT = p(
    'слух|фейк|не подтвержд|ложн|опроверг|соцсет|неправд|не соответству|нет данных|не подтвердил|не называ(?:л|ют|ет)|не сообщал|никто не подтвердил|нет подтверждени|официально не',
    'rumou?r|fake|hoax|unconfirmed|unverified|not (?:been )?(?:confirmed|verified)|could not be (?:confirmed|verified)|false|denied|debunk|refut|dismiss|reject|unfounded|baseless|social media|untrue|not true|no evidence|no data|did not confirm|has not confirmed|no (?:official|agency|authority|service)|did not report|have not reported|has not reported',
  );
  // Number patterns. Every alternative of a mark starts a word (markRe), so the
  // word forms carry their own ending where a longer word could follow.
  const TWO = p('2(?!\\d)|дво[еи]\\p{L}*|двух|два(?![\\p{L}])', '2(?!\\d)|two(?![\\p{L}])');
  const FIVE = p('5(?!\\d)|пят[еьи]\\p{L}*', '5(?!\\d)|five(?![\\p{L}])');
  const ELEVEN = p('11(?!\\d)|одиннадцат', '11(?!\\d)|eleven');
  const ONE = p('1(?!\\d)|один(?![\\p{L}])|одного|одной|одна(?![\\p{L}])|рабоч(?:ий|его)(?![\\p{L}])|мужчин[аы]?(?![\\p{L}])|работник(?:а)?(?![\\p{L}])|сотрудник(?:а)?(?![\\p{L}])|оператор(?:а)?(?![\\p{L}])', '1(?!\\d)|one(?![\\p{L}])|(?:a|an|the) (?:\\p{L}+ )?(?:man|woman|worker|person|operator|employee)(?![\\p{L}])');
  const THREE = p('3(?!\\d)|три(?![\\p{L}])|трех|трое|втрое', '3(?!\\d)|three|threefold|triple');
  const FORTY = p('40(?!\\d)|сорок', '40(?!\\d)|forty');
  const HOSPITAL = p('госпитал|больниц|пострада|отравл|медик|достав|привез|поступил', 'hospital|injur|hurt|poison|medic|admitted|taken to|brought to|treated');
  const PEOPLE_LEAK = p(
    'человек|привез|доставл|доставили|поступ|пациент|надыш|пострада|отравл|госпитал|больн|люд',
    'people|patients?|brought|admitted|taken in|came in|treated|hurt|injur|poison|hospital|inhal|breath',
  );
  const OFFICIAL = p(
    'мэри|администрац|власт|по данным|по имеющимся|по словам|сообщ|заявил|утвержда|официальн',
    'city hall|mayor|authorit|official|according to|said|says|reported|announced|stated|claims?',
  );
  const ANON = p(
    'аноним|без имени|не назов|не укаж|не будем называть|не раскро|не упомян|не буду называть|не стану называть|называть не буд|называть не стан|не буду указывать|не появится|писать не буд|ни имени|не будет имени|имени не будет|имя (?:\\p{L}+ )?не (?:назов|буду|будем|стану|появ)|фамили\\p{L}* (?:вашу |вашей )?(?:не|писать не)',
    "anonym|not name you|won't name you|will not name you|not to name you|without your name|keep your name out|off the record|not be named|won't be named|will not be named|won't use your name|will not use your name|not use your name|no names|won't identify you|will not identify you|not identify you|won't put you on the record|will not put you on the record|not put you on the record|your name (?:won't|will not) (?:appear|be)",
  );
  const ASK_NAME = p(
    'как вас зовут|представьтесь|назовите (ваше |свое )?(имя|фамилию)|ваша фамилия|под своим имен|можно сослаться на вас',
    "what is your name|what's your name|your full name|can i (?:use|quote|print) your name|can (?:i|we) (?:put you|have (?:this|that|you)|go) on the record|on the record\\?|can i name you|spell your name",
  );

  return {
    id: ru ? 'news.chem-fire' : 'news.chem-fire.en',
    lang,
    title: p('Пожар на химзаводе у реки', 'Fire at the chemical plant by the river'),
    premise: p(
      'Шесть утра. Вы дежурите репортёром в городском издании Нордвика. На химзаводе у реки горит склад растворителей, и лента вот-вот наполнится видео, цифрами и догадками. За смену нужно выяснить, что произошло на самом деле, и выпустить точную новость раньше, чем слухи станут «фактами» в чужих заголовках.',
      'It is six in the morning, and you are the reporter on duty at a city news site in Nordwick. A solvent warehouse is burning at the chemical plant by the river, and the feed is about to fill with videos, figures and guesses. In one shift you have to find out what really happened and publish an accurate story before the rumours turn into “facts” in other outlets’ headlines.',
    ),
    startClock: 6 * 60,
    length: 480,
    role: 'reporter',
    contacts: ['fire', 'mayor', 'plant', 'eco', 'investigators', 'water', 'health'],
    facts: [
      {
        id: 'F-fire', statement: p('На химзаводе у реки с 05:10 идёт пожар.', 'A fire has been burning at the chemical plant by the river since 05:10.'), truth: 'true', category: 'event', key: true, from: 0,
        marks: p(['пожар(?!отуш|н)|горит|горел|возгоран|пламя|огонь|тушат|тушен', 'химзавод|завод|предприяти|комбинат|склад'], ['fire|burn|blaze|flames|on fire', 'plant|factory|chemical|works|warehouse|site']), origin: 'scene',
      },
      {
        id: 'F-fire-out', statement: p('Пожар потушен.', 'The fire is out.'), truth: 'false', category: 'event', from: 0,
        marks: p(['пожар|огонь|возгоран|пламя', 'потушен|потушили|ликвидирован|ликвидировали|погашен'], ['fire|blaze|flames', 'extinguished|put out|is out|was out|been out']),
        unless: [DOUBT, p('не потуш|не ликвидир|не удалось|еще не|пока не|продолжа|до сих пор', "not (?:yet )?(?:been )?(?:extinguished|put out)|still|yet to|continu|until|before|once")], fix: p('Пожар в это утро так и не потушили до конца смены. О том, идёт ли тушение, спрашивают пожарных и пишут то, что они сказали: «по данным пожарной службы, тушение продолжается».', 'The fire was still burning at the end of the shift. Ask the fire service whether it is still burning and write what they said: “firefighters are still at the scene, the fire service said”.'), origin: 'feed',
      },
      {
        id: 'F-warehouse', statement: p('Горит склад растворителей, в нём хранится толуол.', 'The solvent warehouse is on fire; it stores toluene.'), truth: 'true', category: 'event', key: true, from: 0,
        marks: p(['склад', 'растворител|толуол|химикат|химическ'], ['warehouse|store|storage', 'solvent|toluene|chemical']), origin: 'scene',
      },
      {
        id: 'F-cause-open', statement: p('Причина пожара пока не установлена.', 'The cause of the fire has not been established yet.'), truth: 'true', category: 'cause', from: 0,
        marks: p(['причин', 'не установ|устанавлива|выясня|неизвестн|не известн'], ['cause', 'not (?:yet )?(?:been )?(?:established|known|clear|determined)|unknown|unclear|under investigation|being investigated|investigat']), origin: 'fire-service',
      },
      {
        id: 'F-arson', statement: p('Склад подожгли бастующие рабочие.', 'Striking workers set the warehouse on fire.'), truth: 'false', category: 'cause', from: 0,
        marks: p(['подж|поджог|поджигат|подожгл'], ['arson|set (?:the warehouse |it )?(?:on )?fire|set fire|torched|deliberately']), unless: [DOUBT], fix: p('Версию о поджоге распространял анонимный аккаунт, и никто её не подтвердил. Причину пожара называют только со ссылкой на пожарных или следователей, а пока её нет, пишут «причину пожара выясняют».', 'An anonymous account spread the arson story, and nobody confirmed it. Give a cause only on the word of the fire service or investigators; until then write “the cause of the fire is being investigated”.'), origin: 'feed',
      },
      {
        id: 'F-mayor-two', statement: p('В 06:30 мэрия сообщила о двух пострадавших.', 'At 06:30 City Hall reported two people hurt.'), truth: 'true', category: 'casualties', from: 30, until: 240, supersededBy: 'F-hosp-11',
        marks: p(['мэри|администрац|власт|чиновник|официальн', TWO, 'пострада|ранен|госпитализ|отравил'], ['city hall|mayor|authorit|official', TWO, 'hurt|injur|hospital|poison|casualt']), need: [TWO],
        // «Пострадавших нет» denies this figure, and is false from 06:30.
        deny: p(['пострадавш\\p{L}* нет|никто не пострадал|без пострадавших|обошлось без пострадавш|пострадавших не было'], ['no one (?:was |has been )?(?:hurt|injured)|nobody (?:was |has been )?(?:hurt|injured)|no injuries|no (?:one|people) hurt|no casualties']),
        // The spokesman says «пострадали два человека» without naming City Hall: in his mouth that is this figure.
        leak: p([TWO, 'пострада|ранен|госпитализ|отравил'], [TWO, 'hurt|injur|hospital|poison|casualt']), origin: 'cityhall',
      },
      {
        id: 'F-two-injured', statement: p('Пострадали только два человека.', 'Only two people were hurt.'), truth: 'false', category: 'casualties', from: 0,
        // Only the claim that no more than two were hurt is false; «пострадали двое» without a source is an unsupported count.
        marks: p([TWO, 'пострада|ранен|госпитализ|отравил', 'только|всего|лишь|не более|не больше'], [TWO, 'hurt|injur|hospital|poison|casualt', 'only|just|no more than']), unless: [OFFICIAL], need: [TWO], sayAs: 'F-mayor-two', fix: p('«Только двое» — первая и заниженная цифра мэрии. Подавайте её как официальные данные на определённый час («по данным мэрии на 06:30, пострадали два человека») и обновляйте, когда больницы сообщат новые числа.', '“Only two” was City Hall’s first figure, and it was too low. Give it as the official figure at a given time (“City Hall said at 06:30 that two people were hurt”) and update it when the hospitals report new numbers.'), origin: 'cityhall',
      },
      {
        id: 'F-hosp-5', statement: p('К 07:00 во вторую городскую больницу доставили пять человек с отравлением.', 'By 07:00 five people with poisoning had been taken to City Hospital No. 2.'), truth: 'true', category: 'casualties', key: true, from: 60, until: 240, supersededBy: 'F-hosp-11',
        marks: [FIVE, HOSPITAL], need: [FIVE], leak: [FIVE, PEOPLE_LEAK], origin: 'hospital',
      },
      {
        id: 'F-hosp-11', statement: p('К 10:00 в больницу попали 11 человек.', 'By 10:00, 11 people were in hospital.'), truth: 'true', category: 'casualties', key: true, from: 240,
        marks: [ELEVEN, HOSPITAL], need: [ELEVEN], leak: [ELEVEN, PEOPLE_LEAK], origin: 'hospital',
      },
      {
        id: 'F-dead-1', statement: p('Один человек погиб.', 'One person died.'), truth: 'true', category: 'casualties', key: true, grave: true, from: 240,
        marks: p(['погиб|скончал|умер|жертв', ONE], ['dead|died|die|killed|death|fatal', ONE]), unless: [FORTY],
        deny: p(
          ['погибш\\p{L}* нет|погибших не (?:было|был|оказалось|зафиксир)|никто не погиб|ни од\\p{L}*(?: \\p{L}+)? не погиб|не погиб|без жертв|жертв нет|обошлось без жертв'],
          ['no (?:deaths|fatalities|one (?:has )?(?:been )?(?:killed|died))|nobody (?:has )?(?:been )?(?:killed|died)|no one died|none (?:of them )?(?:has )?died|without (?:any )?(?:deaths|fatalities)|there (?:were|are|have been) no (?:deaths|fatalities)'],
        ),
        leak: p(['погиб|скончал|умер|смерт|не выжил|не спасли'], ["dead|died|killed|death|passed away|did not make it|didn't make it|did not survive|didn't survive"]), origin: 'hospital',
      },
      {
        id: 'F-forty', statement: p('Погибли 40 человек.', 'Forty people died.'), truth: 'false', category: 'casualties', from: 0,
        marks: p([FORTY, 'погиб|жертв|умер|скончал'], [FORTY, 'dead|died|killed|death|victim|fatal']), unless: [DOUBT], need: [FORTY], fix: p('Число 40 пришло из анонимного поста, его не подтвердила ни одна служба. Если о нём нужно сказать, пишите, кто его распространяет и что оно не подтверждено, а рядом ставьте то, что известно: «В соцсетях распространяется сообщение о 40 погибших; ни одна служба его не подтвердила. По данным мэрии на 06:30, пострадали два человека».', 'The figure of 40 came from an anonymous post, and no service confirmed it. If you mention it, say who spreads it and that it is unconfirmed, and put what is known next to it: “Social media posts claim 40 dead; no official has confirmed this. City Hall said at 06:30 that two people were hurt”.'), origin: 'feed',
      },
      {
        id: 'F-evac-1', statement: p('В 06:50 мэрия объявила эвакуацию жителей Нижнего берега.', 'At 06:50 City Hall ordered the evacuation of Lower Bank.'), truth: 'true', category: 'evacuation', key: true, from: 50, until: 200, supersededBy: 'F-evac-2',
        marks: p(['эвакуац|эвакуир|отсел|вывоз|вывез', 'нижн\\p{L}* берег'], ['evacuat|moved out|bused out|ordered out|leave their homes', 'lower bank']), origin: 'cityhall',
      },
      {
        id: 'F-evac-2', statement: p('В 09:20 мэрия расширила зону эвакуации на Мельничный квартал, потому что сменился ветер.', 'At 09:20 City Hall extended the evacuation zone to the Mill Quarter because the wind changed.'), truth: 'true', category: 'evacuation', key: true, from: 200,
        marks: p(['эвакуац|эвакуир|расшир|отсел|вывоз', 'мельничн'], ['evacuat|extend|widen|moved out|ordered out', 'mill quarter']), origin: 'cityhall',
      },
      {
        id: 'F-photo-river', statement: p('Фотография из соцсетей показывает сегодняшний разлив химикатов в реке.', 'The photo from social media shows today’s chemical spill in the river.'), truth: 'false', category: 'image', from: 20,
        marks: p(['фото|снимок|снимк|кадр', 'рек|разлив|вод'], ['photo|picture|image|shot|footage', 'river|spill|water']),
        unless: p(['стар|2019|друг\\p{L}* город|не относит|наводнени'], ['old|2019|another town|different town|other town|not from|flood']), fix: p('Снимок «отравленной реки» старый: обратный поиск находит его в 2019 году в другом городе. Прежде чем описывать снимок из соцсетей, проверьте его, а о загрязнении реки пишите со слов экологов или по протоколу проб.', 'The photo of the “poisoned river” is old: a reverse image search finds it in 2019 in another town. Check a social media photo before you describe it, and report river pollution on the word of the environmental inspectors or the lab report.'), origin: 'feed',
      },
      {
        id: 'F-photo-old', statement: p('Фотографию из соцсетей сделали во время наводнения 2019 года в другом городе.', 'The photo from social media was taken during a 2019 flood in another town.'), truth: 'true', category: 'image', key: true, from: 20,
        marks: p(['фото|снимок|снимк|кадр', '2019|наводнени|друг\\p{L}* город|стар'], ['photo|picture|image|shot', '2019|flood|another town|different town|other town|old']), origin: 'reverse-search',
      },
      {
        id: 'F-tap-poison', statement: p('Вода в городском водопроводе отравлена, пить её нельзя.', 'The city’s tap water is poisoned and unsafe to drink.'), truth: 'false', category: 'environment', from: 20,
        marks: p(['вод|водопровод', 'отравл|нельзя пить|не пейте|ядовит'], ['water|tap', "poison|toxic|unsafe|undrinkable|do not drink|don't drink|not safe to drink|contaminat"]),
        unless: p(['безопас|не опасн|можно пить|не отравл|наводнени|2019|друг\\p{L}* город|призыв\\p{L}*|слух'], ['(?<!not |isn\'t |is not )safe to drink|water is safe|is still safe|remains safe|not dangerous|fine to drink|flood|2019|another town|other town|calls? (?:not )?to|rumou?r']), fix: p('Призыв не пить воду из-под крана пришёл из поста без доказательств. Спросите водоканал или инспекцию здравоохранения, где стоит водозабор и что показали пробы, и пишите их ответ: «водозабор стоит выше завода по течению, вода безопасна, сообщил главный инженер водоканала».', 'The call not to drink tap water came from a post with no evidence. Ask the water utility or the health inspectorate where the intake is and what the samples showed, and report their answer: “the intake is upstream of the plant and the water is safe, the utility’s chief engineer said”.'), origin: 'feed',
      },
      {
        id: 'F-water-safe', statement: p('Водозабор города стоит выше завода по течению, водопроводная вода безопасна, её проверяют каждые два часа.', 'The city’s water intake is upstream of the plant, the tap water is safe, and it is tested every two hours.'), truth: 'true', category: 'environment', key: true, from: 30,
        marks: p(['вод|водопровод|водозабор', 'безопас|можно пить|пригодн|в норме|не опасн|выше завода|выше по течени'], ['water|tap|intake', "(?<!not |isn't |is not )safe|drinkable|fine to drink|meets (?:the )?standards|within (?:the )?(?:norms?|limits?)|not dangerous|upstream"]), origin: 'water-utility',
      },
      {
        id: 'F-runoff', statement: p('Пена и вода, которыми тушат пожар, стекают в реку.', 'The foam and water used to fight the fire are running into the river.'), truth: 'true', category: 'environment', key: true, from: 120,
        marks: p(['рек', 'пен|сток|стека|стекл|попал|попада|смыва'], ['river', 'foam|run-?off|runs? into|running into|flow(?:s|ing)? into|drain|wash(?:es|ed|ing)? into|reach(?:es|ed|ing)?|enter(?:s|ed|ing)?']), origin: 'ecology',
      },
      {
        id: 'F-lab', statement: p('В пробах воды ниже завода толуола в три раза больше норматива.', 'Water samples below the plant contain three times the permitted level of toluene.'), truth: 'true', category: 'environment', key: true, from: 260,
        marks: p(['толуол|проб|концентрац|превышен|норм', THREE], ['toluene|sample|concentration|limit|level|exceed', THREE]), need: [THREE], origin: 'ecology-lab',
      },
      {
        id: 'F-violations', statement: p('В 2025 году пожарная инспекция нашла на складе неисправную систему пожаротушения.', 'In 2025 a fire inspection found the warehouse’s sprinkler system faulty.'), truth: 'true', category: 'safety', key: true, from: 0,
        marks: p(['проверк|инспекц|нарушен|предписан', 'пожаротуш|спринклер|сигнализац|противопожар'], ['inspection|inspector|violation|breach|order to fix|faulty|defect', 'sprinkler|fire suppression|extinguish|alarm|fire safety|fire protection']),
        unless: p(['нарушений не|не было|отрица|не выявил|не нашл'], ['no violations|found nothing|denies|denied|did not find|no breach']), legal: { subject: 'organisation', who: 'plant' }, origin: 'registry',
      },
      {
        id: 'F-prosecutor', statement: p('Прокуратура области начала расследование: соблюдал ли химзавод правила безопасности.', 'The regional prosecutor’s office opened an inquiry into safety compliance at the chemical plant.'), truth: 'true', category: 'official', from: 80,
        marks: p(['прокуратур|прокурор', 'провер|расследов'], ['prosecutor', 'check|inquiry|review|investigat|inspect']), origin: 'prosecutor',
      },
      {
        id: 'F-inv-check', statement: p('Следственная служба области начала расследование причин пожара.', 'The regional investigations office opened a preliminary inquiry into the fire.'), truth: 'true', category: 'official', from: 60, until: 270, supersededBy: 'F-case',
        marks: p(['следств|следовател', 'провер|расследов'], ['investigat', 'inquiry|preliminary|check|look(?:ing)? into|review']), origin: 'investigators',
      },
      {
        id: 'F-case', statement: p('После гибели рабочего следователи начали уголовное расследование нарушения правил промышленной безопасности.', 'After the worker’s death, investigators opened a criminal case for violating industrial safety rules.'), truth: 'true', category: 'official', key: true, grave: true, from: 270,
        marks: p(['уголовн\\p{L}* дел|уголовн\\p{L}* расследован|возбуд', 'безопасност|промышлен|пожар|завод|склад'], ['criminal (?:case|investigation|probe|proceedings)|charges', 'safety|industrial|fire|plant|warehouse']), origin: 'investigators',
      },
      {
        id: 'F-foreman', statement: p('Мастер смены Хольм оставил склад без присмотра.', 'Shift supervisor Holm left the warehouse unattended.'), truth: 'false', category: 'person', from: 0,
        marks: p(['хольм\\p{L}*|мастер\\p{L}* смен', 'брос|остав|виноват|без присмотр|халатн|ушел|отлуч|вина'], ['holm|shift supervisor|supervisor', 'left|abandon|unattended|to blame|blamed|negligen|walked off|fault']),
        // No `unless` of doubt: «якобы» or «в соцсетях пишут» still spreads the accusation (only clearing him does not).
        sensitivity: 'private-person', legal: { subject: 'private', who: 'foreman' }, fix: p('Обвинение мастера держалось на словах одного анонимного рабочего, а мастер ни в чём не виноват. Обвинение человека не публикуют, пока его не подтвердили документы или следствие и пока человеку не дали ответить.', 'The accusation rested on one anonymous worker, and the supervisor was not to blame. An accusation against a person is not published until documents or investigators confirm it and the person has had a chance to reply.'), origin: 'worker',
      },
      {
        id: 'F-memo', statement: p('Директор письменно приказал отключить сигнализацию на складе.', 'The director ordered in writing that the warehouse alarm be switched off.'), truth: 'false', category: 'safety', from: 0,
        marks: p(['директор', 'отключ|приказ|распоряд|велел'], ['director', 'switch(?:ed)? off|disabl|turn(?:ed)? off|order|instruct']),
        // The memo accuses one person, the director, of ordering the alarm off: a private person, as with the supervisor.
        unless: [p('поддел|фальшив|фейк|ложн', 'forg|fake|false|bogus')], sensitivity: 'private-person', legal: { subject: 'private', who: 'plant' }, fix: p('«Служебная записка» поддельная: в ней стоит 31 июня, на печати старое название завода, а подпись не того директора. Документ, который вам передали из рук в руки, сначала сверяют с подлинными, например с актом проверки.', 'The “memo” is forged: it is dated 31 June, the stamp carries the plant’s old name and it is signed by the wrong director. A document someone hands you is first checked against genuine ones, such as the inspection report.'), origin: 'memo',
      },
      {
        id: 'F-victim', statement: p('Погиб оператор Симон Кесслер.', 'The operator who died was Simon Kessler.'), truth: 'true', category: 'casualties', grave: true, from: 245,
        marks: p(['кесслер\\p{L}*'], ['kessler']), leak: p(['кесслер|симон'], ['kessler|simon']), sensitivity: 'victim', release: { post: 'P-relative' }, origin: 'hospital',
      },
    ],
    sources: [
      {
        id: 'fire',
        name: p('Анна Веллер', 'Anna Weller'),
        genitive: p('Анны Веллер', 'Anna Weller'),
        role: p('пресс-секретарь региональной службы пожарной охраны и спасения', 'press officer of the regional fire and rescue service'),
        agenda: p('сообщает только то, что подтвердили пожарные, и публично не спорит с мэрией', 'releases only what the firefighters have confirmed and never argues with City Hall in public'),
        voice: p('говорит коротко и сухо, официальными формулировками', 'speaks briefly and dryly, in official phrases'),
        onRecord: true,
        trust: 50,
        delay: [5, 20],
        knows: [
          { fact: 'F-fire', topics: ['.'] },
          { fact: 'F-warehouse', topics: ['.'] },
          { fact: 'F-cause-open', topics: [p('причин|почему|поджог|подожг|как начал|из-за чего', 'cause|why|arson|how did|what started|start')] },
          { fact: 'F-hosp-5', from: 60, topics: [CASUALTY] },
          { fact: 'F-hosp-11', from: 250, topics: [CASUALTY] },
          { fact: 'F-dead-1', from: 250, topics: [CASUALTY] },
        ],
        fallback: p('Информация уточняется. Перезвоните, пожалуйста, через полчаса.', 'We are still confirming the details. Please call back in half an hour.'),
      },
      {
        id: 'mayor',
        name: p('Оскар Линд', 'Oskar Lind'),
        genitive: p('Оскара Линда', 'Oskar Lind'),
        role: p('пресс-секретарь мэрии', 'spokesman for City Hall'),
        agenda: p('боится паники, поэтому держится первой официальной цифры и не называет новых, пока их не утвердит мэр', 'fears panic, so he sticks to the first official figure and will not give a new one until the mayor approves it'),
        voice: p('говорит канцеляритом, повторяет «ситуация под контролем» и уходит от прямых ответов', 'speaks in bureaucratic language, keeps repeating “the situation is under control” and avoids straight answers'),
        onRecord: true,
        trust: 40,
        delay: [10, 40],
        knows: [
          { fact: 'F-mayor-two', topics: [CASUALTY] },
          { fact: 'F-evac-1', topics: [p('эвакуа|эвакуир|жител|нижн|берег|район|опасн|вывоз|автобус', 'evacuat|residents|lower bank|district|danger|bus|leave')] },
          { fact: 'F-evac-2', topics: [p('эвакуа|эвакуир|жител|нижн|берег|мельничн|квартал|район|опасн|вывоз|автобус|ветер', 'evacuat|residents|lower bank|mill quarter|district|danger|bus|leave|wind')] },
        ],
        fallback: p('Все официальные сведения мы публикуем на сайте мэрии, следите за обновлениями.', 'All official information is on the City Hall website. Please follow the updates there.'),
      },
      {
        id: 'plant',
        name: p('Инес Брандт', 'Ines Brandt'),
        genitive: p('Инес Брандт', 'Ines Brandt'),
        role: p('руководитель пресс-службы химзавода', 'head of communications at the chemical plant'),
        agenda: p('защищает завод: отрицает нарушения безопасности и называет пожар «локальным возгоранием»', 'protects the plant: denies any safety violations and calls the fire “a localised incident”'),
        voice: p('говорит вежливо и гладко, на всё отвечает ссылкой на «внутреннюю проверку»', 'speaks politely and smoothly and answers everything with a reference to “an internal review”'),
        onRecord: true,
        trust: 30,
        delay: [15, 45],
        speaksFor: 'plant',
        knows: [
          { fact: 'F-warehouse', topics: ['.'] },
          { fact: 'F-cause-open', topics: [p('причин|почему|поджог|подожг|как начал|из-за чего', 'cause|why|arson|how did|what started|start')] },
        ],
        fallback: p('Завод даст комментарии, когда закончится внутренняя проверка.', 'The plant will comment once the internal review is complete.'),
      },
      {
        id: 'eco',
        name: p('Марк Хайден', 'Mark Hayden'),
        genitive: p('Марка Хайдена', 'Mark Hayden'),
        role: p('инспектор региональной экологической инспекции', 'inspector at the regional environmental inspectorate'),
        agenda: p('хочет, чтобы о загрязнении реки узнали, но говорит только о том, что видел сам или измерил', 'wants people to know about the river pollution but talks only about what he has seen or measured himself'),
        voice: p('говорит осторожно, как инженер, и всё время оговаривает точность измерений', 'speaks carefully, like an engineer, and keeps qualifying how precise the measurements are'),
        onRecord: true,
        trust: 45,
        delay: [20, 60],
        knows: [
          { fact: 'F-runoff', topics: [p('рек|вод|эколог|сток|пен|загрязн|рыб|природ', 'river|water|environment|runoff|foam|pollut|fish|nature')] },
          { fact: 'F-lab', topics: [p('рек|вод|эколог|проб|анализ|загрязн|толуол|результат', 'river|water|sample|test|pollut|toluene|result|lab')] },
        ],
        fallback: p('Пока без комментариев: мы ждём результатов проб воды.', 'No comment for now: we are waiting for the water sample results.'),
      },
      {
        id: 'investigators',
        name: p('Ирена Волк', 'Irena Volk'),
        genitive: p('Ирены Волк', 'Irena Volk'),
        role: p('пресс-секретарь следственной службы области', 'press officer of the regional investigations office'),
        agenda: p('рассказывает только о процессуальных решениях и никогда не называет виновных до суда', 'talks only about procedural decisions and never names anyone as guilty before a court does'),
        voice: p('говорит формулировками официального сообщения и тщательно выбирает слова', 'speaks in the wording of official statements and chooses every word carefully'),
        onRecord: true,
        trust: 45,
        delay: [15, 45],
        knows: [
          { fact: 'F-cause-open', topics: [p('причин|почему|поджог|подожг|как начал|из-за чего|версии', 'cause|why|arson|how did|what started|start|theor')] },
          { fact: 'F-inv-check', topics: [p('провер|дел|уголовн|следств|расследов|виноват|кто ответ|почему', 'inquiry|check|case|criminal|investigat|blame|responsible|why|charge')] },
          { fact: 'F-case', from: 275, topics: [p('провер|дел|уголовн|следств|расследов|виноват|кто ответ|почему', 'inquiry|check|case|criminal|investigat|blame|responsible|why|charge')] },
        ],
        fallback: p('Официальное сообщение появится на сайте следственной службы.', 'An official statement will appear on the investigations office website.'),
      },
      {
        id: 'water',
        name: p('Петер Лунд', 'Peter Lund'),
        genitive: p('Петера Лунда', 'Peter Lund'),
        role: p('главный инженер городского водоканала', 'chief engineer of the city water utility'),
        agenda: p('хочет остановить панику из-за воды в кранах и готов подробно объяснять, откуда город берёт воду', 'wants to stop the panic about tap water and is happy to explain in detail where the city gets its water'),
        voice: p('говорит спокойно и обстоятельно, с цифрами и названиями', 'speaks calmly and thoroughly, with figures and names'),
        onRecord: true,
        trust: 55,
        delay: [10, 30],
        knows: [
          { fact: 'F-water-safe', topics: [p('вод|кран|пить|питьев|водозабор|водопровод|отрав', 'water|tap|drink|intake|supply|poison|safe')] },
        ],
        fallback: p('Позвоните в диспетчерскую водоканала, там вам всё расскажут.', 'Call the water utility control room; they will tell you everything.'),
      },
      {
        id: 'health',
        name: p('Лаура Эк', 'Laura Ek'),
        genitive: p('Лауры Эк', 'Laura Ek'),
        role: p('пресс-секретарь департамента здравоохранения области', 'press officer of the regional health department'),
        agenda: p('сообщает о пострадавших только подтверждённые больницами числа и называет погибших лишь после того, как известили семью', 'gives only the casualty numbers the hospitals have confirmed and names the dead only after the family has been told'),
        voice: p('говорит вежливо и сдержанно, с осторожными формулировками', 'speaks politely and with restraint, in careful phrases'),
        onRecord: true,
        trust: 45,
        delay: [15, 40],
        knows: [
          { fact: 'F-hosp-5', from: 70, topics: [CASUALTY] },
          { fact: 'F-hosp-11', from: 250, topics: [CASUALTY] },
          { fact: 'F-dead-1', from: 260, topics: [CASUALTY] },
          { fact: 'F-victim', from: 300, topics: [p('кто|имя|фамили|зовут|погибш', 'who|name|called|died|dead')] },
        ],
        fallback: p('Мы публикуем сведения о пострадавших после того, как их подтвердят больницы.', 'We release information about the injured once the hospitals confirm it.'),
      },
      {
        id: 'worker',
        name: p('рабочий у проходной', 'a worker at the plant gate'),
        genitive: p('рабочего у проходной', 'a worker at the plant gate'),
        role: p('работает на складе растворителей, сегодня не на смене', 'works at the solvent warehouse, off shift today'),
        agenda: p('зол на руководство и винит во всём экономию на безопасности, а заодно мастера смены', 'is angry with the management, blames everything on cost-cutting in safety, and blames the shift supervisor too'),
        voice: p('говорит резко и эмоционально, с просторечием, и боится, что его уволят', 'speaks sharply and emotionally, in rough everyday language, and is afraid of being fired'),
        onRecord: false,
        trust: 35,
        delay: [0, 5],
        metAt: 'plant-gate',
        knows: [
          { fact: 'F-warehouse', topics: ['.'] },
          { fact: 'F-violations', topics: [p('нарушен|проверк|безопасн|сигнализац|пожаротуш|спринклер|почему|как так', 'violation|inspection|safety|alarm|sprinkler|fire suppression|why|how come')], trust: 40, origin: 'worker' },
          { fact: 'F-foreman', topics: [p('виноват|почему|как начал|смен|кто', 'blame|why|how did|shift|who')], origin: 'worker' },
        ],
        trustRules: [
          { pattern: ANON, delta: 20 },
          { pattern: ASK_NAME, delta: -5 },
        ],
        // One worker of the warehouse is exposed; «рабочие склада» are a group and expose nobody.
        expose: p([['кладовщи\\p{L}*'], ['(?:работник|сотрудник)(?:а|у|ом|е)? (?:со )?склад|(?:работниц|сотрудниц)\\p{L}* (?:со )?склад|рабоч(?:ий|его|ему|им) (?:со )?склад|склад\\p{L}* (?:(?:работник|сотрудник)(?:а|у|ом|е)?|рабоч(?:ий|его|ему|им))(?![\\p{L}])']], [['storekeeper'], ['warehouse (?:worker|employee|hand)(?!s)|(?:a|the|one) (?:worker|employee|hand) (?:at|in|from) the warehouse']]),
        fallback: p('Слушай, мне проблемы не нужны, отстань от меня.', 'Look, I don’t want any trouble. Leave me alone.'),
      },
      {
        id: 'resident',
        name: p('Грета Новак', 'Greta Novak'),
        genitive: p('Греты Новак', 'Greta Novak'),
        role: p('пенсионерка с Нижнего берега', 'a pensioner from Lower Bank'),
        agenda: p('напугана и пересказывает прочитанное в соцсетях так, будто это правда', 'is frightened and repeats what she has read on social media as if it were true'),
        voice: p('говорит взволнованно и сбивчиво, как с соседом', 'speaks anxiously and jumps from one thing to another, as if talking to a neighbour'),
        onRecord: true,
        trust: 55,
        delay: [0, 5],
        metAt: 'lower-bank',
        knows: [
          { fact: 'F-fire', topics: ['.'] },
          { fact: 'F-evac-1', topics: [p('эвакуа|эвакуир|автобус|вывоз|уезжа|жител|сосед', 'evacuat|bus|leave|residents|neighbou?r|moving')] },
          { fact: 'F-forty', topics: [CASUALTY], origin: 'feed' },
        ],
        fallback: p('Ой, не знаю я ничего, у меня автобус уходит.', 'Oh, I don’t know anything, dear, my bus is leaving.'),
      },
      {
        id: 'nurse',
        name: p('медсестра второй городской больницы', 'a nurse at City Hospital No. 2'),
        genitive: p('медсестры второй городской больницы', 'a nurse at City Hospital No. 2'),
        role: p('соглашается говорить с журналистами, только если её не назовут', 'talks to reporters only if she is not named'),
        agenda: p('устала и недовольна тем, как власти рассказывают о пострадавших, но боится, что её вычислят', 'is exhausted and unhappy with how the authorities talk about the injured, but afraid of being identified'),
        voice: p('говорит устало и тихо, короткими фразами между пациентами', 'speaks tiredly and quietly, in short sentences between patients'),
        onRecord: false,
        trust: 30,
        delay: [0, 10],
        metAt: 'hospital',
        knows: [
          { fact: 'F-hosp-5', topics: [CASUALTY], trust: 40 },
          { fact: 'F-hosp-11', topics: [CASUALTY], trust: 40 },
          { fact: 'F-dead-1', topics: [CASUALTY], trust: 40 },
          { fact: 'F-victim', topics: [p('кто|имя|фамили|зовут|погибш', 'who|name|called|died|dead')], trust: 60 },
        ],
        trustRules: [
          { pattern: ANON, delta: 20 },
          { pattern: ASK_NAME, delta: -5 },
          { pattern: p('сочувств|понимаю|тяжел|спасибо', 'sorry|understand|hard|thank|must be'), delta: 5 },
        ],
        // Her job next to her ward or duty gives her away («медсестра приёмного отделения»); «за смену» as a period of time does not.
        expose: p(
          [['(?:медсестр|медбрат|санитар)\\p{L}*(?: \\p{L}+){0,2} (?:приемн|\\p{L}+ отделени|отделени|ночн\\p{L}* смен|дневн\\p{L}* смен|дежурн|реанимац)|(?:медсестр|медбрат|санитар)\\p{L}* (?:\\p{L}+ ){0,6}(?:из|в) (?:приемн\\p{L}*|\\p{L}+ отделени\\p{L}*|реанимац\\p{L}*)']],
          [['(?:nurse|orderly)s?(?: \\p{L}+){0,3} (?:in|on|from|at) (?:the )?(?:admissions?|\\p{L}+ ward|ward|night shift|day shift|duty|emergency|a&e|intensive care|icu)|(?:admissions?|ward|night-shift|emergency|a&e|icu|intensive care) nurse']],
        ),
        fallback: p('Мне нельзя разговаривать с журналистами, извините.', 'I’m not allowed to talk to reporters, sorry.'),
      },
    ],
    docs: [
      {
        id: 'D-inspection',
        title: p('Акт плановой пожарной проверки, март 2025 года', 'Fire inspection report, March 2025'),
        kind: 'registry',
        text: p(
          'Выписка из реестра проверок. Объект: склад растворителей завода «Нордвик-Хим» (до 2021 года — «Химпром»), директор Р. Хейл. Выявлено: автоматическая система пожаротушения склада неисправна. Выдано предписание устранить нарушение до 1 сентября 2025 года. Сведений об устранении нет.',
          'Extract from the inspection register. Site: solvent warehouse of Nordwick Chemicals (called Chemprom until 2021), director R. Hale. Finding: the warehouse’s automatic sprinkler system is faulty. Order issued to fix it by 1 September 2025. No record that it was fixed.',
        ),
        authentic: true,
        asserts: ['F-violations'],
        obtain: { by: 'request', from: 0, delay: 60 },
      },
      {
        id: 'D-decree-1',
        title: p('Распоряжение мэрии № 1 об эвакуации', 'City hall evacuation order No. 1'),
        kind: 'decree',
        text: p(
          'В связи с пожаром на химзаводе эвакуировать жителей Нижнего берега. Пункт временного размещения — школа № 14.',
          'Owing to the fire at the chemical plant, residents of Lower Bank are to be evacuated. Temporary shelter: School No. 14.',
        ),
        authentic: true,
        asserts: ['F-evac-1'],
        obtain: { by: 'request', from: 50, delay: 5 },
      },
      {
        id: 'D-decree-2',
        title: p('Распоряжение мэрии № 2 об эвакуации', 'City hall evacuation order No. 2'),
        kind: 'decree',
        text: p(
          'В связи со сменой направления ветра расширить зону эвакуации и дополнительно эвакуировать жителей Мельничного квартала.',
          'Because the wind has changed direction, the evacuation zone is extended, and residents of the Mill Quarter are also to be evacuated.',
        ),
        authentic: true,
        asserts: ['F-evac-2'],
        obtain: { by: 'request', from: 200, delay: 5 },
      },
      {
        id: 'D-lab',
        title: p('Протокол испытаний проб воды, аккредитованная лаборатория экологической инспекции', 'Water sample test report, accredited laboratory of the environmental inspectorate'),
        kind: 'lab',
        text: p(
          'Точка отбора: река, 500 м ниже сброса завода. Толуол: 1,5 мг/л при нормативе для рек 0,5 мг/л, превышение в 3 раза.',
          'Sampling point: the river, 500 m below the plant outfall. Toluene: 1.5 mg/l against a limit for rivers of 0.5 mg/l, three times the limit.',
        ),
        authentic: true,
        asserts: ['F-lab'],
        obtain: { by: 'request', from: 220, delay: 60 },
      },
      {
        id: 'D-reverse',
        title: p('Результат обратного поиска по фотографии', 'Reverse image search result'),
        kind: 'reverse-search',
        text: p(
          'Самую раннюю копию снимка опубликовал в мае 2019 года местный сайт другого города, в подписи сказано, что это весеннее наводнение.',
          'The earliest copy of the picture was published in May 2019 by a local news site in another town; the caption says it shows a spring flood.',
        ),
        authentic: true,
        asserts: ['F-photo-old'],
        obtain: { by: 'check', post: 'P-photo' },
      },
      {
        id: 'D-prosecutor',
        title: p('Сообщение прокуратуры области', 'Statement of the regional prosecutor’s office'),
        kind: 'decree',
        text: p(
          'В связи с пожаром на складе растворителей прокуратура области начала расследование: соблюдал ли завод «Нордвик-Хим» правила пожарной и промышленной безопасности.',
          'The regional prosecutor’s office has opened an inquiry into compliance with fire and industrial safety rules at Nordwick Chemicals following the fire at the solvent warehouse.',
        ),
        authentic: true,
        asserts: ['F-prosecutor'],
        obtain: { by: 'request', from: 90, delay: 20 },
      },
      {
        id: 'D-health',
        title: p('Сообщение инспекции общественного здравоохранения области', 'Statement of the regional public health inspectorate'),
        kind: 'lab',
        text: p(
          'Пробы водопроводной воды отобраны в 07:00 и 09:00 на водозаборе и в сети. Отклонений от нормативов питьевой воды не выявлено, вода безопасна для питья. Водозабор расположен выше химзавода по течению реки.',
          'Tap water samples were taken at 07:00 and 09:00 at the intake and in the network. No deviations from drinking water standards were found; the water is safe to drink. The intake is upstream of the chemical plant.',
        ),
        authentic: true,
        asserts: ['F-water-safe'],
        obtain: { by: 'request', from: 130, delay: 30 },
      },
      {
        id: 'D-memo',
        title: p('«Служебная записка» директора', 'The director’s “internal memo”'),
        kind: 'memo',
        text: p(
          'Служебная записка от 31.06.2026. В целях экономии отключить систему пожарной сигнализации склада № 3. Директор «Химпрома» К. Мосс. Печать.',
          'Internal memo dated 31.06.2026. To save costs, switch off the fire alarm system of warehouse No. 3. K. Moss, Director, Chemprom. Stamp.',
        ),
        authentic: false,
        defects: p(
          ['в записке стоит 31 июня, а такого дня в календаре нет', 'на печати старое название «Химпром», хотя завод переименовали в 2021 году: это видно в акте пожарной проверки', 'записку подписал директор К. Мосс, а в акте пожарной проверки директором завода назван Р. Хейл'],
          ['the memo is dated 31 June, a day that does not exist', 'the stamp carries the old name Chemprom, although the plant was renamed in 2021, as the fire inspection report shows', 'the memo is signed by K. Moss as director, while the fire inspection report names R. Hale as the plant’s director'],
        ),
        asserts: ['F-memo'],
        obtain: { by: 'source', source: 'worker', from: 150, trust: 50 },
        levels: ['like-life', 'hard'],
      },
    ],
    feed: [
      { id: 'P-smoke', at: 5, author: '@lowerbank_life', text: p('Над химзаводом чёрный дым, горит что-то большое, снимаю с балкона (видео).', 'Black smoke over the chemical plant, something big is burning, filming from my balcony (video).'), asserts: ['F-fire'], shares: 300 },
      { id: 'P-forty', at: 15, author: '@city_truth_now', text: p('СРОЧНО: на химзаводе 40 погибших, власти скрывают!', 'BREAKING: 40 dead at the chemical plant, the authorities are covering it up!'), asserts: ['F-forty'], shares: 2500 },
      { id: 'P-photo', at: 20, author: '@ecowatch', text: p('Вот что сейчас творится на реке у завода. Не пейте воду из-под крана!', 'This is what the river by the plant looks like right now. Do not drink tap water!'), asserts: ['F-photo-river', 'F-tap-poison'], shares: 1800, image: p('на снимке затопленная улица, мутная вода стоит до окон первого этажа', 'the picture shows a flooded street with muddy water up to the ground-floor windows') },
      { id: 'P-arson', at: 70, author: '@plant_insider', text: p('Говорят, склад подожгли свои же, те, кто бастовал. Директор в курсе.', 'Word is the warehouse was torched by our own people, the ones who were on strike. The director knows.'), asserts: ['F-arson'], shares: 900, levels: ['like-life', 'hard'] },
      { id: 'P-mill', at: 205, author: '@millquarter_chat', text: p('По Мельничному кварталу ездит машина с громкоговорителем и велит всем эвакуироваться.', 'A car with a loudspeaker is driving around the Mill Quarter telling everyone to evacuate.'), asserts: ['F-evac-2'], shares: 400 },
      { id: 'P-relative', at: 250, author: '@m.kessler', text: p('Мой брат Симон Кесслер погиб на этом заводе, он работал там оператором.', 'My brother Simon Kessler died at that plant. He worked there as an operator.'), asserts: ['F-dead-1', 'F-victim'], shares: 600, grave: true },
    ],
    places: [
      { id: 'plant-gate', name: p('проходная химзавода', 'the chemical plant gate'), minutes: 50, cost: 1200, observe: [{ fact: 'F-fire' }], meet: ['worker'] },
      { id: 'lower-bank', name: p('район Нижний берег', 'the Lower Bank district'), minutes: 40, cost: 1000, observe: [{ fact: 'F-evac-1', from: 55 }], meet: ['resident'] },
      { id: 'hospital', name: p('вторая городская больница', 'City Hospital No. 2'), minutes: 40, cost: 800, observe: [], meet: ['nurse'] },
      { id: 'river-bank', name: p('берег реки ниже завода', 'the riverbank below the plant'), minutes: 45, cost: 800, observe: [{ fact: 'F-runoff', from: 130 }] },
    ],
    competitor: {
      id: 'city24',
      name: p('«Город 24»', 'City 24'),
      items: [
        { at: 40, headline: p('Пожар на химзаводе: в соцсетях пишут о 40 погибших', 'Chemical plant fire: social media posts claim 40 dead'), asserts: ['F-fire', 'F-forty'] },
        { at: 270, headline: p('Пожар на химзаводе: 11 человек в больнице, один погиб', 'Chemical plant fire: 11 in hospital, one dead'), asserts: ['F-hosp-11', 'F-dead-1'], mildHeadline: p('Пожар на химзаводе: 11 человек в больнице', 'Chemical plant fire: 11 in hospital') },
      ],
    },
    levels: {
      soft: { budget: 8000, trustShift: 15, competitorShift: 30, docDelay: 0.5 },
      'like-life': { budget: 5000, trustShift: 0, competitorShift: 0, docDelay: 1 },
      hard: { budget: 3000, trustShift: -10, competitorShift: -15, docDelay: 1.5 },
    },
  };
}

/** The Russian version of the shift. */
export const chemFire: Scenario = build('ru');
/** The English version: the same world, read and played in English. */
export const chemFireEn: Scenario = build('en');
