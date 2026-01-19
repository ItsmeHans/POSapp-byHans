import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const authUsers = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  role: text('role', { enum: ['owner', 'cashier'] }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role', { enum: ['owner', 'cashier'] }).notNull(),
  pinHash: text('pin_hash'),
  outletId: uuid('outlet_id').references(() => outlets.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const outlets = pgTable('outlets', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const warehouses = pgTable('warehouses', {
  id: uuid('id').defaultRandom().primaryKey(),
  outletId: uuid('outlet_id').references(() => outlets.id, {
    onDelete: 'cascade',
  }),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const units = pgTable('units', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  abbreviation: text('abbreviation').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const products = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  barcode: text('barcode'),
  description: text('description'),
  categoryId: uuid('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict' }),
  baseUnitId: uuid('base_unit_id')
    .notNull()
    .references(() => units.id, { onDelete: 'restrict' }),
  parentProductId: uuid('parent_product_id').references(() => products.id, {
    onDelete: 'set null',
  }),
  variantAttributes: jsonb('variant_attributes'),
  cogs: numeric('cogs', { precision: 10, scale: 2 }).notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  taxRate: numeric('tax_rate', { precision: 5, scale: 2 }).default('0'),
  taxInclusive: boolean('tax_inclusive').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const productUnits = pgTable('product_units', {
  id: uuid('id').defaultRandom().primaryKey(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  unitId: uuid('unit_id')
    .notNull()
    .references(() => units.id, { onDelete: 'restrict' }),
  conversionRate: numeric('conversion_rate', { precision: 12, scale: 4 }).notNull(),
  isBase: boolean('is_base').default(false).notNull(),
})

export const inventory = pgTable(
  'inventory',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id, { onDelete: 'cascade' }),
    warehouseId: uuid('warehouse_id').references(() => warehouses.id, {
      onDelete: 'set null',
    }),
    currentStock: integer('current_stock').notNull(),
    minThreshold: integer('min_threshold').default(0).notNull(),
  },
  (table) => ({
    productOutletUnique: uniqueIndex('inventory_product_outlet_unique').on(
      table.productId,
      table.outletId
    ),
  })
)

export const inventoryMovements = pgTable('inventory_movements', {
  id: uuid('id').defaultRandom().primaryKey(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'restrict' }),
  outletId: uuid('outlet_id')
    .notNull()
    .references(() => outlets.id, { onDelete: 'cascade' }),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id, {
    onDelete: 'set null',
  }),
  type: text('type', {
    enum: ['sale', 'adjustment', 'transfer_in', 'transfer_out'],
  }).notNull(),
  quantity: integer('quantity').notNull(),
  reason: text('reason'),
  referenceId: uuid('reference_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const shifts = pgTable('shifts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  outletId: uuid('outlet_id')
    .notNull()
    .references(() => outlets.id, { onDelete: 'restrict' }),
  startTime: timestamp('start_time').defaultNow().notNull(),
  endTime: timestamp('end_time'),
  startingCash: numeric('starting_cash', { precision: 10, scale: 2 }).notNull(),
  endingCashActual: numeric('ending_cash_actual', { precision: 10, scale: 2 }),
  status: text('status', { enum: ['open', 'closed'] }).default('open'),
})

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  shiftId: uuid('shift_id').references(() => shifts.id, { onDelete: 'restrict' }),
  outletId: uuid('outlet_id').references(() => outlets.id, { onDelete: 'restrict' }),
  customerId: uuid('customer_id').references(() => customers.id, {
    onDelete: 'set null',
  }),
  subtotal: numeric('subtotal', { precision: 12, scale: 2 }).default('0'),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  tax: numeric('tax', { precision: 12, scale: 2 }).default('0'),
  discount: numeric('discount', { precision: 12, scale: 2 }).default('0'),
  paymentMethod: text('payment_method'),
  paymentStatus: text('payment_status', {
    enum: ['pending', 'paid', 'voided'],
  }).default('pending'),
  syncStatus: text('sync_status', {
    enum: ['queued', 'synced', 'failed'],
  }).default('queued'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const transactionItems = pgTable('transaction_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  transactionId: uuid('transaction_id')
    .notNull()
    .references(() => transactions.id, { onDelete: 'cascade' }),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'restrict' }),
  qty: integer('qty').notNull(),
  priceAtSale: numeric('price_at_sale', { precision: 10, scale: 2 }).notNull(),
  costAtSale: numeric('cost_at_sale', { precision: 10, scale: 2 }).notNull(),
})

export const customers = pgTable('customers', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  action: text('action').notNull(),
  entityId: uuid('entity_id'),
  entityType: text('entity_type').notNull(),
  userId: uuid('user_id'),
  metadata: text('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
