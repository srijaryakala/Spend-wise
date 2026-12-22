import { validationResult } from 'express-validator'
import Budget from '../models/Budget.js'
import Expense from '../models/Expense.js'
import Notification from '../models/Notification.js'
import { syncBudgetNotification } from '../services/notificationService.js'

const currentPeriod = () => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}
const periodBounds = (month, year) => ({
  start: new Date(Date.UTC(year, month - 1, 1)),
  end: new Date(Date.UTC(year, month, 1)),
})
const statusFor = percentage => percentage < 70 ? 'within-budget' : percentage < 90 ? 'approaching-limit' : percentage < 100 ? 'almost-exceeded' : 'exceeded'

async function calculateBudgetSummary(userId, budgets, month, year) {
  const { start, end } = periodBounds(month, year)
  const [categoryTotals, overallTotals] = await Promise.all([
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ])
  const spentByCategory = new Map(categoryTotals.map(item => [item._id, item.spent]))
  const data = budgets.map(budget => {
    const amountSpent = spentByCategory.get(budget.category) || 0
    const percentageUsed = budget.amount > 0 ? Number((amountSpent / budget.amount * 100).toFixed(1)) : 0
    return { ...budget.toObject(), amountSpent, remaining: Number((budget.amount - amountSpent).toFixed(2)), percentageUsed, status: statusFor(percentageUsed) }
  })
  const totalBudget = budgets.reduce((sum, budget) => sum + budget.amount, 0)
  const totalAmountSpent = overallTotals[0]?.total || 0
  const overallUsage = totalBudget > 0 ? Number((totalAmountSpent / totalBudget * 100).toFixed(1)) : 0
  return { data, summary: { month, year, totalBudget, totalAmountSpent, remainingBudget: Number((totalBudget - totalAmountSpent).toFixed(2)), overallUsage, status: statusFor(overallUsage) } }
}

function validationError(req, res) {
  const errors = validationResult(req)
  if (errors.isEmpty()) return false
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
  return true
}

export async function listBudgets(req, res, next) {
  try {
    if (validationError(req, res)) return
    const current = currentPeriod()
    const month = Number(req.query.month) || current.month
    const year = Number(req.query.year) || current.year
    const budgets = await Budget.find({ userId: req.user._id, month, year }).sort({ category: 1 })
    res.json(await calculateBudgetSummary(req.user._id, budgets, month, year))
  } catch (error) { next(error) }
}

export async function getBudget(req, res, next) {
  try {
    if (validationError(req, res)) return
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id })
    if (!budget) return res.status(404).json({ message: 'Budget not found.' })
    const result = await calculateBudgetSummary(req.user._id, [budget], budget.month, budget.year)
    res.json(result.data[0])
  } catch (error) { next(error) }
}

export async function createBudget(req, res, next) {
  try {
    if (validationError(req, res)) return
    const budget = await Budget.create({ ...req.body, userId: req.user._id })
    await syncBudgetNotification(req.user._id, { category: budget.category, date: new Date(Date.UTC(budget.year, budget.month - 1, 15)) })
    const result = await calculateBudgetSummary(req.user._id, [budget], budget.month, budget.year)
    res.status(201).json(result.data[0])
  } catch (error) { next(error) }
}

export async function updateBudget(req, res, next) {
  try {
    if (validationError(req, res)) return
    const data = { ...req.body }
    delete data.userId
    const previous = await Budget.findOne({ _id: req.params.id, userId: req.user._id })
    if (!previous) return res.status(404).json({ message: 'Budget not found.' })
    const movedPeriod = previous.category !== data.category || previous.month !== Number(data.month) || previous.year !== Number(data.year)
    const update = movedPeriod ? { ...data, notificationStatus: 'within-budget' } : data
    const budget = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, update, { returnDocument: 'after', runValidators: true })
    if (!budget) return res.status(404).json({ message: 'Budget not found.' })
    if (movedPeriod) await Notification.deleteOne({ userId: req.user._id, budgetId: previous._id })
    await syncBudgetNotification(req.user._id, { category: budget.category, date: new Date(Date.UTC(budget.year, budget.month - 1, 15)) })
    const result = await calculateBudgetSummary(req.user._id, [budget], budget.month, budget.year)
    res.json(result.data[0])
  } catch (error) { next(error) }
}

export async function deleteBudget(req, res, next) {
  try {
    if (validationError(req, res)) return
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!budget) return res.status(404).json({ message: 'Budget not found.' })
    await Notification.deleteOne({ userId: req.user._id, budgetId: budget._id })
    res.json({ message: 'Budget deleted.' })
  } catch (error) { next(error) }
}
