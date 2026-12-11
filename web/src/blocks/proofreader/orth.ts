// Module 3 «Орфография для корректора»: one lesson per group of spelling
// rules of the plan, each with the theory in the course's own words and the
// page proofreading trainer on the course's own sentence set, where the
// generator plants spelling errors of the lesson's rules only, and a practice
// lesson on a news story with every rule of the module.

import { bi } from '../../core/i18n';
import type { Lesson } from '../../core/types';
import { topicLesson, trainer, SOURCES } from './common';

const page = (text: string, rules: string[], count = 8) =>
  trainer('trainer', 'proof.page', bi('вычитка страницы', 'proofreading a page'), { text, rules, count, mix: { orth: 1 } });

const ROOTS = topicLesson({
  id: 'proofreader.orth-roots',
  title: bi('Корни и приставки', 'Roots and prefixes'),
  summary: bi('Безударные гласные в корне, чередования, приставки на «з» и «с», «пре» и «при», буквы «ы», «ъ» и «ь» после приставок', 'Unstressed vowels in the root, alternating roots, the prefixes ending in з or с, пре- and при-, and the letters ы, ъ and ь after a prefix'),
  minutes: 25,
  body: [
    `Больше всего орфографических ошибок корректор находит в корне слова, потому что гласная в безударном слоге звучит неясно и пишущий подставляет ту, которую слышит. Безударную гласную проверяют однокоренным словом, где она стоит под ударением: «сравнивал» пишется через «а», потому что слово образовано от «равный» («сравнить» значит «сделать равным»), а «выровнять» — через «о», потому что проверяется словом «ровный». Значение здесь важнее звучания: проверочное слово должно быть родственным по смыслу, а не только похожим.

Часть корней ударением не проверяется, потому что гласная в них чередуется по своему правилу. В корне «лаг/лож» перед «г» пишется «а», перед «ж» — «о» («предлагает», но «предложит»). В корне «раст/ращ/рос» перед «ст» и «щ» пишется «а», а перед «с» без «т» — «о» («разрастался», «выращенный», но «вырос»); исключения — «росток», «ростовщик», «отрасль». В корнях «стел/стил», «бер/бир», «мер/мир», «тер/тир», «блест/блист» пишется «и», если за корнем идёт суффикс «а»: «расстилать», но «расстелил».

Приставки, которые кончаются на «з» или «с», пишутся по произношению: перед звонкой согласной и гласной — «з», перед глухой — «с»: «бесконечные», «расписание», «разрастался». Если корень сам начинается на «с», на стыке оказываются две «с»: «расстелил», «бессрочный».

Приставка «пре» близка по значению к «очень» или «пере» («прекрасный», «преградить» = «перегородить»), а «при» значит приближение, присоединение, неполноту действия или близость: «привёз», «приоткрыл», «пришкольный». Некоторые слова надо запомнить по словарю, потому что значение приставки в них стёрлось: «преодолеть», «пренебречь», «приключение», «привередливый».

После приставки на согласную вместо «и» пишется «ы», если корень начинается на «и»: «предыстория», «подытожить». Исключения — приставки «меж» и «сверх» и иностранные приставки: «межинститутский», «сверхинтересный», «постимпрессионизм». Разделительный «ъ» пишется после приставки на согласную перед «е», «ё», «ю», «я»: «объявление», «подъезд».

В тренажёре генератор нарочно вставит в текст ошибки на эти правила, а заодно оставит без ошибок похожие слова, которые выглядят подозрительно. Отметьте каждое неверно написанное слово и впишите правильное.`,
    `A proofreader finds most spelling errors in the root of a word: an unstressed Russian vowel sounds vague, and the writer puts down the letter they hear. The rule is to find a related word where the vowel is stressed. *Сравнивал* takes *а* because it comes from *равный* (“equal”), while *выровнять* takes *о* because it comes from *ровный* (“even”). Meaning decides here, not sound: the test word has to be related in sense, not only in shape.

Some roots cannot be checked by stress, because their vowel alternates by a rule of its own. The root *лаг/лож* takes *а* before *г* and *о* before *ж* (*предлагает*, but *предложит*). The root *раст/ращ/рос* takes *а* before *ст* and *щ* and *о* before a bare *с* (*разрастался*, *выращенный*, but *вырос*); *росток*, *ростовщик* and *отрасль* are the exceptions. The roots *стел/стил*, *бер/бир*, *мер/мир*, *тер/тир* and *блест/блист* take *и* when the suffix *а* follows: *расстилать*, but *расстелил*.

Prefixes that end in *з* or *с* follow the sound: *з* before a voiced consonant or a vowel, *с* before a voiceless consonant (*бесконечные*, *расписание*, *разрастался*). If the root itself starts with *с*, the joint has a double *с*: *расстелил*, *бессрочный*.

The prefix *пре-* is close to “very” or to *пере-* (*прекрасный*, *преградить*), and *при-* means approach, attachment, incompleteness or nearness (*привёз*, *приоткрыл*, *пришкольный*). In some words the meaning of the prefix has faded, and the spelling comes from the dictionary: *преодолеть*, *пренебречь*, *приключение*, *привередливый*.

After a prefix that ends in a consonant, a root beginning with *и* is written with *ы*: *предыстория*, *подытожить*. The prefixes *меж-* and *сверх-* and foreign prefixes keep *и*: *межинститутский*, *сверхинтересный*, *постимпрессионизм*. The hard sign *ъ* separates a prefix ending in a consonant from *е*, *ё*, *ю* or *я*: *объявление*, *подъезд*.

In the trainer the generator plants errors on these rules and leaves similar words that look suspicious but are right. Mark every misspelt word and type the correct form.`,
  ],
  practice: [page('own-orth-roots-1', ['orth.root', 'orth.prefix', 'orth.pre-pri'])],
});

const SUFFIXES = topicLesson({
  id: 'proofreader.orth-suffixes',
  title: bi('Суффиксы и окончания', 'Suffixes and endings'),
  summary: bi('«-тся» и «-ться», суффиксы глаголов и существительных, личные окончания глаголов и суффиксы причастий', 'The -тся and -ться endings, verb and noun suffixes, personal endings of verbs and the suffixes of participles'),
  minutes: 25,
  body: [
    `Чтобы решить, нужен ли мягкий знак в «-тся» и «-ться», к глаголу задают вопрос из того же предложения. Если глагол отвечает на вопрос «что делать?» или «что сделать?», это неопределённая форма и мягкий знак пишется: «рукопись должна (что делать?) сдаваться». Если глагол отвечает на вопрос «что делает?» или «что сделает?», мягкого знака нет: «правка (что делает?) начинается».

Суффиксы глаголов «ова/ева» и «ыва/ива» различают по первому лицу настоящего времени. Если в этой форме глагол кончается на «-ую» или «-юю», в неопределённой форме и прошедшем времени пишется «ова» или «ева»: «советую» — «советовал», «исследую» — «исследовали». Если суффикс в первом лице сохраняется, пишется «ыва» или «ива»: «разглядываю» — «разглядывал». Глагольные суффиксы перед «л» в прошедшем времени повторяют неопределённую форму: «надеяться» — «надеялся», «сеять» — «сеял».

В существительных суффикс «ик» сохраняет «и» во всех падежах, а «ек» теряет «е»: «ключик» — «ключика», но «замочек» — «замочка». После «д», «т», «з», «с» и «ж» пишется «чик», после остальных согласных — «щик»: «переплётчик», «разведчик», но «каменщик».

Безударное личное окончание глагола зависит от спряжения. Ко второму спряжению относятся глаголы на «-ить», кроме «брить», «стелить» и «зиждиться», и одиннадцать исключений: «гнать», «держать», «дышать», «слышать», «смотреть», «видеть», «ненавидеть», «зависеть», «терпеть», «обидеть», «вертеть». Они пишутся с «и» и «ат/ят»: «клеят», «видишь», «ненавидят». Остальные глаголы относятся к первому спряжению и пишутся с «е» и «ут/ют»: «борются», «колеблешься».

Суффикс действительного причастия настоящего времени следует за спряжением глагола: «ущ/ющ» у первого спряжения, «ащ/ящ» у второго. «Колеблющийся» образовано от «колебаться» первого спряжения, а «зависящий» — от «зависеть», которое входит в число исключений второго спряжения.

Окончание существительного на «-ий», «-ия» и «-ие» в предложном падеже пишется с «и»: «в планетарии», «о конференции», «в здании». Существительные на «-ье» и «-ья» получают обычное «е»: «в ущелье», «о статье».`,
    `To decide on the soft sign in *-тся* and *-ться*, ask the verb the question the sentence asks. If the verb answers “to do what?”, it is the infinitive and takes *ь*: *рукопись должна сдаваться*. If it answers “does what?”, there is no soft sign: *правка начинается*.

The verb suffixes *ова/ева* and *ыва/ива* are told apart by the first person of the present tense. If that form ends in *-ую* or *-юю*, the infinitive and the past take *ова* or *ева*: *советую* gives *советовал*, *исследую* gives *исследовали*. If the suffix survives in the first person, it is *ыва* or *ива*: *разглядываю*, *разглядывал*. A verb suffix before the past-tense *л* repeats the infinitive: *надеяться* gives *надеялся*, *сеять* gives *сеял*.

In nouns the suffix *ик* keeps its *и* in every case, while *ек* drops its *е*: *ключик*, *ключика*, but *замочек*, *замочка*. After *д*, *т*, *з*, *с* and *ж* the suffix is *чик*, after other consonants *щик*: *переплётчик*, *разведчик*, but *каменщик*.

An unstressed personal ending of a verb depends on its conjugation. The second conjugation holds the verbs in *-ить*, except *брить*, *стелить* and *зиждиться*, and eleven exceptions: *гнать*, *держать*, *дышать*, *слышать*, *смотреть*, *видеть*, *ненавидеть*, *зависеть*, *терпеть*, *обидеть* and *вертеть*. These take *и* and *ат/ят*: *клеят*, *видишь*, *ненавидят*. All other verbs belong to the first conjugation and take *е* and *ут/ют*: *борются*, *колеблешься*.

The suffix of an active present participle follows the conjugation of the verb: *ущ/ющ* for the first, *ащ/ящ* for the second. *Колеблющийся* comes from *колебаться*, a first-conjugation verb, and *зависящий* from *зависеть*, one of the second-conjugation exceptions.

Nouns in *-ий*, *-ия* and *-ие* take *и* in the prepositional case: *в планетарии*, *о конференции*, *в здании*. Nouns in *-ье* and *-ья* take the usual *е*: *в ущелье*, *о статье*.`,
  ],
  practice: [page('own-orth-suffixes-1', ['orth.suffix', 'orth.ending', 'orth.tsya'])],
});

const NN = topicLesson({
  id: 'proofreader.orth-nn',
  title: bi('«Н» и «нн»', 'Н and нн'),
  summary: bi('Одна и две буквы «н» в прилагательных, причастиях и отглагольных прилагательных, в полной и краткой форме', 'One or two н in adjectives, participles and verbal adjectives, in the full and the short form'),
  minutes: 25,
  body: [
    `Правило о «н» и «нн» корректор применяет по-разному к прилагательным, образованным от существительных, и к словам, образованным от глаголов.

В прилагательных от существительных суффиксы «ан» и «ян» пишутся с одной «н»: «кожаный», «песчаный», «серебряный». Исключения — «стеклянный», «оловянный» и «деревянный». Суффиксы «енн» и «онн» пишутся с двумя: «туманная», «утренняя», «станционный». Здесь тоже есть исключение: «ветреный» пишется с одной «н», а «безветренный» — с двумя. Две «н» получаются и на стыке корня на «н» и суффикса «н»: «длинный», «старинный».

В словах от глаголов полное причастие пишется с двумя «н», если у него есть приставка («прочитанная», «покрашенная»), зависимое слово («крашенная вчера дверь»), суффикс «ова» или «ева» («рисованные», «взволнованный») или если оно образовано от глагола совершенного вида («решённый»). Без этих признаков перед нами отглагольное прилагательное, и оно пишется с одной «н»: «крашеная дверь», «варёный картофель». В слове «кованый» сочетание «ова» входит в корень, а не в суффикс, поэтому оно пишется с одной «н», как и «жёваный». Отдельно запоминаются слова, которые пишутся с двумя «н» без приставки: «невиданный», «желанный», «нечаянный», «медленный», «священный».

Краткое причастие всегда пишется с одной «н»: «решения приняты», «сроки утверждены». Краткое прилагательное сохраняет столько «н», сколько было в полной форме: «туманная история» — «история туманна».

Существительные, образованные от прилагательных и причастий, сохраняют их написание: «гостиная», «приданое», «копчёности».`,
    `A proofreader applies the rule of one or two *н* differently to adjectives formed from nouns and to words formed from verbs.

In adjectives from nouns the suffixes *ан* and *ян* take one *н*: *кожаный*, *песчаный*, *серебряный*. *Стеклянный*, *оловянный* and *деревянный* are the exceptions. The suffixes *енн* and *онн* take two: *туманная*, *утренняя*, *станционный*. This group has an exception too: *ветреный* takes one *н*, while *безветренный* takes two. A double *н* also appears where a root ending in *н* meets the suffix *н*: *длинный*, *старинный*.

In words from verbs a full participle takes two *н* if it has a prefix (*прочитанная*, *покрашенная*), a dependent word (*крашенная вчера дверь*), the suffix *ова* or *ева* (*рисованные*, *взволнованный*), or comes from a perfective verb (*решённый*). Without these signs the word is a verbal adjective and takes one *н*: *крашеная дверь*, *варёный картофель*. In *кованый* the letters *ова* belong to the root, not to a suffix, so it takes one *н*, as does *жёваный*. A few words keep two *н* without a prefix and have to be remembered: *невиданный*, *желанный*, *нечаянный*, *медленный*, *священный*.

A short participle always takes one *н*: *решения приняты*, *сроки утверждены*. A short adjective keeps as many *н* as its full form: *туманная история*, *история туманна*.

Nouns formed from adjectives and participles keep their spelling: *гостиная*, *приданое*, *копчёности*.`,
  ],
  practice: [page('own-orth-nn-1', ['orth.nn'])],
});

const NE_NI = topicLesson({
  id: 'proofreader.orth-ne-ni',
  title: bi('«Не» и «ни»', 'Не and ни'),
  summary: bi('Слитное и раздельное написание «не» с разными частями речи и выбор между «не» и «ни»', 'Не written together with a word or apart from it, by part of speech, and the choice between не and ни'),
  minutes: 25,
  body: [
    `Частица «не» с глаголами и деепричастиями пишется раздельно: «не согласился», «не ответил», «не дописав». Слитно пишутся слова, которые без «не» не употребляются: «ненавидеть», «недоумевая», «негодовать», а также глаголы с приставкой «недо», которая значит «меньше нужного»: «недосолить».

С существительными, прилагательными и наречиями на «-о» «не» пишется слитно, если слово с ней можно заменить синонимом без «не»: «неудачный» значит «провальный», «неожиданно» — «внезапно». Раздельно «не» пишется, когда в предложении есть противопоставление с союзом «а» («не удачный, а провальный заголовок») или когда отрицание усилено словами «далеко не», «вовсе не», «отнюдь не», «ничуть не»: «далеко не простая задача».

С полными причастиями «не» пишется слитно, если у причастия нет зависимых слов («непрочитанные письма»), и раздельно, если они есть («не прочитанная никем рукопись»). С краткими причастиями «не» всегда пишется раздельно: «рукопись не прочитана».

Частица «ни» усиливает отрицание, которое уже выражено в предложении: «ни один корректор не пропустит», «нисколько не сомневаюсь», «ни разу не закрывался». В придаточных частях со значением уступки «ни» стоит без отрицания и значит «как бы ни», «сколько бы ни»: «сколько ни правь этот текст, лучше он не станет». В отрицательных местоимениях и наречиях под ударением пишется «не», без ударения — «ни»: «не́кого спросить», но «никого нет»; «не́где сесть», но «нигде не видно». Если между «ни» или «не» и местоимением стоит предлог, они пишутся раздельно: «ни у кого», «не с кем».`,
    `The particle *не* is written apart from verbs and verbal adverbs: *не согласился*, *не ответил*, *не дописав*. Words that do not exist without *не* are written as one: *ненавидеть*, *недоумевая*, *негодовать*, and so are verbs with the prefix *недо-*, which means “less than needed”: *недосолить*.

With nouns, adjectives and adverbs in *-о*, *не* is written together if the whole word can be replaced by a synonym without *не*: *неудачный* means “failed”, *неожиданно* means “suddenly”. It is written apart when the sentence contrasts the word with another through *а* (*не удачный, а провальный заголовок*) or when the negation is strengthened by *далеко не*, *вовсе не*, *отнюдь не* or *ничуть не*: *далеко не простая задача*.

With full participles *не* is written together if the participle has no dependent words (*непрочитанные письма*) and apart if it has them (*не прочитанная никем рукопись*). With short participles it is always apart: *рукопись не прочитана*.

The particle *ни* strengthens a negation already present in the sentence: *ни один корректор не пропустит*, *нисколько не сомневаюсь*, *ни разу не закрывался*. In concessive clauses *ни* stands without a negation and means “however much”: *сколько ни правь этот текст, лучше он не станет*. In negative pronouns and adverbs a stressed particle is *не* and an unstressed one *ни*: *не́кого спросить*, but *никого нет*; *не́где сесть*, but *нигде не видно*. When a preposition stands between the particle and the pronoun, all three are written apart: *ни у кого*, *не с кем*.`,
  ],
  practice: [page('own-orth-ne-ni-1', ['orth.ne-verb', 'orth.ne-adj', 'orth.ni'])],
});

const HYPHEN = topicLesson({
  id: 'proofreader.orth-hyphen',
  title: bi('Слитно, через дефис или раздельно', 'One word, hyphenated or two words'),
  summary: bi('Наречия, неопределённые местоимения, производные предлоги, «пол», сложные прилагательные и союзы, которые путают с сочетаниями слов', 'Adverbs, indefinite pronouns, derived prepositions, пол-, compound adjectives and conjunctions that look like word pairs'),
  minutes: 30,
  body: [
    `Через дефис пишутся наречия с приставкой «по», которые кончаются на «-ому», «-ему», «-ски», «-цки» и «-ьи»: «по-моему», «по-прежнему», «по-английски», «по-волчьи». Наречия, образованные из предлога и краткого прилагательного или существительного, обычно пишутся слитно: «допоздна», «издалека», «наполовину». Их написание корректор проверяет по словарю, потому что общего правила для них нет: «в течение» пишется раздельно, а «вследствие» и «насчёт» — слитно.

Частицы «-то», «-либо», «-нибудь» и приставка «кое» в неопределённых местоимениях и наречиях пишутся через дефис: «кто-то», «что-нибудь», «кое-где». Производные предлоги различают по значению. «В течение» и «в продолжение» отвечают на вопрос «сколько времени?» и пишутся раздельно с «е» на конце: «в течение недели». «Вследствие» значит «из-за» и пишется слитно. «Насчёт» значит «о» и тоже пишется слитно.

Слова с «пол», которое значит «половина», пишутся через дефис, если вторая часть начинается с гласной, с буквы «л» или с прописной буквы: «пол-яблока», «пол-листа», «пол-Европы». В остальных случаях они пишутся слитно: «полстраницы», «полчаса». Если между «пол» и существительным стоит прилагательное, они пишутся раздельно: «пол чайной ложки».

Сложное прилагательное пишется слитно, если оно образовано из словосочетания, где одно слово подчинено другому: «железнодорожный» — от «железная дорога». Через дефис пишутся прилагательные из равноправных частей («русско-английский»), названия оттенков цвета («ярко-красная») и сторон света («северо-западный»).

Союзы «тоже», «также» и «чтобы» пишутся слитно. Их легко спутать с сочетаниями местоимения и частицы: «я тоже так думаю» (союз, его можно заменить на «и я»), но «сказал то же самое» (местоимение «то» с частицей «же», после него часто стоит «самое»). Союз «как будто» всегда пишется раздельно.`,
    `Adverbs with the prefix *по-* that end in *-ому*, *-ему*, *-ски*, *-цки* or *-ьи* take a hyphen: *по-моему*, *по-прежнему*, *по-английски*, *по-волчьи*. Adverbs formed from a preposition and a short adjective or a noun are usually written as one word: *допоздна*, *издалека*, *наполовину*. A proofreader checks them in the dictionary, because no general rule covers them: *в течение* is two words, while *вследствие* and *насчёт* are one.

The particles *-то*, *-либо*, *-нибудь* and the prefix *кое-* in indefinite pronouns and adverbs take a hyphen: *кто-то*, *что-нибудь*, *кое-где*. Derived prepositions are told apart by meaning. *В течение* and *в продолжение* answer “for how long?”, are written as two words and end in *е*: *в течение недели*. *Вследствие* means “because of” and is one word. *Насчёт* means “about” and is one word too.

Words with *пол-* meaning “half” take a hyphen if the second part starts with a vowel, with *л* or with a capital letter: *пол-яблока*, *пол-листа*, *пол-Европы*. Otherwise they are one word: *полстраницы*, *полчаса*. If an adjective stands between *пол* and the noun, all are written apart: *пол чайной ложки*.

A compound adjective is one word if it comes from a phrase where one word depends on the other: *железнодорожный* from *железная дорога*. A hyphen joins adjectives of equal parts (*русско-английский*), shades of colour (*ярко-красная*) and points of the compass (*северо-западный*).

The conjunctions *тоже*, *также* and *чтобы* are one word. They are easy to confuse with a pronoun and a particle: *я тоже так думаю* (a conjunction that can be replaced by *и я*), but *сказал то же самое* (the pronoun *то* with the particle *же*, often followed by *самое*). The conjunction *как будто* is always two words.`,
  ],
  practice: [page('own-orth-hyphen-1', ['orth.hyphen', 'orth.together', 'orth.derived-prep'])],
});

const CAPITAL = topicLesson({
  id: 'proofreader.orth-capital',
  title: bi('Прописные буквы и сокращения', 'Capital letters and abbreviations'),
  summary: bi('Прописная буква в названиях улиц, учреждений, произведений, праздников и географических объектов, сокращения слов и аббревиатуры', 'Capitals in the names of streets, institutions, works, holidays and places, shortened words and acronyms'),
  minutes: 25,
  body: [
    `В русском языке с прописной буквы пишется меньше слов, чем в английском, и корректор чаще исправляет лишнюю прописную, чем пропущенную. Родовое слово в названии улицы, реки или города пишется со строчной: «Садовая улица», «река Ольховка». В географическом названии из нескольких слов с прописной пишутся все слова, кроме родовых и служебных: «Северный Ледовитый океан».

В названии учреждения или организации с прописной пишется первое слово и входящие в название имена собственные: «Министерство образования», «Институт русского языка». Название произведения, газеты или журнала берут в кавычки и пишут с прописной первое слово: «Война и мир», «Городские вести». В названии праздника с прописной пишется первое слово: «День знаний», «Новый год». Должности и звания, даже самые высокие, пишутся со строчной: «мэр», «главный редактор», «директор библиотеки».

Сокращают слово по согласной перед гласной и ставят после сокращения точку: «тыс.», «г.», «экз.». В сокращениях из нескольких слов точки ставятся после каждого, а между ними стоит пробел: «т. е.», «и т. д.», «т. к.». В наборе этот пробел и пробел между числом и сокращением делают неразрывными, чтобы сокращение не разорвалось на две строки: об этом подробно рассказывает урок о неразрывных пробелах в шестом модуле.

Аббревиатура, которая читается по названиям букв, пишется прописными: «СМИ», «ООН», «МГУ». Аббревиатура, которая читается как слово и склоняется, может писаться строчными: «вуз», «загс». Написание каждой аббревиатуры корректор сверяет со словарём, потому что общее правило здесь знает много исключений.`,
    `Russian capitalises fewer words than English, so a proofreader more often removes an extra capital than adds a missing one. The generic word in the name of a street, a river or a town is lowercase: *Садовая улица*, *река Ольховка*. In a place name of several words every word except generic and function words is capitalised: *Северный Ледовитый океан*.

In the name of an institution or an organisation only the first word and any proper names in it are capitalised: *Министерство образования*, *Институт русского языка*. The title of a work, a newspaper or a magazine is set in quotation marks with a capital on its first word: *«Война и мир»*, *«Городские вести»*. A holiday capitalises its first word: *День знаний*, *Новый год*. Titles and positions, however high, are lowercase: *мэр*, *главный редактор*, *директор библиотеки*.

A word is shortened at a consonant before a vowel, and the cut takes a full stop: *тыс.*, *г.*, *экз.* An abbreviation of several words takes a full stop after each and a space between them: *т. е.*, *и т. д.*, *т. к.* Typesetting makes this space, and the space between a number and its abbreviation, non-breaking, so that a line never parts them; the lesson on non-breaking spaces in module 6 covers it in detail.

An acronym read letter by letter is set in capitals: *СМИ*, *ООН*, *МГУ*. An acronym read as a word and declined like one may be lowercase: *вуз*, *загс*. A proofreader checks every acronym in the dictionary, because the general rule has many exceptions.`,
  ],
  practice: [page('own-orth-capital-1', ['orth.capital', 'orth.abbr'])],
});

const NAMES = topicLesson({
  id: 'proofreader.orth-names',
  title: bi('Имена, числа и буква «ё»', 'Names, numbers and the letter ё'),
  summary: bi('Иноязычные имена и фамилии, наращения у порядковых чисел, римские цифры и буква «ё», без которой слово читается неверно', 'Foreign names, case endings after ordinal numbers, Roman numerals and the letter ё where its absence misleads the reader'),
  minutes: 25,
  body: [
    `Иноязычные имена и фамилии корректор сверяет со словарём имён или с энциклопедией, потому что их передача на русский язык закреплена традицией: «Хемингуэй», а не «Хэмингуэй». Двойные имена пишутся через дефис: «Жан-Жак Руссо». Служебные части имён, которые значат «из», «от» или «сын», пишутся со строчной и отдельно: «Леонардо да Винчи», «Людвиг ван Бетховен».

Порядковое число, записанное арабскими цифрами, получает наращение — последнюю букву или последние две буквы окончания, через дефис. Одна буква ставится, если перед последней буквой окончания стоит гласная: «2-й этаж» («второй»), «5-я полоса» («пятая»). Две буквы ставятся, если перед последней буквой стоит согласная: «5-го числа», «10-му автору». В обозначении десятилетий наращение одно: «в 1990-х годах», а не «1990-ых». Римские цифры наращения не получают: «XIX век», «II том».

Буква «ё» в обычных текстах пишется по выбору, но правила 2006 года делают её обязательной там, где без неё слово можно прочитать неверно: «всё готово» и «все довольны», «мы узнаём» и «мы узнаем», «совершённый подвиг» и «совершенный рисунок». Кроме того, «ё» обязательна в редких именах и фамилиях и в книгах для детей и для изучающих русский язык. Если издание решило ставить «ё» последовательно, корректор проверяет, что буква стоит во всех словах, где она нужна.`,
    `Foreign names are checked against a dictionary of names or an encyclopedia, because their rendering in Russian is fixed by tradition: *Хемингуэй*, not *Хэмингуэй*. Double first names take a hyphen: *Жан-Жак Руссо*. The particles of names that mean “of”, “from” or “son of” are lowercase and written apart: *Леонардо да Винчи*, *Людвиг ван Бетховен*.

An ordinal number in Arabic figures takes a short case ending after a hyphen: one letter or two. One letter is used when a vowel precedes the last letter of the ending: *2-й этаж* (*второй*), *5-я полоса* (*пятая*). Two letters are used when a consonant precedes it: *5-го числа*, *10-му автору*. Decades take one letter: *в 1990-х годах*, not *1990-ых*. Roman numerals take no ending: *XIX век*, *II том*.

In ordinary texts the letter *ё* is optional, but the 2006 rules make it mandatory where its absence would mislead the reader: *всё готово* (“everything is ready”) and *все довольны* (“everyone is pleased”), *мы узнаём* (“we learn”) and *мы узнаем* (“we will learn”), *совершённый подвиг* (“a deed done”) and *совершенный рисунок* (“a perfect drawing”). It is also mandatory in rare names and in books for children and for learners of Russian. If an edition chooses to print *ё* throughout, the proofreader checks it in every word that needs it.`,
  ],
  practice: [page('own-orth-names-1', ['orth.name', 'orth.number', 'orth.yo'])],
});

const ORTH_RULES = ['orth.'];

const practice: Lesson = {
  id: 'proofreader.orth-practice',
  block: 'proofreader',
  title: bi('Практикум по орфографии', 'Spelling practice'),
  summary: bi('Новостная заметка с ошибками на все правила модуля, затем страница на время', 'A news story with errors on every rule of the module, then a timed page'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources: SOURCES,
  sections: [
    trainer('proofread', 'proof.page', bi('вычитка заметки', 'proofreading a news story'), { text: 'own-orth-practice-1', rules: ORTH_RULES, count: 10, mix: { orth: 1 } }),
    trainer('timed', 'proof.page', bi('страница на время', 'the timed page'), { timed: 300, texts: ['own-orth-roots-1', 'own-orth-nn-1', 'own-orth-hyphen-1'], rules: ORTH_RULES, count: 10, mix: { orth: 1 } }, 'exit'),
  ],
};

export const ORTH_LESSONS: Lesson[] = [ROOTS, SUFFIXES, NN, NE_NI, HYPHEN, CAPITAL, NAMES, practice];
