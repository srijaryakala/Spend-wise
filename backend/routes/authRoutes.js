import { Router } from 'express'
import { body } from 'express-validator'
import { changePassword, deleteAccount, login, logout, profile, register, updateProfile } from '../controllers/authController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import { rateLimit } from 'express-rate-limit'

const router = Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' } })
router.post('/register', authLimiter, [body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }), body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail(), body('password').isLength({ min: 8, max: 72 }).withMessage('Password must contain between 8 and 72 characters.'), body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match.')], register)
router.post('/login', authLimiter, [body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail(), body('password').notEmpty().withMessage('Password is required.')], login)
router.post('/logout', logout)
router.get('/me', authMiddleware, profile)
router.get('/profile', authMiddleware, profile)
router.put('/profile', authMiddleware, [body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }), body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail(), body('preferences').optional().isObject(), body('preferences.currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']), body('preferences.theme').optional().isIn(['light', 'dark', 'system']), body('preferences.notifications').optional().isObject(), body('preferences.notifications.budget').optional().isBoolean(), body('preferences.notifications.transactions').optional().isBoolean(), body('preferences.notifications.monthlySummary').optional().isBoolean()], updateProfile)
router.put('/password', authMiddleware, authLimiter, [body('currentPassword').notEmpty().withMessage('Current password is required.'), body('newPassword').isLength({ min: 8, max: 72 }).withMessage('New password must contain between 8 and 72 characters.')], changePassword)
router.delete('/account', authMiddleware, [body('password').notEmpty().withMessage('Password is required to delete the account.')], deleteAccount)
export default router
