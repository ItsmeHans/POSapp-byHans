import { Injectable } from '@nestjs/common'
import { db } from '../db/db'
import { products } from '../db/schema'

@Injectable()
export class ProductsService {
  async getProducts() {
    const rows = await db.select().from(products).limit(50)

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      price: Number(row.price),
      stock: 0,
      category: row.sku.startsWith('BAK') ? 'Bakery' : 'Coffee',
      sku: row.sku,
    }))
  }
}
