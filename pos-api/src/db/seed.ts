import 'dotenv/config'
import { db } from './db'
import { products } from './schema'

async function seed() {
  await db.insert(products).values([
    {
      sku: 'COF-128',
      name: 'Citrus Espresso',
      barcode: '889900112233',
      cogs: '2.1',
      price: '4.9',
      taxRate: '8',
    },
    {
      sku: 'COF-164',
      name: 'Velvet Latte',
      barcode: '889900221144',
      cogs: '2.4',
      price: '5.4',
      taxRate: '8',
    },
    {
      sku: 'BAK-210',
      name: 'Almond Croissant',
      barcode: '889900331155',
      cogs: '1.6',
      price: '3.7',
      taxRate: '8',
    },
  ])

  console.log('Seed complete')
}

seed().catch((error) => {
  console.error(error)
  process.exit(1)
})
