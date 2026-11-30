import type { SVGProps } from 'react'
import { cx } from '../lib/cx'

/* Ikon garis 16px dari referensi. Ikon lain: pakai lucide-react dengan strokeWidth 1.8. */
const ICON_PATHS = {
  check: ['M3.5 8.5l3 3 6-7'],
  clock: ['M8 4.5V8l2.5 1.5', 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z'],
  alert: [
    'M8 5.5v3.5',
    'M8 11.25v.01',
    'M7.13 2.5L1.6 12a1 1 0 0 0 .87 1.5h11.06a1 1 0 0 0 .87-1.5L8.87 2.5a1 1 0 0 0-1.74 0z',
  ],
  x: ['M4.5 4.5l7 7', 'M11.5 4.5l-7 7'],
  dot: ['M8 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  dash: ['M4.5 8h7'],
  arrow: ['M3.5 8h9', 'M9 4.5L12.5 8 9 11.5'],
  undo: ['M5.5 4L2.5 7l3 3', 'M2.5 7h7a4 4 0 0 1 0 8h-2'],
  eye: ['M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z', 'M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  eyeoff: [
    'M2 2l12 12',
    'M6.6 6.6a2 2 0 0 0 2.8 2.8',
    'M4.2 4.4C2.5 5.6 1.5 8 1.5 8S4 12.5 8 12.5c1.3 0 2.4-.4 3.4-1',
    'M7 3.6c.3 0 .7-.1 1-.1 4 0 6.5 4.5 6.5 4.5s-.5.9-1.3 1.9',
  ],
  info: ['M8 7.5V11', 'M8 5v.01', 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z'],
  search: ['M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10z', 'M10.6 10.6L14 14'],
  chevdown: ['M4 6l4 4 4-4'],
  chevleft: ['M10 4L6 8l4 4'],
  chevright: ['M6 4l4 4-4 4'],
  sortup: ['M5 7l3-3 3 3', 'M8 4v8'],
  sortdown: ['M5 9l3 3 3-3', 'M8 12V4'],
  sort: ['M5 6l3-3 3 3', 'M5 10l3 3 3-3'],
  more: ['M8 4v.01', 'M8 8v.01', 'M8 12v.01'],
  calendar: ['M2.5 4h11v9.5h-11z', 'M2.5 7h11', 'M5.5 2.5v3', 'M10.5 2.5v3'],
  filter: ['M2.5 3.5h11L9.5 8.5v4l-3 1.5V8.5z'],
  plus: ['M8 3.5v9', 'M3.5 8h9'],
  download: ['M8 2.5v8', 'M4.5 7L8 10.5 11.5 7', 'M3 13.5h10'],
  inbox: ['M2.5 9.5L4 3.5h8l1.5 6v3.5h-11z', 'M2.5 9.5h3l1 1.5h3l1-1.5h3'],
  receipt: ['M4 2h8v12l-2-1-2 1-2-1-2 1z', 'M6 5.5h4', 'M6 8.5h4'],
} as const

export type IconName = keyof typeof ICON_PATHS
export const iconNames = Object.keys(ICON_PATHS) as IconName[]

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 16, className, ...rest }: IconProps) {
  const paths = ICON_PATHS[name] ?? ICON_PATHS.dot
  return (
    <svg
      className={cx('ca-icon', className)}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
