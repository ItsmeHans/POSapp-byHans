import { Injectable } from '@nestjs/common'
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
}
