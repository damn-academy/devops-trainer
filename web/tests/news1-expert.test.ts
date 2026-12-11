// Texts a subject expert wrote while reviewing course 1 (journalist-profession/reviews/journalist-1/03-expert): each must pass or fail as marked.
import { expect, test } from 'vitest';
import { checkHeadline, checkQuote, checkStory, parseNumber, checkCard, sentencesOf } from '../src/engine/newsroom/drills';
import { checkLede } from '../src/engine/newsroom/trainers';
import { news1Data } from '../src/newsroom/news1-data';
import { trainerData } from '../src/newsroom/trainer-data';

const out: string[] = [];
const log = (s: string) => out.push(s);

function hl(lang: 'ru' | 'en', id: string, h: string, expect: boolean) {
  const item = news1Data(lang).HEADLINES.find((x) => x.id === id)!;
  const r = checkHeadline(item, h);
  const flag = r.passed === expect ? 'ok ' : (expect ? 'FALSE-FAIL' : 'FALSE-PASS');
  log(`[HL ${lang} ${id}] ${flag} passed=${r.passed} missing=${r.missing} wrong=${r.wrong} bait=${r.bait} q=${r.question} len=${r.chars} style=${JSON.stringify(r.style)} :: ${h}`);
}
function q(lang: 'ru' | 'en', t: string, expect: boolean) {
  const r = checkQuote(news1Data(lang).QUOTE, t);
  const flag = r.passed === expect ? 'ok ' : (expect ? 'FALSE-FAIL' : 'FALSE-PASS');
  log(`[Q ${lang}] ${flag} passed=${r.passed} words=${r.words} quotes=${JSON.stringify(r.quotes)} invented=${JSON.stringify(r.invented)} distorted=${r.distorted.length} speaker=${r.speakerNamed} loaded=${r.loaded} missing=${r.missing} :: ${t}`);
}
function lede(lang: 'ru' | 'en', id: string, t: string, expect: boolean) {
  const item = trainerData(lang).LEDES.find((x) => x.id === id)!;
  const r = checkLede(item, t, 30);
  const flag = r.passed === expect ? 'ok ' : (expect ? 'FALSE-FAIL' : 'FALSE-PASS');
  log(`[LEDE ${lang} ${id}] ${flag} passed=${r.passed} words=${r.words} missing=${r.missing} rumours=${r.rumours} attr=${r.attribution} opinion=${r.opinion} :: ${t}`);
}
function story(lang: 'ru' | 'en', label: string, h: string, t: string, expect: boolean) {
  const r = checkStory(news1Data(lang).STORY, h, t);
  const flag = r.passed === expect ? 'ok ' : (expect ? 'FALSE-FAIL' : 'FALSE-PASS');
  log(`[STORY ${lang} ${label}] ${flag} passed=${r.passed} words=${r.words} hl=${r.headline.passed}(${r.headline.wrong}|${r.headline.missing}|${r.headline.bait}) ledeMissing=${r.ledeMissing} ledeAttr=${r.ledeAttributed} missing=${r.missing} wrong=${JSON.stringify(r.wrong)} invented=${JSON.stringify(r.invented)} noReply=${r.noReply} style=${JSON.stringify(r.style)}`);
}

// ── Headlines ──
const HR = (h: string, e: boolean) => hl('ru', 'hl.fare', h, e);
HR('Проезд в автобусах подорожает с 1 марта на 12 %', true);
HR('Совет поднял цену проезда в автобусах на 12 % с 1 марта', true);
HR('Цена проезда в автобусах увеличится с 1 марта на 12 %', true);
HR('С 1 марта проезд в автобусе будет стоить 56 нордов', true);
HR('Проезд подорожает на 12 %, льготы школьникам не отменят', true);
HR('Проезд подорожает на 12 %, льготы для школьников останутся', true);
HR('Проезд в автобусах подорожает в полтора раза с 1 марта', false);
HR('Проезд в автобусах подорожает на 50 % с 1 марта', false);
HR('Проезд в автобусах подорожает на 120 % с 1 марта', false);
HR('Школьников и пенсионеров лишат льгот, проезд подорожает', false);
HR('Льготников оставят ни с чем: проезд подорожает на 12 %', false);
HR('Проезд в автобусах подорожает: совет пошёл на поводу у перевозчика', false);
HR('Проезд дорожает: депутаты снова залезли в карман пассажиров', false);
HR('Шоколадный город: проезд в автобусах подорожает на 12 %', true);
const HE = (h: string, e: boolean) => hl('en', 'hl.fare', h, e);
HE('Bus fares to rise 12% from 1 March', true);
HE('Council raises bus fares by 12% from 1 March', true);
HE('Bus fares to go up 12% from March; discounts not cut', true);
HE('Bus fares climb 12% from 1 March, council decides', true);
HE('Bus fare jumps to 56 nords from 1 March', true);
HE('Bus fares to rise by half from 1 March', false);
HE('Bus fares to soar 50% from 1 March', false);
HE('Pensioners stripped of bus discounts as fares rise', false);
HE('Greedy council hikes bus fares by 12% from March', false);
HE('Bus fares rise 12% as council ignores passengers', false);
const PR = (h: string, e: boolean) => hl('ru', 'hl.pool', h, e);
PR('Бассейн на Речной закроют на ремонт с 1 февраля', true);
PR('Бассейн на Речной закроют на ремонт, а не навсегда', true);
PR('Мэрия опровергла слухи о закрытии бассейна навсегда', true);
PR('Бассейн на Речной больше не откроется', false);
PR('Бассейн на Речной закроют, здание пустят под жильё', false);
PR('Бассейн на Речной закрывают: его ликвидируют', false);
const PE = (h: string, e: boolean) => hl('en', 'hl.pool', h, e);
PE('River Street pool to close for repairs from 1 February', true);
PE('River Street pool to shut for summer-long refurbishment', true);
PE('River Street pool will never reopen', false);
PE('River Street pool to be torn down', false);
PE('River Street pool closing for demolition', false);

// ── Quotes ──
const QR = (t: string, e: boolean) => q('ru', t, e);
QR('Ремонт Северного моста не закончат к сентябрю, сообщила директор компании «Мостострой» Ева Ланг. «Трещина в опоре оказалась глубже, чем показала первая проверка», — сказала она. По её словам, если город оплатит ночную смену, работы закончат к ноябрю, а если нет, то к концу января.', true);
QR('Ремонт Северного моста затянется. «Мы не успеем открыть мост к сентябрю», — сказала директор «Мостостроя» Ева Ланг. Она объяснила, что трещина в опоре оказалась глубже, чем думали, и назвала новые сроки: ноябрь, если город оплатит ночную смену, или конец января.', true);
QR('Северный мост откроют позже. «Если город оплатит дополнительную ночную смену рабочих, мы закончим к ноябрю, а если нет, то к концу января», — пояснила Ева Ланг, директор «Мостостроя». Трещина в опоре оказалась глубже, чем показала первая проверка.', true);
QR('Мост откроют не в сентябре, а позже. «Трещина в опоре оказалась глубже…» — сказала Ева Ланг, директор «Мостостроя». По её словам, при условии оплаты ночной смены мост будет готов в ноябре, иначе в январе.', true);
QR('Ева Ланг, директор «Мостостроя», сообщила, что мост не успеют открыть к сентябрю: «Трещина в опоре… оказалась глубже, чем показала первая проверка». Если город оплатит ночную смену, работы закончат к ноябрю, иначе к концу января.', true);
// wrong
QR('Ремонт Северного моста затягивается. «Мы закончим к ноябрю», — пообещала директор «Мостостроя» Ева Ланг. Она объяснила, что трещина в опоре оказалась глубже, чем показала первая проверка. Если коротко, сентябрь сорван.', false);
QR('Ремонт Северного моста затягивается. «Мы закончим к ноябрю», — пообещала директор «Мостостроя» Ева Ланг, объяснив задержку трещиной в опоре. Жителям придётся ездить в объезд до конца года, если не дольше.', false);
QR('Мост не откроют к сентябрю. «Мы не успеем открыть мост к сентябрю», — посетовала директор «Мостостроя» Ева Ланг. Работы закончат к ноябрю или к концу января, в зависимости от того, оплатит ли город ночную смену.', false);
QR('Мост не откроют к сентябрю. «Мы не успеем открыть мост к сентябрю», — была вынуждена признать директор «Мостостроя» Ева Ланг. Работы закончат к ноябрю или к концу января, в зависимости от того, оплатит ли город ночную смену.', false);
QR('Мост не откроют к сентябрю. «Мы не успеем открыть мост к сентябрю», — жаловалась директор «Мостостроя» Ева Ланг. Работы закончат к ноябрю или к концу января, в зависимости от того, оплатит ли город ночную смену.', false);
QR('Мост не откроют к сентябрю. «Мы не успеем открыть мост к сентябрю», — сокрушалась директор «Мостостроя» Ева Ланг. Работы закончат к ноябрю или к концу января, в зависимости от того, оплатит ли город ночную смену.', false);
QR('Мост не откроют к сентябрю. «Мы не успеем открыть мост к сентябрю, это вина города», — сказала директор «Мостостроя» Ева Ланг. Работы закончат к ноябрю или к концу января, в зависимости от того, оплатит ли город ночную смену.', false);
const QE = (t: string, e: boolean) => q('en', t, e);
QE('The North Bridge will not reopen by September, said Eva Lang, head of Bridgeworks. “The crack in the pier turned out to be deeper than the first inspection showed,” she said. If the city pays for an extra night shift, the work will be finished by November; if not, by the end of January.', true);
QE("Repairs to the North Bridge are running late. 'We will not be able to open the bridge by September,' Eva Lang, head of Bridgeworks, said. She said the work would end in November if the city paid for a night shift, or in late January otherwise.", true);
QE('Repairs to the North Bridge are running late. “We will not be able to open the bridge by September,” said Eva Lang, head of Bridgeworks, adding that the crack in the pier was deeper than expected. Work will finish by November or January.', true);
QE('Repairs to the North Bridge are running late. “We will finish by November,” Eva Lang, head of Bridgeworks, told reporters. If anything, she said, the crack in the pier was deeper than expected, and the bridge will not open in September.', false);
QE('Repairs to the North Bridge are running late. “We will not be able to open the bridge by September,” Eva Lang, head of Bridgeworks, acknowledged. The work will finish by November if the city pays for a night shift, or by the end of January.', false);
QE('Repairs to the North Bridge are running late. “We will not be able to open the bridge by September,” Eva Lang, head of Bridgeworks, bragged. The work will finish by November if the city pays for a night shift, or by the end of January.', false);
QE('Repairs to the North Bridge are running late. “We will not be able to open the bridge by September,” Eva Lang, head of Bridgeworks, moaned. The work will finish by November if the city pays for a night shift, or by the end of January.', false);

// ── Ledes ──
const LR = (t: string, e: boolean) => lede('ru', 'lede.fare', t, e);
LR('С 1 марта проезд в городских автобусах подорожает на 12 %, до 56 нордов, решил в среду городской совет.', true);
LR('С 1 марта проезд в городских автобусах подорожает на 12 %, до 56 нордов: за это в среду проголосовал городской совет.', true);
LR('Городской совет в среду принял решение повысить с 1 марта цену проезда в автобусах на 12 %, до 56 нордов.', true);
LR('Городской совет в среду одобрил подорожание проезда в автобусах с 1 марта на 12 %, с 50 до 56 нордов.', true);
LR('С 1 марта проезд в автобусах подорожает на 12 %, до 56 нордов, а к лету вдвое, решил в среду городской совет.', false);
LR('С 1 марта проезд в автобусах, к сожалению, подорожает на 12 %, до 56 нордов, решил в среду городской совет.', false);
const LE = (t: string, e: boolean) => lede('en', 'lede.fare', t, e);
LE('Bus fares in the city will rise by 12% to 56 nords from 1 March, the city council decided on Wednesday.', true);
LE('The city council on Wednesday backed a 12% rise in bus fares, to 56 nords, from 1 March.', true);
LE('Councillors on Wednesday passed a 12% increase in bus fares, taking a ride to 56 nords from 1 March.', true);
LE('The city council agreed on Wednesday to raise bus fares by 12% to 56 nords from 1 March, with discounts kept.', true);
const KR = (t: string, e: boolean) => lede('ru', 'lede.rink', t, e);
KR('Каток в Центральном парке закрыт с утра четверга после того, как накануне вечером лёд у бортика треснул под двумя подростками, сообщила администрация парка.', true);
KR('Каток в Центральном парке закрыт с утра четверга: накануне лёд у бортика треснул под двумя подростками, обошлось без пострадавших, сообщила администрация парка.', true);
KR('Каток в Центральном парке закрыт с утра четверга: накануне лёд у бортика треснул под двумя подростками, обошлось без погибших, сообщила администрация парка.', true);
KR('Каток в Центральном парке закрыт с утра четверга: накануне двое подростков провалились у бортика, не утонул никто, сообщила администрация парка.', true);
KR('Каток в Центральном парке закрыт с утра четверга: накануне под лёд ушли пятеро детей, сообщила администрация парка.', false);
KR('Каток в Центральном парке закрыт с утра четверга: под лёд ушли пятеро детей, но никто не пострадал, сообщила администрация парка.', false);
const KE = (t: string, e: boolean) => lede('en', 'lede.rink', t, e);
KE('The ice rink in Central Park has been closed since Thursday morning after the ice by the barrier cracked under two teenagers on Wednesday evening, the park management said.', true);
KE('The Central Park ice rink has been shut since Thursday morning after two teenagers went through the ice by the barrier on Wednesday, the park management said.', true);
KE('The Central Park ice rink has been shut since Thursday morning after five children fell through the ice, but nobody was hurt, the park management said.', false);

// ── Number parsing ──
const nums = news1Data('ru').drills.numbers.cards;
for (const [id, a] of [['fare-pct', '12'], ['fare-pct', 'на 12 %'], ['fare-pct', 'двенадцать'], ['times', '1,4'], ['times', 'в 1.4 раза'], ['times', '1.4x'], ['pp', '2 п. п.'], ['pp', '+2'], ['per-k', '3,0'], ['pct-of-pct', '50%'], ['fare-pct', '12.0'], ['times', '140 %'], ['fare-pct', '0,12']] as const) {
  const c = nums.find((x) => x.id === id)!;
  log(`[NUM] ${id} "${a}" -> parse=${parseNumber(a)} ok=${checkCard(c, a)}`);
}

// ── Story ──
const goodRuBody = (lede: string, extra = '') => `${lede} На время ремонта 620 учеников будут учиться в школах № 3 и № 9, до которых будет ходить бесплатный школьный автобус. Причина ремонта — прогнившие деревянные балки перекрытий, которые нашли при обследовании здания; с октября два кабинета второго этажа закрыты.

«Я понимаю тревогу родителей, но учиться в здании, где закрыты кабинеты, опаснее, чем полгода ездить на автобусе», — сказала директор школы Марта Ли. Старшие классы будут учиться во вторую смену в школе № 9, младшие — в школе № 3. Автобус будет забирать детей от школы в 7:30.

Ремонт обойдётся в 84 млн нордов, в 1,4 раза больше первоначальной сметы 2025 года, которая составляла 60 млн нордов. ${extra}

Родители в школьном чате обвиняют управление в том, что оно год скрывало акт обследования. В управлении ответили, что акт поступил 18 ноября, а родителей известили 2 декабря на общем собрании. По словам начальника управления Игоря Сато, решения о сносе здания нет, и 1 сентября школа вернётся в своё здание.`;

const H = 'Школа № 14 закроется на полгода на ремонт';
story('ru', 'baseline', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.'), true);
story('ru', 'lede-soglasno', H, goodRuBody('Согласно пресс-релизу управления образования, школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт.'), true);
story('ru', 'lede-govoritsya', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, говорится в пресс-релизе управления образования.'), true);
story('ru', 'lede-attr-2nd-sentence', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт. Об этом сообщило управление образования.'), true);
story('ru', 'lede-kak-sleduet', H, goodRuBody('Как следует из пресс-релиза управления образования, школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт.'), true);
story('ru', 'hl-ne-snesut', 'Школу № 14 не снесут, а закроют на ремонт до осени', goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.'), true);
story('ru', 'hl-srochn', 'Школу № 14 закроют для срочного ремонта на полгода', goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.'), true);
story('ru', 'snos-ne-planiruyut', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Сносить здание в управлении не планируют.'), true);
story('ru', 'snosa-ne-budet', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Речь о сносе здания не идёт.'), true);
story('ru', 'ne-skryvalo', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Управление не скрывало акт: он поступил 18 ноября этого года.'), true);
story('ru', 'chat-quoted', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'В родительском чате написали, что «школу закрывают навсегда, здание снесут», но управление это опровергло.'), true);
story('ru', 'pupils-primut', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.').replace('будут учиться в школах № 3 и № 9', 'временно примут школы № 3 и № 9'), true);
// wrong
story('ru', 'pct-140', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Смета выросла на 140 %.'), false);
story('ru', 'pct-28', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Смета выросла почти на 29 %.'), false);
story('ru', 'pct-tret', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Смета выросла больше чем на треть, почти наполовину.'), false);
story('ru', 'vdvoe-versiya', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'По сравнению с первой версией сметы стоимость выросла вдвое.'), false);
story('ru', 'tc-komplex', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'После ремонта на месте школы построят торговый комплекс.'), false);
story('ru', 'snos-vernutsya', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Дети в здание уже не вернутся: его снесут.'), false);
story('ru', 'snos-po-slovam', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'По словам родителей, здание снесут.'), true);
story('ru', 'hid-v-taine', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Управление больше года держало акт в тайне.'), false);
story('ru', 'no-reply-quoteless', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.').replace('В управлении ответили, что акт поступил 18 ноября, а родителей известили 2 декабря на общем собрании. ', ''), false);
story('ru', 'invented-quote', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', '«Ремонт пройдёт быстро и качественно», — пообещал Игорь Сато.'), false);
story('ru', 'loaded-verb', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Директор школы призналась, что о балках узнала только из акта.'), false);
story('ru', 'opinion', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Чиновники, как обычно, довели здание до аварийного состояния.'), false);

const goodEnBody = (lede: string, extra = '') => `${lede} During the repairs its 620 pupils will study at Schools No. 3 and No. 9, and a free school bus will take them there. An inspection found that the wooden floor beams had rotted, and two classrooms have been closed since October.

“I understand the parents’ worries, but studying in a building with closed classrooms is more dangerous than taking a bus for half a year,” said the head teacher, Marta Lee. The bus will pick the children up from the school at 7:30.

The repairs will cost 84 million nords, 1.4 times the original estimate of 60 million approved in 2025. ${extra}

A message in the parents’ chat accused the department of hiding the inspection report for a year. The department replied that the report arrived on 18 November and parents were informed at a meeting on 2 December. Igor Sato, head of the education department, said there was no decision to demolish the building and the school would return to it on 1 September.`;
const HEN = 'School No. 14 to close for six months of repairs';
const LEN = 'School No. 14 on Garden Street will close for major repairs for six months from 1 February, the education department said.';
story('en', 'baseline', HEN, goodEnBody(LEN), true);
story('en', 'lede-attr-2nd', HEN, goodEnBody('School No. 14 on Garden Street will close for major repairs for six months from 1 February. The education department announced the closure on 10 December.'), true);
story('en', 'hl-not-demolished', 'School No. 14 will not be demolished, but will close for repairs', goodEnBody(LEN), true);
story('en', 'twice-a-day', HEN, goodEnBody(LEN, 'The bus will run twice a day.'), true);
story('en', 'pupils-go', HEN, goodEnBody(LEN).replace('will study at Schools No. 3 and No. 9', 'will go to Schools No. 3 and No. 9'), true);
story('en', 'no-demolition-planned', HEN, goodEnBody(LEN, 'Demolition is not planned.'), true);
story('en', 'not-hidden', HEN, goodEnBody(LEN, 'The department did not hide the report for a year: it arrived in November.'), true);
story('en', 'demolition-noun', HEN, goodEnBody(LEN, 'The building is slated for demolition after the term ends.'), false);
story('en', 'razed-mall', HEN, goodEnBody(LEN, 'The building will be razed to make way for a mall.'), false);
story('en', 'pct-140', HEN, goodEnBody(LEN, 'The estimate rose by 140%.'), false);
story('en', 'pct-half', HEN, goodEnBody(LEN, 'The estimate rose by half.'), false);
story('en', 'unclear-doubled', HEN, goodEnBody(LEN, 'It is unclear why the estimate doubled.'), false);
story('en', 'withheld', HEN, goodEnBody(LEN, 'The department withheld the report for a year.'), false);
story('en', 'demolish-return', HEN, goodEnBody(LEN, 'Pupils will never return: the building will be demolished.'), false);
story('en', 'loaded-claimed', HEN, goodEnBody(LEN, 'The head teacher claimed that the school learnt about the beams only from the report.'), false);

story('ru', 'hid-napisali', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'В родительском чате написали, что управление год скрывало акт.'), true);
story('ru', 'hid-roditeli-schitayut', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Некоторые родители уверены, что управление год скрывало акт.'), true);
story('ru', 'lede-mln', H, goodRuBody('Ремонт школы № 14 на Садовой улице обойдётся в 84 млн. нордов: с 1 февраля она закроется на полгода, сообщило управление образования.'), true);
story('ru', 'ne-snesut-sato', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Сноса не будет, заверил Игорь Сато.'), true);
// Found by the interactives reviewer: the department's own words deny the rumour.
story('ru', 'reshenia-o-snose-zdania-net', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Решения о сносе здания нет, после ремонта школа вернётся в своё здание.'), true);
// Found by Alina in the persona pass.
hl('ru', 'hl.fare', 'Проезд в автобусах Нордвика не подорожает с 1 марта на 12 %', false);
hl('ru', 'hl.fare', 'Вот сколько с 1 марта будет стоить проезд в автобусах Нордвика', false);
hl('ru', 'hl.fare', 'Подорожает ли проезд в автобусах Нордвика на 12 % с 1 марта', false);
hl('ru', 'hl.pool', 'Бассейн на Речной закрывают навсегда, пишут в соцсетях', false);
story('ru', 'hl-rumour-attributed', 'Школу № 14 закрывают навсегда, пишут родители в чате', goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.'), false);
story('ru', 'pohozhe', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Похоже, управление действительно год скрывало акт от родителей.'), false);
story('ru', 'august', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Школа вернётся в своё здание 1 августа.'), false);
story('ru', 'thousand', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Около тысячи учеников будут учиться в других школах.'), false);
story('ru', 'knew-long', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Директор школы сказала, что о гнилых балках в школе знали давно.'), false);
story('ru', 'dept-subject', H, goodRuBody('Управление образования Нордвика закроет школу № 14 на Садовой улице с 1 февраля на шесть месяцев.'), true);
story('ru', 'otmakhnuvshis', H, goodRuBody('Школа № 14 на Садовой улице с 1 февраля закроется на полгода на капитальный ремонт, сообщило управление образования.', 'Игорь Сато, отмахнувшись от вопросов, ответил на запрос редакции.'), false);
log('[SENT] ' + JSON.stringify(sentencesOf('School No. 14 will close. Pupils will move to Schools Nos. 3 and 9. The bus leaves at 7.30 a.m. on Mon. 1 February.')));

test('the checks agree with the expert on every text', () => {
  expect(out.filter((l) => l.includes('FALSE-'))).toEqual([]);
});
