import { useState } from 'react'
import { sb } from '../lib/supabase'

export default function LoginView() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Completá el correo y la contraseña.')
      return
    }
    setLoading(true)
    const { error: authErr } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)
    if (authErr) {
      setError(
        authErr.message.includes('Invalid login')
          ? 'Correo o contraseña incorrectos.'
          : 'No se pudo iniciar sesión. Revisá tu conexión e intentá de nuevo.'
      )
      return
    }
    setPassword('')
  }

  return (
    <section className="min-h-screen flex items-center justify-center p-5">
      <form onSubmit={handleSubmit} className="card w-full max-w-sm p-6">
        <h1 className="serif text-3xl font-medium mb-1">Panel privado</h1>
        <p className="text-sm mb-5" style={{ color: 'var(--muted)' }}>
          Ingresá con tu correo y contraseña.
        </p>
        <div className="space-y-3">
          <input
            type="email"
            autoComplete="username"
            className="field"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            autoComplete="current-password"
            className="field"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="btn w-full mt-4">
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </section>
  )
}
