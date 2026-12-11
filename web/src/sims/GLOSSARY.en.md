# Department simulators: English glossary

This glossary keeps the English versions of the department simulators consistent. The shared texts (`core.en.md`, `world.en.md`, `lang-rules.en.md`, `legends.en.md`, `company-config.en.md`) already use these terms; the scenario files (`*.en.md` next to each department `*.ru.md`) should use them too.

## Names in the fictional world

Names are spelled the same in both languages and are never translated.

| Kind | Names |
|---|---|
| Preset companies | Stratova (private cloud platform, Prague and Berlin), Brineworks (Kubernetes backup operator, US and Canada), Lumenmesh (Kubernetes networking, San Francisco, CNCF Incubating) |
| Competitors | Kestrel Cloud, Corvid Platform, Ironbark Systems, Halcyon Stack |
| Names for custom companies (`model.ts`) | Nordvia, Kestrel Cloud, Arvelo, Tessmark, Lumora, Brightfold, Quillstack, Veltra, Orsana, Halvik |
| Real organizations kept as is | Kubernetes, CNCF, Linux Foundation, Apache Software Foundation, VMware, Broadcom, OpenStack, OpenShift, Velero, AWS, Microsoft Azure, Google Cloud, NVIDIA, Hacker News, Reddit, LinkedIn, X, Bluesky, Mastodon, YouTube, KubeCon |

## Game terms

| Russian | English |
|---|---|
| ведущий | game master |
| игрок | player |
| ученик | learner (only where the text is about the course, not the game) |
| партия | game |
| номер партии | game number (the seed) |
| ход | turn |
| срок хода | turn length |
| бросок | roll |
| таблица случайных чисел | random number table |
| запись броска «бросок R02·07: 64 при шансе 55 %, не сработало» | "roll R02·07: 64 against a 55% chance, failed" |
| скрытое состояние (мира) | hidden state (of the world) |
| скрытые переменные | hidden variables |
| скрытые карты мира | hidden world cards |
| проявление (карты) | trigger; "triggers with 30% probability per turn" |
| признаки | signs |
| колода событий отдела | the department's event deck |
| вес события | weight |
| отложенные последствия | delayed consequences |
| входящие | inbox |
| блок `state`, блок `debrief` | the `state` block, the `debrief` block (fence names never change) |
| финальный разбор | final debrief |
| оси оценки | assessment axes |
| сложность: мягкая / как в жизни / жёсткая | difficulty: gentle / like life / hard |
| состояние рынка: осторожный / обычный / горячий | market: cautious / normal / hot |
| пять множителей исхода | five factors: decision quality, buyer fit, competitive pressure, market conditions, active hidden world cards |

## Laws of the world (core prompt)

1. Delay. 2. Diminishing returns. 3. Compounding. 4. Asymmetry of trust. 5. Other people's interests. 6. Resources. 7. The outside world. 8. Linked departments.

## Player commands

The player types these words; the English prompt recognizes the English forms.

| Russian | English |
|---|---|
| «Правила» | "Rules" |
| «Сохранить» | "Save" |
| «Отмотать ход» | "Undo turn" |
| «Разбор сейчас» | "Debrief now" |
| «Пауза» | "Pause" |

## Business terms

| Russian | English |
|---|---|
| модель кода | code model |
| закрытый продукт | proprietary product |
| свой открытый проект | company-owned open-source project |
| открытый проект, переданный в фонд | open-source project donated to a foundation |
| открытое ядро | open core |
| управляемый сервис | managed service |
| корпоративная версия | enterprise edition |
| открытая версия / платная версия | open-source edition / paid edition |
| стадия компании: посевная, раунд A, раунд B | stage: seed, Series A, Series B |
| без внешних денег | bootstrapped |
| домашний регион | home region |
| главный сегмент покупателей | main customer segment |
| хостинг-провайдеры и региональные облака | hosting providers and regional clouds |
| гиперскейлеры | hyperscalers |
| интегратор | systems integrator |
| закупочный центр | buying committee |
| экономический / технический покупатель | economic buyer / technical buyer |
| чемпион | champion |
| анкета безопасности | security questionnaire |
| суверенное облако | sovereign cloud |
| мейнтейнер | maintainer |
| уровни CNCF | Sandbox, Incubating, Graduated (kept in English, capitalized) |
| панель аналитики | analytics dashboard |

## Phrases the engine replaces in English texts

`web/src/engine/deptsim/model.ts` edits some sentences in the English prompt when the player picks a Sandbox start or plays the CNCF scenario. These sentences must appear in the English files word for word, or the replacement does nothing.

In `legends.en.md` (Lumenmesh): `at the Incubating level`.

In `core.en.md`: the paragraph that starts with `Budgets, team sizes and metrics` (one line).

In `oss-incubation.en.md` (the scenario translator writes this file):

- `The project recently moved from Sandbox to Incubating.` (also used by the premise in `scenarios.ts`)
- a single line that starts with `The goal for this period is` (the whole line is replaced)
- `Security audit readiness from 0 to 100; an audit through the foundation takes several months, and there is a queue for it.`
- `including the maintainer track`
- `for Incubating projects`
- `Graduated-level criteria`
