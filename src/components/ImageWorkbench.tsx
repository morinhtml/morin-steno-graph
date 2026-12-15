import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileImage,
  Lock,
  SearchCheck,
  Unlock,
  Upload,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { AppMode } from './Header';
import { estimatePacketSize, StegoError } from '../utils/crypto';
import {
  DecodedImageResult,
  EncodedImageResult,
  LoadedImageInfo,
  decodeTextFromImage,
  encodeTextInImage,
  inspectImage,
} from '../utils/imageStego';

const SAMPLE_IMAGES = [
  {
    id: 'archipelago',
    label: 'Kepulauan Nusantara',
    src: '/src/assets/images/sample_archipelago_1795512096013.jpg',
    fileName: 'kepulauan-nusantara.jpg',
  },
  {
    id: 'botanical',
    label: 'Daun Tropis',
    src: '/src/assets/images/sample_botanical_1795512096446.jpg',
    fileName: 'daun-tropis.jpg',
  },
];

interface ImageWorkbenchProps {
  mode: AppMode;
  resetSignal: number;
  onSwitchToDecode: () => void;
}

export const ImageWorkbench: React.FC<ImageWorkbenchProps> = ({
  mode,
  resetSignal,
  onSwitchToDecode,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [carrierSource, setCarrierSource] = useState<File | string | null>(null);
  const [carrierInfo, setCarrierInfo] = useState<LoadedImageInfo | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);

  const [secretText, setSecretText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [encodeResult, setEncodeResult] = useState<EncodedImageResult | null>(null);
  const [previewLayer, setPreviewLayer] = useState<'original' | 'encoded' | 'lsb'>('original');

  const [decodeResult, setDecodeResult] = useState<DecodedImageResult | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Clean up object URLs on unmount or replacement
  const objectUrlsRef = useRef<string[]>([]);
  const trackUrl = (url: string) => {
    if (url.startsWith('blob:')) objectUrlsRef.current.push(url);
  };

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      objectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    setCarrierSource(null);
    setCarrierInfo(null);
    setImageLoadError(false);
    setSecretText('');
    setPassword('');
    setErrorMessage(null);
    setEncodeResult(null);
    setDecodeResult(null);
    setPreviewLayer('original');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [resetSignal]);

  const handleLoadImage = async (source: File | string, customName?: string) => {
    setErrorMessage(null);
    setEncodeResult(null);
    setDecodeResult(null);
    setImageLoadError(false);
    setPreviewLayer('original');

    try {
      const info = await inspectImage(source, customName);
      trackUrl(info.previewUrl);
      setCarrierSource(source);
      setCarrierInfo(info);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal membaca berkas gambar.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleLoadImage(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      void handleLoadImage(file);
    } else if (file) {
      setErrorMessage('Mohon unggah berkas gambar (PNG, JPG, atau WebP).');
    }
  };

  const requiredBytes = estimatePacketSize(secretText, password.trim().length > 0);
  const maxCapacity = carrierInfo ? carrierInfo.capacityBytes : 0;
  const capacityRatio =
    maxCapacity > 0 ? Math.min(100, Math.round((requiredBytes / maxCapacity) * 100)) : 0;
  const isOverCapacity = carrierInfo !== null && requiredBytes > maxCapacity;

  const handleEncode = async () => {
    if (!carrierSource || !carrierInfo) {
      setErrorMessage('Pilih atau unggah gambar pembawa terlebih dahulu.');
      return;
    }
    if (secretText.trim().length === 0) {
      setErrorMessage('Masukkan pesan teks rahasia yang ingin disisipkan.');
      return;
    }
    if (isOverCapacity) {
      setErrorMessage('Pesan melebihi kapasitas gambar ini. Gunakan gambar beresolusi lebih besar atau ringkas pesan Anda.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await encodeTextInImage(carrierSource, secretText, password.trim() || undefined);
      trackUrl(res.previewUrl);
      setEncodeResult(res);
      setPreviewLayer('encoded');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyisipkan pesan.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecode = async () => {
    if (!carrierSource) {
      setErrorMessage('Unggah gambar PNG yang berisi pesan tersembunyi.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setDecodeResult(null);
    try {
      const res = await decodeTextFromImage(carrierSource, password.trim() || undefined);
      setDecodeResult(res);
    } catch (err) {
      if (err instanceof StegoError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal mengekstrak pesan dari gambar.'
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadPng = () => {
    if (!encodeResult || !carrierInfo) return;
    const baseName = carrierInfo.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = encodeResult.previewUrl;
    a.download = `${baseName}-steno.png`;
    a.click();
  };

  const handleDirectRoundtripTest = async () => {
    if (!encodeResult || !carrierInfo) return;
    const baseName = carrierInfo.name.replace(/\.[^.]+$/, '');
    const stegoFile = new File([encodeResult.blob], `${baseName}-steno.png`, {
      type: 'image/png',
    });
    await handleLoadImage(stegoFile);
    onSwitchToDecode();
  };

  const handleCopyDecoded = async () => {
    if (!decodeResult) return;
    await navigator.clipboard.writeText(decodeResult.text);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 1800);
  };

  const activePreviewUrl =
    previewLayer === 'lsb' && encodeResult
      ? encodeResult.lsbPreviewUrl
      : previewLayer === 'encoded' && encodeResult
      ? encodeResult.previewUrl
      : carrierInfo?.previewUrl;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
      {/* Left Column: Media Carrier Input & Visual Inspection */}
      <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {mode === 'encode' ? '1. Pilih Gambar Pembawa' : '1. Unggah Gambar Steno'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'encode'
                ? 'Mendukung PNG, JPG, atau WebP. Hasil akhir diekspor sebagai PNG lossless.'
                : 'Gunakan gambar PNG asli hasil penyisipan agar bit pesan terbaca utuh.'}
            </p>
          </div>

          {carrierInfo && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Ganti Gambar
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Pilih berkas gambar"
        />

        {!carrierInfo ? (
          <div className="mt-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                <FileImage className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-slate-800">
                Seret gambar ke sini atau klik untuk memilih berkas
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, WebP — diproses sepenuhnya di browser Anda
              </p>
            </div>

            {mode === 'encode' && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <span className="block text-xs font-medium text-slate-600">
                  Atau langsung coba dengan gambar contoh:
                </span>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => void handleLoadImage(sample.src, sample.fileName)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <img
                        src={sample.src}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 rounded object-cover"
                      />
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5">
            {encodeResult && mode === 'encode' && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewLayer('original')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      previewLayer === 'original'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Gambar Asli
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLayer('encoded')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      previewLayer === 'encoded'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hasil Sisipan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLayer('lsb')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      previewLayer === 'lsb'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Peta Bit LSB
                  </button>
                </div>
              </div>
            )}

            <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 aspect-[4/3] flex items-center justify-center">
              {!imageLoadError && activePreviewUrl ? (
                <img
                  src={activePreviewUrl}
                  alt={`Pratinjau ${carrierInfo.name}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageLoadError(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-slate-500">
                  <FileImage className="h-8 w-8" />
                  <span className="mt-2 text-xs font-medium">{carrierInfo.name}</span>
                </div>
              )}
            </div>

            {previewLayer === 'lsb' && encodeResult && (
              <p className="mt-2.5 text-xs text-slate-600">
                Peta Bit LSB memperjelas bit ke-0 tiap piksel. Pola piksel di baris atas merupakan data pesan yang telah disisipkan.
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
              <span className="truncate max-w-[200px] font-sans text-slate-700 font-medium">
                {carrierInfo.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {carrierInfo.width} × {carrierInfo.height} px
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kapasitas maks {carrierInfo.capacityBytes.toLocaleString('id-ID')} byte
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Secret Message & Security Controls */}
      <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          {mode === 'encode' ? '2. Tulis Pesan Rahasia' : '2. Buka Pesan Tersembunyi'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {mode === 'encode'
            ? 'Teks akan dikodekan ke dalam bit LSB saluran warna RGB.'
            : 'Jika pengirim memakai kata sandi, masukkan kata sandi yang sama di bawah.'}
        </p>

        {mode === 'encode' && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="secret-text-input"
                className="text-xs font-medium text-slate-700"
              >
                Pesan Teks
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isOverCapacity ? 'text-red-600 font-semibold' : 'text-slate-500'
                }`}
              >
                {secretText.length > 0 ? requiredBytes.toLocaleString('id-ID') : 0}
                {carrierInfo
                  ? ` / ${carrierInfo.capacityBytes.toLocaleString('id-ID')} byte`
                  : ' byte'}
              </span>
            </div>

            <textarea
              id="secret-text-input"
              rows={5}
              value={secretText}
              onChange={(e) => {
                setSecretText(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Ketik pesan rahasia, catatan, atau kode yang ingin disisipkan..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />

            {carrierInfo && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-150 ${
                    isOverCapacity ? 'bg-red-600' : 'bg-blue-700'
                  }`}
                  style={{ width: `${secretText.length > 0 ? Math.max(2, capacityRatio) : 0}%` }}
                />
              </div>
            )}
          </div>
        )}

        <div className="mt-5">
          <label
            htmlFor="image-password-input"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            {password ? <Lock className="h-3.5 w-3.5 text-slate-600" /> : <Unlock className="h-3.5 w-3.5 text-slate-400" />}
            Kata Sandi (Opsional — Enkripsi AES-256)
          </label>
          <div className="relative mt-1.5">
            <input
              id="image-password-input"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMessage(null);
              }}
              placeholder={
                mode === 'encode'
                  ? 'Kosongkan jika tanpa kata sandi'
                  : 'Masukkan kata sandi jika pesan terkunci'
              }
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-5">
          {mode === 'encode' ? (
            <button
              type="button"
              disabled={isProcessing || !carrierInfo}
              onClick={() => void handleEncode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Menyisipkan ke Piksel...' : 'Sisipkan ke Gambar'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isProcessing || !carrierInfo}
              onClick={() => void handleDecode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Membaca Piksel...' : 'Ekstrak Pesan dari Gambar'}
            </button>
          )}
        </div>

        {/* Output Panel for Encode */}
        {mode === 'encode' && encodeResult && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Berhasil menyisipkan {encodeResult.bytesUsed.toLocaleString('id-ID')} byte data
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Unduh sebagai PNG. Hindari mengirim lewat aplikasi pesan dalam mode kompresi foto otomatis agar bit tidak rusak.
            </p>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Unduh Gambar PNG
              </button>
              <button
                type="button"
                onClick={() => void handleDirectRoundtripTest()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <SearchCheck className="h-4 w-4" />
                Uji Ekstrak
              </button>
            </div>
          </div>
        )}

        {/* Output Panel for Decode */}
        {mode === 'decode' && decodeResult && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Pesan Ditemukan</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span>{decodeResult.encrypted ? 'Terenkripsi AES' : 'Teks Biasa'}</span>
                <span aria-hidden="true">·</span>
                <span>{decodeResult.bytesRead.toLocaleString('id-ID')} byte</span>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-900 leading-relaxed">
                {decodeResult.text}
              </pre>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyDecoded()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {copiedSecret ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin Pesan
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
