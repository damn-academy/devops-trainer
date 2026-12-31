# Quiz engine

English · [Русский](README.ru.md)

The quiz engine holds everything the platform uses to ask questions and to decide what a learner knows: the question widgets of lessons, their grading, spaced review on FSRS, the placement check "show what you already know", practical exams and the rubric used for spoken and written answers graded by a model. Quizzes in lessons teach rather than measure: a retry is free, the feedback explains the chosen distractor instead of saying "wrong", and only the first attempt goes into progress. Placement and exams use the same items without feedback.

## What it can do

- Eight item kinds, defined as `QuizItem` in `src/core/types.ts`: `mcq` (one answer), `multi` (several answers), `order` (put steps in order with Up and Down buttons or arrow keys), `match` (pair items), `fill-command` (type a command), `predict-output` (type or choose what a command prints), `bugfind` (click the line with the bug) and `label` (place labels on a diagram).
- `fill-command` items with a check and `predict-output` items are graded on a fresh simulated machine, so the reference is what the simulator really does and does not drift from it.
- Confidence is a scale from 1 to 3 (`Confidence` in `src/core/types.ts`: guessing, "I think so", "I know"). The quiz widget no longer shows confidence marks (commit `32cac27`) and records every answer with confidence 2; the scale remains in the data model, in the FSRS rating rules and in placement scoring.
- Spaced review on FSRS through the `ts-fsrs` library, with one card per concept rather than per question, a target retention of 0.9 and a daily budget of up to 15 minutes or 30 cards. Easily confused concept pairs are put next to each other on purpose (`CONFUSABLE`), and items that need a wide screen are skipped on a phone.
- The placement check: 80% of the tasks, rounded up, and every key task must be solved; a right answer marked "guessing" does not count; failed tasks become gaps (concepts whose lessons open even at the claimed level) instead of a silent downgrade; a retake is allowed after 72 hours with another variant, two attempts in all. A placement task is a quiz item, a sandbox task checked by the state of the machine, or a practical task in an engine widget (`kind: 'widget'`: a code editor, a Turing machine, a lambda reducer) that counts once the widget completes, which an engine widget does only when all its goals pass (`src/app/placement-widget.ts`).
- Practical exams: a variant picked from task pools by a seed, a score with weights and critical tasks, a minimum share of practice weight on tasks beyond the course (10% for beginners, 15% for intermediate and 20% for experienced learners), a retake gate of 24 hours and an exam protocol.
- One rubric schema for the whole product: criteria scored from 0 to 3 with anchors (`INTERVIEW_RUBRIC`, `DRILL_RUBRIC`). A score above 1 counts only with evidence, that is a quote that matches the transcript within a word-level Levenshtein distance of 0.15 of the quote length; otherwise the score drops to 1 and is marked "not confirmed". The same file has the local text checks of the career trainers: filler words, apologies, concreteness, speaking time at 130 words per minute, the share of commands and the four parts of an answer (what, why, how, when).

## How it works

- `render.ts` exports `mountQuiz(root, item, ctx)`. `QuizCtx.context` is `lesson`, `review`, `placement` or `exam`; feedback is shown by default only in lessons and review. Each answer is recorded as a `quiz.answer` event with the item, correctness, score, confidence, whether it was the first attempt, the concepts and the context. Option order is shuffled deterministically by `shuffle.ts`, which never returns the original order for two or more options.
- `grade.ts` holds the pure graders `gradeMcq`, `gradeMulti`, `gradeOrder`, `gradeMatch`, `gradeBugfind` and `gradeLabel`, and the asynchronous `gradeFill` and `gradePredict`, which run the simulated machine from `engine/terminal/shell`. `sameCommand` compares a command line by the words the shell hands to the program, with a JSON argument compared by its parsed value, and `normalizeOutput` makes the output comparison tolerant to spacing.
- `fsrs.ts` rebuilds the review schedule as a pure replay of the event log: `lesson.done` creates the card, a passed `placement.result` creates it with a later first review, and every `x.review.grade` event moves it. Nothing about the schedule is stored apart from the log, so changing the parameters later re-plans everything. `ratingFor` maps an automatic grade to an FSRS rating: a mistake is Again; right with a hint, slower than twice the format's time norm or while guessing is Hard; right in less than half the norm with "I know" is Easy; otherwise Good. Time norms per format are in `FORMAT_SECONDS` (30 seconds for `mcq`, up to 90 for a task). `buildCards`, `dueCards`, `recall`, `forecast`, `pickCandidate`, `buildQueue` and `queueMinutes` build the queue of the review page.
- `placement.ts` and `exam.ts` are pure functions for the placement check and exams; the pages `src/app/exam-placement.ts` and `src/app/exam-page.ts` render them, and the sandbox checks each exam task by the state of the machine.
- `rubric.ts` holds the rubric schema, `parseGrader` for the grader's answer `criteria[{id, score, evidence, note}]`, `matchQuote`, `verifyScores` and the local text checks.
- `review.ts` renders reference answers in completed assessment reports; they are never shown during a task.

The folder has no `module.ts`: blocks register their items through the `quiz` field of `defineModule`, lessons show them in `quiz` sections, and the pages in `src/app` (`sections.ts`, `review-page.ts`, `exam-placement.ts`, `exam-page.ts`) import the engine directly. The content linter (`lintQuizItem` in `src/core/lint.ts`) checks the items. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md); the design sources are [`design/01-andragogy.md`](../../../../design/01-andragogy.md) (§4, §12, §14), [`design/08-multimedia-engine.md`](../../../../design/08-multimedia-engine.md) §3.10 and [`design/10-assessment-career.md`](../../../../design/10-assessment-career.md).

## Using it on its own

Run the site locally with `cd web && npm ci && npm run dev`. Quizzes appear at the end of lessons, the review queue is at `http://localhost:5173/#/review`, a block's placement check at `#/block/<id>/placement` and a block exam at `#/exam/<id>`. The engine has its own page in the Sandbox section: https://damn.academy/#/sandbox/quiz.

A block declares items and a lesson section lists them:

```ts
const quiz: QuizItem[] = [
  { id: 'demo.q1', kind: 'mcq', prompt: bi('…', '…'), concepts: ['demo.pipe'],
    options: [{ id: 'a', text: 'ls', correct: true }, { id: 'b', text: 'cat', why: bi('…', '…') }] },
];
// in the lesson: { id: 'quiz', kind: 'quiz', items: quiz.map((q) => q.id) }
export default defineModule({ quiz, lessons });
```

The graders and the scheduler are plain functions and can be called from any TypeScript code:

```ts
import { gradeMcq } from '../src/engine/quiz/grade';
import { buildCards, dueCards, ratingFor } from '../src/engine/quiz/fsrs';
import { scorePlacement } from '../src/engine/quiz/placement';
import { matchQuote, verifyScores } from '../src/engine/quiz/rubric';
```

A working set of items is in `web/src/blocks/demo/index.ts`.

## Tests

- `web/tests/quiz.test.ts` checks grading and runs the demo block's items against the simulator.
- `web/tests/quiz-clarity.test.ts` and `web/tests/quiz-position-balance.test.ts` check item wording and the position of the right answer after shuffling.
- `web/tests/career-assessment.test.ts` covers FSRS, the rubric, placement and exams; `web/tests/career-block.test.ts`, `web/tests/career-round2.test.ts`, `web/tests/iac-placement.test.ts`, `web/tests/containers-content.test.ts`, `web/tests/linux-real.test.ts` and `web/tests/networks-real.test.ts` check placement and exams of individual blocks.
- `web/tests/dom.test.ts`, `web/tests/platform-round2.test.ts`, `web/tests/devops-v10-fixes.test.ts` and `web/tests/devops-v11-fixes.test.ts` mount the widget in jsdom.
- `web/tests/quiz-length-audit.test.ts` writes a report of item lengths to the file named in `QUIZ_LENGTH_REPORT` when that variable is set.
- `web/e2e/smoke.spec.ts` answers quiz items in a browser (`npm run test:e2e`).

```bash
cd web
npx vitest run tests/quiz.test.ts tests/career-assessment.test.ts
```

## Contributing

The engine lives in `web/src/engine/quiz`, and the items live in the blocks under `web/src/blocks`. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`; `npm test` also runs the content linter over every registered item. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
