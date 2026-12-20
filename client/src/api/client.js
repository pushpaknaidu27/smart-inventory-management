import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
})

export async function fetchProducts(search = '') {
  const { data } = await api.get('/products', {
    params: search ? { search } : undefined,
  })
  return data.data
}

export async function fetchLowStockProducts() {
  const { data } = await api.get('/products/low-stock')
  return data.data
}

export async function fetchSuppliers() {
  const { data } = await api.get('/suppliers')
  return data.data
}

export async function fetchSales() {
  const { data } = await api.get('/sales')
  return data.data
}

export async function fetchDashboard() {
  const { data } = await api.get('/dashboard')
  return data.data
}

export async function createProduct(product) {
  const { data } = await api.post('/products', product)
  return data.data
}

export async function updateProduct(id, product) {
  const { data } = await api.put(`/products/${id}`, product)
  return data.data
}

export async function removeProduct(id) {
  const { data } = await api.delete(`/products/${id}`)
  return data
}

export async function createSupplier(supplier) {
  const { data } = await api.post('/suppliers', supplier)
  return data.data
}

export async function updateSupplier(id, supplier) {
  const { data } = await api.put(`/suppliers/${id}`, supplier)
  return data.data
}

export async function removeSupplier(id) {
  const { data } = await api.delete(`/suppliers/${id}`)
  return data
}

export async function createSale(sale) {
  const { data } = await api.post('/sales', sale)
  return data.data
}

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong.'
}

export default api
