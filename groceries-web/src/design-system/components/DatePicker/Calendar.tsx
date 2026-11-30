import { DayPicker, type DayPickerProps } from 'react-day-picker'
import { id } from 'react-day-picker/locale'
import { cx } from '../../lib/cx'
import './Calendar.css'

export type CalendarProps = DayPickerProps

/** Kalender dasar (react-day-picker, locale Indonesia, minggu mulai Senin). */
export function Calendar({ className, ...props }: CalendarProps) {
  return <DayPicker locale={id} navLayout="around" showOutsideDays className={cx('ca-cal', className)} {...props} />
}
