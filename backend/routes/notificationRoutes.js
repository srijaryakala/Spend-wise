import { Router } from 'express'
import { body, param, query } from 'express-validator'
import authMiddleware from '../middleware/authMiddleware.js'
import { createNotification, deleteNotification, listNotifications, markAllNotificationsRead, markNotificationRead } from '../controllers/notificationController.js'

const router = Router()
router.use(authMiddleware)
router.get('/', [query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.')], listNotifications)
router.post('/', [body('title').trim().notEmpty().isLength({ max: 120 }), body('message').trim().notEmpty().isLength({ max: 500 }), body('type').isIn(['budget-approaching', 'budget-exceeded', 'expense-added', 'income-added', 'monthly-summary', 'account-update'])], createNotification)
router.patch('/read-all', markAllNotificationsRead)
router.patch('/:id/read', [param('id').isMongoId().withMessage('Invalid notification ID.')], markNotificationRead)
router.delete('/:id', [param('id').isMongoId().withMessage('Invalid notification ID.')], deleteNotification)
export default router
