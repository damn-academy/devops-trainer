# Newsroom simulator

English · [Русский](README.ru.md)

The newsroom simulator (`newsroom`) is the practice engine of the journalist profession. The learner works a shift as a reporter in a fictional city: they call sources, go to places, request documents, check images from the social feed, write a story and publish updates while a competitor races them. Unlike the department simulator, the world is not kept in the model's head. The engine holds the truth, the clock, the money and the people; the learner's AI only speaks for people, and only within limits the engine sets. Everything that grading depends on is computed by the engine from the seed and the learner's actions, so the score does not depend on which model played the people or how the answers reached the page.

The module also registers three trainers that work on their own in lessons: a lede written in 30 seconds, the inverted pyramid and a fact-check desk with a satirical-site trap.

The city, its institutions and its people are fictional and belong to no real country, so the course teaches journalism rather than one country’s laws. Each scenario is written in one language (`lang`), and a world can have a version per language: `news.chem-fire` in Russian and `news.chem-fire.en` in English are the same world with the same facts, people, documents and timings. The widget plays the version in the learner’s interface language (`newsScenarioFor`). The engine’s own word lists (hedges, numerals, casualty and accusation words, attribution, style) cover both languages, and the AI is asked to answer in the scenario’s language. The trainers have Russian and English data too (`trainerData`).

## What it can do

- **The world of a scenario.** A scenario is data: facts with truth values (true, false, partly true, unknowable), the minute each fact becomes true and, for current-state facts such as a casualty count, the minute a newer fact supersedes it; sources with an agenda, a voice, starting trust, answer delays, disclosure rules ("reveals F-hosp-5 when asked about casualties at trust 40 or more") and trust rules ("a promise of anonymity adds 20"); documents with planted defects, obtained by request after a delay, from a source at a level of trust, or by a reverse image search; a social feed with rumours; places that cost time and money and introduce new sources; one competitor with a publication schedule. Three difficulty levels (`soft`, `like-life`, `hard`) are data too: budget, a shift of every source's trust, a shift of the competitor's schedule and a factor for document delays. Posts and documents can exist only on some levels.
- **Determinism.** Each subsystem (sources, competitor, feed, traffic, legal) draws from its own mulberry32 stream derived from the game seed, so a choice in one subsystem does not move the dice of another. The action log is the whole game: replaying it with the same seed rebuilds the same state, which is how the page saves a game and how the tests check it.
- **The protocol with the AI.** For a question to a person, the engine builds a scoped prompt of about 2,000–5,000 characters: the person's card, the facts they may state now, the facts they know but should not volunteer, the facts they must not state because trust is too low, the conversation so far and the output contract. The AI answers in character and appends a `reveal` fence with the fact ids it stated and a word-for-word quote for each. A reveal counts only if the fact was allowed and the quote occurs in the reply (`matchQuote` from `engine/quiz/rubric.ts`) and contains the fact's required tokens, such as a number. Stating a fact that is held back for lack of trust, or a fact the person cannot know (neither in their card nor public in the feed nor said by the reporter), breaks the protocol even when the fence hides it: the engine asks again once with a correction and then falls back to the person's template line. Free-text moves ("I drive to the hospital") come back in an `action` fence, which the engine validates against the world before applying it.
- **Two ways to reach the AI.** With the learner's own key, the request goes through the platform's AI service. Without a key, the page shows the request for copying into any chat and a field for pasting the answer back. Both answers go through the same checks, so scoring is the same.
- **The claim ledger, in two layers.** The first layer reads every sentence conservatively: fact patterns match only at word starts (so «Петровна» is not the foreman Petrov and «одиннадцать» is not «один погиб»), numbers of hospitals, schools and houses and clock times are not counts, a denial such as «погибших нет» is judged as the opposite of the fact at the minute of publication, a false fact reported as a version or a rumour is not asserted, and a sentence with a casualty count or an accusation that matches no fact is marked unsupported. The second layer takes the tags the learner or the AI proposed: a tag counts only when its quote is in the sentence, the sentence carries a mark of the fact and the fact is true at that minute; a tag that disagrees with the first layer becomes a disputed note with an explanation and does not change the grade. Each claim gets a truth value at the moment of publication (a figure that was not true yet counts as false), a sourcing level from the evidence the learner held then (from unsourced to a document plus a named source; two people repeating one rumour are not independent), a legal exposure and any harm: a victim's name, or words that identify an anonymous source.
- **The debrief.** At the end of the shift the engine shows the full truth table (when each fact became true, when the learner found it and how), the timeline of decisions, every published claim with its truth and sourcing, false claims and whether they were corrected, claims outdated by the end of the shift, missed key facts, forged documents received with their defects, legal rolls, readers compared with the competitor, audience trust, and six scores from 0 to 100: facts found, accuracy, sourcing, speed, harm avoided and audience. A critical error (a false claim about a private person, an identified victim or an exposed source) fails the run whatever the other scores. The debrief downloads as Markdown.

The traffic, trust and legal models are stylised teaching models: they show the direction of each effect (fresh and first beats late, clickbait buys clicks and costs trust, a false claim about a person invites a complaint), not measured coefficients.

## How it works

- `types.ts` defines the scenario schema (`Scenario`, `Fact`, `Source`, `Doc`, `Post`, `Place`, `Competitor`, `LevelParams`) and the game state (`GameState`, `Action`, `Evidence`, `Pending`, `Version`).
- `world.ts` holds the seeded streams (`stream(seed, subsystem, n)`), the pattern helpers, the feed and competitor schedules, and `validateScenario`, which reports broken references, patterns that do not compile and forged documents without defects. `registry.ts` refuses to register an invalid scenario.
- `actors.ts` decides what a person may say (`knownNow`, `allowedNow`, `secretNow`), builds the scoped prompt (`revealPrompt`), checks the answer (`checkReveal`), and builds and parses free-text moves (`classifyPrompt`, `parseAction`). `readFence` reads only complete fences, as the department simulator does.
- `game.ts` is the reducer: `apply(scenario, state, action)` returns a new state; `replay` rebuilds a state from a log; `actionsOf` extracts the log to save.
- `claims.ts` is the claim ledger (`ledger`, `sourcingLevel`, `legalExposure`) and the AI-proposed mapping (`mappingPrompt`, `parseMapping`).
- `models.ts` holds the traffic and legal models; `debrief.ts` builds the debrief and its Markdown.
- `exchange.ts` is one AI request in either mode; `widget.ts` is the desk; `trainers.ts` holds the trainer checks and `trainer-widgets.ts` their widgets; `strings.ts` the interface strings.
- The scenario «Пожар на химзаводе у реки» (`news.chem-fire`) lives in `src/newsroom/chem-fire.ts`, the trainer data in `src/newsroom/trainer-data.ts`. The patterns of facts and trainers match the learner's text, not the prose, so rewriting the prose does not break them as long as numbers and names stay the same.

The module plugs in through `module.ts`, which registers the scenario and exports `defineModule({ widgets })` with `newsroom`, `news.lede`, `news.pyramid` and `news.factcheck`. Engine modules are discovered automatically by `src/core/registry.ts`.

## Using it on its own

The hidden journalist profession opens at `#/profession/journalist`; its course 0 at `#/course/journalist-0` hosts the simulator and the trainers. A lesson embeds the simulator with a widget section:

```ts
{ id: 'sim', kind: 'widget', widget: 'newsroom', props: { scenario: 'news.chem-fire' } }
```

The engine runs without the page, which is how a playthrough can be scripted:

```ts
import { chemFire } from '../src/newsroom/chem-fire';
import { apply, newGame, debriefMarkdown } from '../src/engine/newsroom';

let s = newGame(chemFire, 42, 'like-life');
s = apply(chemFire, s, { type: 'ask', source: 'fire', text: 'Что горит?' });
console.log(s.pending?.prompt); // paste this into any chat
s = apply(chemFire, s, { type: 'reply', text: answerFromTheChat });
console.log(debriefMarkdown(chemFire, apply(chemFire, s, { type: 'end' })));
```

## Tests

`web/tests/newsroom.test.ts` covers scenario validation, the three levels as data, determinism and independent streams, replay of a saved log, disclosure by topic, trust and time, the reveal protocol (accepted, dropped, rejected with a correction, template fallback, a hidden leak, a forgotten fence entry), free-text moves, documents and image checks, the forged memo by level, sourcing levels, the claim ledger (the viral figure, the attributed official figure, a figure published too early, tags, outdated claims, corrections) and the debrief with its critical errors. `web/tests/newsroom-trainers.test.ts` covers the three trainers and plays the desk in copy-paste mode in jsdom.

```bash
cd web
npx vitest run tests/newsroom*.test.ts --maxWorkers=2
```
