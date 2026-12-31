// LaTeX from the MathLive field to the plain-text notation of expr.ts, so the
// visual field and the text field give one expression. Only the subset that
// MathLive produces for school and university answers is read: fractions,
// roots, powers and indices, functions, matrices, sets, intervals, unions,
// relations and the decimal comma `{,}`.

const COMMANDS: Record<string, string> = {
  cdot: '*', times: '*', div: '/', pm: '+', mp: '-',
  pi: 'pi', infty: 'inf', infin: 'inf', e: 'e', exponentialE: 'e',
  le: '<=', leq: '<=', leqslant: '<=', ge: '>=', geq: '>=', geqslant: '>=', ne: '!=', neq: '!=', lt: '<', gt: '>',
  cup: '∪', cap: '∩', emptyset: '{}', varnothing: '{}', setminus: '\\',
  sin: 'sin', cos: 'cos', tan: 'tan', tg: 'tan', cot: 'cot', ctg: 'cot', sec: 'sec', csc: 'csc',
  arcsin: 'asin', arccos: 'acos', arctan: 'atan', arctg: 'atan', arccot: 'acot',
  sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', sh: 'sinh', ch: 'cosh', th: 'tanh',
  exp: 'exp', ln: 'ln', log: 'log', lg: 'lg', gcd: 'gcd', max: 'max', min: 'min', bmod: ' mod ', mod: ' mod ',
  alpha: 'alpha', beta: 'beta', gamma: 'gamma', delta: 'delta', epsilon: 'epsilon', varepsilon: 'epsilon', theta: 'theta', lambda: 'lambda', mu: 'mu', sigma: 'sigma', tau: 'tau', phi: 'varphi', varphi: 'varphi', omega: 'omega', xi: 'xi', eta: 'eta', rho: 'rho', nu: 'nu',
  lbrace: '{', rbrace: '}', lbrack: '[', rbrack: ']', vert: '|', lvert: '|', rvert: '|', mid: '|',
  to: '->', rightarrow: '->', land: ' and ', lor: ' or ', neg: ' not ',
  ldots: '...', dots: '...', cdots: '...',
};

const SPACING = new Set([',', ';', ':', '!', ' ', 'quad', 'qquad', 'enspace', 'thinspace', 'medspace', 'thickspace', 'displaystyle', 'textstyle', 'left', 'right', 'big', 'Big', 'bigl', 'bigr', 'Bigl', 'Bigr', 'mathrm', 'limits', 'nolimits']);

class Reader {
  i = 0;
  constructor(public s: string) {}
  peek(): string { return this.s[this.i] ?? ''; }
  eof(): boolean { return this.i >= this.s.length; }
  command(): string {
    // after the backslash
    const m = /^([A-Za-z]+|.)/.exec(this.s.slice(this.i));
    if (!m) return '';
    this.i += m[0].length;
    return m[0];
  }
  skipSpaces(): void { while (this.s[this.i] === ' ') this.i++; }
  /** One argument: a {group} or a single token. */
  arg(): string {
    this.skipSpaces();
    if (this.peek() === '{') {
      this.i++;
      const inner = this.until('}');
      this.i++;
      return inner;
    }
    if (this.peek() === '\\') {
      this.i++;
      return `\\${this.command()}`;
    }
    return this.s[this.i++] ?? '';
  }
  /** Raw text up to the matching closing brace (exclusive). */
  until(close: string): string {
    let depth = 0;
    const start = this.i;
    while (!this.eof()) {
      const c = this.s[this.i];
      if (c === '\\') { this.i += 2; continue; }
      if (c === '{') depth++;
      else if (c === '}') { if (depth === 0 && close === '}') break; depth--; }
      this.i++;
    }
    return this.s.slice(start, this.i);
  }
  /** Optional [arg]. */
  optional(): string | null {
    this.skipSpaces();
    if (this.peek() !== '[') return null;
    this.i++;
    const start = this.i;
    let depth = 0;
    while (!this.eof() && !(this.s[this.i] === ']' && depth === 0)) {
      if (this.s[this.i] === '{') depth++;
      if (this.s[this.i] === '}') depth--;
      this.i++;
    }
    const inner = this.s.slice(start, this.i);
    this.i++;
    return inner;
  }
}

function matrixBody(body: string): string {
  const rows = body.split(/\\\\/).map((r) => r.trim()).filter((r) => r.length);
  return `[${rows.map((r) => `[${r.split('&').map((c) => latexToText(c.trim())).join(', ')}]`).join(', ')}]`;
}

/** Convert MathLive LaTeX to the plain notation. */
export function latexToText(src: string): string {
  const s = src
    .replace(/\{,\}/g, '.')
    .replace(/\\placeholder(\[[^\]]*\])?\{\}/g, '')
    .replace(/\\(?:operatorname|mathrm|text|textrm|mathit)\{([^{}]*)\}/g, (_m, w: string) => (w === 'e' ? 'e' : ` ${w.trim()} `));
  const r = new Reader(s);
  let out = '';
  while (!r.eof()) {
    const c = r.peek();
    if (c === '\\') {
      r.i++;
      const cmd = r.command();
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac') {
        const a = latexToText(r.arg());
        const b = latexToText(r.arg());
        out += `((${a})/(${b}))`;
      } else if (cmd === 'sqrt') {
        const n = r.optional();
        const a = latexToText(r.arg());
        out += n ? ` root(${a}, ${latexToText(n)})` : ` sqrt(${a})`;
      } else if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom' || cmd === 'choose') {
        const a = latexToText(r.arg());
        const b = latexToText(r.arg());
        out += ` binom(${a}, ${b})`;
      } else if (cmd === 'begin') {
        const env = r.arg();
        const endTag = `\\end{${env}}`;
        const j = s.indexOf(endTag, r.i);
        const body = s.slice(r.i, j < 0 ? s.length : j);
        r.i = j < 0 ? s.length : j + endTag.length;
        if (/matrix/.test(env)) out += matrixBody(body);
        else if (env === 'cases' || env === 'aligned' || env === 'array') out += body.split(/\\\\/).map((x) => latexToText(x.replace(/&/g, ''))).join('; ');
        else out += latexToText(body);
      } else if (cmd === '{' || cmd === '}') out += cmd;
      else if (cmd === '|') out += '|';
      else if (cmd === 'lfloor') out += ' floor(';
      else if (cmd === 'rfloor' || cmd === 'rceil') out += ')';
      else if (cmd === 'lceil') out += ' ceil(';
      else if (cmd === 'langle') out += '(';
      else if (cmd === 'rangle') out += ')';
      else if (SPACING.has(cmd)) out += ' ';
      else if (cmd in COMMANDS) {
        const w = COMMANDS[cmd];
        out += /^[a-z]/.test(w) ? ` ${w} ` : w;
      } else out += ` ${cmd} `;
    } else if (c === '^' || c === '_') {
      r.i++;
      const a = r.arg();
      const text = latexToText(a);
      if (c === '^') out += `^(${text})`;
      else out = out.trimEnd() + (/^([A-Za-z]|[0-9]+)$/.test(text.trim()) ? `_${text.trim()}` : `_{${text.trim()}}`);
    } else if (c === '{') {
      r.i++;
      const inner = r.until('}');
      r.i++;
      out += `(${latexToText(inner)})`;
    } else if (c === '~') {
      r.i++;
      out += ' ';
    } else {
      out += c;
      r.i++;
    }
  }
  // log_{2} → log_2 for the tokenizer; collapse spaces.
  return out.replace(/_\(([^()]*)\)/g, '_{$1}').replace(/\s+/g, ' ').trim();
}
