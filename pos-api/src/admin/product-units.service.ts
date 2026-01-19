import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { productUnits } from '../db/schema'

@Injectable()
export class ProductUnitsService {
  listByProduct(productId: string) {
    return db
      .select()
      .from(productUnits)
      .where(eq(productUnits.productId, productId))
  }

  create(input: {
    productId: string
    unitId: string
    conversionRate: string
    isBase?: boolean
  }) {
    return db
      .insert(productUnits)
      .values({ ...input, isBase: input.isBase ?? false })
      .returning()
  }

  remove(id: string) {
    return db
      .delete(productUnits)
      .where(eq(productUnits.id, id))
      .returning()
  }
}
