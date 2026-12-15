import { useState } from 'react';
import { AudioLines, FileText, Image as ImageIcon } from 'lucide-react';
import { AppMode, Header } from './components/Header';
import { ImageWorkbench } from './components/ImageWorkbench';
import { AudioWorkbench } from './components/AudioWorkbench';
import { TextWorkbench } from './components/TextWorkbench';
import { HowItWorks } from './components/HowItWorks';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type MediaType = 'image' | 'audio' | 'text';

export default function App() {
  const [mode, setMode] = useState<AppMode>('encode');
  const [media, setMedia] = useState<MediaType>('image');
  const [resetSignal, setResetSignal] = useState(0);

  const handleResetAll = () => {
    setResetSignal((prev) => prev + 1);
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        mode={mode}
        onSelectMode={setMode}
        onResetAll={handleResetAll}
      />

      <main className="mx-auto max-w-6xl px-6 pt-10">
        {/* Intro */}
        <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Sisipkan Pesan Teks ke Media Lain
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Sembunyikan dan ekstrak teks rahasia di dalam gambar, audio WAV, atau teks biasa tanpa mengubah tampilan maupun suara aslinya.
            </p>
          </div>
          <PWAInstallButton />
        </section>

        {/* Workspace Controls */}
        <section
          aria-label="Pengaturan mode dan jenis media"
          className="mt-8 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Segmented Mode Switcher */}
          <div
            role="tablist"
            aria-label="Mode steganografi"
            className="inline-flex w-fit items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'encode'}
              onClick={() => setMode('encode')}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'encode'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sisipkan Pesan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'decode'}
              onClick={() => setMode('decode')}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'decode'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ekstrak Pesan
            </button>
          </div>

          {/* Media Type Selector */}
          <div
            role="tablist"
            aria-label="Pilih media pembawa"
            className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={media === 'image'}
              onClick={() => setMedia('image')}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                media === 'image'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Gambar (PNG)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={media === 'audio'}
              onClick={() => setMedia('audio')}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                media === 'audio'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <AudioLines className="h-3.5 w-3.5" />
              Audio (WAV)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={media === 'text'}
              onClick={() => setMedia('text')}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                media === 'text'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Teks Terselubung
            </button>
          </div>
        </section>

        {/* Active Workbench */}
        <section className="mt-8" aria-label="Area kerja steganografi">
          <div className={media === 'image' ? 'block' : 'hidden'}>
            <ImageWorkbench
              mode={mode}
              resetSignal={resetSignal}
              onSwitchToDecode={() => setMode('decode')}
            />
          </div>

          <div className={media === 'audio' ? 'block' : 'hidden'}>
            <AudioWorkbench
              mode={mode}
              resetSignal={resetSignal}
              onSwitchToDecode={() => setMode('decode')}
            />
          </div>

          <div className={media === 'text' ? 'block' : 'hidden'}>
            <TextWorkbench
              mode={mode}
              resetSignal={resetSignal}
              onSwitchToDecode={() => setMode('decode')}
            />
          </div>
        </section>

        <HowItWorks />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>StenoLab · Pemrosesan lokal di sisi klien</span>
          <span>Mendukung Gambar PNG, Audio WAV 16-bit, dan Teks Unicode</span>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}
