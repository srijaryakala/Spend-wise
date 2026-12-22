import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import expenseRoutes from './routes/expenseRoutes.js'
import incomeRoutes from './routes/incomeRoutes.js'
import budgetRoutes from './routes/budgetRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import analyticsRoutes from './routes/analyticsRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import mongoose from 'mongoose'

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) })

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set in backend/.env')
  process.exit(1)
}
const app = express()
const isProduction = process.env.NODE_ENV === 'production'
if (isProduction && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production.')
  process.exit(1)
}
const configuredOrigins = process.env.CLIENT_ORIGIN?.split(',').map(origin => origin.trim()).filter(Boolean) || []
if (isProduction && (!configuredOrigins.length || configuredOrigins.some(origin => !origin.startsWith('https://')))) {
  console.error('CLIENT_ORIGIN must contain the deployed HTTPS frontend origin(s) in production.')
  process.exit(1)
}
const allowedOrigins = configuredOrigins.length ? configuredOrigins : ['http://localhost:5173']
if (isProduction) app.set('trust proxy', 1)
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)), credentials: true }))
if (isProduction) app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.get('Origin')
  if (!origin || !allowedOrigins.includes(origin)) return res.status(403).json({ message: 'Request origin is not allowed.' })
  next()
})
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'degraded', database: connected ? 'connected' : 'disconnected' })
})
app.use('/api/auth', authRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/income', incomeRoutes)
app.use('/api/budgets', budgetRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/reports', reportRoutes)
app.use(notFound)
app.use(errorHandler)

const port = Number(process.env.PORT) || 5000
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535.')
  process.exit(1)
}
await connectDB()
const server = app.listen(port, () => console.log(`SpendWise API listening on port ${port}`))
server.on('error', error => {
  console.error(`SpendWise API could not listen on port ${port} (${error.code || error.name}).`)
  process.exit(1)
})
