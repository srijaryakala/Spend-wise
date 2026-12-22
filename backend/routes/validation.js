import { body, param } from 'express-validator'

export const idValidation = [param('id').isMongoId().withMessage('Invalid record ID.')]
export const commonValidation = [
  body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 120 }),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
  body('date').isISO8601().withMessage('A valid date is required.').toDate(),
  body('description').optional().isString().isLength({ max: 500 }),
]
export const expenseValidation = [...commonValidation,
  body('category').trim().notEmpty().withMessage('Category is required.').isLength({ max: 60 }),
  body('paymentMethod').optional().isString().isLength({ max: 60 }),
]
export const incomeValidation = [...commonValidation,
  body('source').trim().notEmpty().withMessage('Source is required.').isLength({ max: 60 }),
]
export const budgetValidation = [
  body('category').trim().notEmpty().withMessage('Category is required.').isLength({ max: 60 }),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12.').toInt(),
  body('year').isInt({ min: 2000, max: 2200 }).withMessage('Year must be valid.').toInt(),
]
