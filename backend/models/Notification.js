import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  type: { type: String, required: true, enum: ['budget-approaching', 'budget-exceeded', 'expense-added', 'income-added', 'monthly-summary', 'account-update'] },
  isRead: { type: Boolean, default: false },
  budgetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Budget' },
  budgetStatus: { type: String, enum: ['within-budget', 'approaching-limit', 'almost-exceeded', 'exceeded'] },
  dedupeKey: { type: String },
}, { timestamps: { createdAt: true, updatedAt: false } })

notificationSchema.index({ userId: 1, budgetId: 1 }, { unique: true, partialFilterExpression: { budgetId: { $type: 'objectId' } } })
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } })
notificationSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.model('Notification', notificationSchema)
