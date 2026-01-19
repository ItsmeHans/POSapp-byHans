import { Controller, Get } from '@nestjs/common'
import { db } from './db/db'
import { customers } from './db/schema'

const SETTINGS = [
  { key: 'taxRate', value: '8' },
  { key: 'receiptFooter', value: 'Thank you for visiting Amberline POS' },
  { key: 'orderCounter', value: '4602' },
]

@Controller()
export class AppController {
  @Get('health')
  getHealth() {
    return { status: 'ok' }
  }

  @Get('orders')
  getOrders() {
    return [
      { id: '4599', items: 4, total: 38.5, time: '09:12 AM', status: 'Paid' },
      { id: '4600', items: 2, total: 16.2, time: '09:18 AM', status: 'Queued' },
      { id: '4592', items: 1, total: 4.9, time: '08:57 AM', status: 'Refunded' },
    ]
  }

  @Get('inventory')
  getInventory() {
    return [
      { name: 'Citrus Espresso', stock: 42, status: 'Healthy', target: 'Target 60' },
      { name: 'Velvet Latte', stock: 18, status: 'Low', target: 'Reorder at 20' },
      { name: 'Almond Croissant', stock: 6, status: 'Critical', target: 'Reorder at 15' },
    ]
  }

  @Get('customers')
  async getCustomers() {
    const rows = await db.select().from(customers).orderBy(customers.name)
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email ?? null,
      phone: row.phone ?? null,
    }))
  }

  @Get('reports')
  getReports() {
    return [
      { label: 'Gross sales', value: 3825.5, change: '+8.4%' },
      { label: 'Net revenue', value: 3412.3, change: '+6.1%' },
      { label: 'Avg ticket', value: 14.6, change: '-1.2%' },
      { label: 'Items sold', value: 284, change: '+3.9%' },
    ]
  }

  @Get('settings')
  getSettings() {
    return SETTINGS
  }
}
