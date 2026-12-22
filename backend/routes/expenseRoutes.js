import { Router } from 'express'
import { query } from 'express-validator'
import authMiddleware from '../middleware/authMiddleware.js'
import { createExpense, deleteExpense, getExpense, listExpenses, updateExpense } from '../controllers/expenseController.js'
import { expenseValidation, idValidation } from './validation.js'
const router = Router()
router.use(authMiddleware)
router.get('/', [query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.').toInt(), query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.').toInt(), query('category').optional().trim().isLength({ max: 60 }), query('search').optional().trim().isLength({ max: 120 }), query('startDate').optional().isISO8601().withMessage('Start date must be valid.'), query('endDate').optional().isISO8601().withMessage('End date must be valid.'), query('endDate').custom((endDate, { req }) => !endDate || !req.query.startDate || new Date(endDate) >= new Date(req.query.startDate)).withMessage('End date must be on or after start date.')], listExpenses)
router.post('/', expenseValidation, createExpense)
router.get('/:id', idValidation, getExpense)
router.put('/:id', [...idValidation, ...expenseValidation], updateExpense)
router.delete('/:id', idValidation, deleteExpense)
export default router
