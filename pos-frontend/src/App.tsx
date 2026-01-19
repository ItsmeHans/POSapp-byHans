import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, Route, Routes } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useAdminStore } from './store/adminStore'
import {
  useAdminCategories,
  useAdminInventory,
  useAdminOutlets,
  useAdminProducts,
  useAdminUnits,
  useAdminWarehouses,
} from './hooks/useAdminQueries'
import { api } from './lib/api'
import { localDb } from './db/localDb'
import { AuthBanner } from './components/AuthBanner'
import './App.css'

type SyncStatus = 'idle' | 'syncing' | 'error'

type SyncState = {
  status: SyncStatus
  lastSync: string | null
  error: string | null
}


type CartItem = {
  id: string
  name: string
  price: number
  qty: number
  lineDiscount: number
}


type Order = {
  id: string
  items: number
  total: number
  time: string
  status: 'Paid' | 'Queued' | 'Refunded'
}

type InventoryItem = {
  name: string
  stock: number
  status: 'Healthy' | 'Low' | 'Critical'
  target: string
}

type Customer = {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  tag: string
}

type ReportStat = {
  label: string
  value: number
  change: string
}

type SettingsCard = {
  title: string
  detail: string
}

type PaymentMethod = {
  id: string
  label: string
  detail: string
  accent: string
}

type AdminCategory = {
  id: string
  name: string
  description?: string | null
}

type AdminUnit = {
  id: string
  name: string
  abbreviation: string
}

type AdminOutlet = {
  id: string
  name: string
  address?: string | null
}

type AdminWarehouse = {
  id: string
  outletId?: string | null
  code: string
  name: string
}

type AdminProduct = {
  id: string
  sku: string
  name: string
  barcode?: string | null
  description?: string | null
  categoryId: string
  baseUnitId: string
  parentProductId?: string | null
  variantAttributes?: unknown
  cogs: string | number
  price: string | number
  taxRate?: string | number | null
  taxInclusive?: boolean | null
  isActive?: boolean | null
}

type AdminInventory = {
  id: string
  productId: string
  outletId: string
  warehouseId?: string | null
  currentStock: number
  minThreshold?: number | null
}

type AdminProductUnit = {
  id: string
  productId: string
  unitId: string
  conversionRate: string | number
  isBase?: boolean | null
}

type CategoryFormState = {
  name: string
  description: string
}

type UnitFormState = {
  name: string
  abbreviation: string
}

type OutletFormState = {
  name: string
  address: string
}

type WarehouseFormState = {
  outletId: string
  code: string
  name: string
}

type ProductFormState = {
  sku: string
  name: string
  barcode: string
  description: string
  categoryId: string
  baseUnitId: string
  parentProductId: string
  variantAttributes: string
  cogs: string
  price: string
  taxRate: string
  taxInclusive: boolean
  isActive: boolean
}

type InventoryFormState = {
  productId: string
  outletId: string
  warehouseId: string
  currentStock: string
  minThreshold: string
}

type ProductUnitFormState = {
  unitId: string
  conversionRate: string
  isBase: boolean
}

const EMPTY_CATEGORY_FORM: CategoryFormState = { name: '', description: '' }
const EMPTY_UNIT_FORM: UnitFormState = { name: '', abbreviation: '' }
const EMPTY_OUTLET_FORM: OutletFormState = { name: '', address: '' }
const EMPTY_WAREHOUSE_FORM: WarehouseFormState = { outletId: '', code: '', name: '' }
const EMPTY_PRODUCT_FORM: ProductFormState = {
  sku: '',
  name: '',
  barcode: '',
  description: '',
  categoryId: '',
  baseUnitId: '',
  parentProductId: '',
  variantAttributes: '',
  cogs: '',
  price: '',
  taxRate: '',
  taxInclusive: false,
  isActive: true,
}
const EMPTY_INVENTORY_FORM: InventoryFormState = {
  productId: '',
  outletId: '',
  warehouseId: '',
  currentStock: '',
  minThreshold: '',
}
const EMPTY_PRODUCT_UNIT_FORM: ProductUnitFormState = {
  unitId: '',
  conversionRate: '',
  isBase: false,
}

const navItems = [
  { id: 'cashier', label: 'Cashier', meta: 'Live' },
  { id: 'orders', label: 'Orders', meta: '8' },
  { id: 'inventory', label: 'Inventory', meta: 'Low' },
  { id: 'customers', label: 'Customers', meta: '124' },
  { id: 'reports', label: 'Reports', meta: 'Today' },
  { id: 'settings', label: 'Settings', meta: '6' },
  { id: 'admin', label: 'Admin', meta: 'Master' },
]

const paymentMethods: PaymentMethod[] = [
  { id: 'cash', label: 'Cash', detail: 'Drawer', accent: 'bg-primary-500' },
  { id: 'card', label: 'Card', detail: 'Visa/Mastercard', accent: 'bg-ink-900' },
  { id: 'qris', label: 'QRIS', detail: 'Scan QR', accent: 'bg-primary-700' },
  { id: 'split', label: 'Split', detail: 'Multi-pay', accent: 'bg-ink-500' },
]


const orderStatusStyles: Record<Order['status'], string> = {
  Paid: 'bg-emerald-50 text-emerald-600',
  Queued: 'bg-primary-50 text-primary-600',
  Refunded: 'bg-rose-50 text-rose-600',
}

const inventoryStatusStyles: Record<InventoryItem['status'], string> = {
  Healthy: 'bg-emerald-50 text-emerald-600',
  Low: 'bg-primary-50 text-primary-600',
  Critical: 'bg-rose-50 text-rose-600',
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

const API_BASE_URL = import.meta.env.VITE_API_URL || ''

async function fetchWithAuth(input: RequestInfo | URL, init?: RequestInit) {
  const token = localStorage.getItem('pos_token')
  return fetch(input, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
}

function useApiData<T>(endpoint: string, fallback: T) {
  const [data, setData] = useState<T>(fallback)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`)
        if (!response.ok) {
          throw new Error('Failed to load data')
        }
        const json = (await response.json()) as T
        if (isMounted) {
          setData(json)
          setError(null)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [endpoint])

  return { data, loading, error }
}

function useOrdersData() {
  return useApiData('/api/orders', [] as Order[])
}

function useInventoryData() {
  return useApiData('/api/inventory', [] as InventoryItem[])
}

function useCustomerData() {
  const localCustomers = useLiveQuery(() => localDb.customers.toArray(), [], [])
  const mapped = localCustomers.map((customer) => ({
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    tag: 'Synced',
  }))

  return { data: mapped, loading: false, error: null }
}

function useReportData() {
  return useApiData('/api/reports', [] as ReportStat[])
}

function useSettingsData() {
  const localSettings = useLiveQuery(() => localDb.settings.toArray(), [], [])
  const mapped = localSettings.map((item) => ({
    title: item.key,
    detail: item.value,
  }))

  return { data: mapped, loading: false, error: null }
}

function SectionCard({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle: string
  action?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold text-ink-900">{title}</h2>
        <p className="text-sm text-ink-300">{subtitle}</p>
      </div>
      {action ? (
        <button className="rounded-full bg-primary-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_30px_-20px_rgba(242,79,11,0.6)]">
          {action}
        </button>
      ) : null}
    </div>
  )
}

function CashierView() {
  const categoriesLocal = useLiveQuery(
    () => localDb.categories.orderBy('name').toArray(),
    [],
    []
  )
  const inventoryLocal = useLiveQuery(() => localDb.inventory.toArray(), [], [])
  const productsLocal = useLiveQuery(
    () => localDb.products.orderBy('name').toArray(),
    [],
    []
  )
  const outletsLocal = useLiveQuery(
    () => localDb.outlets.orderBy('name').toArray(),
    [],
    []
  )
  const settingsLocal = useLiveQuery(() => localDb.settings.toArray(), [], [])
  const parkedSales = useLiveQuery(
    () => localDb.parkedSales.orderBy('createdAt').reverse().toArray(),
    [],
    []
  )

  const [activeCategory, setActiveCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [activePayment, setActivePayment] = useState('cash')
  const [cart, setCart] = useState<CartItem[]>([])
  const [globalDiscount, setGlobalDiscount] = useState('')
  const [parkedMessage, setParkedMessage] = useState<string | null>(null)
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSync: null,
    error: null,
  })
  const [selectedOutletId, setSelectedOutletId] = useState('')

  const syncQuery = useQuery({
    queryKey: ['pos-sync'],
    queryFn: async () => {
      const [productsResponse, categoriesResponse, unitsResponse, outletsResponse, warehousesResponse, inventoryResponse, customersResponse, settingsResponse] =
        await Promise.all([
          api.listAdminProducts(),
          api.listCategories(),
          api.listUnits(),
          api.listOutlets(),
          api.listWarehouses(),
          api.listInventory(),
          api.listCustomers(),
          api.listSettings(),
        ])

      const now = new Date().toISOString()
      const productsPayload = (productsResponse as AdminProduct[]).map((item) => ({
        ...item,
        barcode: item.barcode ?? null,
        description: item.description ?? null,
        parentProductId: item.parentProductId ?? null,
        cogs: Number(item.cogs),
        price: Number(item.price),
        taxRate: Number(item.taxRate ?? 0),
        taxInclusive: Boolean(item.taxInclusive),
        isActive: item.isActive ?? true,
        updatedAt: now,
      }))
      const categoriesPayload = (categoriesResponse as AdminCategory[]).map((item) => ({
        ...item,
        description: item.description ?? null,
        updatedAt: now,
      }))
      const unitsPayload = (unitsResponse as AdminUnit[]).map((item) => ({
        ...item,
        updatedAt: now,
      }))
      const outletsPayload = (outletsResponse as AdminOutlet[]).map((item) => ({
        ...item,
        address: item.address ?? null,
        updatedAt: now,
      }))
      const warehousesPayload = (warehousesResponse as AdminWarehouse[]).map(
        (item) => ({
          ...item,
          outletId: item.outletId ?? null,
          updatedAt: now,
        })
      )
      const inventoryPayload = (inventoryResponse as AdminInventory[]).map(
        (item) => ({
          ...item,
          warehouseId: item.warehouseId ?? null,
          minThreshold: item.minThreshold ?? 0,
          updatedAt: now,
        })
      )
      const customersPayload = (
        customersResponse as { id: string; name: string; email?: string; phone?: string }[]
      ).map((item) => ({
        ...item,
        email: item.email ?? null,
        phone: item.phone ?? null,
        updatedAt: now,
      }))
      const settingsPayload = (settingsResponse as { key: string; value: string }[]).map(
        (item) => ({
          key: item.key,
          value: item.value,
        })
      )

      await localDb.transaction(
        'rw',
        localDb.products,
        localDb.categories,
        localDb.units,
        localDb.outlets,
        localDb.warehouses,
        localDb.inventory,
        localDb.customers,
        localDb.settings,
        async () => {
          await localDb.products.bulkPut(productsPayload)
          await localDb.categories.bulkPut(categoriesPayload)
          await localDb.units.bulkPut(unitsPayload)
          await localDb.outlets.bulkPut(outletsPayload)
          await localDb.warehouses.bulkPut(warehousesPayload)
          await localDb.inventory.bulkPut(inventoryPayload)
          await localDb.customers.bulkPut(customersPayload)
          await localDb.settings.bulkPut(settingsPayload)
        }
      )

      return { syncedAt: now }
    },
    enabled: false,
  })

  const handleSync = async () => {
    try {
      setSyncState((prev) => ({ ...prev, status: 'syncing', error: null }))
      const result = await syncQuery.refetch()
      setSyncState({
        status: 'idle',
        lastSync: result.data?.syncedAt ?? new Date().toISOString(),
        error: null,
      })
    } catch (error) {
      setSyncState({
        status: 'error',
        lastSync: syncState.lastSync,
        error: error instanceof Error ? error.message : 'Sync failed',
      })
    }
  }

  useEffect(() => {
    if (productsLocal.length === 0 && syncState.status === 'idle') {
      void handleSync()
    }
  }, [productsLocal.length, syncState.status])

  useEffect(() => {
    if (!selectedOutletId && outletsLocal.length > 0) {
      setSelectedOutletId(outletsLocal[0].id)
    }
  }, [outletsLocal, selectedOutletId])

  const posProducts = useMemo(() => {
    return productsLocal.map((item) => {
      const categoryName =
        categoriesLocal.find((category) => category.id === item.categoryId)?.name ??
        'Uncategorized'
      const stock = inventoryLocal
        .filter((inventory) => {
          if (selectedOutletId) {
            return (
              inventory.productId === item.id &&
              inventory.outletId === selectedOutletId
            )
          }
          return inventory.productId === item.id
        })
        .reduce((acc, entry) => acc + entry.currentStock, 0)

      return {
        id: item.id,
        name: item.name,
        price: item.price,
        sku: item.sku,
        categoryName,
        stock,
      }
    })
  }, [productsLocal, categoriesLocal, inventoryLocal])

  const categoriesList = useMemo(() => {
    const names = categoriesLocal.map((category) => category.name)
    return ['All', ...names]
  }, [categoriesLocal])

  const filteredProducts = useMemo(() => {
    return posProducts.filter((product) => {
      const matchesCategory =
        activeCategory === 'All' || product.categoryName === activeCategory
      const matchesQuery = product.name
        .toLowerCase()
        .includes(query.toLowerCase())
      return matchesCategory && matchesQuery
    })
  }, [activeCategory, query, posProducts])

  const taxRateSetting = useMemo(() => {
    const entry = settingsLocal.find((item) => item.key === 'taxRate')
    if (!entry) return 0.08
    const value = Number(entry.value)
    return Number.isFinite(value) ? value / 100 : 0.08
  }, [settingsLocal])

  const orderCounter = useMemo(() => {
    const entry = settingsLocal.find((item) => item.key === 'orderCounter')
    if (!entry) return 4600
    const value = Number(entry.value)
    return Number.isFinite(value) ? value : 4600
  }, [settingsLocal])

  const totals = useMemo(() => {
    const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0)
    const lineDiscount = cart.reduce(
      (acc, item) => acc + item.lineDiscount * item.qty,
      0
    )
    const globalDiscountValue = globalDiscount.trim()
      ? Number(globalDiscount)
      : 0
    const globalDiscountAmount = Number.isFinite(globalDiscountValue)
      ? Math.min(globalDiscountValue, subtotal - lineDiscount)
      : 0
    const taxBase = Math.max(0, subtotal - lineDiscount - globalDiscountAmount)
    const tax = taxBase * taxRateSetting
    const total = taxBase + tax
    return { subtotal, tax, discount: lineDiscount + globalDiscountAmount, total }
  }, [cart, globalDiscount, taxRateSetting])

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, qty: Math.max(1, item.qty + delta) }
            : item
        )
        .filter((item) => item.qty > 0)
    )
  }

  const updateLineDiscount = (id: string, value: string) => {
    const numeric = Number(value)
    setCart((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, lineDiscount: Number.isFinite(numeric) ? numeric : 0 }
          : item
      )
    )
  }

  const addToCart = (id: string) => {
    const product = posProducts.find((item) => item.id === id)
    if (!product) return

    setCart((prev) => {
      const existing = prev.find((item) => item.id === id)
      if (existing) {
        return prev.map((item) =>
          item.id === id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [
        ...prev,
        { id, name: product.name, price: product.price, qty: 1, lineDiscount: 0 },
      ]
    })
  }

  const clearCart = () => {
    setCart([])
    setGlobalDiscount('')
  }

  const handleHoldSale = async () => {
    if (cart.length === 0) return

    const now = new Date().toISOString()
    await localDb.parkedSales.add({
      id: crypto.randomUUID(),
      items: cart,
      totals,
      globalDiscount: globalDiscount.trim() ? Number(globalDiscount) : 0,
      createdAt: now,
    })

    setParkedMessage('Sale parked. Select it from the list to resume.')
    clearCart()
  }

  const handleVoidLine = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  const resumeSale = async (saleId: string) => {
    const sale = await localDb.parkedSales.get(saleId)
    if (!sale) return

    setCart(sale.items)
    setGlobalDiscount(sale.globalDiscount ? String(sale.globalDiscount) : '')
    setParkedMessage(null)
    await localDb.parkedSales.delete(saleId)
  }

  const handleCharge = async () => {
    if (cart.length === 0) return

    const now = new Date().toISOString()
    const transactionId = crypto.randomUUID()

    const transactionItems = cart.map((item) => ({
      id: crypto.randomUUID(),
      transactionId,
      productId: item.id,
      qty: item.qty,
      priceAtSale: item.price,
      costAtSale: 0,
    }))

    await localDb.transaction(
      'rw',
      localDb.transactions,
      localDb.transactionItems,
      localDb.syncQueue,
      async () => {
          await localDb.transactions.add({
            id: transactionId,
            outletId: selectedOutletId || null,
            shiftId: null,
            customerId: null,
            subtotal: totals.subtotal,
            tax: totals.tax,
            discount: totals.discount,
            totalAmount: totals.total,
            paymentMethod: activePayment,
            paymentStatus: 'paid',
            syncStatus: 'queued',
            createdAt: now,
          })

        await localDb.transactionItems.bulkAdd(transactionItems)
        await localDb.syncQueue.add({
          id: crypto.randomUUID(),
          payload: {
            transactionId,
            outletId: selectedOutletId || null,
            items: transactionItems,
            totals,
            paymentMethod: activePayment,
            createdAt: now,
          },
          type: 'transaction',
          createdAt: now,
          status: 'pending',
          attempts: 0,
          lastError: null,
        })
      }
    )

    clearCart()
    await flushSyncQueue()
  }

  const lastSyncLabel = syncState.lastSync
    ? new Date(syncState.lastSync).toLocaleString()
    : 'Never'

  const pendingSyncCount = useLiveQuery(
    () => localDb.syncQueue.where('status').anyOf(['pending', 'failed']).count(),
    [],
    0
  )

  const flushSyncQueue = async () => {
    const pending = await localDb.syncQueue
      .where('status')
      .anyOf(['pending', 'failed'])
      .toArray()

    if (pending.length === 0) {
      return
    }

    for (const job of pending) {
      try {
        await api.syncTransaction(job.payload as Record<string, unknown>)
        await localDb.syncQueue.update(job.id, {
          status: 'sent',
          lastError: null,
        })
        if (job.type === 'transaction') {
          const payload = job.payload as { transactionId?: string }
          if (payload.transactionId) {
            await localDb.transactions.update(payload.transactionId, {
              syncStatus: 'synced',
            })
          }
        }
      } catch (error) {
        await localDb.syncQueue.update(job.id, {
          status: 'failed',
          attempts: job.attempts + 1,
          lastError: error instanceof Error ? error.message : 'Sync failed',
        })
      }
    }
  }

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/70 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-ink-900">
            POS Terminal
          </h2>
          <p className="text-sm text-ink-300">
            Tap items to add to cart
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex w-full max-w-xs items-center gap-2 rounded-full border border-ink-100 bg-white px-4 py-2 text-sm text-ink-300 shadow-sm">
            <span className="text-base">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search menu"
              className="w-full bg-transparent text-sm text-ink-700 outline-none placeholder:text-ink-200"
            />
          </label>
          <select
            value={selectedOutletId}
            onChange={(event) => setSelectedOutletId(event.target.value)}
            className="rounded-full border border-ink-100 bg-white px-3 py-2 text-xs font-semibold text-ink-500"
          >
            <option value="">All outlets</option>
            {outletsLocal.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleSync}
            className="rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary-600"
            disabled={syncState.status === 'syncing'}
          >
            {syncState.status === 'syncing' ? 'Syncing' : 'Sync now'}
          </button>
          <div className="flex flex-col text-xs text-ink-300">
            <span>Last sync: {lastSyncLabel}</span>
            <span>Queued sync: {pendingSyncCount}</span>
          </div>
        </div>
      </div>

      {syncState.error ? (
        <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {syncState.error}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        {categoriesList.map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeCategory === category
                ? 'bg-primary-500 text-white shadow-[0_12px_28px_-18px_rgba(242,79,11,0.65)]'
                : 'bg-ink-50 text-ink-500 hover:bg-primary-50'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={flushSyncQueue}
          className="rounded-full border border-ink-100 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-500"
          disabled={pendingSyncCount === 0}
        >
          Push queued sync
        </button>
        <span className="text-xs text-ink-300">
          {pendingSyncCount} queued jobs
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {syncState.status === 'syncing' ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              Syncing products...
            </div>
          ) : null}
          {syncState.status === 'error' ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
              {syncState.error ?? 'Sync failed'}
            </div>
          ) : null}
          {syncState.status === 'idle' && posProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              No local products. Run sync to pull data.
            </div>
          ) : null}
          {syncState.status === 'idle' && filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              No products found for this filter.
            </div>
          ) : null}
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => addToCart(product.id)}
              className="group flex flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-primary-200 hover:shadow-[0_20px_40px_-32px_rgba(242,79,11,0.6)]"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ink-300">
                  {product.categoryName}
                </span>
                <span className="text-xs font-semibold text-ink-200">
                  {product.sku}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-ink-900">
                  {product.name}
                </h3>
                <p className="text-sm text-ink-300">{product.stock} in stock</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-ink-900">
                  {formatCurrency(product.price)}
                </span>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600">
                  Add
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-3xl border border-ink-100 bg-white/90 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-ink-900">Cart</h3>
                <p className="text-sm text-ink-300">Order #{orderCounter}</p>
              </div>
              <button
                onClick={handleHoldSale}
                className="rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary-600"
                disabled={cart.length === 0}
              >
                Hold
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
                  Cart is empty. Select products to begin.
                </div>
              ) : null}
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-ink-300">
                      {formatCurrency(item.price)} each
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-ink-400">
                      <span>Line discount</span>
                      <input
                        value={item.lineDiscount}
                        onChange={(event) =>
                          updateLineDiscount(item.id, event.target.value)
                        }
                        className="w-20 rounded-full border border-ink-100 bg-ink-50 px-3 py-1 text-xs text-ink-600"
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 rounded-full border border-ink-100 bg-ink-50 px-3 py-1">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="text-sm font-semibold text-ink-500"
                      >
                        -
                      </button>
                      <span className="text-sm font-semibold text-ink-900">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        className="text-sm font-semibold text-ink-500"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm font-semibold text-ink-900">
                        {formatCurrency(
                          item.price * item.qty - item.lineDiscount * item.qty
                        )}
                      </span>
                      <button
                        onClick={() => handleVoidLine(item.id)}
                        className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-rose-600"
                      >
                        Void
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-ink-100 bg-ink-50/80 p-4 text-sm text-ink-500">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-300">
                    Global discount
                  </p>
                  <p className="text-xs text-ink-400">Applied after line discounts</p>
                </div>
                <input
                  value={globalDiscount}
                  onChange={(event) => setGlobalDiscount(event.target.value)}
                  className="w-24 rounded-full border border-ink-100 bg-white px-3 py-2 text-sm text-ink-600"
                  placeholder="0"
                />
              </div>
              {parkedMessage ? (
                <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-600">
                  {parkedMessage}
                </div>
              ) : null}
            </div>

            {parkedSales.length > 0 ? (
              <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
                  Parked sales
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {parkedSales.map((sale) => (
                    <button
                      key={sale.id}
                      onClick={() => resumeSale(sale.id)}
                      className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/70 px-3 py-2 text-left text-xs text-ink-500"
                    >
                      <span>Order {sale.id.slice(0, 6).toUpperCase()}</span>
                      <span>{formatCurrency(sale.totals.total)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl border border-ink-100 bg-white/90 p-6">
            <h3 className="text-xl font-semibold text-ink-900">Payment</h3>
            <p className="text-sm text-ink-300">Choose method and finish</p>

            <div className="mt-5 grid gap-3">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setActivePayment(method.id)}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                    activePayment === method.id
                      ? 'border-primary-300 bg-primary-50 shadow-[0_16px_36px_-26px_rgba(242,79,11,0.7)]'
                      : 'border-ink-100 bg-white hover:border-primary-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-10 w-10 rounded-xl ${method.accent} text-white`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {method.label}
                      </p>
                      <p className="text-xs text-ink-300">{method.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold uppercase tracking-[0.2em] ${
                      activePayment === method.id
                        ? 'text-primary-600'
                        : 'text-ink-300'
                    }`}
                  >
                    {activePayment === method.id ? 'Selected' : 'Select'}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-500">
                <span>Tax ({Math.round(taxRateSetting * 100)}%)</span>
                <span>{formatCurrency(totals.tax)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-500">
                <span>Discount</span>
                <span>- {formatCurrency(totals.discount)}</span>
              </div>
              <div className="flex items-center justify-between text-lg font-semibold text-ink-900">
                <span>Total</span>
                <span>{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              <button
                onClick={handleCharge}
                disabled={cart.length === 0}
                className="w-full rounded-2xl bg-primary-500 px-4 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-22px_rgba(242,79,11,0.75)] transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Charge {formatCurrency(totals.total)}
              </button>
              <button
                onClick={clearCart}
                className="w-full rounded-2xl border border-ink-100 bg-white px-4 py-3 text-sm font-semibold text-ink-500"
              >
                Clear cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function OrdersView() {
  const { data: recentOrders, loading, error } = useOrdersData()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <SectionCard
        title="Orders & Fulfillment"
        subtitle="Recent tickets and queue status"
        action="Create order"
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {loading ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              Loading orders...
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
              {error}
            </div>
          ) : null}
          {!loading &&
            !error &&
            recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-ink-900">
                    Ticket #{order.id}
                  </p>
                  <p className="text-xs text-ink-300">
                    {order.items} items · {order.time}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      orderStatusStyles[order.status]
                    }`}
                  >
                    {order.status}
                  </span>
                  <span className="text-sm font-semibold text-ink-900">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>
            ))}
        </div>

        <div className="rounded-2xl border border-ink-100 bg-ink-50/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            Fulfillment
          </p>
          <h3 className="mt-2 text-lg font-semibold text-ink-900">
            Kitchen queue status
          </h3>
          <div className="mt-4 space-y-4 text-sm text-ink-500">
            <div className="flex items-center justify-between">
              <span>In progress</span>
              <span className="font-semibold text-ink-900">3</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Waiting pickup</span>
              <span className="font-semibold text-ink-900">5</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Avg prep time</span>
              <span className="font-semibold text-ink-900">4m 12s</span>
            </div>
            <div className="rounded-xl border border-primary-100 bg-white px-3 py-3 text-xs text-primary-600">
              Next batch closes in 3 minutes
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function InventoryView() {
  const { data: inventoryHighlights, loading, error } = useInventoryData()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <SectionCard
        title="Inventory Health"
        subtitle="Live stock and reorder alerts"
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Total SKUs', value: '218' },
          { label: 'Low stock', value: '8' },
          { label: 'Transfers', value: '2 pending' },
        ].map((tile) => (
          <div
            key={tile.label}
            className="rounded-2xl border border-ink-100 bg-ink-50/80 px-4 py-3"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
              {tile.label}
            </p>
            <p className="mt-2 text-xl font-semibold text-ink-900">
              {tile.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        {loading ? (
          <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
            Loading inventory...
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
            {error}
          </div>
        ) : null}
        {!loading &&
          !error &&
          inventoryHighlights.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-2xl border border-ink-100 bg-white px-4 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {item.name}
                </p>
                <p className="text-xs text-ink-300">{item.target}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-ink-900">
                  {item.stock}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    inventoryStatusStyles[item.status]
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </div>
          ))}
      </div>
    </section>
  )
}

function CustomersView() {
  const { data: customers, loading, error } = useCustomerData()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <SectionCard title="Customer Pulse" subtitle="Loyalty and visit snapshots" />

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {loading ? (
          <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
            Loading customers...
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
            {error}
          </div>
        ) : null}
        {!loading &&
          !error &&
          customers.map((customer) => (
            <div
              key={customer.id}
              className="rounded-2xl border border-ink-100 bg-white px-5 py-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink-900">
                    {customer.name}
                  </p>
                  <p className="text-xs text-ink-300">
                    {customer.email ?? customer.phone ?? 'No contact details'}
                  </p>
                </div>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600">
                  {customer.tag}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm text-ink-500">
                <span>Recent spend</span>
                <span className="font-semibold text-ink-900">Unavailable</span>
              </div>
            </div>
          ))}
      </div>
    </section>
  )
}

function ReportsView() {
  const { data: reportStats, loading, error } = useReportData()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <SectionCard title="Performance Reports" subtitle="Today vs yesterday" />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
            Loading reports...
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
            {error}
          </div>
        ) : null}
        {!loading &&
          !error &&
          reportStats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-ink-100 bg-white px-4 py-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
                {stat.label}
              </p>
              <p className="mt-2 text-xl font-semibold text-ink-900">
                {formatCurrency(stat.value)}
              </p>
              <p
                className={`mt-1 text-xs font-semibold ${
                  stat.change.startsWith('+')
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}
              >
                {stat.change} vs yesterday
              </p>
            </div>
          ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-ink-100 bg-gradient-to-br from-primary-50 via-white to-ink-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
            Sales flow
          </p>
          <div className="mt-4 grid gap-3">
            {[
              { label: 'Morning rush', value: '42%' },
              { label: 'Lunch break', value: '31%' },
              { label: 'Afternoon', value: '27%' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-ink-500"
              >
                <span>{row.label}</span>
                <span className="font-semibold text-ink-900">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            Channel mix
          </p>
          <div className="mt-4 space-y-3 text-sm text-ink-500">
            {[
              { label: 'In-store', value: '68%' },
              { label: 'Takeaway', value: '22%' },
              { label: 'Delivery', value: '10%' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span>{row.label}</span>
                <span className="font-semibold text-ink-900">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function SettingsView() {
  const { data: settingsCards, loading, error } = useSettingsData()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <SectionCard title="Settings & Devices" subtitle="Configure tax, receipts, and team access" />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
            Loading settings...
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
            {error}
          </div>
        ) : null}
        {!loading &&
          !error &&
          settingsCards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-ink-100 bg-white px-5 py-4"
            >
              <p className="text-sm font-semibold text-ink-900">{card.title}</p>
              <p className="mt-2 text-xs text-ink-300">{card.detail}</p>
            </div>
          ))}
      </div>
    </section>
  )
}

const formInputStyles =
  'w-full rounded-2xl border border-ink-100 bg-white px-4 py-2 text-sm text-ink-700 shadow-sm outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100'
const formTextareaStyles =
  'min-h-[110px] w-full rounded-2xl border border-ink-100 bg-white px-4 py-2 text-sm text-ink-700 shadow-sm outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100'
const primaryButtonStyles =
  'rounded-full bg-primary-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_30px_-20px_rgba(242,79,11,0.6)] transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryButtonStyles =
  'rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-600 transition hover:border-primary-300'
const ghostButtonStyles =
  'rounded-full border border-ink-100 bg-white px-4 py-2 text-sm font-semibold text-ink-500 transition hover:border-primary-200 hover:text-primary-600'
const dangerButtonStyles =
  'rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-600 transition hover:border-rose-300'

function FormField({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-ink-200">
      <span>{label}</span>
      {children}
      {hint ? (
        <span className="text-[0.7rem] font-medium normal-case tracking-normal text-ink-300">
          {hint}
        </span>
      ) : null}
    </label>
  )
}

function StatusCard({
  tone,
  children,
}: {
  tone: 'loading' | 'error' | 'empty'
  children: ReactNode
}) {
  const toneStyles = {
    loading: 'border-ink-100 bg-ink-50/80 text-ink-300',
    error: 'border-rose-100 bg-rose-50 text-rose-600',
    empty: 'border-dashed border-ink-100 bg-ink-50/80 text-ink-300',
  }

  return (
    <div className={`rounded-2xl border p-6 text-sm ${toneStyles[tone]}`}>
      {children}
    </div>
  )
}

function AdminView() {
  const queryClient = useQueryClient()
  const { activeTab, setActiveTab } = useAdminStore()
  const productsQuery = useAdminProducts()
  const categoriesQuery = useAdminCategories()
  const unitsQuery = useAdminUnits()
  const outletsQuery = useAdminOutlets()
  const warehousesQuery = useAdminWarehouses()
  const inventoryQuery = useAdminInventory()

  const products = (productsQuery.data ?? []) as AdminProduct[]
  const categories = (categoriesQuery.data ?? []) as AdminCategory[]
  const units = (unitsQuery.data ?? []) as AdminUnit[]
  const outlets = (outletsQuery.data ?? []) as AdminOutlet[]
  const warehouses = (warehousesQuery.data ?? []) as AdminWarehouse[]
  const inventoryData = (inventoryQuery.data ?? []) as AdminInventory[]

  const [selectedProductId, setSelectedProductId] = useState('')

  useEffect(() => {
    if (products.length === 0) {
      setSelectedProductId('')
      return
    }

    if (!selectedProductId || !products.some((item) => item.id === selectedProductId)) {
      setSelectedProductId(products[0].id)
    }
  }, [products, selectedProductId])

  const productUnitsQuery = useQuery({
    queryKey: ['admin-product-units', selectedProductId],
    queryFn: () => api.listProductUnits(selectedProductId),
    enabled: Boolean(selectedProductId),
  })
  const productUnits = (productUnitsQuery.data ?? []) as AdminProductUnit[]

  const categoryMap = useMemo(
    () => new Map(categories.map((item) => [item.id, item])),
    [categories]
  )
  const unitMap = useMemo(
    () => new Map(units.map((item) => [item.id, item])),
    [units]
  )
  const outletMap = useMemo(
    () => new Map(outlets.map((item) => [item.id, item])),
    [outlets]
  )
  const warehouseMap = useMemo(
    () => new Map(warehouses.map((item) => [item.id, item])),
    [warehouses]
  )
  const productMap = useMemo(
    () => new Map(products.map((item) => [item.id, item])),
    [products]
  )

  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(
    EMPTY_CATEGORY_FORM
  )
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)

  const [unitForm, setUnitForm] = useState<UnitFormState>(EMPTY_UNIT_FORM)
  const [editingUnit, setEditingUnit] = useState<AdminUnit | null>(null)
  const [unitError, setUnitError] = useState<string | null>(null)

  const [outletForm, setOutletForm] = useState<OutletFormState>(EMPTY_OUTLET_FORM)
  const [editingOutlet, setEditingOutlet] = useState<AdminOutlet | null>(null)
  const [outletError, setOutletError] = useState<string | null>(null)

  const [warehouseForm, setWarehouseForm] = useState<WarehouseFormState>(
    EMPTY_WAREHOUSE_FORM
  )
  const [editingWarehouse, setEditingWarehouse] = useState<AdminWarehouse | null>(null)
  const [warehouseError, setWarehouseError] = useState<string | null>(null)

  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM)
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null)
  const [productError, setProductError] = useState<string | null>(null)

  const [inventoryForm, setInventoryForm] = useState<InventoryFormState>(
    EMPTY_INVENTORY_FORM
  )
  const [editingInventory, setEditingInventory] = useState<AdminInventory | null>(null)
  const [inventoryError, setInventoryError] = useState<string | null>(null)

  const [productUnitForm, setProductUnitForm] = useState<ProductUnitFormState>(
    EMPTY_PRODUCT_UNIT_FORM
  )
  const [productUnitError, setProductUnitError] = useState<string | null>(null)

  const resetCategoryForm = () => {
    setCategoryForm(EMPTY_CATEGORY_FORM)
    setEditingCategory(null)
    setCategoryError(null)
  }

  const resetUnitForm = () => {
    setUnitForm(EMPTY_UNIT_FORM)
    setEditingUnit(null)
    setUnitError(null)
  }

  const resetOutletForm = () => {
    setOutletForm(EMPTY_OUTLET_FORM)
    setEditingOutlet(null)
    setOutletError(null)
  }

  const resetWarehouseForm = () => {
    setWarehouseForm(EMPTY_WAREHOUSE_FORM)
    setEditingWarehouse(null)
    setWarehouseError(null)
  }

  const resetProductForm = () => {
    setProductForm(EMPTY_PRODUCT_FORM)
    setEditingProduct(null)
    setProductError(null)
  }

  const resetInventoryForm = () => {
    setInventoryForm(EMPTY_INVENTORY_FORM)
    setEditingInventory(null)
    setInventoryError(null)
  }

  const resetProductUnitForm = () => {
    setProductUnitForm(EMPTY_PRODUCT_UNIT_FORM)
    setProductUnitError(null)
  }

  const invalidate = (key: string) =>
    queryClient.invalidateQueries({ queryKey: [key] })
  const invalidateProductUnits = () =>
    queryClient.invalidateQueries({
      queryKey: ['admin-product-units', selectedProductId],
    })

  const formatMoney = (value: string | number) => {
    const numeric = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(numeric) ? formatCurrency(numeric) : String(value)
  }

  const createCategoryMutation = useMutation({
    mutationFn: api.createCategory,
    onSuccess: () => {
      invalidate('admin-categories')
      resetCategoryForm()
    },
  })

  const updateCategoryMutation = useMutation({
    mutationFn: api.updateCategory,
    onSuccess: () => {
      invalidate('admin-categories')
      resetCategoryForm()
    },
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: () => {
      invalidate('admin-categories')
      if (editingCategory) {
        resetCategoryForm()
      }
    },
  })

  const createUnitMutation = useMutation({
    mutationFn: api.createUnit,
    onSuccess: () => {
      invalidate('admin-units')
      resetUnitForm()
    },
  })

  const updateUnitMutation = useMutation({
    mutationFn: api.updateUnit,
    onSuccess: () => {
      invalidate('admin-units')
      resetUnitForm()
    },
  })

  const deleteUnitMutation = useMutation({
    mutationFn: api.deleteUnit,
    onSuccess: () => {
      invalidate('admin-units')
      if (editingUnit) {
        resetUnitForm()
      }
    },
  })

  const createOutletMutation = useMutation({
    mutationFn: api.createOutlet,
    onSuccess: () => {
      invalidate('admin-outlets')
      resetOutletForm()
    },
  })

  const updateOutletMutation = useMutation({
    mutationFn: api.updateOutlet,
    onSuccess: () => {
      invalidate('admin-outlets')
      resetOutletForm()
    },
  })

  const deleteOutletMutation = useMutation({
    mutationFn: api.deleteOutlet,
    onSuccess: () => {
      invalidate('admin-outlets')
      if (editingOutlet) {
        resetOutletForm()
      }
    },
  })

  const createWarehouseMutation = useMutation({
    mutationFn: api.createWarehouse,
    onSuccess: () => {
      invalidate('admin-warehouses')
      resetWarehouseForm()
    },
  })

  const updateWarehouseMutation = useMutation({
    mutationFn: api.updateWarehouse,
    onSuccess: () => {
      invalidate('admin-warehouses')
      resetWarehouseForm()
    },
  })

  const deleteWarehouseMutation = useMutation({
    mutationFn: api.deleteWarehouse,
    onSuccess: () => {
      invalidate('admin-warehouses')
      if (editingWarehouse) {
        resetWarehouseForm()
      }
    },
  })

  const createProductMutation = useMutation({
    mutationFn: api.createAdminProduct,
    onSuccess: () => {
      invalidate('admin-products')
      resetProductForm()
    },
  })

  const updateProductMutation = useMutation({
    mutationFn: api.updateAdminProduct,
    onSuccess: () => {
      invalidate('admin-products')
      resetProductForm()
    },
  })

  const deleteProductMutation = useMutation({
    mutationFn: api.deleteAdminProduct,
    onSuccess: () => {
      invalidate('admin-products')
      if (editingProduct) {
        resetProductForm()
      }
    },
  })

  const createInventoryMutation = useMutation({
    mutationFn: api.createInventory,
    onSuccess: () => {
      invalidate('admin-inventory')
      resetInventoryForm()
    },
  })

  const updateInventoryMutation = useMutation({
    mutationFn: api.updateInventory,
    onSuccess: () => {
      invalidate('admin-inventory')
      resetInventoryForm()
    },
  })

  const deleteInventoryMutation = useMutation({
    mutationFn: api.deleteInventory,
    onSuccess: () => {
      invalidate('admin-inventory')
      if (editingInventory) {
        resetInventoryForm()
      }
    },
  })

  const createProductUnitMutation = useMutation({
    mutationFn: api.createProductUnit,
    onSuccess: () => {
      invalidateProductUnits()
      resetProductUnitForm()
    },
  })

  const deleteProductUnitMutation = useMutation({
    mutationFn: api.deleteProductUnit,
    onSuccess: () => {
      invalidateProductUnits()
    },
  })

  const handleCategoryEdit = (category: AdminCategory) => {
    setEditingCategory(category)
    setCategoryForm({
      name: category.name,
      description: category.description ?? '',
    })
    setCategoryError(null)
  }

  const handleUnitEdit = (unit: AdminUnit) => {
    setEditingUnit(unit)
    setUnitForm({ name: unit.name, abbreviation: unit.abbreviation })
    setUnitError(null)
  }

  const handleOutletEdit = (outlet: AdminOutlet) => {
    setEditingOutlet(outlet)
    setOutletForm({ name: outlet.name, address: outlet.address ?? '' })
    setOutletError(null)
  }

  const handleWarehouseEdit = (warehouse: AdminWarehouse) => {
    setEditingWarehouse(warehouse)
    setWarehouseForm({
      outletId: warehouse.outletId ?? '',
      code: warehouse.code,
      name: warehouse.name,
    })
    setWarehouseError(null)
  }

  const handleProductEdit = (product: AdminProduct) => {
    let variantAttributes = ''
    if (product.variantAttributes) {
      try {
        variantAttributes = JSON.stringify(product.variantAttributes, null, 2)
      } catch {
        variantAttributes = ''
      }
    }

    setEditingProduct(product)
    setProductForm({
      sku: product.sku,
      name: product.name,
      barcode: product.barcode ?? '',
      description: product.description ?? '',
      categoryId: product.categoryId,
      baseUnitId: product.baseUnitId,
      parentProductId: product.parentProductId ?? '',
      variantAttributes,
      cogs: product.cogs ? String(product.cogs) : '',
      price: product.price ? String(product.price) : '',
      taxRate: product.taxRate ? String(product.taxRate) : '',
      taxInclusive: Boolean(product.taxInclusive),
      isActive: product.isActive ?? true,
    })
    setProductError(null)
  }

  const handleInventoryEdit = (item: AdminInventory) => {
    setEditingInventory(item)
    setInventoryForm({
      productId: item.productId,
      outletId: item.outletId,
      warehouseId: item.warehouseId ?? '',
      currentStock: String(item.currentStock),
      minThreshold: item.minThreshold ? String(item.minThreshold) : '',
    })
    setInventoryError(null)
  }

  const handleCategorySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCategoryError(null)
    const name = categoryForm.name.trim()

    if (!name) {
      setCategoryError('Category name is required.')
      return
    }

    const payload = {
      name,
      description: categoryForm.description.trim() || undefined,
    }

    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data: payload })
      return
    }

    createCategoryMutation.mutate(payload)
  }

  const handleUnitSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setUnitError(null)

    const name = unitForm.name.trim()
    const abbreviation = unitForm.abbreviation.trim()

    if (!name || !abbreviation) {
      setUnitError('Unit name and abbreviation are required.')
      return
    }

    const payload = { name, abbreviation }

    if (editingUnit) {
      updateUnitMutation.mutate({ id: editingUnit.id, data: payload })
      return
    }

    createUnitMutation.mutate(payload)
  }

  const handleOutletSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setOutletError(null)

    const name = outletForm.name.trim()
    if (!name) {
      setOutletError('Outlet name is required.')
      return
    }

    const payload = {
      name,
      address: outletForm.address.trim() || undefined,
    }

    if (editingOutlet) {
      updateOutletMutation.mutate({ id: editingOutlet.id, data: payload })
      return
    }

    createOutletMutation.mutate(payload)
  }

  const handleWarehouseSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setWarehouseError(null)

    const name = warehouseForm.name.trim()
    const code = warehouseForm.code.trim()

    if (!name || !code) {
      setWarehouseError('Warehouse name and code are required.')
      return
    }

    const payload = {
      outletId: warehouseForm.outletId || undefined,
      code,
      name,
    }

    if (editingWarehouse) {
      updateWarehouseMutation.mutate({ id: editingWarehouse.id, data: payload })
      return
    }

    createWarehouseMutation.mutate(payload)
  }

  const handleProductSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProductError(null)

    const sku = productForm.sku.trim()
    const name = productForm.name.trim()
    const categoryId = productForm.categoryId
    const baseUnitId = productForm.baseUnitId

    if (!sku || !name || !categoryId || !baseUnitId) {
      setProductError('SKU, name, category, and base unit are required.')
      return
    }

    const cogsValue = Number(productForm.cogs)
    const priceValue = Number(productForm.price)

    if (!Number.isFinite(cogsValue) || !Number.isFinite(priceValue)) {
      setProductError('COGS and price must be valid numbers.')
      return
    }

    if (productForm.taxRate.trim()) {
      const taxRateValue = Number(productForm.taxRate)
      if (!Number.isFinite(taxRateValue)) {
        setProductError('Tax rate must be a valid number.')
        return
      }
    }

    let variantAttributesPayload: unknown | null | undefined
    const variantRaw = productForm.variantAttributes.trim()

    if (variantRaw) {
      try {
        variantAttributesPayload = JSON.parse(variantRaw)
      } catch {
        setProductError('Variant attributes must be valid JSON.')
        return
      }
    } else if (editingProduct) {
      variantAttributesPayload = null
    }

    const payload: Record<string, unknown> = {
      sku,
      name,
      barcode: productForm.barcode.trim() || undefined,
      description: productForm.description.trim() || undefined,
      categoryId,
      baseUnitId,
      parentProductId: productForm.parentProductId || undefined,
      cogs: productForm.cogs.trim(),
      price: productForm.price.trim(),
      taxRate: productForm.taxRate.trim() || undefined,
      taxInclusive: productForm.taxInclusive,
      isActive: productForm.isActive,
    }

    if (variantAttributesPayload !== undefined) {
      payload.variantAttributes = variantAttributesPayload
    }

    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data: payload })
      return
    }

    createProductMutation.mutate(payload)
  }

  const handleInventorySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setInventoryError(null)

    const currentStockValue = Number(inventoryForm.currentStock)

    if (!Number.isFinite(currentStockValue)) {
      setInventoryError('Current stock must be a number.')
      return
    }

    const minThresholdRaw = inventoryForm.minThreshold.trim()
    const minThresholdValue = minThresholdRaw ? Number(minThresholdRaw) : undefined

    if (minThresholdRaw && !Number.isFinite(minThresholdValue)) {
      setInventoryError('Min threshold must be a number.')
      return
    }

    if (!editingInventory) {
      if (!inventoryForm.productId || !inventoryForm.outletId) {
        setInventoryError('Product and outlet are required.')
        return
      }

      createInventoryMutation.mutate({
        productId: inventoryForm.productId,
        outletId: inventoryForm.outletId,
        warehouseId: inventoryForm.warehouseId || undefined,
        currentStock: currentStockValue,
        minThreshold: minThresholdValue,
      })
      return
    }

    updateInventoryMutation.mutate({
      id: editingInventory.id,
      data: {
        currentStock: currentStockValue,
        minThreshold: minThresholdValue,
        warehouseId: inventoryForm.warehouseId || undefined,
      },
    })
  }

  const handleProductUnitSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProductUnitError(null)

    if (!selectedProductId) {
      setProductUnitError('Select a product before adding units.')
      return
    }

    if (!productUnitForm.unitId) {
      setProductUnitError('Unit is required.')
      return
    }

    const conversionValue = Number(productUnitForm.conversionRate)
    if (!Number.isFinite(conversionValue)) {
      setProductUnitError('Conversion rate must be a valid number.')
      return
    }

    createProductUnitMutation.mutate({
      productId: selectedProductId,
      unitId: productUnitForm.unitId,
      conversionRate: productUnitForm.conversionRate.trim(),
      isBase: productUnitForm.isBase,
    })
  }

  const handleNewEntry = () => {
    switch (activeTab) {
      case 'categories':
        resetCategoryForm()
        break
      case 'units':
        resetUnitForm()
        break
      case 'outlets':
        resetOutletForm()
        break
      case 'warehouses':
        resetWarehouseForm()
        break
      case 'products':
        resetProductForm()
        break
      case 'inventory':
        resetInventoryForm()
        break
      case 'product-units':
        resetProductUnitForm()
        break
    }
  }

  const tabs = [
    { id: 'products', label: 'Products' },
    { id: 'product-units', label: 'Product Units' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'categories', label: 'Categories' },
    { id: 'units', label: 'Units' },
    { id: 'outlets', label: 'Outlets' },
    { id: 'warehouses', label: 'Warehouses' },
  ] as const

  const renderCategories = () => {
    const isSaving =
      createCategoryMutation.isPending || updateCategoryMutation.isPending

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {categoriesQuery.isPending ? (
            <StatusCard tone="loading">Loading categories...</StatusCard>
          ) : null}
          {categoriesQuery.isError ? (
            <StatusCard tone="error">
              {(categoriesQuery.error as Error).message}
            </StatusCard>
          ) : null}
          {!categoriesQuery.isPending &&
          !categoriesQuery.isError &&
          categories.length === 0 ? (
            <StatusCard tone="empty">No categories yet.</StatusCard>
          ) : null}
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {category.name}
                </p>
                <p className="text-xs text-ink-300">
                  {category.description || 'No description'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCategoryEdit(category)}
                  className={ghostButtonStyles}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete ${category.name}?`)) {
                      return
                    }
                    deleteCategoryMutation.mutate(category.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteCategoryMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingCategory ? 'Edit category' : 'New category'}
          </p>
          <form onSubmit={handleCategorySubmit} className="mt-4 grid gap-4">
            <FormField label="Category name">
              <input
                value={categoryForm.name}
                onChange={(event) =>
                  setCategoryForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="Coffee"
              />
            </FormField>
            <FormField label="Description" hint="Optional">
              <textarea
                value={categoryForm.description}
                onChange={(event) =>
                  setCategoryForm((prev) => ({
                    ...prev,
                    description: event.target.value,
                  }))
                }
                className={formTextareaStyles}
                placeholder="Hot and iced drinks"
              />
            </FormField>
            {categoryError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {categoryError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving}
              >
                {editingCategory ? 'Save category' : 'Create category'}
              </button>
              {editingCategory ? (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderUnits = () => {
    const isSaving = createUnitMutation.isPending || updateUnitMutation.isPending

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {unitsQuery.isPending ? (
            <StatusCard tone="loading">Loading units...</StatusCard>
          ) : null}
          {unitsQuery.isError ? (
            <StatusCard tone="error">{(unitsQuery.error as Error).message}</StatusCard>
          ) : null}
          {!unitsQuery.isPending && !unitsQuery.isError && units.length === 0 ? (
            <StatusCard tone="empty">No units configured.</StatusCard>
          ) : null}
          {units.map((unit) => (
            <div
              key={unit.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">{unit.name}</p>
                <p className="text-xs text-ink-300">{unit.abbreviation}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitEdit(unit)}
                  className={ghostButtonStyles}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete ${unit.name}?`)) {
                      return
                    }
                    deleteUnitMutation.mutate(unit.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteUnitMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingUnit ? 'Edit unit' : 'New unit'}
          </p>
          <form onSubmit={handleUnitSubmit} className="mt-4 grid gap-4">
            <FormField label="Unit name">
              <input
                value={unitForm.name}
                onChange={(event) =>
                  setUnitForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="Piece"
              />
            </FormField>
            <FormField label="Abbreviation">
              <input
                value={unitForm.abbreviation}
                onChange={(event) =>
                  setUnitForm((prev) => ({
                    ...prev,
                    abbreviation: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="pc"
              />
            </FormField>
            {unitError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {unitError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving}
              >
                {editingUnit ? 'Save unit' : 'Create unit'}
              </button>
              {editingUnit ? (
                <button
                  type="button"
                  onClick={resetUnitForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderOutlets = () => {
    const isSaving =
      createOutletMutation.isPending || updateOutletMutation.isPending

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {outletsQuery.isPending ? (
            <StatusCard tone="loading">Loading outlets...</StatusCard>
          ) : null}
          {outletsQuery.isError ? (
            <StatusCard tone="error">{(outletsQuery.error as Error).message}</StatusCard>
          ) : null}
          {!outletsQuery.isPending && !outletsQuery.isError && outlets.length === 0 ? (
            <StatusCard tone="empty">No outlets yet.</StatusCard>
          ) : null}
          {outlets.map((outlet) => (
            <div
              key={outlet.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">{outlet.name}</p>
                <p className="text-xs text-ink-300">
                  {outlet.address || 'Address not set'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOutletEdit(outlet)}
                  className={ghostButtonStyles}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete ${outlet.name}?`)) {
                      return
                    }
                    deleteOutletMutation.mutate(outlet.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteOutletMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingOutlet ? 'Edit outlet' : 'New outlet'}
          </p>
          <form onSubmit={handleOutletSubmit} className="mt-4 grid gap-4">
            <FormField label="Outlet name">
              <input
                value={outletForm.name}
                onChange={(event) =>
                  setOutletForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="Main outlet"
              />
            </FormField>
            <FormField label="Address" hint="Optional">
              <input
                value={outletForm.address}
                onChange={(event) =>
                  setOutletForm((prev) => ({
                    ...prev,
                    address: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="Central district"
              />
            </FormField>
            {outletError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {outletError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving}
              >
                {editingOutlet ? 'Save outlet' : 'Create outlet'}
              </button>
              {editingOutlet ? (
                <button
                  type="button"
                  onClick={resetOutletForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderWarehouses = () => {
    const isSaving =
      createWarehouseMutation.isPending || updateWarehouseMutation.isPending

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {warehousesQuery.isPending ? (
            <StatusCard tone="loading">Loading warehouses...</StatusCard>
          ) : null}
          {warehousesQuery.isError ? (
            <StatusCard tone="error">
              {(warehousesQuery.error as Error).message}
            </StatusCard>
          ) : null}
          {!warehousesQuery.isPending &&
          !warehousesQuery.isError &&
          warehouses.length === 0 ? (
            <StatusCard tone="empty">No warehouses yet.</StatusCard>
          ) : null}
          {warehouses.map((warehouse) => (
            <div
              key={warehouse.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {warehouse.name}
                </p>
                <p className="text-xs text-ink-300">
                  {warehouse.code} ·{' '}
                  {warehouse.outletId
                    ? outletMap.get(warehouse.outletId)?.name ?? 'Unknown outlet'
                    : 'Unassigned'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleWarehouseEdit(warehouse)}
                  className={ghostButtonStyles}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete ${warehouse.name}?`)) {
                      return
                    }
                    deleteWarehouseMutation.mutate(warehouse.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteWarehouseMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingWarehouse ? 'Edit warehouse' : 'New warehouse'}
          </p>
          <form onSubmit={handleWarehouseSubmit} className="mt-4 grid gap-4">
            <FormField label="Outlet" hint="Optional">
              <select
                value={warehouseForm.outletId}
                onChange={(event) =>
                  setWarehouseForm((prev) => ({
                    ...prev,
                    outletId: event.target.value,
                  }))
                }
                className={formInputStyles}
              >
                <option value="">Unassigned</option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Warehouse code">
              <input
                value={warehouseForm.code}
                onChange={(event) =>
                  setWarehouseForm((prev) => ({
                    ...prev,
                    code: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="WH-001"
              />
            </FormField>
            <FormField label="Warehouse name">
              <input
                value={warehouseForm.name}
                onChange={(event) =>
                  setWarehouseForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="Main storage"
              />
            </FormField>
            {warehouseError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {warehouseError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving}
              >
                {editingWarehouse ? 'Save warehouse' : 'Create warehouse'}
              </button>
              {editingWarehouse ? (
                <button
                  type="button"
                  onClick={resetWarehouseForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderProducts = () => {
    const isSaving =
      createProductMutation.isPending || updateProductMutation.isPending
    const dependenciesMissing = categories.length === 0 || units.length === 0

    return (
      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="flex flex-col gap-3">
          {productsQuery.isPending ? (
            <StatusCard tone="loading">Loading products...</StatusCard>
          ) : null}
          {productsQuery.isError ? (
            <StatusCard tone="error">{(productsQuery.error as Error).message}</StatusCard>
          ) : null}
          {!productsQuery.isPending && !productsQuery.isError && products.length === 0 ? (
            <StatusCard tone="empty">No products yet.</StatusCard>
          ) : null}
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {product.name}
                </p>
                <p className="text-xs text-ink-300">
                  {product.sku} ·{' '}
                  {categoryMap.get(product.categoryId)?.name ?? 'Unassigned'} ·{' '}
                  {formatMoney(product.price)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    product.isActive ?? true
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-ink-50 text-ink-400'
                  }`}
                >
                  {product.isActive ?? true ? 'Active' : 'Inactive'}
                </span>
                <button
                  type="button"
                  onClick={() => handleProductEdit(product)}
                  className={ghostButtonStyles}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete ${product.name}?`)) {
                      return
                    }
                    deleteProductMutation.mutate(product.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteProductMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingProduct ? 'Edit product' : 'New product'}
          </p>
          {dependenciesMissing ? (
            <div className="mt-4">
              <StatusCard tone="empty">
                Add categories and units before creating products.
              </StatusCard>
            </div>
          ) : null}
          <form onSubmit={handleProductSubmit} className="mt-4 grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="SKU">
                <input
                  value={productForm.sku}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      sku: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="COF-001"
                />
              </FormField>
              <FormField label="Product name">
                <input
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      name: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="Citrus espresso"
                />
              </FormField>
              <FormField label="Barcode" hint="Optional">
                <input
                  value={productForm.barcode}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      barcode: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="889900112233"
                />
              </FormField>
              <FormField label="Category">
                <select
                  value={productForm.categoryId}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      categoryId: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Base unit">
                <select
                  value={productForm.baseUnitId}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      baseUnitId: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                >
                  <option value="">Select unit</option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Parent product" hint="Optional">
                <select
                  value={productForm.parentProductId}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      parentProductId: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                >
                  <option value="">No parent</option>
                  {products.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="COGS">
                <input
                  value={productForm.cogs}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      cogs: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="2.50"
                />
              </FormField>
              <FormField label="Selling price">
                <input
                  value={productForm.price}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      price: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="5.00"
                />
              </FormField>
              <FormField label="Tax rate" hint="Percent">
                <input
                  value={productForm.taxRate}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      taxRate: event.target.value,
                    }))
                  }
                  className={formInputStyles}
                  placeholder="8"
                />
              </FormField>
            </div>
            <FormField label="Description" hint="Optional">
              <textarea
                value={productForm.description}
                onChange={(event) =>
                  setProductForm((prev) => ({
                    ...prev,
                    description: event.target.value,
                  }))
                }
                className={formTextareaStyles}
                placeholder="Single origin espresso with citrus notes"
              />
            </FormField>
            <FormField label="Variant attributes" hint="Optional JSON">
              <textarea
                value={productForm.variantAttributes}
                onChange={(event) =>
                  setProductForm((prev) => ({
                    ...prev,
                    variantAttributes: event.target.value,
                  }))
                }
                className={formTextareaStyles}
                placeholder='{"size":"large"}'
              />
            </FormField>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-ink-100 bg-ink-50/70 px-4 py-3 text-sm text-ink-500">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={productForm.taxInclusive}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      taxInclusive: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary-500"
                />
                Tax inclusive
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={productForm.isActive}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      isActive: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary-500"
                />
                Active product
              </label>
            </div>
            {productError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {productError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving || dependenciesMissing}
              >
                {editingProduct ? 'Save product' : 'Create product'}
              </button>
              {editingProduct ? (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderInventory = () => {
    const isSaving =
      createInventoryMutation.isPending || updateInventoryMutation.isPending
    const dependenciesMissing = products.length === 0 || outlets.length === 0

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          {inventoryQuery.isPending ? (
            <StatusCard tone="loading">Loading inventory...</StatusCard>
          ) : null}
          {inventoryQuery.isError ? (
            <StatusCard tone="error">{(inventoryQuery.error as Error).message}</StatusCard>
          ) : null}
          {!inventoryQuery.isPending &&
          !inventoryQuery.isError &&
          inventoryData.length === 0 ? (
            <StatusCard tone="empty">No inventory records yet.</StatusCard>
          ) : null}
          {inventoryData.map((item) => {
            const productName = productMap.get(item.productId)?.name ?? 'Unknown'
            const outletName = outletMap.get(item.outletId)?.name ?? 'Unknown'
            const warehouseName = item.warehouseId
              ? warehouseMap.get(item.warehouseId)?.name ?? 'Unknown'
              : 'Unassigned'
            const minThreshold = item.minThreshold ?? 0
            const isLow = minThreshold > 0 && item.currentStock <= minThreshold

            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-ink-900">
                    {productName}
                  </p>
                  <p className="text-xs text-ink-300">
                    {outletName} · {warehouseName}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink-900">
                    {item.currentStock}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      isLow
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {isLow ? 'Low' : 'Healthy'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleInventoryEdit(item)}
                    className={ghostButtonStyles}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete inventory for ${productName}?`)) {
                        return
                      }
                      deleteInventoryMutation.mutate(item.id)
                    }}
                    className={dangerButtonStyles}
                    disabled={deleteInventoryMutation.isPending}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            {editingInventory ? 'Edit inventory' : 'New inventory'}
          </p>
          {dependenciesMissing ? (
            <div className="mt-4">
              <StatusCard tone="empty">
                Add products and outlets before creating inventory records.
              </StatusCard>
            </div>
          ) : null}
          <form onSubmit={handleInventorySubmit} className="mt-4 grid gap-4">
            <FormField label="Product">
              <select
                value={inventoryForm.productId}
                onChange={(event) =>
                  setInventoryForm((prev) => ({
                    ...prev,
                    productId: event.target.value,
                  }))
                }
                className={`${formInputStyles} ${
                  editingInventory ? 'opacity-60' : ''
                }`}
                disabled={Boolean(editingInventory)}
              >
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Outlet">
              <select
                value={inventoryForm.outletId}
                onChange={(event) =>
                  setInventoryForm((prev) => ({
                    ...prev,
                    outletId: event.target.value,
                  }))
                }
                className={`${formInputStyles} ${
                  editingInventory ? 'opacity-60' : ''
                }`}
                disabled={Boolean(editingInventory)}
              >
                <option value="">Select outlet</option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Warehouse" hint="Optional">
              <select
                value={inventoryForm.warehouseId}
                onChange={(event) =>
                  setInventoryForm((prev) => ({
                    ...prev,
                    warehouseId: event.target.value,
                  }))
                }
                className={formInputStyles}
              >
                <option value="">Unassigned</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Current stock">
              <input
                value={inventoryForm.currentStock}
                onChange={(event) =>
                  setInventoryForm((prev) => ({
                    ...prev,
                    currentStock: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="120"
              />
            </FormField>
            <FormField label="Min threshold" hint="Optional">
              <input
                value={inventoryForm.minThreshold}
                onChange={(event) =>
                  setInventoryForm((prev) => ({
                    ...prev,
                    minThreshold: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="10"
              />
            </FormField>
            {inventoryError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {inventoryError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving || dependenciesMissing}
              >
                {editingInventory ? 'Save inventory' : 'Create inventory'}
              </button>
              {editingInventory ? (
                <button
                  type="button"
                  onClick={resetInventoryForm}
                  className={ghostButtonStyles}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const renderProductUnits = () => {
    const isSaving = createProductUnitMutation.isPending
    const unitsMissing = units.length === 0

    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-ink-100 bg-white px-4 py-4">
            <FormField label="Product focus">
              <select
                value={selectedProductId}
                onChange={(event) => setSelectedProductId(event.target.value)}
                className={formInputStyles}
              >
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          {!selectedProductId ? (
            <StatusCard tone="empty">
              Select a product to view its unit mappings.
            </StatusCard>
          ) : null}
          {selectedProductId && productUnitsQuery.isPending ? (
            <StatusCard tone="loading">Loading product units...</StatusCard>
          ) : null}
          {selectedProductId && productUnitsQuery.isError ? (
            <StatusCard tone="error">
              {(productUnitsQuery.error as Error).message}
            </StatusCard>
          ) : null}
          {selectedProductId &&
          !productUnitsQuery.isPending &&
          !productUnitsQuery.isError &&
          productUnits.length === 0 ? (
            <StatusCard tone="empty">No units mapped yet.</StatusCard>
          ) : null}
          {productUnits.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {unitMap.get(item.unitId)?.name ?? 'Unknown unit'}
                </p>
                <p className="text-xs text-ink-300">
                  Conversion: {item.conversionRate}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    item.isBase
                      ? 'bg-primary-50 text-primary-600'
                      : 'bg-ink-50 text-ink-400'
                  }`}
                >
                  {item.isBase ? 'Base unit' : 'Alt unit'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm('Delete this product unit?')) {
                      return
                    }
                    deleteProductUnitMutation.mutate(item.id)
                  }}
                  className={dangerButtonStyles}
                  disabled={deleteProductUnitMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
            Add unit mapping
          </p>
          {unitsMissing ? (
            <div className="mt-4">
              <StatusCard tone="empty">Add units before mapping products.</StatusCard>
            </div>
          ) : null}
          <form onSubmit={handleProductUnitSubmit} className="mt-4 grid gap-4">
            <FormField label="Unit">
              <select
                value={productUnitForm.unitId}
                onChange={(event) =>
                  setProductUnitForm((prev) => ({
                    ...prev,
                    unitId: event.target.value,
                  }))
                }
                className={formInputStyles}
              >
                <option value="">Select unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Conversion rate">
              <input
                value={productUnitForm.conversionRate}
                onChange={(event) =>
                  setProductUnitForm((prev) => ({
                    ...prev,
                    conversionRate: event.target.value,
                  }))
                }
                className={formInputStyles}
                placeholder="12"
              />
            </FormField>
            <div className="flex items-center gap-2 text-sm text-ink-500">
              <input
                type="checkbox"
                checked={productUnitForm.isBase}
                onChange={(event) =>
                  setProductUnitForm((prev) => ({
                    ...prev,
                    isBase: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-primary-500"
              />
              Set as base unit
            </div>
            {productUnitError ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
                {productUnitError}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButtonStyles}
                disabled={isSaving || unitsMissing}
              >
                Add unit
              </button>
              <button
                type="button"
                onClick={resetProductUnitForm}
                className={ghostButtonStyles}
              >
                Clear
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  const content = (() => {
    switch (activeTab) {
      case 'categories':
        return renderCategories()
      case 'units':
        return renderUnits()
      case 'outlets':
        return renderOutlets()
      case 'warehouses':
        return renderWarehouses()
      case 'inventory':
        return renderInventory()
      case 'product-units':
        return renderProductUnits()
      case 'products':
      default:
        return renderProducts()
    }
  })()

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-ink-900">Admin Hub</h2>
          <p className="text-sm text-ink-300">Master data configuration</p>
        </div>
        <button className={secondaryButtonStyles} onClick={handleNewEntry}>
          New entry
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-primary-500 text-white shadow-[0_12px_28px_-18px_rgba(242,79,11,0.65)]'
                : 'bg-ink-50 text-ink-500 hover:bg-primary-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <AuthBanner />
        {content}
      </div>
    </section>
  )
}

function OrdersFallback() {
  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 text-sm text-ink-300">
      Select a tab to view the section.
    </section>
  )
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-transparent px-6 pb-12 pt-6 text-ink-900">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-6">
          <header className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-50px_rgba(37,24,14,0.4)] backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary-500">
                  Amberline POS
                </p>
                <h1 className="text-3xl font-semibold text-ink-900">
                  Cashier Workspace
                </h1>
                <p className="mt-1 text-sm text-ink-300">
                  09:12 AM · Station 02 · Olivia Park
                </p>
              </div>
              <div className="flex flex-col items-start gap-4 sm:items-end">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-full border border-ink-100 bg-white px-4 py-2 text-sm font-medium text-ink-500">
                    Olivia Park
                  </div>
                  <button className="rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_30px_-18px_rgba(17,17,17,0.6)]">
                    Open drawer
                  </button>
                </div>
                <div className="rounded-2xl border border-ink-100 bg-white px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
                    Shift cash
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-ink-900">
                    {formatCurrency(482.75)}
                  </p>
                  <p className="text-xs text-ink-300">
                    Drawer balanced · 2 cash drops
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Tickets open', value: '6' },
                { label: 'Avg service time', value: '2m 18s' },
                { label: 'Queue length', value: '4' },
              ].map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-2xl border border-ink-100 bg-ink-50/80 px-4 py-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-200">
                    {tile.label}
                  </p>
                  <p className="mt-2 text-xl font-semibold text-ink-900">
                    {tile.value}
                  </p>
                </div>
              ))}
            </div>
          </header>

          <nav className="tab-nav rounded-2xl border border-ink-100 bg-white/85 p-2 shadow-[0_18px_40px_-40px_rgba(37,24,14,0.4)] backdrop-blur">
            <div className="flex gap-2 overflow-x-auto">
              {navItems.map((item) => (
                <NavLink
                  key={item.id}
                  to={item.id === 'cashier' ? '/' : `/${item.id}`}
                  end={item.id === 'cashier'}
                  className={({ isActive }) =>
                    `flex min-w-[140px] flex-1 items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-primary-500 text-white shadow-[0_12px_28px_-18px_rgba(242,79,11,0.65)]'
                        : 'bg-ink-50 text-ink-500 hover:bg-primary-50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{item.label}</span>
                      <span
                        className={`text-[0.6rem] font-semibold uppercase tracking-[0.3em] ${
                          isActive ? 'text-white/70' : 'text-ink-200'
                        }`}
                      >
                        {item.meta}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>

          <main className="flex flex-col gap-6">
            <Routes>
              <Route path="/" element={<CashierView />} />
              <Route path="/orders" element={<OrdersView />} />
              <Route path="/inventory" element={<InventoryView />} />
              <Route path="/customers" element={<CustomersView />} />
              <Route path="/reports" element={<ReportsView />} />
              <Route path="/settings" element={<SettingsView />} />
              <Route path="/admin" element={<AdminView />} />
              <Route path="*" element={<OrdersFallback />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  )
}

export default AppLayout
