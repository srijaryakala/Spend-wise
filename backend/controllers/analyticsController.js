import { validationResult } from 'express-validator'
import Expense from '../models/Expense.js'
import Income from '../models/Income.js'
import Budget from '../models/Budget.js'

const monthBounds = (month, year) => ({ start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) })
const yearBounds = year => ({ start: new Date(Date.UTC(year, 0, 1)), end: new Date(Date.UTC(year + 1, 0, 1)) })
const totalOf = rows => rows[0]?.total || 0
const amountGroup = (Model, userId, start, end, key = null) => Model.aggregate([
  { $match: { userId, date: { $gte: start, $lt: end } } },
  { $group: { _id: key || null, total: { $sum: '$amount' } } },
])
const monthGroup = (Model, userId, start, end) => Model.aggregate([
  { $match: { userId, date: { $gte: start, $lt: end } } },
  { $group: { _id: { month: { $month: '$date' }, year: { $year: '$date' } }, total: { $sum: '$amount' } } },
])
const makeMonths = (year, incomeRows, expenseRows) => Array.from({ length: 12 }, (_, index) => {
  const month = index + 1
  const income = incomeRows.find(row => row._id.year === year && row._id.month === month)?.total || 0
  const expenses = expenseRows.find(row => row._id.year === year && row._id.month === month)?.total || 0
  return { month, label: new Date(Date.UTC(year, index, 1)).toLocaleString('en', { month: 'short', timeZone: 'UTC' }), income, expenses, savings: income - expenses }
})
const getPeriod = req => ({ month: Number(req.query.month) || new Date().getMonth() + 1, year: Number(req.query.year) || new Date().getFullYear() })
const getErrors = (req, res) => {
  const errors = validationResult(req)
  if (errors.isEmpty()) return false
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
  return true
}
const comparison = (current, previous) => ({ previous, change: current - previous, changePercent: previous ? Number(((current - previous) / previous * 100).toFixed(1)) : null })

export async function getAnalyticsOverview(req, res, next) {
  try {
    if (getErrors(req, res)) return
    const { month, year } = getPeriod(req)
    const { start, end } = monthBounds(month, year)
    const previousDate = new Date(Date.UTC(year, month - 2, 1))
    const previous = monthBounds(previousDate.getUTCMonth() + 1, previousDate.getUTCFullYear())
    const annual = yearBounds(year)
    const [incomeRows, expenseRows, previousIncomeRows, previousExpenseRows, yearExpenseRows, categories] = await Promise.all([
      amountGroup(Income, req.user._id, start, end), amountGroup(Expense, req.user._id, start, end),
      amountGroup(Income, req.user._id, previous.start, previous.end), amountGroup(Expense, req.user._id, previous.start, previous.end),
      monthGroup(Expense, req.user._id, annual.start, annual.end),
      Expense.aggregate([{ $match: { userId: req.user._id, date: { $gte: start, $lt: end } } }, { $group: { _id: '$category', total: { $sum: '$amount' } } }, { $sort: { total: -1 } }, { $limit: 1 }]),
    ])
    const totalIncome = totalOf(incomeRows), totalExpenses = totalOf(expenseRows)
    const activeMonths = yearExpenseRows.filter(row => row.total > 0).length
    const yearExpenseTotal = yearExpenseRows.reduce((sum, row) => sum + row.total, 0)
    const previousIncome = totalOf(previousIncomeRows), previousExpenses = totalOf(previousExpenseRows)
    const savings = totalIncome - totalExpenses, previousSavings = previousIncome - previousExpenses
    const previousSavingsRate = previousIncome ? (previousSavings / previousIncome) * 100 : 0
    const currentSavingsRate = totalIncome ? (savings / totalIncome) * 100 : 0
    res.json({ month, year, totalIncome, totalExpenses, netSavings: savings, savingsRate: Number(currentSavingsRate.toFixed(1)), averageMonthlyExpenses: activeMonths ? Number((yearExpenseTotal / activeMonths).toFixed(2)) : 0, highestSpendingCategory: categories[0] ? { category: categories[0]._id, amount: categories[0].total } : null, previous: { month: previousDate.getUTCMonth() + 1, year: previousDate.getUTCFullYear() }, comparisons: { income: comparison(totalIncome, previousIncome), expenses: comparison(totalExpenses, previousExpenses), savings: comparison(savings, previousSavings), savingsRate: comparison(currentSavingsRate, previousSavingsRate) } })
  } catch (error) { next(error) }
}

export async function getMonthlyAnalytics(req, res, next) {
  try {
    if (getErrors(req, res)) return
    const { month, year } = getPeriod(req)
    const { start, end } = monthBounds(month, year)
    const annual = yearBounds(year)
    const [incomeRows, expenseRows, dailyRows] = await Promise.all([
      monthGroup(Income, req.user._id, annual.start, annual.end),
      monthGroup(Expense, req.user._id, annual.start, annual.end),
      Expense.aggregate([{ $match: { userId: req.user._id, date: { $gte: start, $lt: end } } }, { $group: { _id: { $dayOfMonth: '$date' }, total: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]),
    ])
    const comparisonRows = makeMonths(year, incomeRows, expenseRows)
    const selected = comparisonRows[month - 1]
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const dailyExpenses = Array.from({ length: daysInMonth }, (_, index) => ({ day: index + 1, amount: dailyRows.find(row => row._id === index + 1)?.total || 0 }))
    res.json({ month, year, ...selected, comparison: comparisonRows, dailyExpenses })
  } catch (error) { next(error) }
}

export async function getYearlyAnalytics(req, res, next) {
  try {
    if (getErrors(req, res)) return
    const year = Number(req.query.year) || new Date().getFullYear()
    const { start, end } = yearBounds(year)
    const [incomeRows, expenseRows] = await Promise.all([monthGroup(Income, req.user._id, start, end), monthGroup(Expense, req.user._id, start, end)])
    const monthlyBreakdown = makeMonths(year, incomeRows, expenseRows)
    const totalYearlyIncome = monthlyBreakdown.reduce((sum, row) => sum + row.income, 0)
    const totalYearlyExpenses = monthlyBreakdown.reduce((sum, row) => sum + row.expenses, 0)
    const active = monthlyBreakdown.filter(row => row.income || row.expenses)
    const highestSpendingMonth = active.length ? active.reduce((max, row) => row.expenses > max.expenses ? row : max) : null
    const lowestSpendingMonth = active.length ? active.reduce((min, row) => row.expenses < min.expenses ? row : min) : null
    res.json({ year, totalYearlyIncome, totalYearlyExpenses, totalYearlySavings: totalYearlyIncome - totalYearlyExpenses, monthlyBreakdown, highestSpendingMonth, lowestSpendingMonth })
  } catch (error) { next(error) }
}

export async function getCategoryAnalytics(req, res, next) {
  try {
    if (getErrors(req, res)) return
    const { month, year } = getPeriod(req)
    const { start, end } = monthBounds(month, year)
    const [categories, budgets] = await Promise.all([
      Expense.aggregate([{ $match: { userId: req.user._id, date: { $gte: start, $lt: end } } }, { $group: { _id: '$category', amount: { $sum: '$amount' } } }, { $sort: { amount: -1 } }]),
      Budget.find({ userId: req.user._id, month, year }).select('category amount').lean(),
    ])
    const totalExpenses = categories.reduce((sum, row) => sum + row.amount, 0)
    const budgetByCategory = new Map(budgets.map(item => [item.category, item.amount]))
    const categoryAmounts = new Map(categories.map(row => [row._id, row.amount]))
    const names = new Set([...categoryAmounts.keys(), ...budgetByCategory.keys()])
    const data = [...names].map(category => {
      const amount = categoryAmounts.get(category) || 0
      const budgetAmount = budgetByCategory.get(category) || 0
      return { category, amount, percentage: totalExpenses ? Number((amount / totalExpenses * 100).toFixed(1)) : 0, budgetAmount, budgetUsedPercent: budgetAmount ? Number((amount / budgetAmount * 100).toFixed(1)) : null, budgetStatus: !budgetAmount ? null : amount >= budgetAmount ? 'exceeded' : amount / budgetAmount >= 0.9 ? 'almost-exceeded' : amount / budgetAmount >= 0.7 ? 'approaching-limit' : 'within-budget' }
    }).sort((a, b) => b.amount - a.amount)
    res.json({ month, year, totalExpenses, categories: data, highestSpendingCategory: totalExpenses ? data[0] || null : null })
  } catch (error) { next(error) }
}

export async function getSpendingTrends(req, res, next) {
  try {
    if (getErrors(req, res)) return
    const endDate = req.query.endDate ? new Date(`${req.query.endDate}T23:59:59.999Z`) : new Date()
    const startDate = req.query.startDate ? new Date(`${req.query.startDate}T00:00:00.000Z`) : new Date(endDate.getTime() - 89 * 86400000)
    if (startDate > endDate) return res.status(400).json({ message: 'Start date must be on or before end date.' })
    if (endDate.getTime() - startDate.getTime() > 5 * 366 * 86400000) return res.status(400).json({ message: 'Trend ranges cannot exceed five years.' })
    const match = { userId: req.user._id, date: { $gte: startDate, $lte: endDate } }
    const groupBy = unit => ({ $dateTrunc: { date: '$date', unit, ...(unit === 'week' ? { startOfWeek: 'monday' } : {}) } })
    const grouped = unit => Promise.all([Expense, Income].map(Model => Model.aggregate([{ $match: match }, { $group: { _id: groupBy(unit), total: { $sum: '$amount' } } }, { $sort: { _id: 1 } }])))
    const [daily, weekly, monthly] = await Promise.all([grouped('day'), grouped('week'), grouped('month')])
    const merge = ([expenseRows, incomeRows]) => {
      const rows = new Map()
      for (const [type, records] of [['expenses', expenseRows], ['income', incomeRows]]) for (const record of records) {
        const key = record._id.toISOString().slice(0, 10)
        rows.set(key, { date: key, expenses: rows.get(key)?.expenses || 0, income: rows.get(key)?.income || 0, [type]: record.total })
      }
      return [...rows.values()].map(row => ({ ...row, savings: row.income - row.expenses }))
    }
    res.json({ startDate: startDate.toISOString().slice(0, 10), endDate: endDate.toISOString().slice(0, 10), daily: merge(daily), weekly: merge(weekly), monthly: merge(monthly) })
  } catch (error) { next(error) }
}
