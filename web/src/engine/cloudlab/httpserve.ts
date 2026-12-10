// The server side of HTTP/1.1 over a byte stream (a TLS connection from the
// aggregator): keep-alive, Content-Length and chunked request bodies, one
// request at a time; each request goes to a fetch-style handler. Responses
// are sent with Content-Length, or chunked when the body is a stream of
// unknown length (a watch).

import { ChunkedDecoder } from '../cozystack-kw/http';
import type { ServiceHandler } from './types';

const enc = new TextEncoder();
const dec = new TextDecoder();

function cat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

export interface HttpServerConn {
  push(b: Uint8Array): void;
}

/** Serves requests read from push() with handler; write sends response bytes, close ends the connection. */
export function httpServer(handler: ServiceHandler, write: (b: Uint8Array) => Promise<void> | void, close: () => void, base = 'https://apiservice.local'): HttpServerConn {
  let buf: Uint8Array = new Uint8Array(0);
  let busy = false;

  const pump = async () => {
    if (busy) return;
    busy = true;
    try {
      for (;;) {
        let at = -1;
        for (let i = 0; i + 3 < buf.length; i++) if (buf[i] === 13 && buf[i + 1] === 10 && buf[i + 2] === 13 && buf[i + 3] === 10) { at = i; break; }
        if (at < 0) return;
        const lines = dec.decode(buf.subarray(0, at)).split('\r\n');
        const [method, target] = lines[0].split(' ');
        const headers = new Headers();
        for (const l of lines.slice(1)) {
          const c = l.indexOf(':');
          if (c > 0) headers.append(l.slice(0, c).trim(), l.slice(c + 1).trim());
        }
        let rest = buf.subarray(at + 4);
        let body: Uint8Array | undefined;
        if (/chunked/i.test(headers.get('transfer-encoding') ?? '')) {
          const d = new ChunkedDecoder();
          const parts = d.push(rest);
          if (!d.done) return; // wait for the whole body
          body = parts.reduce((a, p) => cat(a, p), new Uint8Array(0));
          rest = new Uint8Array(0); // trailing bytes after a chunked body are rare; dropped
          headers.delete('transfer-encoding');
        } else {
          const len = Number(headers.get('content-length') ?? 0);
          if (rest.length < len) return;
          body = len ? rest.slice(0, len) : undefined;
          rest = rest.subarray(len);
        }
        buf = rest.slice();
        const keep = !/close/i.test(headers.get('connection') ?? '');
        let res: Response;
        try {
          const hasBody = body && !/^(GET|HEAD)$/i.test(method);
          res = await handler(new Request(new URL(target, base).href, { method, headers, body: hasBody ? (body as Uint8Array<ArrayBuffer>) : undefined }));
        } catch (e) {
          res = new Response(JSON.stringify({ kind: 'Status', apiVersion: 'v1', status: 'Failure', message: String(e), code: 500 }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
        await respond(res, method, keep);
        if (!keep) {
          close();
          return;
        }
      }
    } finally {
      busy = false;
    }
  };

  const respond = async (res: Response, method: string, keep: boolean) => {
    const head = [`HTTP/1.1 ${res.status} ${res.statusText || 'OK'}`];
    res.headers.forEach((v, k) => {
      if (!/^(content-length|transfer-encoding|connection)$/i.test(k)) head.push(`${k}: ${v}`);
    });
    if (!keep) head.push('Connection: close');
    // A handler marks a long-lived body (a watch) with X-Lab-Stream: 1.
    const streaming = res.headers.get('x-lab-stream') === '1';
    if (!res.body || method === 'HEAD') {
      head.push('Content-Length: 0');
      await write(enc.encode(head.join('\r\n') + '\r\n\r\n'));
      return;
    }
    if (!streaming) {
      const b = new Uint8Array(await res.arrayBuffer());
      head.push(`Content-Length: ${b.length}`);
      await write(cat(enc.encode(head.join('\r\n') + '\r\n\r\n'), b));
      return;
    }
    head.push('Transfer-Encoding: chunked');
    await write(enc.encode(head.join('\r\n') + '\r\n\r\n'));
    const r = res.body.getReader();
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      if (value.length) await write(cat(enc.encode(`${value.length.toString(16)}\r\n`), cat(value, enc.encode('\r\n'))));
    }
    await write(enc.encode('0\r\n\r\n'));
  };

  return {
    push(b) {
      buf = cat(buf, b);
      void pump().then(() => { if (buf.length) void pump(); });
    },
  };
}
