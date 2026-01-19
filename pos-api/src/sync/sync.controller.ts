import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common'
import type { Request } from 'express'
import { AuthGuard } from '../auth/auth.guard'
import { SyncService } from './sync.service'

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

@Controller('sync')
@UseGuards(AuthGuard)
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('transactions')
  syncTransaction(@Body() body: SyncTransactionPayload, @Req() req: Request) {
    return this.syncService.syncTransaction(body, req)
  }
}
