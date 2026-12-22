import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export default async function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  const token = req.cookies?.spendwise_token || (header?.startsWith('Bearer ') ? header.slice(7) : null)
  if (!token) return res.status(401).json({ message: 'Authentication required.' })
  let payload
  try { payload = jwt.verify(token, process.env.JWT_SECRET) } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' })
  }
  try {
    const user = await User.findById(payload.id)
    if (!user) return res.status(401).json({ message: 'Account not found.' })
    req.user = user
    next()
  } catch (error) { next(error) }
}
