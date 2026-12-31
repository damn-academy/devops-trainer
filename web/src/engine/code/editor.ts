// The runner's editor: CodeMirror 6 (MIT) with the language of the task,
// auto-indent, bracket matching, history, Tab for indentation and the line
// highlight of the step tracer. Tab inserts an indent, so the keyboard way
// out of the editor is Escape and then Tab within two seconds (a built-in
// of CodeMirror; the page names the combination next to the editor, ДОС-1).

import { defaultKeymap, history, historyKeymap, indentLess, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { bracketMatching, defaultHighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers, type DecorationSet } from '@codemirror/view';
import type { LangId } from './types';

const narrowScreen = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches;

function langExt(lang: LangId): Extension {
  if (lang === 'python') return [python(), indentUnit.of('    ')];
  if (lang === 'typescript') return [javascript({ typescript: true }), indentUnit.of('  ')];
  if (lang === 'javascript') return [javascript(), indentUnit.of('  ')];
  return [];
}

/** Highlight of the line the tracer stands on (and of an error line). */
const setMark = StateEffect.define<{ line: number; kind: 'step' | 'error' } | null>();
const markField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setMark)) continue;
      if (!e.value) deco = Decoration.none;
      else {
        const n = Math.min(Math.max(1, e.value.line), tr.state.doc.lines);
        const line = tr.state.doc.line(n);
        deco = Decoration.set([Decoration.line({ class: e.value.kind === 'step' ? 'code-step-line' : 'code-error-line' }).range(line.from)]);
      }
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Lines a recorded run never reached (the tracer greys them, csintro 5.3). */
const setDim = StateEffect.define<number[]>();
const dimField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setDim)) continue;
      const lines = [...new Set(e.value)].filter((n) => n >= 1 && n <= tr.state.doc.lines).sort((a, b) => a - b);
      deco = Decoration.set(lines.map((n) => Decoration.line({ class: 'code-dim-line' }).range(tr.state.doc.line(n).from)));
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export interface CodeEditor {
  view: EditorView;
  get(): string;
  set(text: string): void;
  setLang(lang: LangId): void;
  mark(line: number | null, kind?: 'step' | 'error'): void;
  /** Grey these lines (an empty list clears). */
  dim(lines: number[]): void;
  insert(text: string): void;
  /** Remove one indent level from the current line (Shift+Tab; the phone's «⇤» key). */
  outdent(): void;
  focus(): void;
  destroy(): void;
}

export function createEditor(host: HTMLElement, opts: { doc: string; lang: LangId; label: string; onChange?(text: string): void; onRun?(): void; readOnly?: boolean }): CodeEditor {
  const language = new Compartment();
  const run = keymap.of([
    {
      key: 'Mod-Enter',
      run: () => {
        opts.onRun?.();
        return true;
      },
    },
  ]);
  // After `return`, `pass`, `break`, `continue` or `raise` the block is over, so Enter steps one level back, as
  // Python editors do. Kept at the same level, the next `if` of a beginner went under the `return` and never ran,
  // and the check answered only «Получено None» (teen persona, lesson 6.1, 01.01.2027).
  const dedentAfterExit = keymap.of([{
    key: 'Enter',
    run: (v) => {
      if (opts.lang !== 'python') return false;
      const sel = v.state.selection.main;
      if (!sel.empty) return false;
      const line = v.state.doc.lineAt(sel.head);
      if (sel.head !== line.to) return false;
      const m = /^(\s*)(return|pass|break|continue|raise)\b/.exec(line.text);
      if (!m || m[1].length < 4) return false;
      const indent = m[1].slice(0, m[1].length - 4);
      v.dispatch({ changes: { from: sel.head, insert: `\n${indent}` }, selection: { anchor: sel.head + 1 + indent.length }, scrollIntoView: true, userEvent: 'input' });
      return true;
    },
  }]);
  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: opts.doc,
      extensions: [
        lineNumbers(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        indentOnInput(),
        bracketMatching(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        run,
        dedentAfterExit,
        // On a phone the editor is about 30 characters wide: long lines and starter comments wrap instead of
        // running off the right edge, where a beginner did not see the end of the hint (csintro persona round, 01.01.2027).
        narrowScreen() ? EditorView.lineWrapping : [],
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        language.of(langExt(opts.lang)),
        markField,
        dimField,
        EditorState.readOnly.of(!!opts.readOnly),
        // On a phone a long line wraps instead of running off the right edge, where the learner never
        // saw the end of `print(...)` (UX round of csmath, 31.12.2026).
        ...(typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches ? [EditorView.lineWrapping] : []),
        EditorView.contentAttributes.of({ 'aria-label': opts.label, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) opts.onChange?.(u.state.doc.toString());
        }),
      ],
    }),
  });
  return {
    view,
    get: () => view.state.doc.toString(),
    set: (text) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }),
    setLang: (lang) => view.dispatch({ effects: language.reconfigure(langExt(lang)) }),
    mark(line, kind = 'step') {
      view.dispatch({ effects: setMark.of(line ? { line, kind } : null) });
      if (line) {
        const n = Math.min(Math.max(1, line), view.state.doc.lines);
        view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(n).from, { y: 'nearest' }) });
      }
    },
    dim: (lines) => view.dispatch({ effects: setDim.of(lines) }),
    insert(text) {
      if (text === '\t') {
        indentWithTab.run?.(view);
      } else view.dispatch(view.state.replaceSelection(text));
      view.focus();
    },
    outdent() {
      indentLess(view);
      view.focus();
    },
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
