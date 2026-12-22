import { Router } from 'express'
import { query } from 'express-validator'
import authMiddleware from '../middleware/authMiddleware.js'
import { createBudget, deleteBudget, getBudget, listBudgets, updateBudget } from '../controllers/budgetController.js'
import { budgetValidation, idValidation } from './validation.js'
const router = Router()
router.use(authMiddleware)
router.get('/', [query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12.').toInt(), query('year').optional().isInt({ min: 2000, max: 2200 }).withMessage('Year must be valid.').toInt()], listBudgets)
router.post('/', budgetValidation, createBudget)
router.get('/:id', idValidation, getBudget)
router.put('/:id', [...idValidation, ...budgetValidation], updateBudget)
router.delete('/:id', idValidation, deleteBudget)
export default router
