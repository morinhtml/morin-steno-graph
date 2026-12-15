import React, { useState } from 'react';
import { MonitorDown, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <MonitorDown className="h-4 w-4 text-blue-700" />
        Pasang Aplikasi
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-base font-bold text-slate-900">
                {isIOS
                  ? 'Pasang StenoLab di iPhone / iPad'
                  : 'Pasang StenoLab ke Laptop atau HP'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600 list-decimal pl-5">
                <li>
                  Buka halaman ini di browser <strong className="text-slate-900">Safari</strong>.
                </li>
                <li>
                  Ketuk tombol <strong className="text-slate-900">Share</strong> (ikon kotak panah ke atas) pada bilah bawah Safari.
                </li>
                <li>
                  Pilih <strong className="text-slate-900">Add to Home Screen</strong> lalu ketuk <strong className="text-slate-900">Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600 list-decimal pl-5">
                <li>
                  Buka aplikasi ini di tab penuh <strong className="text-slate-900">Chrome</strong> atau <strong className="text-slate-900">Edge</strong> (bukan di dalam pratinjau tersemat).
                </li>
                <li>
                  Di laptop, klik ikon <strong className="text-slate-900">Install StenoLab</strong> di ujung kanan bilah alamat browser.
                </li>
                <li>
                  Di HP Android, buka menu titik tiga browser lalu pilih <strong className="text-slate-900">Install app / Tambahkan ke Layar Utama</strong>.
                </li>
              </ol>
            )}

            <p className="mt-4 text-xs text-slate-500">
              Setelah terpasang, StenoLab berjalan gratis layaknya aplikasi native dan tetap bisa dipakai saat offline.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
