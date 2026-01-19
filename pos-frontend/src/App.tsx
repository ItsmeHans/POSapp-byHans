import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router'
import { useAdminStore } from './store/adminStore'
import {
  useAdminCategories,
  useAdminOutlets,
  useAdminProducts,
  useAdminUnits,
  useAdminWarehouses,
} from './hooks/useAdminQueries'
import { AuthBanner } from './components/AuthBanner'
import './App.css'

type Product = {
  id: string
  name: string
  price: number
  stock: number
  category: string
  sku: string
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
  name: string
  visits: number
  spend: number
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

const navItems = [
  { id: 'cashier', label: 'Cashier', meta: 'Live' },
  { id: 'orders', label: 'Orders', meta: '8' },
  { id: 'inventory', label: 'Inventory', meta: 'Low' },
  { id: 'customers', label: 'Customers', meta: '124' },
  { id: 'reports', label: 'Reports', meta: 'Today' },
  { id: 'settings', label: 'Settings', meta: '6' },
  { id: 'admin', label: 'Admin', meta: 'Master' },
]

const categories = ['All', 'Coffee', 'Bakery', 'Savory', 'Cold', 'Bundles']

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

function usePosData() {
  return useApiData('/api/products', [] as Product[])
}

function useOrdersData() {
  return useApiData('/api/orders', [] as Order[])
}

function useInventoryData() {
  return useApiData('/api/inventory', [] as InventoryItem[])
}

function useCustomerData() {
  return useApiData('/api/customers', [] as Customer[])
}

function useReportData() {
  return useApiData('/api/reports', [] as ReportStat[])
}

function useSettingsData() {
  return useApiData('/api/settings', [] as SettingsCard[])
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
  const { data: products, loading, error } = usePosData()
  const [activeCategory, setActiveCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [activePayment, setActivePayment] = useState('cash')
  const [cart, setCart] = useState([
    { id: 'p1', name: 'Citrus Espresso', price: 4.9, qty: 2 },
    { id: 'p4', name: 'Almond Croissant', price: 3.7, qty: 1 },
    { id: 'p8', name: 'Summer Tonic', price: 4.6, qty: 1 },
  ])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === 'All' || product.category === activeCategory
      const matchesQuery = product.name
        .toLowerCase()
        .includes(query.toLowerCase())
      return matchesCategory && matchesQuery
    })
  }, [activeCategory, query, products])

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0)
  const tax = subtotal * 0.08
  const discount = subtotal * 0.05
  const total = subtotal + tax - discount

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

  const addToCart = (id: string) => {
    const product = products.find((item) => item.id === id)
    if (!product) return

    setCart((prev) => {
      const existing = prev.find((item) => item.id === id)
      if (existing) {
        return prev.map((item) =>
          item.id === id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [...prev, { id, name: product.name, price: product.price, qty: 1 }]
    })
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
        <label className="flex w-full max-w-xs items-center gap-2 rounded-full border border-ink-100 bg-white px-4 py-2 text-sm text-ink-300 shadow-sm">
          <span className="text-base">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search menu"
            className="w-full bg-transparent text-sm text-ink-700 outline-none placeholder:text-ink-200"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((category) => (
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

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              Loading products...
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
              {error}
            </div>
          ) : null}
          {!loading && !error && filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
              No products found for this filter.
            </div>
          ) : null}
          {!loading &&
            !error &&
            filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product.id)}
                className="group flex flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-primary-200 hover:shadow-[0_20px_40px_-32px_rgba(242,79,11,0.6)]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ink-300">
                    {product.category}
                  </span>
                  <span className="text-xs font-semibold text-ink-200">
                    {product.sku}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-ink-900">
                    {product.name}
                  </h3>
                  <p className="text-sm text-ink-300">
                    {product.stock} in stock
                  </p>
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
                <p className="text-sm text-ink-300">Order #4599</p>
              </div>
              <button className="rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
                Hold
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-ink-100 bg-white px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-ink-300">
                      {formatCurrency(item.price)} each
                    </p>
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
                    <span className="text-sm font-semibold text-ink-900">
                      {formatCurrency(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-4 text-sm text-ink-500">
              Add a note or customer tag for this sale
            </div>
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
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-500">
                <span>Tax (8%)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-500">
                <span>Discount</span>
                <span>- {formatCurrency(discount)}</span>
              </div>
              <div className="flex items-center justify-between text-lg font-semibold text-ink-900">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <button className="mt-6 w-full rounded-2xl bg-primary-500 px-4 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-22px_rgba(242,79,11,0.75)] transition hover:bg-primary-600">
              Charge {formatCurrency(total)}
            </button>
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
              key={customer.name}
              className="rounded-2xl border border-ink-100 bg-white px-5 py-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink-900">
                    {customer.name}
                  </p>
                  <p className="text-xs text-ink-300">
                    {customer.visits} visits this month
                  </p>
                </div>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600">
                  {customer.tag}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm text-ink-500">
                <span>Total spend</span>
                <span className="font-semibold text-ink-900">
                  {formatCurrency(customer.spend)}
                </span>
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

function AdminView() {
  const { activeTab, setActiveTab } = useAdminStore()
  const productsQuery = useAdminProducts()
  const categoriesQuery = useAdminCategories()
  const unitsQuery = useAdminUnits()
  const outletsQuery = useAdminOutlets()
  const warehousesQuery = useAdminWarehouses()

  const tabs = [
    { id: 'products', label: 'Products', query: productsQuery },
    { id: 'categories', label: 'Categories', query: categoriesQuery },
    { id: 'units', label: 'Units', query: unitsQuery },
    { id: 'outlets', label: 'Outlets', query: outletsQuery },
    { id: 'warehouses', label: 'Warehouses', query: warehousesQuery },
  ] as const

  const active = tabs.find((tab) => tab.id === activeTab) ?? tabs[0]

  return (
    <section className="rounded-3xl border border-ink-100 bg-white/80 p-6 shadow-[0_24px_60px_-48px_rgba(37,24,14,0.45)] backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-ink-900">Admin Hub</h2>
          <p className="text-sm text-ink-300">Master data configuration</p>
        </div>
        <button className="rounded-full border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-600">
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
        {active.query.isPending ? (
          <div className="rounded-2xl border border-dashed border-ink-100 bg-ink-50/80 p-6 text-sm text-ink-300">
            Loading {active.label.toLowerCase()}...
          </div>
        ) : null}
        {active.query.isError ? (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-600">
            {(active.query.error as Error).message}
          </div>
        ) : null}
        {active.query.data ? (
          <div className="rounded-2xl border border-ink-100 bg-white px-4 py-4">
            <pre className="whitespace-pre-wrap text-xs text-ink-500">
              {JSON.stringify(active.query.data, null, 2)}
            </pre>
          </div>
        ) : null}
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
