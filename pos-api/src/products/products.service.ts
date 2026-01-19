import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { categories, products } from '../db/schema'

@Injectable()
export class ProductsService {
  async getProducts() {
    const rows = await db
      .select({
        id: products.id,
        name: products.name,
        price: products.price,
        sku: products.sku,
        categoryName: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .limit(50)

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      price: Number(row.price),
      stock: 0,
      category: row.categoryName ?? 'Uncategorized',
      sku: row.sku,
    }))
  }
}
