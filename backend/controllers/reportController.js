import PDFDocument from 'pdfkit'
import { validationResult } from 'express-validator'
import Expense from '../models/Expense.js'
import Income from '../models/Income.js'
import Budget from '../models/Budget.js'

const currencies = new Set(['INR', 'USD', 'EUR', 'GBP'])
const csv = value => `"${String(value ?? '').replaceAll('"', '""')}"`
const amountLabel = (amount, currency) => `${currency} ${new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : currency === 'EUR' ? 'de-DE' : currency === 'GBP' ? 'en-GB' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0)}`

function dateRange(query) {
  const year = Number(query.year) || new Date().getFullYear()
  const month = Number(query.month) || new Date().getMonth() + 1
  if (query.period === 'all') return { start: new Date('1970-01-01T00:00:00.000Z'), end: new Date('9999-12-31T23:59:59.999Z'), year, month }
  if (query.startDate || query.endDate) return {
    start: query.startDate ? new Date(`${query.startDate}T00:00:00.000Z`) : new Date(Date.UTC(year, 0, 1)),
    end: query.endDate ? new Date(`${query.endDate}T23:59:59.999Z`) : new Date(Date.UTC(year + 1, 0, 1) - 1),
    year, month,
  }
  if (query.period === 'yearly' || query.yearOnly === 'true') return { start: new Date(Date.UTC(year, 0, 1)), end: new Date(Date.UTC(year + 1, 0, 1) - 1), year, month }
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1) - 1), year, month }
}

export async function exportCsv(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg })
    const type = req.query.type || 'all'
    const currency = currencies.has(req.query.currency) ? req.query.currency : req.user.preferences?.currency || 'INR'
    const range = dateRange(req.query)
    if (range.start > range.end) return res.status(400).json({ message: 'Start date must be on or before end date.' })
    const match = { userId: req.user._id, date: { $gte: range.start, $lte: range.end } }
    let rows
    if (type === 'categories') {
      const summary = await Expense.aggregate([{ $match: match }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }])
      rows = [['Category', 'Transactions', 'Total amount', 'Currency'], ...summary.map(row => [row._id, row.count, amountLabel(row.total, currency), currency])]
    } else {
      const [expenses, incomes] = await Promise.all([
        type === 'income' ? [] : Expense.find(match).sort({ date: 1 }).lean(),
        type === 'expense' ? [] : Income.find(match).sort({ date: 1 }).lean(),
      ])
      const records = [
        ...expenses.map(item => ({ date: item.date, title: item.title, type: 'Expense', category: item.category, source: item.paymentMethod, amount: -item.amount })),
        ...incomes.map(item => ({ date: item.date, title: item.title, type: 'Income', category: item.source, source: item.source, amount: item.amount })),
      ].sort((a, b) => new Date(a.date) - new Date(b.date))
      rows = [['Date', 'Title', 'Type', 'Category or source', 'Payment or source', 'Amount', 'Currency'], ...records.map(item => [new Date(item.date).toISOString().slice(0, 10), item.title, item.type, item.category, item.source, amountLabel(item.amount, currency), currency])]
    }
    const content = `\uFEFF${rows.map(row => row.map(csv).join(',')).join('\r\n')}`
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="spendwise-${type}-${range.year}${type === 'all' ? `-${String(range.month).padStart(2, '0')}` : ''}.csv"`)
    res.send(content)
  } catch (error) { next(error) }
}

export async function exportPdf(req, res, next) {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg })
    const period = ['monthly', 'yearly', 'summary', 'budget'].includes(req.query.period) ? req.query.period : 'monthly'
    const currency = currencies.has(req.query.currency) ? req.query.currency : req.user.preferences?.currency || 'INR'
    const year = Number(req.query.year) || new Date().getFullYear()
    const month = Number(req.query.month) || new Date().getMonth() + 1
    const yearly = period === 'yearly'
    const start = yearly ? new Date(Date.UTC(year, 0, 1)) : new Date(Date.UTC(year, month - 1, 1))
    const end = yearly ? new Date(Date.UTC(year + 1, 0, 1)) : new Date(Date.UTC(year, month, 1))
    const match = { userId: req.user._id, date: { $gte: start, $lt: end } }
    const [expenses, incomes, budgets, categories] = await Promise.all([
      Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Income.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      yearly
        ? Budget.aggregate([{ $match: { userId: req.user._id, year } }, { $group: { _id: '$category', amount: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]).then(rows => rows.map(row => ({ category: row._id, amount: row.amount })))
        : Budget.find({ userId: req.user._id, month, year }).lean(),
      Expense.aggregate([{ $match: match }, { $group: { _id: '$category', total: { $sum: '$amount' } } }, { $sort: { total: -1 } }]),
    ])
    const totalExpenses = expenses[0]?.total || 0
    const totalIncome = incomes[0]?.total || 0
    const totalBudget = budgets.reduce((sum, item) => sum + item.amount, 0)
    const spentByCategory = new Map(categories.map(row => [row._id, row.total]))
    const reportTitle = period === 'budget' ? 'Budget utilization report' : period === 'yearly' ? 'Yearly financial report' : period === 'summary' ? 'Income and expense summary' : 'Monthly financial report'
    const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `SpendWise ${reportTitle}`, Author: 'SpendWise' } })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="spendwise-${period}-${year}${yearly ? '' : `-${String(month).padStart(2, '0')}`}.pdf"`)
    doc.pipe(res)
    doc.fillColor('#587966').fontSize(25).font('Helvetica-Bold').text('SpendWise')
    doc.fillColor('#334138').fontSize(17).text(reportTitle, { continued: false })
    doc.moveDown(0.4).fillColor('#778279').fontSize(9).font('Helvetica').text(`Period: ${yearly ? String(year) : `${new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' })} ${year}`}`)
    doc.text(`Generated: ${new Date().toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}`)
    doc.text(`Currency: ${currency}`).moveDown(1)
    doc.fillColor('#334138').font('Helvetica-Bold').fontSize(12).text('Financial summary')
    doc.moveDown(0.4).font('Helvetica').fontSize(10)
    doc.text(`Income: ${amountLabel(totalIncome, currency)}`)
    doc.text(`Expenses: ${amountLabel(totalExpenses, currency)}`)
    doc.text(`Net savings: ${amountLabel(totalIncome - totalExpenses, currency)}`)
    doc.text(`Savings rate: ${totalIncome ? `${((totalIncome - totalExpenses) / totalIncome * 100).toFixed(1)}%` : '0.0%'}`)
    doc.moveDown(1).font('Helvetica-Bold').fontSize(12).fillColor('#334138').text('Category breakdown')
    doc.moveDown(0.4).font('Helvetica').fontSize(9)
    if (!categories.length) doc.fillColor('#778279').text('No expenses recorded for this period.')
    else categories.forEach(row => doc.fillColor('#46534a').text(`${row._id}   ${amountLabel(row.total, currency)}   ${totalExpenses ? (row.total / totalExpenses * 100).toFixed(1) : '0.0'}%`))
    doc.moveDown(1).font('Helvetica-Bold').fontSize(12).fillColor('#334138').text('Budget overview')
    doc.moveDown(0.4).font('Helvetica').fontSize(9)
    if (!budgets.length) doc.fillColor('#778279').text('No budgets are set for this period.')
    else {
      doc.text(`Total budget: ${amountLabel(totalBudget, currency)}`)
      doc.text(`Total expenses: ${amountLabel(totalExpenses, currency)}`)
      budgets.forEach(item => {
        const spent = spentByCategory.get(item.category) || 0
        const used = item.amount ? spent / item.amount * 100 : 0
        doc.fillColor('#46534a').text(`${item.category}: ${amountLabel(spent, currency)} of ${amountLabel(item.amount, currency)} (${used.toFixed(1)}%)`)
      })
    }
    doc.end()
  } catch (error) { next(error) }
}
