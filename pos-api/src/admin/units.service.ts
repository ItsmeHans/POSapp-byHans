import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../db/db'
import { units } from '../db/schema'

@Injectable()
export class UnitsService {
  list() {
    return db.select().from(units).orderBy(units.name)
  }

  create(input: { name: string; abbreviation: string }) {
    return db.insert(units).values(input).returning()
  }

  update(id: string, input: { name?: string; abbreviation?: string }) {
    return db.update(units).set(input).where(eq(units.id, id)).returning()
  }

  remove(id: string) {
    return db.delete(units).where(eq(units.id, id)).returning()
  }
}
