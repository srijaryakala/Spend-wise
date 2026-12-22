import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Download, FileText, Sparkles, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { analyticsApi, reportApi } from '../api/client'
import { useFinance } from '../context/FinanceContext'
import { AnalyticsCategoryChart, DailyExpenseChart, IncomeExpenseChart, SavingsTrendChart } from '../components/Charts'
import { Button, EmptyState, PageHeader, Panel, SelectField, SummaryCard, money } from '../components/UI'
import { KawaiiMascot } from '../components/KawaiiMascot'

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`
function downloadCsv(filename, rows) {
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0)
}

export function AnalyticsDashboard() {
  const { transactions, profile, notify } = useFinance()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [rangeDays, setRangeDays] = useState(90)
  const [trendInterval, setTrendInterval] = useState('weekly')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - (rangeDays - 1) * 86400000)
    const params = { month, year }
    Promise.all([
      analyticsApi.overview(params), analyticsApi.monthly(params), analyticsApi.yearly({ year }), analyticsApi.categories(params),
      analyticsApi.trends({ startDate: startDate.toISOString().slice(0, 10), endDate: endDate.toISOString().slice(0, 10) }),
    ]).then(([overview, monthly, yearly, categories, trends]) => { if (active) setData({ overview, monthly, yearly, categories, trends }) })
      .catch(failure => { if (active) setError(failure.response?.data?.message || 'Could not load analytics right now.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [month, year, rangeDays])
  const periodTransactions = transactions.filter(item => item.date.startsWith(`${year}-${String(month).padStart(2, '0')}`))
  const changeText = value => value?.changePercent === null || value?.changePercent === undefined ? 'No prior month' : `${value.changePercent >= 0 ? '+' : '−'}${Math.abs(value.changePercent)}%`
  const changeNote = (value, label, reverse = false) => {
    if (value?.changePercent === null || value?.changePercent === undefined) return 'No previous month data'
    const increasing = value.change > 0
    const direction = reverse ? (increasing ? 'went up' : 'went down') : (increasing ? 'increased' : 'decreased')
    return `${label} ${direction} vs. last month`
  }
  const insights = []
  if (data?.overview.totalIncome || data?.overview.totalExpenses) {
    const highest = data.categories.highestSpendingCategory
    if (highest) insights.push(`Your highest spending category this month is ${highest.category}.`)
    const expenseChange = data.overview.comparisons.expenses
    if (expenseChange.changePercent !== null && expenseChange.change !== 0) insights.push(`Your expenses ${expenseChange.change > 0 ? 'increased' : 'decreased'} ${Math.abs(expenseChange.changePercent)}% compared with the previous month.`)
    const savingsChange = data.overview.comparisons.savings
    if (savingsChange.change > 0) insights.push('Your savings increased compared with the previous month.')
    else if (savingsChange.change < 0) insights.push('Your savings decreased compared with the previous month.')
    const budgetRows = data.categories.categories.filter(row => row.budgetAmount > 0)
    const exceeded = budgetRows.find(row => row.budgetStatus === 'exceeded')
    if (exceeded) insights.push(`You exceeded your ${exceeded.category} budget.`)
    else if (budgetRows.length && budgetRows.every(row => row.budgetStatus !== 'exceeded')) insights.push('Your spending stayed within the set category budgets.')
  }
  const exportMonthly = () => {
    if (!data) return
    downloadCsv(`spendwise-month-${year}-${String(month).padStart(2, '0')}.csv`, [['Month', 'Income', 'Expenses', 'Net savings'], [months[month - 1], data.monthly.income, data.monthly.expenses, data.monthly.savings], [], ['Category', 'Amount', 'Percent', 'Budget', 'Budget used %'], ...data.categories.categories.map(row => [row.category, row.amount, row.percentage, row.budgetAmount, row.budgetUsedPercent ?? ''])])
  }
  const exportYearly = () => {
    if (!data) return
    downloadCsv(`spendwise-year-${year}.csv`, [['Year', year], ['Total income', data.yearly.totalYearlyIncome], ['Total expenses', data.yearly.totalYearlyExpenses], ['Net savings', data.yearly.totalYearlySavings], [], ['Month', 'Income', 'Expenses', 'Savings'], ...data.yearly.monthlyBreakdown.map(row => [row.label, row.income, row.expenses, row.savings])])
  }
  const exportTransactions = () => downloadCsv(`spendwise-transactions-${year}-${String(month).padStart(2, '0')}.csv`, [['Title', 'Type', 'Category or source', 'Date', 'Amount'], ...periodTransactions.map(row => [row.title, row.type, row.type === 'income' ? row.payment : row.category, row.date, row.amount])])
  const exportPdf = async period => {
    setPdfBusy(true); setError('')
    try {
      const response = await reportApi.pdf({ period, month, year, currency: profile.currency })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(response.data)
      link.download = `spendwise-${period}-${year}${period === 'yearly' ? '' : `-${String(month).padStart(2, '0')}`}.pdf`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 0)
      notify('PDF report downloaded')
    } catch (failure) { setError(failure.response?.data?.message || 'Could not create the PDF report.') }
    finally { setPdfBusy(false) }
  }
  const trendRows = data?.trends?.[trendInterval] || []
  const incomeChange = data?.overview.comparisons.income
  const expensesChange = data?.overview.comparisons.expenses
  const savingsChange = data?.overview.comparisons.savings
  return <>
    <PageHeader eyebrow="THE BIGGER PICTURE" title="Your financial story" description="Patterns, progress, and a little perspective." action={<div className="header-filters"><SelectField aria-label="Filter by month" value={month} onChange={event => setMonth(Number(event.target.value))} options={months.map((name, index) => ({ value: index + 1, label: name }))} /><SelectField aria-label="Filter by year" value={year} onChange={event => setYear(Number(event.target.value))} options={Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index)} /></div>} />
    <div className="analytics-export"><Button variant="secondary" size="small" disabled={!data || loading} onClick={exportMonthly}><Download size={14} /> Monthly CSV</Button><Button variant="secondary" size="small" disabled={!data || loading} onClick={exportYearly}><Download size={14} /> Yearly CSV</Button><Button variant="secondary" size="small" disabled={loading} onClick={exportTransactions}><FileText size={14} /> Transactions CSV</Button><Button variant="secondary" size="small" disabled={loading || pdfBusy} onClick={() => exportPdf('monthly')}>Monthly PDF</Button><Button variant="secondary" size="small" disabled={loading || pdfBusy} onClick={() => exportPdf('yearly')}>Yearly PDF</Button><Button variant="secondary" size="small" disabled={loading || pdfBusy} onClick={() => exportPdf('summary')}>Income/expense PDF</Button><Button variant="secondary" size="small" disabled={loading || pdfBusy} onClick={() => exportPdf('budget')}>Budget PDF</Button></div>
    {loading && <div className="analytics-loading" role="status"><KawaiiMascot character="sprout" animation="idle" size={36} />Loading your financial insights...</div>}
    {error && <EmptyState title="Analytics unavailable" text={error} icon={CircleDollarSign} />}
    {!loading && data && <>
      <div className="analytics-summary"><SummaryCard label="Total income" value={money(data.overview.totalIncome, false, profile.currency)} icon={TrendingUp} tone="blue" change={changeText(incomeChange)} note={changeNote(incomeChange, 'income')} /><SummaryCard label="Total expenses" value={money(data.overview.totalExpenses, false, profile.currency)} icon={TrendingDown} tone="orange" change={changeText(expensesChange)} note={changeNote(expensesChange, 'expenses', true)} /><SummaryCard label="Net savings" value={money(data.overview.netSavings, false, profile.currency)} icon={Wallet} tone="sage" change={changeText(savingsChange)} note={changeNote(savingsChange, 'savings')} /><SummaryCard label="Savings rate" value={`${data.overview.savingsRate}%`} icon={CircleDollarSign} tone="yellow" change={changeText(data.overview.comparisons.savingsRate)} note="vs. previous month" /></div>
      <div className="analytics-grid"><Panel title={`${months[month - 1]} overview`} subtitle="Income, expenses, and savings by month" className="panel-large"><IncomeExpenseChart data={data.monthly.comparison.map(row => ({ ...row, month: row.label }))} height={280} /></Panel><Panel title="Category breakdown" subtitle={`${months[month - 1]} ${year}`}><AnalyticsCategoryChart data={data.categories.categories} height={235} /></Panel></div>
      <div className="analytics-grid"><Panel title="Daily expense trend" subtitle={`${months[month - 1]} ${year}`} className="panel-large"><DailyExpenseChart data={data.monthly.dailyExpenses} height={245} /></Panel><Panel title="Monthly summary" subtitle="Selected period"><div className="monthly-summary"><div className="summary-row"><span className="summary-row-icon income-row"><ArrowDownLeft size={16} /></span><div><strong>Total income</strong><small>Money that came in</small></div><b className="amount-income">{money(data.monthly.income, false, profile.currency)}</b></div><div className="summary-row"><span className="summary-row-icon expense-row"><ArrowUpRight size={16} /></span><div><strong>Total expenses</strong><small>Money that went out</small></div><b>{money(data.monthly.expenses, false, profile.currency)}</b></div><div className="summary-row summary-net"><span className="summary-row-icon net-row"><Wallet size={16} /></span><div><strong>Net savings</strong><small>Income minus expenses</small></div><b className={data.monthly.savings >= 0 ? 'amount-income' : ''}>{money(data.monthly.savings, false, profile.currency)}</b></div><div className="summary-note-box"><Sparkles size={15} /> Average monthly expenses this year: <strong>{money(data.overview.averageMonthlyExpenses, false, profile.currency)}</strong></div></div></Panel></div>
      <div className="analytics-grid"><Panel title={`${year} financial report`} subtitle="Month-by-month totals" className="panel-large"><IncomeExpenseChart data={data.yearly.monthlyBreakdown.map(row => ({ ...row, month: row.label }))} height={255} /></Panel><Panel title="Yearly totals" subtitle="All recorded activity"><div className="monthly-summary"><div className="summary-row"><span className="summary-row-icon income-row"><ArrowDownLeft size={16} /></span><div><strong>Yearly income</strong><small>{year}</small></div><b className="amount-income">{money(data.yearly.totalYearlyIncome, false, profile.currency)}</b></div><div className="summary-row"><span className="summary-row-icon expense-row"><ArrowUpRight size={16} /></span><div><strong>Yearly expenses</strong><small>{year}</small></div><b>{money(data.yearly.totalYearlyExpenses, false, profile.currency)}</b></div><div className="summary-row summary-net"><span className="summary-row-icon net-row"><Wallet size={16} /></span><div><strong>Yearly savings</strong><small>Income minus expenses</small></div><b>{money(data.yearly.totalYearlySavings, false, profile.currency)}</b></div><p className="analytics-extremes">Highest spend: {data.yearly.highestSpendingMonth ? `${data.yearly.highestSpendingMonth.label} · ${money(data.yearly.highestSpendingMonth.expenses, false, profile.currency)}` : 'No expense records'}<br />Lowest spend: {data.yearly.lowestSpendingMonth ? `${data.yearly.lowestSpendingMonth.label} · ${money(data.yearly.lowestSpendingMonth.expenses, false, profile.currency)}` : 'No expense records'}</p></div></Panel></div>
      <Panel title="Spending trends" subtitle={`Last ${rangeDays} days`} action={<div className="analytics-controls"><SelectField aria-label="Trend date range" value={rangeDays} onChange={event => setRangeDays(Number(event.target.value))} options={[{ value: 30, label: 'Last 30 days' }, { value: 90, label: 'Last 90 days' }, { value: 365, label: 'Last year' }]} /><SelectField aria-label="Trend interval" value={trendInterval} onChange={event => setTrendInterval(event.target.value)} options={[{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} /></div>}><SavingsTrendChart data={trendRows} height={270} /></Panel>
      <Panel title="Financial insights" subtitle="Based on your recorded income, expenses, and budgets"><div className="analytics-insights">{insights.length ? insights.map((insight, index) => <div className="analytics-insight" key={`${index}-${insight}`}><span><Sparkles size={15} /></span><p>{insight}</p></div>) : <EmptyState title="More data will bring more insight" text="Record income or expenses for this period to see useful patterns here." icon={Sparkles} mascot="sprout" />}</div></Panel>
    </>}
  </>
}
