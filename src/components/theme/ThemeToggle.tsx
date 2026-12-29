'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'cm_theme';

function applyTheme(mode: ThemeMode) {
  if (typeof window === 'undefined') return;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
}

export function useThemeMode() {
  const [mode, setMode] = useState<ThemeMode>('system');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial: ThemeMode = 'system';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        initial = saved;
      }
    } catch {
      // Ignorer
    }
    setMode(initial);
    applyTheme(initial);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyTheme(mode);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      if (mode === 'system') applyTheme('system');
    };
    media.addEventListener('change', onSystemChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = (e.newValue as ThemeMode) || 'system';
        if (next === 'light' || next === 'dark' || next === 'system') {
          setMode(next);
          applyTheme(next);
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      media.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [mode, mounted]);

  const setTheme = (next: ThemeMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignorer
    }
    applyTheme(next);
  };

  return { mode, setTheme, mounted };
}

export function ThemeToggleButton({ className }: { className?: string } = {}) {
  const { mode, setTheme, mounted } = useThemeMode();

  const cycle = () => {
    const next: ThemeMode =
      mode === 'system' ? 'dark' : mode === 'dark' ? 'light' : 'system';
    setTheme(next);
  };

  const label =
    mode === 'system'
      ? 'Thème automatique (système)'
      : mode === 'dark'
        ? 'Mode sombre activé'
        : 'Mode clair activé';

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={label}
      title={label}
      className={
        className ||
        'p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors'
      }
    >
      {!mounted || mode === 'system' ? (
        <Monitor className="w-5 h-5" />
      ) : mode === 'dark' ? (
        <Moon className="w-5 h-5 text-amber-400" />
      ) : (
        <Sun className="w-5 h-5 text-amber-500" />
      )}
    </button>
  );
}

export function ThemeSelectorRow() {
  const { mode, setTheme } = useThemeMode();

  const options: Array<{ id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'system', label: 'Système', icon: Monitor },
    { id: 'light', label: 'Clair', icon: Sun },
    { id: 'dark', label: 'Sombre', icon: Moon },
  ];

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 className="font-heading font-extrabold text-base text-slate-900">
          Apparence
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          S’adapte automatiquement au mode clair ou sombre de votre appareil.
        </p>
      </div>
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 self-start sm:self-auto">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
