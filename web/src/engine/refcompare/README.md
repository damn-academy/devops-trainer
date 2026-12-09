# refcompare: scoring an edit against the key

English · [Русский](README.ru.md)

refcompare compares a learner's corrections with the answer key and says what was found, what was missed and what correct text the learner spoiled. It is the `refcompare` engine of the journalist research (`journalist-profession/RESEARCH.md`, section 6.1), shared by the proofreader and journalist professions. It also keeps the dispute log, where a learner who thinks the key is wrong writes why.

## What it can do

- Score marks against a key (`score.ts`, `scoreMarks`). Key items and learner marks that touch each other form a component, and the component is judged by its result, not by the shape of the marks: the learner's text in the component window is compared with every text the key accepts there. Replacing the whole word «течении» and replacing only its last letter are the same fix; so are «ё» and «е», a non-breaking and an ordinary space, quote styles and spaces around marks (`normalize.ts`). Typography items are compared strictly, because there the character is the point.
- Give each planted error a status: found, found but corrected differently (half credit), or missed. Recall is weighted by severity (critical 2, normal 1, minor 0.5).
- Count over-corrections: a component without planted errors whose text the learner changed. A change on a trap names the trap. A change that alters nothing the key cares about (ё for е, a deleted optional comma) is neutral and costs nothing. Precision is the share of the learner's corrections that were right; the score is recall times precision, 0–100.
- Score slots (`gaps.ts`, `scoreSlots`) for the punctuation gaps and the typography trainer: correct, missed, wrong, extra (a mark where none belongs), and optional gaps that may stay empty.
- Keep the dispute log in the browser (`disputes.ts`): the exercise, the seed, the key item, the shown text, the learner's version, what the key expects and the learner's argument. The learner downloads the log as a file; course authors read it and extend the accepted variants, so the key grows from disputes. Nothing is sent anywhere.

## How journalism trainers reuse it

A copy-desk exercise in journalism is the same pair: a text with planted faults (textkit) and the learner's marks (textmark). `scoreMarks` scores it unchanged, and headline style rules become key items with their own rule codes. For "cut to length" exercises, where many edits are right, a trainer supplies several reference edits as `accept` variants of one component.

## Tests

`tests/refcompare.test.ts` covers equivalent fixes (whole word, one letter, a wider span, ё), insertions with or without the space, half credit, optional marks, over-correction and traps, strict typography, a mark that covers two errors, slot scoring and the dispute log.

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)).
