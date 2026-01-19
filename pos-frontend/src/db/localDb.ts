import { Dexie, type EntityTable } from 'dexie'

export type LocalProduct = {
  id: string
  name: string
  sku: string
  barcode?: string | null
  description?: string | null
  categoryId: string
  baseUnitId: string
  parentProductId?: string | null
  variantAttributes?: unknown
  cogs: number
  price: number
  taxRate: number
  taxInclusive: boolean
  isActive: boolean
  updatedAt: string
}

export type LocalCategory = {
  id: string
  name: string
  description?: string | null
  updatedAt: string
}

export type LocalUnit = {
  id: string
  name: string
  abbreviation: string
  updatedAt: string
}

export type LocalOutlet = {
  id: string
  name: string
  address?: string | null
  updatedAt: string
}

export type LocalWarehouse = {
  id: string
  outletId?: string | null
  code: string
  name: string
  updatedAt: string
}

export type LocalCustomer = {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  updatedAt: string
}

export type LocalInventory = {
  id: string
  productId: string
  outletId: string
  warehouseId?: string | null
  currentStock: number
  minThreshold: number
  updatedAt: string
}

export type LocalTransaction = {
  id: string
  outletId: string | null
  shiftId?: string | null
  customerId?: string | null
  subtotal: number
  tax: number
  discount: number
  totalAmount: number
  paymentMethod: string
  paymentStatus: 'pending' | 'paid' | 'voided'
  syncStatus: 'queued' | 'synced' | 'failed'
  createdAt: string
}

export type LocalTransactionItem = {
  id: string
  transactionId: string
  productId: string
  qty: number
  priceAtSale: number
  costAtSale: number
}

export type LocalSetting = {
  key: string
  value: string
}

export type LocalParkedSale = {
  id: string
  items: Array<{
    id: string
    name: string
    price: number
    qty: number
    lineDiscount: number
  }>
  totals: {
    subtotal: number
    tax: number
    discount: number
    total: number
  }
  globalDiscount: number
  createdAt: string
}

export type LocalSyncQueue = {
  id: string
  payload: unknown
  type: 'transaction' | 'inventory'
  createdAt: string
  status: 'pending' | 'sent' | 'failed'
  attempts: number
  lastError?: string | null
}

export const localDb = new Dexie('PosLocalDb') as Dexie & {
  products: EntityTable<LocalProduct, 'id'>
  categories: EntityTable<LocalCategory, 'id'>
  units: EntityTable<LocalUnit, 'id'>
  outlets: EntityTable<LocalOutlet, 'id'>
  warehouses: EntityTable<LocalWarehouse, 'id'>
  customers: EntityTable<LocalCustomer, 'id'>
  inventory: EntityTable<LocalInventory, 'id'>
  transactions: EntityTable<LocalTransaction, 'id'>
  transactionItems: EntityTable<LocalTransactionItem, 'id'>
  settings: EntityTable<LocalSetting, 'key'>
  parkedSales: EntityTable<LocalParkedSale, 'id'>
  syncQueue: EntityTable<LocalSyncQueue, 'id'>
}

localDb.version(1).stores({
  products: 'id, sku, name, updatedAt',
  syncQueue: 'id, type, status, createdAt',
})

localDb.version(2).stores({
  products: 'id, sku, name, categoryId, updatedAt',
  categories: 'id, name',
  units: 'id, name, abbreviation',
  outlets: 'id, name',
  warehouses: 'id, outletId, code',
  customers: 'id, name, email',
  inventory: 'id, productId, outletId',
  transactions: 'id, outletId, createdAt, syncStatus',
  transactionItems: 'id, transactionId, productId',
  settings: 'key',
  syncQueue: 'id, type, status, createdAt',
})

localDb.version(3).stores({
  products: 'id, sku, name, categoryId, updatedAt',
  categories: 'id, name',
  units: 'id, name, abbreviation',
  outlets: 'id, name',
  warehouses: 'id, outletId, code',
  customers: 'id, name, email',
  inventory: 'id, productId, outletId',
  transactions: 'id, outletId, createdAt, syncStatus',
  transactionItems: 'id, transactionId, productId',
  settings: 'key',
  parkedSales: 'id, createdAt',
  syncQueue: 'id, type, status, createdAt',
})
