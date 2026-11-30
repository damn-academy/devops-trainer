# Vim and Emacs keyboard shortcut trainer

English · [Русский](README.ru.md)

This engine lets a learner practise Vim and Emacs commands in a small editor on the page, without starting a real machine. A drill gives a start text with the cursor at a given place and a goal in words; the learner edits the text, and the check compares the result with the target: text, cursor, registers and the kill ring, never the keys that got there. The same engine has two uses. On a computer it is the **Vim and Emacs keyboard shortcut trainer**: the learner presses real keys on a physical keyboard in a lightweight editor with a Vim mode or an Emacs layer, and builds the habit of the shortcuts. On touch devices it is shown as the **Vim and Emacs command walkthrough**: it explains what each command does, the special keys (Esc, Ctrl, Meta) are on-screen buttons, and the shortcut habit itself is built later at a keyboard. The real editors stay in the lesson's terminal (the `lab-editors` machine of the [v86 engine](../v86/README.md)); the widget labels itself as a key trainer, not as Vim or Emacs.

## What it can do

- Run drills of two engines: `cm-vim` is CodeMirror 6 with `@replit/codemirror-vim`, and `cm-emacs` is CodeMirror 6 with the trainer's own Emacs layer (`emacs.ts`).
- Check the state, not the keys (`check.ts`): any correct way passes. The only key-based condition is `noArrows`, which fails a drill when an arrow key was used. The number of keys is feedback compared with the reference solution, never a pass condition.
- Explain a mismatch in words ("What is off?"): the first line where the text differs, the cursor position as line:column, a register's content or the head of the kill ring.
- Show a key bar under the editor with Esc and Ctrl, plus Meta for Emacs drills. Ctrl and Meta are sticky: tap, then type a letter. The same bar helps on a computer when the browser takes a shortcut for itself (Ctrl-W closes the tab). Vim drills have no arrows on the bar.
- Show, after a pass, what the drill trained and where it is in the real editor (the drill's `explain` text).
- Ship ten sample drills (`drills.ts`): six for Vim (`vim.d2w`, `vim.ci-quote`, `vim.dot`, `vim.register`, `vim.macro`, `vim.block`) and four for Emacs (`emacs.words`, `emacs.kill-yank`, `emacs.yank-pop`, `emacs.transpose`). Courses bring their own drills inline.

The Emacs layer binds `C-a`, `C-e`, `C-f`, `C-b`, `C-n`, `C-p`, `M-f`, `M-b`, `M-<`, `M->`, `C-d`, `M-d`, `M-DEL`, `C-k`, `C-w`, `M-w`, `C-y`, `M-y`, `C-SPC`, `C-x C-x`, `C-x h`, `C-t`, `M-t`, `C-x r s`, `C-x r i`, `C-u`, `C-g` and undo on `C-/`, `C-_` and `C-x u`. It leaves out on purpose what the course does in the real Emacs: the minibuffer, modes and syntax tables (words are letters and digits, as in `fundamental-mode`), Lisp, windows, Emacs undo (`C-/` is CodeMirror's linear undo), rectangles and search. The Vim layer has known differences from real Vim, pinned in the tests: `j` on the last line and `k` on the first line move the cursor where Vim stays, the cursor after a block insert is one column to the right, and a macro register holds only the commands, not the typed text.

## How it works

- `types.ts` holds the shapes as pure data, so the catalog and checks load in Node without the editor: `Drill` (id, engine, title, task, `start`, `target`, `solution`, `noArrows`, `explain`), `DrillState`, `DrillTarget`, `DrillVerdict`. A cursor is a 0-based line and a 0-based column in UTF-16 code units.
- `keys.ts` parses a solution in the editor's own notation, so it can be pasted into the real editor unchanged: Vim key notation as in `:normal` (`d2w`, `ci"new<Esc>`, `<C-v>jj`) and Emacs `kbd` notation (`C-k C-k C-n C-y`, `M-f`, `RET`, `SPC`).
- `session.ts` creates one CodeMirror view with the chosen layer (`createSession`), feeds it keys (`press`) and reads back a `DrillState` (`state`). `applyDrill(engine, start, keys)` does the same headless, for tests and for comparison with the real editors.
- `emacs.ts` is the Emacs layer (`EmacsMachine`), with its kill ring and registers kept per view; `chordFromEvent` turns a keyboard event into a chord. The `@replit/codemirror-emacs` package was evaluated and not taken: its kill ring is a shared module-level array that a drill can neither reset nor read, and its word motions, `C-t` and `M-w` differ from Emacs.
- `check.ts` — `checkDrill(drill, state, { usedArrows })` and `budgetNote(used, best)`.
- `widget.ts` — `mountEditorDrill` (the lesson widget) and `mountDrillsPage` (the sample page). Text typed on a phone arrives without a usable `keydown`, so armed chords and Emacs typing are taken from the input events.

### Verification against the real editors

The trainer is never the reference. `session.ts` describes how every drill is replayed in the real editors of the `lab-editors` image: Vim with `vim -Nu NONE -i NONE -Es` and `:exe "normal" …` (drills that record a macro with `q` go through typed keys with `vim -s`), Neovim with `nvim --headless --clean`, and Emacs with `emacs -Q --batch` and `execute-kbd-macro`. A test compares the result with `applyDrill` and with the target in every field the target names. A drill whose trainer state differs from the real editor is removed from the set; the reference is never edited to match the trainer. According to `drills.ts`, on 28.11.2026 every sample solution was replayed in Vim 9.0 and GNU Emacs 28.2 and gave the same text, cursor, registers and kill ring as the trainer in every field its target checks.

### How it plugs into the platform

`module.ts` exports `defineModule({ widgets })`; engine modules are discovered automatically by `src/core/registry.ts`. It registers the widget `editor.drill` and the page widget `lab:editor-keys` through `lazyWidget` from `../v86/lazy.ts`, so CodeMirror and the Vim layer load only when one of them mounts. The contract is in [web/CONTRACTS.md](../../../CONTRACTS.md) under "Key trainer".

## Using it on its own

From `web/`:

```sh
npm ci
npm run dev    # then open http://localhost:5173/#/lab/editor-keys
```

The page `#/lab/editor-keys` shows all sample drills; no lab image is needed. In the site's Sandbox section the engine has its own page: https://damn.academy/#/sandbox/editor-drill.

In a lesson the trainer is a widget section:

```ts
{ kind: 'widget', widget: 'editor.drill', props: { drill: 'vim.d2w' } }
{ kind: 'widget', widget: 'editor.drill', props: { drills: ['emacs.kill-yank', 'emacs.yank-pop'] } }
{ kind: 'widget', widget: 'editor.drill', props: { set: 'vim' } }
{ kind: 'widget', widget: 'editor.drill', props: { items: [/* a course's own Drill objects, one engine */] } }
```

From code, the pure parts work without the page:

```ts
import { applyDrill } from './session';
import { checkDrill } from './check';
import { drillById } from './drills';

const drill = drillById('vim.d2w')!;
const state = applyDrill(drill.engine, drill.start, drill.solution);  // needs a DOM: document or jsdom
const verdict = checkDrill(drill, state);                              // { ok, mismatches }
```

## Tests

`tests/editor-drill.test.ts` (jsdom) checks the key notation, that the check reads the state and not the keys, every sample drill against its target with its reference solution, the Emacs layer, the known differences from the real editors and the lazy registration. It runs with `npm test`. The comparison with the real Vim and Emacs is done by the trace builder described in `session.ts` on the `lab-editors` image, outside `npm test`.

## Contributing

The code lives in `web/src/engine/editor-drill`. A new drill enters the set only after its solution has been replayed in the real editor and gave the target state; if the trainer disagrees with the editor, the drill goes, not the reference. Before sending a change, `npm run typecheck` and `npm test` must pass. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0 ([LICENSE](../../../../LICENSE)). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
