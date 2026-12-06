import axios from 'axios'
// Adapter boundary for the student's independently implemented API.
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api', timeout: 10000, headers: { 'Content-Type': 'application/json' } })
api.interceptors.response.use(r => r, error => Promise.reject(new Error(error.response?.data?.message || error.message || 'The service is unavailable. Please try again.')))
export const catalogService = { list: params => api.get('/products', { params }), detail: id => api.get(`/products/${id}`) }
export const authService = { login: data => api.post('/auth/login', data), register: data => api.post('/auth/register', data), logout: () => api.post('/auth/logout'), profile: () => api.get('/users/me') }
export const cartService = { get: () => api.get('/cart'), save: data => api.put('/cart', data) }
export const orderService = { list: () => api.get('/orders'), create: data => api.post('/orders', data), detail: id => api.get(`/orders/${id}`) }
export const adminService = { products: () => api.get('/admin/products'), createProduct: data => api.post('/admin/products',data), updateProduct: (id,data) => api.patch(`/admin/products/${id}`,data), deleteProduct: id => api.delete(`/admin/products/${id}`), categories: () => api.get('/admin/categories'), createCategory: data => api.post('/admin/categories',data), updateCategory: (id,data) => api.patch(`/admin/categories/${id}`,data), deleteCategory: id => api.delete(`/admin/categories/${id}`), inventory: (id,data) => api.patch(`/admin/products/${id}/inventory`,data), orders: () => api.get('/admin/orders'), updateOrder: (id,data) => api.patch(`/admin/orders/${id}`,data) }
