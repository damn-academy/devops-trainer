// Terminals like tmux panes: each is an xterm with its own line editor and
// history, running LabShell. The stage opens a second and a third terminal on
// request, so a watch (kubectl get … -w) can run in one while the learner
// acts in another. Ctrl+B then an arrow or 1–3 (or Alt+1..3) moves between
// them; Ctrl+C stops the running command, and while a watch runs the header
// says so; Up/Down walk the history; Tab completes; a pasted block runs line
// by line. Escape then Tab (Shift+Tab backwards) leaves the terminal for the
// keyboard: Tab alone completes, so the terminal would otherwise keep the focus
// for good (review round 23.12.2026, ДОС-1/1); the header says so.

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import { clipboardKeys, loadXterm, readTheme } from '../terminal/widget';
import type { ShellIO } from './shell';

/** What a pane runs: LabShell here, the Cozystack lab shell (engine/cozystack-kw/shell.ts) there. */
export interface PaneShell {
  readonly history: string[];
  complete(line: string): string[];
  run(line: string, io: ShellIO): Promise<number>;
  /** Ctrl+C on an empty prompt: a program that reads lines of its own (psql) drops what it has collected. */
  cancelLine?(): void;
}

type XTerm = import('@xterm/xterm').Terminal;

/** The key combination that moves the focus out of a terminal, as the pane header and the lab texts name it. */
export const LEAVE_TERMINAL = bi('Esc, затем Tab: выйти из терминала', 'Esc, then Tab: leave the terminal');
/** How long after Escape a Tab still leaves the terminal. */
const LEAVE_MS = 2000;

export interface PaneOptions {
  title: string;
  /** LabShell, or any interpreter with the same surface (the Time Machine's TMShell). */
  shell?: PaneShell;
  prompt?: () => string;
  /** A command to start with, as if typed. */
  autorun?: string;
  /** Text printed once before the first prompt. */
  greeting?: string;
  fontSize: number;
  /** Shown in the header while a watch runs, e.g. "Ctrl+C stops watching". */
  watchHint?: string;
  /** A close button in the header calls this. */
  onClose?: () => void;
  closeLabel?: string;
}

/**
 * What redraws the prompt and the typed line: from the row the cursor is on
 * (`row`, counted from the prompt's first row) up to the first row, clear
 * below, the prompt and the line, then the cursor to its place. A line longer
 * than the terminal wraps onto further rows; going back up first keeps the
 * prompt from being printed again on every wrap (personas C1, 17.12.2026: a
 * long kubectl line filled the screen with copies). Returns the cursor's row.
 */
export function drawInput(prompt: string, line: string, cursor: number, cols: number, row: number): { out: string; row: number } {
  // eslint-disable-next-line no-control-regex
  const promptLen = prompt.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').length;
  const width = Math.max(1, cols);
  const end = promptLen + line.length;
  let out = `${row > 0 ? `\x1b[${row}A` : ''}\r\x1b[J${prompt}${line}`;
  // At the right edge the terminal waits to wrap; a space and \r make it wrap now.
  if (end > 0 && end % width === 0) out += ' \r';
  const endRow = Math.floor(end / width);
  const at = promptLen + cursor;
  const to = Math.floor(at / width);
  if (endRow > to) out += `\x1b[${endRow - to}A`;
  out += '\r';
  if (at % width) out += `\x1b[${at % width}C`;
  return { out, row: to };
}

/** True for a command line that keeps running until Ctrl+C: kubectl get … -w, watch …. */
export const isWatch = (line: string): boolean => /^watch\b/.test(line) || (/^(kubectl|k)\s+get\b/.test(line) && /(^|\s)(-w|--watch|--watch-only)(\s|$)/.test(line));

export class Pane {
  readonly el: HTMLElement;
  term!: XTerm;
  private fit!: { fit(): void };
  private line = '';
  private cursor = 0;
  private hist = -1;
  private running: AbortController | null = null;
  private keyListeners = new Set<(d: string) => void>();
  /** The command line running now, if any. */
  runningLine: string | null = null;
  private pending: string[] = [];
  /**
   * Keys typed while a command runs and reads no keys itself: a terminal keeps
   * them in its input buffer and the next prompt reads them, so `\q` or
   * `BEGIN;` typed while psql connects is not lost (final pass, 18.12.2026).
   * Ctrl+C flushes them, as the tty driver does on an interrupt.
   */
  private typeahead = '';
  /** The row of the prompt line's start the cursor is on, counted from that start: a long line wraps. */
  private cursorRow = 0;
  /** Whether the running command's last output ended a line; if not, the prompt starts a new one. */
  private lineOpen = false;
  private notices: string[] = [];
  private ready: Promise<void>;
  onFocus: () => void = () => {};
  onPrefix: (key: string) => boolean = () => false;

  private hint: HTMLElement;
  private leave: HTMLElement;

  constructor(private o: PaneOptions) {
    const box = h('div.cl-term');
    this.hint = h('span.cl-pane-hint', { hidden: true, role: 'status' }, o.watchHint ?? 'Ctrl+C');
    const close = o.onClose ? h('button.cl-pane-close', { type: 'button', title: o.closeLabel ?? 'Close', 'aria-label': o.closeLabel ?? 'Close' }, '×') : null;
    close?.addEventListener('click', () => o.onClose?.());
    this.leave = h('span.cl-pane-leave', { id: `cl-leave-${Math.random().toString(36).slice(2, 8)}` }, t(LEAVE_TERMINAL));
    this.el = h('section.cl-pane', { 'aria-label': o.title }, h('header.cl-pane-title', {}, h('span', {}, o.title), o.shell ? this.leave : null, this.hint, close), box);
    // A click anywhere on the pane gives it the keyboard: on its title or on the strip under the last row
    // the focus stayed in the answer field clicked before, and the command typed «into the terminal»
    // went into the field (persona p33 Аушра, 31.12.2026).
    if (o.shell) this.el.addEventListener('click', (e) => {
      if ((e.target as Element | null)?.closest('button, a, input, select, textarea') || this.term?.hasSelection()) return;
      this.focus();
    });
    this.ready = this.open(box);
  }

  private async open(box: HTMLElement) {
    const { Terminal, FitAddon } = await loadXterm();
    // The terminal measures one cell of its font and draws every glyph in that
    // cell. The Cyrillic part of IBM Plex Mono is a separate web font file that
    // the browser fetches on first use, so a terminal opened before it arrived
    // draws Cyrillic in a fallback font of another width, with gaps inside
    // words. Load it first.
    if (typeof document !== 'undefined' && document.fonts?.load) {
      const px = `${this.o.fontSize ?? 13}px`;
      await Promise.race([
        Promise.all([document.fonts.load(`${px} "IBM Plex Mono"`, 'Aа'), document.fonts.load(`600 ${px} "IBM Plex Mono"`, 'Aа')]).catch(() => undefined),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    }
    this.term = new Terminal({
      fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: this.o.fontSize,
      lineHeight: 1.2,
      cursorBlink: !!this.o.shell,
      cursorStyle: this.o.shell ? 'block' : 'underline',
      scrollback: 5000,
      theme: readTheme(),
      convertEol: true,
      disableStdin: !this.o.shell,
      // The output goes to the accessibility tree too, so a screen reader hears what a command
      // printed (review round 23.12.2026, ДОС-6/1).
      screenReaderMode: true,
    });
    const fit = new FitAddon();
    this.fit = fit;
    this.term.loadAddon(fit);
    this.term.open(box);
    // One key handler for the pane: xterm keeps only the last one attached, so the clipboard keys go first in it.
    const clip = clipboardKeys(this.term, { ctrlV: true });
    this.term.textarea?.addEventListener('focus', () => { this.el.classList.add('focused'); this.onFocus(); });
    this.term.textarea?.addEventListener('blur', () => this.el.classList.remove('focused'));
    if (this.o.shell) this.term.textarea?.setAttribute('aria-describedby', this.leave.id);
    let prefix = false;
    let escAt = 0;
    this.term.attachCustomKeyEventHandler((e) => {
      if (clip(e) === false) return false;
      if (e.type !== 'keydown') return true;
      // Escape still reaches the shell (an editor may use it); a Tab right after it is not
      // completion: the handler refuses it, so xterm does not cancel it and the browser moves
      // the focus to the next (Shift: the previous) control of the page.
      if (e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        escAt = Date.now();
        return true;
      }
      if (e.key === 'Tab' && escAt && Date.now() - escAt < LEAVE_MS && !e.ctrlKey && !e.altKey && !e.metaKey) {
        escAt = 0;
        e.preventDefault();
        this.leaveFocus(e.shiftKey);
        return false;
      }
      if (e.key !== 'Shift') escAt = 0;
      if (e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'b') {
        prefix = true;
        return false;
      }
      if (prefix && !['Control', 'Shift'].includes(e.key)) {
        prefix = false;
        return this.prefixKey(e);
      }
      if (e.altKey && /^[1-9]$/.test(e.key)) return this.prefixKey(e);
      return true;
    });
    if (this.o.shell) {
      // With screenReaderMode xterm 6 leaves text that arrives as an input event without a key press
      // (insertText: a mobile keyboard, an input method, dictation, automation) and, on some systems,
      // the result of a composition to the page: Cyrillic typed that way never reached the shell
      // (persona round 24.12.2026). Such text is passed on here unless xterm already sent it.
      // A key press is xterm's own (it reads the textarea after the keydown); text inserted with no key
      // held is not, and goes to the shell here.
      let sent = false;
      let keyDown = false;
      this.term.onData((d) => { sent = true; this.input(d); });
      const ta = this.term.textarea;
      ta?.addEventListener('keydown', () => { keyDown = true; }, true);
      ta?.addEventListener('keyup', () => { keyDown = false; }, true);
      ta?.addEventListener('blur', () => { keyDown = false; });
      ta?.addEventListener('input', (ev) => {
        const e = ev as InputEvent;
        if (e.inputType === 'insertText' && e.data && !e.isComposing && !keyDown) this.input(e.data);
      });
      ta?.addEventListener('compositionstart', () => { sent = false; });
      ta?.addEventListener('compositionend', (ev) => {
        const data = (ev as CompositionEvent).data;
        if (data) setTimeout(() => { if (!sent) this.input(data); sent = false; }, 30);
      });
    }
    this.refit();
    if (this.o.greeting) this.term.write(this.o.greeting);
    if (this.o.shell) {
      this.showPrompt();
      if (this.o.autorun) this.type(this.o.autorun, true);
    }
  }

  /**
   * Moves the focus to the next (back: the previous) control outside this terminal, within the
   * dialog the terminal sits in, if any, and round to its start: the terminal is often the last
   * control of the lab window, where the browser's own Tab would leave the page.
   */
  private leaveFocus(back: boolean): void {
    const scope: ParentNode = this.el.closest('[role="dialog"]') ?? document;
    const all = Array.from(scope.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, iframe, [tabindex]'))
      .filter((x) => x.tabIndex >= 0 && !(x as HTMLButtonElement).disabled && !x.closest('[inert]') && x.getClientRects().length > 0 && (!this.el.contains(x) || x.matches('.cl-pane-close')));
    if (!all.length) return;
    const after = all.findIndex((x) => this.el.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING && !this.el.contains(x));
    const before = all.filter((x) => this.el.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING);
    const target = back ? (before.at(-1) ?? all.at(-1)) : (after >= 0 ? all[after] : all[0]);
    target?.focus();
  }

  /** The key after Ctrl+B: when the stage handles it, the browser must not turn it into
   *  a keypress, or the letter lands in this terminal or in the one the stage focuses. */
  private prefixKey(e: KeyboardEvent): boolean {
    if (!this.onPrefix(e.key)) return true;
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  refit(): void {
    try {
      this.fit?.fit();
    } catch {
      /* not visible yet */
    }
  }

  setFontSize(px: number): void {
    void this.ready.then(() => {
      this.term.options.fontSize = px;
      this.refit();
    });
  }

  focus(): void {
    void this.ready.then(() => this.term.focus());
  }

  /** Writes text into the pane (for the log pane). */
  write(s: string): void {
    void this.ready.then(() => this.term.write(s));
  }

  /**
   * A line from outside the running command (a reached goal, a change of
   * identity): printed above the prompt, which is drawn again with what was
   * typed; while a command runs, it waits until the command has printed its
   * output.
   */
  notice(text: string): void {
    void this.ready.then(() => {
      if (this.running) {
        this.notices.push(text);
        return;
      }
      this.term.write(`${this.toInputStart()}${text}\r\n`);
      this.cursorRow = 0;
      this.redraw();
    });
  }

  /** Types a command into the prompt; with run, presses Enter. */
  type(text: string, run = false): void {
    void this.ready.then(() => {
      if (this.running) {
        if (run) this.pending.push(text);
        return;
      }
      this.line = text;
      this.cursor = text.length;
      this.redraw();
      if (run) this.input('\r');
    });
  }

  private promptText() {
    return this.o.prompt?.() ?? '$ ';
  }

  private showPrompt() {
    this.line = '';
    this.cursor = 0;
    this.hist = -1;
    this.cursorRow = 0;
    this.term.write(this.promptText());
  }

  /** Moves to the start of the prompt line, however many rows the typed line wrapped onto, and clears below. */
  private toInputStart(): string {
    return `${this.cursorRow > 0 ? `\x1b[${this.cursorRow}A` : ''}\r\x1b[J`;
  }

  /**
   * Draws the prompt and the line again. A line longer than the terminal
   * wraps onto further rows; going back up to the first of them before
   * drawing keeps the prompt from being printed again on every wrap
   * (personas C1, 17.12.2026: a long kubectl line filled the screen with copies).
   */
  private redraw() {
    const r = drawInput(this.promptText(), this.line, this.cursor, this.term.cols, this.cursorRow);
    this.cursorRow = r.row;
    this.term.write(r.out);
  }

  private input(d: string) {
    if (this.running) {
      if (this.keyListeners.size) {
        for (const f of [...this.keyListeners]) f(d);
        if (d === '\x03') this.running?.abort();
        return;
      }
      if (d === '\x03') {
        this.typeahead = '';
        this.running.abort();
        this.term.write('^C');
      } else this.typeahead += d;
      return;
    }
    // A pasted block: run each line in turn.
    if (d.length > 1 && /[\r\n]/.test(d) && !d.startsWith('\x1b')) {
      const lines = d.replace(/\r\n?/g, '\n').split('\n');
      const last = lines.pop() ?? '';
      const first = lines.shift();
      if (first !== undefined) {
        this.pending.push(...lines);
        this.insert(first);
        this.enter();
      }
      if (last) this.pending.push(`\u0000${last}`);
      return;
    }
    switch (d) {
      case '\r': this.enter(); return;
      case '\x7f':
      case '\b':
        if (this.cursor > 0) {
          this.line = this.line.slice(0, this.cursor - 1) + this.line.slice(this.cursor);
          this.cursor--;
          this.redraw();
        }
        return;
      case '\x03':
        this.term.write('^C\r\n');
        this.o.shell?.cancelLine?.();
        this.showPrompt();
        return;
      case '\x0c':
        this.term.clear();
        this.cursorRow = 0;
        this.redraw();
        return;
      case '\x15':
        this.line = this.line.slice(this.cursor);
        this.cursor = 0;
        this.redraw();
        return;
      case '\x01':
      case '\x1b[H':
        this.cursor = 0;
        this.redraw();
        return;
      case '\x05':
      case '\x1b[F':
        this.cursor = this.line.length;
        this.redraw();
        return;
      case '\x1b[D':
        if (this.cursor > 0) { this.cursor--; this.redraw(); }
        return;
      case '\x1b[C':
        if (this.cursor < this.line.length) { this.cursor++; this.redraw(); }
        return;
      case '\x1b[A':
      case '\x1b[B': {
        const hs = this.o.shell!.history;
        if (!hs.length) return;
        if (d === '\x1b[A') this.hist = this.hist < 0 ? hs.length - 1 : Math.max(0, this.hist - 1);
        else this.hist = this.hist < 0 ? -1 : this.hist + 1;
        if (this.hist >= hs.length) this.hist = -1;
        this.line = this.hist < 0 ? '' : hs[this.hist];
        this.cursor = this.line.length;
        this.redraw();
        return;
      }
      case '\t': {
        const c = this.o.shell!.complete(this.line.slice(0, this.cursor));
        if (c.length === 1) {
          const word = this.line.slice(0, this.cursor).split(/\s+/).pop() ?? '';
          this.insert(`${c[0].slice(word.length)} `);
        } else if (c.length > 1) {
          this.cursor = this.line.length;
          this.redraw();
          this.term.write(`\r\n${c.join('  ')}\r\n`);
          this.cursorRow = 0;
          this.redraw();
        }
        return;
      }
      default:
        if (d.startsWith('\x1b')) return;
        this.insert(d.replace(/[\x00-\x1f]/g, ''));
    }
  }

  private insert(s: string) {
    this.line = this.line.slice(0, this.cursor) + s + this.line.slice(this.cursor);
    this.cursor += s.length;
    this.redraw();
  }

  /** Stops the running command, as Ctrl+C would. */
  interrupt(): void {
    this.running?.abort();
  }

  private enter() {
    const line = this.line;
    this.runningLine = line.trim();
    this.hint.hidden = !isWatch(this.runningLine);
    // Below the whole typed line, however many rows it took.
    this.cursor = this.line.length;
    this.redraw();
    this.term.write('\r\n');
    this.cursorRow = 0;
    this.lineOpen = false;
    const ctrl = new AbortController();
    this.running = ctrl;
    const term = this.term;
    const wrote = (s: string) => {
      // Leaving the full-screen editor restores the screen with the cursor below the command.
      if (s.includes('\x1b[?1049l')) { this.lineOpen = false; return; }
      // eslint-disable-next-line no-control-regex
      const text = s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
      if (text) this.lineOpen = !/\n$/.test(text);
    };
    const io: ShellIO = {
      out: (s) => { wrote(s); term.write(s); },
      err: (s) => { wrote(s); term.write(`\x1b[31m${s}\x1b[0m`); },
      clear: () => { this.lineOpen = false; term.write('\x1b[H\x1b[2J\x1b[3J'); },
      signal: ctrl.signal,
      cols: term.cols,
      rows: term.rows,
      onKey: (fn) => {
        this.keyListeners.add(fn);
        return () => { this.keyListeners.delete(fn); };
      },
      keys: (fn) => {
        this.keyListeners.add(fn);
        return () => { this.keyListeners.delete(fn); };
      },
    };
    void this.o.shell!.run(line, io).catch((e) => term.write(`\x1b[31m${String(e)}\x1b[0m\r\n`)).finally(() => {
      this.running = null;
      this.runningLine = null;
      this.hint.hidden = true;
      this.keyListeners.clear();
      if (ctrl.signal.aborted) term.write('\r\n');
      // Keep the cursor at the start of a fresh line. The terminal parses
      // writes later, so its cursor position is not known yet here: output that
      // did not end its line (jsonpath without {"\n"}, curl of a page without a
      // final newline) gets one, or the next prompt would draw over it.
      term.write('\x1b[0m');
      if (this.lineOpen && !ctrl.signal.aborted) term.write('\r\n');
      this.lineOpen = false;
      for (const n of this.notices.splice(0)) term.write(`${n}\r\n`);
      this.showPrompt();
      const next = this.pending.shift();
      if (next !== undefined) {
        if (next.startsWith('\u0000')) this.insert(next.slice(1));
        else this.type(next, true);
      } else if (this.typeahead) {
        // Key by key, as typed: an Enter among them runs its line, and the
        // keys after it wait for that command in the buffer again.
        const keys = this.typeahead.match(/\x1b\[[0-9;?]*[A-Za-z~]|\x1b.|[\s\S]/g) ?? [];
        this.typeahead = '';
        for (const key of keys) this.input(key);
      }
    });
  }

  dispose(): void {
    this.running?.abort();
    this.term?.dispose();
  }
}
