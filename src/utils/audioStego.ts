import {
  PACKET_HEADER_SIZE,
  StegoError,
  buildPacket,
  decodePacketBody,
  parseHeader,
} from './crypto';

export interface LoadedAudioInfo {
  sampleRate: number;
  channels: number;
  durationSec: number;
  sampleCount: number;
  capacityBytes: number;
  previewUrl: string;
  name: string;
  isLosslessWav16: boolean;
}

export interface EncodedAudioResult {
  blob: Blob;
  previewUrl: string;
  sampleRate: number;
  channels: number;
  durationSec: number;
  bytesUsed: number;
  capacityBytes: number;
}

export interface DecodedAudioResult {
  text: string;
  encrypted: boolean;
  bytesRead: number;
}

interface ParsedWav {
  sampleRate: number;
  channels: number;
  samples: Int16Array;
}

export function getAudioCapacityBytes(sampleCount: number): number {
  return Math.max(0, Math.floor(sampleCount / 8) - PACKET_HEADER_SIZE);
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(view.getUint8(offset + i));
  }
  return out;
}

export function tryParsePcm16Wav(buffer: ArrayBuffer): ParsedWav | null {
  if (buffer.byteLength < 44) return null;
  const view = new DataView(buffer);

  if (readAscii(view, 0, 4) !== 'RIFF' || readAscii(view, 8, 4) !== 'WAVE') {
    return null;
  }

  let offset = 12;
  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16) {
      audioFormat = view.getUint16(chunkStart, true);
      channels = view.getUint16(chunkStart + 2, true);
      sampleRate = view.getUint32(chunkStart + 4, true);
      bitsPerSample = view.getUint16(chunkStart + 14, true);
    } else if (chunkId === 'data') {
      dataOffset = chunkStart;
      dataSize = Math.min(chunkSize, buffer.byteLength - chunkStart);
      break;
    }

    offset = chunkStart + chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1 || bitsPerSample !== 16 || dataOffset < 0 || channels < 1) {
    return null;
  }

  const sampleCount = Math.floor(dataSize / 2);
  const samples = new Int16Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    samples[i] = view.getInt16(dataOffset + i * 2, true);
  }

  return { sampleRate, channels, samples };
}

function buildWavBlob(samples: Int16Array, sampleRate: number, channels: number): Blob {
  const dataByteLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(off + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, samples[i], true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

async function decodeToPcm16(blob: Blob): Promise<{ parsed: ParsedWav; isLosslessWav16: boolean }> {
  const buffer = await blob.arrayBuffer();
  const nativeWav = tryParsePcm16Wav(buffer);
  if (nativeWav) {
    return { parsed: nativeWav, isLosslessWav16: true };
  }

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  try {
    const audioBuffer = await audioCtx.decodeAudioData(buffer.slice(0));
    const channels = Math.min(2, audioBuffer.numberOfChannels);
    const length = audioBuffer.length;
    const samples = new Int16Array(length * channels);

    const channelData: Float32Array[] = [];
    for (let c = 0; c < channels; c++) {
      channelData.push(audioBuffer.getChannelData(c));
    }

    for (let i = 0; i < length; i++) {
      for (let c = 0; c < channels; c++) {
        const clamped = Math.max(-1, Math.min(1, channelData[c][i]));
        samples[i * channels + c] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
      }
    }

    return {
      parsed: {
        sampleRate: audioBuffer.sampleRate,
        channels,
        samples,
      },
      isLosslessWav16: false,
    };
  } finally {
    await audioCtx.close();
  }
}

export function createSampleWavFile(): File {
  const sampleRate = 44100;
  const durationSec = 3.6;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Int16Array(totalSamples);

  // Gentle warm harmonic chord progression (C4, E4, G4, B4)
  const notes = [261.63, 329.63, 392.0, 493.88];
  const segmentLen = totalSamples / 3;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const segIdx = Math.min(2, Math.floor(i / segmentLen));
    const pitchShift = segIdx === 0 ? 1 : segIdx === 1 ? 1.12246 : 0.8909;

    let signal = 0;
    for (let n = 0; n < notes.length; n++) {
      const freq = notes[n] * pitchShift;
      signal += Math.sin(2 * Math.PI * freq * t) * (0.22 / (n * 0.35 + 1));
    }

    // Smooth global fade-in & fade-out envelope
    const fadeIn = Math.min(1, t / 0.15);
    const fadeOut = Math.min(1, (durationSec - t) / 0.35);
    const env = fadeIn * fadeOut;

    samples[i] = Math.round(signal * env * 18000);
  }

  const blob = buildWavBlob(samples, sampleRate, 1);
  return new File([blob], 'audio-contoh-harmoni.wav', { type: 'audio/wav' });
}

export async function inspectAudio(file: File): Promise<LoadedAudioInfo> {
  const { parsed, isLosslessWav16 } = await decodeToPcm16(file);
  const durationSec = parsed.samples.length / parsed.channels / parsed.sampleRate;
  return {
    sampleRate: parsed.sampleRate,
    channels: parsed.channels,
    durationSec,
    sampleCount: parsed.samples.length,
    capacityBytes: getAudioCapacityBytes(parsed.samples.length),
    previewUrl: URL.createObjectURL(file),
    name: file.name,
    isLosslessWav16,
  };
}

export async function encodeTextInAudio(
  file: File,
  secretText: string,
  password?: string
): Promise<EncodedAudioResult> {
  const { parsed } = await decodeToPcm16(file);
  const packet = await buildPacket(secretText, password);
  const maxBytes = Math.floor(parsed.samples.length / 8);

  if (packet.length > maxBytes) {
    throw new StegoError(
      'CAPACITY_EXCEEDED',
      `Ukuran pesan (${packet.length.toLocaleString('id-ID')} byte) melebihi kapasitas audio (${maxBytes.toLocaleString('id-ID')} byte).`
    );
  }

  const encodedSamples = new Int16Array(parsed.samples);
  let bitIdx = 0;
  const totalBits = packet.length * 8;

  for (let i = 0; i < encodedSamples.length && bitIdx < totalBits; i++) {
    const bytePos = bitIdx >> 3;
    const bitOffset = 7 - (bitIdx & 7);
    const bit = (packet[bytePos] >> bitOffset) & 1;
    encodedSamples[i] = (encodedSamples[i] & ~1) | bit;
    bitIdx++;
  }

  const blob = buildWavBlob(encodedSamples, parsed.sampleRate, parsed.channels);
  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    sampleRate: parsed.sampleRate,
    channels: parsed.channels,
    durationSec: encodedSamples.length / parsed.channels / parsed.sampleRate,
    bytesUsed: packet.length - PACKET_HEADER_SIZE,
    capacityBytes: getAudioCapacityBytes(encodedSamples.length),
  };
}

function readBytesFromSamples(
  samples: Int16Array,
  startBit: number,
  byteCount: number
): Uint8Array {
  const result = new Uint8Array(byteCount);
  let bitCursor = startBit;

  for (let b = 0; b < byteCount; b++) {
    let val = 0;
    for (let bit = 0; bit < 8; bit++) {
      val = (val << 1) | (samples[bitCursor] & 1);
      bitCursor++;
    }
    result[b] = val;
  }

  return result;
}

export async function decodeTextFromAudio(
  file: File,
  password?: string
): Promise<DecodedAudioResult> {
  const buffer = await file.arrayBuffer();
  const parsed = tryParsePcm16Wav(buffer);

  if (!parsed) {
    throw new StegoError(
      'UNSUPPORTED_FORMAT',
      'Ekstraksi audio memerlukan berkas WAV PCM 16-bit tanpa kompresi.'
    );
  }

  const maxBytes = Math.floor(parsed.samples.length / 8);
  if (maxBytes < PACKET_HEADER_SIZE) {
    throw new StegoError('INVALID_HEADER', 'Durasi audio terlalu pendek untuk memuat pesan.');
  }

  const headerBytes = readBytesFromSamples(parsed.samples, 0, PACKET_HEADER_SIZE);
  const header = parseHeader(headerBytes);

  if (!header.valid || header.payloadLength > maxBytes - PACKET_HEADER_SIZE) {
    throw new StegoError(
      'INVALID_HEADER',
      'Tidak ditemukan pesan steganografi yang valid pada berkas audio ini.'
    );
  }

  const bodyBytes = readBytesFromSamples(
    parsed.samples,
    PACKET_HEADER_SIZE * 8,
    header.payloadLength
  );

  const text = await decodePacketBody(bodyBytes, header.encrypted, password);
  return {
    text,
    encrypted: header.encrypted,
    bytesRead: header.payloadLength,
  };
}
