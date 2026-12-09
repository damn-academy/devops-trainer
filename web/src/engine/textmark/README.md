# textmark: marking corrections on a text

English · [Русский](README.ru.md)

textmark stores and draws a learner's corrections of a fixed text. It is the `textmark` engine that the journalist research (`journalist-profession/RESEARCH.md`, section 6.1) asks both professions to share. The proofreading trainer of [engine/proof](../proof/README.md) uses it today; the journalism copy desk and a later track-changes editor store the same mark objects.

## What it can do

- Keep corrections as range annotations independent of the rendering (`model.ts`). A `Mark` replaces the text in `[start, end)` with `text`: a deletion has empty text, an insertion has `start === end`, and `kind` (`replace`, `delete`, `insert`, `case`) says which proofreading mark to draw. `applyMarks` gives the corrected text, and `putMark` replaces the marks a new correction overlaps.
- Draw the text as tappable tokens and the corrections as proofreading marks (`view.ts`): struck text with the correction above it, a caret ⁁ with the inserted text, a doubled underline for a change of case, and a sign for a deletion.
- Select by whole tokens, so a phone needs no precise dragging: tap a word or a mark, widen the selection with `widen()` one token at a time, tap the space between words to insert there. On a computer a mouse selection snaps to the words it covers.
- Draw decorations after a check: a class, a tooltip and a click handler on any span, including an empty span at a gap.
- Show invisible characters: non-breaking spaces as ° and ordinary spaces as ·.

The research proposed a CodeMirror layer. The proofreading trainer needed only token selection and marks, so the layer is plain DOM and weighs nothing; a track-changes editor on CodeMirror (`engine/redline` in the plan) can use the same `Mark` objects as its decorations.

## Using it from code

```ts
import { renderMarker } from './view';
import { putMark } from './model';

let marks = [];
renderMarker(el, { text, marks, onSelect: (sel) => { /* show tools for sel */ } });
marks = putMark(marks, { id: 'm1', kind: 'replace', start: 10, end: 17, text: 'течение' });
```

## Tests

`tests/refcompare.test.ts` checks the mark model; `tests/proof-widgets.test.ts` selects a word on the page, types a correction and sees the marks drawn.

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)).
