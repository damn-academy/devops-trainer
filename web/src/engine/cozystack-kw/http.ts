// A minimal HTTP/1.1 client over a byte stream into a Go program of the tab
// (kube.wasm's connect('127.0.0.1:8080', ...)). Each request opens its own
// connection with `Connection: close`, so a watch simply keeps its stream.
// The result is a standard Response whose body streams as bytes arrive,
// which is what the console's fetch-based Kubernetes client expects.

export interface ByteConn {
  write(b: Uint8Array): void;
  end(): void;
  close(): void;
}

export type Dial = (onData: (b: Uint8Array) => void, onClose: (err?: string) => void) => ByteConn;

const enc = new TextEncoder();
const dec = new TextDecoder();

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (!a.length) return b;
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

function indexOfCRLFCRLF(b: Uint8Array): number {
  for (let i = 0; i + 3 < b.length; i++) if (b[i] === 13 && b[i + 1] === 10 && b[i + 2] === 13 && b[i + 3] === 10) return i;
  return -1;
}

/** Decodes Transfer-Encoding: chunked incrementally. */
export class ChunkedDecoder {
  private buf: Uint8Array = new Uint8Array(0);
  private left = -1; // bytes left in the current chunk; -1 = expecting a size line
  done = false;

  push(b: Uint8Array): Uint8Array[] {
    this.buf = concat(this.buf, b);
    const out: Uint8Array[] = [];
    for (;;) {
      if (this.done) return out;
      if (this.left < 0) {
        let i = 0;
        while (i + 1 < this.buf.length && !(this.buf[i] === 13 && this.buf[i + 1] === 10)) i++;
        if (i + 1 >= this.buf.length) return out;
        const size = parseInt(dec.decode(this.buf.subarray(0, i)).split(';')[0].trim(), 16);
        this.buf = this.buf.subarray(i + 2);
        if (!Number.isFinite(size)) throw new Error('bad chunk size');
        if (size === 0) {
          this.done = true;
          return out;
        }
        this.left = size;
      }
      if (this.left > 0) {
        if (!this.buf.length) return out;
        const n = Math.min(this.left, this.buf.length);
        out.push(this.buf.slice(0, n));
        this.buf = this.buf.subarray(n);
        this.left -= n;
      }
      if (this.left === 0) {
        if (this.buf.length < 2) return out;
        this.buf = this.buf.subarray(2); // CRLF after the chunk
        this.left = -1;
      }
    }
  }
}

export interface RequestInitLite {
  method?: string;
  /** A record, or pairs when a header repeats (Impersonate-Group). */
  headers?: Record<string, string> | [string, string][];
  body?: Uint8Array | string;
  signal?: AbortSignal;
}

/** Sends one HTTP request over a new connection from dial and resolves with the response headers; the body streams. */
export function httpRequest(dial: Dial, path: string, init: RequestInitLite = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const body = typeof init.body === 'string' ? enc.encode(init.body) : init.body;
  return new Promise<Response>((resolve, reject) => {
    let head: Uint8Array = new Uint8Array(0);
    let gotHead = false;
    let ctrl: ReadableStreamDefaultController<Uint8Array> | null = null;
    let chunked: ChunkedDecoder | null = null;
    let remaining = -1; // Content-Length left, -1 = until close
    let finished = false;
    const finish = (err?: string) => {
      if (finished) return;
      finished = true;
      if (!gotHead) {
        reject(new Error(err ?? 'connection closed before the response'));
        return;
      }
      try {
        if (err && ctrl) ctrl.error(new Error(err));
        else ctrl?.close();
      } catch {
        /* already closed by the reader */
      }
      conn.close();
    };
    const deliver = (b: Uint8Array) => {
      if (!ctrl || finished) return;
      if (chunked) {
        for (const c of chunked.push(b)) ctrl.enqueue(c);
        if (chunked.done) finish();
        return;
      }
      if (remaining >= 0) {
        const part = b.subarray(0, remaining);
        if (part.length) ctrl.enqueue(part.slice());
        remaining -= part.length;
        if (remaining === 0) finish();
        return;
      }
      ctrl.enqueue(b.slice());
    };
    const conn = dial(
      (b) => {
        if (gotHead) {
          deliver(b);
          return;
        }
        head = concat(head, b);
        const at = indexOfCRLFCRLF(head);
        if (at < 0) return;
        gotHead = true;
        const lines = dec.decode(head.subarray(0, at)).split('\r\n');
        const rest = head.subarray(at + 4);
        const [, code, ...reason] = lines[0].split(' ');
        const headers = new Headers();
        for (const l of lines.slice(1)) {
          const c = l.indexOf(':');
          if (c > 0) headers.append(l.slice(0, c).trim(), l.slice(c + 1).trim());
        }
        const status = Number(code);
        chunked = /chunked/i.test(headers.get('transfer-encoding') ?? '') ? new ChunkedDecoder() : null;
        remaining = !chunked && headers.has('content-length') ? Number(headers.get('content-length')) : -1;
        const noBody = method === 'HEAD' || status === 204 || status === 304 || remaining === 0;
        const stream = noBody ? null : new ReadableStream<Uint8Array>({
          start: (c) => { ctrl = c; },
          cancel: () => { finished = true; conn.close(); },
        });
        resolve(new Response(stream, { status, statusText: reason.join(' '), headers }));
        if (noBody) {
          finished = true;
          conn.close();
          return;
        }
        if (rest.length) deliver(rest);
      },
      (err) => finish(err),
    );
    init.signal?.addEventListener('abort', () => {
      if (!gotHead) reject(new DOMException('aborted', 'AbortError'));
      finish('aborted');
      conn.close();
    });
    const lines = [`${method} ${path} HTTP/1.1`, 'Host: kubernetes.default.svc', 'Connection: close', 'User-Agent: cozystack-kw'];
    const pairs = Array.isArray(init.headers) ? init.headers : Object.entries(init.headers ?? {});
    for (const [k, v] of pairs) {
      if (!/^(host|connection|content-length)$/i.test(k)) lines.push(`${k}: ${v}`);
    }
    if (body) lines.push(`Content-Length: ${body.length}`);
    conn.write(enc.encode(lines.join('\r\n') + '\r\n\r\n'));
    if (body?.length) conn.write(body);
  });
}
