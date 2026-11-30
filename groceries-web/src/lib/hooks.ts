import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

/** Waktu sekarang yang berdetak (untuk timer papan). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

/**
 * State filter di URL (README design system: tab, q, filter, sort, page disimpan di URL).
 * Mengubah filter apa pun selain `page` mengembalikan ke halaman 1.
 */
export function useUrlState<T extends Record<string, string>>(defaults: T) {
  const [sp, setSp] = useSearchParams()
  const state = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, sp.get(k) ?? v])) as T
  const set = (patch: Partial<T>) => {
    const next = new URLSearchParams(sp)
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '' || v === defaults[k]) next.delete(k)
      else next.set(k, String(v))
    }
    if (!('page' in patch)) next.delete('page')
    setSp(next, { replace: true })
  }
  return [state, set] as const
}
