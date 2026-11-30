import { Zap } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { Alert, Button, Card, PasswordField, TextField } from '../design-system'
import { api, useSesi, type Admin } from '../lib/api'

export function Login() {
  const { token, masuk } = useSesi()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (token) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await api<{ token: string; admin: Admin }>('/admin/login', { body: { email, password } })
      masuk(r.token, r.admin)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="g-login">
      <Card className="g-login__card">
        <div className="g-login__brand">
          <span className="ca-org__mark" aria-hidden="true">
            <Zap size={18} strokeWidth={2.2} />
          </span>
          <div>
            <p className="ca-org__name">Admin Panel</p>
            <p className="ca-org__sub">Toko Online Grocery · Operasional hub</p>
          </div>
        </div>
        <form className="g-login__form" onSubmit={submit}>
          <h1 className="text-page-title">Masuk</h1>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <TextField label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordField label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="primary" block disabled={busy}>
            {busy ? 'Memeriksa…' : 'Masuk ke dashboard'}
          </Button>
        </form>
        {/* Hanya di dev lokal; build produksi tidak memuat kredensial demo. */}
        {import.meta.env.DEV && (
          <p className="g-login__hint">
            Akun demo: <code>admin.kemang@demo.id</code>, <code>admin.cilandak@demo.id</code>, atau <code>admin@demo.id</code> (semua hub). Password <code>demo1234</code>.
          </p>
        )}
      </Card>
    </main>
  )
}
