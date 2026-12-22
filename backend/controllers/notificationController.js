import { validationResult } from 'express-validator'
import Notification from '../models/Notification.js'
import { ensureMonthlySummary } from '../services/notificationService.js'

function invalid(req, res) {
  const errors = validationResult(req)
  if (errors.isEmpty()) return false
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() })
  return true
}

export async function listNotifications(req, res, next) {
  try {
    if (invalid(req, res)) return
    await ensureMonthlySummary(req.user)
    const limit = Math.min(Number(req.query.limit) || 50, 100)
    const [data, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ])
    res.json({ data, unreadCount })
  } catch (error) { next(error) }
}

export async function createNotification(req, res, next) {
  try {
    if (invalid(req, res)) return
    const notification = await Notification.create({ userId: req.user._id, title: req.body.title, message: req.body.message, type: req.body.type })
    res.status(201).json(notification)
  } catch (error) { next(error) }
}

export async function markNotificationRead(req, res, next) {
  try {
    if (invalid(req, res)) return
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { returnDocument: 'after', runValidators: true })
    if (!notification) return res.status(404).json({ message: 'Notification not found.' })
    res.json(notification)
  } catch (error) { next(error) }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } })
    res.json({ message: 'Notifications marked as read.' })
  } catch (error) { next(error) }
}

export async function deleteNotification(req, res, next) {
  try {
    if (invalid(req, res)) return
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!notification) return res.status(404).json({ message: 'Notification not found.' })
    res.json({ message: 'Notification deleted.' })
  } catch (error) { next(error) }
}
