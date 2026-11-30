import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import { formatRupiah, formatRupiahShort } from '../../lib/format'
import { Money } from '../Money/Money'
import './BarTrendChart.css'

export interface ChartSeries {
  key: string
  label: string
  /** CSS variable token, mis. "var(--chart-cash)". Urutan seri tetap, warna mengikuti entitas. */
  color: string
}

export interface BarTrendChartProps<D extends { label: string }> {
  data: D[]
  series: ChartSeries[]
  /** Ditumpuk (komposisi) atau berdampingan */
  stacked?: boolean
  height?: number
  /** Ringkasan untuk pembaca layar; tabel tetap disediakan halaman */
  ariaLabel: string
  /** Total per seri tampil di legenda */
  showTotals?: boolean
  /** Format nilai (legenda, tooltip, sumbu). Default Rupiah. Mis. jumlah order: formatNumber. */
  format?: (v: number) => string
}

function TipContent({ active, payload, label, series, format }: TooltipContentProps<number, string> & { series: ChartSeries[]; format?: (v: number) => string }) {
  if (!active || !payload?.length) return null
  const total = payload.reduce((a, p) => a + (Number(p.value) || 0), 0)
  return (
    <div className="ca-chart-tip">
      <p className="ca-chart-tip__title">{label}</p>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key)
        return (
          <div key={s.key} className="ca-chart-tip__row">
            <i className="ca-chart__swatch" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
            {format ? <strong className="ca-chart-tip__val">{format(Number(p?.value ?? 0))}</strong> : <Money value={Number(p?.value ?? 0)} />}
          </div>
        )
      })}
      {series.length > 1 ? (
        <div className="ca-chart-tip__row ca-chart-tip__total">
          Total
          {format ? <strong className="ca-chart-tip__val">{format(total)}</strong> : <Money value={total} />}
        </div>
      ) : null}
    </div>
  )
}

/**
 * Kolom tren nominal per periode (Rupiah). Spesifikasi mark: kolom ≤ 24px, ujung data membulat 4px,
 * celah 2px warna surface antar segmen, grid hairline, satu sumbu. Legenda selalu ada untuk ≥ 2 seri.
 */
export function BarTrendChart<D extends { label: string }>({
  data,
  series,
  stacked = true,
  height = 260,
  ariaLabel,
  showTotals = true,
  format,
}: BarTrendChartProps<D>) {
  const totals = Object.fromEntries(
    series.map((s) => [s.key, data.reduce((a, d) => a + (Number((d as Record<string, unknown>)[s.key]) || 0), 0)]),
  )
  return (
    <figure className="ca-chart">
      {series.length > 1 ? (
        <ul className="ca-chart__legend">
          {series.map((s) => (
            <li key={s.key}>
              <i className="ca-chart__swatch" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
              {showTotals ? <strong>{(format ?? formatRupiah)(totals[s.key] ?? 0)}</strong> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div role="img" aria-label={ariaLabel} style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: 'var(--line)' }}
              tick={{ fill: 'var(--ink-subtle)', fontSize: 12 }}
              interval="preserveStartEnd"
              minTickGap={12}
            />
            <YAxis
              width={64}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--ink-subtle)', fontSize: 12 }}
              tickFormatter={(v: number) => (format ? format(v) : formatRupiahShort(v).replace('Rp ', '').replace(' juta', ' jt').replace(' miliar', ' M'))}
              allowDecimals={!format}
            />
            <Tooltip
              cursor={{ fill: 'var(--surface-sunken)' }}
              content={(p) => <TipContent {...(p as TooltipContentProps<number, string>)} series={series} format={format} />}
            />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId={stacked ? 'a' : undefined}
                fill={s.color}
                maxBarSize={24}
                stroke="var(--surface)"
                strokeWidth={stacked ? 1 : 0}
                radius={!stacked || i === series.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
