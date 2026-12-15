import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  Lock,
  SearchCheck,
  Unlock,
  Upload,
} from 'lucide-react';
import { AppMode } from './Header';
import { estimatePacketSize, StegoError } from '../utils/crypto';
import {
  DecodedAudioResult,
  EncodedAudioResult,
  LoadedAudioInfo,
  createSampleWavFile,
  decodeTextFromAudio,
  encodeTextInAudio,
  inspectAudio,
} from '../utils/audioStego';

interface AudioWorkbenchProps {
  mode: AppMode;
  resetSignal: number;
  onSwitchToDecode: () => void;
}

export const AudioWorkbench: React.FC<AudioWorkbenchProps> = ({
  mode,
  resetSignal,
  onSwitchToDecode,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [carrierFile, setCarrierFile] = useState<File | null>(null);
  const [audioInfo, setAudioInfo] = useState<LoadedAudioInfo | null>(null);

  const [secretText, setSecretText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [encodeResult, setEncodeResult] = useState<EncodedAudioResult | null>(null);
  const [decodeResult, setDecodeResult] = useState<DecodedAudioResult | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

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
    setCarrierFile(null);
    setAudioInfo(null);
    setSecretText('');
    setPassword('');
    setErrorMessage(null);
    setEncodeResult(null);
    setDecodeResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [resetSignal]);

  const handleLoadAudio = async (file: File) => {
    setErrorMessage(null);
    setEncodeResult(null);
    setDecodeResult(null);

    try {
      const info = await inspectAudio(file);
      trackUrl(info.previewUrl);
      setCarrierFile(file);
      setAudioInfo(info);
    } catch {
      setErrorMessage('Gagal membaca berkas audio. Pastikan berkas berformat WAV, MP3, atau OGG yang valid.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleLoadAudio(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('audio/') || file.name.toLowerCase().endsWith('.wav'))) {
      void handleLoadAudio(file);
    } else if (file) {
      setErrorMessage('Mohon unggah berkas audio (WAV, MP3, OGG, atau M4A).');
    }
  };

  const handleUseSampleAudio = () => {
    const sample = createSampleWavFile();
    void handleLoadAudio(sample);
  };

  const requiredBytes = estimatePacketSize(secretText, password.trim().length > 0);
  const maxCapacity = audioInfo ? audioInfo.capacityBytes : 0;
  const capacityRatio =
    maxCapacity > 0 ? Math.min(100, Math.round((requiredBytes / maxCapacity) * 100)) : 0;
  const isOverCapacity = audioInfo !== null && requiredBytes > maxCapacity;

  const handleEncode = async () => {
    if (!carrierFile || !audioInfo) {
      setErrorMessage('Pilih atau buat berkas audio pembawa terlebih dahulu.');
      return;
    }
    if (secretText.trim().length === 0) {
      setErrorMessage('Masukkan pesan teks rahasia yang ingin disisipkan.');
      return;
    }
    if (isOverCapacity) {
      setErrorMessage('Pesan melebihi kapasitas sampel audio ini.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await encodeTextInAudio(carrierFile, secretText, password.trim() || undefined);
      trackUrl(res.previewUrl);
      setEncodeResult(res);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyisipkan pesan ke audio.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecode = async () => {
    if (!carrierFile) {
      setErrorMessage('Unggah berkas audio WAV yang berisi pesan tersembunyi.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setDecodeResult(null);
    try {
      const res = await decodeTextFromAudio(carrierFile, password.trim() || undefined);
      setDecodeResult(res);
    } catch (err) {
      if (err instanceof StegoError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal mengekstrak pesan dari berkas audio.'
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadWav = () => {
    if (!encodeResult || !audioInfo) return;
    const baseName = audioInfo.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = encodeResult.previewUrl;
    a.download = `${baseName}-steno.wav`;
    a.click();
  };

  const handleDirectRoundtripTest = async () => {
    if (!encodeResult || !audioInfo) return;
    const baseName = audioInfo.name.replace(/\.[^.]+$/, '');
    const stegoFile = new File([encodeResult.blob], `${baseName}-steno.wav`, {
      type: 'audio/wav',
    });
    await handleLoadAudio(stegoFile);
    onSwitchToDecode();
  };

  const handleCopyDecoded = async () => {
    if (!decodeResult) return;
    await navigator.clipboard.writeText(decodeResult.text);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
      {/* Left Column: Audio Carrier Input & Player */}
      <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {mode === 'encode' ? '1. Pilih Audio Pembawa' : '1. Unggah Audio WAV Steno'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'encode'
                ? 'Mendukung WAV, MP3, OGG, atau M4A. Keluaran disimpan sebagai WAV PCM 16-bit.'
                : 'Ekstraksi membutuhkan berkas WAV PCM 16-bit asli tanpa kompresi ulang.'}
            </p>
          </div>

          {audioInfo && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Ganti Audio
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={mode === 'decode' ? '.wav,audio/wav,audio/x-wav' : 'audio/*,.wav,.mp3,.ogg,.m4a'}
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Pilih berkas audio"
        />

        {!audioInfo ? (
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
              className={`flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                <FileAudio className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-slate-800">
                Seret berkas audio ke sini atau klik untuk memilih
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'encode' ? 'WAV, MP3, OGG, M4A' : 'WAV PCM 16-bit'}
              </p>
            </div>

            {mode === 'encode' && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <span className="block text-xs font-medium text-slate-600">
                  Belum ada berkas audio? Buat sampel nada harmonis 3,6 detik:
                </span>
                <button
                  type="button"
                  onClick={handleUseSampleAudio}
                  className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileAudio className="h-3.5 w-3.5 text-slate-600" />
                  Buat Audio Contoh (WAV)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="text-xs font-medium text-slate-600">
                Audio Pembawa
              </div>
              <audio
                key={audioInfo.previewUrl}
                controls
                src={audioInfo.previewUrl}
                className="mt-3 w-full"
              />
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                <span className="truncate max-w-[200px] font-sans text-slate-700 font-medium">
                  {audioInfo.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{audioInfo.sampleRate.toLocaleString('id-ID')} Hz</span>
                <span aria-hidden="true">·</span>
                <span>{audioInfo.channels === 1 ? 'Mono' : 'Stereo'}</span>
                <span aria-hidden="true">·</span>
                <span>{audioInfo.durationSec.toFixed(1)} dtk</span>
                <span aria-hidden="true">·</span>
                <span>
                  Kapasitas maks {audioInfo.capacityBytes.toLocaleString('id-ID')} byte
                </span>
              </div>
            </div>

            {mode === 'decode' && !audioInfo.isLosslessWav16 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Berkas ini bukan WAV PCM 16-bit. Jika sebelumnya dikompresi ke MP3/M4A, bit pesan kemungkinan telah hilang.
                </span>
              </div>
            )}

            {mode === 'encode' && encodeResult && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                <div className="text-xs font-medium text-slate-700">
                  Hasil Audio Setelah Penyisipan (WAV 16-bit)
                </div>
                <audio
                  key={encodeResult.previewUrl}
                  controls
                  src={encodeResult.previewUrl}
                  className="mt-3 w-full"
                />
                <p className="mt-2.5 text-xs text-slate-500">
                  Dengarkan perbedaannya—perubahan 1 bit pada level LSB berada jauh di bawah ambang pendengaran manusia.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Column: Message & Security Controls */}
      <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          {mode === 'encode' ? '2. Tulis Pesan Rahasia' : '2. Buka Pesan Tersembunyi'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {mode === 'encode'
            ? 'Pesan disisipkan pada bit paling akhir di setiap sampel PCM 16-bit.'
            : 'Jika pengirim memakai kata sandi, masukkan kata sandi di bawah.'}
        </p>

        {mode === 'encode' && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="audio-secret-input"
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
                {audioInfo
                  ? ` / ${audioInfo.capacityBytes.toLocaleString('id-ID')} byte`
                  : ' byte'}
              </span>
            </div>

            <textarea
              id="audio-secret-input"
              rows={5}
              value={secretText}
              onChange={(e) => {
                setSecretText(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Ketik pesan rahasia yang akan disembunyikan di dalam audio..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />

            {audioInfo && (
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
            htmlFor="audio-password-input"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            {password ? <Lock className="h-3.5 w-3.5 text-slate-600" /> : <Unlock className="h-3.5 w-3.5 text-slate-400" />}
            Kata Sandi (Opsional — Enkripsi AES-256)
          </label>
          <div className="relative mt-1.5">
            <input
              id="audio-password-input"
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
              disabled={isProcessing || !audioInfo}
              onClick={() => void handleEncode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Memproses Sampel Audio...' : 'Sisipkan ke Audio WAV'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isProcessing || !audioInfo}
              onClick={() => void handleDecode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Membaca Sampel Audio...' : 'Ekstrak Pesan dari Audio'}
            </button>
          )}
        </div>

        {mode === 'encode' && encodeResult && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Berhasil menyisipkan {encodeResult.bytesUsed.toLocaleString('id-ID')} byte ke WAV
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleDownloadWav}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Unduh Audio WAV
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
