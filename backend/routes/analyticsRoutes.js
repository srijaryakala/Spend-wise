import { Router } from 'express'
import { query } from 'express-validator'
import authMiddleware from '../middleware/authMiddleware.js'
import { getAnalyticsOverview, getCategoryAnalytics, getMonthlyAnalytics, getSpendingTrends, getYearlyAnalytics } from '../controllers/analyticsController.js'

const router = Router()
const periodValidation = [query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12.'), query('year').optional().isInt({ min: 2000, max: 2200 }).withMessage('Year must be valid.')]
const dateValidation = [query('startDate').optional().isISO8601().withMessage('Start date must be valid.'), query('endDate').optional().isISO8601().withMessage('End date must be valid.')]
router.use(authMiddleware)
router.get('/overview', periodValidation, getAnalyticsOverview)
router.get('/monthly', periodValidation, getMonthlyAnalytics)
router.get('/yearly', [query('year').optional().isInt({ min: 2000, max: 2200 }).withMessage('Year must be valid.')], getYearlyAnalytics)
router.get('/categories', periodValidation, getCategoryAnalytics)
router.get('/trends', dateValidation, getSpendingTrends)
export default router
