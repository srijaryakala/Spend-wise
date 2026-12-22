import { validationResult } from 'express-validator'
import Income from '../models/Income.js'
import { createUserNotification } from '../services/notificationService.js'

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function listIncome(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const page = Number(req.query.page) || 1
    const limit = Number(req.query.limit) || 20
    const filter = { userId: req.user._id }
    if (req.query.source) filter.source = req.query.source
    if (req.query.search) filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' }
    if (req.query.startDate || req.query.endDate) {
      filter.date = {}
      if (req.query.startDate) filter.date.$gte = new Date(`${req.query.startDate}T00:00:00.000Z`)
      if (req.query.endDate) filter.date.$lte = new Date(`${req.query.endDate}T23:59:59.999Z`)
    }
    const [total, records] = await Promise.all([
      Income.countDocuments(filter),
      Income.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    ])
    res.json({ data: records, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
  } catch (error) { next(error) }
}

export async function createIncome(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const record = await Income.create({ ...req.body, userId: req.user._id })
    await createUserNotification(req.user._id, { type: 'income-added', title: 'Income added', message: `${record.title} was added to your income.` })
    res.status(201).json(record)
  } catch (error) { next(error) }
}

export async function getIncome(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const record = await Income.findOne({ _id: req.params.id, userId: req.user._id })
    if (!record) return res.status(404).json({ message: 'Income record not found.' })
    res.json(record)
  } catch (error) { next(error) }
}

export async function updateIncome(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const data = { ...req.body }
    delete data.userId
    const record = await Income.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, data, { new: true, runValidators: true })
    if (!record) return res.status(404).json({ message: 'Income record not found.' })
    res.json(record)
  } catch (error) { next(error) }
}

export async function deleteIncome(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const record = await Income.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!record) return res.status(404).json({ message: 'Income record not found.' })
    res.json({ message: 'Income deleted.' })
  } catch (error) { next(error) }
}
