import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { validationResult } from 'express-validator'
import User from '../models/User.js'
import Expense from '../models/Expense.js'
import Income from '../models/Income.js'
import Budget from '../models/Budget.js'
import Notification from '../models/Notification.js'
import { createUserNotification } from '../services/notificationService.js'

const tokenFor = user => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
const publicUser = user => ({ id: user._id, name: user.name, email: user.email, createdAt: user.createdAt, preferences: user.preferences })
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 })
const authenticateResponse = (res, user, status = 200) => {
  res.cookie('spendwise_token', tokenFor(user), cookieOptions())
  return res.status(status).json({ user: publicUser(user) })
}

export async function register(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const { name, email, password } = req.body
    if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' })
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) })
    authenticateResponse(res, user, 201)
  } catch (error) { next(error) }
}

export async function login(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password')
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: 'Email or password is incorrect.' })
    authenticateResponse(res, user)
  } catch (error) { next(error) }
}

export function profile(req, res) { res.json({ user: publicUser(req.user) }) }

export function logout(req, res) {
  res.clearCookie('spendwise_token', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/' })
  res.json({ message: 'Signed out.' })
}

export async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const email = req.body.email.toLowerCase()
    const existing = await User.exists({ email, _id: { $ne: req.user._id } })
    if (existing) return res.status(409).json({ message: 'An account with this email already exists.' })
    req.user.name = req.body.name
    req.user.email = email
    if (req.body.preferences) {
      const next = req.body.preferences
      if (next.currency) req.user.preferences.currency = next.currency
      if (next.theme) req.user.preferences.theme = next.theme
      if (next.notifications) for (const key of ['budget', 'transactions', 'monthlySummary']) {
        if (typeof next.notifications[key] === 'boolean') req.user.preferences.notifications[key] = next.notifications[key]
      }
    }
    await req.user.save()
    await createUserNotification(req.user._id, { type: 'account-update', title: 'Account settings updated', message: 'Your SpendWise profile or preferences were updated.' })
    res.json({ user: publicUser(req.user) })
  } catch (error) { next(error) }
}

export async function changePassword(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const user = await User.findById(req.user._id).select('+password')
    if (!user || !(await bcrypt.compare(req.body.currentPassword, user.password))) return res.status(400).json({ message: 'Current password is incorrect.' })
    user.password = await bcrypt.hash(req.body.newPassword, 12)
    await user.save()
    await createUserNotification(user._id, { type: 'account-update', title: 'Password changed', message: 'Your SpendWise account password was changed.' })
    res.json({ message: 'Password changed successfully.' })
  } catch (error) { next(error) }
}

export async function deleteAccount(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
    const user = await User.findById(req.user._id).select('+password')
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(400).json({ message: 'Password is incorrect.' })
    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        await Expense.deleteMany({ userId: user._id }, { session })
        await Income.deleteMany({ userId: user._id }, { session })
        await Budget.deleteMany({ userId: user._id }, { session })
        await Notification.deleteMany({ userId: user._id }, { session })
        await User.deleteOne({ _id: user._id }, { session })
      })
    } finally { await session.endSession() }
    logout(req, res)
  } catch (error) { next(error) }
}
