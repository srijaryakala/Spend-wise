import { Router } from 'express'
import { query } from 'express-validator'
import authMiddleware from '../middleware/authMiddleware.js'
import { exportCsv, exportPdf } from '../controllers/reportController.js'

const router = Router()
const filters = [query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12.'), query('year').optional().isInt({ min: 2000, max: 2200 }).withMessage('Year must be valid.'), query('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']).withMessage('Currency is not supported.'), query('startDate').optional().isISO8601().withMessage('Start date must be valid.'), query('endDate').optional().isISO8601().withMessage('End date must be valid.'), query('endDate').custom((endDate, { req }) => !endDate || !req.query.startDate || new Date(endDate) >= new Date(req.query.startDate)).withMessage('End date must be on or after start date.')]
router.use(authMiddleware)
router.get('/csv', [...filters, query('type').optional().isIn(['all', 'expense', 'income', 'categories']).withMessage('Export type is invalid.'), query('period').optional().isIn(['all', 'monthly', 'yearly']).withMessage('Export period is invalid.')], exportCsv)
router.get('/pdf', [...filters, query('period').optional().isIn(['monthly', 'yearly', 'summary', 'budget']).withMessage('Report period is invalid.')], exportPdf)
export default router
