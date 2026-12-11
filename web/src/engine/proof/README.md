# proof: the proofreader's trainers

English · [Русский](README.ru.md)

proof holds the four trainers of the proofreader profession that work on the shared text engines: proofreading on screen, punctuation placement, typography and proofreading a layout. Each learner gets a variant seeded by a random id kept in the browser, the exercise and the attempt, so answers cannot be copied from someone else. The texts and the injector come from [textkit](../textkit/README.md), the marks from [textmark](../textmark/README.md), the scores and the dispute log from [refcompare](../refcompare/README.md).

## The trainers

- **Proofreading on screen** (`proof.page`). A text with planted errors. The learner taps a word or a mark, widens the selection, and corrects, deletes or changes the case; tapping the space between words inserts there, with buttons for common marks. The check shows recall, the accuracy of corrections and the score, colours every key item on the text, and lists each error with its rule. A changed word that is not in the Az.js dictionary is flagged as a new spelling error. `rules` with more than one code makes the generator plant one error of every rule first. The Another variant button plants new errors and, when the lesson has several texts, moves to the next one. With `timed` the page waits for the learner to press the start button, then shows the text, counts down and is checked when the time runs out.
- **Punctuation placement** (`proof.punct`). The marks of the chosen rules are taken out, and every place between words is a gap. The learner taps a gap and adds marks from the palette or the keyboard. After the check every gap where a mark stood shows its rule under the text, and tapping a gap shows the expected marks, the learner's and the rule.
- **Typography** (`proof.typo`). The text is turned into a typewriter version: straight quotes, hyphens for dashes, three dots, ordinary spaces. Every quote, hyphen, dot run and space is a slot with a choice of characters; a switch shows invisible characters. typograf with the house rules gives the reference, and the check compares the slots one by one. Texts that need norms typograf does not apply (the minus sign, a number with its unit, the non-breaking space before a dash) are marked `typography: own`: they are set by hand and serve as their own reference. With `rules`, a lesson exercises only the slots of those rules and shows the other characters already set. An en dash between figures also accepts an em dash, and after a two-letter word either space is right. After the check every slot names its rule. Nested quotes in the school pattern, «…«…»…», count as one error: the closing quote of such a pair is accepted, and the opening one carries a note on why typesetting uses quotes of another shape inside guillemets. In the punctuation and typography trainers the Another text button moves to the next text of the lesson.
- **Proofreading a layout** (`proof.layout`). A page proof with fixed line breaks over several pages, from `layouts.ts`. The learner taps a line and picks the type of defect (a widow or orphan, bad hyphenation, words split that must stay together, a dash at the start of a line, a one-letter word at the end of one). A layout may set its own `kinds`: the book page `book` adds a river of spaces running through several lines, an error in a running head, in a folio and in a footnote, and its lines carry a `role` (head, note, folio) that sets their style. Marks of the same kind on the other lines of a found defect (a river crosses three lines) are absorbed and do not count as extra. A defect marked with the right type scores one point; with the wrong type, half a point; a mark on the other line of a split counts; a marked line without a defect lowers precision. After the check a tap on any line explains it, including the correct breaks that only look wrong.

Every result row has a "Dispute" button that saves the learner's argument to the dispute log; the footer counts the entries and downloads them as a file.

## Using it in a lesson

```ts
{ kind: 'widget', widget: 'proof.page', props: { text: 'chekhov-lady-1', count: 6, mix: { orth: 2, 'punct-remove': 2 } } }
{ kind: 'widget', widget: 'proof.page', props: { timed: 300 } }
{ kind: 'widget', widget: 'proof.punct', props: { rules: ['punct.participial', 'punct.adverbial'] } }
{ kind: 'widget', widget: 'proof.typo', props: { text: 'chekhov-fat-thin-1', paragraphs: 2 } }
{ kind: 'widget', widget: 'proof.layout', props: { page: 'bridge' } }
```

`text` picks one text, `texts` offers several, and with neither the learner chooses among all sample texts. `rules` filters by rule code (a prefix ends with a dot), `mix` weighs the fault groups (`orth`, `punct-remove`, `punct-insert`, `gram`, `typo`), `count` or `density` sets the number of errors. The sample page `#/lab/proof` shows the first three trainers. The hidden profession `#/profession/proofreader` hosts module 1 on the proofreader’s job, module 2 on norms and references, module 3 on spelling, module 4 on punctuation and module 6 on typography and layout: every lesson has its theory and a trainer on the course's own texts or on the classic passages. An exercise counts as done from a score of 70.

Each check records an `x.proof.check`, `x.proof.punct`, `x.proof.typo` or `x.proof.layout` event with the text, recall, precision and score, and marks the section done.

## Tests

`tests/proof-widgets.test.ts` (jsdom) fills gaps from the palette and the keyboard, checks them and reads the rule labels, files a dispute, corrects a word on the proofreading page and sees an over-correction, starts the countdown, picks a character in the typography trainer, and checks the registration and the hidden profession. `tests/proof-modules.test.ts` checks that every spelling lesson plants the requested number of errors of its own rules, one of every rule first, and covers the strict ё check, the hand-set typography reference with its rule names, accepted variants and lesson scope, the list faults, and the layout scoring and marking. `tests/proof-m12.test.ts` checks modules 1 and 2 (errors of the asked kinds in every text, the quiz-only module checks that credit the lessons), the book page and the Another text button.

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)). The trainers credit Az.js with the OpenCorpora dictionary (CC BY-SA) and typograf (MIT).
