import { cx } from '../../lib/cx'
import './Skeleton.css'

export interface SkeletonProps {
  width?: number | string
  height?: number | string
  round?: boolean
  className?: string
}

export function Skeleton({ width = '100%', height = 12, round, className }: SkeletonProps) {
  return <span className={cx('ca-skel', round && 'ca-skel--round', className)} aria-hidden="true" style={{ width, height }} />
}
