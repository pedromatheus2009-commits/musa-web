import { useState, useEffect } from 'react'
import { profilesService } from '../../services/profiles.service'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../brand/Avatar'
import EditProfile from './tabs/EditProfile'
import CreateProfile from './tabs/CreateProfile'
import MyPosts from './tabs/MyPosts'
import AdminFeed from './tabs/AdminFeed'
import AdminProfiles from './tabs/AdminProfiles'
import AdminAnalytics from './tabs/AdminAnalytics'
import AdminPartnerships from './tabs/AdminPartnerships'
import AdminEventos from './tabs/AdminEventos'
import AdminIndicadores from './tabs/AdminIndicadores'
import MeuBau from './tabs/MeuBau'
import AdminBau from './tabs/AdminBau'
import Assinatura from './tabs/Assinatura'
import styles from './Dashboard.module.css'
import Platform, { platformTabs } from './platform/Platform'
import AccountSecurity from './tabs/AccountSecurity'

const USER_TABS = [
  { id: 'account', label: 'Minha conta', icon: '⚙' },
  { id: 'profile', label: 'Meu Perfil', icon: '👤' },
  { id: 'posts', label: 'Publicações', icon: '📝' },
  { id: 'meubau', label: 'Meu Baú', icon: '🛍' },
  { id: 'assinatura', label: 'Assinatura', icon: '✦' },
]

const ADMIN_TABS = [
  ...platformTabs,
  { id: 'account', label: 'Minha conta', icon: '⚙' },
  { id: 'eventos', label: 'Oficinas & Eventos', icon: '🎟', adminOnly: true },
  { id: 'indicadores', label: 'Indicadores', icon: '📊', adminOnly: true },
  { id: 'modbau', label: 'Moderar Baú', icon: '🛒', adminOnly: true },
  { id: 'feed', label: 'Feed da Casa', icon: '✦', adminOnly: true },
  { id: 'perfis', label: 'Gerenciar Perfis', icon: '✔', adminOnly: true },
  { id: 'parcerias', label: 'Parcerias', icon: '◇', adminOnly: true },
  { id: 'analytics', label: 'Resultados', icon: '◉', adminOnly: true },
  { id: 'profile', label: 'Meu Perfil', icon: '👤' },
  { id: 'posts', label: 'Publicações', icon: '📝' },
  { id: 'meubau', label: 'Meu Baú', icon: '🛍' },
  { id: 'assinatura', label: 'Assinatura', icon: '♥' },
]

export default function Dashboard({ onClose, onOpenAnnounce, onPasswordChanged }) {
  const { user } = useAuth()
  const [tab, setTab] = useState(
    user?.isAdmin
      ? new URLSearchParams(window.location.search).get('painel') ===
        'conversas'
        ? 'conversas'
        : 'hoje'
      : 'profile',
  )
  const [profile, setProfile] = useState(undefined)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [dirty, setDirty] = useState(false)
  const leave = () =>
    !dirty ||
    window.confirm(
      'Você tem orientações não salvas. Sair e descartar essas alterações?',
    )
  const navigate = (id) => {
    if (id === tab) return
    if (leave()) {
      setDirty(false)
      setTab(id)
    }
  }
  const close = () => {
    if (leave()) onClose()
  }

  const TABS = user?.isAdmin ? ADMIN_TABS : USER_TABS

  useEffect(() => {
    profilesService
      .getMe()
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false))
  }, [])

  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, dirty])

  return (
    <div className={styles.overlay}>
      <div className={styles.header}>
        <div className={styles.headerLogo}>
          <span className={styles.logoKicker}>Casa</span>
          <span className={styles.logoScript}>Musa</span>
        </div>
        <div className={styles.headerRight}>
          {user?.isAdmin && <span className={styles.adminBadge}>Admin</span>}
          <Avatar name={user?.nome} size={30} />
          <span className={styles.userName}>{user?.nome}</span>
          <button className={styles.closeBtn} onClick={close}>
            ← Voltar ao site
          </button>
        </div>
      </div>

      <div className={styles.mobileTabs}>
        <div className={styles.mobileTabList}>
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`${styles.mobileTab} ${tab === t.id ? styles.active : ''}`}
              onClick={() => navigate(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.body}>
        <aside className={styles.sidebar}>
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`${styles.navItem} ${tab === t.id ? styles.active : ''} ${t.adminOnly ? styles.adminItem : ''}`}
              onClick={() => navigate(t.id)}
            >
              <span className={styles.navIcon}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </aside>

        <main className={styles.content}>
          {loadingProfile ? (
            <div className={styles.loading}>Carregando...</div>
          ) : (
            <>
              {tab === 'account' && <AccountSecurity onPasswordChanged={onPasswordChanged} />}
              {user?.isAdmin && platformTabs.some((t) => t.id === tab) && (
                <Platform
                  key={tab}
                  tab={tab}
                  onNavigate={navigate}
                  onDirtyChange={setDirty}
                />
              )}
              {tab === 'profile' &&
                (profile === null ? (
                  <CreateProfile onProfileCreated={setProfile} />
                ) : (
                  <EditProfile
                    profile={profile}
                    onProfileUpdated={setProfile}
                  />
                ))}
              {tab === 'posts' && <MyPosts profile={profile} />}
              {tab === 'meubau' && <MeuBau />}
              {tab === 'assinatura' && <Assinatura />}
              {tab === 'eventos' && user?.isAdmin && <AdminEventos />}
              {tab === 'indicadores' && user?.isAdmin && <AdminIndicadores />}
              {tab === 'modbau' && user?.isAdmin && <AdminBau />}
              {tab === 'feed' && user?.isAdmin && <AdminFeed />}
              {tab === 'perfis' && user?.isAdmin && <AdminProfiles />}
              {tab === 'analytics' && user?.isAdmin && <AdminAnalytics />}
              {tab === 'parcerias' && user?.isAdmin && <AdminPartnerships />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
