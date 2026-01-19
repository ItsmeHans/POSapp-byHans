import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { InventoryService } from './inventory.service'

@Controller('admin/inventory')
@UseGuards(AuthGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  list() {
    return this.inventoryService.list()
  }

  @Post()
  create(
    @Body()
    body: {
      productId: string
      outletId: string
      warehouseId?: string
      currentStock: number
      minThreshold?: number
    }
  ) {
    return this.inventoryService.create(body)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: Partial<{ currentStock: number; minThreshold: number; warehouseId?: string }>
  ) {
    return this.inventoryService.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.inventoryService.remove(id)
  }
}
