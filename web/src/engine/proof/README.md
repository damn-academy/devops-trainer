# proof: the proofreader's trainers

English · [Русский](README.ru.md)

proof holds the three trainers of the proofreader profession that work on the shared text engines: proofreading on screen, punctuation placement and typography. Each learner gets a variant seeded by a random id kept in the browser, the exercise and the attempt, so answers cannot be copied from someone else. The texts and the injector come from [textkit](../textkit/README.md), the marks from [textmark](../textmark/README.md), the scores and the dispute log from [refcompare](../refcompare/README.md).

## The trainers

- **Proofreading on screen** (`proof.page`). A text with planted errors. The learner taps a word or a mark, widens the selection, and corrects, deletes or changes the case; tapping the space between words inserts there, with buttons for common marks. The check shows recall, the accuracy of corrections and the score, colours every key item on the text, and lists each error with its rule. A changed word that is not in the Az.js dictionary is flagged as a new spelling error. With `timed` the page counts down and is checked when the time runs out.
- **Punctuation placement** (`proof.punct`). The marks of the chosen rules are taken out, and every place between words is a gap. The learner taps a gap and adds marks from the palette or the keyboard. After the check every gap where a mark stood shows its rule under the text, and tapping a gap shows the expected marks, the learner's and the rule.
- **Typography** (`proof.typo`). The text is turned into a typewriter version: straight quotes, hyphens for dashes, three dots, ordinary spaces. Every quote, hyphen, dot run and space is a slot with a choice of characters; a switch shows invisible characters. typograf with the house rules gives the reference, and the check compares the slots one by one.

Every result row has a "Dispute" button that saves the learner's argument to the dispute log; the footer counts the entries and downloads them as a file.

## Using it in a lesson

```ts
{ kind: 'widget', widget: 'proof.page', props: { text: 'chekhov-lady-1', count: 6, mix: { orth: 2, 'punct-remove': 2 } } }
{ kind: 'widget', widget: 'proof.page', props: { timed: 300 } }
{ kind: 'widget', widget: 'proof.punct', props: { rules: ['punct.participial', 'punct.adverbial'] } }
{ kind: 'widget', widget: 'proof.typo', props: { text: 'chekhov-fat-thin-1', paragraphs: 2 } }
```

`text` picks one text, `texts` offers several, and with neither the learner chooses among all sample texts. `rules` filters by rule code (a prefix ends with a dot), `mix` weighs the fault groups (`orth`, `punct-remove`, `punct-insert`, `gram`, `typo`), `count` or `density` sets the number of errors. The sample page `#/lab/proof` shows all three trainers. The hidden profession `#/profession/proofreader` hosts module 4 on punctuation: every lesson has its theory and the punctuation trainer, on the course's own sentence sets (homogeneous parts, introductory words, optional marks) or on the classic passages. A lesson counts as done from a score of 70.

Each check records an `x.proof.check`, `x.proof.punct` or `x.proof.typo` event with the text, recall, precision and score, and marks the section done.

## Tests

`tests/proof-widgets.test.ts` (jsdom) fills gaps from the palette and the keyboard, checks them and reads the rule labels, files a dispute, corrects a word on the proofreading page and sees an over-correction, starts the countdown, picks a character in the typography trainer, and checks the registration and the hidden profession.

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)). The trainers credit Az.js with the OpenCorpora dictionary (CC BY-SA) and typograf (MIT).
