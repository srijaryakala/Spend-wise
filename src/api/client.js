import axios from 'axios'

const configuredApiBase = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '')
const apiBase = configuredApiBase || (import.meta.env.PROD ? `${window.location.origin}/api` : `http://${window.location.hostname}:5000/api`)
export const api = axios.create({ baseURL: apiBase, withCredentials: true })

export const authApi = {
  register: data => api.post('/auth/register', data).then(r => r.data),
  login: data => api.post('/auth/login', data).then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
  logout: () => api.post('/auth/logout').then(r => r.data),
  updateProfile: data => api.put('/auth/profile', data).then(r => r.data),
  changePassword: data => api.put('/auth/password', data).then(r => r.data),
  deleteAccount: data => api.delete('/auth/account', { data }).then(r => r.data),
}
export const notificationApi = {
  list: params => api.get('/notifications', { params }).then(r => r.data),
  create: data => api.post('/notifications', data).then(r => r.data),
  markRead: id => api.patch(`/notifications/${id}/read`).then(r => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then(r => r.data),
  remove: id => api.delete(`/notifications/${id}`).then(r => r.data),
}
export const reportApi = {
  csv: params => api.get('/reports/csv', { params, responseType: 'blob' }),
  pdf: params => api.get('/reports/pdf', { params, responseType: 'blob' }),
}
export const expenseApi = {
  list: params => api.get('/expenses', { params }).then(r => r.data),
  listAll: async params => {
    const first = await api.get('/expenses', { params: { ...params, page: 1, limit: 100 } })
    const records = [...first.data.data]
    for (let page = 2; page <= first.data.pagination.pages; page += 1) {
      const result = await api.get('/expenses', { params: { ...params, page, limit: 100 } })
      records.push(...result.data.data)
    }
    return records
  },
  create: data => api.post('/expenses', data).then(r => r.data),
  update: (id, data) => api.put(`/expenses/${id}`, data).then(r => r.data),
  remove: id => api.delete(`/expenses/${id}`).then(r => r.data),
}
export const incomeApi = {
  list: params => api.get('/income', { params }).then(r => r.data),
  listAll: async params => {
    const first = await api.get('/income', { params: { ...params, page: 1, limit: 100 } })
    const records = [...first.data.data]
    for (let page = 2; page <= first.data.pagination.pages; page += 1) {
      const result = await api.get('/income', { params: { ...params, page, limit: 100 } })
      records.push(...result.data.data)
    }
    return records
  },
  create: data => api.post('/income', data).then(r => r.data),
  update: (id, data) => api.put(`/income/${id}`, data).then(r => r.data),
  remove: id => api.delete(`/income/${id}`).then(r => r.data),
}
export const budgetApi = {
  list: params => api.get('/budgets', { params }).then(r => r.data),
  create: data => api.post('/budgets', data).then(r => r.data),
  update: (id, data) => api.put(`/budgets/${id}`, data).then(r => r.data),
  remove: id => api.delete(`/budgets/${id}`).then(r => r.data),
}
export const dashboardApi = { get: () => api.get('/dashboard').then(r => r.data) }
export const analyticsApi = {
  overview: params => api.get('/analytics/overview', { params }).then(r => r.data),
  monthly: params => api.get('/analytics/monthly', { params }).then(r => r.data),
  yearly: params => api.get('/analytics/yearly', { params }).then(r => r.data),
  categories: params => api.get('/analytics/categories', { params }).then(r => r.data),
  trends: params => api.get('/analytics/trends', { params }).then(r => r.data),
}

export const apiError = error => error.response?.data?.message || error.message || 'Something went wrong.'
