# Wrong: keeps the text as it is, with a checksum, so the archive is not smaller.
import binascii


def compress(text):
    data = text.encode('utf-8')
    return binascii.crc32(data).to_bytes(4, 'big') + data


def decompress(blob):
    data = blob[4:]
    if binascii.crc32(data).to_bytes(4, 'big') != blob[:4]:
        raise ValueError('damaged')
    return data.decode('utf-8')
