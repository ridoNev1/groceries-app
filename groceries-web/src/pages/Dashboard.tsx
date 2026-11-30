// FA-01 Dashboard: 4 KPI vs hari yang sama minggu lalu, order per jam per mode, stok menipis,
// order Instan perlu perhatian. Pemilih tanggal menggantikan menu Laporan (PRD 6.1).
import { AlertTriangle, BarChart3, PackageMinus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BarTrendChart, Card, DatePicker, EmptyState, KpiRow, KpiTile, ProgressBar, Skeleton, StatusBadge, formatNumber } from '../design-system'
import { Foto } from '../components/Foto'
import { Halaman } from '../components/Layout'
import { qs, useApi, useLive, useSesi } from '../lib/api'
import { hariIniIso, persenTeks, rupiahRingkas, selisihTeks } from '../lib/domain'

type DashboardData = {
  kpi: {
    order: { nilai: number; delta: number | null }
    nilaiTransaksi: { nilai: number; delta: number | null }
    rataInstan: { nilai: number | null; selisih: number | null }
    tepatWaktu: { nilai: number | null; selisih: number | null; terlambat: number }
  }
  perJam: { jam: number; INSTAN: number; SAMEDAY: number; JADWAL: number }[]
  stokMenipis: { produkId: number; nama: string; foto: string | null; tersedia: number; minStok: number }[]
  jumlahStokMenipis: number
  perhatian: { orderId: string; pengirimanId: number; pelanggan: string; status: string; level: 'terlambat' | 'sisa' | 'belum-diambil'; menit: number }[]
}

const LABEL_PERHATIAN = { terlambat: 'Terlambat', sisa: 'Sisa', 'belum-diambil': 'Belum diambil' }

function Delta({ v, pembanding }: { v: number | null; pembanding: string }) {
  const t = selisihTeks(v)
  if (!t) return <>Belum ada pembanding {pembanding}</>
  return (
    <>
      <strong className={v! >= 0 ? 'ca-text--success' : 'ca-text--danger'}>{t}</strong> vs {pembanding}
    </>
  )
}

export function Dashboard() {
  const hubId = useSesi((s) => s.hubId)
  const hub = useSesi((s) => s.hubs.find((h) => h.id === s.hubId))
  const [tanggal, setTanggal] = useState(hariIniIso())
  const { data, loading, error, reload } = useApi<DashboardData>(`/admin/dashboard${qs({ hub: hubId, tanggal })}`)
  useLive(['papan', 'stok'], () => reload({ silent: true }))

  const hari = new Date(`${tanggal}T00:00:00`)
  const lalu = new Date(hari.getTime() - 7 * 86_400_000).toLocaleDateString('id-ID', { weekday: 'short' })
  const hariIni = tanggal === hariIniIso()
  const k = data?.kpi
  const totalMode = data ? (['INSTAN', 'SAMEDAY', 'JADWAL'] as const).map((m) => data.perJam.reduce((s, j) => s + j[m], 0)) : [0, 0, 0]
  const semua = totalMode.reduce((a, b) => a + b, 0)

  return (
    <Halaman eyebrow={`${hub?.nama ?? ''} · ${hariIni ? 'Hari ini' : hari.toLocaleDateString('id-ID', { dateStyle: 'medium' })}`} title="Dashboard">
      <div className="g-toolbar">
        <DatePicker label="Tanggal" value={tanggal} max={hariIniIso()} onChange={(v) => setTanggal(v ?? hariIniIso())} />
      </div>
      {error ? <EmptyState tone="danger" title="Dashboard gagal dimuat" description={error} /> : null}

      <KpiRow>
        <KpiTile color="blue" icon="receipt" label={hariIni ? 'Order hari ini' : 'Order'} loading={loading && !data} value={formatNumber(k?.order.nilai ?? 0)} hint={<Delta v={k?.order.delta ?? null} pembanding={`${lalu} lalu`} />} />
        <KpiTile color="mint" icon="cash" label="Nilai transaksi" loading={loading && !data} value={rupiahRingkas(k?.nilaiTransaksi.nilai ?? 0)} hint={<Delta v={k?.nilaiTransaksi.delta ?? null} pembanding={`${lalu} lalu`} />} />
        <KpiTile
          color="violet"
          icon="clock"
          label="Rata-rata antar Instan"
          loading={loading && !data}
          value={k?.rataInstan.nilai == null ? 'N/A' : `${Math.round(k.rataInstan.nilai)} mnt`}
          hint={
            <>
              Target 30 mnt
              {k?.rataInstan.selisih != null ? ` · ${Math.abs(Math.round(k.rataInstan.selisih))} mnt lebih ${k.rataInstan.selisih <= 0 ? 'cepat' : 'lambat'}` : ''}
            </>
          }
        />
        <KpiTile
          color={k?.tepatWaktu.nilai != null && k.tepatWaktu.nilai < 0.95 ? 'pink' : 'peach'}
          icon="target"
          label="Instan tepat waktu"
          loading={loading && !data}
          value={persenTeks(k?.tepatWaktu.nilai)}
          hint={
            <>
              Target ≥ 95% · {formatNumber(k?.tepatWaktu.terlambat ?? 0)} order terlambat
            </>
          }
        />
      </KpiRow>

      <div className="g-grid-2">
        <Card title="Order per jam" icon={<BarChart3 size={18} strokeWidth={1.8} />} meta={`· dipisah per mode · ${formatNumber(semua)} pengiriman`}>
          {loading && !data ? (
            <Skeleton height={260} />
          ) : (
            <BarTrendChart
              ariaLabel={`Order per jam 07–22: Instan ${totalMode[0]}, Same-day ${totalMode[1]}, Jadwal ${totalMode[2]}`}
              data={(data?.perJam ?? []).map((j) => ({ ...j, label: String(j.jam).padStart(2, '0') }))}
              series={[
                { key: 'INSTAN', label: `Instan ${persenTeks(semua ? totalMode[0]! / semua : null, 0)}`, color: 'var(--mode-instan)' },
                { key: 'SAMEDAY', label: `Same-day ${persenTeks(semua ? totalMode[1]! / semua : null, 0)}`, color: 'var(--mode-sameday)' },
                { key: 'JADWAL', label: `Jadwal ${persenTeks(semua ? totalMode[2]! / semua : null, 0)}`, color: 'var(--mode-jadwal)' },
              ]}
              format={formatNumber}
              showTotals={false}
              height={280}
            />
          )}
        </Card>

        <Card
          title="Stok menipis"
          icon={<PackageMinus size={18} strokeWidth={1.8} />}
          meta={data ? `· ${data.jumlahStokMenipis} produk` : undefined}
          actions={
            <Link className="g-link" to="/stok?status=MENIPIS">
              Lihat semua
            </Link>
          }
        >
          {data && !data.stokMenipis.length ? <EmptyState icon="check" title="Semua stok aman" description="Tidak ada produk di bawah min. stok." /> : null}
          <ul className="g-list">
            {data?.stokMenipis.map((s) => (
              <li key={s.produkId} className="g-list__row">
                <Foto src={s.foto} alt={s.nama} size={36} />
                <ProgressBar
                  label={s.nama}
                  value={Math.min(100, (s.tersedia / Math.max(1, s.minStok * 3)) * 100)}
                  tone="warning"
                  valueText={s.tersedia <= 0 ? 'Habis' : `${s.tersedia} pcs`}
                  caption={`min. ${s.minStok}`}
                />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card
        title="Order Instan perlu perhatian"
        icon={<AlertTriangle size={18} strokeWidth={1.8} />}
        meta={data ? `· ${data.perhatian.length} order` : undefined}
        actions={
          <Link className="g-link" to="/pemenuhan">
            Buka papan pemenuhan
          </Link>
        }
        flush
      >
        {data && !data.perhatian.length ? <EmptyState icon="check" title="Semua order Instan aman" description="Tidak ada yang hampir atau sudah lewat 30 menit." /> : null}
        {data?.perhatian.length ? (
          <table className="ca-table">
            <caption className="ca-sr">Order Instan perlu perhatian</caption>
            <thead>
              <tr>
                <th scope="col">No. order</th>
                <th scope="col">Pelanggan</th>
                <th scope="col">Status</th>
                <th scope="col">Waktu</th>
                <th scope="col">
                  <span className="ca-sr">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.perhatian.map((p) => (
                <tr key={p.pengirimanId}>
                  <td>
                    <strong>#{p.orderId}</strong>
                  </td>
                  <td>{p.pelanggan}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className={p.level === 'terlambat' ? 'ca-text--danger' : 'ca-text--warning'}>
                    <strong>
                      {LABEL_PERHATIAN[p.level]} {p.menit} mnt
                    </strong>
                  </td>
                  <td className="ca-table__actions">
                    <Link className="g-link" to={`/order/${p.orderId}`}>
                      Tindak lanjut
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </Card>
    </Halaman>
  )
}
