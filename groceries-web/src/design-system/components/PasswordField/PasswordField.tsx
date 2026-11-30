import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { TextField, type TextFieldProps } from '../TextField/TextField'
import '../MaskedValue/MaskedValue.css'

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'suffix' | 'prefix' | 'mono'> {
  /** current-password (login) atau new-password (atur sandi) */
  autoComplete?: 'current-password' | 'new-password'
}

/** Kata sandi dengan tombol tampilkan/sembunyikan dan peringatan Caps Lock. */
export function PasswordField({ hint, autoComplete = 'current-password', onKeyUp, ...rest }: PasswordFieldProps) {
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const capsHint: ReactNode = caps ? (
    <>
      <Icon name="alert" size={14} /> Caps Lock aktif
    </>
  ) : (
    hint
  )
  return (
    <TextField
      {...rest}
      type={shown ? 'text' : 'password'}
      autoComplete={autoComplete}
      spellCheck={false}
      hint={capsHint}
      onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => {
        setCaps(e.getModifierState('CapsLock'))
        onKeyUp?.(e)
      }}
      suffix={
        <button
          type="button"
          className="ca-masked__toggle"
          aria-label={shown ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        >
          <Icon name={shown ? 'eyeoff' : 'eye'} size={14} />
        </button>
      }
    />
  )
}
