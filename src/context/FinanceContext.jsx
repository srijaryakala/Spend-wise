import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { apiError, authApi, budgetApi, dashboardApi, expenseApi, incomeApi, notificationApi } from '../api/client'
import { brandColors } from '../data/categoryColors'

const FinanceContext = createContext(null)
const idOf = value => value?._id || value?.id
const formatDate = value => new Date(value).toISOString().slice(0, 10)
const expenseView = item => ({ id: idOf(item), title: item.title, amount: Number(item.amount), category: item.category, date: formatDate(item.date), payment: item.paymentMethod || 'Other', type: 'expense', description: item.description || '' })
const incomeView = item => ({ id: idOf(item), title: item.title, amount: Number(item.amount), category: 'Income', date: formatDate(item.date), payment: item.source || 'Other', type: 'income', description: item.description || '' })
const budgetView = item => ({ id: idOf(item), category: item.category, limit: Number(item.amount), spent: Number(item.amountSpent || 0), remaining: Number(item.remaining ?? item.amount), percentageUsed: Number(item.percentageUsed || 0), status: item.status || 'within-budget', month: item.month, year: item.year, color: brandColors.accent })
const normalizePreferences = value => ({
  currency: value?.currency || 'INR',
  theme: value?.theme || 'light',
  notifications: {
    budget: value?.notifications?.budget ?? value?.budgetAlerts ?? true,
    transactions: value?.notifications?.transactions ?? value?.transactionAlerts ?? true,
    monthlySummary: value?.notifications?.monthlySummary ?? value?.monthlySummaryAlerts ?? true,
  },
})
const storedPreferences = () => { try { return normalizePreferences(JSON.parse(localStorage.getItem('spendwise-preferences')) || {}) } catch { return normalizePreferences() } }

export function FinanceProvider({ children }) {
  const [user, setUser] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [budgets, setBudgets] = useState([])
  const [budgetSummary, setBudgetSummary] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [preferences, setPreferences] = useState(storedPreferences)
  const budgetPeriodRef = useRef({ month: new Date().getMonth() + 1, year: new Date().getFullYear() })
  const budgetStatusRef = useRef(null)
  const profile = { name: user?.name || '', email: user?.email || '', currency: preferences.currency || 'INR', theme: preferences.theme || 'light', budgetAlerts: preferences.notifications.budget, transactionAlerts: preferences.notifications.transactions, monthlySummaryAlerts: preferences.notifications.monthlySummary }
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => { document.documentElement.dataset.theme = profile.theme === 'system' ? media.matches ? 'dark' : 'light' : profile.theme }
    applyTheme()
    media.addEventListener?.('change', applyTheme)
    return () => media.removeEventListener?.('change', applyTheme)
  }, [profile.theme])
  const notify = useCallback((message, kind = 'success') => {
    const id = Date.now()
    setToast({ message, kind, id })
    window.setTimeout(() => setToast(current => current?.id === id ? null : current), 3000)
  }, [])

  const loadBudgets = useCallback(async (month, year) => {
    try {
      const result = await budgetApi.list({ month, year })
      setError('')
      budgetPeriodRef.current = { month: Number(month), year: Number(year) }
      setBudgets(result.data.map(budgetView))
      setBudgetSummary(result.summary)
      budgetStatusRef.current = new Map(result.data.map(item => [idOf(item), item.status]))
      return result
    } catch (failure) {
      setError(apiError(failure))
      throw failure
    }
  }, [])

  const refresh = useCallback(async () => {
    setError('')
    try {
      const { month, year } = budgetPeriodRef.current
      const [expenses, incomes, budgetResult, summary, notificationResult] = await Promise.all([expenseApi.listAll(), incomeApi.listAll(), budgetApi.list({ month, year }), dashboardApi.get(), notificationApi.list()])
      setTransactions([...expenses.map(expenseView), ...incomes.map(incomeView)].sort((a, b) => b.date.localeCompare(a.date)))
      const nextStatuses = new Map(budgetResult.data.map(item => [idOf(item), item.status]))
      if (budgetStatusRef.current) budgetResult.data.forEach(item => {
        if (item.status === 'exceeded' && budgetStatusRef.current.get(idOf(item)) !== 'exceeded') notify(`${item.category} spending has exceeded its budget.`)
      })
      budgetStatusRef.current = nextStatuses
      setBudgets(budgetResult.data.map(budgetView))
      setBudgetSummary(budgetResult.summary)
      setDashboard(summary)
      setNotifications(notificationResult.data)
      setUnreadNotificationCount(notificationResult.unreadCount)
    } catch (failure) {
      if (failure.response?.status === 401) setUser(null)
      else setError(apiError(failure))
      throw failure
    }
  }, [notify])

  useEffect(() => {
    let active = true
    localStorage.removeItem('spendwise-token')
    localStorage.removeItem('spendwise-profile')
    const initialize = async () => {
      try {
        const result = await authApi.me()
        if (!active) return
        setUser(result.user)
        if (result.user.preferences) setPreferences(normalizePreferences(result.user.preferences))
        await refresh()
      } catch (failure) {
        if (active && failure.response?.status !== 401) setError(apiError(failure))
        if (active) setUser(null)
      } finally { if (active) setLoading(false) }
    }
    initialize()
    return () => { active = false }
  }, [refresh])

  const authenticate = async (mode, data) => {
    const result = await authApi[mode](data)
    setUser(result.user)
    if (result.user.preferences) setPreferences(normalizePreferences(result.user.preferences))
    await refresh()
    return result.user
  }
  const logout = useCallback(async () => {
    try { await authApi.logout() } catch (failure) {
      setError(apiError(failure))
      notify('Could not reach the server to sign out. Please try again.', 'error')
      return false
    }
    setUser(null); setTransactions([]); setBudgets([]); setDashboard(null); setNotifications([]); setUnreadNotificationCount(0); setError('')
    localStorage.removeItem('spendwise-token')
    localStorage.removeItem('spendwise-profile')
    return true
  }, [notify])
  const addTransaction = async item => {
    const data = item.type === 'income' ? await incomeApi.create({ title: item.title, amount: item.amount, source: item.payment || 'Other', date: item.date, description: item.description }) : await expenseApi.create({ title: item.title, amount: item.amount, category: item.category, paymentMethod: item.payment, date: item.date, description: item.description })
    setTransactions(items => [item.type === 'income' ? incomeView(data) : expenseView(data), ...items]); await refresh()
  }
  const updateTransaction = async item => {
    const data = item.type === 'income' ? await incomeApi.update(item.id, { title: item.title, amount: item.amount, source: item.payment || item.category, date: item.date, description: item.description }) : await expenseApi.update(item.id, { title: item.title, amount: item.amount, category: item.category, paymentMethod: item.payment, date: item.date, description: item.description })
    const updated = item.type === 'income' ? incomeView(data) : expenseView(data)
    setTransactions(items => items.map(row => row.id === item.id ? updated : row)); await refresh()
  }
  const deleteTransaction = async id => {
    const item = transactions.find(row => row.id === id)
    if (item?.type === 'income') await incomeApi.remove(id); else await expenseApi.remove(id)
    setTransactions(items => items.filter(row => row.id !== id)); await refresh()
  }
  const saveBudget = async (item, oldId) => {
    const month = Number(item.month || new Date().getMonth() + 1), year = Number(item.year || new Date().getFullYear())
    const data = { category: item.category, amount: Number(item.limit), month, year }
    const result = oldId ? await budgetApi.update(oldId, data) : await budgetApi.create(data)
    await loadBudgets(month, year)
    return result
  }
  const deleteBudget = async id => { await budgetApi.remove(id); await loadBudgets(budgetPeriodRef.current.month, budgetPeriodRef.current.year) }
  const setProfile = async next => {
    const value = typeof next === 'function' ? next(profile) : next
    const prefs = normalizePreferences({ currency: value.currency, theme: value.theme, notifications: { budget: value.budgetAlerts, transactions: value.transactionAlerts, monthlySummary: value.monthlySummaryAlerts } })
    const result = await authApi.updateProfile({ name: value.name, email: value.email, preferences: prefs })
    setUser(result.user)
    setPreferences(prefs)
    localStorage.setItem('spendwise-preferences', JSON.stringify(prefs))
    await refreshNotifications()
  }
  const changePassword = async data => {
    const result = await authApi.changePassword(data)
    await refreshNotifications()
    return result
  }
  const deleteAccount = async data => {
    await authApi.deleteAccount(data)
    setUser(null); setTransactions([]); setBudgets([]); setDashboard(null); setNotifications([]); setUnreadNotificationCount(0); setError('')
    localStorage.removeItem('spendwise-token')
    localStorage.removeItem('spendwise-profile')
    localStorage.removeItem('spendwise-preferences')
  }
  const refreshNotifications = async () => {
    const result = await notificationApi.list()
    setNotifications(result.data)
    setUnreadNotificationCount(result.unreadCount)
    return result
  }
  const markNotificationRead = async id => {
    await notificationApi.markRead(id)
    setNotifications(items => items.map(item => item._id === id ? { ...item, isRead: true } : item))
    setUnreadNotificationCount(count => Math.max(0, count - (notifications.find(item => item._id === id && !item.isRead) ? 1 : 0)))
  }
  const markAllNotificationsRead = async () => {
    await notificationApi.markAllRead()
    setNotifications(items => items.map(item => ({ ...item, isRead: true })))
    setUnreadNotificationCount(0)
  }
  const deleteNotification = async id => {
    await notificationApi.remove(id)
    const wasUnread = notifications.find(item => item._id === id && !item.isRead)
    setNotifications(items => items.filter(item => item._id !== id))
    if (wasUnread) setUnreadNotificationCount(count => Math.max(0, count - 1))
  }
  const value = useMemo(() => ({ transactions, setTransactions, budgets, setBudgets, budgetSummary, loadBudgets, profile, setProfile, toast, notify, loading, error, dashboard, notifications, unreadNotificationCount, refreshNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, changePassword, deleteAccount, user, isAuthenticated: Boolean(user), authenticate, logout, refresh, addTransaction, updateTransaction, deleteTransaction, saveBudget, deleteBudget }), [transactions, budgets, budgetSummary, loadBudgets, profile, toast, notify, loading, error, dashboard, notifications, unreadNotificationCount, user, logout, refresh])
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

export const useFinance = () => {
  const context = useContext(FinanceContext)
  if (!context) throw new Error('useFinance must be used within FinanceProvider')
  return context
}
