// The WebCrypto demo of lesson 7.5 (csmath.webcrypto): the learner's own
// browser creates two key pairs on X25519 (P-256 when X25519 is missing),
// derives the shared secret for Alice and for Bob, checks that the two are
// equal and encrypts the learner's message with AES-GCM under that secret.
// Every number on screen comes from crypto.subtle; nothing is simulated.

import { clear, h } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import type { Mounted, Section, WidgetReg } from '../../../core/types';
import './m07.css';

const U = {
  run: bi('Создать ключи и зашифровать', 'Create keys and encrypt'),
  message: bi('Сообщение', 'Message'),
  start: bi('Привет, Боб!', 'Hello, Bob!'),
  curve: bi('Кривая: {c}', 'Curve: {c}'),
  alice: bi('Открытый ключ Алисы, длина в байтах: {n}', 'Alice’s public key, length in bytes: {n}'),
  bob: bi('Открытый ключ Боба, длина в байтах: {n}', 'Bob’s public key, length in bytes: {n}'),
  secretA: bi('Секрет, который получила Алиса', 'The secret Alice got'),
  secretB: bi('Секрет, который получил Боб', 'The secret Bob got'),
  same: bi('Секреты совпадают: оба посчитали a·b·G, хотя по проводу шли только открытые ключи.', 'The secrets match: both computed a·b·G, although only the public keys went over the wire.'),
  differ: bi('Секреты не совпали.', 'The secrets do not match.'),
  cipher: bi('Шифротекст AES-GCM, длина в байтах: {n} (сообщение и 16 байтов проверочного кода)', 'AES-GCM ciphertext, length in bytes: {n} (the message and a 16-byte authentication tag)'),
  back: bi('Боб расшифровал своим секретом', 'Bob decrypted with his secret'),
  none: bi('Этот браузер не поддерживает обмен на кривых в WebCrypto, поэтому показать его здесь нельзя.', 'This browser does not support curve key exchange in WebCrypto, so it cannot be shown here.'),
};

const hex = (b: ArrayBuffer | Uint8Array) => Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join(' ');

type Algo = { name: 'X25519' } | { name: 'ECDH'; namedCurve: 'P-256' };

async function pair(subtle: SubtleCrypto): Promise<{ algo: Algo; a: CryptoKeyPair; b: CryptoKeyPair }> {
  const tries: Algo[] = [{ name: 'X25519' }, { name: 'ECDH', namedCurve: 'P-256' }];
  for (const algo of tries) {
    try {
      const a = (await subtle.generateKey(algo, true, ['deriveBits'])) as CryptoKeyPair;
      const b = (await subtle.generateKey(algo, true, ['deriveBits'])) as CryptoKeyPair;
      return { algo, a, b };
    } catch {
      /* try the next curve */
    }
  }
  throw new Error('no curve');
}

export function mountWebcrypto(root: HTMLElement): Mounted {
  const input = h('input.m7-wc-msg', { type: 'text', value: t(U.start), 'aria-label': t(U.message), maxlength: 80 }) as HTMLInputElement;
  const out = h('div.m7-wc-out', { 'aria-live': 'polite' });
  let alive = true;
  let said = '';
  const row = (label: string, value: string) => h('div.m7-wc-row', {}, h('div.m7-wc-label', {}, label), h('code.m7-wc-val', {}, value));

  const run = async () => {
    const subtle = globalThis.crypto?.subtle;
    clear(out);
    if (!subtle) {
      out.append(h('p', {}, t(U.none)));
      said = t(U.none);
      return;
    }
    try {
      const { algo, a, b } = await pair(subtle);
      const pubA = await subtle.exportKey('raw', a.publicKey);
      const pubB = await subtle.exportKey('raw', b.publicKey);
      const derive = { ...algo } as unknown as EcdhKeyDeriveParams;
      const bits = 256;
      const sA = await subtle.deriveBits({ ...derive, public: b.publicKey }, a.privateKey, bits);
      const sB = await subtle.deriveBits({ ...derive, public: a.publicKey }, b.privateKey, bits);
      const same = hex(sA) === hex(sB);
      const keyA = await subtle.importKey('raw', sA, 'AES-GCM', false, ['encrypt']);
      const keyB = await subtle.importKey('raw', sB, 'AES-GCM', false, ['decrypt']);
      const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(input.value);
      const c = await subtle.encrypt({ name: 'AES-GCM', iv }, keyA, plain);
      const back = new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv }, keyB, c));
      if (!alive) return;
      const curve = algo.name === 'X25519' ? 'X25519' : 'P-256';
      out.append(
        h('p.m7-wc-curve', {}, t(fmt(U.curve, { c: curve }))),
        row(t(fmt(U.alice, { n: pubA.byteLength })), hex(pubA)),
        row(t(fmt(U.bob, { n: pubB.byteLength })), hex(pubB)),
        row(t(U.secretA), hex(sA)),
        row(t(U.secretB), hex(sB)),
        h('p', {}, t(same ? U.same : U.differ)),
        row(t(fmt(U.cipher, { n: c.byteLength })), hex(c)),
        row(t(U.back), back),
      );
      said = `${curve}; ${t(same ? U.same : U.differ)} ${t(U.back)}: ${back}`;
    } catch {
      if (!alive) return;
      out.append(h('p', {}, t(U.none)));
      said = t(U.none);
    }
  };

  const wrap = h(
    'div.m7-wc',
    {},
    h('label.m7-wc-field', {}, h('span', {}, t(U.message)), input),
    h('button.btn', { type: 'button', onclick: () => void run() }, t(U.run)),
    out,
  );
  root.append(wrap);
  return {
    dispose() {
      alive = false;
      wrap.remove();
    },
    describe: () => said,
  };
}

export const webcryptoWidget: WidgetReg = { id: 'csmath.webcrypto', mount: (el) => mountWebcrypto(el) };

export const webcryptoSection = (id: string): Section => ({ id, kind: 'widget', step: 'try', widget: 'csmath.webcrypto', props: {} });
