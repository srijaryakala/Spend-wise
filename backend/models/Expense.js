import mongoose from 'mongoose'

const expenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  date: { type: Date, required: true },
  paymentMethod: { type: String, trim: true, default: 'Other', maxlength: 60 },
  description: { type: String, trim: true, default: '', maxlength: 500 },
}, { timestamps: true })
expenseSchema.index({ userId: 1, date: -1 })
expenseSchema.index({ userId: 1, category: 1, date: -1 })

export default mongoose.model('Expense', expenseSchema)
