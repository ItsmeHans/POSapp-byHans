import 'dotenv/config'
import { eq } from 'drizzle-orm'
import { db } from './db'
import { categories, outlets, products, units, warehouses } from './schema'

async function getOrCreateOutlet() {
  const [existing] = await db
    .select({ id: outlets.id })
    .from(outlets)
    .where(eq(outlets.name, 'Main Outlet'))
    .limit(1)

  if (existing) {
    return existing
  }

  const [created] = await db
    .insert(outlets)
    .values({ name: 'Main Outlet', address: 'Central District' })
    .returning({ id: outlets.id })

  if (!created) {
    throw new Error('Failed to seed outlet')
  }

  return created
}

async function getOrCreateUnit() {
  const [existing] = await db
    .select({ id: units.id })
    .from(units)
    .where(eq(units.abbreviation, 'pc'))
    .limit(1)

  if (existing) {
    return existing
  }

  const [created] = await db
    .insert(units)
    .values({ name: 'Piece', abbreviation: 'pc' })
    .returning({ id: units.id })

  if (!created) {
    throw new Error('Failed to seed unit')
  }

  return created
}

async function getOrCreateCategory(name: string, description: string) {
  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.name, name))
    .limit(1)

  if (existing) {
    return existing
  }

  const [created] = await db
    .insert(categories)
    .values({ name, description })
    .returning({ id: categories.id })

  if (!created) {
    throw new Error(`Failed to seed category: ${name}`)
  }

  return created
}

async function getOrCreateWarehouse(outletId: string, code: string, name: string) {
  const [existing] = await db
    .select({ id: warehouses.id })
    .from(warehouses)
    .where(eq(warehouses.code, code))
    .limit(1)

  if (existing) {
    return existing
  }

  const [created] = await db
    .insert(warehouses)
    .values({ outletId, code, name })
    .returning({ id: warehouses.id })

  if (!created) {
    throw new Error(`Failed to seed warehouse: ${code}`)
  }

  return created
}

async function seedProducts(categoryId: string, bakeryCategoryId: string, unitId: string) {
  const productSeeds = [
    {
      sku: 'COF-128',
      name: 'Citrus Espresso',
      barcode: '889900112233',
      description: 'Single origin espresso with citrus notes',
      categoryId,
      baseUnitId: unitId,
      cogs: '2.1',
      price: '4.9',
      taxRate: '8',
      taxInclusive: false,
    },
    {
      sku: 'COF-164',
      name: 'Velvet Latte',
      barcode: '889900221144',
      description: 'Silky latte with microfoam',
      categoryId,
      baseUnitId: unitId,
      cogs: '2.4',
      price: '5.4',
      taxRate: '8',
      taxInclusive: false,
    },
    {
      sku: 'BAK-210',
      name: 'Almond Croissant',
      barcode: '889900331155',
      description: 'Buttery croissant with almond filling',
      categoryId: bakeryCategoryId,
      baseUnitId: unitId,
      cogs: '1.6',
      price: '3.7',
      taxRate: '8',
      taxInclusive: false,
    },
  ]

  for (const product of productSeeds) {
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.sku, product.sku))
      .limit(1)

    if (!existing) {
      await db.insert(products).values(product)
    }
  }
}

async function seed() {
  const outlet = await getOrCreateOutlet()
  const warehouse = await getOrCreateWarehouse(
    outlet.id,
    'WH-MAIN',
    'Main Warehouse'
  )
  const unit = await getOrCreateUnit()
  const coffeeCategory = await getOrCreateCategory(
    'Coffee',
    'Hot and iced coffee'
  )
  const bakeryCategory = await getOrCreateCategory(
    'Bakery',
    'Fresh pastries and breads'
  )

  await seedProducts(coffeeCategory.id, bakeryCategory.id, unit.id)

  await getOrCreateWarehouse(outlet.id, 'WH-SECONDARY', 'Secondary Storage')

  console.log('Seed complete', { outlet, warehouse, unit })
}

seed().catch((error) => {
  console.error(error)
  process.exit(1)
})
