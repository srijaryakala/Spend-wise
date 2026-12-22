import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  preferences: {
    currency: { type: String, enum: ['INR', 'USD', 'EUR', 'GBP'], default: 'INR' },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
    notifications: {
      budget: { type: Boolean, default: true },
      transactions: { type: Boolean, default: true },
      monthlySummary: { type: Boolean, default: true },
    },
  },
}, { timestamps: true })

export default mongoose.model('User', userSchema)
