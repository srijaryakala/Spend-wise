import { validationResult } from 'express-validator'
import Expense from '../models/Expense.js'
import { createUserNotification, syncBudgetNotification } from '../services/notificationService.js'

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function listExpenses(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const page = Number(req.query.page) || 1
    const limit = Number(req.query.limit) || 20
    const filter = { userId: req.user._id }
    if (req.query.category) filter.category = req.query.category
    if (req.query.search) filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' }
    if (req.query.startDate || req.query.endDate) {
      filter.date = {}
      if (req.query.startDate) filter.date.$gte = new Date(`${req.query.startDate}T00:00:00.000Z`)
      if (req.query.endDate) filter.date.$lte = new Date(`${req.query.endDate}T23:59:59.999Z`)
    }
    const [total, expenses] = await Promise.all([
      Expense.countDocuments(filter),
      Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    ])
    res.json({ data: expenses, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
  } catch (error) { next(error) }
}

export async function createExpense(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const expense = await Expense.create({ ...req.body, userId: req.user._id })
    await Promise.all([
      createUserNotification(req.user._id, { type: 'expense-added', title: 'Expense added', message: `${expense.title} was added to your expenses.` }),
      syncBudgetNotification(req.user._id, expense),
    ])
    res.status(201).json(expense)
  } catch (error) { next(error) }
}

export async function getExpense(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id })
    if (!expense) return res.status(404).json({ message: 'Expense not found.' })
    res.json(expense)
  } catch (error) { next(error) }
}

export async function updateExpense(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const data = { ...req.body }
    delete data.userId
    const previousExpense = await Expense.findOne({ _id: req.params.id, userId: req.user._id })
    if (!previousExpense) return res.status(404).json({ message: 'Expense not found.' })
    const expense = await Expense.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, data, { new: true, runValidators: true })
    const oldKey = `${previousExpense.category}-${new Date(previousExpense.date).toISOString().slice(0, 7)}`
    const newKey = `${expense.category}-${new Date(expense.date).toISOString().slice(0, 7)}`
    if (oldKey === newKey) await syncBudgetNotification(req.user._id, expense)
    else await Promise.all([syncBudgetNotification(req.user._id, previousExpense), syncBudgetNotification(req.user._id, expense)])
    res.json(expense)
  } catch (error) { next(error) }
}

export async function deleteExpense(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!expense) return res.status(404).json({ message: 'Expense not found.' })
    await syncBudgetNotification(req.user._id, expense)
    res.json({ message: 'Expense deleted.' })
  } catch (error) { next(error) }
}
