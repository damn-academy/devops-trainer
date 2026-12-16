// Terminals like tmux panes: each is an xterm with its own line editor and
// history, running LabShell. The stage opens a second and a third terminal on
// request, so a watch (kubectl get … -w) can run in one while the learner
// acts in another. Ctrl+B then an arrow or 1–3 (or Alt+1..3) moves between
// them; Ctrl+C stops the running command, and while a watch runs the header
// says so; Up/Down walk the history; Tab completes; a pasted block runs line
// by line.

import { h } from '../../core/dom';
import { bindClipboard, loadXterm, readTheme } from '../terminal/widget';
import type { ShellIO } from './shell';

/** What a pane runs: LabShell here, the Cozystack lab shell (engine/cozystack-kw/shell.ts) there. */
export interface PaneShell {
  readonly history: string[];
  complete(line: string): string[];
  run(line: string, io: ShellIO): Promise<number>;
}

type XTerm = import('@xterm/xterm').Terminal;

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
  private notices: string[] = [];
  private ready: Promise<void>;
  onFocus: () => void = () => {};
  onPrefix: (key: string) => boolean = () => false;

  private hint: HTMLElement;

  constructor(private o: PaneOptions) {
    const box = h('div.cl-term');
    this.hint = h('span.cl-pane-hint', { hidden: true, role: 'status' }, o.watchHint ?? 'Ctrl+C');
    const close = o.onClose ? h('button.cl-pane-close', { type: 'button', title: o.closeLabel ?? 'Close', 'aria-label': o.closeLabel ?? 'Close' }, '×') : null;
    close?.addEventListener('click', () => o.onClose?.());
    this.el = h('section.cl-pane', { 'aria-label': o.title }, h('header.cl-pane-title', {}, h('span', {}, o.title), this.hint, close), box);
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
    });
    const fit = new FitAddon();
    this.fit = fit;
    this.term.loadAddon(fit);
    this.term.open(box);
    bindClipboard(this.term, { ctrlV: true });
    this.term.textarea?.addEventListener('focus', () => { this.el.classList.add('focused'); this.onFocus(); });
    this.term.textarea?.addEventListener('blur', () => this.el.classList.remove('focused'));
    let prefix = false;
    this.term.attachCustomKeyEventHandler((e) => {
      if (e.type !== 'keydown') return true;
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
    if (this.o.shell) this.term.onData((d) => this.input(d));
    this.refit();
    if (this.o.greeting) this.term.write(this.o.greeting);
    if (this.o.shell) {
      this.showPrompt();
      if (this.o.autorun) this.type(this.o.autorun, true);
    }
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
      this.term.write(`\r\x1b[K${text}\r\n`);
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
    this.term.write(this.promptText());
  }

  private redraw() {
    this.term.write(`\r\x1b[K${this.promptText()}${this.line}`);
    const back = this.line.length - this.cursor;
    if (back > 0) this.term.write(`\x1b[${back}D`);
  }

  private input(d: string) {
    if (this.running) {
      if (this.keyListeners.size) {
        for (const f of [...this.keyListeners]) f(d);
        if (d === '\x03') this.running?.abort();
        return;
      }
      if (d === '\x03') {
        this.running.abort();
        this.term.write('^C');
      }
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
        this.showPrompt();
        return;
      case '\x0c':
        this.term.clear();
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
        if (this.cursor > 0) { this.cursor--; this.term.write(d); }
        return;
      case '\x1b[C':
        if (this.cursor < this.line.length) { this.cursor++; this.term.write(d); }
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
          this.term.write(`\r\n${c.join('  ')}\r\n`);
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
    this.term.write('\r\n');
    const ctrl = new AbortController();
    this.running = ctrl;
    const term = this.term;
    const io: ShellIO = {
      out: (s) => term.write(s),
      err: (s) => term.write(`\x1b[31m${s}\x1b[0m`),
      clear: () => term.write('\x1b[H\x1b[2J\x1b[3J'),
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
      // Keep the cursor at the start of a fresh line.
      term.write('\x1b[0m');
      const buf = term.buffer.active;
      if (buf.cursorX !== 0) term.write('\r\n');
      for (const n of this.notices.splice(0)) term.write(`${n}\r\n`);
      this.showPrompt();
      const next = this.pending.shift();
      if (next !== undefined) {
        if (next.startsWith('\u0000')) this.insert(next.slice(1));
        else this.type(next, true);
      }
    });
  }

  dispose(): void {
    this.running?.abort();
    this.term?.dispose();
  }
}
