import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { products } from '../db/schema'

@Injectable()
export class ProductsService {
  list() {
    return db.select().from(products).orderBy(products.name)
  }

  create(input: {
    sku: string
    name: string
    barcode?: string | null
    description?: string | null
    categoryId: string
    baseUnitId: string
    parentProductId?: string | null
    variantAttributes?: unknown
    cogs: string
    price: string
    taxRate?: string
    taxInclusive?: boolean
    isActive?: boolean
  }) {
    return db
      .insert(products)
      .values({
        ...input,
        taxRate: input.taxRate ?? '0',
        taxInclusive: input.taxInclusive ?? false,
        isActive: input.isActive ?? true,
      })
      .returning()
  }

  update(
    id: string,
    input: Partial<{
      sku: string
      name: string
      barcode?: string | null
      description?: string | null
      categoryId: string
      baseUnitId: string
      parentProductId?: string | null
      variantAttributes?: unknown
      cogs: string
      price: string
      taxRate?: string
      taxInclusive?: boolean
      isActive?: boolean
    }>
  ) {
    return db
      .update(products)
      .set(input)
      .where(eq(products.id, id))
      .returning()
  }

  remove(id: string) {
    return db
      .delete(products)
      .where(eq(products.id, id))
      .returning()
  }
}
