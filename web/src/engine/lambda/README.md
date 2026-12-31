# Lambda reducer

English · [Русский](README.ru.md)

This engine reduces terms of the untyped lambda calculus step by step. The intro course (csintro) uses it in the module on the lambda calculus, where the learner computes with Church numerals and booleans, meets a term without a normal form and compares two orders of evaluation. A lesson uses the widget `lambda`.

## Files

| File | What it holds |
|---|---|
| `term.ts` | Terms, the parser (`λ` or `\`, several parameters `λx y.`, names of definitions in capitals and numerals), `show`, free variables, capture-avoiding substitution with visible renaming, de Bruijn indices for equality up to renaming, Church numerals |
| `library.ts` | The library of definitions: I, K, TRUE, FALSE, IF, AND, OR, NOT, SUCC, PLUS, MULT, POW, PRED, SUB, ISZERO, PAIR, FST, SND, Y, Z, OMEGA, and numerals up to 1000 |
| `reduce.ts` | Finding redexes, contracting one, `normalize` in normal or applicative order, recognising a normal form |
| `check.ts` | Checking the learner's definitions |
| `facts.ts` | Facts in `dt.facts/v1`, scope `lambda` |
| `widget.ts`, `lambda.css` | The lesson widget |

## Terms and substitution

Terms keep their variable names, because the learner reads names, not numbers. Substitution renames a bound variable when the argument has a free variable of the same name, and returns the renamings it made, so the caption can say which variable was renamed and why. Two terms are compared after translation to de Bruijn indices, so λx.x and λy.y are equal.

## Definitions

A definition such as PLUS or 3 stays folded while its body is in normal form and nothing applies it, so the line stays readable. A step unfolds a definition when it stands in the place of a function or when its body has no normal form (Y, Z, OMEGA). Unfoldings are counted apart from beta steps, and the learner can unfold any definition by clicking it. A normal form is recognised against the library and the learner's definitions up to renaming: “This is 5”, “This is FALSE, 0”.

## Orders of evaluation

Normal order contracts the leftmost outermost redex, also under λ; if a term has a normal form, normal order reaches it. Applicative order evaluates arguments before substituting them: it first reduces the term to weak normal form call by value (the leftmost innermost redex, not under λ) and then continues inside the bodies of λ. Under applicative order `Y f` loops and `Z f` works, which the tests show with factorial. `normalize` stops at 10,000 beta steps or 50,000 nodes and notices a term that reduces to itself, such as Ω = (λx.x x) (λx.x x).

## Checks and facts

A task (`LambdaTask`) names the definitions the learner writes, the library names allowed and test expressions with expected normal forms, such as `SQUARE 3` → `9`. The check reduces each expression in normal order and compares the result with the reference up to renaming. A definition may not refer to itself; recursion goes through Y or Z. The facts scope `lambda` holds `term`, `steps`, `unfoldings`, `normal`, `recognized`, `strategy`, `passed` and `tasks`.

## Sources and licence

The code is written anew under the repository's licence. Alonzo Church, *An Unsolvable Problem of Elementary Number Theory*, American Journal of Mathematics 58(2), 1936 (<https://doi.org/10.2307/2371045>); *The Lambda Calculus* in the Stanford Encyclopedia of Philosophy (<https://plato.stanford.edu/entries/lambda-calculus/>). The demo lesson is `blocks/lambda-demo`.
