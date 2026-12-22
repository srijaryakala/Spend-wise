import { useEffect, useState } from 'react'
import { useFinance } from '../context/FinanceContext'
import { Button, Modal, SelectField } from './UI'
import { apiError, budgetApi } from '../api/client'

const expenseCategories = ['Food', 'Shopping', 'Transportation', 'Education', 'Entertainment', 'Healthcare', 'Bills', 'Others']
const expensePaymentMethods = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking']
const incomeSources = ['Salary', 'Freelancing', 'Business', 'Scholarship', 'Allowance', 'Investments', 'Gifts', 'Others']
const today = new Date().toISOString().slice(0, 10)
const budgetMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function TransactionForm({ onClose, transaction, initialType }) {
  const { addTransaction, updateTransaction, notify } = useFinance()
  const [form, setForm] = useState(transaction || { title: '', amount: '', type: initialType || 'expense', category: initialType === 'income' ? 'Income' : 'Food', date: today, payment: initialType === 'income' ? 'Salary' : 'UPI', description: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const categories = [...expenseCategories, ...(transaction && !expenseCategories.includes(transaction.category) && transaction.category !== 'Income' ? [transaction.category] : [])]
  const methodOptions = form.type === 'income' ? incomeSources : expensePaymentMethods
  const methods = transaction?.payment && !methodOptions.includes(transaction.payment) ? [...methodOptions, transaction.payment] : methodOptions
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }))
  const save = async event => {
    event.preventDefault()
    if (busy) return
    if (!form.title.trim()) { setError('Enter a transaction title.'); return }
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) { setError('Amount must be greater than zero.'); return }
    if (!form.category || !form.date || !form.payment) { setError('Complete all required transaction fields.'); return }
    const item = { ...form, title: form.title.trim(), amount: Number(form.amount), category: form.type === 'income' ? 'Income' : form.category }
    setBusy(true); setError('')
    try {
      if (transaction) { await updateTransaction(item); notify(form.type === 'income' ? 'Income updated successfully' : 'Transaction updated successfully') }
      else { await addTransaction(item); notify(form.type === 'income' ? 'Income added successfully' : 'Transaction added successfully') }
      onClose()
    } catch (failure) { setError(apiError(failure)) }
    finally { setBusy(false) }
  }
  return <Modal title={form.type === 'income' ? transaction ? 'Edit income' : 'Add income' : transaction ? 'Edit transaction' : 'Add a transaction'} subtitle={form.type === 'income' ? 'Keep your income up to date.' : 'Keep your money story up to date.'} onClose={onClose}>
    <form className="form-stack" onSubmit={save}>
      <label className="field"><span>Transaction title</span><input required autoFocus maxLength={120} name="title" value={form.title} onChange={change} placeholder="e.g. Sunday brunch" /></label>
      <label className="field"><span>Amount</span><div className="amount-input"><span>₹</span><input required name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={change} placeholder="0.00" /></div></label>
      {form.type === 'expense' && <div className="form-grid">
        {!transaction && !initialType && <SelectField label="Type" name="type" value={form.type} onChange={event => setForm(current => ({ ...current, type: event.target.value, category: event.target.value === 'income' ? 'Income' : 'Food', payment: event.target.value === 'income' ? 'Salary' : 'UPI' }))} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />}
        <SelectField label="Category" name="category" value={form.category} onChange={change} required options={categories} />
      </div>}
      <div className="form-grid">
        <label className="field"><span>Date</span><input required name="date" type="date" value={form.date} onChange={change} /></label>
        <SelectField label={form.type === 'income' ? 'Income source' : 'Payment method'} name="payment" value={form.payment} onChange={change} required options={methods} />
      </div>
      <label className="field"><span>Description <em>Optional</em></span><textarea name="description" maxLength={500} rows="2" value={form.description} onChange={change} placeholder="Add a note..." /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : transaction ? 'Save changes' : form.type === 'income' ? 'Save income' : 'Save transaction'}</Button></div>
    </form>
  </Modal>
}

export function BudgetForm({ onClose, onSaved, budget, period }) {
  const { saveBudget, notify } = useFinance()
  const [category, setCategory] = useState(budget?.category || '')
  const [limit, setLimit] = useState(budget?.limit || '')
  const [month, setMonth] = useState(budget?.month || period?.month || new Date().getMonth() + 1)
  const [year, setYear] = useState(budget?.year || period?.year || new Date().getFullYear())
  const [used, setUsed] = useState([])
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    setChecking(true)
    budgetApi.list({ month, year }).then(result => {
      if (active) setUsed(result.data.filter(item => item._id !== budget?.id).map(item => item.category))
    }).catch(failure => { if (active) setError(apiError(failure)) }).finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [month, year, budget?.id])
  const sameBudget = budget?.category === category && month === budget?.month && year === budget?.year
  const options = [...new Set([...expenseCategories, ...(budget ? [budget.category] : [])])].filter(item => !used.includes(item) || item === budget?.category && month === budget.month && year === budget.year)
  const save = async event => {
    event.preventDefault()
    if (busy || checking) return
    if (!category || !Number.isFinite(Number(limit)) || Number(limit) <= 0 || month < 1 || month > 12 || year < 2000) { setError('Choose a category, enter a positive amount, and select a valid month and year.'); return }
    if (used.includes(category) && !sameBudget) { setError('A budget already exists for this category and month.'); return }
    setBusy(true); setError('')
    try {
      await saveBudget({ ...budget, category, limit: Number(limit), month, year }, budget?.id)
      notify(budget ? 'Budget updated successfully' : 'Budget created successfully')
      if (onSaved) onSaved({ month, year }); else onClose()
    } catch (failure) { setError(apiError(failure)) }
    finally { setBusy(false) }
  }
  return <Modal title={budget ? 'Edit budget' : 'Create a budget'} subtitle="Give every rupee a little direction." onClose={onClose}>
    <form className="form-stack" onSubmit={save}>
      <SelectField label="Category" value={category} onChange={event => setCategory(event.target.value)} options={[{ value: '', label: 'Select a category' }, ...options]} />
      <label className="field"><span>Monthly limit</span><div className="amount-input"><span>₹</span><input autoFocus type="number" min="0.01" step="0.01" value={limit} onChange={event => setLimit(event.target.value)} placeholder="e.g. 5,000" /></div></label>
      <div className="form-grid"><SelectField label="Month" value={month} onChange={event => setMonth(Number(event.target.value))} options={budgetMonths.map((name, index) => ({ value: index + 1, label: name }))} /><SelectField label="Year" value={year} onChange={event => setYear(Number(event.target.value))} options={[...new Set([year, ...Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index)])]} /></div>
      {checking && <p className="budget-loading" role="status">Checking for an existing budget...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy || checking}>{busy ? 'Saving...' : budget ? 'Save changes' : 'Create budget'}</Button></div>
    </form>
  </Modal>
}
