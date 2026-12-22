import test from 'node:test'
import assert from 'node:assert/strict'

const apiBase = (process.env.API_URL || 'http://127.0.0.1:5000/api').replace(/\/$/, '')
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const password = `SpendWise-${runId}-Pass9`
const accounts = [
  { name: 'SpendWise Integration One', email: `integration-one-${runId}@example.invalid`, password },
  { name: 'SpendWise Integration Two', email: `integration-two-${runId}@example.invalid`, password },
].map(user => ({ user, cookie: null }))

async function send(path, { method = 'GET', cookie, body, responseType = 'json' } = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = responseType === 'json'
    ? await response.json()
    : responseType === 'bytes'
      ? new Uint8Array(await response.arrayBuffer())
      : await response.text()
  return { response, data }
}

function authCookie(response) {
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0]
  assert.ok(cookie, 'Authentication response should set the HttpOnly session cookie.')
  return cookie
}

test('authenticated finance workflows persist data and enforce user isolation', { timeout: 120_000 }, async () => {
  let expenseId
  let incomeId
  let budgetId
  let notificationId
  let duplicateAccountCookie

  try {
    const health = await send('/health')
    assert.equal(health.response.status, 200)
    assert.equal(health.data.database, 'connected')

    const invalidRegistration = await send('/auth/register', { method: 'POST', body: { name: '', email: 'bad-email', password: 'short', confirmPassword: 'other' } })
    assert.equal(invalidRegistration.response.status, 400)
    const anonymous = await send('/expenses')
    assert.equal(anonymous.response.status, 401)

    for (const account of accounts) {
      const registration = await send('/auth/register', {
        method: 'POST',
        body: { ...account.user, confirmPassword: account.user.password },
      })
      assert.equal(registration.response.status, 201)
      account.cookie = authCookie(registration.response)
      assert.equal(registration.data.user.email, account.user.email)
      assert.equal('password' in registration.data.user, false)
    }
    const [first, second] = accounts

    const duplicate = await send('/auth/register', {
      method: 'POST', body: { ...first.user, confirmPassword: first.user.password },
    })
    assert.equal(duplicate.response.status, 409)
    const invalidLogin = await send('/auth/login', {
      method: 'POST', body: { email: first.user.email, password: 'incorrect-password' },
    })
    assert.equal(invalidLogin.response.status, 401)
    const login = await send('/auth/login', {
      method: 'POST', body: { email: first.user.email, password: first.user.password },
    })
    assert.equal(login.response.status, 200)
    const loginCookie = authCookie(login.response)
    const me = await send('/auth/me', { cookie: loginCookie })
    assert.equal(me.response.status, 200)
    assert.equal(me.data.user.email, first.user.email)

    const today = new Date().toISOString().slice(0, 10)
    const month = new Date().getMonth() + 1
    const year = new Date().getFullYear()
    const budget = await send('/budgets', {
      method: 'POST', cookie: first.cookie,
      body: { category: 'Food', amount: 100, month, year },
    })
    assert.equal(budget.response.status, 201)
    budgetId = budget.data._id
    const duplicateBudget = await send('/budgets', {
      method: 'POST', cookie: first.cookie,
      body: { category: 'Food', amount: 200, month, year },
    })
    assert.equal(duplicateBudget.response.status, 409)

    let expense = await send('/expenses', {
      method: 'POST', cookie: first.cookie,
      body: { title: `Integration expense ${runId}`, amount: 80, category: 'Food', date: today, paymentMethod: 'Cash' },
    })
    assert.equal(expense.response.status, 201)
    expenseId = expense.data._id
    const invalidId = await send('/expenses/not-an-object-id', { cookie: first.cookie })
    assert.equal(invalidId.response.status, 400)
    const expenseList = await send(`/expenses?category=Food&search=${runId}&page=1&limit=10`, { cookie: first.cookie })
    assert.equal(expenseList.response.status, 200)
    assert.equal(expenseList.data.pagination.total, 1)
    const expenseRead = await send(`/expenses/${expenseId}`, { cookie: first.cookie })
    assert.equal(expenseRead.response.status, 200)
    expense = await send(`/expenses/${expenseId}`, {
      method: 'PUT', cookie: first.cookie,
      body: { title: `Integration expense updated ${runId}`, amount: 110, category: 'Food', date: today, paymentMethod: 'UPI' },
    })
    assert.equal(expense.response.status, 200)
    assert.equal(expense.data.amount, 110)
    const foreignExpense = await send(`/expenses/${expenseId}`, { cookie: second.cookie })
    assert.equal(foreignExpense.response.status, 404)
    const budgetList = await send(`/budgets?month=${month}&year=${year}`, { cookie: first.cookie })
    assert.equal(budgetList.response.status, 200)
    assert.equal(budgetList.data.data.find(item => item._id === budgetId).amountSpent, 110)
    assert.equal(budgetList.data.data.find(item => item._id === budgetId).status, 'exceeded')

    let income = await send('/income', {
      method: 'POST', cookie: first.cookie,
      body: { title: `Integration income ${runId}`, amount: 400, source: 'Salary', date: today },
    })
    assert.equal(income.response.status, 201)
    incomeId = income.data._id
    income = await send(`/income/${incomeId}`, {
      method: 'PUT', cookie: first.cookie,
      body: { title: `Integration income updated ${runId}`, amount: 450, source: 'Business', date: today },
    })
    assert.equal(income.response.status, 200)
    assert.equal(income.data.amount, 450)
    const incomeList = await send(`/income?source=Business&search=${runId}`, { cookie: first.cookie })
    assert.equal(incomeList.response.status, 200)
    assert.equal(incomeList.data.pagination.total, 1)
    assert.equal((await send(`/income/${incomeId}`, { cookie: second.cookie })).response.status, 404)

    const dashboard = await send('/dashboard', { cookie: first.cookie })
    assert.equal(dashboard.response.status, 200)
    assert.equal(dashboard.data.monthlyIncome, 450)
    assert.equal(dashboard.data.monthlyExpenses, 110)
    const monthly = await send(`/analytics/monthly?month=${month}&year=${year}`, { cookie: first.cookie })
    assert.equal(monthly.response.status, 200)
    assert.equal(monthly.data.income, 450)
    assert.equal(monthly.data.expenses, 110)
    const yearly = await send(`/analytics/yearly?year=${year}`, { cookie: first.cookie })
    assert.equal(yearly.response.status, 200)
    assert.ok(yearly.data.totalYearlyIncome >= 450)
    const categories = await send(`/analytics/categories?month=${month}&year=${year}`, { cookie: first.cookie })
    assert.equal(categories.response.status, 200)
    assert.equal(categories.data.highestSpendingCategory.category, 'Food')
    const trends = await send(`/analytics/trends?startDate=${year}-${String(month).padStart(2, '0')}-01&endDate=${today}`, { cookie: first.cookie })
    assert.equal(trends.response.status, 200)
    assert.ok(trends.data.daily.length > 0)

    const notification = await send('/notifications', {
      method: 'POST', cookie: first.cookie,
      body: { title: `Integration notice ${runId}`, message: 'Notification workflow check.', type: 'account-update' },
    })
    assert.equal(notification.response.status, 201)
    notificationId = notification.data._id
    const marked = await send(`/notifications/${notificationId}/read`, { method: 'PATCH', cookie: first.cookie })
    assert.equal(marked.response.status, 200)
    assert.equal(marked.data.isRead, true)
    assert.equal((await send(`/notifications/${notificationId}/read`, { method: 'PATCH', cookie: second.cookie })).response.status, 404)
    const csv = await send(`/reports/csv?period=all&type=all&currency=USD`, { cookie: first.cookie, responseType: 'text' })
    assert.equal(csv.response.status, 200)
    assert.match(csv.response.headers.get('content-type'), /text\/csv/)
    assert.match(csv.data, new RegExp(runId))
    const pdf = await send(`/reports/pdf?period=monthly&month=${month}&year=${year}`, { cookie: first.cookie, responseType: 'bytes' })
    assert.equal(pdf.response.status, 200)
    assert.match(pdf.response.headers.get('content-type'), /application\/pdf/)
    assert.equal(new TextDecoder().decode(pdf.data.slice(0, 4)), '%PDF')

    const profile = await send('/auth/profile', {
      method: 'PUT', cookie: first.cookie,
      body: { name: 'Updated Integration User', email: first.user.email, preferences: { currency: 'EUR', theme: 'system' } },
    })
    assert.equal(profile.response.status, 200)
    assert.equal(profile.data.user.preferences.currency, 'EUR')
    const passwordChange = await send('/auth/password', {
      method: 'PUT', cookie: first.cookie,
      body: { currentPassword: first.user.password, newPassword: `Changed-${runId}-Password9` },
    })
    assert.equal(passwordChange.response.status, 200)
    first.user.password = `Changed-${runId}-Password9`

    assert.equal((await send(`/notifications/${notificationId}`, { method: 'DELETE', cookie: first.cookie })).response.status, 200)
    assert.equal((await send(`/expenses/${expenseId}`, { method: 'DELETE', cookie: first.cookie })).response.status, 200)
    assert.equal((await send(`/income/${incomeId}`, { method: 'DELETE', cookie: first.cookie })).response.status, 200)
    assert.equal((await send(`/budgets/${budgetId}`, { method: 'DELETE', cookie: first.cookie })).response.status, 200)
    assert.equal((await send('/auth/account', { method: 'DELETE', cookie: first.cookie, body: { password: 'wrong-password' } })).response.status, 400)

    const deleted = await send('/auth/account', { method: 'DELETE', cookie: first.cookie, body: { password: first.user.password } })
    assert.equal(deleted.response.status, 200)
    first.cookie = null
    assert.equal((await send('/auth/me', { cookie: loginCookie })).response.status, 401)
    const loggedOut = await send('/auth/logout', { method: 'POST', cookie: second.cookie })
    assert.equal(loggedOut.response.status, 200)

    const secondDeletion = await send('/auth/account', { method: 'DELETE', cookie: second.cookie, body: { password: second.user.password } })
    assert.equal(secondDeletion.response.status, 200)
    second.cookie = null
    const reusableEmail = await send('/auth/register', {
      method: 'POST', body: { ...second.user, confirmPassword: second.user.password },
    })
    assert.equal(reusableEmail.response.status, 201, 'Deleted user and associated unique email should be removed.')
    duplicateAccountCookie = authCookie(reusableEmail.response)

  } finally {
    for (const account of accounts) {
      if (!account.cookie) continue
      try {
        await send('/auth/account', { method: 'DELETE', cookie: account.cookie, body: { password: account.user.password } })
      } catch {}
    }
    if (duplicateAccountCookie) {
      try { await send('/auth/account', { method: 'DELETE', cookie: duplicateAccountCookie, body: { password } }) } catch {}
    }
  }
})
