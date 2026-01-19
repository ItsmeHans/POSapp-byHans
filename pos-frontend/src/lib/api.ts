const API_BASE_URL = import.meta.env.VITE_API_URL || ''

async function fetchJson<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('pos_token')
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
    ...options,
  })

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`)
  }

  return response.json() as Promise<T>
}

export const api = {
  listAdminProducts: () => fetchJson('/api/admin/products'),
  createAdminProduct: (payload: Record<string, unknown>) =>
    fetchJson('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAdminProduct: (input: { id: string; data: Record<string, unknown> }) =>
    fetchJson(`/api/admin/products/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  deleteAdminProduct: (id: string) =>
    fetchJson(`/api/admin/products/${id}`, { method: 'DELETE' }),
  listCategories: () => fetchJson('/api/admin/categories'),
  createCategory: (payload: { name: string; description?: string }) =>
    fetchJson('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (input: { id: string; data: { name?: string; description?: string } }) =>
    fetchJson(`/api/admin/categories/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  deleteCategory: (id: string) =>
    fetchJson(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  listUnits: () => fetchJson('/api/admin/units'),
  createUnit: (payload: { name: string; abbreviation: string }) =>
    fetchJson('/api/admin/units', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUnit: (input: { id: string; data: { name?: string; abbreviation?: string } }) =>
    fetchJson(`/api/admin/units/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  deleteUnit: (id: string) => fetchJson(`/api/admin/units/${id}`, { method: 'DELETE' }),
  listOutlets: () => fetchJson('/api/admin/outlets'),
  createOutlet: (payload: { name: string; address?: string }) =>
    fetchJson('/api/admin/outlets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOutlet: (input: { id: string; data: { name?: string; address?: string } }) =>
    fetchJson(`/api/admin/outlets/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  deleteOutlet: (id: string) =>
    fetchJson(`/api/admin/outlets/${id}`, { method: 'DELETE' }),
  listWarehouses: () => fetchJson('/api/admin/warehouses'),
  createWarehouse: (payload: { outletId?: string; code: string; name: string }) =>
    fetchJson('/api/admin/warehouses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateWarehouse: (input: {
    id: string
    data: { outletId?: string; code?: string; name?: string }
  }) =>
    fetchJson(`/api/admin/warehouses/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  deleteWarehouse: (id: string) =>
    fetchJson(`/api/admin/warehouses/${id}`, { method: 'DELETE' }),
  listInventory: () => fetchJson('/api/admin/inventory'),
  createInventory: (payload: {
    productId: string
    outletId: string
    warehouseId?: string
    currentStock: number
    minThreshold?: number
  }) =>
    fetchJson('/api/admin/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInventory: (input: {
    id: string
    data: { currentStock?: number; minThreshold?: number; warehouseId?: string }
  }) =>
    fetchJson(`/api/admin/inventory/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input.data),
    }),
  listProductUnits: (productId: string) =>
    fetchJson(`/api/admin/product-units/${productId}`),
  createProductUnit: (payload: {
    productId: string
    unitId: string
    conversionRate: string
    isBase?: boolean
  }) =>
    fetchJson('/api/admin/product-units', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteProductUnit: (id: string) =>
    fetchJson(`/api/admin/product-units/${id}`, { method: 'DELETE' }),
  listCustomers: () => fetchJson('/api/customers'),
  listSettings: () => fetchJson('/api/settings'),
  listProducts: () => fetchJson('/api/products'),
  syncTransaction: (payload: Record<string, unknown>) =>
    fetchJson('/api/sync/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
