import { cx } from '../../lib/cx'
import { initials } from '../../lib/format'
import './AvatarStack.css'

const TONES = ['a', 'b', 'c', 'd'] as const

export interface AvatarProps {
  name: string
  /** Indeks warna 0–3; default dari urutan */
  tone?: number
  className?: string
}

/** Inisial berwarna; data petugas dari klien tidak membawa foto. */
export function Avatar({ name, tone = 0, className }: AvatarProps) {
  return (
    <span className={cx('ca-avatar', `ca-avatar--${TONES[tone % TONES.length]}`, className)} title={name} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export interface AvatarStackProps {
  /** Nama lengkap petugas */
  people: string[]
  max?: number
  className?: string
}

export function AvatarStack({ people, max = 4, className }: AvatarStackProps) {
  const shown = people.slice(0, max)
  const extra = people.length - shown.length
  return (
    <div className={cx('ca-avatars', className)} role="group" aria-label={`${people.length} petugas: ${people.join(', ')}`}>
      {shown.map((n, i) => (
        <Avatar key={`${n}-${i}`} name={n} tone={i} />
      ))}
      {extra > 0 ? (
        <span className="ca-avatar ca-avatar--more" aria-hidden="true">
          +{extra}
        </span>
      ) : null}
    </div>
  )
}
