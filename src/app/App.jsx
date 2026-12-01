import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../services/api.js'
import ClientView from '../features/chat/ClientView.jsx'
import CatalogView from '../features/catalog/CatalogView.jsx'
import TechnicianView from '../features/technician/TechnicianView.jsx'
import AdminView from '../features/admin/AdminView.jsx'
import ReportsView from '../features/reports/ReportsView.jsx'
import InventoryView from '../features/inventario/inventoryView.jsx'
import MyAppointments from '../features/chat/MyAppointments.jsx'
import AccountDialog from '../components/auth/AccountDialog.jsx'
import { useFeedback } from '../components/common/FeedbackPopup.jsx'

const rolePage = role => role === 'admin' ? 'admin' : role === 'staff' ? 'staff' : 'client'
const roleNames = { admin: 'Administrador', staff: 'Técnico', client: 'Cliente' }

const API_STARTUP_WINDOW_MS = 90_000
const API_RETRY_DELAY_MS = 4_000
function ApiStartupScreen({ timedOut, onRetry }) {
  return <main className="api-startup-shell" aria-live="polite">
    <section className="api-startup-card">
      <img className="api-startup-logo" src="/tecfast-logo.svg" alt="TecFast · Reparación móvil" />
      {!timedOut ? <>
        <span className="api-startup-spinner" aria-hidden="true" />
        <h1>Preparando TecFast</h1>
        <p>Estamos cargando los servicios de TecFast. Esto puede tardar unos segundos.</p>
        <small>Estamos verificando la conexión y te mostraremos la aplicación cuando esté lista.</small>
      </> : <>
        <h1>Estamos tardando un poco más</h1>
        <p>El servicio todavía no está disponible. Puedes volver a intentarlo ahora.</p>
        <button className="api-startup-button" type="button" onClick={onRetry}>Intentar de nuevo</button>
      </>}
    </section>
  </main>
}

export default function App() {
  const feedback = useFeedback()
  const [page, setPage] = useState('client')
  const [apiOnline, setApiOnline] = useState(null)
  const [startupTimedOut, setStartupTimedOut] = useState(false)
  const [retryNumber, setRetryNumber] = useState(0)
  const [token, setToken] = useState(() => sessionStorage.getItem('tecfast_client_session') || '')
  const [account, setAccount] = useState(null)
  const [loginMode, setLoginMode] = useState(() => window.location.hash.startsWith('#recuperar=') ? 'forgot' : null)
  const [pendingClaim, setPendingClaim] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('tecfast_pending_claim') || 'null') } catch { return null }
  })
  const [claimStatus, setClaimStatus] = useState('')
  const claimInFlight = useRef(false)
  const openedAccount = useRef(null)

  const handleGuestBooking = useCallback(claim => {
    sessionStorage.setItem('tecfast_pending_claim', JSON.stringify(claim))
    setPendingClaim(claim)
    setClaimStatus('')
  }, [])

  const handleLogin = useCallback(session => {
    sessionStorage.removeItem('tecfast_admin_token')
    sessionStorage.removeItem('tecfast_staff_token')
    sessionStorage.setItem('tecfast_client_session', session.token)
    setToken(session.token)
    setAccount(session.user)
    setPage(rolePage(session.user.role))
    setLoginMode(null)
  }, [])

  useEffect(() => {
    if (window.location.hash.startsWith('#recuperar='))
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [])

  useEffect(() => {
    if (!account) { openedAccount.current = null; return }
    if (openedAccount.current !== account.id) {
      openedAccount.current = account.id
      setPage(rolePage(account.role))
    }
  }, [account?.id])

  useEffect(() => {
    const allowedPages = account?.role === 'admin' ? ['admin', 'reports', 'inventory']
      : account?.role === 'staff' ? ['staff']
        : account?.role === 'client' ? ['client', 'catalog', 'my-appointments'] : ['client', 'catalog']
    if (!allowedPages.includes(page)) setPage(rolePage(account?.role))
  }, [account?.role, page])

  const handleUserChanged = useCallback(user => {
    setAccount(current => current?.id === user.id ? { ...current, role: user.role } : current)
  }, [])

  useEffect(() => {
    if (account?.role !== 'client' || !token || !pendingClaim || claimInFlight.current) return
    claimInFlight.current = true
    let active = true
    async function linkAppointment() {
      try {
        await api('/api/me/appointments/claim', {
          method: 'POST', headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ appointment_id: pendingClaim.appointmentId, claim_token: pendingClaim.claimToken }),
        })
        if (active) {
          setClaimStatus('Tu cita quedó vinculada a tu cuenta. Ya puedes seguir su estado en Mis citas.')
          feedback.success('Tu cita quedó vinculada a tu cuenta. Ya puedes seguir su estado en Mis citas.', { actionLabel: 'Ver mis citas', onAction: () => setPage('my-appointments') })
        }
      } catch {
        if (active) {
          setClaimStatus('Tu cuenta está lista, pero no se pudo vincular la cita. Conserva el número de solicitud y contacta al taller.')
          feedback.error('Tu cuenta está lista, pero no se pudo vincular la cita. Conserva el número de solicitud y contacta al taller.')
        }
      } finally {
        if (active) {
          sessionStorage.removeItem('tecfast_pending_claim')
          setPendingClaim(null)
        }
        claimInFlight.current = false
      }
    }
    linkAppointment()
    return () => { active = false }
  }, [account?.id, account?.role, token, pendingClaim?.appointmentId, pendingClaim?.claimToken, feedback])

  async function signOut() {
    try { await api('/api/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }) } catch { /* Clear local session even when offline. */ }
    sessionStorage.removeItem('tecfast_client_session')
    sessionStorage.removeItem('tecfast_admin_token')
    sessionStorage.removeItem('tecfast_staff_token')
    setToken(''); setAccount(null); setPage('client'); setClaimStatus('')
  }

  useEffect(() => {
    let active = true
    let timer
    const startedAt = Date.now()

    const checkApi = () => {
      api('/health').then(() => {
        if (!active) return
        setApiOnline(true)
        setStartupTimedOut(false)
      }).catch(() => {
        if (!active) return
        if (Date.now() - startedAt >= API_STARTUP_WINDOW_MS) {
          setApiOnline(false)
          setStartupTimedOut(true)
          return
        }
        timer = window.setTimeout(checkApi, API_RETRY_DELAY_MS)
      })
    }

    checkApi()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [retryNumber])

  useEffect(() => {
    if (apiOnline !== true || !token) return
    let active = true
    const checkSession = () => api('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(user => { if (active) setAccount(user) })
      .catch(error => {
        if (!active || !error.message.includes('(401)')) return
        sessionStorage.removeItem('tecfast_client_session')
        setToken(''); setAccount(null); setPage('client')
      })
    checkSession()
    const timer = window.setInterval(checkSession, 30000)
    return () => { active = false; window.clearInterval(timer) }
  }, [apiOnline, token])

  if (apiOnline !== true) {
    return <ApiStartupScreen timedOut={startupTimedOut} onRetry={() => {
      setApiOnline(null)
      setStartupTimedOut(false)
      setRetryNumber(value => value + 1)
    }} />
  }

  return <div className="app-shell theme-dark min-h-screen flex flex-col">
    <header className="topbar">
      <a className="brand" href="#inicio" onClick={event => { event.preventDefault(); setPage(rolePage(account?.role)) }}>
        <img src="/tecfast-logo.svg" alt="TecFast · Reparación móvil" />
      </a>
      <nav className="main-nav" aria-label="Navegación principal">
{(account?.role === 'admin' ? [{ id: 'admin', label: 'Panel del taller', icon: '▦' }, { id: 'reports', label: 'Reportes', icon: '▥' }, { id: 'inventory', label: 'Inventario', icon: '▤' }]          : account?.role === 'staff' ? [{ id: 'staff', label: 'Área técnica', icon: '⌁' }]
            : [{ id: 'client', label: 'Cotizar reparación', icon: '✳' },
              { id: 'catalog', label: 'Catálogo y modelos', icon: '☰' },
              ...(account?.role === 'client' ? [{ id: 'my-appointments', label: 'Mis citas', icon: '▤' }] : [])]).map(item => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
          <span className="nav-icon">{item.icon}</span>{item.label}
        </button>)}
      </nav>
      <div className="account-actions">{account ? <><span className="account-identity"><strong className="account-name">{account.name}</strong><small>{roleNames[account.role] || 'Cuenta'}</small></span><button className="button button-quiet" type="button" onClick={signOut}>Salir</button></> :
        <button className="button button-quiet" type="button" onClick={() => setLoginMode('login')}>Iniciar sesión</button>}</div>
      <span className={`api-status ${apiOnline === true ? 'online' : apiOnline === false ? 'offline' : ''}`}>
        <i />{apiOnline === true ? 'Servicio conectado' : apiOnline === false ? 'API desconectada' : 'Conectando…'}
      </span>
    </header>
    <main className="main-content mx-auto flex-1 w-[94vw] min-[621px]:w-[min(1280px,92vw)]">
      {page === 'client' && (!account || account.role === 'client') && <ClientView account={account} token={token} onSignIn={mode => setLoginMode(mode || 'login')} onGuestBooking={handleGuestBooking} onClearClaimStatus={() => setClaimStatus('')} onShowAppointments={() => setPage('my-appointments')} />}
      {page === 'catalog' && (!account || account.role === 'client') && <CatalogView onQuoteSelect={() => setPage('client')} />}
      {page === 'my-appointments' && account?.role === 'client' && <MyAppointments token={token} refreshKey={claimStatus} />}
      {page === 'staff' && account?.role === 'staff' && <TechnicianView account={account} accountToken={token} onAccountLogout={signOut} />}
      {page === 'admin' && account?.role === 'admin' && <AdminView account={account} accountToken={token} onAccountLogout={signOut} onUserChanged={handleUserChanged} />}
      {page === 'reports' && account?.role === 'admin' && <ReportsView />}
      {page === 'inventory' && account?.role === 'admin' && <InventoryView />}
    </main>
    <footer className="footer flex items-center justify-between"><img src="/tecfast-logo.svg" alt="TecFast · Reparación móvil" /><span>{account?.role === 'admin' || account?.role === 'staff' ? 'Gestión del taller TecFast' : 'Precios sujetos a diagnóstico del técnico'}</span></footer>
    {loginMode && <AccountDialog initialMode={loginMode} onClose={() => setLoginMode(null)} onLogin={handleLogin} />}
  </div>
}