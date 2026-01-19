import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { categories } from '../db/schema'

@Injectable()
export class CategoriesService {
  list() {
    return db.select().from(categories).orderBy(categories.name)
  }

  create(input: { name: string; description?: string | null }) {
    return db.insert(categories).values(input).returning()
  }

  update(id: string, input: { name?: string; description?: string | null }) {
    return db
      .update(categories)
      .set(input)
      .where(eq(categories.id, id))
      .returning()
  }

  remove(id: string) {
    return db.delete(categories).where(eq(categories.id, id)).returning()
  }
}
