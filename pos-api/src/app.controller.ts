import { Controller, Get } from '@nestjs/common'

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
  getCustomers() {
    return [
      { name: 'Lena Park', visits: 6, spend: 186.5, tag: 'VIP' },
      { name: 'Marco Diaz', visits: 3, spend: 92.4, tag: 'Regular' },
      { name: 'Sofia Kim', visits: 2, spend: 48.1, tag: 'New' },
      { name: 'Arman Noor', visits: 5, spend: 154.2, tag: 'Loyal' },
    ]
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
    return [
      { title: 'Tax settings', detail: 'Default VAT 8% applied to beverages' },
      { title: 'Receipt footer', detail: 'Thank you for visiting Amberline POS' },
      { title: 'Store hours', detail: 'Mon-Sat 7:00 AM - 9:00 PM' },
      { title: 'Payment routing', detail: 'Primary terminal: Station 02' },
      { title: 'Printer health', detail: 'All receipt printers online' },
      { title: 'Inventory sync', detail: 'Realtime sync every 5 minutes' },
    ]
  }
}
