import { useState } from 'react'

/** Nilai controlled dari props, dengan state internal sebagai fallback (pola komponen referensi). */
export function useControlled<T>(value: T | undefined, initial: T): [T, (next: T) => void] {
  const [inner, setInner] = useState(initial)
  const controlled = value !== undefined
  return [controlled ? value : inner, (next) => !controlled && setInner(next)]
}
