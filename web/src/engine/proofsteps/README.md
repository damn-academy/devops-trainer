# Proofs from steps

English · [Русский](README.ru.md)

This engine checks proofs that the learner builds from steps. The mathematics course (csmath) uses it from its first module onwards, wherever a lesson asks for a proof rather than a number. A lesson uses the widget `proofsteps` with one of five modes, and each mode follows a published method. The engine `proof` belongs to the proofreader trainers and has nothing to do with this one.

## Files

| File | What it holds |
|---|---|
| `blocks.ts` | Proof blocks: the dependency graph with "all of" and "any of" needs, groups, distractors, the first wrong line and partial credit by edit distance |
| `steps.ts` | Numbered steps with a justification each, after Lamport |
| `induction.ts` | The induction template of Stanford CS103 |
| `logic.ts`, `fitch.ts` | Formulas of first-order logic and Fitch-style natural deduction with the rules of forall x: Calgary |
| `finderror.ts` | Finding the wrong step of a false proof and naming the reason |
| `algebra.ts`, `equation.ts` | Expressions, equivalence by evaluation at random points, equations with functions defined by recursion |
| `facts.ts` | Facts in `dt.facts/v1`, scope `proofsteps` |
| `widget.ts`, `proofsteps.css`, `module.ts` | The lesson widget |

## Proof blocks

The method comes from Poulsen, Viswanathan, Herman and West, "Proof Blocks: Autogradable Scaffolding Activities for Learning to Write Proofs" (ITiCSE 2022, doi:10.1145/3502718.3524774), and from Poulsen, Kulkarni, Herman and West, "Efficient Feedback and Partial Credit Grading for Proof Blocks Problems" (AIED 2023, arXiv:2204.04196). The author of a problem lists the lines and, for each line, the lines it rests on; a need is either "all of" or "any of", so two routes through one proof are written once. The learner's order passes when every line stands after the lines it needs, no distractor is used, the lines of a group stand together, every line is needed for the goal and the goal comes last. Any order that satisfies the graph passes, not only the author's. When the order fails, the check names the first wrong line and why, and gives partial credit as (n − d) / n, where n is the length of the nearest correct proof and d the number of insertions and deletions needed to reach it. The distance is computed as in the second paper, through the largest set of the learner's lines that a correct proof can keep in order (a maximum matching in a bipartite graph). No PrairieLearn code is used.

## Steps with justifications

The format follows Leslie Lamport, "How to Write a 21st Century Proof" (2012): every step is a statement with a number and a justification, and a justification names the earlier steps, the assumption, a definition or a known fact it uses. A statement is chosen from the problem's list or written as an equation; a written equation is checked mechanically against the cited steps, definitions and the induction hypothesis. Citing a later step, a step that was not proved or a wrong statement fails at that step. Nested levels of Lamport's format are not implemented yet.

## The induction template

The template follows the "Guide to Induction" of Stanford CS103: define the property P(n), announce the induction and its range, prove the base case, assume P(k) and prove P(k + 1), conclude. The inductive step is a chain of equalities from the left side of P(k + 1) to its right side, and each link is justified by algebra, by the definition or by the hypothesis. Functions such as S(n) are opaque to the check: S(k) has no value until the hypothesis rewrites it, so a chain that does not use the hypothesis cannot reach the closed form. Assuming P(k + 1) instead of P(k) is caught as the classic mistake.

## Natural deduction

The rules are those of the textbook "forall x: Calgary" by P. D. Magnus, Tim Button, Robert Trueman and Richard Zach (Open Logic Project, CC BY 4.0, forallx.openlogicproject.org): the basic rules of truth-functional logic (R, ∧I, ∧E, ∨I, ∨E, →I, →E, ↔I, ↔E, ¬I, ¬E, X, IP), the derived rules (DS, MT, DNE, LEM, DeM), the quantifier rules (∀E, ∀I, ∃I, ∃E, CQ) and identity (=I, =E). The check follows the book on citations (a closed subproof is cited only as a whole) and on the restrictions of ∀I and ∃E. Formulas can be typed in ASCII: `~ & v -> <-> # Ax Ex`. A problem may restrict the rules it allows.

## Finding the error

The learner reads a false proof, chooses the wrong step and names the reason, either from a list or in their own words; free text is matched against key phrases in both languages.

## Facts

The widget reports `proofsteps.{mode, problem, attempts, pass, score, first, lines, passed}`. A lesson's default goal is `proofsteps.passed has '<problem id>'`.

## Showcase

The hidden lesson `proofsteps-demo.tour` shows every mode; `tests/proofsteps-engine.test.ts` and `e2e/plane-proof-demos.spec.ts` check it.
