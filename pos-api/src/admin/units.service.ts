import { Injectable } from '@nestjs/common'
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
}
