# textkit: annotated Russian texts and the error injector

English · [Русский](README.ru.md)

textkit is the shared text library of the proofreader profession and of the journalist profession. It stores a clean Russian text together with machine-readable notes: the rule behind every punctuation mark, the grammar of every word, and the wrong forms each word can take. From such a text the seeded injector makes a learner's own variant with planted errors and writes the answer key as it goes, so nobody types keys by hand and no two learners see the same errors. The library has no widget of its own; the trainers of [engine/proof](../proof/README.md) use it, and the scoring lives in [engine/refcompare](../refcompare/README.md).

## What it can do

- Split text into words, marks and spaces with stable offsets (`tokenize.ts`). Hyphenated words and words with an apostrophe stay whole («по-своему», «флёр-д’оранжем»), three dots are one mark, and non-breaking spaces are kept.
- Name the rule behind every mark, spelling class and typography fault with a code from one catalogue (`rules.ts`): `punct.participial`, `orth.nn`, `gram.government`, `typo.dash` and about forty more. A code is a dotted path, so a filter like `punct.` selects a family.
- Plant errors from a seed (`inject.ts`): spelling by rule class, removal of marks by rule code, wrong commas in prepared places, agreement and government errors, typography faults. Each planted error remembers the original text, and `restore(variant)` gives the clean text back.
- Build the punctuation exercise (`gaps.ts`): the marks of chosen rules leave the text, and each place between words becomes a gap that knows which marks stood there and why.
- Make the typewriter version of a text and the typograf reference for the typography trainer (`typography.ts`).
- Look up words in Az.js with the OpenCorpora dictionaries (`morph.ts`): lemma, part of speech, grammemes, inflection and "is this a dictionary word". In the browser the library and its 11 MB of dictionaries load only when a trainer first needs them, and the service worker does not precache them.

## The annotation format

A clean text lives as Markdown with front matter in `samples/<id>.md`. The pipeline writes the annotation next to it as `samples/<id>.json`, format `textkit/1` (`types.ts`, `AnnotatedText`). Offsets are UTF-16 code units into `text`, end exclusive.

| Field | Meaning |
|---|---|
| `id`, `title`, `source` | Identity and provenance: author, work, year, URL, licence, edition note. |
| `sample` | `true` for placeholder texts that the course's own texts will replace. |
| `text` | The clean text after house typography (typograf), paragraphs separated by a blank line. |
| `words[]` | `{s, e, lemma, pos, gr, guess?}` for every word: OpenCorpora part of speech and grammemes of the most likely parse; `guess` when the analyser guessed by the suffix. |
| `punct[]` | `{s, e, mark, rule, optional?, alt?, pair?}` for every mark of the text, without exception; `optional` marks may be left out, `alt` lists other marks the norm accepts in the same place (a dash where the author put a comma), and paired marks around one construction share a `pair` id so that a learner's choice in both places must form one variant (`alt[i]` of every mark of the group is variant *i*). |
| `candidates[]` | `{s, e, rule, wrong[]}`: a span that can carry a spelling or grammar error of the class `rule`, with wrong forms already checked against the dictionaries. |
| `inserts[]` | `{at, mark, rule}`: a place where inserting the mark is an error (`punct.extra.subject-predicate`, `punct.extra.single-and`). |
| `fragile[]` | `{s, e, why, accept?}`: spans the injector never touches, because variants are acceptable or the case is disputed; `accept` lists today's spelling of an old form kept from the source, and the key accepts it as an equal correction. |

The answer key that the injector produces is a list of `KeyItem` in offsets of the shown text: `kind` is `error`, `optional` (either way is right) or `trap` (correct text that looks wrong, for counting over-corrections); `accept` lists every text that may stand in the span after the correction; `severity` weighs the item in recall.

## The annotation pipeline

`scripts/textkit-annotate.mjs` turns a clean text into its annotation. It needs the Az.js dictionaries and Hunspell `dictionary-ru`, so it runs in the build pod, not on a laptop:

```sh
cd web
npm run annotate:texts            # all samples
node scripts/textkit-annotate.mjs --check   # fail if a JSON is out of date
```

For each `samples/<id>.md` the pipeline:

1. Applies the house typography with typograf and reports any change other than spaces, so the clean text and the typography reference agree. A text with `typography: own` in its front matter is set by hand and skips this step; the flag passes into the JSON, and the typography trainer then uses the text itself as the reference.
2. Parses every word with Az.js.
3. Gives every mark a rule code from heuristics over the words around it: the conjunction or relative word after a comma, a participle or adverbial participle that opens or closes a phrase, a dash at the start of a dialogue line, and so on (`pipeline/annotate.ts`).
4. Takes overrides from `samples/<id>.rules.yaml` where the heuristics cannot decide. An override names the place by its text with a caret: `{ at: "один толстый‸, другой", rule: punct.asyndetic-comma }`; `fragile` and `skip` take two carets around a span. A `punct` override may add `optional: true`, `alt: ["—", ";"]` and `pair: <id>`; a `fragile` override may add `accept: [...]`. An anchor that does not occur exactly once fails the run. The injector plants an ordinary space for a non-breaking one only when the trainer passes `invisible: true`, because only then can the learner see it.
5. Prepares spelling and grammar candidates by class (Н and НН, НЕ with verbs and adjectives, ПРЕ- and ПРИ-, -ТСЯ and -ТЬСЯ, hyphens, capital letters of names, derived prepositions, agreement, government after a preposition). A one-word wrong form enters only if neither Hunspell nor Az.js knows it as a word. Hand-made candidates come from `candidates: [{ at, rule, wrong: [...] }]` in the overrides, with the right form between two ‸ marks (U+2038); they are checked against the dictionaries the same way, and `force: true` admits a wrong form that happens to be a real word (a lowercase name, a list item with a capital).
6. Marks the places for wrong commas.
7. Prints a report: marks without a rule (the run fails), bad anchors, and words both dictionaries lack.

The person who checks the annotation reads the report and the JSON diff, which has one line per word, mark and candidate, and fixes the overrides until the rules are right. The test `tests/textkit-pipeline.test.ts` reruns the pipeline on every sample and fails if the committed JSON differs, so an annotation cannot drift from its source or be edited by hand.

## Sample texts

Phase 0 ships three short public-domain passages in modern spelling, marked `sample: true`: the opening of Tolstoy's «Анна Каренина», the opening of Chekhov's «Дама с собачкой» and of «Толстый и тонкий». They come from Wikisource editions; the source and the restored ё are recorded in each file. The course's own clean texts replace them.

## Using it from code

```ts
import { inject, restore, exerciseSeed } from './inject';
import { buildGapExercise } from './gaps';
import { textById } from './samples';

const text = textById('tolstoy-anna-1')!;
const variant = inject(text, { seed: exerciseSeed(learnerId, 'proof.page:tolstoy-anna-1'), count: 6, mix: { orth: 2, 'punct-remove': 2 } });
restore(variant) === text.text;           // true: the key is complete
const gaps = buildGapExercise(text, { rules: ['punct.participial', 'punct.adverbial'] });
```

## Shared with the journalist profession

The journalist research (`journalist-profession/RESEARCH.md`, section 6.1) names two shared engines, `textmark` and `refcompare`; they are built as [engine/textmark](../textmark/README.md) and [engine/refcompare](../refcompare/README.md) on top of this library. A journalism trainer reuses textkit for its own texts in the same way: copy-desk exercises are an annotated text plus injected errors, and headline style rules become rule codes in `rules.ts` under a new area.

## Tests

`tests/textkit.test.ts` checks the tokenizer, the sample annotations (every mark has a known rule, every offset points at its text), the injector (the same seed gives the same variant, the key restores the clean text for 150 seeds per text, errors never touch, rule and group filters, fragile spans) and the typography reference. `tests/textkit-pipeline.test.ts` loads the real dictionaries and reruns the pipeline. Both run with `npm test`.

## Licences

Az.js is MIT; its OpenCorpora dictionaries are CC BY-SA, credited in the trainers. typograf is MIT. nspell is MIT and `dictionary-ru` (Alexander Lebedev's Hunspell dictionary) is BSD-style; both are used only by the pipeline. The code of this engine is under the Apache License 2.0 ([LICENSE](../../../../LICENSE)).
