// A small full-screen text editor for the terminal, in the spirit of nano:
// arrows, Home/End, PgUp/PgDn, typing, Enter, Backspace, Delete, Tab (two
// spaces, for YAML), Ctrl-K to cut a line, Ctrl-Z to undo and Ctrl-Y to redo
// (a terminal sends Ctrl-Shift-Z as Ctrl-Z), Ctrl-S (or Ctrl-O) to save,
// Ctrl-X to exit (asking to save a modified buffer). The class is a pure
// state machine: feed it the bytes the terminal sends, draw what render()
// returns.

export type EditorResult = { exit: true; saved: boolean } | undefined;

const KEYS: Record<string, string> = {
  '\x1b[A': 'up', '\x1b[B': 'down', '\x1b[C': 'right', '\x1b[D': 'left',
  '\x1bOA': 'up', '\x1bOB': 'down', '\x1bOC': 'right', '\x1bOD': 'left',
  '\x1b[H': 'home', '\x1b[F': 'end', '\x1bOH': 'home', '\x1bOF': 'end', '\x1b[1~': 'home', '\x1b[4~': 'end',
  '\x1b[3~': 'delete', '\x1b[5~': 'pgup', '\x1b[6~': 'pgdn',
};

export class Editor {
  lines: string[];
  row = 0;
  col = 0;
  top = 0;
  modified = false;
  status = '';
  private asking = false;
  private cut: string[] = [];
  private lastWasCut = false;
  /** Carry the indentation to a new line on Enter (nano does not by default; the gitops lab's editor does). */
  autoIndent = true;
  /** Buffer states before each change, for Ctrl-Z, and the undone ones, for Ctrl-Y. */
  private undoStack: { lines: string[]; row: number; col: number; modified: boolean }[] = [];
  private redoStack: { lines: string[]; row: number; col: number; modified: boolean }[] = [];
  /** Typing one character after another on a line is one step of undo, as in editors. */
  private typingRow = -1;

  constructor(text: string, readonly name: string, public cols = 80, public rows = 24, readonly isNew = false) {
    this.lines = text.replace(/\n$/, '').split('\n');
    this.status = isNew ? '[ New File ]' : `[ Read ${this.lines.length} line${this.lines.length === 1 ? '' : 's'} ]`;
  }

  text(): string {
    // The empty line a cut of the last line leaves behind is not part of the file.
    const lines = this.lines.length > 1 && this.lines.at(-1) === '' ? this.lines.slice(0, -1) : this.lines;
    return lines.join('\n') + '\n';
  }

  private get height(): number {
    return Math.max(3, this.rows - 4);
  }

  /** Splits terminal input into keys: escape sequences, control bytes and printable runs. */
  static split(data: string): string[] {
    const out: string[] = [];
    for (let i = 0; i < data.length; ) {
      if (data[i] === '\x1b') {
        const m = /^\x1b(\[[0-9;]*[A-Za-z~]|O[A-Za-z])/.exec(data.slice(i));
        const seq = m ? m[0] : '\x1b';
        out.push(seq);
        i += seq.length;
      } else if (data[i] === '\r' && data[i + 1] === '\n') { out.push('\r'); i += 2; }
      else { out.push(data[i]); i++; }
    }
    return out;
  }

  /** Feeds terminal input; returns a result when the editor exits. */
  feed(data: string, save: (text: string) => void): EditorResult {
    for (const k of Editor.split(data)) {
      const r = this.key(k, save);
      if (r) return r;
    }
    return undefined;
  }

  private clamp(): void {
    this.row = Math.max(0, Math.min(this.row, this.lines.length - 1));
    this.col = Math.max(0, Math.min(this.col, this.lines[this.row].length));
    if (this.row < this.top) this.top = this.row;
    if (this.row >= this.top + this.height) this.top = this.row - this.height + 1;
  }

  private save(save: (text: string) => void): void {
    save(this.text());
    this.modified = false;
    this.status = `[ Wrote ${this.lines.length} line${this.lines.length === 1 ? '' : 's'} ]`;
  }

  key(k: string, save: (text: string) => void): EditorResult {
    if (this.asking) {
      const a = k.toLowerCase();
      if (a === 'y') { this.save(save); return { exit: true, saved: true }; }
      if (a === 'n') return { exit: true, saved: false };
      if (k === '\x03' || k === '\x1b') { this.asking = false; this.status = '[ Cancelled ]'; }
      return undefined;
    }
    if (k === '\x1a' || k === '\x19') {
      const [from, to] = k === '\x1a' ? [this.undoStack, this.redoStack] : [this.redoStack, this.undoStack];
      const state = from.pop();
      if (state) {
        to.push(this.snapshot());
        this.lines = state.lines;
        this.row = state.row;
        this.col = state.col;
        this.modified = state.modified;
        this.status = k === '\x1a' ? '[ Undid the last change ]' : '[ Redid the change ]';
      } else this.status = k === '\x1a' ? '[ Nothing to undo ]' : '[ Nothing to redo ]';
      this.typingRow = -1;
      this.clamp();
      return undefined;
    }
    const before = this.snapshot();
    const typing = k.length === 1 && k >= ' ' && k !== '\x7f';
    const name = KEYS[k];
    const line = this.lines[this.row];
    if (k !== '\x0b') this.lastWasCut = false;
    this.status = '';
    if (name === 'up') this.row--;
    else if (name === 'down') this.row++;
    else if (name === 'left') {
      if (this.col > 0) this.col--;
      else if (this.row > 0) { this.row--; this.col = this.lines[this.row].length; }
    } else if (name === 'right') {
      if (this.col < line.length) this.col++;
      else if (this.row < this.lines.length - 1) { this.row++; this.col = 0; }
    } else if (name === 'home') this.col = 0;
    else if (name === 'end') this.col = line.length;
    else if (name === 'pgup') this.row -= this.height;
    else if (name === 'pgdn') this.row += this.height;
    else if (name === 'delete') {
      if (this.col < line.length) this.lines[this.row] = line.slice(0, this.col) + line.slice(this.col + 1);
      else if (this.row < this.lines.length - 1) this.lines.splice(this.row, 2, line + this.lines[this.row + 1]);
      this.modified = true;
    } else if (k === '\x7f' || k === '\b') {
      if (this.col > 0) { this.lines[this.row] = line.slice(0, this.col - 1) + line.slice(this.col); this.col--; }
      else if (this.row > 0) {
        const prev = this.lines[this.row - 1];
        this.lines.splice(this.row - 1, 2, prev + line);
        this.row--;
        this.col = prev.length;
      }
      this.modified = true;
    } else if (k === '\r' || k === '\n') {
      const indent = /^\s*/.exec(line)![0];
      const keepIndent = this.autoIndent && this.col >= indent.length ? indent : '';
      this.lines.splice(this.row, 1, line.slice(0, this.col), keepIndent + line.slice(this.col));
      this.row++;
      this.col = keepIndent.length;
      this.modified = true;
    } else if (k === '\t') {
      this.lines[this.row] = line.slice(0, this.col) + '  ' + line.slice(this.col);
      this.col += 2;
      this.modified = true;
    } else if (k === '\x0b') {
      if (!this.lastWasCut) this.cut = [];
      this.cut.push(line);
      // As nano: cutting the last line leaves the cursor on an empty line below
      // the text, not at the end of the line above, so the next typing starts a
      // line of its own (personas C1, 17.12.2026).
      if (this.lines.length > 1 && this.row < this.lines.length - 1) this.lines.splice(this.row, 1);
      else this.lines[this.row] = '';
      this.col = 0;
      this.lastWasCut = true;
      this.modified = true;
    } else if (k === '\x15') {
      if (this.cut.length) { this.lines.splice(this.row, 0, ...this.cut); this.row += this.cut.length; this.modified = true; }
    } else if (k === '\x13' || k === '\x0f') this.save(save);
    else if (k === '\x18') {
      if (!this.modified) return { exit: true, saved: false };
      this.asking = true;
      this.status = 'Save modified buffer?  Y Yes  N No  ^C Cancel';
    } else if (k.length === 1 && k >= ' ') {
      this.lines[this.row] = line.slice(0, this.col) + k + line.slice(this.col);
      this.col++;
      this.modified = true;
    }
    if (this.lines.length !== before.lines.length || this.lines.some((l, i) => l !== before.lines[i])) {
      if (!(typing && this.typingRow === before.row)) this.undoStack.push(before);
      if (this.undoStack.length > 200) this.undoStack.shift();
      this.redoStack = [];
      this.typingRow = typing ? this.row : -1;
    } else if (!typing) this.typingRow = -1;
    this.clamp();
    return undefined;
  }

  private snapshot() {
    return { lines: [...this.lines], row: this.row, col: this.col, modified: this.modified };
  }

  /** The whole screen as ANSI output. */
  render(): string {
    const w = this.cols;
    const inv = (s: string) => `\x1b[7m${s}\x1b[0m`;
    // The lessons call the editor by its command, nano; ^O writes as in nano (personas C1 round 2).
    const title = `  nano`;
    const file = this.name + (this.modified ? '  (modified)' : '');
    const pad = Math.max(1, Math.floor((w - file.length) / 2) - title.length);
    const head = (title + ' '.repeat(pad) + file).slice(0, w).padEnd(w);
    const left = Math.max(0, this.col - w + 1);
    let s = '\x1b[?25l\x1b[H' + inv(head) + '\r\n';
    for (let i = 0; i < this.height; i++) {
      const l = this.lines[this.top + i];
      s += '\x1b[2K' + (l === undefined ? '' : (this.top + i === this.row ? l.slice(left) : l).slice(0, w)) + '\r\n';
    }
    const st = this.status ? inv(` ${this.status} `) : '';
    s += '\x1b[2K' + ' '.repeat(Math.max(0, Math.floor((w - this.status.length - 2) / 2))) + st + '\r\n';
    const help = this.asking ? ' Y Yes    N No    ^C Cancel' : ' ^O ^S Save    ^X Exit    ^K Cut line    ^U Paste    ^Z Undo    ^Y Redo    arrows Move';
    s += '\x1b[2K' + help.slice(0, w).replace(/(\^[A-Z]|Y|N)(?= )/g, (m) => inv(m));
    s += `\x1b[${this.row - this.top + 2};${this.col - left + 1}H\x1b[?25h`;
    return s;
  }
}
