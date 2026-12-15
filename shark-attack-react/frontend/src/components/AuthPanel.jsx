import { useState } from 'react'
import { loginUser, registerUser } from '../api'

function AuthPanel({ onLoginSuccess, notice }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (mode === 'register') {
        await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
        })
        setSuccess('Registrasi berhasil! Silakan login dengan akun baru kamu.')
        setPassword('')
        setMode('login')
      } else {
        const result = await loginUser({
          email: email.trim(),
          password,
        })
        onLoginSuccess(result.access_token, result.user)
      }
    } catch (err) {
      if (err.status === 429) {
        setError(
          'Terlalu banyak percobaan. Tunggu 1 menit sebelum mencoba lagi (Rate Limit).'
        )
      } else {
        setError(err.message || 'Terjadi kesalahan autentikasi')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-badge">JWT PROTECTED AREA</div>
      <h3>{mode === 'login' ? 'Masuk ke Koleksi Hiu' : 'Buat Akun Baru'}</h3>
      <p className="auth-subtitle">
        Endpoint <code>/sharks</code> dilindungi oleh JWT Auth Guard. Login
        untuk mendapatkan Bearer token dan mengelola koleksi hiu kamu.
      </p>

      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('login')}
        >
          Login
        </button>
        <button
          type="button"
          className={mode === 'register' ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('register')}
        >
          Register
        </button>
      </div>

      {notice && !error && !success && (
        <div className="feedback-banner info">{notice}</div>
      )}
      {error && <div className="feedback-banner error">{error}</div>}
      {success && <div className="feedback-banner success">{success}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <label className="auth-field">
            <span>Nama Lengkap</span>
            <input
              type="text"
              placeholder="Contoh: Araa"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />
          </label>
        )}

        <label className="auth-field">
          <span>Email</span>
          <input
            type="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="auth-field">
          <span>Password</span>
          <input
            type="password"
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />
        </label>

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading
            ? 'Memproses...'
            : mode === 'login'
              ? 'Login & Dapatkan JWT'
              : 'Daftar Akun'}
        </button>
      </form>
    </div>
  )
}

export default AuthPanel
