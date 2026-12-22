import Budget from '../models/Budget.js'
import Expense from '../models/Expense.js'
import Income from '../models/Income.js'
import Notification from '../models/Notification.js'
import User from '../models/User.js'

export async function createUserNotification(userId, details) {
  try {
    const user = await User.findById(userId).select('preferences.notifications')
    if (!user) return null
    if (details.type === 'expense-added' || details.type === 'income-added') {
      if (user.preferences?.notifications?.transactions === false) return null
    }
    if (details.type.startsWith('budget-') && user.preferences?.notifications?.budget === false) return null
    return await Notification.create({ userId, ...details })
  } catch (error) {
    console.error('Could not save a SpendWise notification:', error.message)
    return null
  }
}

const statusFor = ratio => ratio >= 1 ? 'exceeded' : ratio >= 0.9 ? 'almost-exceeded' : ratio >= 0.7 ? 'approaching-limit' : 'within-budget'

export async function syncBudgetNotification(userId, expense) {
  try {
    const date = new Date(expense.date)
    const month = date.getUTCMonth() + 1
    const year = date.getUTCFullYear()
    const budget = await Budget.findOne({ userId, category: expense.category, month, year })
    if (!budget) return
    const start = new Date(Date.UTC(year, month - 1, 1))
    const end = new Date(Date.UTC(year, month, 1))
    const sum = await Expense.aggregate([{ $match: { userId, category: expense.category, date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
    const spent = sum[0]?.total || 0
    const budgetStatus = statusFor(spent / budget.amount)
    if (budget.notificationStatus === budgetStatus) return
    budget.notificationStatus = budgetStatus
    await budget.save()
    const existing = await Notification.findOne({ userId, budgetId: budget._id })
    if (budgetStatus === 'within-budget') {
      if (existing) await Notification.deleteOne({ _id: existing._id })
      return
    }
    const owner = await User.findById(userId).select('preferences.notifications.budget')
    if (owner?.preferences?.notifications?.budget === false) {
      if (existing) await Notification.deleteOne({ _id: existing._id })
      return
    }
    const type = budgetStatus === 'exceeded' ? 'budget-exceeded' : 'budget-approaching'
    const title = budgetStatus === 'exceeded' ? `${budget.category} budget exceeded` : `${budget.category} budget approaching its limit`
    const difference = Math.abs(budget.amount - spent)
    const message = budgetStatus === 'exceeded' ? `You are ${difference.toFixed(2)} over your ${budget.category} budget.` : `${budget.category} spending has reached ${Math.round(spent / budget.amount * 100)}% of its budget.`
    if (existing) await Notification.findByIdAndUpdate(existing._id, { title, message, type, budgetStatus, isRead: false, createdAt: new Date() })
    else await Notification.create({ userId, budgetId: budget._id, title, message, type, budgetStatus })
  } catch (error) {
    console.error('Could not update a budget notification:', error.message)
  }
}

export async function ensureMonthlySummary(user) {
  if (user.preferences?.notifications?.monthlySummary === false) return
  const current = new Date()
  const previous = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 1, 1))
  const year = previous.getUTCFullYear()
  const month = previous.getUTCMonth() + 1
  const dedupeKey = `monthly-summary-${year}-${month}`
  if (await Notification.exists({ userId: user._id, dedupeKey })) return
  const start = new Date(Date.UTC(year, month - 1, 1))
  const end = new Date(Date.UTC(year, month, 1))
  const [expenses, incomes] = await Promise.all([
    Expense.aggregate([{ $match: { userId: user._id, date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Income.aggregate([{ $match: { userId: user._id, date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ])
  const expenseTotal = expenses[0]?.total || 0
  const incomeTotal = incomes[0]?.total || 0
  if (!expenseTotal && !incomeTotal) return
  try {
    await Notification.create({ userId: user._id, dedupeKey, type: 'monthly-summary', title: `${previous.toLocaleString('en', { month: 'long', timeZone: 'UTC' })} money summary`, message: `You recorded ${incomeTotal.toFixed(2)} in income and ${expenseTotal.toFixed(2)} in expenses. Net savings: ${(incomeTotal - expenseTotal).toFixed(2)}.` })
  } catch (error) {
    if (error.code !== 11000) throw error
  }
}
