import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronDown, CircleDollarSign, Clock3, Coffee, CreditCard, Download, Ellipsis, FileText, Heart, Leaf, Menu, Plus, Search, ShieldCheck, Sparkles, Target, TrendingDown, TrendingUp, Wallet, X } from 'lucide-react'
import { useFinance } from '../context/FinanceContext'
import { CategoryChart, IncomeExpenseChart, WeeklyChart } from '../components/Charts'
import { AnalyticsDashboard } from './AnalyticsDashboard'
import { SettingsPage } from './SettingsPage'
import { apiError, reportApi } from '../api/client'
import { BudgetForm, TransactionForm } from '../components/TransactionForm'
import { TransactionTable } from '../components/TransactionTable'
import { Button, CategoryIcon, EmptyState, IconButton, Logo, Modal, PageHeader, Panel, SelectField, SummaryCard, money } from '../components/UI'
import { KawaiiMascot } from '../components/KawaiiMascot'

const expenseTotal = rows => rows.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0)
const incomeTotal = rows => rows.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0)
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const budgetStatusLabels = { 'within-budget': 'Within budget', 'approaching-limit': 'Approaching limit', 'almost-exceeded': 'Almost exceeded', exceeded: 'Budget exceeded' }
const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`
function downloadCsv(filename, rows) {
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0)
}

function DashboardPreview() {
  return <div className="preview-window">
    <div className="preview-sidebar"><div className="preview-logo"><span /> spendwise</div><div className="preview-nav preview-selected"><span>◫</span> Overview</div><div className="preview-nav"><span>↔</span> Transactions</div><div className="preview-nav"><span>◷</span> Budgets</div><div className="preview-nav"><span>⌁</span> Analytics</div><div className="preview-user">Demo preview</div></div>
    <div className="preview-main"><div className="preview-greeting">Your financial overview <span>✳</span><small>Illustrative preview · example figures only.</small></div>
      <div className="preview-cards"><div><small>Total balance</small><strong>₹45,250</strong><i>↗ &nbsp;12.8%</i></div><div><small>Total income</small><strong>₹65,000</strong><i>↗ &nbsp;8.2%</i></div><div><small>Total expenses</small><strong>₹19,750</strong></div></div>
      <div className="preview-graph"><div><b>Income vs expenses</b><small>Last 6 months</small></div><div className="preview-bars">{[42, 63, 53, 78, 64, 87, 72, 92, 63, 76, 57, 84].map((height, index) => <i key={index} style={{ height: `${height}%`, opacity: index % 2 ? .4 : 1 }} />)}</div><div className="preview-xaxis"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div>
    </div>
  </div>
}

export function Landing() {
  const navigate = useNavigate()
  return <div className="landing">
    <header className="landing-nav"><Logo /><nav><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link to="/login">Sign in</Link></nav><Button size="small" onClick={() => navigate('/register')}>Get started <ArrowRight size={15} /></Button></header>
    <main><section className="hero"><div className="hero-copy"><span className="hero-kicker"><span /> YOUR MONEY, IN BALANCE</span><h1>Take control of<br />your <span>money.</span></h1><p>A calmer way to manage your money. Track spending, build better habits, and make room for what matters most.</p><div className="hero-actions"><Button size="large" onClick={() => navigate('/dashboard')}>Get started for free <ArrowRight size={16} /></Button><Link to="/dashboard" className="text-button">Explore dashboard <span>↗</span></Link></div><div className="hero-proof"><span className="mascot-track"><KawaiiMascot character="frog" animation="walk" size={42} /></span><span><strong>A little more peace of mind</strong><small>Made for real life, not spreadsheets.</small></span></div></div>
      <div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="leaf-deco leaf-one">✳</div><div className="leaf-deco leaf-two">✳</div><DashboardPreview /><div className="float-note float-saving"><div className="float-icon"><TrendingUp size={17} /></div><div><small>Example savings</small><strong>₹8,400</strong></div><span>↑ 12%</span></div><div className="float-note float-spending"><span className="float-ring">✓</span><div><small>Demo budget status</small><strong>Looking good!</strong></div></div></div></section>
      <section className="trust-row"><span>LESS MONEY STRESS, MORE</span><span>✳ &nbsp;confidence</span><span>✳ &nbsp;clarity</span><span>✳ &nbsp;room to grow</span><span>✳ &nbsp;peace of mind</span></section>
      <section className="features-section" id="features"><div className="section-intro"><span className="eyebrow">MONEY, MADE MEANINGFUL</span><h2>A little more clarity.<br />A lot more <span>possibility.</span></h2><p>Everything you need to feel good about your finances, thoughtfully gathered in one place.</p></div><div className="feature-grid">
        <article className="feature-card"><div className="feature-icon feature-green"><CreditCard size={21} /></div><h3>Know where it goes</h3><p>Illustrative sample categories show how transactions can be organized.</p><div className="feature-sample"><span className="feature-dot dot-green" /> Groceries <strong>₹2,250</strong><span className="feature-dot dot-orange" /> Shopping <strong>₹1,400</strong></div></article>
        <article className="feature-card"><div className="feature-icon feature-orange"><Target size={21} /></div><h3>Budget without the guilt</h3><p>Set gentle guardrails around the things you care about. Adjust whenever life does.</p><div className="feature-budget"><span>Example monthly budget <strong>68% spent</strong></span><i><b /></i><small>₹19,750 of ₹30,000</small></div></article>
        <article className="feature-card"><div className="feature-icon feature-yellow"><BarChart3 size={21} /></div><h3>Find your own rhythm</h3><p>Turn the numbers into little insights that make your next step feel obvious.</p><div className="feature-mini-chart">{[30, 48, 37, 64, 51, 78, 58, 84, 66, 94].map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div></article>
      </div></section>
      <section className="how-section" id="how-it-works"><div className="how-intro"><span className="eyebrow">THREE EASY STEPS</span><h2>Small steps.<br />A <span>steadier</span> you.</h2><p>You don't need to have it all figured out. Start where you are, and let SpendWise help with the rest.</p><Button variant="secondary" onClick={() => navigate('/dashboard')}>Take a look inside <ArrowRight size={15} /></Button></div><div className="steps">{[['01', 'Bring it all together', 'Keep track of your income and spending in one simple, organized place.'], ['02', 'See the whole picture', 'Notice patterns, check in on your budgets, and understand what’s changing.'], ['03', 'Make your next move', 'Set a goal, start a habit, or just enjoy knowing you’re on track.']].map(([number, title, description]) => <div className="step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div><ArrowRight size={18} /></div>)}</div></section>
      <section className="cta-section"><span className="cta-sun">✳</span><span className="eyebrow">A FRESH START, ANY DAY</span><h2>Your money story is<br />yours to <span>write.</span></h2><p>Get a clearer picture of today and a little more confidence about tomorrow.</p><Button size="large" onClick={() => navigate('/dashboard')}>Let’s get started <ArrowRight size={16} /></Button></section></main>
    <footer className="landing-footer"><Logo /><p>A little more in balance, every day.</p><div><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link to="/dashboard">Dashboard</Link><Link to="/settings">Settings</Link></div><span>© 2026 SpendWise. Made for real life.</span></footer>
  </div>
}

export function Dashboard() {
  const { transactions, budgets, profile, dashboard } = useFinance()
  const expenses = dashboard?.monthlyExpenses ?? expenseTotal(transactions)
  const income = dashboard?.monthlyIncome ?? incomeTotal(transactions)
  const budgetTotal = budgets.reduce((sum, item) => sum + Number(item.limit), 0)
  const currentMonthTransactions = dashboard?.recentTransactions?.slice(0, 5).map(item => ({ ...item, date: new Date(item.date).toISOString().slice(0, 10), payment: item.paymentMethod })) || transactions.slice(0, 5)
  const monthData = dashboard?.monthlyExpenseSummary || []
  const previousMonth = monthData.at(-2)
  const currentMonth = monthData.at(-1)
  const savingsGrowing = Boolean(previousMonth && currentMonth && currentMonth.income - currentMonth.expenses > previousMonth.income - previousMonth.expenses)
  const weekData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (date.getDay() + 6) % 7 + index)
    return { day: date.toLocaleDateString('en', { weekday: 'short' }), amount: transactions.filter(item => item.type === 'expense' && new Date(`${item.date}T12:00:00`).toDateString() === date.toDateString()).reduce((sum, item) => sum + Number(item.amount), 0) }
  })
  return <>
    <div className="welcome-strip"><div><span className="mascot-dialogue-wrap"><KawaiiMascot character="frog" animation="wave" size={42} className="dashboard-mascot" /><span className="mascot-dialogue">Little steps add up!</span></span><div><strong>You’re doing great, {profile.name.split(' ')[0]}.</strong><span>You've spent {Math.round(expenses / Math.max(dashboard?.monthlyBudget ?? budgetTotal, 1) * 100)}% of your monthly budget. Keep it up!</span></div></div><Link to="/budgets">See your budgets <ArrowRight size={14} /></Link></div>
    <div className="summary-grid"><SummaryCard label="Total balance" value={money(dashboard?.remainingBalance ?? income - expenses, false, profile.currency)} icon={Wallet} tone="sage" change="" mascot={savingsGrowing ? 'sprout' : undefined} mascotAnimation="grow" /><SummaryCard label="Total income" value={money(income, false, profile.currency)} icon={ArrowDownLeft} tone="blue" change="This month" /><SummaryCard label="Total expenses" value={money(expenses, false, profile.currency)} icon={ArrowUpRight} tone="orange" change="This month" /><SummaryCard label="Monthly budget" value={money(dashboard?.monthlyBudget ?? budgetTotal, false, profile.currency)} icon={Target} tone="yellow" change="" note={`${money(Math.max((dashboard?.monthlyBudget ?? budgetTotal) - expenses, 0), false, profile.currency)} left`} /></div>
    <div className="dashboard-grid"><Panel title="Income vs. expenses" subtitle="Your monthly money flow" action={<Link className="panel-link" to="/analytics">View analytics <ArrowRight size={14} /></Link>} className="panel-large"><IncomeExpenseChart data={monthData} /></Panel><Panel title="Spending by category" subtitle="Where your money goes"><CategoryChart transactions={transactions.filter(item => item.type === 'expense' && new Date(`${item.date}T12:00:00`).getMonth() === new Date().getMonth() && new Date(`${item.date}T12:00:00`).getFullYear() === new Date().getFullYear())} height={198} /></Panel></div>
    <div className="dashboard-grid dashboard-grid-bottom"><Panel title="Weekly spending" subtitle="Your day-by-day rhythm" action={<span className="chart-period"><CalendarDays size={13} /> This week <ChevronDown size={13} /></span>}><WeeklyChart data={weekData} height={210} /></Panel><Panel title="A good thing to know" className="insight-panel"><div className="insight-content"><span className="insight-icon"><Sparkles size={18} /></span><span className="eyebrow">YOUR LITTLE INSIGHT</span><h3>{dashboard?.monthlyExpenses ? 'Your month is taking shape.' : 'Start with your first transaction.'}</h3><p>{money(expenses, false, profile.currency)} in expenses recorded this month.</p><Link to="/analytics">See your insights <ArrowRight size={14} /></Link></div><div className="insight-decoration">✳</div></Panel></div>
    <Panel title="Recent transactions" subtitle="The latest from your money" action={<Link to="/transactions" className="panel-link">View all <ArrowRight size={14} /></Link>} className="recent-panel"><TransactionTable rows={currentMonthTransactions} pageSize={5} /></Panel>
  </>
}

export function Transactions() {
  const { transactions, profile, notify } = useFinance()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [category, setCategory] = useState('All categories')
  const [type, setType] = useState('All types')
  const [period, setPeriod] = useState('This month')
  const [showForm, setShowForm] = useState(false)
  const [incomeQuery, setIncomeQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState('All sources')
  const [incomePeriod, setIncomePeriod] = useState('This month')
  const [showIncomeForm, setShowIncomeForm] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportType, setExportType] = useState('all')
  const [exportPeriod, setExportPeriod] = useState('all')
  const [exportStart, setExportStart] = useState('')
  const [exportEnd, setExportEnd] = useState('')
  const [exportBusy, setExportBusy] = useState(false)
  const [exportError, setExportError] = useState('')
  const incomes = transactions.filter(item => item.type === 'income')
  const sources = ['All sources', ...new Set(incomes.map(item => item.payment))]
  const incomeRows = useMemo(() => incomes.filter(item => {
    const text = `${item.title} ${item.payment} ${item.description}`.toLowerCase()
    const date = new Date(`${item.date}T12:00:00`)
    const now = new Date()
    const matchesPeriod = incomePeriod === 'All time' || (incomePeriod === 'This month' ? date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() : date >= new Date(now.getTime() - 30 * 86400000))
    return text.includes(incomeQuery.toLowerCase()) && (sourceFilter === 'All sources' || item.payment === sourceFilter) && matchesPeriod
  }), [incomes, incomeQuery, sourceFilter, incomePeriod])
  const categories = ['All categories', ...new Set(transactions.map(item => item.category))]
  const rows = useMemo(() => transactions.filter(item => {
    const text = `${item.title} ${item.category} ${item.payment} ${item.description}`.toLowerCase()
    const date = new Date(`${item.date}T12:00:00`)
    const now = new Date()
    const matchesPeriod = period === 'All time' || (period === 'This month' ? date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() : date >= new Date(now.getTime() - 30 * 86400000))
    return text.includes(query.toLowerCase()) && (category === 'All categories' || item.category === category) && (type === 'All types' || item.type === type.toLowerCase()) && matchesPeriod
  }), [transactions, query, category, type, period])
  const exportTransactions = async event => {
    event.preventDefault()
    if (exportBusy) return
    if (exportPeriod === 'custom' && (!exportStart || !exportEnd || exportEnd < exportStart)) { setExportError('Choose a valid start and end date.'); return }
    const now = new Date()
    const params = { type: exportType, currency: profile.currency }
    if (exportPeriod === 'all') params.period = 'all'
    if (exportPeriod === 'month') Object.assign(params, { period: 'monthly', month: now.getMonth() + 1, year: now.getFullYear() })
    if (exportPeriod === 'year') Object.assign(params, { period: 'yearly', year: now.getFullYear() })
    if (exportPeriod === 'custom') Object.assign(params, { startDate: exportStart, endDate: exportEnd })
    setExportBusy(true); setExportError('')
    try {
      const response = await reportApi.csv(params)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(response.data)
      link.download = `spendwise-${exportType}-${exportPeriod === 'month' ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}` : exportPeriod === 'year' ? now.getFullYear() : 'transactions'}.csv`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 0)
      setExportOpen(false)
      notify('CSV report downloaded')
    } catch (failure) { setExportError(failure.response?.data?.message || 'Could not create the CSV report.') }
    finally { setExportBusy(false) }
  }
  return <>
    <PageHeader eyebrow="YOUR MONEY, IN MOTION" title="Transactions" description="Every little detail, all in one place." action={<div className="transactions-actions"><Button variant="secondary" onClick={() => setShowIncomeForm(true)}><Plus size={16} /> Add income</Button><Button onClick={() => setShowForm(true)}><Plus size={16} /> Add transaction</Button></div>} />
    <div className="transactions-stats"><div><span>All transactions</span><strong>{transactions.length}</strong></div><div><span>Money in</span><strong className="stat-positive">{money(incomeTotal(transactions))}</strong></div><div><span>Money out</span><strong>{money(expenseTotal(transactions))}</strong></div><div className="transactions-export"><Button variant="secondary" size="small" onClick={() => setExportOpen(true)}><Download size={15} /> Export</Button></div></div>
    <Panel title="All transactions" subtitle={`${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'} found`} className="transaction-panel"><div className="filter-toolbar">
      <label className="table-search"><Search size={16} /><input placeholder="Search transactions..." value={query} onChange={event => setQuery(event.target.value)} /></label>
      <SelectField aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)} options={categories} />
      <SelectField aria-label="Filter by type" value={type} onChange={event => setType(event.target.value)} options={['All types', 'Income', 'Expense']} />
      <SelectField aria-label="Filter by date" value={period} onChange={event => setPeriod(event.target.value)} options={['This month', 'Last 30 days', 'All time']} />
    </div><TransactionTable rows={rows} showActions pageSize={8} /></Panel>
    <Panel title="Income" subtitle={`${incomeRows.length} ${incomeRows.length === 1 ? 'income record' : 'income records'} found`} className="transaction-panel income-panel"><div className="filter-toolbar">
      <label className="table-search"><Search size={16} /><input placeholder="Search income..." value={incomeQuery} onChange={event => setIncomeQuery(event.target.value)} /></label>
      <SelectField aria-label="Filter by income source" value={sourceFilter} onChange={event => setSourceFilter(event.target.value)} options={sources} />
      <SelectField aria-label="Filter income by date" value={incomePeriod} onChange={event => setIncomePeriod(event.target.value)} options={['This month', 'Last 30 days', 'All time']} />
    </div><TransactionTable rows={incomeRows} showActions pageSize={8} incomeMode emptyTitle="No income found" emptyText="Add income or adjust your search and filters." /></Panel>
    {showForm && <TransactionForm onClose={() => setShowForm(false)} />}
    {showIncomeForm && <TransactionForm initialType="income" onClose={() => setShowIncomeForm(false)} />}
    {exportOpen && <Modal title="Export transactions" subtitle="Choose which records and dates to include." onClose={() => { if (!exportBusy) setExportOpen(false) }}><form className="form-stack" onSubmit={exportTransactions}><SelectField label="What to export" value={exportType} onChange={event => setExportType(event.target.value)} options={[{ value: 'all', label: 'All transactions' }, { value: 'expense', label: 'Expenses only' }, { value: 'income', label: 'Income only' }, { value: 'categories', label: 'Category-wise expense summary' }]} /><SelectField label="Date range" value={exportPeriod} onChange={event => setExportPeriod(event.target.value)} options={[{ value: 'all', label: 'All time' }, { value: 'month', label: 'This month' }, { value: 'year', label: 'This year' }, { value: 'custom', label: 'Custom date range' }]} />{exportPeriod === 'custom' && <div className="form-grid"><label className="field"><span>From</span><input required type="date" value={exportStart} onChange={event => setExportStart(event.target.value)} /></label><label className="field"><span>To</span><input required type="date" value={exportEnd} onChange={event => setExportEnd(event.target.value)} /></label></div>}{exportError && <p className="form-error" role="alert">{exportError}</p>}<div className="modal-actions"><Button type="button" variant="secondary" disabled={exportBusy} onClick={() => setExportOpen(false)}>Cancel</Button><Button type="submit" disabled={exportBusy}>{exportBusy ? 'Preparing...' : 'Download CSV'}</Button></div></form></Modal>}
  </>
}

export function Budgets() {
  const { budgets, budgetSummary, transactions, notify, profile, deleteBudget, loadBudgets, error } = useFinance()
  const [form, setForm] = useState(null)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    let active = true
    setLoading(true)
    loadBudgets(month, year).catch(failure => { if (active) notify(apiError(failure), 'error') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loadBudgets, month, year, notify])
  const currentTransactions = transactions.filter(item => { const date = new Date(`${item.date}T12:00:00`); return date.getMonth() === month - 1 && date.getFullYear() === year })
  const totalSpent = expenseTotal(currentTransactions)
  const totalBudget = budgetSummary?.month === month && budgetSummary?.year === year ? budgetSummary.totalBudget : budgets.reduce((sum, item) => sum + Number(item.limit), 0)
  const overallUsage = budgetSummary?.month === month && budgetSummary?.year === year ? budgetSummary.overallUsage : totalBudget ? totalSpent / totalBudget * 100 : 0
  const getSpent = category => Number(budgets.find(item => item.category === category)?.spent ?? currentTransactions.filter(item => item.type === 'expense' && item.category === category).reduce((sum, item) => sum + Number(item.amount), 0))
  const remove = async item => { if (window.confirm(`Delete your ${item.category} budget?`)) { try { await deleteBudget(item.id); notify(`${item.category} budget deleted`) } catch (failure) { notify(apiError(failure), 'error') } } }
  return <>
    <PageHeader eyebrow="A LITTLE STRUCTURE, A LOT OF FREEDOM" title="Your budgets" description="Flexible plans for the things that matter to you." action={<div className="header-filters"><SelectField aria-label="Budget month" value={month} onChange={event => setMonth(Number(event.target.value))} options={monthNames.map((name, index) => ({ value: index + 1, label: name }))} /><SelectField aria-label="Budget year" value={year} onChange={event => setYear(Number(event.target.value))} options={Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index)} /><Button onClick={() => setForm({ mode: 'create' })}><Plus size={16} /> Create budget</Button></div>} />
    {loading && <p className="budget-loading" role="status">Loading budget details…</p>}
    <section className="budget-overview"><div className="budget-overview-copy"><span className="eyebrow">YOUR MONTHLY PLAN</span><h2>Room to spend.<br /><span>Space to save.</span></h2><p>You've spent {Math.round(overallUsage)}% of your monthly budget. Keep going at your own pace.</p><div className="budget-remaining"><span>Remaining budget</span><strong>{money(budgetSummary?.remainingBudget ?? totalBudget - totalSpent, false, profile.currency)}</strong><KawaiiMascot character="turtle" animation={overallUsage >= 70 ? 'wave' : 'walk'} size={44} className="budget-mascot" /></div></div><div className="budget-overview-visual"><div className="budget-progress-ring" style={{ '--progress': `${Math.min(overallUsage, 100)}%` }}><div><strong>{Math.round(overallUsage)}%</strong><span>of monthly plan</span></div></div><div className="budget-overview-numbers"><div><span>Total monthly budget</span><strong>{money(totalBudget, false, profile.currency)}</strong></div><div><span>Total amount spent</span><strong>{money(totalSpent, false, profile.currency)}</strong></div></div></div><span className="budget-deco budget-deco-one">✳</span><span className="budget-deco budget-deco-two">✳</span></section>
    <div className="budgets-section-title"><div><h2>Your categories</h2><p>Small check-ins can make a big difference.</p></div><span>{budgets.length} active budgets</span></div>
    <div className="budget-grid">{budgets.map(item => {
      const spent = getSpent(item.category)
      const percent = item.percentageUsed ?? (item.limit > 0 ? spent / item.limit * 100 : 0)
      const over = item.status === 'exceeded' || percent >= 100
      const warm = item.status === 'approaching-limit' || item.status === 'almost-exceeded' || percent >= 70
      const remaining = item.remaining ?? item.limit - spent
      return <article className="budget-card" key={item.id}><div className="budget-card-head"><CategoryIcon category={item.category} /><div className="budget-menu"><IconButton icon={Ellipsis} label={`Options for ${item.category}`} onClick={event => event.currentTarget.nextSibling.classList.toggle('menu-open')} /><div className="budget-menu-pop"><button onClick={() => setForm({ mode: 'edit', budget: item })}>Edit budget</button><button className="delete-option" onClick={() => remove(item)}>Delete budget</button></div></div></div><h3>{item.category}</h3><div className="budget-card-amount"><strong>{money(spent, false, profile.currency)}</strong><span>of {money(item.limit, false, profile.currency)}</span></div><div className={`budget-progress ${over ? 'progress-over' : warm ? 'progress-warm' : ''}`}><span style={{ width: `${Math.min(percent, 100)}%`, background: over ? 'var(--color-primary)' : warm ? 'var(--color-accent)' : item.color }} /></div><div className="budget-card-foot"><span className={`budget-status ${item.status}`}>{budgetStatusLabels[item.status] || 'Within budget'}</span><span>{remaining < 0 ? `${money(Math.abs(remaining), false, profile.currency)} over` : `${money(remaining, false, profile.currency)} left`}</span><strong className={over ? 'over-text' : ''}>{Math.round(percent)}%</strong></div></article>
    })}</div>
    {budgets.length === 0 && <EmptyState title="A fresh start" text="Create a budget for one of your spending categories." icon={Target} mascot="turtle" />}
    {form && <BudgetForm budget={form.budget} period={{ month, year }} onClose={() => setForm(null)} onSaved={period => { setMonth(period.month); setYear(period.year); setForm(null) }} />}
  </>
}

export function Analytics() {
  return <AnalyticsDashboard />
}

export function Settings() {
  return <SettingsPage />
}
