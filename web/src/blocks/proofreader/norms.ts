// Module 2 «Нормы и справочники»: what a language norm is and how it is
// recorded, which reference answers which question, and the lexical and
// grammatical norms a proofreader corrects most often (paronyms, pleonasms,
// collocation, word forms, numerals, government). The last two lessons have a
// proofreading page whose errors come from the gram.* rule codes; the module
// ends with a check made of questions, which an experienced proofreader passes
// instead of the lessons.

import { bi } from '../../core/i18n';
import type { QuizItem, Section } from '../../core/types';
import { match, mcqMaker, moduleCheck, proofTask, quizSection, topicLesson, trainer } from './common';

const mcq = mcqMaker();

const WHAT = topicLesson({
  id: 'proofreader.norm-what',
  title: bi('Что такое норма', 'What a norm is'),
  summary: bi('Литературная норма, её варианты и пометы в словарях, кодификация, официальные правила 1956 года и академический справочник 2006 года', 'The literary norm, its variants and the labels in dictionaries, codification, the official rules of 1956 and the academic reference of 2006'),
  minutes: 12,
  body: [
    `Корректор исправляет не то, что ему не нравится, а то, что нарушает норму. Поэтому ему нужно понимать, что такое норма, откуда она берётся и где она записана. Тогда в споре с автором он может показать правило или словарную статью, а не ссылаться на собственный вкус.

Литературная норма — это принятые в обществе правила употребления слов, форм и конструкций в литературном языке, то есть в языке книг, газет, документов и публичной речи. Норма складывается в речи образованных людей и меняется медленно: в письменной речи слово «кофе» остаётся словом мужского рода, а средний род, давно обычный в разговорной речи, словари сначала отмечали как просторечный, а теперь допускают как разговорный. Норму не придумывает один человек: она складывается в речи, а лингвисты её описывают и закрепляют.

Закрепление нормы в словарях, грамматиках и сводах правил называют кодификацией. Для корректора это главное: правильным он считает то, что записано в авторитетном словаре или своде правил, а не то, что часто встречается в интернете. Частое написание может оказаться ошибкой, которую повторяют многие.

Норма не всегда предлагает единственный вариант. Иногда два варианта равноправны: «галоша» и «калоша», «творог» с ударением на первом и на втором слоге. Иногда один вариант основной, а другой допустим, и словарь отмечает это пометами: «доп.» значит «допустимо», «не рек.» — «не рекомендуется», «неправ.» — «неправильно». Если норма разрешает два варианта, издание выбирает один и записывает его в список решений, а корректор следит, чтобы в тексте был только он.

Правила русского правописания записаны в двух сводах. «Правила русской орфографии и пунктуации» 1956 года — официальный свод, утверждённый государственными органами; он короткий и многих современных случаев не описывает. «Правила русской орфографии и пунктуации. Полный академический справочник» под редакцией В. В. Лопатина, вышедший в 2006 году, подробнее и описывает современную практику; официально его не утверждали, но редакторы и корректоры опираются прежде всего на него. Если два свода расходятся, корректор следует решению своего издания, а при его отсутствии — справочнику Лопатина.

В английском языке всё устроено иначе: академии, которая кодифицирует норму, нет, и роль свода правил играют словари (Merriam-Webster, Oxford) и руководства по стилю издательств и редакций, например «Чикагское руководство по стилю» (The Chicago Manual of Style). Поэтому английский корректор чаще ссылается на руководство своего издания, а русский — на словарь и свод правил.

В конце урока несколько вопросов о норме и вариантах. Следующий урок рассказывает, в каком справочнике искать ответ на каждый вопрос.`,
    `A proofreader corrects not what they dislike but what breaks the norm. So they need to understand what a norm is, where it comes from and where it is written down. Then, in a dispute with an author, they can point to a rule or a dictionary entry rather than to their own taste.

The literary norm is the set of rules, accepted in a society, for using words, forms and constructions in the literary language, that is, the language of books, newspapers, documents and public speech. The norm grows out of the speech of educated people and changes slowly: in writing the Russian word *кофе* (“coffee”) stays masculine, while the neuter, long common in speech, was first labelled substandard and is now allowed as colloquial. No single person invents the norm: it grows in speech, and linguists describe and record it.

Recording the norm in dictionaries, grammars and rulebooks is called codification. For a proofreader this is what matters most: they treat as correct what an authoritative dictionary or rulebook records, not what turns up often on the internet. A frequent spelling may be an error that many people repeat.

The norm does not always offer one variant. Sometimes two variants are equally correct: *галоша* and *калоша* (“galosh”), *творог* (“cottage cheese”) stressed on the first or the second syllable. Sometimes one variant is the main one and the other is acceptable, and the dictionary marks this with labels: «доп.» means “acceptable”, «не рек.» “not recommended”, «неправ.» “wrong”. When the norm allows two variants, the publication chooses one and records it in its list of decisions, and the proofreader makes sure the text uses only that one.

The rules of Russian spelling and punctuation are set out in two rulebooks. *Правила русской орфографии и пунктуации* (“Rules of Russian Spelling and Punctuation”) of 1956 is the official rulebook, approved by state authorities; it is short and does not cover many modern cases. *Правила русской орфографии и пунктуации. Полный академический справочник* (“The Complete Academic Reference”), edited by V. V. Lopatin and published in 2006, is more detailed and describes current practice; it was never officially approved, but editors and proofreaders rely on it above all. When the two rulebooks differ, the proofreader follows the decision of their publication or, if there is none, Lopatin’s reference.

English works differently: there is no academy that codifies the norm, and dictionaries (Merriam-Webster, Oxford) and the style manuals of publishers and newsrooms, such as The Chicago Manual of Style, play the part of the rulebook. This is why an English-language proofreader more often cites their house manual, and a Russian one cites a dictionary and the rulebook.

The lesson ends with a few questions about the norm and its variants. The next lesson shows which reference book answers which question.`,
  ],
  practice: [
    quizSection('norm', bi('Норма и варианты', 'The norm and its variants'), [
      mcq('norm.what.frequent', ['В интернете написание «в течении недели» встречается часто. Можно ли оставить его в тексте?', 'The spelling «в течении недели» is common on the internet. Can it stay in a text?'], ['Нет, норму определяет словарь', 'No: the dictionary decides the norm'], [
        [['Да: раз пишут многие, это уже норма', 'Yes: if many people write it, it is already the norm'], ['Частое написание может оказаться ошибкой, которую повторяют многие. Норму определяет кодификация.', 'A frequent spelling may be an error that many repeat. Codification decides the norm.']],
        [['Да, если автор настаивает', 'Yes, if the author insists'], ['Орфографическая ошибка не становится вариантом нормы от настойчивости автора.', 'A spelling error does not become a variant of the norm because the author insists.']],
      ], ['Производный предлог «в течение» пишется с «е» на конце; это записано в словарях и своде правил.', 'The derived preposition «в течение» ends in «е»; dictionaries and the code of rules record this.']),
      mcq('norm.what.dop', ['В словаре у варианта стоит помета «доп.». Что это значит для корректора?', 'A dictionary labels a variant «доп.». What does that mean for a proofreader?'], ['Вариант допустим, но основным считается другой', 'Acceptable, but not the main variant'], [
        [['Вариант неправильный, его нужно исправить', 'The variant is wrong and must be corrected'], ['Неправильный вариант отмечают пометой «неправ.».', 'A wrong variant carries the label «неправ.».']],
        [['Вариант устарел и встречается только в старых книгах', 'The variant is outdated and found only in old books'], ['Для устаревших слов в словарях есть помета «устар.».', 'Dictionaries mark outdated words «устар.».']],
      ], ['«Доп.» — допустимый вариант. Корректор его не исправляет, если издание не выбрало основной вариант в своём списке решений.', '«Доп.» marks an acceptable variant. A proofreader leaves it unless the publication has chosen the main variant in its list.']),
      mcq('norm.what.codes', ['Свод правил 1956 года и справочник под редакцией Лопатина решают случай по-разному. Чему следует корректор?', 'The 1956 rules and Lopatin’s reference settle a case differently. What does the proofreader follow?'], ['Решению своего издания, а если его нет — справочнику Лопатина', 'Their publication’s decision, or else Lopatin’s reference'], [
        [['Только своду 1956 года, потому что только он официально утверждён', 'Only the 1956 rules, because only they were officially approved'], ['Свод 1956 года многих современных случаев не описывает, поэтому редакции опираются на более подробный справочник.', 'The 1956 rules do not cover many modern cases, so publications rely on the more detailed reference.']],
        [['Тому варианту, который нравится автору', 'Whichever the author likes'], ['Решение о варианте принимает издание, а не автор отдельного текста.', 'The publication decides on the variant, not the author of one text.']],
      ], ['Где своды расходятся, решение записывают в список решений издания, чтобы весь текст был единообразным.', 'Where the rulebooks differ, the decision goes into the publication’s list so that the whole text is consistent.']),
    ]),
  ],
});

const BOOKS = topicLesson({
  id: 'proofreader.norm-books',
  title: bi('Справочники корректора', 'A proofreader’s reference books'),
  summary: bi('Орфографический словарь и «Академос», справочник Лопатина, Розенталь, Мильчин, грамматический словарь Зализняка, словари трудностей и ударений: какой вопрос в каком справочнике решать', 'The spelling dictionary and Academos, Lopatin’s reference, Rosenthal, Milchin, Zaliznyak’s grammatical dictionary, dictionaries of difficulties and of stress: which question goes to which reference'),
  minutes: 20,
  body: [
    `У корректора нет времени перечитывать справочники целиком, поэтому он должен знать, в каком из них искать ответ на свой вопрос. Если вы знаете, какой справочник отвечает на какой вопрос, спорное место решается за минуту, а не за полчаса.

На вопрос, как пишется слово (слитно, раздельно или через дефис, с одной или двумя «н», с прописной или строчной буквы), отвечает орфографический словарь. Самый полный и регулярно обновляемый — «Русский орфографический словарь» Института русского языка; его электронная версия, «Академос», доступна бесплатно на сайте orfo.ruslang.ru. Если слова в словаре нет, корректор ищет правило в «Полном академическом справочнике» под редакцией Лопатина: он устроен по параграфам, и в каждом есть примеры и исключения.

На вопрос, где нужен знак препинания, тоже отвечает справочник Лопатина, но многие корректоры начинают со «Справочника по правописанию и стилистике» Д. Э. Розенталя. Он написан простым языком, в нём много примеров из газет и книг, а кроме правил правописания в нём есть раздел о стилистике. Его раздел о пунктуации опубликован на справочном портале «Грамота.ру» (gramota.ru).

На вопрос, как оформить текст в издании (сокращения, числа и единицы, списки, таблицы, сноски, библиографические ссылки, заголовки), отвечает «Справочник издателя и автора» А. Э. Мильчина и Л. К. Чельцовой. Это главная книга о том, что в первом модуле называлось правилами оформления: она посвящена не языку, а тому, как текст выглядит на странице.

На вопрос, как образуется форма слова (родительный падеж множественного числа, как в словах «носков» и «чулок», род существительного), отвечает «Грамматический словарь русского языка» А. А. Зализняка: в нём для каждого слова указано, как оно склоняется или спрягается. Где ставить ударение, подскажут орфоэпические словари и словари ударений. А на вопросы о том, какое из похожих слов выбрать и сочетаются ли два слова, отвечают словари трудностей, например «Словарь трудностей русского языка» Д. Э. Розенталя и М. А. Теленковой, и словари паронимов.

Когда случай спорный и справочники ответа не дают, корректор открывает список решений своего издания. Если решения нет, он спрашивает редактора, а принятое решение дописывает в список, чтобы в следующий раз ответ был под рукой.

В английском языке на похожие вопросы отвечают словарь, который выбрало издание (часто Merriam-Webster), и руководство по стилю, например «Чикагское руководство по стилю». В «Чикагском руководстве» есть разделы о пунктуации, о прописных буквах, о числах, о цитатах и о библиографии, то есть оно соединяет то, что в русской традиции разделено между Лопатиным, Розенталем и Мильчиным.

В упражнениях сопоставьте вопросы со справочниками, которые на них отвечают, а затем найдите несколько слов в «Академосе»: так вы привыкнете проверять написание за минуту.`,
    `A proofreader has no time to reread reference books from cover to cover, so they must know where to look for the answer to their question. If you know which reference book answers which question, a disputed place takes a minute to settle instead of half an hour.

The spelling dictionary answers how a word is spelt: as one word, as two or with a hyphen, with one *н* or two, with a capital or a lowercase letter. The fullest one, updated regularly, is *Русский орфографический словарь* (“The Russian Spelling Dictionary”) of the Institute of the Russian Language; its electronic version, Academos (*Академос*), is free at orfo.ruslang.ru. If a word is not in the dictionary, the proofreader looks for the rule in Lopatin’s *Complete Academic Reference*: it is arranged in numbered sections, and each has examples and exceptions.

Lopatin’s reference also says where a punctuation mark belongs, but many proofreaders start with D. E. Rosenthal’s *Справочник по правописанию и стилистике* (“A Handbook of Spelling and Style”). It is written in plain language, it has many examples from newspapers and books, and besides the spelling rules it has a section on style. Its punctuation section is published on the reference portal Gramota.ru.

How to format a text in a publication (abbreviations, numbers and units, lists, tables, footnotes, bibliographic references, headings) is the subject of *Справочник издателя и автора* (“The Publisher’s and Author’s Handbook”) by A. E. Milchin and L. K. Cheltsova. It is the main book on what the first module called the formatting rules: it is not about the language but about how a text looks on the page.

A. A. Zaliznyak’s *Грамматический словарь русского языка* (“Grammatical Dictionary of Russian”) shows how a word form is built (the genitive plural, as in *носков* “of socks” and *чулок* “of stockings”, or the gender of a noun): it gives the declension or conjugation of every word. Pronunciation and stress dictionaries show where the stress falls. Dictionaries of difficulties, such as *Словарь трудностей русского языка* (“A Dictionary of Difficulties of Russian”) by D. E. Rosenthal and M. A. Telenkova, and dictionaries of paronyms tell you which of two similar words to choose and whether two words go together.

When a case is disputed and the reference books give no answer, the proofreader opens the publication’s list of decisions. If there is no decision, they ask the editor and add the decision to the list, so that next time the answer is at hand.

In English, the dictionary the publication has chosen (often Merriam-Webster) and a style manual such as The Chicago Manual of Style answer similar questions. The Chicago Manual has chapters on punctuation, capitals, numbers, quotations and references, so it combines what the Russian tradition splits between Lopatin, Rosenthal and Milchin.

In the exercises, match the questions to the reference books that answer them, and then look up a few words in Academos: this is how you learn to check a spelling in a minute.`,
  ],
  practice: [
    quizSection('books', bi('Где искать', 'Where to look'), [
      match('norm.books.where', ['Где искать ответ на каждый вопрос?', 'Where do you look for the answer to each question?'], [
        [['Пишется ли «пол-листа» через дефис', 'Whether «пол-листа» (“half a sheet”) takes a hyphen'], ['Орфографический словарь («Академос»)', 'The spelling dictionary (Academos)'], ['Написание отдельного слова проверяют по орфографическому словарю.', 'The spelling of a single word is checked in the spelling dictionary.']],
        [['Как оформить сноски и список литературы в книге', 'How to set footnotes and the bibliography in a book'], ['Мильчин и Чельцова, «Справочник издателя и автора»', 'Milchin and Cheltsova, The Publisher’s and Author’s Handbook'], ['Оформление издания — предмет справочника Мильчина.', 'Formatting a publication is the subject of Milchin’s handbook.']],
        [['Какой родительный падеж множественного числа у слова «чулки»', 'The genitive plural of чулки'], ['Грамматический словарь Зализняка', 'Zaliznyak’s grammatical dictionary'], ['Формы слова указаны в грамматическом словаре.', 'Word forms are given in the grammatical dictionary.']],
        [['Нужна ли запятая перед «как» в сравнительном обороте', 'Whether a comma goes before как in a comparison'], ['Розенталь или справочник Лопатина', 'Rosenthal or Lopatin’s reference'], ['Пунктуационные правила с примерами — в справочниках Розенталя и Лопатина.', 'Punctuation rules with examples are in Rosenthal’s and Lopatin’s references.']],
        [['Чем «эффектный» отличается от «эффективного»', 'How эффектный (“striking”) differs from эффективный'], ['Словарь трудностей или словарь паронимов', 'A dictionary of difficulties or of paronyms'], ['Выбор между похожими словами объясняют словари трудностей и паронимов.', 'Dictionaries of difficulties and of paronyms explain the choice between similar words.']],
      ], ['У каждого вопроса свой справочник; если ответа нет ни в одном, решение принимает издание.', 'Each question has its own reference book; if none has the answer, the publication decides.']),
      mcq('norm.books.none', ['Ни словарь, ни справочники не решают спорный случай. Что делает корректор?', 'Neither the dictionary nor the reference books settle a disputed case. What does the proofreader do?'], ['Смотрит список решений издания или спрашивает редактора', 'Checks the house list or asks the editor'], [
        [['Пишет так, как чаще всего пишут в интернете и в соцсетях', 'Writes whatever turns up most often on the internet'], ['Поисковик показывает частоту, а не норму.', 'A search engine shows frequency, not the norm.']],
        [['Каждый раз решает заново', 'Decides afresh each time'], ['Так в одном тексте появится разнобой.', 'That would make one text inconsistent.']],
      ], ['Решение по спорному случаю принимают один раз и записывают.', 'A disputed case is settled once and written down.']),
    ]),
    { id: 'academos-task', kind: 'text', step: 'try', body: bi('Откройте «Академос» на сайте orfo.ruslang.ru в соседней вкладке, введите каждое слово в строку поиска и выберите написание, которое даёт словарь.', 'Open Academos at orfo.ruslang.ru in another tab, type each word into the search box and choose the spelling the dictionary gives.') } as Section,
    quizSection('academos', bi('Поиск в «Академосе»', 'Looking words up in Academos'), [
      mcq('norm.books.half-lemon', ['Как написать «половина лимона» коротко, с частью «пол»?', 'How is “half a lemon” written in short, with пол?'], ['пол-лимона', 'пол-лимона'], [
        [['поллимона', 'поллимона'], ['Слитное написание здесь ошибочно: оно было бы верным перед согласной, кроме «л», как в «полкило».', 'Writing it as one word is wrong here: that is right before a consonant other than л, as in полкило.']],
        [['пол лимона', 'пол лимона'], ['Раздельно «пол» пишется только тогда, когда между ним и словом стоит определение: «пол чайной ложки».', 'Пол is written separately only when a modifier stands between it and the noun: пол чайной ложки.']],
      ], ['«Пол-» пишется через дефис перед гласной, перед «л» и перед прописной буквой: «пол-лимона», «пол-яблока», «пол-Европы».', 'Пол- takes a hyphen before a vowel, before л and before a capital letter: пол-лимона, пол-яблока, пол-Европы.']),
      mcq('norm.books.half-kilo', ['Как написать «половина килограмма» коротко, с частью «пол»?', 'How is “half a kilo” written in short, with пол?'], ['полкило', 'полкило'], [
        [['пол-кило', 'пол-кило'], ['Перед согласной, кроме «л», «пол-» пишется слитно.', 'Before a consonant other than л, пол- is written together.']],
        [['пол кило', 'пол кило'], ['Между «пол» и словом нет определения, поэтому пишут слитно.', 'There is no modifier between пол and the noun, so it is written as one word.']],
      ], ['Перед согласной, кроме «л», «пол-» пишется слитно: «полкило», «полчаса».', 'Before a consonant other than л, пол- is written together: полкило, полчаса.']),
      mcq('norm.books.lunch', ['Как пишется название обеда со скидкой в будни, «бизнес» + «ланч»?', 'How is “business lunch” (бизнес + ланч) written?'], ['бизнес-ланч', 'бизнес-ланч'], [
        [['бизнес ланч', 'бизнес ланч'], ['Раздельно это сочетание не пишут: словарь даёт одно слово через дефис.', 'This is not written as two words: the dictionary gives one hyphenated word.']],
        [['бизнесланч', 'бизнесланч'], ['Есть слова, где «бизнес» пишется слитно («бизнесмен»), но «бизнес-ланч» словарь даёт через дефис.', 'Some words write бизнес together (бизнесмен), but the dictionary gives бизнес-ланч with a hyphen.']],
      ], ['«Бизнес-ланч», как «бизнес-план» и «бизнес-центр»: если не уверены в написании, проверьте слово по словарю.', 'бизнес-ланч, like бизнес-план and бизнес-центр: a word you are unsure of is checked in the dictionary.']),
    ]),
  ],
});

const LEXICAL = topicLesson({
  id: 'proofreader.norm-lexical',
  title: bi('Лексические нормы', 'Lexical norms'),
  summary: bi('Паронимы, плеоназмы и лексическая сочетаемость: ошибки, которые проверка орфографии не находит', 'Paronyms, pleonasms and collocation: errors a spell checker does not find'),
  minutes: 20,
  body: [
    `Лексические ошибки опасны тем, что каждое слово в них написано правильно. Программа проверки орфографии их не подчёркивает, и найти их может только человек, который понимает смысл фразы. Корректор исправляет такие ошибки, если исправление очевидно, и задаёт вопрос, если для исправления нужно переписать фразу.

Паронимы — это однокоренные слова, которые похожи по звучанию, но различаются значением. «Надеть» значит натянуть или накинуть что-то на себя или на кого-то («надеть пальто»), а «одеть» — облачить кого-то в одежду («одеть ребёнка»). «Предоставить» значит дать в пользование («предоставить скидку»), а «представить» — показать или познакомить («представить доклад», «представить гостя»). «Эффективный» значит «дающий результат», а «эффектный» — «производящий впечатление». «Абонемент» — это право пользоваться чем-то в течение определённого срока («абонемент в бассейн»), а «абонент» — тот, кто этим правом пользуется («абонент телефонной сети»). Человека, которого отправили в командировку, в письменном тексте называют «командированным», а «командировочный» значит «относящийся к командировке» («командировочные расходы»); о человеке так говорят только в разговорной речи. Если сомневаетесь, откройте словарь паронимов или толковый словарь.

Плеоназм — это лишнее слово, которое повторяет смысл соседнего: «свободная вакансия» (вакансия и есть свободная должность), «памятный сувенир» (сувенир и есть подарок на память), «в октябре месяце», «коллега по работе», «главная суть», «заранее предупредить», «впервые дебютировать». Корректор удаляет лишнее слово, если от этого не меняется смысл. Похожая ошибка, тавтология, — повтор однокоренных слов рядом: «спросить вопрос», «следует проследить». Её обычно исправляет редактор, а корректор отмечает её на поле и задаёт вопрос, если исправление требует перестроить фразу.

Лексическая сочетаемость — это свойство слов соединяться только с определёнными словами. Говорят «играть роль» и «иметь значение», но не «играть значение»; «оказать влияние» и «произвести впечатление», но не «произвести влияние»; «уделять внимание чему-то», но «обращать внимание на что-то»; «расширить кругозор», но не «повысить кругозор». Такие ошибки чаще всего возникают, когда автор смешивает два устойчивых сочетания, поэтому, исправляя, корректор восстанавливает одно из них.

В тренажёре перед вами страница гостиницы и приглашение на конференцию. Генератор вносит только лексические ошибки: паронимы, плеоназмы и неверную сочетаемость. Чтобы исправить плеоназм, удалите лишнее слово.`,
    `Lexical errors are dangerous because every word in them is spelt correctly. A spell checker does not underline them, and only a person who understands the meaning of the phrase can find them. A proofreader corrects such errors when the correction is obvious and raises a query when correcting would mean rewriting the phrase.

Paronyms are words with a common root that sound alike but differ in meaning. *Надеть* means to put something on oneself or on someone (*надеть пальто*, “to put on a coat”), while *одеть* means to dress someone (*одеть ребёнка*, “to dress a child”). *Предоставить* means to give for use (*предоставить скидку*, “to give a discount”), while *представить* means to present or to introduce (*представить доклад*, “to present a paper”; *представить гостя*, “to introduce a guest”). *Эффективный* means “effective”, while *эффектный* means “striking”. *Абонемент* is a right to use something for a period (*абонемент в бассейн*, “a pool pass”), while *абонент* is whoever uses that right (*абонент телефонной сети*, “a telephone subscriber”). In writing, a person sent on a business trip is *командированный*, while *командировочный* means “relating to the trip” (*командировочные расходы*, “travel expenses”); only colloquial speech uses it for the person. When in doubt, open a dictionary of paronyms or an explanatory dictionary.

A pleonasm is a superfluous word that repeats the meaning of its neighbour: *свободная вакансия* (“a free vacancy”; a vacancy is a free post), *памятный сувенир* (“a memorable souvenir”; a souvenir is a keepsake), *в октябре месяце* (“in the month of October”), *коллега по работе* (“a colleague from work”), *главная суть* (“the main essence”), *заранее предупредить* (“to warn in advance”; to warn already means in advance), *впервые дебютировать* (“to debut for the first time”). The proofreader deletes the superfluous word when that does not change the meaning. A similar error, tautology, repeats words with the same root side by side: *спросить вопрос* (“to ask a question”, literally “to ask an asking”), *следует проследить* (“one should see to it”, where both words share the root *след-*). The editor usually fixes it, and the proofreader queries it when fixing it would mean rebuilding the sentence.

Collocation is the way words combine only with certain other words. Russian says *играть роль* (“to play a role”) and *иметь значение* (“to have importance”), but not *играть значение*; *оказать влияние* (“to exert influence”) and *произвести впечатление* (“to make an impression”), but not *произвести влияние*; *уделять внимание чему-то* (“to give attention to something”), but *обращать внимание на что-то* (“to turn attention to something”); *расширить кругозор* (“to broaden one’s horizons”), but not *повысить кругозор* (“to raise one’s horizons”). Such errors usually appear when an author blends two set phrases, so in correcting them the proofreader restores one of the two.

The trainer shows a hotel page and an invitation to a conference. The generator plants lexical errors only: paronyms, pleonasms and wrong collocations. To correct a pleonasm, delete the superfluous word.`,
  ],
  practice: [
    quizSection('lexical', bi('Паронимы, плеоназмы, сочетаемость', 'Paronyms, pleonasms, collocation'), [
      mcq('norm.lex.paronym', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Гостиница предоставляет скидку гостям', 'Гостиница предоставляет скидку гостям'], [
        [['Гостиница представляет скидку гостям', 'Гостиница представляет скидку гостям'], ['«Представить» значит показать или познакомить, а скидку предоставляют.', 'Представить means to present or introduce; a discount is given: предоставить скидку.']],
        [['Гостиница предоставляет скидку абонементам', 'Гостиница предоставляет скидку абонементам'], ['Скидку дают людям, то есть абонентам или гостям, а абонемент — это право пользоваться услугой.', 'A discount goes to people, абоненты or guests; an абонемент is the right to use a service.']],
      ], ['«Гостиница предоставляет скидку гостям». Паронимы различаются значением, хотя звучат похоже.', '«Гостиница предоставляет скидку гостям» (“The hotel gives its guests a discount”). Paronyms differ in meaning although they sound alike.']),
      mcq('norm.lex.pleonasm', ['В каком сочетании нет плеоназма?', 'Which phrase has no pleonasm?'], ['вакансия курьера', 'вакансия курьера'], [
        [['свободная вакансия', 'свободная вакансия'], ['Вакансия — это и есть свободная должность.', 'A vacancy already is a free post.']],
        [['памятный сувенир', 'памятный сувенир'], ['Сувенир — это и есть подарок на память.', 'A souvenir already is a keepsake.']],
      ], ['«Вакансия курьера» — без плеоназма. Плеоназм повторяет смысл соседнего слова; лишнее слово удаляют.', '«Вакансия курьера» (“a vacancy for a courier”) has no pleonasm. A pleonasm repeats the meaning of a neighbouring word; the superfluous word goes.']),
      mcq('norm.lex.collocation', ['Как исправить фразу «Отзывы гостей играют для нас большое значение»?', 'How do you correct «Отзывы гостей играют для нас большое значение»?'], ['«имеют для нас большое значение»', '«имеют для нас большое значение»'], [
        [['«играют для нас большую значимость»', '«играют для нас большую значимость»'], ['«Играть» сочетается с «ролью», а не со «значением» или «значимостью».', 'Играть combines with роль (“role”), not with значение or значимость.']],
        [['Оставить как есть', 'Leave it as it is'], ['Это смешение двух сочетаний: «играть роль» и «иметь значение».', 'This blends two set phrases: играть роль and иметь значение.']],
      ], ['«Отзывы гостей имеют для нас большое значение». Ошибки сочетаемости часто рождаются из смешения двух устойчивых сочетаний.', '«Отзывы гостей имеют для нас большое значение» (“Guests’ reviews are of great importance to us”). Collocation errors often come from blending two set phrases.']),
    ]),
    trainer('trainer', 'proof.page', bi('Вычитка: лексические ошибки', 'Proofreading: lexical errors'), { texts: ['own-norm-lexical-1', 'own-norm-lexical-2'], count: 6, mix: { gram: 1 }, rules: ['gram.paronym', 'gram.pleonasm', 'gram.collocation'] }),
  ],
});

const GRAMMAR = topicLesson({
  id: 'proofreader.norm-grammar',
  title: bi('Грамматические нормы', 'Grammatical norms'),
  summary: bi('Род и число существительных, родительный падеж множественного числа, числительные, падеж после предлогов и управление глаголов', 'The gender and number of nouns, the genitive plural, numerals, the case after prepositions and verb government'),
  minutes: 25,
  body: [
    `Ошибки в формах слов читатель замечает сразу: «пара носок» или «по приезду» в рассылке магазина выглядят так же небрежно, как опечатка, и подрывают доверие к тексту. Грамматическая норма определяет, как образуются формы слов и как слова соединяются друг с другом. Урок разбирает формы, в которых чаще всего ошибаются в рассылках, карточках товаров и объявлениях, в двух частях: сначала род, число и родительный падеж множественного числа существительных, затем числительные и управление. Подробно о согласовании, деепричастных оборотах и порядке слов рассказывает модуль о грамматических и речевых ошибках.

Род существительного определяет, как с ним согласуются прилагательные и глаголы. Слова «туфля», «тапка» и «бандероль» женского рода («левая туфля»), «шампунь», «тюль» и «рельс» мужского («новый шампунь»), а «кофе» в письменной речи остаётся словом мужского рода («горячий кофе»). Слова «сутки», «ножницы», «брюки» имеют только форму множественного числа.

Родительный падеж множественного числа — самая коварная форма. Одни слова в нём имеют окончание «‑ов» («носков», «помидоров», «апельсинов»), другие — нулевое окончание («чулок», «сапог», «мест», «полотенец»). У некоторых слов норма допускает обе формы: при счёте можно написать и «пятьсот граммов», и «пятьсот грамм». Проверить форму можно в грамматическом словаре Зализняка или в орфографическом словаре, где для трудных слов указан родительный падеж множественного числа.

Ниже несколько вопросов о формах существительных, а затем вторая часть теории — о числительных и управлении.`,
    `Readers notice errors in word forms at once: «пара носок» or «по приезду» in a shop’s newsletter looks as careless as a typo and undermines trust in the text. A grammatical norm decides how word forms are built and how words join one another. The lesson covers the forms people get wrong most often in newsletters, product cards and notices, in two parts: first the gender, number and genitive plural of nouns, then numerals and government. Agreement, adverbial participle phrases and word order are covered in detail in the module on grammar and usage errors.

The gender of a noun decides how adjectives and verbs agree with it. *Туфля* (“shoe”), *тапка* (“slipper”) and *бандероль* (“parcel”) are feminine (*левая туфля*, “the left shoe”); *шампунь* (“shampoo”), *тюль* (“tulle”) and *рельс* (“rail”) are masculine (*новый шампунь*, “new shampoo”); and *кофе* (“coffee”) stays masculine in writing (*горячий кофе*, “hot coffee”). *Сутки* (“a 24-hour day”), *ножницы* (“scissors”) and *брюки* (“trousers”) exist only in the plural.

The genitive plural is the trickiest form. Some words take the ending *-ов* in it (*носков* “of socks”, *помидоров* “of tomatoes”, *апельсинов* “of oranges”); others take a zero ending (*чулок* “of stockings”, *сапог* “of boots”, *мест* “of seats”, *полотенец* “of towels”). For some words the norm allows both forms: when counting, both *пятьсот граммов* and *пятьсот грамм* (“five hundred grams”) are correct. The form can be checked in Zaliznyak’s grammatical dictionary or in the spelling dictionary, which gives the genitive plural for difficult words.

A few questions on noun forms follow, and then the second part of the theory, on numerals and government.`,
  ],
  practice: [
    quizSection('forms', bi('Род и формы существительных', 'Gender and noun forms'), [
      mcq('norm.gram.form', ['Какая форма правильная?', 'Which form is correct?'], ['пара чулок', 'пара чулок'], [
        [['пара чулков', 'пара чулков'], ['У слова «чулки» в родительном падеже множественного числа нулевое окончание.', 'Чулки takes a zero ending in the genitive plural.']],
        [['пара носок', 'пара носок'], ['В письменном тексте у слова «носки» окончание «‑ов»: «пара носков»; форма «носок» встречается только в разговорной речи.', 'In writing, носки takes -ов: пара носков; носок belongs to colloquial speech only.']],
      ], ['«Пара чулок», но «пара носков». Форму родительного падежа множественного числа проверяют по словарю.', 'пара чулок (“a pair of stockings”), but пара носков. Check the genitive plural in a dictionary.']),
      mcq('norm.gram.gender', ['Как правильно?', 'Which is correct?'], ['новый шампунь', 'новый шампунь'], [
        [['новая шампунь', 'новая шампунь'], ['«Шампунь» — слово мужского рода.', 'Шампунь is masculine.']],
        [['новое шампунь', 'новое шампунь'], ['Средний род здесь невозможен: «шампунь» мужского рода.', 'Neuter is impossible here: шампунь is masculine.']],
      ], ['«Новый шампунь»: род проверяют по словарю, а не по окончанию.', 'новый шампунь (“new shampoo”): check the gender in a dictionary, not by the ending.']),
    ]),
  ],
  more: {
    body: [
      `У числительных склоняются все части: «около пятисот», «к трёмстам», «более трёхсот». «Полтора» и «полторы» во всех падежах, кроме именительного и винительного, имеют форму «полутора» («в полутора километрах»).

«Оба» употребляют со словами мужского и среднего рода, «обе» — со словами женского рода: «оба заказа» и «обоих заказов», но «обе раздевалки» и «обеих раздевалок».

Со словами, у которых есть только множественное число, вместо «два», «три», «четыре» употребляют собирательные числительные: «двое суток», «трое ножниц», а не «два суток». Начиная с пяти, пишут как обычно: «пять суток». В косвенных падежах собирательные формы обычно заменяют формами количественных числительных: «более двух суток», «около трёх суток».

Предлоги требуют определённого падежа. «Согласно», «благодаря», «вопреки» требуют дательного падежа: «согласно правилам», «благодаря помощи». Предлог «по» в значении «после» требует предложного падежа: «по окончании», «по приезде», «по прибытии». Глаголы и существительные тоже управляют падежом: «оплатить проезд», но «заплатить за проезд»; «уверенность в успехе»; «уделять внимание технике». Ошибка часто возникает, когда автор переносит управление с близкого по смыслу слова: «оплатить за проезд» пишут под влиянием «заплатить за проезд».

В двух тренажёрах урока перед вами страница обувного магазина и объявление спортивного центра. Генератор вносит ошибки в формы слов, числительные и управление, а во втором тексте добавляет и лексические ошибки прошлого урока, поэтому вычитайте его по всем нормам модуля.`,
      `In numerals every part declines: *около пятисот* (“about five hundred”), *к трёмстам* (“to three hundred”), *более трёхсот* (“more than three hundred”). *Полтора* and *полторы* (“one and a half”) take the form *полутора* in every case except the nominative and accusative (*в полутора километрах*, “a kilometre and a half away”).

*Оба* (“both”) goes with masculine and neuter nouns and *обе* with feminine ones: *оба заказа* and *обоих заказов* (“both orders”), but *обе раздевалки* and *обеих раздевалок* (“both changing rooms”).

Nouns that exist only in the plural take collective numerals instead of *два*, *три*, *четыре*: *двое суток* (“two days”), *трое ножниц* (“three pairs of scissors”), not *два суток*. From five on, the ordinary numeral is used: *пять суток* (“five days”). In the oblique cases the cardinal forms are usually used instead: *более двух суток* (“more than two days”), *около трёх суток* (“about three days”).

Prepositions require a particular case. *Согласно* (“according to”), *благодаря* (“thanks to”) and *вопреки* (“despite”) take the dative: *согласно правилам* (“according to the rules”), *благодаря помощи* (“thanks to the help”). *По* in the sense of “after” takes the prepositional: *по окончании* (“on completion”), *по приезде* (“on arrival”), *по прибытии* (“upon arrival”). Verbs and nouns govern cases too: *оплатить проезд* (“to pay the fare”) but *заплатить за проезд* (“to pay for the fare”); *уверенность в успехе* (“confidence in success”); *уделять внимание технике* (“to give attention to technique”). The error often appears when an author carries over the government of a word close in meaning: *оплатить за проезд* is written under the influence of *заплатить за проезд*.

The two trainers of the lesson show a shoe shop’s web page and a notice from a sports centre. The generator plants errors in word forms, numerals and government, and in the second text it adds the lexical errors of the previous lesson too, so proofread it against all the norms of the module.`,
    ],
    practice: [
      quizSection('numerals', bi('Числительные и управление', 'Numerals and government'), [
        mcq('norm.gram.numeral', ['Как правильно?', 'Which is correct?'], ['в полутора километрах от вокзала', 'в полутора километрах от вокзала'], [
          [['в полуторах километрах от вокзала', 'в полуторах километрах от вокзала'], ['Форма «полутора» одна для всех косвенных падежей, кроме винительного, а формы «полуторах» нет.', 'Полутора is the single form for all the oblique cases except the accusative; there is no form полуторах.']],
          [['в полтора километрах от вокзала', 'в полтора километрах от вокзала'], ['«Полтора» — форма именительного и винительного падежа.', 'Полтора is the nominative and accusative form.']],
        ], ['«В полутора километрах от вокзала»: у «полтора» и «полторы» в косвенных падежах одна форма.', 'в полутора километрах от вокзала (“a kilometre and a half from the station”): полтора and полторы have one oblique form.']),
        mcq('norm.gram.govern', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['По приезде покажите администратору абонемент', 'По приезде покажите администратору абонемент'], [
          [['По приезду покажите администратору абонемент', 'По приезду покажите администратору абонемент'], ['«По» в значении «после» требует предложного падежа: «по приезде».', 'По meaning “after” takes the prepositional: по приезде.']],
          [['Оплатите за занятия у администратора', 'Оплатите за занятия у администратора'], ['«Оплатить» управляет винительным падежом без предлога: «оплатить занятия».', 'Оплатить takes the accusative without a preposition: оплатить занятия.']],
        ], ['«По приезде покажите администратору абонемент». Предлоги и глаголы требуют определённого падежа; ошибка часто приходит от похожего слова.', '«По приезде покажите администратору абонемент» (“On arrival, show the administrator your pass”). Prepositions and verbs require a particular case; the error often comes from a similar word.']),
      ]),
      trainer('trainer', 'proof.page', bi('Вычитка: грамматические ошибки', 'Proofreading: grammar errors'), { text: 'own-norm-grammar-1', count: 7, mix: { gram: 1 }, rules: ['gram.form', 'gram.numeral', 'gram.govern-verb', 'gram.preposition'] }),
      trainer('trainer-2', 'proof.page', bi('Вычитка по всем нормам модуля', 'Proofreading against all the norms of the module'), { text: 'own-norm-grammar-2', count: 7, mix: { gram: 1 }, rules: ['gram.form', 'gram.numeral', 'gram.govern-verb', 'gram.preposition', 'gram.paronym', 'gram.collocation'] }),
    ],
  },
});

const CHECK_ITEMS: QuizItem[] = [
  mcq('norm.check.codification', ['Что такое кодификация нормы?', 'What is the codification of a norm?'], ['Закрепление нормы в словарях, грамматиках и сводах правил', 'Recording the norm in dictionaries, grammars and rulebooks'], [
    [['Частота употребления слова в интернете', 'How often a word is used on the internet'], ['Частота показывает употребление, а не норму.', 'Frequency shows usage, not the norm.']],
    [['Решение, которое принимает каждое издание', 'A decision each publication makes'], ['Издание выбирает между вариантами, а норму закрепляют словари и своды.', 'A publication chooses between variants; dictionaries and rulebooks record the norm.']],
  ], ['Корректор опирается на кодифицированную норму.', 'A proofreader relies on the codified norm.']),
  mcq('norm.check.lopatin', ['Какой свод правил описывает современную практику подробнее всего?', 'Which rulebook describes current practice in the most detail?'], ['Полный академический справочник под редакцией Лопатина (2006)', 'The Complete Academic Reference edited by Lopatin (2006)'], [
    [['Правила 1956 года', 'The 1956 rules'], ['Они официальные, но короткие и многих современных случаев не описывают.', 'They are official but short and do not cover many modern cases.']],
    [['Справочник Мильчина', 'Milchin’s handbook'], ['Мильчин пишет об оформлении изданий, а не о правописании.', 'Milchin covers how publications are formatted, not spelling.']],
  ], ['Справочник Лопатина — основной источник правил правописания для редакторов и корректоров.', 'Lopatin’s reference is the main source of spelling rules for editors and proofreaders.']),
  mcq('norm.check.milchin', ['Где проверить, как оформить единицы измерения и сноски?', 'Where do you check how to set units of measurement and footnotes?'], ['В «Справочнике издателя и автора» Мильчина и Чельцовой', 'In Milchin and Cheltsova’s Publisher’s and Author’s Handbook'], [
    [['В грамматическом словаре Зализняка', 'In Zaliznyak’s grammatical dictionary'], ['Зализняк описывает формы слов.', 'Zaliznyak covers word forms.']],
    [['В словаре паронимов', 'In a dictionary of paronyms'], ['Словарь паронимов объясняет различия похожих слов.', 'A dictionary of paronyms explains the differences between similar words.']],
  ], ['Оформление издания — предмет справочника Мильчина.', 'Formatting a publication is the subject of Milchin’s handbook.']),
  mcq('norm.check.zaliznyak', ['Где быстрее всего проверить родительный падеж множественного числа слова «сапоги»?', 'Where is the quickest place to check the genitive plural of сапоги (“boots”)?'], ['В грамматическом словаре Зализняка', 'In Zaliznyak’s grammatical dictionary'], [
    [['В справочнике Розенталя по пунктуации', 'In Rosenthal’s punctuation handbook'], ['Пунктуация здесь ни при чём.', 'Punctuation has nothing to do with it.']],
    [['В «Чикагском руководстве по стилю»', 'In The Chicago Manual of Style'], ['Это руководство по английским текстам.', 'That manual is for English texts.']],
  ], ['Формы слов — в грамматическом словаре.', 'Word forms are in the grammatical dictionary.']),
  mcq('norm.check.wear', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Не забудьте надеть бейдж', 'Не забудьте надеть бейдж'], [
    [['Не забудьте одеть бейдж', 'Не забудьте одеть бейдж'], ['«Одеть» можно кого-то, а надеть — что-то.', 'One dresses (одеть) someone and puts on (надеть) something.']],
    [['Не забудьте одеть на себя бейдж', 'Не забудьте одеть на себя бейдж'], ['«Одеть» можно только кого-то, а бейдж надевают.', 'One can only dress (одеть) someone; a badge is put on (надеть).']],
  ], ['«Надеть» — что-то на себя, «одеть» — кого-то.', 'Надеть is to put something on; одеть is to dress someone.']),
  mcq('norm.check.pleonasm', ['Где плеоназм?', 'Where is the pleonasm?'], ['Конференция пройдёт в октябре месяце', 'Конференция пройдёт в октябре месяце'], [
    [['Конференция пройдёт в октябре', 'Конференция пройдёт в октябре'], ['Здесь лишнего слова нет.', 'There is no superfluous word here.']],
    [['Конференция пройдёт в середине октября', 'Конференция пройдёт в середине октября'], ['«В середине» уточняет время и не повторяет смысл.', 'В середине narrows the time and repeats nothing.']],
  ], ['Октябрь и так месяц, поэтому слово «месяц» лишнее.', 'October is a month already, so месяце is superfluous.']),
  mcq('norm.check.influence', ['Как исправить «доклады произвели большое влияние»?', 'How do you correct «доклады произвели большое влияние»?'], ['«доклады оказали большое влияние»', '«доклады оказали большое влияние»'], [
    [['«доклады произвели большое воздействие»', '«доклады произвели большое воздействие»'], ['«Произвести» сочетается с «впечатлением», а не с «влиянием» или «воздействием».', 'Произвести combines with впечатление (“impression”), not with влияние or воздействие.']],
    [['Оставить как есть', 'Leave it'], ['Это смешение «оказать влияние» и «произвести впечатление».', 'This blends оказать влияние and произвести впечатление.']],
  ], ['Влияние оказывают, впечатление производят.', 'Influence is exerted (оказать); an impression is made (произвести).']),
  mcq('norm.check.both', ['Как правильно?', 'Which is correct?'], ['доставка обоих заказов', 'доставка обоих заказов'], [
    [['доставка обеих заказов', 'доставка обеих заказов'], ['«Обеих» — для слов женского рода, а «заказ» мужского.', 'Обеих is for feminine nouns, and заказ is masculine.']],
    [['доставка обоих заказах', 'доставка обоих заказах'], ['После «доставка» нужен родительный падеж: «заказов».', 'After доставка the genitive is needed: заказов.']],
  ], ['«Оба» и «обоих» — с мужским и средним родом, «обе» и «обеих» — с женским.', 'Оба and обоих go with masculine and neuter; обе and обеих with feminine.']),
  mcq('norm.check.days', ['Как правильно?', 'Which is correct?'], ['курьер привезёт заказ за двое суток', 'курьер привезёт заказ за двое суток'], [
    [['курьер привезёт заказ за два суток', 'курьер привезёт заказ за два суток'], ['У слова «сутки» нет единственного числа, поэтому нужно собирательное числительное.', 'Сутки has no singular, so a collective numeral is needed.']],
    [['курьер привезёт заказ за двух суток', 'курьер привезёт заказ за двух суток'], ['После «за» в значении срока нужен винительный падеж: «за двое суток».', 'За meaning “within” takes the accusative: за двое суток.']],
  ], ['Со словами, у которых есть только множественное число, вместо «два», «три», «четыре» употребляют «двое», «трое», «четверо»; с пяти пишут «пять суток».', 'Plural-only nouns take двое, трое, четверо instead of два, три, четыре; from five on, пять суток.']),
  mcq('norm.check.according', ['Как правильно?', 'Which is correct?'], ['согласно правилам магазина', 'согласно правилам магазина'], [
    [['согласно правил магазина', 'согласно правил магазина'], ['«Согласно» требует дательного падежа: «правилам».', 'Согласно takes the dative: правилам.']],
    [['согласно правилами магазина', 'согласно правилами магазина'], ['«Согласно» требует дательного падежа, а не творительного.', 'Согласно takes the dative, not the instrumental.']],
  ], ['«Согласно», «благодаря», «вопреки» — с дательным падежом.', 'Согласно, благодаря and вопреки take the dative.']),
];

// The alternates: the same points in other situations, one per question above.
const CHECK_ALTERNATES: QuizItem[] = [
  mcq('norm.check.codification-b', ['Слово часто пишут с ошибкой, но словари дают другое написание. На что опирается корректор?', 'A word is often misspelt, but dictionaries give another spelling. What does the proofreader rely on?'], ['На словарь: норма закреплена в нём', 'On the dictionary: the norm is recorded there'], [
    [['На то, как пишет большинство', 'On how most people write it'], ['Частота показывает употребление, а не норму.', 'Frequency shows usage, not the norm.']],
    [['На первую ссылку в поисковике', 'On the first search result'], ['Поисковик показывает частоту, а не норму.', 'A search engine shows frequency, not the norm.']],
  ], ['Корректор опирается на кодифицированную норму: словари, грамматики и своды правил.', 'A proofreader relies on the codified norm: dictionaries, grammars and rulebooks.']),
  mcq('norm.check.lopatin-b', ['Какой свод правил официально утверждён, но многих современных случаев не описывает?', 'Which rulebook was officially approved but does not cover many modern cases?'], ['Правила 1956 года', 'The 1956 rules'], [
    [['Полный академический справочник под редакцией Лопатина', 'The Complete Academic Reference edited by Lopatin'], ['Он подробный и современный, но официально не утверждён.', 'It is detailed and current but was never officially approved.']],
    [['Справочник Розенталя', 'Rosenthal’s handbook'], ['Это пособие для редакторов, а не утверждённый свод правил.', 'It is a handbook for editors, not an approved rulebook.']],
  ], ['Правила 1956 года официальные, но короткие; подробнее всего современную практику описывает справочник Лопатина.', 'The 1956 rules are official but short; Lopatin’s reference describes current practice in most detail.']),
  mcq('norm.check.milchin-b', ['Как оформить библиографический список в конце книги?', 'How do you format the bibliography at the end of a book?'], ['По «Справочнику издателя и автора» Мильчина и Чельцовой', 'By Milchin and Cheltsova’s Publisher’s and Author’s Handbook'], [
    [['По орфографическому словарю', 'By the spelling dictionary'], ['Орфографический словарь отвечает за написание слов.', 'The spelling dictionary covers how words are spelt.']],
    [['По словарю трудностей', 'By a dictionary of difficulties'], ['Словарь трудностей помогает выбрать слово, а не оформить список.', 'A dictionary of difficulties helps choose a word, not format a list.']],
  ], ['Оформление издания — предмет справочника Мильчина.', 'Formatting a publication is the subject of Milchin’s handbook.']),
  mcq('norm.check.zaliznyak-b', ['Нужно проверить, как склоняется слово «полотенце» во множественном числе. Где искать?', 'You need to check how полотенце (“towel”) declines in the plural. Where do you look?'], ['В грамматическом словаре Зализняка', 'In Zaliznyak’s grammatical dictionary'], [
    [['В справочнике Мильчина', 'In Milchin’s handbook'], ['Мильчин пишет об оформлении изданий, а не о формах слов.', 'Milchin covers formatting, not word forms.']],
    [['В словаре паронимов', 'In a dictionary of paronyms'], ['Словарь паронимов объясняет различия похожих слов.', 'A dictionary of paronyms explains differences between similar words.']],
  ], ['Формы слов — в грамматическом словаре.', 'Word forms are in the grammatical dictionary.']),
  mcq('norm.check.wear-b', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Гостиница предоставляет гостям халаты', 'Гостиница предоставляет гостям халаты'], [
    [['Гостиница представляет гостям халаты', 'Гостиница представляет гостям халаты'], ['«Представить» значит показать или познакомить, а в пользование предоставляют.', 'Представить means to present or introduce; things given for use are предоставлены.']],
    [['Гостиница одевает гостям халаты', 'Гостиница одевает гостям халаты'], ['Одевают кого-то, а надевают что-то; да и гостиница халаты гостям не надевает.', 'One dresses (одеть) someone and puts on (надеть) something; and a hotel does not put robes on its guests anyway.']],
  ], ['«Гостиница предоставляет гостям халаты»: «предоставить» — дать в пользование.', '«Гостиница предоставляет гостям халаты» (“The hotel provides robes for its guests”): предоставить means to give for use.']),
  mcq('norm.check.pleonasm-b', ['Где плеоназм?', 'Where is the pleonasm?'], ['Мы ищем коллегу по работе в отдел продаж', 'Мы ищем коллегу по работе в отдел продаж'], [
    [['Мы ищем коллегу в отдел продаж', 'Мы ищем коллегу в отдел продаж'], ['Здесь лишнего слова нет.', 'There is no superfluous word here.']],
    [['Мы ищем нового коллегу в отдел продаж', 'Мы ищем нового коллегу в отдел продаж'], ['«Новый» добавляет смысл и ничего не повторяет.', 'Новый adds meaning and repeats nothing.']],
  ], ['Коллега — тот, кто работает вместе с вами, поэтому «по работе» лишнее.', 'A colleague is someone you work with, so по работе is superfluous.']),
  mcq('norm.check.influence-b', ['Как исправить «Отзывы гостей играют для нас большое значение»?', 'How do you correct «Отзывы гостей играют для нас большое значение»?'], ['«имеют для нас большое значение»', '«имеют для нас большое значение»'], [
    [['«играют для нас большую значимость»', '«играют для нас большую значимость»'], ['«Играть» сочетается с «ролью», а не со «значением» или «значимостью».', 'Играть combines with роль (“role”), not with значение or значимость.']],
    [['Оставить как есть', 'Leave it'], ['Это смешение «играть роль» и «иметь значение».', 'This blends играть роль and иметь значение.']],
  ], ['Роль играют, значение имеют.', 'One plays a role (играть роль) and has importance (иметь значение).']),
  mcq('norm.check.both-b', ['Как правильно?', 'Which is correct?'], ['ремонт обеих раздевалок', 'ремонт обеих раздевалок'], [
    [['ремонт обоих раздевалок', 'ремонт обоих раздевалок'], ['«Раздевалка» женского рода, поэтому нужно «обеих».', 'Раздевалка is feminine, so обеих is needed.']],
    [['ремонт обе раздевалки', 'ремонт обе раздевалки'], ['После «ремонт» нужен родительный падеж: «обеих раздевалок».', 'After ремонт the genitive is needed: обеих раздевалок.']],
  ], ['«Обе» и «обеих» — со словами женского рода, «оба» и «обоих» — с мужским и средним.', 'Обе and обеих go with feminine nouns; оба and обоих with masculine and neuter.']),
  mcq('norm.check.days-b', ['Как правильно?', 'Which is correct?'], ['абонемент действует трое суток', 'абонемент действует трое суток'], [
    [['абонемент действует три суток', 'абонемент действует три суток'], ['С «сутками» вместо «три» употребляют собирательное «трое».', 'With сутки, the collective трое is used instead of три.']],
    [['абонемент действует трёх суток', 'абонемент действует трёх суток'], ['Здесь нужен винительный падеж: «действует трое суток».', 'The accusative is needed here: действует трое суток.']],
  ], ['Со словами, у которых есть только множественное число, вместо «два», «три», «четыре» употребляют «двое», «трое», «четверо»; с пяти — «пять суток».', 'Plural-only nouns take двое, трое, четверо instead of два, три, четыре; from five on, пять суток.']),
  mcq('norm.check.according-b', ['Как правильно?', 'Which is correct?'], ['благодаря помощи волонтёров', 'благодаря помощи волонтёров'], [
    [['благодаря помощь волонтёров', 'благодаря помощь волонтёров'], ['«Благодаря» требует дательного падежа: «помощи».', 'Благодаря takes the dative: помощи.']],
    [['благодаря помощью волонтёров', 'благодаря помощью волонтёров'], ['Творительный падеж здесь невозможен: нужен дательный.', 'The instrumental is impossible here; the dative is needed.']],
  ], ['«Согласно», «благодаря», «вопреки» — с дательным падежом.', 'Согласно, благодаря and вопреки take the dative.']),
];

// The third variants: the same points once more, so that two retakes do not repeat each other.
const CHECK_THIRD: QuizItem[] = [
  mcq('norm.check.codification-c', ['Автор спорит с правкой и говорит, что «так все говорят». Что для корректора весомее?', 'An author disputes a correction and says “everyone says it that way”. What carries more weight for the proofreader?'], ['Помета в словаре', 'A usage label in a dictionary'], [
    [['Число результатов в поисковике', 'The number of search results'], ['Поисковик показывает частоту употребления, а не норму.', 'A search engine shows how often a form is used, not the norm.']],
    [['Мнение большинства коллег в редакции', 'What most colleagues in the office think'], ['Мнение коллег не закрепляет норму: её закрепляют словари и своды правил.', 'Colleagues’ opinion does not record the norm; dictionaries and rulebooks do.']],
  ], ['Корректор опирается на кодифицированную норму: словари, грамматики и своды правил.', 'A proofreader relies on the codified norm: dictionaries, grammars and rulebooks.']),
  mcq('norm.check.lopatin-c', ['Корректор поставил запятую, как её описывает справочник Лопатина, а автор возражает: в правилах 1956 года такого случая нет. На какой источник корректору опереться?', 'A proofreader has put in a comma as Lopatin’s reference describes it, and the author objects that the 1956 rules do not mention such a case. Which source should the proofreader rely on?'], ['На полный академический справочник под редакцией Лопатина', 'The Complete Academic Reference edited by Lopatin'], [
    [['На справочник Мильчина и Чельцовой', 'Milchin and Cheltsova’s handbook'], ['Мильчин описывает пунктуацию только в элементах оформления издания, а не общие правила.', 'Milchin describes punctuation only in the elements of a publication’s layout, not the general rules.']],
    [['На толковый словарь', 'An explanatory dictionary'], ['Толковый словарь объясняет значения слов и правил пунктуации не излагает.', 'An explanatory dictionary explains the meanings of words and does not set out punctuation rules.']],
  ], ['Правила 1956 года официальные, но короткие; подробнее всего современную практику описывает справочник Лопатина.', 'The 1956 rules are official but short; Lopatin’s reference describes current practice in the most detail.']),
  mcq('norm.check.milchin-c', ['Где проверить, как набирать даты, номера телефонов и знак «№» с числом?', 'Where do you check how to set dates, phone numbers and the sign «№» with a number?'], ['В «Справочнике издателя и автора» Мильчина и Чельцовой', 'In Milchin and Cheltsova’s Publisher’s and Author’s Handbook'], [
    [['В грамматическом словаре Зализняка', 'In Zaliznyak’s grammatical dictionary'], ['Зализняк описывает формы слов, а не набор чисел и знаков.', 'Zaliznyak covers word forms, not how numbers and signs are set.']],
    [['В словаре паронимов', 'In a dictionary of paronyms'], ['Словарь паронимов объясняет различия похожих слов.', 'A dictionary of paronyms explains the differences between similar words.']],
  ], ['Оформление издания — предмет справочника Мильчина.', 'Formatting a publication is the subject of Milchin’s handbook.']),
  mcq('norm.check.zaliznyak-c', ['Нужно проверить родительный падеж множественного числа слова «джинсы»: «нет джинсов» или «нет джинс». Где искать?', 'You need the genitive plural of джинсы (“jeans”): нет джинсов or нет джинс. Where do you look?'], ['В грамматическом словаре Зализняка', 'In Zaliznyak’s grammatical dictionary'], [
    [['В справочнике Мильчина и Чельцовой', 'In Milchin and Cheltsova’s handbook'], ['Мильчин пишет об оформлении изданий, а не о формах слов.', 'Milchin covers the formatting of publications, not word forms.']],
    [['В справочнике Розенталя по пунктуации', 'In Rosenthal’s punctuation handbook'], ['Пунктуация здесь ни при чём.', 'Punctuation has nothing to do with it.']],
  ], ['Формы слов проверяют по грамматическому словарю, и он даёт «нет джинсов».', 'Word forms are checked in the grammatical dictionary, and it gives нет джинсов.']),
  mcq('norm.check.wear-c', ['Какое предложение написано без ошибки?', 'Which sentence has no error?'], ['Продавец поможет одеть ребёнка по погоде', 'Продавец поможет одеть ребёнка по погоде'], [
    [['Продавец поможет надеть ребёнка по погоде', 'Продавец поможет надеть ребёнка по погоде'], ['Надевают что-то, а не кого-то: ребёнка одевают.', 'One puts on (надеть) something, not someone: a child is dressed (одеть).']],
    [['Продавец поможет одеть куртку на ребёнка', 'Продавец поможет одеть куртку на ребёнка'], ['Куртку надевают: «надеть куртку на ребёнка».', 'A jacket is put on (надеть): надеть куртку на ребёнка.']],
  ], ['«Надеть» — что-то на себя или на кого-то, «одеть» — кого-то.', 'Надеть is to put something on oneself or someone; одеть is to dress someone.']),
  mcq('norm.check.pleonasm-c', ['Где плеоназм?', 'Where is the pleonasm?'], ['Компания впервые дебютирует на выставке', 'Компания впервые дебютирует на выставке'], [
    [['Компания впервые участвует в выставке', 'Компания впервые участвует в выставке'], ['«Впервые участвует» ничего не повторяет.', 'Впервые участвует (“takes part for the first time”) repeats nothing.']],
    [['Компания дебютирует на выставке', 'Компания дебютирует на выставке'], ['Здесь лишнего слова нет.', 'There is no superfluous word here.']],
  ], ['Дебют и есть первое выступление, поэтому «впервые» лишнее.', 'A debut is a first appearance already, so впервые (“for the first time”) is superfluous.']),
  mcq('norm.check.influence-c', ['Как исправить «Эта акция имеет большую роль в работе магазина»?', 'How do you correct *Эта акция имеет большую роль в работе магазина* (“This promotion has a big role in the shop’s work”)?'], ['«Эта акция играет большую роль в работе магазина»', '«Эта акция играет большую роль в работе магазина»'], [
    [['«Эта акция несёт большую роль в работе магазина»', '«Эта акция несёт большую роль в работе магазина»'], ['Роль не несут, а играют.', 'A role is played (играть), not carried (нести).']],
    [['Оставить как есть', 'Leave it'], ['Это смешение «играть роль» и «иметь значение».', 'This blends играть роль and иметь значение.']],
  ], ['Роль играют, значение имеют.', 'One plays a role (*играть роль*) but has significance (*иметь значение*).']),
  mcq('norm.check.both-c', ['Как правильно?', 'Which is correct?'], ['на обеих сторонах улицы', 'на обеих сторонах улицы'], [
    [['на обоих сторонах улицы', 'на обоих сторонах улицы'], ['«Сторона» — слово женского рода, поэтому нужно «обеих».', 'Сторона is feminine, so обеих is needed.']],
    [['на оба стороны улицы', 'на оба стороны улицы'], ['Здесь «на» означает место, и нужен предложный падеж: «на обеих сторонах».', 'Here на means location and takes the prepositional: на обеих сторонах.']],
  ], ['«Обе» и «обеих» — со словами женского рода, «оба» и «обоих» — с мужским и средним.', 'Обе and обеих go with feminine nouns; оба and обоих with masculine and neuter.']),
  mcq('norm.check.days-c', ['Как правильно?', 'Which is correct?'], ['в наборе трое ножниц', 'в наборе трое ножниц'], [
    [['в наборе три ножницы', 'в наборе три ножницы'], ['У слова «ножницы» нет единственного числа, поэтому нужно собирательное числительное.', 'Ножницы has no singular, so a collective numeral is needed.']],
    [['в наборе трёх ножниц', 'в наборе трёх ножниц'], ['Числительное здесь подлежащее и стоит в именительном падеже: «трое».', 'The numeral is the subject here and stands in the nominative: трое.']],
  ], ['Со словами, у которых есть только множественное число, вместо «два», «три», «четыре» употребляют «двое», «трое», «четверо».', 'Plural-only nouns take двое, трое, четверо instead of два, три, четыре.']),
  mcq('norm.check.according-c', ['Как правильно?', 'Which is correct?'], ['вопреки прогнозу синоптиков', 'вопреки прогнозу синоптиков'], [
    [['вопреки прогноза синоптиков', 'вопреки прогноза синоптиков'], ['«Вопреки» требует дательного падежа: «прогнозу».', 'Вопреки takes the dative: прогнозу.']],
    [['вопреки прогнозом синоптиков', 'вопреки прогнозом синоптиков'], ['Творительный падеж здесь невозможен: нужен дательный.', 'The instrumental is impossible here; the dative is needed.']],
  ], ['«Согласно», «благодаря», «вопреки» — с дательным падежом.', 'Согласно, благодаря and вопреки take the dative.']),
];

export const NORMS_CHECK = moduleCheck('proofreader.m2.check', bi('Проверка модуля «Нормы и справочники»', 'Check: norms and reference books'), bi(
  'Десять вопросов по всему модулю (что такое норма, какой справочник отвечает на какой вопрос, лексические и грамматические нормы) и вычитка короткой памятки, в которой спрятаны ошибки этих норм. Вопрос стоит один балл, а вычитка — три балла, из которых начисляется часть, пропорциональная оценке страницы: за 70 из 100 вы получите 2,1\u00A0балла. Если вы уже работаете корректором, начните с этой проверки: когда вы наберёте 80\u00A0процентов баллов, уроки модуля засчитаются, и можно сразу перейти к модулю об орфографии.',
  'Ten questions covering the whole module (what the norm is, which reference book answers which question, lexical and grammatical norms) and the proofreading of a short leaflet that hides errors against these norms. Each question is worth one point and the proofreading page three; for the page you get the same share of those three points as your page score, so 70 out of 100 gives 2.1 points. If you already work as a proofreader, start with this check: once you score 80 per cent of the points, the module’s lessons count as done, and you can go straight on to the spelling module.',
), CHECK_ITEMS.map((item, i) => [item, CHECK_ALTERNATES[i], CHECK_THIRD[i]]), [
  proofTask('page', bi('Вычитайте памятку участнику забега: в ней спрятаны ошибки в паронимах, плеоназмах, сочетаемости, формах слов, числительных и управлении. Исправьте их и нажмите «Проверить».', 'Proofread the runners’ leaflet: it hides errors in paronyms, pleonasms, collocation, word forms, numerals and government. Correct them and press “Check”.'), { text: 'own-norm-check-1', count: 7, mix: { gram: 1 }, rules: ['gram.'] }),
]);

export const NORMS_LESSONS = [WHAT, BOOKS, LEXICAL, GRAMMAR];
