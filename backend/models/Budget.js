import mongoose from 'mongoose'

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  amount: { type: Number, required: true, min: 0.01 },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true, min: 2000, max: 2200 },
  notificationStatus: { type: String, enum: ['within-budget', 'approaching-limit', 'almost-exceeded', 'exceeded'], default: 'within-budget' },
}, { timestamps: true })
budgetSchema.index({ userId: 1, category: 1, month: 1, year: 1 }, { unique: true })

export default mongoose.model('Budget', budgetSchema)
