import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'system' | 'light' | 'dark'

interface ThemeStore {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

/** `data-theme` di <html>. Tanpa atribut = ikut preferensi OS (lihat tokens.css). Default aplikasi: terang. */
export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement
  if (mode === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', mode)
}

export const useTheme = create<ThemeStore>()(
  persist(
    (set) => ({
      mode: 'light',
      setMode: (mode) => {
        applyTheme(mode)
        set({ mode })
      },
    }),
    {
      name: 'ca-theme',
      onRehydrateStorage: () => (state) => applyTheme(state?.mode ?? 'light'),
    },
  ),
)
