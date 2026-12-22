import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { Activity, Bell, CheckCheck, ChevronDown, CreditCard, LayoutDashboard, LogOut, Menu, Search, Settings as SettingsIcon, Trash2, UserRound, Wallet, X } from 'lucide-react'
import { Button, Logo, Toast, IconButton, money } from './components/UI'
import { KawaiiMascot } from './components/KawaiiMascot'
import { apiError } from './api/client'
import { useFinance } from './context/FinanceContext'
import { Analytics, Budgets, Dashboard, Landing, Settings, Transactions } from './pages/Pages'

const links = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', path: '/transactions', icon: CreditCard },
  { label: 'Budgets', path: '/budgets', icon: Wallet },
  { label: 'Analytics', path: '/analytics', icon: Activity },
]

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [openPopover, setOpenPopover] = useState(null)
  const notificationRef = useRef(null)
  const profileRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { profile, logout, error, transactions, notifications, unreadNotificationCount, refreshNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, notify } = useFinance()
  useEffect(() => {
    const closeOutside = event => {
      if (!notificationRef.current?.contains(event.target) && !profileRef.current?.contains(event.target)) setOpenPopover(null)
    }
    const closeOnEscape = event => { if (event.key === 'Escape') setOpenPopover(null) }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])
  const signOut = async () => { setOpenPopover(null); if (await logout()) navigate('/login', { replace: true }) }
  const toggleNotifications = () => {
    if (openPopover === 'notifications') { setOpenPopover(null); return }
    setOpenPopover('notifications')
    refreshNotifications().catch(failure => notify(apiError(failure), 'error'))
  }
  const openNotification = async item => {
    setOpenPopover(null)
    try {
      if (!item.isRead) await markNotificationRead(item._id)
      if (item.type.startsWith('budget-')) navigate('/budgets')
    } catch (failure) { notify(apiError(failure), 'error') }
  }
  const removeNotification = async (event, item) => {
    event.stopPropagation()
    try { await deleteNotification(item._id) } catch (failure) { notify(apiError(failure), 'error') }
  }
  const firstName = profile.name?.trim().split(/\s+/)[0]
  const titles = { '/dashboard': firstName ? `Good morning, ${firstName}` : 'Your financial overview', '/transactions': 'Your transactions', '/budgets': 'A budget that feels good', '/analytics': 'Your money, in perspective', '/settings': 'Your preferences' }
  const title = titles[location.pathname] || 'SpendWise'
  const doSearch = event => {
    event.preventDefault()
    if (search.trim()) navigate(`/transactions?q=${encodeURIComponent(search.trim())}`)
    else navigate('/transactions')
    setSidebarOpen(false)
  }
  return <div className="app-shell">
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Logo /><IconButton icon={X} label="Close menu" className="mobile-close" onClick={() => setSidebarOpen(false)} /></div>
      <div className="nav-section-label">MENU</div>
      <nav className="side-nav">{links.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Transactions' && <span className="nav-count">{transactions.length}</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip"><span><span className="tip-spark">✳</span> A little money tip</span><p>Small, consistent savings add up to something wonderful.</p><Link to="/analytics">Explore your insights <span>↗</span></Link></div>
        <NavLink to="/settings" className={({ isActive }) => `nav-link settings-link ${isActive ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}><SettingsIcon size={18} strokeWidth={1.8} /><span>Settings</span></NavLink>
        <button className="profile-mini" onClick={logout} title="Sign out"><div className="avatar">{profile.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</div><div className="profile-copy"><strong>{profile.name}</strong><span>Sign out</span></div><ChevronDown size={16} className="profile-chevron" /></button>
      </div>
    </aside>
    <main className="main-shell">
      <header className="topbar"><div className="topbar-title"><button className="mobile-menu" aria-label="Open menu" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button><div><h2>{title}</h2><p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div></div>
        <div className="topbar-actions"><form className="global-search" onSubmit={doSearch}><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search anything..." aria-label="Search transactions" /><kbd>⌘ K</kbd></form>
          <div className="topbar-popover-wrap" ref={notificationRef}><button className={`notification-button ${openPopover === 'notifications' ? 'popover-active' : ''}`} aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`} aria-expanded={openPopover === 'notifications'} aria-haspopup="menu" onClick={toggleNotifications}><Bell size={18} />{unreadNotificationCount > 0 && <span className="notification-badge">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>}</button>
            {openPopover === 'notifications' && <section className="topbar-popover notification-popover" aria-label="Notifications"><div className="popover-heading"><strong>Notifications</strong>{unreadNotificationCount > 0 && <button className="mark-all-read" onClick={() => markAllNotificationsRead().catch(failure => notify(apiError(failure), 'error'))}><CheckCheck size={13} /> Mark all read</button>}</div>{notifications.length ? <div className="popover-items">{notifications.map(item => <div key={item._id} className={`popover-notice ${item.isRead ? '' : 'notice-unread'} notice-${item.type}`}><button className="notice-copy" onClick={() => openNotification(item)}><span className="notice-mark" /><span><strong>{item.title}</strong><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></span></button><button className="notice-delete" aria-label={`Delete notification: ${item.title}`} onClick={event => removeNotification(event, item)}><Trash2 size={14} /></button></div>)}</div> : <p className="popover-empty"><KawaiiMascot character="money" size={40} className="notification-empty-mascot" />You’re all caught up. No notifications right now.</p>}</section>}
          </div>
          <div className="topbar-popover-wrap" ref={profileRef}><button className={`top-avatar ${openPopover === 'profile' ? 'popover-active' : ''}`} title="Account options" aria-label="Account options" aria-expanded={openPopover === 'profile'} aria-haspopup="true" onClick={() => setOpenPopover(value => value === 'profile' ? null : 'profile')}>{profile.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</button>
            {openPopover === 'profile' && <section className="topbar-popover profile-popover" aria-label="Account options"><div className="popover-user"><span className="popover-user-icon"><UserRound size={16} /></span><div><strong>{profile.name}</strong><small>{profile.email}</small></div></div><Link to="/settings" className="popover-action" onClick={() => setOpenPopover(null)}><SettingsIcon size={16} /> Profile and settings</Link><button className="popover-action popover-signout" onClick={signOut}><LogOut size={16} /> Sign out</button></section>}
          </div>
        </div>
      </header>
      <div className="page-content">{error && <p className="form-error" role="alert">{error}</p>}<Outlet /></div>
    </main>
    <Toast />
  </div>
}

export default function App() {
  const { isAuthenticated, loading } = useFinance()
  if (loading) return <div className="auth-page"><div className="auth-card auth-loading"><KawaiiMascot character="sprout" animation="idle" size={54} /><p>Loading your SpendWise account…</p></div></div>
  return <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
    <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" />} />
    <Route element={<AppLayout />}>
      <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" replace />} />
      <Route path="/transactions" element={isAuthenticated ? <Transactions /> : <Navigate to="/login" replace />} />
      <Route path="/budgets" element={isAuthenticated ? <Budgets /> : <Navigate to="/login" replace />} />
      <Route path="/analytics" element={isAuthenticated ? <Analytics /> : <Navigate to="/login" replace />} />
      <Route path="/settings" element={isAuthenticated ? <Settings /> : <Navigate to="/login" replace />} />
    </Route>
    <Route path="*" element={<Landing />} />
  </Routes>
}

function AuthPage({ mode }) {
  const { authenticate, notify } = useFinance()
  const navigate = useNavigate()
  const registering = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async event => {
    event.preventDefault(); setError(''); setBusy(true)
    if (registering && password !== confirmPassword) { setError('Passwords do not match.'); setBusy(false); return }
    try {
      await authenticate(registering ? 'register' : 'login', { ...(registering ? { name, confirmPassword } : {}), email, password })
      notify(registering ? 'Your account is ready' : 'Welcome back')
      navigate('/dashboard')
    } catch (failure) { setError(failure.response?.data?.message || 'Could not connect to SpendWise. Check that the backend is running.') }
    finally { setBusy(false) }
  }
  return <main className="auth-page"><section className="auth-card"><Link to="/" className="auth-brand"><Logo /></Link><KawaiiMascot character="frog" animation="wave" size={56} className="auth-mascot" /><span className="eyebrow">YOUR MONEY, IN BALANCE</span><h1>{registering ? 'Create your account' : 'Welcome back'}</h1><p>{registering ? 'Start building a clearer picture of your money.' : 'Sign in to see your financial picture.'}</p><form className="form-stack" onSubmit={submit}>
    {registering && <label className="field"><span>Full name</span><input required maxLength={80} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>}
    <label className="field"><span>Email address</span><input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
    <label className="field"><span>Password</span><input required type="password" minLength={registering ? 8 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>
    {registering && <label className="field"><span>Confirm password</span><input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>}
    {error && <p className="form-error" role="alert">{error}</p>}<Button type="submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</Button>
  </form><p className="auth-switch">{registering ? 'Already have an account?' : 'New to SpendWise?'} <Link to={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link></p></section></main>
}
