import {
  PACKET_HEADER_SIZE,
  StegoError,
  buildPacket,
  decodePacketBody,
  parseHeader,
} from './crypto';

export interface LoadedImageInfo {
  width: number;
  height: number;
  capacityBytes: number;
  previewUrl: string;
  name: string;
}

export interface EncodedImageResult {
  blob: Blob;
  previewUrl: string;
  lsbPreviewUrl: string;
  width: number;
  height: number;
  bytesUsed: number;
  capacityBytes: number;
}

export interface DecodedImageResult {
  text: string;
  encrypted: boolean;
  bytesRead: number;
}

export function getImageCapacityBytes(width: number, height: number): number {
  const totalBytes = Math.floor((width * height * 3) / 8);
  return Math.max(0, totalBytes - PACKET_HEADER_SIZE);
}

async function loadImageSource(source: File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    let objectUrl: string | null = null;
    const src =
      typeof source === 'string'
        ? source
        : ((objectUrl = URL.createObjectURL(source)), objectUrl);

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memuat berkas gambar. Pastikan format gambar valid.'));
    };
    img.src = src;
  });
}

export async function inspectImage(source: File | string, name = 'gambar.png'): Promise<LoadedImageInfo> {
  const img = await loadImageSource(source);
  const previewUrl = typeof source === 'string' ? source : URL.createObjectURL(source);
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    capacityBytes: getImageCapacityBytes(img.naturalWidth, img.naturalHeight),
    previewUrl,
    name: typeof source === 'string' ? name : source.name,
  };
}

function createLsbPreviewDataUrl(imageData: ImageData): string {
  const { width, height, data } = imageData;
  const lsbCanvas = document.createElement('canvas');
  lsbCanvas.width = width;
  lsbCanvas.height = height;
  const ctx = lsbCanvas.getContext('2d');
  if (!ctx) return '';

  const out = ctx.createImageData(width, height);
  for (let i = 0; i < data.length; i += 4) {
    out.data[i] = (data[i] & 1) * 255;
    out.data[i + 1] = (data[i + 1] & 1) * 255;
    out.data[i + 2] = (data[i + 2] & 1) * 255;
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return lsbCanvas.toDataURL('image/png');
}

export async function encodeTextInImage(
  source: File | string,
  secretText: string,
  password?: string
): Promise<EncodedImageResult> {
  const img = await loadImageSource(source);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const packet = await buildPacket(secretText, password);
  const totalAvailableBytes = Math.floor((width * height * 3) / 8);

  if (packet.length > totalAvailableBytes) {
    throw new StegoError(
      'CAPACITY_EXCEEDED',
      `Ukuran pesan (${packet.length.toLocaleString('id-ID')} byte) melebihi kapasitas gambar (${totalAvailableBytes.toLocaleString('id-ID')} byte).`
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan Canvas 2D.');
  }

  // Composite onto opaque white background so premultiplied alpha never alters RGB LSBs
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Force full opacity across all pixels to guarantee lossless PNG roundtrip
  for (let i = 3; i < data.length; i += 4) {
    data[i] = 255;
  }

  let bitIndex = 0;
  const totalBits = packet.length * 8;

  for (let p = 0; p < data.length && bitIndex < totalBits; p += 4) {
    for (let c = 0; c < 3 && bitIndex < totalBits; c++) {
      const byteIdx = bitIndex >> 3;
      const bitOffset = 7 - (bitIndex & 7);
      const bit = (packet[byteIdx] >> bitOffset) & 1;
      data[p + c] = (data[p + c] & 0xfe) | bit;
      bitIndex++;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Gagal menghasilkan berkas PNG keluaran.'));
    }, 'image/png');
  });

  const previewUrl = URL.createObjectURL(blob);
  const lsbPreviewUrl = createLsbPreviewDataUrl(imageData);

  return {
    blob,
    previewUrl,
    lsbPreviewUrl,
    width,
    height,
    bytesUsed: packet.length - PACKET_HEADER_SIZE,
    capacityBytes: getImageCapacityBytes(width, height),
  };
}

function readBytesFromImageData(
  data: Uint8ClampedArray,
  startBit: number,
  byteCount: number
): Uint8Array {
  const result = new Uint8Array(byteCount);
  let bitCursor = startBit;

  for (let b = 0; b < byteCount; b++) {
    let val = 0;
    for (let bit = 0; bit < 8; bit++) {
      const channelIndex = bitCursor;
      const pixelIndex = Math.floor(channelIndex / 3);
      const rgbOffset = channelIndex % 3;
      const dataIdx = pixelIndex * 4 + rgbOffset;
      val = (val << 1) | (data[dataIdx] & 1);
      bitCursor++;
    }
    result[b] = val;
  }

  return result;
}

export async function decodeTextFromImage(
  source: File | string,
  password?: string
): Promise<DecodedImageResult> {
  const img = await loadImageSource(source);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan Canvas 2D.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const maxBytes = Math.floor((width * height * 3) / 8);
  if (maxBytes < PACKET_HEADER_SIZE) {
    throw new StegoError('INVALID_HEADER', 'Dimensi gambar terlalu kecil untuk menyimpan pesan.');
  }

  const headerBytes = readBytesFromImageData(data, 0, PACKET_HEADER_SIZE);
  const header = parseHeader(headerBytes);

  if (!header.valid || header.payloadLength > maxBytes - PACKET_HEADER_SIZE) {
    throw new StegoError(
      'INVALID_HEADER',
      'Tidak ditemukan pesan steganografi yang valid pada gambar ini. Pastikan gambar belum terkompresi ulang (misalnya dikirim lewat WhatsApp tanpa mode dokumen).'
    );
  }

  const bodyBytes = readBytesFromImageData(
    data,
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
