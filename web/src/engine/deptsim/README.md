# Department simulator

English · [Русский](README.ru.md)

The department simulator (`deptsim`) is a text game for the business courses. The learner leads a marketing, PR, product, sales, events or open-source department of a fictional infrastructure company for several turns, and a language model plays the game master: it describes the situation, keeps the hidden state of the world, rolls dice from a fixed table and ends with a debrief. The widget assembles the game master's prompt from authored scenario texts, company descriptions and a seeded table of random numbers. The learner can play right on the page through the platform's AI service or copy the prompt into a separate chat with any model.

## What it can do

- Seven authored scenarios are registered from `src/sims/scenarios.ts`: `marketing.quarter`, `marketing.blog`, `pr.crisis`, `product.quarter`, `sales.dream100`, `events.kubecon` and `oss.incubation`. Each one has its own turn range and turn unit, for example 12 to 26 weeks for `sales.dream100`.
- The company is chosen from three parsed presets or assembled from six configuration groups (27 options in all), whose labels and option prose come from Markdown markers in `src/sims/company-config.ru.md`. A random company uses a fresh mulberry32 stream from the current game seed, so repeating the seed repeats the selection without changing the game's dice table. An assembled company gets a fictional name from the seed.
- `events.kubecon` adds a participation format (no booth or a booth), and `oss.incubation` adds the project's starting stage (Sandbox → Incubating or Incubating → Graduated); it only works with the Incubating Lumenmesh preset.
- Three difficulty levels are available: `soft`, `like-life` and `hard`.
- A game has 400 d100 values from mulberry32, formatted as 20 indexed rows of 20 numbers. A fresh unsigned 32-bit seed comes from `crypto.getRandomValues`, and the learner can enter a saved seed before play. The seed reproduces the dice and the prompt settings, not the model's exact output.
- The copy action shows the number of characters and approximate tokens (characters / 3.5, rounded up). Above 60,000 characters a hint offers play with the learner's own AI.
- Export downloads Markdown with the transcript and settings, including custom company prose.

The simulator makes no provider requests of its own: on-page play goes through `ai()` from the public AI service facade, and no keys enter simulator storage. The GM prompt is written in Russian; in the English interface the language rules ask the model to play in English (`TODO(en-prompts)` in the code). Every uncertain outcome must consume one dice value in order, and following these instructions remains the model's responsibility. Trimming limits the number of messages, not tokens, so very long individual messages may still exceed a provider's context limit.

## How it works

- `types.ts` defines `SimScenario`, `SimOptions`, `SimGame` and `Difficulty`; `index.ts` re-exports them together with `registerScenarios`, `getScenario`, `buildPrompt`, `mulberry32`, `diceNumbers`, `diceTable`, `trimHistory`, `deptsimWidget` and `mountDeptSim`.
- `registry.ts` keeps the scenarios. IDs must be unique; registration rejects duplicates and invalid turn bounds.
- `model.ts` builds the prompt. Templates supply RU and EN text and may use `{{SEED}}`, `{{DICE}}`, `{{DIFFICULTY}}`, `{{TURNS}}`, `{{TURN_UNIT}}`, `{{COMPANY}}`, `{{LANG_RULES}}`, `{{WORLD}}` and `{{DEPARTMENT}}`. Unknown placeholders fail explicitly. `buildPrompt` appends the dice-consumption instructions only if the template lacks the "Таблица случайных чисел" section. `events.ts` replaces the department text of `events.kubecon` according to the chosen format, and `incubationDepartment` adjusts the targets of `oss.incubation` to the chosen stage.
- `strings.ts` owns the bilingual interface and the difficulty rules; the Russian language rules come from `src/sims/lang-rules.ru.md`, and company legends come through `legends.ts` from `src/sims/companies.ts`. Core, world, departments, language rules, legends and company configuration are loaded with Vite `?raw` imports, which Vitest also handles. Russian Markdown remains the prose owner's source of truth, and scenario premises use its first two sentences verbatim.
- The GM finishes each turn with a closed, line-delimited fence whose info string is exactly `state` and which contains all facts needed to continue, including the turn and the next dice index. The renderer uses the project's Markdown code hook to show it in a compact disclosure without interpreting its contents. The final response must contain a closed `debrief` fence. `hasFence` matches only complete fences and ignores apparent fences nested in other code, and only assistant messages can supply state or complete the section.
- `trimHistory(messages)` is pure: it keeps system messages, the latest assistant message with a complete `state` fence and the last 12 non-system messages, in chronological order without duplicates. Each request supplies one system message with the full built prompt.
- `widget.ts` is the widget. Play starts with a localized request for the opening situation, and settings lock at the first request. New game asks for inline confirmation, aborts any active request, clears the transcript and creates a new seed. Stop keeps the partial text, and stale stream callbacks cannot change a stopped, reset or disposed game. Ctrl/Cmd+Enter sends a decision. If clipboard access fails, a selected read-only textarea appears. The section is completed by the GM's `debrief` fence on the page or, for a game played in another chat, by the explicit self-review button, which needs a move or a written outcome. The default widget uses the shared `AiService`; `mountDeptSim` accepts a small facade-compatible service as its fourth argument for tests, subscribes to configuration changes and aborts and unsubscribes on disposal. All layouts stay within a single 760px column.
- `storage.ts` stores a versioned game under `dt.deptsim.<scenario id>`: options, seed, language, transcript and the exact prompt snapshot, so later prose changes do not silently change an active game. Every `localStorage` access is guarded, invalid saved data is ignored, and a storage failure leaves the game usable in memory. A scenario is shared across its mounts, so showing several copies of the same scenario at once is best avoided (the last saved copy wins).
- `demo.ts` exports `demoScenario` (`demo.deptsim`) for explicit registration by tests only; it is not imported by the engine module or attached to any lesson.

The module plugs in through `module.ts`: it registers the seven department scenarios with `registerDepartmentScenarios()` and exports `defineModule({ widgets: [deptsimWidget] })`. Engine modules are discovered automatically by `src/core/registry.ts`; imports are safe in Node, and no core or AI engine changes are required. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Using it on its own

Run the site locally with `cd web && npm ci && npm run dev` and open any lesson that contains the widget, for example the PR, product, sales or open-source lessons. The simulator also has its own page in the Sandbox section: https://damn.academy/#/sandbox/deptsim. On-page play needs a model connected in the site's settings; without one, the prompt can still be copied or downloaded.

A Markdown lesson embeds the widget with a comment:

```md
<!-- widget: deptsim {"scenario":"sales.dream100"} -->
```

A TypeScript lesson uses a widget section:

```ts
{ id: 'launch-sim', kind: 'widget', widget: 'deptsim', props: { scenario: 'marketing.launch' } }
```

A new scenario is registered by a direct call at the top level of a block's `index.ts`, before its `defineModule` export. The platform's `setup` hooks configure terminal machines and are not general module initialization hooks.

```ts
import { registerScenarios } from '../../engine/deptsim';
import { launchScenario } from './scenarios/launch';

registerScenarios([launchScenario]);
```

The prompt can be built without the widget:

```ts
import { buildPrompt, getScenario } from '../src/engine/deptsim';
import { registerDepartmentScenarios } from '../src/sims/scenarios';

registerDepartmentScenarios();
const prompt = buildPrompt(getScenario('pr.crisis')!, { seed: 42, company: 'stratova', difficulty: 'like-life', turns: 6 }, 'ru');
```

## Tests

- `web/tests/deptsim.test.ts` covers seeded dice, bilingual substitution, history trimming, registration, streaming, completion, clipboard fallback, persistence, export, reset, stop and disposal races, custom and random companies, the long-prompt hint and unavailable storage, using jsdom and a fake AI service.
- `web/tests/deptsim-content.test.ts` checks the Markdown company content (six groups, 27 options, three presets), the registration of all seven scenarios with their turn ranges, prompt assembly for every scenario, language and company mode, and the incubation rules.

```bash
cd web
npx vitest run tests/deptsim*.test.ts --maxWorkers=2
```

Live provider behaviour is intentionally outside these tests, and none of them is gated by an environment variable.

## Contributing

The engine lives in `web/src/engine/deptsim`, and the scenario prose, the world and the companies live in `web/src/sims`. Before sending a change, `npx tsc --noEmit` (`npm run typecheck`) and `npm test` must pass in `web`. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
