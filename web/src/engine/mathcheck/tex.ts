// Formulas with KaTeX, loaded on first use. KaTeX writes HTML for the eye
// and MathML for screen readers (output: 'htmlAndMathml'). Text with
// formulas between dollar signs ($x^2$, $$\int f$$) is typeset in place:
// the text shows at once, and the formulas replace their source as soon as
// KaTeX has loaded.

import { notice } from './licences';

type Katex = typeof import('katex').default;

let katex: Promise<Katex> | null = null;

/** Load KaTeX and its stylesheet (fonts load when a glyph needs them). */
export function loadKatex(): Promise<Katex> {
  // Without the stylesheet the formulas are still readable, so its failure is not KaTeX's failure.
  katex ??= Promise.all([import('katex'), import('katex/dist/katex.min.css').catch(() => undefined)]).then(
    ([m]) => {
      notice('katex');
      return m.default;
    },
    (e: unknown) => {
      katex = null; // a later formula tries again
      throw e;
    },
  );
  return katex;
}

/**
 * Render LaTeX into an element. A formula that does not parse is shown as its
 * source, marked as an error; if KaTeX cannot load (offline before it was
 * cached), the element keeps the source text.
 */
export async function renderTex(el: HTMLElement, tex: string, display = false): Promise<void> {
  let k: Katex;
  try {
    k = await loadKatex();
  } catch {
    el.textContent = tex;
    return;
  }
  try {
    k.render(tex, el, { displayMode: display, output: 'htmlAndMathml', throwOnError: true, strict: 'ignore', trust: false });
    el.classList.remove('mc-tex-error');
  } catch {
    el.textContent = tex;
    el.classList.add('mc-tex-error');
  }
}

/** A span (or div for display formulas) that fills itself with KaTeX. */
export function texNode(tex: string, display = false): HTMLElement {
  const el = document.createElement(display ? 'div' : 'span');
  el.className = display ? 'mc-tex mc-tex-display' : 'mc-tex';
  // An inline formula stays on one line: «n = 2k +» on one line and «1» on the next reads as two formulas.
  if (!display) el.style.whiteSpace = 'nowrap';
  el.textContent = tex;
  void renderTex(el, tex, display);
  return el;
}

/** Split text into plain parts and formulas: $…$ inline, $$…$$ display. A backslash escapes a dollar. */
export function splitMath(text: string): { text?: string; tex?: string; display?: boolean }[] {
  const out: { text?: string; tex?: string; display?: boolean }[] = [];
  const re = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index).replace(/\\\$/g, '$') });
    // The Markdown typographer may have put no-break spaces and curly apostrophes inside a formula.
    const tex = (m[1] ?? m[2]).replace(/\u00a0/g, ' ').replace(/’/g, "'");
    out.push({ tex, display: m[1] !== undefined });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last).replace(/\\\$/g, '$') });
  return out;
}

/**
 * Typeset every $…$ formula in the text nodes under an element (a quiz
 * prompt rendered as Markdown, a feedback paragraph). Code elements are
 * left alone.
 */
export function typesetIn(root: HTMLElement): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    if (t.data.includes('$') && !t.parentElement?.closest('code, pre, .mc-tex, .katex')) targets.push(t);
  }
  for (const t of targets) {
    const parts = splitMath(t.data);
    if (parts.every((p) => p.text !== undefined)) continue;
    const frag = document.createDocumentFragment();
    for (const p of parts) frag.append(p.tex !== undefined ? texNode(p.tex, p.display) : document.createTextNode(p.text ?? ''));
    t.replaceWith(frag);
  }
}
