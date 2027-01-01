"""The library of the final project of csintro (module `library`).

books(lang, count, seed) returns catalogue records of invented books:
a title, the setting, the characters and the themes, in Russian ('ru')
or English ('en'). text(lang, size, seed) joins records into one text
of at least `size` characters. The same seed always gives the same
records.
"""
import random as _random
_V = {
    'ru': {
        'labels': ('Название', 'Место действия', 'Герои', 'Темы'),
        'places': 'гавань остров маяк город деревня лес гора река море пустыня степь порт вокзал библиотека школа рынок мост башня замок монастырь фабрика шахта обсерватория больница театр музей сад парк площадь улица подвал чердак корабль поезд самолёт аэродром ледник болото пещера долина'.split(),
        'people': 'капитан моряк сыщик вор художник инженер учёный врач учитель студент музыкант поэт король королева принц купец кузнец пекарь садовник почтальон лётчик шофёр сторож библиотекарь часовщик картограф журналист судья адвокат бабушка дедушка сестра брат мать отец дочь сын незнакомец странник'.split(),
        'themes': 'тайна письмо память дружба любовь война мир предательство месть надежда страх одиночество свобода долг честь власть деньги наследство болезнь путешествие побег погоня клад карта часы ключ дверь зеркало сон буря пожар наводнение зима лето ночь утро детство старость семья дом родина изгнание открытие изобретение ошибка обещание прощение сомнение судьба случай выбор правда ложь загадка игра песня'.split(),
        'title': '{} и {}',
    },
    'en': {
        'labels': ('Title', 'Setting', 'Characters', 'Themes'),
        'places': 'harbour island lighthouse city village forest mountain river sea desert steppe port station library school market bridge tower castle monastery factory mine observatory hospital theatre museum garden park square street cellar attic ship train aeroplane airfield glacier marsh cave valley'.split(),
        'people': 'captain sailor detective thief painter engineer scientist doctor teacher student musician poet king queen prince merchant blacksmith baker gardener postman pilot driver watchman librarian watchmaker mapmaker journalist judge lawyer grandmother grandfather sister brother mother father daughter son stranger wanderer'.split(),
        'themes': 'secret letter memory friendship love war peace betrayal revenge hope fear loneliness freedom duty honour power money inheritance illness journey escape chase treasure map clock key door mirror dream storm fire flood winter summer night morning childhood age family home homeland exile discovery invention mistake promise forgiveness doubt fate chance choice truth lie riddle game song'.split(),
        'title': 'The {} and the {}',
    },
}


def _pick(r, words, k):
    """k different words; earlier words of the shuffled list are more frequent."""
    weights = [1 / (i + 4) for i in range(len(words))]
    out = []
    while len(out) < k:
        w = r.choices(words, weights)[0]
        if w not in out:
            out.append(w)
    return out


def _records(lang, seed):
    v = _V[lang]
    r = _random.Random(f'{lang}-{seed}')
    pl, pe, th = list(v['places']), list(v['people']), list(v['themes'])
    for xs in (pl, pe, th):
        r.shuffle(xs)
    labels = v['labels']
    while True:
        a, b = _pick(r, th + pl, 2)
        title = v['title'].format(a, b)
        title = title[0].upper() + title[1:]
        yield (f"{labels[0]}: {title}. {labels[1]}: {', '.join(_pick(r, pl, r.randint(1, 3)))}. "
               f"{labels[2]}: {', '.join(_pick(r, pe, r.randint(1, 4)))}. {labels[3]}: {', '.join(_pick(r, th, r.randint(2, 5)))}.")


def books(lang='ru', count=2000, seed=1):
    """Catalogue records of `count` invented books."""
    gen = _records(lang, seed)
    return [next(gen) for _ in range(count)]


def text(lang='ru', size=20000, seed=1):
    """Records joined by line breaks, at least `size` characters long."""
    out, n = [], 0
    for record in _records(lang, seed):
        out.append(record)
        n += len(record) + 1
        if n >= size:
            break
    return '\n'.join(out)
