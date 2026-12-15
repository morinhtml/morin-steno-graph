import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  SearchCheck,
  Unlock,
} from 'lucide-react';
import { AppMode } from './Header';
import { StegoError, getUtf8ByteLength } from '../utils/crypto';
import {
  DecodedTextResult,
  EncodedTextResult,
  decodeTextFromText,
  encodeTextInText,
  hasHiddenTextSignature,
} from '../utils/textStego';

const SAMPLE_CARRIER_TEXT =
  'Selamat pagi, laporan ringkas kegiatan minggu ini sudah saya rangkum dan siap ditinjau sebelum rapat siang nanti.';

interface TextWorkbenchProps {
  mode: AppMode;
  resetSignal: number;
  onSwitchToDecode: () => void;
}

export const TextWorkbench: React.FC<TextWorkbenchProps> = ({
  mode,
  resetSignal,
  onSwitchToDecode,
}) => {
  const [carrierText, setCarrierText] = useState('');
  const [secretText, setSecretText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [encodeResult, setEncodeResult] = useState<EncodedTextResult | null>(null);
  const [decodeResult, setDecodeResult] = useState<DecodedTextResult | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedDecoded, setCopiedDecoded] = useState(false);

  useEffect(() => {
    setCarrierText('');
    setSecretText('');
    setPassword('');
    setErrorMessage(null);
    setEncodeResult(null);
    setDecodeResult(null);
  }, [resetSignal]);

  const handleEncode = async () => {
    if (carrierText.trim().length === 0) {
      setErrorMessage('Masukkan teks pembawa biasa terlebih dahulu.');
      return;
    }
    if (secretText.trim().length === 0) {
      setErrorMessage('Masukkan pesan rahasia yang ingin disisipkan.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await encodeTextInText(
        carrierText,
        secretText,
        password.trim() || undefined
      );
      setEncodeResult(res);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyisipkan pesan ke teks.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecode = async () => {
    if (carrierText.trim().length === 0) {
      setErrorMessage('Tempelkan teks yang dicurigai mengandung pesan tersembunyi.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setDecodeResult(null);
    try {
      const res = await decodeTextFromText(
        carrierText,
        password.trim() || undefined
      );
      setDecodeResult(res);
    } catch (err) {
      if (err instanceof StegoError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal mengekstrak pesan dari teks.'
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyOutput = async () => {
    if (!encodeResult) return;
    await navigator.clipboard.writeText(encodeResult.combinedText);
    setCopiedOutput(true);
    setTimeout(() => setCopiedOutput(false), 1800);
  };

  const handleCopyDecoded = async () => {
    if (!decodeResult) return;
    await navigator.clipboard.writeText(decodeResult.text);
    setCopiedDecoded(true);
    setTimeout(() => setCopiedDecoded(false), 1800);
  };

  const handleDirectRoundtripTest = () => {
    if (!encodeResult) return;
    setCarrierText(encodeResult.combinedText);
    setDecodeResult(null);
    setErrorMessage(null);
    onSwitchToDecode();
  };

  const detectedSignature = mode === 'decode' && hasHiddenTextSignature(carrierText);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
      {/* Left Column: Carrier Text */}
      <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {mode === 'encode' ? '1. Tulis Teks Pembawa' : '1. Tempel Teks Pembawa'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'encode'
                ? 'Kalimat normal yang akan dilihat orang lain. Pesan rahasia disisipkan secara tak kasat mata di dalamnya.'
                : 'Tempel teks kiriman yang mengandung karakter Zero-Width Unicode.'}
            </p>
          </div>

          {mode === 'encode' && (
            <button
              type="button"
              onClick={() => {
                setCarrierText(SAMPLE_CARRIER_TEXT);
                setErrorMessage(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Isi Teks Contoh
            </button>
          )}
        </div>

        <div className="mt-5">
          <textarea
            rows={8}
            value={carrierText}
            onChange={(e) => {
              setCarrierText(e.target.value);
              setErrorMessage(null);
              if (mode === 'decode') setDecodeResult(null);
            }}
            placeholder={
              mode === 'encode'
                ? 'Contoh: Halo, dokumen rapat sudah saya kirim lewat email ya.'
                : 'Tempel teks hasil penyisipan di sini...'
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 leading-relaxed placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>{carrierText.length.toLocaleString('id-ID')} karakter</span>
            {detectedSignature && (
              <span className="font-sans font-medium text-emerald-700">
                Terdeteksi pola karakter tak terlihat
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Secret Text & Output */}
      <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          {mode === 'encode' ? '2. Pesan Rahasia' : '2. Ekstrak Pesan'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {mode === 'encode'
            ? 'Dikodekan menggunakan 4 karakter Zero-Width Unicode.'
            : 'Masukkan kata sandi apabila pesan dilindungi enkripsi.'}
        </p>

        {mode === 'encode' && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="text-secret-input"
                className="text-xs font-medium text-slate-700"
              >
                Pesan yang Disisipkan
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {getUtf8ByteLength(secretText).toLocaleString('id-ID')} byte
              </span>
            </div>
            <textarea
              id="text-secret-input"
              rows={4}
              value={secretText}
              onChange={(e) => {
                setSecretText(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Ketik pesan rahasia Anda..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        )}

        <div className="mt-5">
          <label
            htmlFor="text-password-input"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            {password ? <Lock className="h-3.5 w-3.5 text-slate-600" /> : <Unlock className="h-3.5 w-3.5 text-slate-400" />}
            Kata Sandi (Opsional — Enkripsi AES-256)
          </label>
          <div className="relative mt-1.5">
            <input
              id="text-password-input"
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
              disabled={isProcessing || carrierText.trim().length === 0}
              onClick={() => void handleEncode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Menyisipkan...' : 'Sisipkan ke Teks'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isProcessing || carrierText.trim().length === 0}
              onClick={() => void handleDecode()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors duration-150 cursor-pointer"
            >
              {isProcessing ? 'Mengekstrak...' : 'Ekstrak Pesan dari Teks'}
            </button>
          )}
        </div>

        {mode === 'encode' && encodeResult && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Teks Siap Disalin</span>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                +{encodeResult.invisibleCharCount.toLocaleString('id-ID')} kar. tak terlihat
              </span>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 leading-relaxed">
              {encodeResult.combinedText}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleCopyOutput()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedOutput ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Teks Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Salin Teks Hasil
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDirectRoundtripTest}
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
              {copiedDecoded ? (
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
