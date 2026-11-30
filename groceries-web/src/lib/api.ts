import { useCallback, useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Hub {
  id: number
  nama: string
  alamat: string
  jamBuka: string
  jamTutup: string
  kecamatan: { id: number; nama: string; hubId: number }[]
}
export interface Admin {
  id: number
  nama: string
  email: string
  hubId: number | null
}

interface Sesi {
  token: string | null
  admin: Admin | null
  hubs: Hub[]
  /** Hub terpilih di pemilih hub (admin hub selalu hubnya sendiri). */
  hubId: number | null
  masuk: (token: string, admin: Admin) => void
  setProfil: (admin: Admin, hubs: Hub[]) => void
  pilihHub: (id: number) => void
  keluar: () => void
}

export const useSesi = create<Sesi>()(
  persist(
    (set, get) => ({
      token: null,
      admin: null,
      hubs: [],
      hubId: null,
      masuk: (token, admin) => set({ token, admin, hubId: admin.hubId ?? get().hubId }),
      setProfil: (admin, hubs) => {
        const cur = get().hubId
        const valid = hubs.some((h) => h.id === cur)
        set({ admin, hubs, hubId: admin.hubId ?? (valid ? cur : (hubs[0]?.id ?? null)) })
      },
      pilihHub: (id) => set({ hubId: id }),
      keluar: () => set({ token: null, admin: null, hubs: [] }),
    }),
    { name: 'grocery-admin', partialize: (s) => ({ token: s.token, admin: s.admin, hubId: s.hubId }) },
  ),
)

export class ApiError extends Error {
  status: number
  detail?: unknown
  constructor(status: number, message: string, detail?: unknown) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

type Body = Record<string, unknown> | unknown[] | FormData

export async function api<T = unknown>(path: string, opts: { method?: string; body?: Body } = {}): Promise<T> {
  const token = useSesi.getState().token
  const isForm = opts.body instanceof FormData
  const res = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(opts.body && !isForm ? { 'content-type': 'application/json' } : {}) },
    body: opts.body ? (isForm ? (opts.body as FormData) : JSON.stringify(opts.body)) : undefined,
  })
  if (res.status === 401 && token) useSesi.getState().keluar()
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(res.status, data?.message ?? 'Terjadi kesalahan. Coba lagi.', data?.detail)
  return data as T
}

/** Query string dari objek; nilai kosong dilewati. */
export function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** GET dengan state loading/error. `path` null = tidak memuat. Data lama dipertahankan saat memuat ulang. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!path)
  const seq = useRef(0)

  const reload = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!path) return
      const my = ++seq.current
      if (!opts.silent) setLoading(true)
      try {
        const d = await api<T>(path)
        if (my === seq.current) {
          setData(d)
          setError(null)
        }
      } catch (e) {
        if (my === seq.current) setError((e as Error).message)
      } finally {
        if (my === seq.current) setLoading(false)
      }
    },
    [path],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  return { data, error, loading, reload, setData }
}

// ---------- Real-time (NFR-06) ----------

type LiveEvent = { type: 'papan' | 'order' | 'stok' | 'halo'; hubId?: number; orderId?: string }
const listeners = new Set<(e: LiveEvent) => void>()

/** Satu koneksi WebSocket per tab, dibuka oleh Layout. Reconnect dengan jeda. */
export function useLiveConnection() {
  const token = useSesi((s) => s.token)
  useEffect(() => {
    if (!token) return
    let ws: WebSocket | null = null
    let stop = false
    let retry: ReturnType<typeof setTimeout>
    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      ws = new WebSocket(`${proto}://${location.host}/api/ws?token=${encodeURIComponent(token)}`)
      ws.onmessage = (m) => {
        const e = JSON.parse(m.data) as LiveEvent
        listeners.forEach((l) => l(e))
      }
      ws.onclose = () => {
        if (!stop) retry = setTimeout(connect, 3000)
      }
    }
    connect()
    return () => {
      stop = true
      clearTimeout(retry)
      ws?.close()
    }
  }, [token])
}

/** Panggil `onChange` saat ada event yang cocok (mis. papan berubah). Debounce kecil agar tidak memuat beruntun. */
export function useLive(types: LiveEvent['type'][], onChange: () => void) {
  const cb = useRef(onChange)
  cb.current = onChange
  const key = types.join(',')
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const l = (e: LiveEvent) => {
      if (!key.split(',').includes(e.type)) return
      clearTimeout(t)
      t = setTimeout(() => cb.current(), 300)
    }
    listeners.add(l)
    return () => {
      listeners.delete(l)
      clearTimeout(t)
    }
  }, [key])
}

/** Unduh file (mis. CSV) dengan header Authorization. */
export async function unduh(path: string, namaFile: string) {
  const token = useSesi.getState().token
  const res = await fetch(`/api${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new ApiError(res.status, 'Gagal mengunduh file')
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = namaFile
  a.click()
  URL.revokeObjectURL(url)
}
