# Math answers: formulas, input and checks

English · [Русский](README.ru.md)

This engine draws formulas, takes a math answer from the learner and checks it automatically. The course "Mathematics for computer science" (csmath) uses it for every task with a numeric or symbolic answer. A lesson uses the widget `mathcheck` for a task, the widget `formula` for a displayed formula, and the quiz item of kind `math` inside quizzes and exams. A lesson with `math: true` also typesets `$…$` and `$$…$$` in its text and callout sections.

The hidden showcase lesson `mathcheck-demo.tour` (`/en/lesson/mathcheck-demo.tour`, `/ru/lesson/mathcheck-demo.tour`) has a task of every answer type, the generated tasks and two quiz items.

## Files

| File | What it holds |
|---|---|
| `expr.ts` | The parser of the text notation (implicit multiplication, `sin x`, `sin^2 x`, `|x|`, `log_2 x`, decimal comma, Greek letters, subscripts), the tree, `toText` for SymPy and Algebrite, `toTex` |
| `evaluate.ts` | Evaluation over the reals with domains (outside the domain the value is NaN, odd roots of negatives are real) and the symbolic derivative |
| `latex.ts` | The LaTeX that MathLive produces, converted to the text notation |
| `literal.ts` | Lists, sets, matrices, vectors, intervals and systems written as text |
| `equiv.ts` | Equivalence of two expressions by evaluation at 32 points of the domain |
| `form.ts` | Form rules: expanded, factored (through Algebrite, loaded on first use), no negative powers, no calculus, exact numbers |
| `rational.ts` | Exact rational arithmetic on BigInt and row reduction for kernels |
| `check.ts` | `checkAnswer(spec, text, {seed})` for every answer type, known mistakes, the explanation of a wrong answer in Russian and English |
| `spec.ts` | The task description `MathSpec` and the result `MathResult` |
| `gen.ts`, `rng.ts` | Problem generators run from a seed |
| `tex.ts` | KaTeX, loaded on first use; `$…$` in text |
| `input.ts` | The answer field: MathLive with the phone keyboard and a plain text field, kept in step, with a preview |
| `facts.ts` | Facts in `dt.facts/v1`, scope `mathcheck` |
| `widget.ts`, `mathcheck.css` | The widgets `mathcheck` and `formula` |
| `quiz.ts` | The quiz item `math` for the quiz engine and exams |
| `attached.ts` | `whenAttached`: the heavy parts start loading only for widgets and sections that are on the page |
| `licences.ts` | The short notices of the loaded libraries, kept in the built files |
| `licenses/` | Licence texts of KaTeX, MathLive, Algebrite and big-integer |

## Answer types

`number` (tolerance absolute, relative or in significant figures, percent, exact fractions), `expr` (with variable domains and form rules), `equation` and inequalities, `set`, `tuple` and `vector`, `sequence`, `matrix`, `interval` (unions, points, infinity), `system` (linear systems, including no solution and infinitely many), `antiderivative` (checked by differentiation, a constant is accepted or required), `kernel-basis` (any basis of the kernel), `eigenvector` (any nonzero multiple), `topo-order` (any order consistent with the edges), `counterexample` (a value for which the claim fails), and `predicate` (a check written in TypeScript for answers that do not fit the types above).

Each task may list known mistakes: an answer that a typical wrong step produces, with an explanation. When the learner's answer matches one of them, the widget shows that explanation instead of the general one. Hints open one at a time after wrong attempts.

## How equivalence is decided

Two expressions are equal when they give the same value at 32 points of the domain, and at least 16 of the points must lie inside the domain of both. Every fourth point lies close to a special point of the task (0, ±1 by default, or the task's own), because that is where wrong answers most often agree with the right one. When the values differ, the explanation names a point with a short number and both values there.

Algebrite does not decide equivalence. It treats `log(x^2) = 2*log(x)` as an identity, which is false for negative `x`; the test `mathcheck-engine.test.ts` asserts that Algebrite says so and that the engine rejects `2 ln x` on a domain with negative `x` and accepts it when `x > 0`. Algebrite is used only to tell whether a factored polynomial is factored to the end.

## Generators and the SymPy check

A generator returns the task, the reference answer and its Python twin from a seed; the same seed always gives the same task. The tests `mathcheck-gen.test.ts` run 1000 seeds of every generator: the reference passes the engine's check, the known mistakes fail it, and the difficulty does not wander between seeds. The tests `mathcheck-sympy-part1…4.test.ts` run the same 1000 seeds through SymPy in the shared code runner (`engine/code/node.ts`, Pyodide with the package `sympy`) and fail if SymPy disagrees with any reference answer. Generators live in `problems/*.ts` next to the block that uses them, and the tests find them there.

## Size and lazy loading

Nothing of this engine is in the entry bundle. Measured on the production build with `e2e/mathcheck-bundle.spec.ts` (gzip): the showcase lesson adds 469 kB over a lesson without formulas, of which KaTeX with its CSS and four WOFF2 fonts is 130 kB, MathLive is 219 kB, Algebrite is 83 kB and loads only when a form rule needs it, and the engine with the lesson is 37 kB. A lesson that only shows formulas loads KaTeX alone. The WOFF and TTF copies of the KaTeX fonts are not precached by the service worker.

## Licences

KaTeX 0.19.6 (MIT, Khan Academy and other contributors), MathLive 0.112.1 (MIT, Arno Gourdol) and Algebrite 1.4.0 (MIT, Algebrite contributors) come from npm; Algebrite depends on big-integer (The Unlicense). The licence texts are in `licenses/`, each loader keeps a short notice in the built files (`licences.ts`), and the list is in the repository's `THIRD-PARTY.md`.
