import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { outlets } from '../db/schema'

@Injectable()
export class OutletsService {
  list() {
    return db.select().from(outlets).orderBy(outlets.name)
  }

  create(input: { name: string; address?: string | null }) {
    return db.insert(outlets).values(input).returning()
  }

  update(id: string, input: { name?: string; address?: string | null }) {
    return db
      .update(outlets)
      .set(input)
      .where(eq(outlets.id, id))
      .returning()
  }

  remove(id: string) {
    return db
      .delete(outlets)
      .where(eq(outlets.id, id))
      .returning()
  }
}
