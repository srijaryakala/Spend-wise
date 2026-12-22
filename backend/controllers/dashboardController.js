import Expense from '../models/Expense.js'
import Income from '../models/Income.js'
import Budget from '../models/Budget.js'

export async function getDashboard(req, res, next) {
  try {
    const userId = req.user._id
    const now = new Date()
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
    const [totalIncomeAgg, totalExpenseAgg, monthIncomeAgg, monthExpenseAgg, monthlyBudget, expenses, incomes, categoryAgg] = await Promise.all([
      Income.aggregate([{ $match: { userId } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { userId } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Income.aggregate([{ $match: { userId, date: { $gte: startMonth, $lt: nextMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { userId, date: { $gte: startMonth, $lt: nextMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Budget.aggregate([{ $match: { userId, month: now.getMonth() + 1, year: now.getFullYear() } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.find({ userId, date: { $gte: sixMonthsAgo } }).sort({ date: -1 }),
      Income.find({ userId, date: { $gte: sixMonthsAgo } }).sort({ date: -1 }),
      Expense.aggregate([{ $match: { userId, date: { $gte: startMonth, $lt: nextMonth } } }, { $group: { _id: '$category', total: { $sum: '$amount' } } }, { $sort: { total: -1 } }]),
    ])
    const totalIncome = totalIncomeAgg[0]?.total || 0
    const totalExpenses = totalExpenseAgg[0]?.total || 0
    const monthIncome = monthIncomeAgg[0]?.total || 0
    const monthExpenses = monthExpenseAgg[0]?.total || 0
    const monthlyExpenseSummary = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const matches = item => { const value = new Date(item.date); return value.getMonth() === date.getMonth() && value.getFullYear() === date.getFullYear() }
      return { month: date.toLocaleString('en', { month: 'short' }), income: incomes.filter(matches).reduce((sum, item) => sum + item.amount, 0), expenses: expenses.filter(matches).reduce((sum, item) => sum + item.amount, 0) }
    })
    const recentTransactions = [
      ...expenses.map(item => ({ id: item._id, title: item.title, amount: item.amount, category: item.category, date: item.date, paymentMethod: item.paymentMethod, description: item.description, type: 'expense' })),
      ...incomes.map(item => ({ id: item._id, title: item.title, amount: item.amount, category: item.source, date: item.date, paymentMethod: item.source, description: item.description, type: 'income' })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10)
    res.json({ totalIncome, totalExpenses, remainingBalance: totalIncome - totalExpenses, monthlyBudget: monthlyBudget[0]?.total || 0, monthlyIncome: monthIncome, monthlyExpenses: monthExpenses, recentTransactions, monthlyExpenseSummary, categoryExpenseSummary: categoryAgg.map(row => ({ category: row._id, amount: row.total })) })
  } catch (error) { next(error) }
}
