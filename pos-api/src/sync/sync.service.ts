import { BadRequestException, Injectable } from '@nestjs/common'
import type { Request } from 'express'
import { db } from '../db/db'
import { transactionItems, transactions } from '../db/schema'

type SyncTransactionPayload = {
  transactionId?: string
  outletId?: string | null
  shiftId?: string | null
  customerId?: string | null
  totals: {
    subtotal: number
    tax: number
    discount: number
    total: number
  }
  paymentMethod?: string
  createdAt?: string
  items: Array<{
    productId: string
    qty: number
    priceAtSale: number
    costAtSale: number
  }>
}

@Injectable()
export class SyncService {
  async syncTransaction(payload: SyncTransactionPayload, _req: Request) {
    const transactionId = payload.transactionId

    if (!transactionId) {
      throw new BadRequestException('transactionId is required')
    }

    const [saved] = await db
      .insert(transactions)
      .values({
        id: transactionId,
        outletId: payload.outletId ?? null,
        shiftId: payload.shiftId ?? null,
        customerId: payload.customerId ?? null,
        subtotal: payload.totals.subtotal.toFixed(2),
        totalAmount: payload.totals.total.toFixed(2),
        tax: payload.totals.tax.toFixed(2),
        discount: payload.totals.discount.toFixed(2),
        paymentMethod: payload.paymentMethod ?? null,
        paymentStatus: 'paid',
        syncStatus: 'synced',
        createdAt: payload.createdAt ? new Date(payload.createdAt) : new Date(),
      })
      .onConflictDoNothing()
      .returning({ id: transactions.id })

    if (!saved) {
      return { status: 'already_synced', id: transactionId }
    }

    if (payload.items.length > 0) {
      await db.insert(transactionItems).values(
        payload.items.map((item) => ({
          transactionId,
          productId: item.productId,
          qty: item.qty,
          priceAtSale: item.priceAtSale.toFixed(2),
          costAtSale: item.costAtSale.toFixed(2),
        }))
      )
    }

    return { status: 'synced', id: transactionId }
  }
}
