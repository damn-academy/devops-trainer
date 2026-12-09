// Build step: every `import('./x')` in the app's own code becomes
// `retryImport(() => import('./x'))` (chunk-load.ts), so a chunk that did not
// arrive is requested again instead of breaking the page. Vite then turns the
// inner import into its preload helper as usual; a retry repeats the preload
// of the chunk's stylesheets too. Imports of computed addresses (the RV64
// cores the workers load by URL) are not chunks of the build and stay as they
// are. Loaders of import.meta.glob appear after this step, so their callers
// (core/registry.ts, app/sandbox/kube-real.ts) call retryImport themselves.

import { fileURLToPath } from 'node:url';
import { parseSync, Visitor, type Plugin } from 'vite';

const HELPER = fileURLToPath(new URL('./chunk-load.ts', import.meta.url));
const NAME = '__dtRetryImport';

interface Span { start: number; end: number }

/** The source with each string-literal dynamic import wrapped; null when there is none. */
export function wrapDynamicImports(code: string, filename: string, helper = HELPER): string | null {
  if (!code.includes('import(')) return null;
  const { program, errors } = parseSync(filename, code);
  if (errors.length) return null;
  const spans: Span[] = [];
  new Visitor({
    ImportExpression(node) {
      const src = node.source;
      const literal = src.type === 'Literal' || (src.type === 'TemplateLiteral' && src.expressions.length === 0);
      if (literal) spans.push({ start: node.start, end: node.end });
    },
  }).visit(program);
  if (!spans.length) return null;
  // Inner imports first would shift outer spans; dynamic imports do not nest in practice, but go from the end anyway.
  spans.sort((a, b) => b.start - a.start);
  let out = code;
  for (const s of spans) out = `${out.slice(0, s.start)}${NAME}(() => ${out.slice(s.start, s.end)})${out.slice(s.end)}`;
  return `import { retryImport as ${NAME} } from ${JSON.stringify(helper)};\n${out}`;
}

export function chunkRetryPlugin(): Plugin {
  const srcDir = fileURLToPath(new URL('..', import.meta.url));
  return {
    name: 'dt-chunk-retry',
    apply: 'build',
    transform(code, id) {
      const file = id.split('?')[0];
      if (!file.startsWith(srcDir) || file === HELPER || !/\.(?:ts|js|mjs)$/.test(file)) return null;
      const out = wrapDynamicImports(code, file);
      return out === null ? null : { code: out, map: null };
    },
  };
}
