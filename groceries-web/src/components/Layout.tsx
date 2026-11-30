import { Bell, Bike, Boxes, Building2, Columns3, LayoutGrid, Package, ReceiptText, TicketPercent, Zap } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router'
import { AppShell, Select, SearchInput, StatusBadge, Toaster, formatDateLong, type NavItem } from '../design-system'
import { api, qs, useApi, useLive, useLiveConnection, useSesi } from '../lib/api'

const ik = { size: 18, strokeWidth: 1.8, 'aria-hidden': true } as const

const NAV: Omit<NavItem, 'current'>[] = [
  { label: 'Dashboard', href: '/', icon: <LayoutGrid {...ik} /> },
  { label: 'Order', href: '/order', icon: <ReceiptText {...ik} /> },
  { label: 'Pemenuhan', href: '/pemenuhan', icon: <Columns3 {...ik} /> },
  { label: 'Produk', href: '/produk', icon: <Package {...ik} /> },
  { label: 'Stok', href: '/stok', icon: <Boxes {...ik} /> },
  { label: 'Voucher & Promo', href: '/voucher', icon: <TicketPercent {...ik} /> },
  { label: 'Hub & Area', href: '/hub', icon: <Building2 {...ik} /> },
  { label: 'Kurir', href: '/kurir', icon: <Bike {...ik} /> },
]

type Notif = { perhatian: number; stokMenipis: number; total: number }

function HubPicker() {
  const { hubs, hubId, admin, pilihHub } = useSesi()
  const hub = hubs.find((h) => h.id === hubId)
  if (!hub) return null
  const sub = hub.kecamatan.length ? `${hub.kecamatan.length} kecamatan` : 'Belum ada kecamatan'
  if (admin?.hubId != null || hubs.length < 2)
    return (
      <div className="g-hubcard">
        <Building2 size={18} strokeWidth={1.8} aria-hidden="true" />
        <div>
          <p className="g-hubcard__name">{hub.nama}</p>
          <p className="g-hubcard__sub">{sub}</p>
        </div>
      </div>
    )
  return (
    <Select
      label="Hub"
      value={String(hubId)}
      onChange={(v) => pilihHub(Number(v))}
      options={hubs.map((h) => ({ value: String(h.id), label: h.nama }))}
      hint={sub}
    />
  )
}

type HasilCari = { order: { id: string; pelanggan: string; status: string }[]; produk: { id: number; nama: string; sku: string }[]; pelanggan: { id: number; nama: string; noHp: string }[] }

/** Pencarian global header: order, produk, pelanggan. */
function CariGlobal() {
  const [hasil, setHasil] = useState<HasilCari | null>(null)
  const [buka, setBuka] = useState(false)
  const nav = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tutup = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setBuka(false)
    document.addEventListener('mousedown', tutup)
    return () => document.removeEventListener('mousedown', tutup)
  }, [])
  const pergi = (to: string) => {
    setBuka(false)
    nav(to)
  }
  const kosong = hasil && !hasil.order.length && !hasil.produk.length && !hasil.pelanggan.length
  return (
    <div className="g-cari" ref={ref}>
      <SearchInput
        label="Cari order, produk, pelanggan"
        placeholder="Cari order, produk, pelanggan…"
        onSearch={async (q) => {
          if (q.trim().length < 2) return setHasil(null)
          setHasil(await api<HasilCari>(`/admin/cari${qs({ q })}`).catch(() => null))
          setBuka(true)
        }}
      />
      {buka && hasil ? (
        <div className="g-cari__panel" role="listbox" aria-label="Hasil pencarian">
          {kosong ? <p className="g-cari__empty">Tidak ada yang cocok</p> : null}
          {hasil.order.length ? <p className="g-cari__group">Order</p> : null}
          {hasil.order.map((o) => (
            <button key={o.id} type="button" className="g-cari__item" onClick={() => pergi(`/order/${o.id}`)}>
              <strong>#{o.id}</strong>
              <span>{o.pelanggan}</span>
              <StatusBadge status={o.status} />
            </button>
          ))}
          {hasil.produk.length ? <p className="g-cari__group">Produk</p> : null}
          {hasil.produk.map((p) => (
            <button key={p.id} type="button" className="g-cari__item" onClick={() => pergi(`/produk?edit=${p.id}`)}>
              <strong>{p.nama}</strong>
              <span className="ca-mono">{p.sku}</span>
            </button>
          ))}
          {hasil.pelanggan.length ? <p className="g-cari__group">Pelanggan</p> : null}
          {hasil.pelanggan.map((p) => (
            <button key={p.id} type="button" className="g-cari__item" onClick={() => pergi(`/order${qs({ q: p.nama })}`)}>
              <strong>{p.nama}</strong>
              <span className="ca-mono">{p.noHp}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Lonceng({ notif }: { notif: Notif | null }) {
  const [buka, setBuka] = useState(false)
  return (
    <div className="g-bell">
      <button type="button" className="g-bell__btn" aria-label={`Notifikasi${notif?.total ? `, ${notif.total} perlu ditindak` : ''}`} aria-expanded={buka} onClick={() => setBuka((b) => !b)}>
        <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
        {notif?.total ? <span className="g-bell__dot" aria-hidden="true" /> : null}
      </button>
      {buka ? (
        <div className="g-bell__panel" onClick={() => setBuka(false)}>
          <Link to="/pemenuhan" className="g-bell__item">
            <strong>{notif?.perhatian ?? 0}</strong> order Instan perlu perhatian
          </Link>
          <Link to="/stok?status=MENIPIS" className="g-bell__item">
            <strong>{notif?.stokMenipis ?? 0}</strong> produk stok menipis atau habis
          </Link>
        </div>
      ) : null}
    </div>
  )
}

/** Header halaman seperti mockup: konteks kecil + judul, cari global, tanggal, lonceng. */
export function TopBar({ eyebrow, title, notif }: { eyebrow?: string; title: string; notif: Notif | null }) {
  return (
    <div className="g-top">
      <div className="g-top__title">
        {eyebrow ? <p className="g-top__eyebrow">{eyebrow}</p> : null}
        <h1 className="text-page-title">{title}</h1>
      </div>
      <CariGlobal />
      <p className="g-top__date">{formatDateLong(new Date())}</p>
      <Lonceng notif={notif} />
    </div>
  )
}

export function Layout() {
  const { admin, hubId, keluar, setProfil } = useSesi()
  const loc = useLocation()
  useLiveConnection()

  useEffect(() => {
    api<{ id: number; nama: string; email: string; hubId: number | null; hubs: Parameters<typeof setProfil>[1] }>('/admin/me')
      .then((me) => setProfil(me, me.hubs))
      .catch(() => undefined)
  }, [setProfil])

  const notif = useApi<Notif>(hubId ? `/admin/notifikasi${qs({ hub: hubId })}` : null)
  useLive(['papan', 'stok'], () => notif.reload({ silent: true }))
  useEffect(() => {
    const t = setInterval(() => notif.reload({ silent: true }), 60_000)
    return () => clearInterval(t)
  }, [notif])

  const nav: NavItem[] = NAV.map((n) => ({
    ...n,
    current: n.href === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.href),
    count: n.href === '/pemenuhan' ? notif.data?.perhatian : n.href === '/stok' ? notif.data?.stokMenipis : undefined,
  }))

  return (
    <AppShell
      org={{ name: 'Admin Panel', sub: 'Operasional', mark: <Zap size={18} strokeWidth={2.2} /> }}
      sideTop={<HubPicker />}
      nav={nav}
      user={admin ? { name: admin.nama, role: admin.hubId ? 'Admin Operasional' : 'Admin Pusat' } : undefined}
      onLogout={keluar}
      renderLink={(item, props) => <NavLink to={item.href} end={item.href === '/'} {...props} />}
    >
      {hubId ? <Outlet context={{ notif: notif.data } satisfies HalamanCtx} /> : <p className="g-muted">Memuat hub…</p>}
      <Toaster />
    </AppShell>
  )
}

export type HalamanCtx = { notif: Notif | null }

/** Kerangka isi halaman: TopBar lalu konten. */
export function Halaman({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  const { notif } = useOutletContext<HalamanCtx>()
  return (
    <>
      <TopBar eyebrow={eyebrow} title={title} notif={notif} />
      {children}
    </>
  )
}
