const MAGIC = [0x53, 0x54, 0x4e, 0x31] as const; // "STN1"
export const PACKET_HEADER_SIZE = 9;
const AES_OVERHEAD_BYTES = 16 + 12 + 16; // 16B salt + 12B IV + 16B GCM tag

export class StegoError extends Error {
  code:
    | 'INVALID_HEADER'
    | 'CAPACITY_EXCEEDED'
    | 'PASSWORD_REQUIRED'
    | 'WRONG_PASSWORD'
    | 'UNSUPPORTED_FORMAT';

  constructor(
    code:
      | 'INVALID_HEADER'
      | 'CAPACITY_EXCEEDED'
      | 'PASSWORD_REQUIRED'
      | 'WRONG_PASSWORD'
      | 'UNSUPPORTED_FORMAT',
    message: string
  ) {
    super(message);
    this.name = 'StegoError';
    this.code = code;
  }
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

export function getUtf8ByteLength(text: string): number {
  return textEncoder.encode(text).length;
}

export function estimatePacketSize(secretText: string, hasPassword: boolean): number {
  const utf8Len = getUtf8ByteLength(secretText);
  return PACKET_HEADER_SIZE + utf8Len + (hasPassword ? AES_OVERHEAD_BYTES : 0);
}

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function buildPacket(secretText: string, password?: string): Promise<Uint8Array> {
  const plainBytes = textEncoder.encode(secretText);
  const useEncryption = Boolean(password && password.length > 0);

  let body: Uint8Array;
  if (useEncryption && password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt);
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      plainBytes
    );
    const cipherBytes = new Uint8Array(cipherBuffer);
    body = new Uint8Array(salt.length + iv.length + cipherBytes.length);
    body.set(salt, 0);
    body.set(iv, salt.length);
    body.set(cipherBytes, salt.length + iv.length);
  } else {
    body = plainBytes;
  }

  const packet = new Uint8Array(PACKET_HEADER_SIZE + body.length);
  packet[0] = MAGIC[0];
  packet[1] = MAGIC[1];
  packet[2] = MAGIC[2];
  packet[3] = MAGIC[3];
  packet[4] = useEncryption ? 0x01 : 0x00;

  const view = new DataView(packet.buffer);
  view.setUint32(5, body.length, false);
  packet.set(body, PACKET_HEADER_SIZE);

  return packet;
}

export interface ParsedHeader {
  valid: boolean;
  encrypted: boolean;
  payloadLength: number;
}

export function parseHeader(headerBytes: Uint8Array): ParsedHeader {
  if (headerBytes.length < PACKET_HEADER_SIZE) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const magicValid =
    headerBytes[0] === MAGIC[0] &&
    headerBytes[1] === MAGIC[1] &&
    headerBytes[2] === MAGIC[2] &&
    headerBytes[3] === MAGIC[3];

  if (!magicValid) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const flags = headerBytes[4];
  if (flags !== 0x00 && flags !== 0x01) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const view = new DataView(headerBytes.buffer, headerBytes.byteOffset, PACKET_HEADER_SIZE);
  const payloadLength = view.getUint32(5, false);

  return {
    valid: true,
    encrypted: flags === 0x01,
    payloadLength,
  };
}

export async function decodePacketBody(
  bodyBytes: Uint8Array,
  encrypted: boolean,
  password?: string
): Promise<string> {
  if (!encrypted) {
    try {
      return textDecoder.decode(bodyBytes);
    } catch {
      throw new StegoError('INVALID_HEADER', 'Data teks tersembunyi rusak atau tidak valid.');
    }
  }

  if (!password || password.length === 0) {
    throw new StegoError(
      'PASSWORD_REQUIRED',
      'Pesan ini dilindungi kata sandi. Masukkan kata sandi untuk membukanya.'
    );
  }

  if (bodyBytes.length < AES_OVERHEAD_BYTES) {
    throw new StegoError('INVALID_HEADER', 'Payload terenkripsi tidak lengkap.');
  }

  const salt = bodyBytes.slice(0, 16);
  const iv = bodyBytes.slice(16, 28);
  const cipherBytes = bodyBytes.slice(28);

  try {
    const key = await deriveAesKey(password, salt);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );
    return textDecoder.decode(new Uint8Array(plainBuffer));
  } catch {
    throw new StegoError(
      'WRONG_PASSWORD',
      'Kata sandi salah atau media telah mengalami kompresi ulang.'
    );
  }
}
