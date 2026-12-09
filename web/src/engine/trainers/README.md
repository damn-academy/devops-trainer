# Course trainers

English · [Русский](README.ru.md)

The trainers engine holds the practice widgets of the business courses (sales, PR, product, events, open source, marketing, finance and metrics) and the task document that every lesson with a written task uses. Where the technical courses check a task by the state of a machine, these courses check written work, decisions and calculations: a model grades a text against an authored rubric, a model plays a visitor at a conference booth, the learner classifies signals or features against an authored answer key, builds a `GOVERNANCE.md` from options, works a funnel model or downloads a spreadsheet template. Each trainer shows a note that it presents one way to assess the work, not a law or the only right answer.

## What it can do

The module registers eight widgets:

- `rubric` grades a text against a rubric with the connected model, for example `{"trainer":"events.cfp-review"}`, `{"trainer":"sales.forwardable"}` or `{"trainer":"pr.crisis-statement"}`.
- `roleplay` plays a visitor at a conference booth (`{"trainer":"events.booth-visitor"}`). The learner chooses a conference and an audience segment, talks to five visitors in turn, each with a hidden role, and can ask for a debrief of the conversation.
  With `{ scenario }` in its props, `roleplay` plays any scenario instead (`scenario.ts`, `scenario-widget.ts`): a character with a hidden goal, the learner's task, language limits for the model, an opening line, lines the character varies by a seeded pick, and the criteria of the debrief. The debrief scores each criterion from 0 to 3, and a score above 1 stands only with a quote that is found in the learner's own turns (`verifyScores` of `engine/quiz/rubric.ts`); a "you said" line the learner never said is dropped. The language school's dialogue drill ends with such a scenario.
- `signal-feed` (`{"data":"sales.signal-feed"}`) shows a feed of buyer signals one by one; the learner marks each as a signal, noise or "needs checking" and writes an action, and at the end the widget lists the misses. Only the classification is scored; the action is kept for the learner's own comparison.
- `boundary` (`{"data":"product.boundary"}`) asks whether each feature belongs to the open or the paid edition and then shows the expected answer, the community's reaction if the feature moved to the paid edition and the reasoning, counting protests (an open feature put into the paid edition) and disputed cases separately.
- `events.roi` is a funnel model of an event: from badge scans or invited target accounts, through contact, meeting and opportunity, to a win. It computes break-even and runs 500 Monte Carlo trials with beta-distributed conversion rates and binomial draws, reporting the median number of opportunities and the probability of paying back the cost.
- `governance` (`{"data":"oss.governance"}`) builds a `GOVERNANCE.md` from one of two options in each group, compares it with the facts of the repository, lists the contradictions and offers three remedies; the section is complete when no contradiction is left.
- `health` (`{"data":"oss.health"}`) asks questions about the health of a project one at a time and reveals each answer after the learner writes their own.
- `template` (`{"file":"<name>"}`) offers a spreadsheet template (`.xlsx`) or a CSV card of the metrics course for download in the lesson language, with a field for the learner's conclusions; the file `ru-intensifiers-lint` instead offers a small Node.js script with a sample and its expected output.

The rubrics, roles and datasets are written in Russian; in the English interface the trainers say so (`TODO(en-trainers)` in `strings.ts`). The model is reached only through the platform's AI service. Without a connected model, the request can still be copied or downloaded and played in a separate chat; the page then does not receive the answer, and the learner finishes with an explicit self-review button.

## How it works

- `model.ts` parses the authored Markdown. `parseTrainers` reads `src/trainers/rubrics.ru.md`, which has four trainers marked `<!-- trainer: id | title -->` with `role`, `rubric` and `output` parts, and `parseData` reads the two datasets of `src/trainers/data.ru.md`. `systemPrompt` joins role, rubric and output with an instruction that the learner's text is data, not instructions. `learnerData` wraps that text in a code fence longer than any run of backticks inside it, so the text cannot close the fence. `copyPrompt` builds the request for a separate chat. The same file holds `verdict`, `boundaryScore`, `breakEven`, `uniqueTargetAccounts`, `simulate` (mulberry32 from `engine/deptsim/model`, seed 42 by default) and `roiDefaults`.
- `events.ts` (`eventVisitor`) rewrites the visitor role for the chosen conference and segment, both for the copied prompt and for the connected model.
- `oss.ts` parses `src/trainers/oss-trainers.ru.md` into the governance options, repository facts and checks, and the project-health questions; `applicableChecks` and `governanceMarkdown` compute the contradictions and the document.
- `widget.ts` exports `mountTrainer(kind, el, props, ctx, service?)` and the `widgets` list. Requests to the model use `maxTokens: 2400`, temperature 0.3 for grading and 0.7 for the role-play, and can be aborted on disposal. A trainer marks its section done through `ctx.complete()`.
- `storage.ts` keeps the last 50 attempts of a trainer under `dt.trainers.<id>` and drafts under `dt.draft.<id>`. Every `localStorage` access is guarded, so unavailable or corrupt storage leaves the widget working. Several blocks and `src/app/shell.ts` reuse `loadDraft` and `saveDraft`.
- `document.ts` (`mountTaskDocument`) is the task document that `src/app/lesson.ts` places under a lesson's written task: a text field pre-filled with a blank form from `document-fields.ts` (`documentTemplate`), a draft saved after every change, a download of the text and a "Finish self-review" button that becomes available once the form is filled in (for some lessons, once a named section is filled in).
- `strings.ts` holds the bilingual interface strings.

The module plugs in through `module.ts`, which calls `defineModule({ widgets })`; engine modules are discovered automatically by `src/core/registry.ts`. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Using it on its own

Run the site locally with `cd web && npm ci && npm run dev` and open a lesson of a business course that contains a trainer. The engine has its own page in the Sandbox section: https://damn.academy/#/sandbox/trainers. Grading and the role-play on the page need a model connected in the site's settings.

A Markdown lesson embeds a trainer with a comment:

```md
<!-- widget: rubric {"trainer":"sales.forwardable"} -->
<!-- widget: governance {"data":"oss.governance"} -->
<!-- widget: template {"file":"cash-13w"} -->
```

The templates are files in `web/public/templates`, generated by `npm run build:templates` (`web/scripts/build-templates.mjs`), in a Russian and an `-en` variant.

The model functions are plain TypeScript and can be called directly, for example to study the funnel model:

```ts
import { breakEven, roiDefaults, simulate } from '../src/engine/trainers/model';

console.log(breakEven(roiDefaults), simulate({ ...roiDefaults, mode: 'invited' }, 42));
```

## Tests

- `web/tests/trainers.test.ts` parses the four trainers and both twenty-row datasets, checks prompt assembly and the fence around hostile text, the boundary scoring, break-even and a reproducible Monte Carlo run, the list of registered widgets, the role-play history and debrief, the signal feed, governance and health, storage failures and the script self-review, using jsdom and a fake AI service.
- `web/tests/oss-trainers.test.ts` checks the parsing of the open-source data and maps every short check name for all 64 governance selections.
- `web/tests/sales-dream100.test.ts`, `web/tests/task-clarity.test.ts` and the business-course suites `web/tests/business-*.test.ts` check how the trainers and the task document appear in lessons.

```bash
cd web
npx vitest run tests/trainers.test.ts tests/oss-trainers.test.ts
```

None of these tests is gated by an environment variable, and none of them calls a real model.

## Contributing

The engine lives in `web/src/engine/trainers`, and the rubrics and datasets live in `web/src/trainers`. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
