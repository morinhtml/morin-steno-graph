import {
  PACKET_HEADER_SIZE,
  StegoError,
  buildPacket,
  decodePacketBody,
  parseHeader,
} from './crypto';

// 2 bits per zero-width character
const ZW_CHARS = ['\u200B', '\u200C', '\u200D', '\uFEFF'] as const;
const SENTINEL = '\u2060'; // Word Joiner framing

const CHAR_TO_BITS = new Map<string, number>([
  ['\u200B', 0],
  ['\u200C', 1],
  ['\u200D', 2],
  ['\uFEFF', 3],
]);

export interface EncodedTextResult {
  combinedText: string;
  invisibleCharCount: number;
  bytesUsed: number;
}

export interface DecodedTextResult {
  text: string;
  encrypted: boolean;
  bytesRead: number;
}

function bytesToZeroWidth(bytes: Uint8Array): string {
  let encoded = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    encoded += ZW_CHARS[(b >> 6) & 0x03];
    encoded += ZW_CHARS[(b >> 4) & 0x03];
    encoded += ZW_CHARS[(b >> 2) & 0x03];
    encoded += ZW_CHARS[b & 0x03];
  }
  return `${SENTINEL}${encoded}${SENTINEL}`;
}

function zeroWidthToBytes(zwString: string): Uint8Array | null {
  if (zwString.length === 0 || zwString.length % 4 !== 0) return null;
  const bytes = new Uint8Array(zwString.length / 4);

  for (let i = 0; i < bytes.length; i++) {
    const c0 = CHAR_TO_BITS.get(zwString[i * 4]);
    const c1 = CHAR_TO_BITS.get(zwString[i * 4 + 1]);
    const c2 = CHAR_TO_BITS.get(zwString[i * 4 + 2]);
    const c3 = CHAR_TO_BITS.get(zwString[i * 4 + 3]);

    if (c0 === undefined || c1 === undefined || c2 === undefined || c3 === undefined) {
      return null;
    }
    bytes[i] = (c0 << 6) | (c1 << 4) | (c2 << 2) | c3;
  }

  return bytes;
}

export async function encodeTextInText(
  carrierText: string,
  secretText: string,
  password?: string
): Promise<EncodedTextResult> {
  const cleanCarrier = stripHiddenText(carrierText);
  if (cleanCarrier.trim().length === 0) {
    throw new StegoError(
      'CAPACITY_EXCEEDED',
      'Masukkan teks pembawa terlebih dahulu (minimal 1 kata atau kalimat).'
    );
  }

  const packet = await buildPacket(secretText, password);
  const zwBlock = bytesToZeroWidth(packet);

  // Insert invisibly after the first space (or after index 1 if single word)
  const spaceIndex = cleanCarrier.indexOf(' ');
  const insertAt = spaceIndex > 0 ? spaceIndex : Math.min(1, cleanCarrier.length);

  const combinedText =
    cleanCarrier.slice(0, insertAt) + zwBlock + cleanCarrier.slice(insertAt);

  return {
    combinedText,
    invisibleCharCount: zwBlock.length,
    bytesUsed: packet.length - PACKET_HEADER_SIZE,
  };
}

export function stripHiddenText(input: string): string {
  return input.replace(/[\u200B\u200C\u200D\uFEFF\u2060]/g, '');
}

export function hasHiddenTextSignature(input: string): boolean {
  return input.includes(SENTINEL) || /[\u200B\u200C\u200D\uFEFF]{16,}/.test(input);
}

export async function decodeTextFromText(
  carrierWithHidden: string,
  password?: string
): Promise<DecodedTextResult> {
  // Prefer extracting block framed by SENTINEL
  const start = carrierWithHidden.indexOf(SENTINEL);
  const end = carrierWithHidden.lastIndexOf(SENTINEL);

  let zwStream = '';
  if (start !== -1 && end > start) {
    zwStream = carrierWithHidden
      .slice(start + 1, end)
      .replace(/[^\u200B\u200C\u200D\uFEFF]/g, '');
  } else {
    zwStream = carrierWithHidden.replace(/[^\u200B\u200C\u200D\uFEFF]/g, '');
  }

  const rawBytes = zeroWidthToBytes(zwStream);
  if (!rawBytes || rawBytes.length < PACKET_HEADER_SIZE) {
    throw new StegoError(
      'INVALID_HEADER',
      'Tidak ditemukan pesan rahasia (Zero-Width) di dalam teks ini.'
    );
  }

  const header = parseHeader(rawBytes.slice(0, PACKET_HEADER_SIZE));
  if (!header.valid || PACKET_HEADER_SIZE + header.payloadLength > rawBytes.length) {
    throw new StegoError(
      'INVALID_HEADER',
      'Struktur pesan rahasia tidak dikenali atau terpotong saat disalin.'
    );
  }

  const bodyBytes = rawBytes.slice(
    PACKET_HEADER_SIZE,
    PACKET_HEADER_SIZE + header.payloadLength
  );

  const text = await decodePacketBody(bodyBytes, header.encrypted, password);
  return {
    text,
    encrypted: header.encrypted,
    bytesRead: header.payloadLength,
  };
}
