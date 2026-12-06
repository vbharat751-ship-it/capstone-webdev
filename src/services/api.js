import axios from 'axios'

// This is an adapter boundary, not a claim that these routes already exist.
export const API_CONFIGURED = !(import.meta.env.DEV && import.meta.env.VITE_PREVIEW_DATA === 'true')
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 12000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

let accessToken = null
let unauthorizedHandler = null
export function setAccessToken(token) { accessToken = token || null }
export function setUnauthorizedHandler(handler) { unauthorizedHandler = handler }

api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})
api.interceptors.response.use(response => {
  if (typeof response.data === 'string' && response.headers['content-type']?.includes('text/html')) {
    throw new Error('The store API returned a webpage instead of data. Check the API address.')
  }
  return response
}, error => {
  if (error.response?.status === 401) {
    setAccessToken(null)
    unauthorizedHandler?.()
  }
  const message = error.response?.data?.message || (error.code === 'ECONNABORTED' ? 'The store took too long to respond. Please try again.' : error.code === 'ERR_NETWORK' ? 'Could not reach the store API. Please try again.' : error.message) || 'The service is unavailable.'
  return Promise.reject(new Error(message))
})

export const catalogService = {
  list: params => api.get('/products', { params }),
  detail: id => api.get(`/products/${id}`),
}
export const authService = {
  login: data => api.post('/auth/login', data),
  register: data => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  profile: () => api.get('/users/me'),
  updateProfile: data => api.patch('/users/me', data),
  changePassword: data => api.patch('/auth/password', data),
}
export const cartService = {
  get: () => api.get('/cart'),
  save: data => api.put('/cart', data),
}
export const wishlistService = {
  get: () => api.get('/wishlist'),
  save: data => api.put('/wishlist', data),
}
export const addressService = {
  list: () => api.get('/addresses'),
  create: data => api.post('/addresses', data),
  update: (id, data) => api.patch(`/addresses/${id}`, data),
  remove: id => api.delete(`/addresses/${id}`),
}
export const orderService = {
  list: () => api.get('/orders'),
  quote: data => api.post('/checkout/quote', data),
  create: data => api.post('/orders', data),
  detail: id => api.get(`/orders/${id}`),
  cancel: id => api.patch(`/orders/${id}/cancel`),
}
export const adminService = {
  overview: () => api.get('/admin/overview'),
  products: params => api.get('/admin/products', { params }),
  createProduct: data => api.post('/admin/products', data),
  updateProduct: (id, data) => api.patch(`/admin/products/${id}`, data),
  deleteProduct: id => api.delete(`/admin/products/${id}`),
  categories: () => api.get('/admin/categories'),
  createCategory: data => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.patch(`/admin/categories/${id}`, data),
  deleteCategory: id => api.delete(`/admin/categories/${id}`),
  inventory: (id, data) => api.patch(`/admin/products/${id}/inventory`, data),
  orders: params => api.get('/admin/orders', { params }),
  order: id => api.get(`/admin/orders/${id}`),
  updateOrder: (id, data) => api.patch(`/admin/orders/${id}`, data),
}
