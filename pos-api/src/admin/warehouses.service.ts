import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { warehouses } from '../db/schema'

@Injectable()
export class WarehousesService {
  list() {
    return db.select().from(warehouses).orderBy(warehouses.name)
  }

  create(input: { outletId?: string | null; code: string; name: string }) {
    return db.insert(warehouses).values(input).returning()
  }

  update(
    id: string,
    input: { outletId?: string | null; code?: string; name?: string }
  ) {
    return db
      .update(warehouses)
      .set(input)
      .where(eq(warehouses.id, id))
      .returning()
  }

  remove(id: string) {
    return db
      .delete(warehouses)
      .where(eq(warehouses.id, id))
      .returning()
  }
}
