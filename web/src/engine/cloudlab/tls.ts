// A minimal TLS 1.3 server on WebCrypto, so that a JavaScript handler can sit
// behind kube-apiserver's API Aggregation Layer: the aggregator always talks
// HTTPS to an APIService backend. One cipher suite (TLS_AES_128_GCM_SHA256),
// key exchange X25519 or P-256, an ECDSA P-256 certificate made at start.
// The APIService sets insecureSkipTLSVerify, so the certificate only has to
// parse and carry the key that signs CertificateVerify. No client
// certificates, no session tickets, no ALPN (the client falls back to
// HTTP/1.1).

const enc = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;

function cat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const u8 = (...b: number[]) => new Uint8Array(b);
const u16 = (n: number) => u8(n >> 8, n & 255);
const u24 = (n: number) => u8(n >> 16, (n >> 8) & 255, n & 255);
const vec8 = (b: Uint8Array) => cat(u8(b.length), b);
const vec16 = (b: Uint8Array) => cat(u16(b.length), b);
const vec24 = (b: Uint8Array) => cat(u24(b.length), b);

// ── DER, for the certificate and the ECDSA signature ──────────────────────
function derLen(n: number): Uint8Array {
  if (n < 128) return u8(n);
  const b: number[] = [];
  for (let x = n; x > 0; x >>= 8) b.unshift(x & 255);
  return u8(0x80 | b.length, ...b);
}
const tlv = (tag: number, body: Uint8Array) => cat(u8(tag), derLen(body.length), body);
const seq = (...items: Uint8Array[]) => tlv(0x30, cat(...items));
function derInt(b: Uint8Array): Uint8Array {
  let i = 0;
  while (i < b.length - 1 && b[i] === 0) i++;
  const v = b.subarray(i);
  return tlv(0x02, v[0] & 0x80 ? cat(u8(0), v) : v);
}
const ECDSA_SHA256 = seq(u8(0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02));
const name = (cn: string) => seq(tlv(0x31, seq(u8(0x06, 0x03, 0x55, 0x04, 0x03), tlv(0x0c, enc.encode(cn)))));
const rawSigToDer = (sig: Uint8Array) => seq(derInt(sig.subarray(0, 32)), derInt(sig.subarray(32)));

export interface ServerIdentity {
  key: CryptoKey;
  certDer: Uint8Array;
}

/** A fresh P-256 key and a self-signed certificate for it. */
export async function makeIdentity(cn = 'lab-apiservice'): Promise<ServerIdentity> {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey));
  const serial = crypto.getRandomValues(new Uint8Array(8));
  serial[0] &= 0x7f;
  serial[0] |= 0x01;
  const tbs = seq(
    tlv(0xa0, derInt(u8(2))),
    derInt(serial),
    ECDSA_SHA256,
    name(cn),
    seq(tlv(0x17, enc.encode('250101000000Z')), tlv(0x17, enc.encode('491231235959Z'))),
    name(cn),
    spki,
  );
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, tbs));
  const certDer = seq(tbs, ECDSA_SHA256, tlv(0x03, cat(u8(0), rawSigToDer(sig))));
  return { key: kp.privateKey, certDer };
}

// ── HKDF and the TLS 1.3 key schedule (SHA-256) ───────────────────────────
async function hmac(key: Uint8Array, data: Uint8Array): Promise<Bytes> {
  const k = await crypto.subtle.importKey('raw', key as Bytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data as Bytes));
}
const sha256 = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', b as Bytes));
const extract = (salt: Uint8Array, ikm: Uint8Array) => hmac(salt, ikm);
async function expandLabel(secret: Uint8Array, label: string, context: Uint8Array, length: number): Promise<Bytes> {
  const info = cat(u16(length), vec8(enc.encode(`tls13 ${label}`)), vec8(context));
  const t = await hmac(secret, cat(info, u8(1)));
  return t.slice(0, length);
}

interface Keys { key: CryptoKey; iv: Uint8Array; seq: bigint }
async function trafficKeys(secret: Uint8Array): Promise<Keys> {
  const raw = await expandLabel(secret, 'key', new Uint8Array(0), 16);
  const iv = await expandLabel(secret, 'iv', new Uint8Array(0), 12);
  return { key: await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']), iv, seq: 0n };
}
function nonce(k: Keys): Bytes {
  const n = new Uint8Array(k.iv);
  let s = k.seq++;
  for (let i = 11; i >= 4; i--) {
    n[i] ^= Number(s & 255n);
    s >>= 8n;
  }
  return n;
}

const CT = { ccs: 20, alert: 21, handshake: 22, app: 23 } as const;

/** Bytes in and out of one TLS connection; plaintext to and from the application. */
export interface TlsConn {
  /** Feed bytes received from the client. */
  push(b: Uint8Array): void;
  /** Send application data (after the handshake). */
  write(b: Uint8Array): Promise<void>;
  close(): void;
}

/**
 * The server side of one connection. send gets the bytes for the client;
 * onData gets decrypted application data; onClose fires on close_notify or
 * on an error.
 */
export function tlsServer(id: ServerIdentity, send: (b: Uint8Array) => void, onData: (b: Uint8Array) => void, onClose: (err?: string) => void): TlsConn {
  let inbuf: Uint8Array = new Uint8Array(0);
  let hsbuf: Uint8Array = new Uint8Array(0);
  let state: 'hello' | 'finished' | 'app' | 'closed' = 'hello';
  let readKeys: Keys | null = null;
  let writeKeys: Keys | null = null;
  let appWrite: Keys | null = null;
  let appRead: Keys | null = null;
  let queue = Promise.resolve();
  let writeChain = Promise.resolve();

  const fail = (e: unknown) => {
    if (state === 'closed') return;
    state = 'closed';
    onClose(String(e));
  };

  const record = (type: number, body: Uint8Array) => cat(u8(type, 3, 3), u16(body.length), body);
  async function seal(k: Keys, type: number, data: Uint8Array): Promise<Bytes> {
    const inner = cat(data, u8(type));
    const header = u8(CT.app, 3, 3, ...u16(inner.length + 16));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce(k), additionalData: header }, k.key, inner));
    return cat(header, ct);
  }
  async function open(k: Keys, header: Uint8Array, body: Uint8Array): Promise<{ type: number; data: Uint8Array }> {
    const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce(k), additionalData: header as Bytes }, k.key, body as Bytes));
    let i = pt.length - 1;
    while (i >= 0 && pt[i] === 0) i--;
    return { type: pt[i], data: pt.subarray(0, i) };
  }

  async function onClientHello(msg: Uint8Array) {
    // msg is the whole handshake message (type 1, length, body).
    const b = msg.subarray(4);
    let p = 2 + 32;
    const sid = b.subarray(p + 1, p + 1 + b[p]);
    p += 1 + b[p];
    const csLen = (b[p] << 8) | b[p + 1];
    const suites = b.subarray(p + 2, p + 2 + csLen);
    p += 2 + csLen;
    p += 1 + b[p];
    const extEnd = p + 2 + ((b[p] << 8) | b[p + 1]);
    p += 2;
    let shares: { group: number; key: Uint8Array }[] = [];
    let tls13 = false;
    while (p + 4 <= extEnd) {
      const type = (b[p] << 8) | b[p + 1];
      const len = (b[p + 2] << 8) | b[p + 3];
      const e = b.subarray(p + 4, p + 4 + len);
      p += 4 + len;
      if (type === 43) {
        for (let i = 1; i + 1 < e.length; i += 2) if (e[i] === 3 && e[i + 1] === 4) tls13 = true;
      } else if (type === 51) {
        shares = [];
        for (let i = 2; i + 4 <= e.length;) {
          const group = (e[i] << 8) | e[i + 1];
          const kl = (e[i + 2] << 8) | e[i + 3];
          shares.push({ group, key: e.subarray(i + 4, i + 4 + kl) });
          i += 4 + kl;
        }
      }
    }
    let hasSuite = false;
    for (let i = 0; i + 1 < suites.length; i += 2) if (suites[i] === 0x13 && suites[i + 1] === 0x01) hasSuite = true;
    if (!tls13 || !hasSuite) throw new Error('client does not offer TLS 1.3 with TLS_AES_128_GCM_SHA256');
    const share = shares.find((s) => s.group === 0x001d) ?? shares.find((s) => s.group === 0x0017);
    if (!share) throw new Error('client offers no X25519 or P-256 key share');
    const alg = share.group === 0x001d ? { name: 'X25519' } : { name: 'ECDH', namedCurve: 'P-256' };
    const mine = await crypto.subtle.generateKey(alg, true, ['deriveBits']) as CryptoKeyPair;
    const myPub = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
    const theirs = await crypto.subtle.importKey('raw', share.key as Bytes, alg, false, []);
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: alg.name, public: theirs } as EcdhKeyDeriveParams, mine.privateKey, 256));

    const exts = cat(u16(43), u16(2), u16(0x0304), u16(51), u16(4 + myPub.length), u16(share.group), vec16(myPub));
    const shBody = cat(u16(0x0303), crypto.getRandomValues(new Uint8Array(32)), vec8(sid), u8(0x13, 0x01, 0), vec16(exts));
    const sh = cat(u8(2), vec24(shBody));
    let transcript = cat(msg, sh);
    send(record(CT.handshake, sh));
    send(record(CT.ccs, u8(1)));

    const zeros = new Uint8Array(32);
    const early = await extract(zeros, zeros);
    const empty = await sha256(new Uint8Array(0));
    const hs = await extract(await expandLabel(early, 'derived', empty, 32), shared);
    const h1 = await sha256(transcript);
    const cHs = await expandLabel(hs, 'c hs traffic', h1, 32);
    const sHs = await expandLabel(hs, 's hs traffic', h1, 32);
    writeKeys = await trafficKeys(sHs);
    readKeys = await trafficKeys(cHs);

    const ee = cat(u8(8), vec24(u16(0)));
    const cert = cat(u8(11), vec24(cat(u8(0), vec24(cat(vec24(id.certDer), u16(0))))));
    transcript = cat(transcript, ee, cert);
    const toSign = cat(new Uint8Array(64).fill(0x20), enc.encode('TLS 1.3, server CertificateVerify'), u8(0), await sha256(transcript));
    const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, id.key, toSign));
    const cv = cat(u8(15), vec24(cat(u16(0x0403), vec16(rawSigToDer(raw)))));
    transcript = cat(transcript, cv);
    const fin = cat(u8(20), vec24(await hmac(await expandLabel(sHs, 'finished', new Uint8Array(0), 32), await sha256(transcript))));
    transcript = cat(transcript, fin);
    send(await seal(writeKeys, CT.handshake, cat(ee, cert, cv, fin)));

    const master = await extract(await expandLabel(hs, 'derived', empty, 32), zeros);
    const h2 = await sha256(transcript);
    appRead = await trafficKeys(await expandLabel(master, 'c ap traffic', h2, 32));
    appWrite = await trafficKeys(await expandLabel(master, 's ap traffic', h2, 32));
    state = 'finished';
  }

  async function onRecord(type: number, header: Uint8Array, body: Uint8Array) {
    if (state === 'closed') return;
    if (type === CT.ccs) return;
    if (type === CT.alert && !readKeys) return fail('alert from the client');
    if (state === 'hello') {
      if (type !== CT.handshake) throw new Error(`unexpected record ${type} before ClientHello`);
      hsbuf = cat(hsbuf, body);
      if (hsbuf.length < 4) return;
      const len = (hsbuf[1] << 16) | (hsbuf[2] << 8) | hsbuf[3];
      if (hsbuf.length < 4 + len) return;
      const msg = hsbuf.slice(0, 4 + len);
      hsbuf = new Uint8Array(0);
      if (msg[0] !== 1) throw new Error('expected ClientHello');
      await onClientHello(msg);
      return;
    }
    if (type !== CT.app) throw new Error(`unexpected record ${type}`);
    const k = state === 'finished' ? readKeys! : appRead!;
    const inner = await open(k, header, body);
    if (inner.type === CT.alert) {
      state = 'closed';
      onClose();
      return;
    }
    if (state === 'finished') {
      // The client's Finished (a handshake message, type 20). Not verified: the
      // AEAD already proves the client holds the handshake keys.
      if (inner.type === CT.handshake && inner.data[0] === 20) state = 'app';
      return;
    }
    if (inner.type === CT.app) onData(inner.data);
    // Post-handshake handshake messages (KeyUpdate) are not supported; ignore others.
  }

  return {
    push(b) {
      if (state === 'closed') return;
      inbuf = cat(inbuf, b);
      while (inbuf.length >= 5) {
        const len = (inbuf[3] << 8) | inbuf[4];
        if (inbuf.length < 5 + len) break;
        const header = inbuf.slice(0, 5);
        const body = inbuf.slice(5, 5 + len);
        inbuf = inbuf.subarray(5 + len);
        queue = queue.then(() => onRecord(header[0], header, body)).catch(fail);
      }
    },
    write(b) {
      writeChain = writeChain.then(async () => {
        await queue;
        if (state === 'closed' || !appWrite) return;
        for (let i = 0; i < b.length || i === 0; i += 16000) {
          send(await seal(appWrite, CT.app, b.subarray(i, i + 16000)));
          if (b.length === 0) break;
        }
      });
      return writeChain;
    },
    close() {
      if (state === 'closed') return;
      const k = appWrite;
      writeChain = writeChain.then(async () => {
        if (k) send(await seal(k, CT.alert, u8(1, 0)));
      }).catch(() => {});
      state = 'closed';
    },
  };
}
