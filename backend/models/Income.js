import mongoose from 'mongoose'

const incomeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  source: { type: String, required: true, trim: true, maxlength: 60 },
  date: { type: Date, required: true },
  description: { type: String, trim: true, default: '', maxlength: 500 },
}, { timestamps: true })
incomeSchema.index({ userId: 1, date: -1 })

export default mongoose.model('Income', incomeSchema)
