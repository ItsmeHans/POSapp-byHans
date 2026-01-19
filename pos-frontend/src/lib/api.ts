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
  listCategories: () => fetchJson('/api/admin/categories'),
  listUnits: () => fetchJson('/api/admin/units'),
  listOutlets: () => fetchJson('/api/admin/outlets'),
  listWarehouses: () => fetchJson('/api/admin/warehouses'),
  listInventory: () => fetchJson('/api/admin/inventory'),
}
