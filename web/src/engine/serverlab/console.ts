// The terminal of a server-lab machine: xterm.js joined to a shell in the
// machine's pod by a WebSocket through the lab's gateway. Binary frames carry
// the bytes; a text frame from the page resizes, one from the lab ends the
// session.

import { bi, t } from '../../core/i18n';
import type { ConsoleHandle } from '../v86/console';
import { bindClipboard, fitTerminal, loadXterm, readTheme, termFontSize } from '../terminal/widget';
import type { ServerMachine } from './machine';

export async function mountServerConsole(el: HTMLElement, m: ServerMachine, o: { rows?: number; inputReady?: () => boolean } = {}): Promise<ConsoleHandle> {
  const { Terminal, FitAddon } = await loadXterm();
  const term = new Terminal({
    fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: termFontSize(),
    lineHeight: 1.35,
    cursorBlink: true,
    rows: o.rows ?? 16,
    scrollback: 4000,
    theme: readTheme(),
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(el);
  bindClipboard(term);
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let ws: WebSocket | null = null;
  let closed = false;
  let retry = 0;
  const sendSize = () => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ cols: term.cols, rows: term.rows }));
  };
  const doFit = () => {
    try {
      fitTerminal(term, fit);
    } catch {
      return; /* not visible yet */
    }
    sendSize();
  };
  const connect = () => {
    const sock = new WebSocket(m.lab.terminalURL(m.space, m.id));
    sock.binaryType = 'arraybuffer';
    ws = sock;
    sock.onopen = () => {
      retry = 0;
      doFit();
    };
    sock.onmessage = (ev) => {
      if (typeof ev.data === 'string') {
        const msg = JSON.parse(ev.data) as { exit?: number; error?: string };
        if (msg.error) term.write(`\r\n\x1b[31m${msg.error}\x1b[0m\r\n`);
        return;
      }
      const text = m.output(dec.decode(new Uint8Array(ev.data as ArrayBuffer), { stream: true }));
      if (text) term.write(text);
    };
    sock.onclose = () => {
      if (closed) return;
      // The shell ended (exit) or the connection dropped: open a new shell, as a new SSH session would.
      term.write(`\r\n\x1b[2m${t(bi('Сеанс закрыт, открываю новый…', 'The session ended; opening a new one…'))}\x1b[0m\r\n`);
      setTimeout(connect, Math.min(10_000, 500 * 2 ** retry++));
    };
  };
  connect();
  requestAnimationFrame(doFit);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(doFit) : null;
  ro?.observe(el);
  const themeObs = new MutationObserver(() => (term.options.theme = readTheme()));
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const send = (d: string) => {
    if (ws?.readyState !== WebSocket.OPEN) return;
    m.input(d);
    ws.send(enc.encode(d));
  };
  const onData = term.onData((d) => {
    if (o.inputReady?.() ?? true) send(d);
  });
  const offCmd = m.on((ev) => {
    if (ev.t !== 'cmd.done') return;
    const rec = ev.record as { line: string; out: string; exit: number } | undefined;
    if (rec) document.dispatchEvent(new CustomEvent('dt:terminal', { detail: { machine: m.id, line: rec.line, out: rec.out, exit: rec.exit } }));
  });
  return {
    terminal: term,
    focus: () => term.focus(),
    type(text: string) {
      send('\x15' + text);
      term.focus();
    },
    write: (text: string) => term.write(text.replace(/\r?\n/g, '\r\n')),
    dispose() {
      closed = true;
      ws?.close();
      offCmd();
      onData.dispose();
      ro?.disconnect();
      themeObs.disconnect();
      term.dispose();
    },
  };
}
