import { useId, type ComponentProps, type ReactNode } from 'react'
import { FieldFrame } from '../TextField/TextField'
import './TextArea.css'

export interface TextAreaProps extends ComponentProps<'textarea'> {
  label: string
  hint?: ReactNode
  error?: string
}

export function TextArea({ label, hint, error, id, className, required, rows = 3, ...rest }: TextAreaProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        className="ca-area"
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-hint` : undefined}
        required={required}
        {...rest}
      />
    </FieldFrame>
  )
}
