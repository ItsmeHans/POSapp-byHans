import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { inventory } from '../db/schema'

@Injectable()
export class InventoryService {
  list() {
    return db.select().from(inventory)
  }

  create(input: {
    productId: string
    outletId: string
    warehouseId?: string | null
    currentStock: number
    minThreshold?: number
  }) {
    return db
      .insert(inventory)
      .values({
        ...input,
        minThreshold: input.minThreshold ?? 0,
      })
      .returning()
  }

  update(
    id: string,
    input: Partial<{
      currentStock: number
      minThreshold: number
      warehouseId?: string | null
    }>
  ) {
    return db
      .update(inventory)
      .set(input)
      .where(eq(inventory.id, id))
      .returning()
  }

  remove(id: string) {
    return db.delete(inventory).where(eq(inventory.id, id)).returning()
  }
}
