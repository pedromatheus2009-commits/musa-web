import { useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { authService } from '../../../services/auth.service'
import styles from './EditProfile.module.css'

export default function AccountSecurity({ onPasswordChanged }) {
  const { user } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    setError('')
    if (password !== confirmation) return setError('As novas senhas não coincidem.')
    if (new TextEncoder().encode(password).length > 72) return setError('Use uma senha mais curta, com até 72 bytes.')
    setSaving(true)
    try {
      await authService.changePassword({ currentPassword, password })
      setCurrentPassword(''); setPassword(''); setConfirmation('')
      onPasswordChanged()
    } catch (err) {
      const detail = err.response?.data?.details?.password?.[0]
      setError(detail || err.response?.data?.error || 'Não foi possível alterar sua senha. Tente novamente.')
    } finally { setSaving(false) }
  }
  return <section className={styles.page}>
    <h1 className={styles.pageTitle}>Minha conta</h1>
    <p className={styles.pageSubtitle}>Seu acesso à Casa Musa · {user?.email}</p>
    <h2>Alterar senha</h2>
    <p className={styles.pageSubtitle}>Informe a senha atual e escolha uma nova com pelo menos 8 caracteres. Após salvar, você precisará entrar novamente em seus aparelhos.</p>
    <form className={styles.form} onSubmit={submit}>
      <div className="form-group"><label htmlFor="current-password">Senha atual</label><input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} disabled={saving} /></div>
      <div className="form-group"><label htmlFor="new-password">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} disabled={saving} /></div>
      <div className="form-group"><label htmlFor="confirm-password">Confirme a nova senha</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={saving} /></div>
      {error && <p role="alert">{error}</p>}
      <div className={styles.saveRow}><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Alterando…' : 'Alterar senha'}</button></div>
    </form>
  </section>
}
