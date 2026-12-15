import React from 'react';

export type AppMode = 'encode' | 'decode';

interface HeaderProps {
  mode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onResetAll: () => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, onSelectMode, onResetAll }) => {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          StenoLab
        </a>

        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectMode('encode')}
            className={`py-1 transition-colors duration-150 whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              mode === 'encode'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Sisipkan Pesan
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('decode')}
            className={`py-1 transition-colors duration-150 whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              mode === 'decode'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Ekstrak Pesan
          </button>
          <a
            href="#cara-kerja"
            className="py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Cara Kerja
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onResetAll}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Reset Sesi
          </button>
        </div>
      </div>
    </header>
  );
};
