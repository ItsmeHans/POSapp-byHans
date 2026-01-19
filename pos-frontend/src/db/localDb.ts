import { Dexie, type EntityTable } from 'dexie'

export type LocalProduct = {
  id: string
  name: string
  sku: string
  price: number
  updatedAt: string
}

export type LocalSyncQueue = {
  id: string
  payload: unknown
  type: 'transaction' | 'inventory'
  createdAt: string
  status: 'pending' | 'sent' | 'failed'
}

export const localDb = new Dexie('PosLocalDb') as Dexie & {
  products: EntityTable<LocalProduct, 'id'>
  syncQueue: EntityTable<LocalSyncQueue, 'id'>
}

localDb.version(1).stores({
  products: 'id, sku, name, updatedAt',
  syncQueue: 'id, type, status, createdAt',
})
