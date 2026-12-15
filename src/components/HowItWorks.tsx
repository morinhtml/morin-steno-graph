import React, { useState } from 'react';
import { Check, FileDown } from 'lucide-react';
import { downloadStenoLabPptx } from '../utils/exportPptx';

export const HowItWorks: React.FC = () => {
  const [isExporting, setIsExporting] = useState(false);
  const [exported, setExported] = useState(false);

  const handleDownloadPptx = async () => {
    setIsExporting(true);
    try {
      await downloadStenoLabPptx();
      setExported(true);
      setTimeout(() => setExported(false), 2200);
    } finally {
      setIsExporting(false);
    }
  };

  const methods = [
    {
      index: '01',
      title: 'Media Gambar (LSB RGB)',
      summary:
        'Setiap piksel memiliki saluran Merah, Hijau, dan Biru. Aplikasi mengganti 1 bit paling akhir (Least Significant Bit) pada tiap saluran warna untuk menampung bit pesan Anda.',
      note: 'Perubahan nilai warna maksimal ±1 dari 255 sehingga tidak kasat mata. Keluaran disimpan dalam format PNG lossless agar bit tidak rusak akibat kompresi.',
    },
    {
      index: '02',
      title: 'Media Audio (PCM 16-bit)',
      summary:
        'Gelombang suara digital direpresentasikan sebagai deretan angka sampel 16-bit. Bit pesan disisipkan pada bit terakhir tiap sampel audio di dalam berkas WAV.',
      note: 'Berkas MP3 atau M4A yang Anda unggah akan dikonversi ke WAV PCM 16-bit saat penyisipan agar seluruh data bit bertahan utuh saat diekstrak kembali.',
    },
    {
      index: '03',
      title: 'Media Teks (Zero-Width Unicode)',
      summary:
        'Pesan rahasia diubah menjadi rangkaian karakter Unicode tak terlihat (Zero-Width Space, Non-Joiner, Joiner) dan disisipkan di antara kata pada teks biasa.',
      note: 'Teks terlihat normal saat dibaca atau dikirim melalui catatan dan pesan instan yang mempertahankan karakter Unicode.',
    },
  ];

  return (
    <section id="cara-kerja" className="mt-16 border-t border-slate-200 pt-12 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Cara Kerja Penyisipan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Seluruh proses enkripsi AES-256 dan manipulasi bit berlangsung lokal di browser Anda. Tidak ada berkas atau pesan yang dikirim ke server mana pun.
          </p>
        </div>

        <button
          type="button"
          disabled={isExporting}
          onClick={() => void handleDownloadPptx()}
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {exported ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              PPT (.pptx) Terunduh
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4 text-slate-600" />
              {isExporting ? 'Membuat Slide...' : 'Unduh Presentasi (.pptx)'}
            </>
          )}
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
        {methods.map((item) => (
          <article
            key={item.index}
            className="border-t border-slate-200 pt-5"
          >
            <div className="font-mono text-xs font-medium text-slate-500 tabular-nums">
              {item.index}
            </div>
            <h3 className="mt-2 text-base font-semibold text-slate-900">
              {item.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {item.summary}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {item.note}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
};
