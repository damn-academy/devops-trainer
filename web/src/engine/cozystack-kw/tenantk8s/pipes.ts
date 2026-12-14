/** Find a final output redirection without treating quoted or escaped > as syntax. */
export function outputRedirect(line: string): { line: string; target?: string; append?: boolean } {
  let quote = '';
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (escaped) { escaped = false; continue; }
    if (c === '\\' && quote !== "'") { escaped = true; continue; }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '>') {
      const append = line[i + 1] === '>';
      return { line: line.slice(0, i).trim(), target: line.slice(i + (append ? 2 : 1)).trim(), append };
    }
  }
  return { line };
}
export function base64Filter(args: string[], input: string): string | null {
  if (args[0] !== 'base64') return null;
  if (args.slice(1).some((a) => !['-d', '--decode'].includes(a))) throw new Error('base64: invalid option');
  if (args.includes('-d') || args.includes('--decode')) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(input.replace(/\s/g, '')), (c) => c.charCodeAt(0))); }
    catch { throw new Error('base64: invalid input'); }
  }
  const bytes = new TextEncoder().encode(input);
  const encoded = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return (encoded.match(/.{1,76}/g) ?? []).join('\n') + '\n';
}
