// Module 3 «Орфография для корректора»: one lesson per group of spelling
// rules of the plan, each with the theory in the course's own words and the
// page proofreading trainer on the course's own sentence set, where the
// generator plants errors of the lesson's rules only, one of every rule
// first. Lessons with many rules give the theory in two portions, each
// followed by its own trainer. The practice lesson has two news stories the
// learner has not seen: one to proofread, one on time.

import { bi } from '../../core/i18n';
import type { Lesson } from '../../core/types';
import { topicLesson, trainer, SOURCES } from './common';

/**
 * A proofreading trainer on the lesson's two texts: the course's sentence set and a text of a working genre
 * (product cards, a newsletter, interface messages, a user guide). The first text is shown first; another
 * variant moves to the other one, and the second part of a lesson starts with the text the first part did not use.
 */
const page = (texts: [string, string], rules: string[], count = 8, id = 'trainer') =>
  trainer(id, 'proof.page', id === 'trainer' ? bi('вычитка страницы', 'proofreading a page') : bi('вычитка страницы, вторая часть', 'proofreading a page, part two'), { texts, rules, count, mix: { orth: 1 } });

const ROOTS = topicLesson({
  id: 'proofreader.orth-roots',
  title: bi('Корни и приставки', 'Roots and prefixes'),
  summary: bi('Безударные гласные в корне, чередования, приставки на «з» и «с», «пре» и «при», буква «ы» и разделительный «ъ» после приставок', 'Unstressed vowels in the root, alternating roots, the prefixes ending in з or с, пре- and при-, and the letters ы and ъ after a prefix'),
  minutes: 30,
  body: [
    `Орфография решает, какими буквами пишется слово, и корректор отвечает за неё в каждой строке, которая уходит в печать. Больше всего орфографических ошибок он находит в корне слова, потому что гласная в безударном слоге звучит неясно и пишущий подставляет ту, которую слышит.

Безударную гласную проверяют однокоренным словом, где она стоит под ударением: «сравнивал» пишется через «а», потому что слово образовано от «равный» («сравнить» значит «сделать равным»), а «выровнять» — через «о», потому что проверяется словом «ровный». Значение здесь важнее звучания: проверочное слово должно быть родственным по смыслу, а не только похожим.

Часть корней ударением не проверяется, потому что гласная в них чередуется по своему правилу. В корне «лаг/лож» перед «г» пишется «а», перед «ж» — «о» («предлагает», но «предложит»). В корне «раст/ращ/рос» перед «ст» и «щ» пишется «а», а перед «с» без «т» — «о» («разрастался», «выращенный», но «вырос»); исключения — «росток», «ростовщик», «отрасль». В корнях «стел/стил», «бер/бир», «мер/мир», «тер/тир» и «блест/блист» пишется «и», если за корнем идёт суффикс «а»: «расстилать», но «расстелил».

В первом тренажёре урока генератор вносит ошибки только в корни слов. Отметьте каждое неверно написанное слово и впишите правильное: похожие слова, которые выглядят подозрительно, но написаны верно, генератор нарочно оставляет без ошибок.`,
    `Spelling decides which letters make up a word, and the proofreader answers for it in every line that goes to print. Most spelling errors sit in the root of a word: an unstressed Russian vowel sounds vague, and the writer puts down the letter they hear.

The rule is to find a related word where the vowel is stressed. *Сравнивал* takes *а* because it comes from *равный* (“equal”; *сравнить* means “to make equal”), while *выровнять* takes *о* because it comes from *ровный* (“even”). Meaning decides here, not sound: the test word has to be related in sense, not only in shape.

Some roots cannot be checked by stress, because their vowel alternates by a rule of its own. The root *лаг/лож* takes *а* before *г* and *о* before *ж* (*предлагает*, but *предложит*). The root *раст/ращ/рос* takes *а* before *ст* and *щ* and *о* before a bare *с* (*разрастался*, *выращенный*, but *вырос*); *росток*, *ростовщик* and *отрасль* are the exceptions. The roots *стел/стил*, *бер/бир*, *мер/мир*, *тер/тир* and *блест/блист* take *и* when the suffix *а* follows: *расстилать*, but *расстелил*.

In the first trainer of the lesson the generator plants errors in roots only. Mark every misspelt word and type the correct form; similar words that look suspicious but are right are left alone on purpose.`,
  ],
  practice: [page(['own-orth-roots-1', 'own-orth-roots-2'], ['orth.root'], 5)],
  more: {
    body: [
      `Приставки, которые кончаются на «з» или «с», пишутся по произношению: перед звонкой согласной и перед гласной пишется «з», а перед глухой согласной «с», например «разрастался», «бесконечные», «расписание». Если корень сам начинается на «с», на стыке оказываются две «с»: «расстелил», «бессрочный».

Приставка «пре» близка по значению к слову «очень» или к приставке «пере»: «прекрасный», «преградить» (то есть «перегородить»). Приставка «при» значит приближение, присоединение, неполноту действия или близость: «привёз», «приоткрыл», «пришкольный». В некоторых словах значение приставки стёрлось, и их написание приходится сверять со словарём: «преодолеть», «пренебречь», «приключение», «привередливый».

После приставки на согласную вместо «и» пишется «ы», если корень начинается на «и»: «предыстория», «подытожить». Исключения — приставки «меж» и «сверх» и иностранные приставки, после которых остаётся «и»: «межинститутский», «сверхинтересный», «постимпрессионизм». Разделительный «ъ» пишется после приставки на согласную перед «е», «ё», «ю», «я»: «объявление», «подъезд».

Во втором тренажёре генератор вносит ошибки в приставки.`,
      `Prefixes that end in *з* or *с* follow the sound: *з* before a voiced consonant or a vowel, *с* before a voiceless consonant, as in *разрастался*, *бесконечные*, *расписание*. If the root itself starts with *с*, two *с* meet at the junction: *расстелил*, *бессрочный*.

The prefix *пре-* is close to “very” or to the prefix *пере-*: *прекрасный*, *преградить* (that is, *перегородить*, “to block”). The prefix *при-* means approach, attachment, incompleteness or nearness: *привёз*, *приоткрыл*, *пришкольный*. In some words the meaning of the prefix has faded, and their spelling has to be checked in the dictionary: *преодолеть*, *пренебречь*, *приключение*, *привередливый*.

After a prefix that ends in a consonant, a root beginning with *и* is written with *ы*: *предыстория*, *подытожить*. The exceptions are *меж-*, *сверх-* and foreign prefixes, which keep *и*: *межинститутский*, *сверхинтересный*, *постимпрессионизм*. The hard sign *ъ* separates a prefix ending in a consonant from *е*, *ё*, *ю* or *я*: *объявление*, *подъезд*.

In the second trainer the generator plants errors in prefixes.`,
    ],
    practice: [page(['own-orth-roots-2', 'own-orth-roots-1'], ['orth.prefix', 'orth.pre-pri'], 5, 'trainer-2')],
  },
});

const SUFFIXES = topicLesson({
  id: 'proofreader.orth-suffixes',
  title: bi('Суффиксы и окончания', 'Suffixes and endings'),
  summary: bi('«-тся» и «-ться», суффиксы глаголов и существительных, личные окончания глаголов и суффиксы причастий', 'The -тся and -ться endings, verb and noun suffixes, personal endings of verbs and the suffixes of participles'),
  minutes: 30,
  body: [
    `Ошибки в суффиксах и окончаниях встречаются почти в каждой рукописи, потому что пишущий проверяет корень, а конец слова пишет на слух. «Борятся», «колеблящийся» и «на конференцие» проходят мимо автора, а читатель замечает их сразу.

Чтобы решить, нужен ли мягкий знак в «-тся» и «-ться», к глаголу ставят вопрос от того слова, которому он подчинён. Если глагол отвечает на вопрос «что делать?» или «что сделать?», это неопределённая форма, и мягкий знак пишется: «рукопись должна (что делать?) сдаваться». Если глагол отвечает на вопрос «что делает?» или «что сделает?», мягкого знака нет: «правка (что делает?) начинается».

Суффиксы глаголов «ова/ева» и «ыва/ива» различают по форме первого лица единственного числа настоящего или простого будущего времени, то есть по форме, которая отвечает на вопрос «что я делаю?» или «что я сделаю?». Если в этой форме глагол кончается на «-ую» или «-юю», в неопределённой форме и в прошедшем времени пишется «ова» или «ева»: «советую» — «советовал», «исследую» — «исследовали». Если суффикс в этой форме сохраняется, пишется «ыва» или «ива»: «разглядываю» — «разглядывал». В прошедшем времени перед суффиксом «л» пишется та же гласная, что перед «-ть» в неопределённой форме: «надеяться» — «надеялся», «сеять» — «сеял».

В существительных суффикс «ик» сохраняет «и» во всех падежах, а «ек» теряет «е»: «ключик» — «ключика», но «замочек» — «замочка». После «д», «т», «з», «с» и «ж» пишется «чик», после остальных согласных — «щик»: «переплётчик», «разведчик», но «каменщик».

Первый тренажёр урока проверяет «-тся» и «-ться» и суффиксы.`,
    `Errors in suffixes and endings turn up in almost every manuscript: the writer checks the root and writes the end of the word by ear. *Борятся*, *колеблящийся* and *на конференцие* get past the author, and the reader notices them at once.

To decide on the soft sign in *-тся* and *-ться*, put a question to the verb from the word it depends on. If the verb answers *что делать?* or *что сделать?* (“to do what?”), it is the infinitive and takes *ь*: *рукопись должна (что делать?) сдаваться*. If it answers *что делает?* or *что сделает?* (“does what?”), there is no soft sign: *правка (что делает?) начинается*.

The verb suffixes *ова/ева* and *ыва/ива* are told apart by the first person singular of the present or the simple future, the form that answers “what do I do?” or “what will I do?”. If that form ends in *-ую* or *-юю*, the infinitive and the past take *ова* or *ева*: *советую* gives *советовал*, *исследую* gives *исследовали*. If the suffix survives in that form, it is *ыва* or *ива*: *разглядываю*, *разглядывал*. In the past tense the vowel before the suffix *л* is the one before *-ть* in the infinitive: *надеяться* gives *надеялся*, *сеять* gives *сеял*.

In nouns the suffix *ик* keeps its *и* in every case, while *ек* drops its *е*: *ключик*, *ключика*, but *замочек*, *замочка*. After *д*, *т*, *з*, *с* and *ж* the suffix is *чик*, after other consonants *щик*: *переплётчик*, *разведчик*, but *каменщик*.

The first trainer of the lesson covers *-тся* and *-ться* and the suffixes.`,
  ],
  practice: [page(['own-orth-suffixes-1', 'own-orth-suffixes-2'], ['orth.tsya', 'orth.suffix'], 6)],
  more: {
    body: [
      `Безударное личное окончание глагола зависит от спряжения. Ко второму спряжению относятся все глаголы на «-ить», кроме «брить», «стелить» и «зиждиться», а также одиннадцать глаголов-исключений на «-ать» и «-еть»: «гнать», «держать», «дышать», «слышать», «смотреть», «видеть», «ненавидеть», «зависеть», «терпеть», «обидеть», «вертеть». Глаголы второго спряжения пишутся в безударных личных окончаниях с «и», а в третьем лице множественного числа с «ат» или «ят»: «клеят», «видишь», «ненавидят». Остальные глаголы относятся к первому спряжению и пишутся с «е» и с «ут» или «ют»: «борются», «колеблешься».

Действительным причастием настоящего времени называют форму глагола, которая отвечает на вопрос «какой?» и обозначает того, кто делает что-то сейчас: «колеблющийся», «зависящий». Его суффикс зависит от спряжения глагола: «ущ/ющ» у первого спряжения, «ащ/ящ» у второго. «Колеблющийся» образовано от «колебаться» первого спряжения, а «зависящий» — от «зависеть», которое входит в число исключений второго спряжения.

Существительные на «-ий», «-ия» и «-ие» в предложном падеже пишутся с «и» на конце: «в планетарии», «о конференции», «в здании». Существительные на «-ье» и «-ья» получают обычное «е»: «в ущелье», «о статье».

Второй тренажёр проверяет окончания глаголов и существительных и суффиксы причастий.`,
      `An unstressed personal ending of a verb depends on its conjugation. The second conjugation includes all verbs in *-ить*, apart from *брить*, *стелить* and *зиждиться*, plus eleven exceptions in *-ать* and *-еть*: *гнать*, *держать*, *дышать*, *слышать*, *смотреть*, *видеть*, *ненавидеть*, *зависеть*, *терпеть*, *обидеть* and *вертеть*. Second-conjugation verbs take *и* in unstressed personal endings and *ат* or *ят* in the third person plural: *клеят*, *видишь*, *ненавидят*. All other verbs belong to the first conjugation and take *е* and *ут* or *ют*: *борются*, *колеблешься*.

An active present participle is the verb form that answers “which?” and names someone doing something now: *колеблющийся*, *зависящий*. Its suffix depends on the conjugation of the verb: *ущ/ющ* for the first, *ащ/ящ* for the second. *Колеблющийся* comes from *колебаться*, a first-conjugation verb, and *зависящий* from *зависеть*, one of the second-conjugation exceptions.

Nouns in *-ий*, *-ия* and *-ие* end in *и* in the prepositional case: *в планетарии*, *о конференции*, *в здании*. Nouns in *-ье* and *-ья* take the usual *е*: *в ущелье*, *о статье*.

The second trainer covers the endings of verbs and nouns and the suffixes of participles.`,
    ],
    practice: [page(['own-orth-suffixes-2', 'own-orth-suffixes-1'], ['orth.ending', 'orth.suffix-participle'], 6, 'trainer-2')],
  },
});

const NN = topicLesson({
  id: 'proofreader.orth-nn',
  title: bi('«Н» и «нн»', 'Н and нн'),
  summary: bi('Одна и две буквы «н» в прилагательных, причастиях и отглагольных прилагательных, в полной и краткой форме', 'One or two н in adjectives, participles and verbal adjectives, in the full and the short form'),
  minutes: 25,
  body: [
    `Правило об одной и двух «н» знают со школы, но корректор встречает ошибки на него в каждом номере, потому что одно и то же слово пишется по-разному в зависимости от соседей: «крашеная дверь», но «крашенная вчера дверь». Правило работает по-разному для прилагательных, образованных от существительных, и для слов, образованных от глаголов.

В прилагательных от существительных суффиксы «ан» и «ян» пишутся с одной «н»: «кожаный», «песчаный», «серебряный». Исключения — «стеклянный», «оловянный» и «деревянный». Суффиксы «енн» и «онн» пишутся с двумя «н»: «клюквенный», «утренняя», «станционный». Здесь тоже есть исключение: «ветреный» пишется с одной «н», а «безветренный» с двумя. Две «н» получаются и на стыке корня, который кончается на «н», и суффикса «н»: «длинный», «туманный», «осенний».

Причастием называют форму глагола, которая отвечает на вопрос «какой?» и обозначает признак по действию: «прочитанная рукопись». Отглагольным прилагательным называют слово от глагола, которое называет постоянный признак, не связанный с одним действием: «крашеная дверь», «варёный картофель». Полное причастие пишется с двумя «н», если у него есть приставка («прочитанная», «покрашенная»), зависимое слово («крашенная вчера дверь»), суффикс «ова» или «ева» («рисованные», «взволнованный») или если оно образовано от глагола совершенного вида, то есть от глагола, который отвечает на вопрос «что сделать?» («решённый»). Без этих признаков перед нами отглагольное прилагательное, и оно пишется с одной «н». В слове «кованый» сочетание «ова» входит в корень, а не в суффикс, поэтому оно пишется с одной «н», как и «жёваный». Отдельно запоминаются слова, которые пишутся с двумя «н» без приставки: «невиданный», «желанный», «нечаянный», «медленный», «священный».

Краткое причастие всегда пишется с одной «н»: «статьи написаны», «сроки утверждены». Краткое прилагательное сохраняет столько «н», сколько было в полной форме: «туманная история» — «история туманна». Существительные, образованные от прилагательных и причастий, сохраняют их написание: «гостиная», «приданое», «копчёности».`,
    `Everyone learns the rule of one or two *н* at school, yet a proofreader meets errors on it in every issue, because the same word is spelt differently depending on its neighbours: *крашеная дверь*, but *крашенная вчера дверь*. The rule works differently for adjectives formed from nouns and for words formed from verbs.

In adjectives from nouns the suffixes *ан* and *ян* take one *н*: *кожаный*, *песчаный*, *серебряный*. *Стеклянный*, *оловянный* and *деревянный* are the exceptions. The suffixes *енн* and *онн* take two: *клюквенный*, *утренняя*, *станционный*. This group has an exception too: *ветреный* takes one *н*, while *безветренный* takes two. A double *н* also appears where a root ending in *н* meets the suffix *н*: *длинный*, *туманный*, *осенний*.

A participle is the verb form that answers “which?” and names a quality through an action: *прочитанная рукопись*. A verbal adjective is a word from a verb that names a lasting quality not tied to one action: *крашеная дверь*, *варёный картофель*. A full participle takes two *н* if it has a prefix (*прочитанная*, *покрашенная*), a dependent word (*крашенная вчера дверь*), the suffix *ова* or *ева* (*рисованные*, *взволнованный*), or comes from a perfective verb, one that answers *что сделать?* (*решённый*). Without these signs the word is a verbal adjective and takes one *н*. In *кованый* the letters *ова* belong to the root, not to a suffix, so it takes one *н*, as does *жёваный*. A few words keep two *н* without a prefix and have to be remembered: *невиданный*, *желанный*, *нечаянный*, *медленный*, *священный*.

A short participle always takes one *н*: *статьи написаны*, *сроки утверждены*. A short adjective keeps as many *н* as its full form: *туманная история*, *история туманна*. Nouns formed from adjectives and participles keep their spelling: *гостиная*, *приданое*, *копчёности*.`,
  ],
  practice: [page(['own-orth-nn-1', 'own-orth-nn-2'], ['orth.nn'])],
});

const NE_NI = topicLesson({
  id: 'proofreader.orth-ne-ni',
  title: bi('«Не» и «ни»', 'Не and ни'),
  summary: bi('Слитное и раздельное написание «не» с разными частями речи и выбор между «не» и «ни»', 'Не written together with a word or apart from it, by part of speech, and the choice between не and ни'),
  minutes: 25,
  body: [
    `Слитное и раздельное «не» меняет смысл фразы: «неудачный заголовок» значит «плохой заголовок», а «не удачный, а провальный» противопоставляет два признака. Поэтому корректор не может решить такой случай по привычке и каждый раз смотрит на соседние слова.

Частица «не» с глаголами и деепричастиями пишется раздельно: «не согласился», «не ответил», «не дописав». Слитно пишутся слова, которые без «не» не употребляются: «ненавидеть», «недоумевая», «негодовать», а также глаголы с приставкой «недо», которая значит «меньше нужного»: «недосолить».

Частица «не» пишется слитно с существительными, прилагательными и наречиями на «-о», если слово с ней можно заменить синонимом без «не»: «неудачный» значит «провальный», «неожиданно» значит «внезапно». Раздельно «не» пишется, когда в предложении есть противопоставление с союзом «а» («не удачный, а провальный заголовок») или когда отрицание усилено словами «далеко не», «вовсе не», «отнюдь не», «ничуть не»: «далеко не простая задача».

С полными причастиями «не» пишется слитно, если у причастия нет зависимых слов («непрочитанные письма»), и раздельно, если они есть («не прочитанная никем рукопись»). С краткими причастиями «не» всегда пишется раздельно: «рукопись не прочитана».

Частица «ни» усиливает отрицание, которое уже есть в предложении: «ни один корректор не пропустит», «нисколько не сомневаюсь», «ни разу не закрывался». В придаточных предложениях со значением уступки «ни» стоит без отрицания и значит «как бы ни» или «сколько бы ни»: «сколько ни правь этот текст, лучше он не станет». В отрицательных местоимениях и наречиях под ударением пишется «не», без ударения — «ни»: «не́кого спросить», но «никого нет»; «не́где сесть», но «нигде не видно». Если между частицей и местоимением стоит предлог, все три слова пишутся раздельно: «ни у кого», «не с кем».`,
    `Writing *не* together with a word or apart from it changes the meaning: *неудачный заголовок* means a poor headline, while *не удачный, а провальный* contrasts two qualities. So a proofreader cannot settle such a case by habit and looks at the neighbouring words every time.

The particle *не* is written apart from verbs and adverbial participles: *не согласился*, *не ответил*, *не дописав*. Words that do not exist without *не* are written as one: *ненавидеть*, *недоумевая*, *негодовать*, and so are verbs with the prefix *недо-*, which means “less than needed”: *недосолить*.

With nouns, adjectives and adverbs in *-о*, *не* is written together if the whole word can be replaced by a synonym without *не*: *неудачный* means “failed”, *неожиданно* means “suddenly”. It is written apart when the sentence contrasts the word with another using the conjunction *а* (*не удачный, а провальный заголовок*) or when the negation is strengthened by *далеко не*, *вовсе не*, *отнюдь не* or *ничуть не*: *далеко не простая задача*.

With full participles *не* is written together if the participle has no dependent words (*непрочитанные письма*) and apart if it has them (*не прочитанная никем рукопись*). With short participles it is always apart: *рукопись не прочитана*.

The particle *ни* strengthens a negation already present in the sentence: *ни один корректор не пропустит*, *нисколько не сомневаюсь*, *ни разу не закрывался*. In concessive clauses *ни* stands without a negation and means “however” or “however much”: *сколько ни правь этот текст, лучше он не станет*. In negative pronouns and adverbs a stressed particle is *не* and an unstressed one *ни*: *не́кого спросить*, but *никого нет*; *не́где сесть*, but *нигде не видно*. When a preposition stands between the particle and the pronoun, all three are written apart: *ни у кого*, *не с кем*.`,
  ],
  practice: [page(['own-orth-ne-ni-1', 'own-orth-ne-ni-2'], ['orth.ne-verb', 'orth.ne-adj', 'orth.ni'])],
});

const HYPHEN = topicLesson({
  id: 'proofreader.orth-hyphen',
  title: bi('Слитно, через дефис или раздельно', 'One word, hyphenated or two words'),
  summary: bi('Наречия, неопределённые местоимения, «пол», сложные прилагательные, производные предлоги и союзы, которые путают с сочетаниями слов', 'Adverbs, indefinite pronouns, пол-, compound adjectives, derived prepositions and conjunctions that look like word pairs'),
  minutes: 30,
  body: [
    `В этом уроке собраны слова, которые автор пишет то слитно, то раздельно, то через дефис, и в одной рукописи часто встречаются все три варианта. Корректор приводит их к норме и следит, чтобы одно слово везде было написано одинаково.

Через дефис пишутся наречия с приставкой «по», которые кончаются на «-ому», «-ему», «-ски», «-цки» и «-ьи»: «по-моему», «по-прежнему», «по-английски», «по-волчьи». Наречия, образованные из предлога и прилагательного или существительного, пишутся то слитно, то раздельно, и общего правила для них нет: «допоздна», «наполовину» и «вплотную» пишутся слитно, а «на ощупь», «без устали» и «в обнимку» — раздельно. Их написание корректор сверяет со словарём.

Частицы «-то», «-либо», «-нибудь» и приставка «кое» в неопределённых местоимениях и наречиях пишутся через дефис: «кто-то», «что-нибудь», «кое-где».

Слова с «пол», которое значит «половина», пишутся через дефис, если вторая часть начинается с гласной, с буквы «л» или с прописной буквы: «пол-яблока», «пол-листа», «пол-Европы». В остальных случаях они пишутся слитно: «полстраницы», «полчаса». Если между «пол» и существительным стоит прилагательное, все слова пишутся раздельно: «пол чайной ложки».

Сложное прилагательное пишется слитно, если оно образовано из словосочетания, где одно слово подчинено другому: «железнодорожный» — от «железная дорога». Через дефис пишутся прилагательные из равноправных частей («русско-английский»), названия оттенков цвета («ярко-красная») и сторон света («северо-западный»).

Первый тренажёр проверяет дефис.`,
    `This lesson gathers words that authors write as one word, as two or with a hyphen, and one manuscript often has all three. The proofreader brings them to the norm and makes sure the same word is spelt the same way throughout.

Adverbs with the prefix *по-* that end in *-ому*, *-ему*, *-ски*, *-цки* or *-ьи* take a hyphen: *по-моему*, *по-прежнему*, *по-английски*, *по-волчьи*. Adverbs formed from a preposition and an adjective or a noun are written now as one word, now as two, and no general rule covers them: *допоздна*, *наполовину* and *вплотную* are one word, while *на ощупь*, *без устали* and *в обнимку* are two. A proofreader checks them in the dictionary.

The particles *-то*, *-либо*, *-нибудь* and the prefix *кое-* in indefinite pronouns and adverbs take a hyphen: *кто-то*, *что-нибудь*, *кое-где*.

Words with *пол-* meaning “half” take a hyphen if the second part starts with a vowel, with *л* or with a capital letter: *пол-яблока*, *пол-листа*, *пол-Европы*. Otherwise they are one word: *полстраницы*, *полчаса*. If an adjective stands between *пол* and the noun, all are written apart: *пол чайной ложки*.

A compound adjective is one word if it comes from a phrase where one word depends on the other: *железнодорожный* from *железная дорога*. A hyphen joins adjectives made of equal parts (*русско-английский*), shades of colour (*ярко-красная*) and points of the compass (*северо-западный*).

The first trainer covers the hyphen.`,
  ],
  practice: [page(['own-orth-hyphen-1', 'own-orth-hyphen-2'], ['orth.hyphen'], 5)],
  more: {
    body: [
      `Производные предлоги образованы от других слов, и их легко спутать с сочетанием предлога и существительного. «В течение» и «в продолжение» отвечают на вопрос «сколько времени?», пишутся раздельно и кончаются на «е»: «в течение недели». «Вследствие» значит «из-за» и пишется слитно; раздельно пишется сочетание «в следствии», когда речь идёт о расследовании: «в следствии по делу». «Насчёт» значит «о» и тоже пишется слитно, а «на счёт» — это сочетание предлога и существительного: «деньги пришли на счёт».

Союзы «тоже», «также» и «чтобы» пишутся слитно. Их легко спутать с сочетаниями местоимения и частицы. В предложении «я тоже так думаю» стоит союз, и фразу можно перестроить как «и я так думаю». В предложении «он сказал то же самое» стоят местоимение «то» и частица «же», после них часто идёт слово «самое». Союз «как будто», напротив, всегда пишется раздельно.

Второй тренажёр проверяет предлоги, союзы и слитное написание наречий.`,
      `Derived prepositions are formed from other words and are easy to confuse with a preposition and a noun. *В течение* and *в продолжение* answer “for how long?”, are written as two words and end in *е*: *в течение недели*. *Вследствие* means “because of” and is one word; *в следствии*, two words, is “in the investigation”: *в следствии по делу*. *Насчёт* means “about” and is one word too, while *на счёт* is a preposition and a noun, “to the account”: *деньги пришли на счёт*.

The conjunctions *тоже*, *также* and *чтобы* are one word. They are easy to confuse with a pronoun and a particle. In *я тоже так думаю* there is a conjunction, and the sentence can be rebuilt as *и я так думаю*. In *он сказал то же самое* there are the pronoun *то* and the particle *же*, often followed by *самое*. The conjunction *как будто*, on the other hand, is always two words.

The second trainer covers prepositions, conjunctions and adverbs written as one word.`,
    ],
    practice: [page(['own-orth-hyphen-2', 'own-orth-hyphen-1'], ['orth.together', 'orth.derived-prep'], 5, 'trainer-2')],
  },
});

const CAPITAL = topicLesson({
  id: 'proofreader.orth-capital',
  title: bi('Прописные буквы и сокращения', 'Capital letters and abbreviations'),
  summary: bi('Прописная буква в названиях улиц, учреждений, произведений, праздников и географических объектов, сокращения слов и аббревиатуры', 'Capitals in the names of streets, institutions, works, holidays and places, shortened words and acronyms'),
  minutes: 25,
  body: [
    `В русском языке с прописной буквы пишется меньше слов, чем в английском, и корректор чаще исправляет лишнюю прописную, чем пропущенную. Родовое слово в названии улицы, реки или города пишется со строчной: «Садовая улица», «река Ольховка». В географическом названии из нескольких слов с прописной пишутся все слова, кроме родовых и служебных: «Северный Ледовитый океан».

В названии учреждения или организации с прописной пишется первое слово и входящие в название имена собственные: «Министерство образования», «Институт русского языка имени А. С. Пушкина». Название произведения, газеты или журнала берут в кавычки и пишут с прописной первое слово: «Война и мир», «Городские вести». В названии праздника с прописной пишется первое слово: «День знаний», «Новый год». Названия месяцев и дней недели пишутся со строчной: «первого сентября», «в понедельник». Должности и звания пишутся со строчной: «мэр», «главный редактор», «директор библиотеки». Исключение составляют официальные тексты: в указах, законах и протоколах высшие государственные должности пишут с прописной.

Сокращают слово по согласной перед гласной и ставят после сокращения точку: «тыс.», «г.», «экз.». В сокращениях из нескольких слов точки ставятся после каждого, а между ними стоит пробел: «т. е.», «и т. д.», «т. к.». Единицы измерения и слова «млн» и «млрд» пишутся без точки: «12 кг», «5 млн». В наборе пробел внутри сокращения и пробел между числом и сокращением делают неразрывными, чтобы строка не разорвала их; об этом подробно рассказывает урок о неразрывном пробеле в шестом модуле.

Аббревиатуры из начальных букв пишутся прописными, читаются ли они по названиям букв, как «МГУ», или по звукам, как одно слово: «ООН», «СМИ». Немногие такие слова по традиции стали обычными словами и пишутся строчными: «вуз», «дот», «дзот». Написание «ВУЗ» словарь не допускает, а у слова «загс» допустимы оба написания. Поскольку у общего правила здесь много исключений, корректор сверяет каждую аббревиатуру со словарём.`,
    `Russian capitalises fewer words than English, so a proofreader more often removes an extra capital than adds a missing one. The generic word in the name of a street, a river or a town is lowercase: *Садовая улица*, *река Ольховка*. In a place name of several words every word except generic and function words is capitalised: *Северный Ледовитый океан*.

In the name of an institution or an organisation only the first word and any proper names in it are capitalised: *Министерство образования*, *Институт русского языка имени А. С. Пушкина*. The title of a work, a newspaper or a magazine is set in quotation marks with a capital on its first word: *«Война и мир»*, *«Городские вести»*. In the name of a holiday only the first word is capitalised: *День знаний*, *Новый год*. Months and days of the week are lowercase: *первого сентября*, *в понедельник*. Titles and positions are lowercase too: *мэр*, *главный редактор*, *директор библиотеки*. Official texts are the exception: decrees, laws and minutes capitalise the highest offices of state.

A word is shortened at a consonant before a vowel, and the abbreviation ends in a full stop: *тыс.*, *г.*, *экз.* An abbreviation of several words takes a full stop after each and a space between them: *т. е.*, *и т. д.*, *т. к.* Units of measurement and the words *млн* and *млрд* take no full stop: *12 кг*, *5 млн*. Typesetting makes the space inside an abbreviation, and the space between a number and its abbreviation, non-breaking, so that a line break never separates them; the lesson on non-breaking spaces in module 6 covers it in detail.

Abbreviations made of initial letters are set in capitals, whether they are read letter by letter, like *МГУ*, or as a word: *ООН*, *СМИ*. A few such words have become ordinary words by tradition and are lowercase: *вуз*, *дот*, *дзот*. The dictionary does not allow *ВУЗ*, while *загс* may be written either way. Because the general rule has many exceptions, a proofreader checks every acronym in the dictionary.`,
  ],
  practice: [page(['own-orth-capital-1', 'own-orth-capital-2'], ['orth.capital', 'orth.abbr'])],
});

const NAMES = topicLesson({
  id: 'proofreader.orth-names',
  title: bi('Имена, числа и буква «ё»', 'Names, numbers and the letter ё'),
  summary: bi('Иноязычные имена и фамилии, наращения у порядковых чисел, римские цифры и буква «ё», без которой слово читается неверно', 'Foreign names, case endings after ordinal numbers, Roman numerals and the letter ё where its absence misleads the reader'),
  minutes: 25,
  body: [
    `Имена, числа и буква «ё» — места, где ошибку замечает каждый читатель: неверную фамилию писателя, «1990-ых» на обложке или «все» вместо «всё», из-за которого фразу приходится перечитывать.

Иноязычные имена и фамилии корректор сверяет со словарём имён или с энциклопедией, потому что их передача на русский язык закреплена традицией: «Хемингуэй», а не «Хэмингуэй». Двойные имена пишутся через дефис: «Жан-Жак Руссо». Первая часть двойного французского имени не склоняется: «книги Жан-Жака Руссо». Служебные слова в западноевропейских фамилиях («ван», «да», «де», «фон») пишутся со строчной и раздельно: «Леонардо да Винчи», «Людвиг ван Бетховен». У этого правила есть исключения, закреплённые традицией: «Ван Гог», «Эль Греко», «Дос Пассос». Восточные части имён со значением «сын» пишутся иначе, обычно со строчной через дефис: «Турсун-заде», «Мамед-оглы».

У порядкового числительного, записанного арабскими цифрами, через дефис ставят наращение, то есть последнюю букву или две последние буквы окончания. Одна буква ставится, если перед последней буквой окончания стоит гласная: «2-й этаж» («второй»), «5-я полоса» («пятая»). Две буквы ставятся, если перед последней буквой стоит согласная: «5-го числа», «10-му автору». В обозначении десятилетий наращение состоит из одной буквы: «в 1990-х годах», а не «1990-ых». Количественные числительные наращения не получают: пишут «пяти лет» словами или «5 лет» цифрами, но не «5-ти лет». Века и тома обозначают римскими цифрами без наращения: «XIX век», «в XIX веке», «II том».

Буква «ё» в обычных текстах ставится выборочно. Справочник «Правила русской орфографии и пунктуации» 2006 года рекомендует ставить её там, где без неё слово можно прочитать неверно: «всё готово» и «все довольны», «мы узнаём» и «мы узнаем», «совершённый подвиг» и «совершенный рисунок», а также в фамилиях и географических названиях. Обязательна «ё» во всём тексте в книгах для детей младшего возраста, в учебниках для младших школьников и для иностранцев, изучающих русский язык, и в текстах с проставленными ударениями. Если издание решило ставить «ё» последовательно, корректор проверяет, что она стоит во всех словах, где нужна. В этом курсе «ё» ставится везде, поэтому тренажёр считает слово без неё ошибкой.`,
    `Names, numbers and the letter *ё* are where every reader notices an error: a misspelt name of a writer, *1990-ых* on a cover, or *все* for *всё*, which makes the reader go back over the sentence.

Foreign names are checked against a dictionary of names or an encyclopedia, because their rendering in Russian is fixed by tradition: *Хемингуэй*, not *Хэмингуэй*. Double first names take a hyphen: *Жан-Жак Руссо*. The first part of a double French name does not decline: *книги Жан-Жака Руссо*. The particles of Western European surnames (*ван*, *да*, *де*, *фон*) are lowercase and written apart: *Леонардо да Винчи*, *Людвиг ван Бетховен*. Tradition makes some exceptions: *Ван Гог*, *Эль Греко*, *Дос Пассос*. Eastern name parts meaning “son of” follow another pattern, usually lowercase after a hyphen: *Турсун-заде*, *Мамед-оглы*.

An ordinal number in Arabic figures takes a short case ending after a hyphen: the last letter or the last two letters of the word’s ending. One letter is used when a vowel precedes the last letter of the ending: *2-й этаж* (*второй*), *5-я полоса* (*пятая*). Two letters are used when a consonant precedes it: *5-го числа*, *10-му автору*. Decades take one letter: *в 1990-х годах*, not *1990-ых*. Cardinal numbers take no ending: *пяти лет* in words or *5 лет* in figures, never *5-ти лет*. Centuries and volumes are given in Roman numerals with no ending: *XIX век*, *в XIX веке*, *II том*.

In ordinary texts the letter *ё* is used selectively. The 2006 reference *Rules of Russian spelling and punctuation* recommends it where its absence would mislead the reader: *всё готово* (“everything is ready”) and *все довольны* (“everyone is pleased”), *мы узнаём* (“we learn”) and *мы узнаем* (“we will learn”), *совершённый подвиг* (“an accomplished feat”) and *совершенный рисунок* (“a perfect drawing”), and also in surnames and place names. It is mandatory throughout in books for young children, in textbooks for younger pupils and for foreigners learning Russian, and in texts with stress marks. If an edition chooses to print *ё* throughout, the proofreader checks that it appears in every word that needs it. This course prints *ё* everywhere, so the trainer counts a word without it as an error.`,
  ],
  practice: [page(['own-orth-names-1', 'own-orth-names-2'], ['orth.name', 'orth.number', 'orth.yo'])],
});

const ORTH_RULES = ['orth.'];

const practice: Lesson = {
  id: 'proofreader.orth-practice',
  block: 'proofreader',
  title: bi('Практикум по орфографии', 'Spelling practice'),
  summary: bi('Две новостные заметки с ошибками на правила модуля: одну нужно вычитать, другую вычитать на время', 'Two news stories with errors covering the rules of the module: one to proofread, one on time'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources: SOURCES,
  sections: [
    // Two stories the lessons have not shown: the timed page must not repeat a text the learner has seen corrected.
    trainer('proofread', 'proof.page', bi('вычитка заметки', 'proofreading a news story'), { text: 'own-orth-practice-1', rules: ORTH_RULES, count: 12, mix: { orth: 1 } }),
    trainer('timed', 'proof.page', bi('страница на время', 'the timed page'), { timed: 300, text: 'own-orth-practice-2', rules: ORTH_RULES, count: 10, mix: { orth: 1 } }, 'exit'),
  ],
};

export const ORTH_LESSONS: Lesson[] = [ROOTS, SUFFIXES, NN, NE_NI, HYPHEN, CAPITAL, NAMES, practice];
