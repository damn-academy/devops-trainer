# Reference archiver: canonical Huffman codes over the bytes of the UTF-8
# text, a header with the length, a CRC-32 checksum and the code lengths.
import binascii
import heapq
import struct
from collections import Counter


def code_lengths(data):
    freq = Counter(data)
    heap = [(f, i, (b,)) for i, (b, f) in enumerate(sorted(freq.items()))]
    heapq.heapify(heap)
    lengths = {b: 0 for b in freq}
    if len(heap) == 1:
        lengths[heap[0][2][0]] = 1
    k = len(heap)
    while len(heap) > 1:
        f1, _, s1 = heapq.heappop(heap)
        f2, _, s2 = heapq.heappop(heap)
        for b in s1 + s2:
            lengths[b] += 1
        heapq.heappush(heap, (f1 + f2, k, s1 + s2))
        k += 1
    return lengths


def canonical(lengths):
    codes = {}
    code = 0
    prev = 0
    for b in sorted(lengths, key=lambda b: (lengths[b], b)):
        code <<= lengths[b] - prev
        prev = lengths[b]
        codes[b] = (code, lengths[b])
        code += 1
    return codes


def compress(text):
    data = text.encode('utf-8')
    if not data:
        return struct.pack('>IIB', 0, 0, 0)
    lengths = code_lengths(data)
    codes = canonical(lengths)
    out = bytearray()
    acc = 0
    nbits = 0
    for b in data:
        c, n = codes[b]
        acc = (acc << n) | c
        nbits += n
        while nbits >= 8:
            nbits -= 8
            out.append((acc >> nbits) & 255)
        acc &= (1 << nbits) - 1
    if nbits:
        out.append((acc << (8 - nbits)) & 255)
    table = bytes(x for b in sorted(lengths) for x in (b, lengths[b]))
    return struct.pack('>IIB', len(data), binascii.crc32(data), len(lengths) - 1) + table + bytes(out)


def decompress(blob):
    if len(blob) < 9:
        raise ValueError('damaged archive')
    n, crc, k = struct.unpack('>IIB', blob[:9])
    if n == 0:
        if crc != 0 or len(blob) != 9:
            raise ValueError('damaged archive')
        return ''
    k += 1
    table = blob[9:9 + 2 * k]
    lengths = {table[2 * i]: table[2 * i + 1] for i in range(k)}
    codes = {v: b for b, v in canonical(lengths).items()}
    out = bytearray()
    c = 0
    n_bits = 0
    for byte in blob[9 + 2 * k:]:
        for i in range(7, -1, -1):
            c = (c << 1) | ((byte >> i) & 1)
            n_bits += 1
            if (c, n_bits) in codes:
                out.append(codes[(c, n_bits)])
                c = 0
                n_bits = 0
                if len(out) == n:
                    break
            elif n_bits > 64:
                raise ValueError('damaged archive')
        if len(out) == n:
            break
    data = bytes(out)
    if len(data) != n or binascii.crc32(data) != crc:
        raise ValueError('damaged archive')
    return data.decode('utf-8')
