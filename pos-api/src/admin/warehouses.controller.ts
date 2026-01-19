import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { WarehousesService } from './warehouses.service'

@Controller('admin/warehouses')
@UseGuards(AuthGuard)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  @Get()
  list() {
    return this.warehousesService.list()
  }

  @Post()
  create(@Body() body: { outletId?: string; code: string; name: string }) {
    return this.warehousesService.create(body)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { outletId?: string; code?: string; name?: string }
  ) {
    return this.warehousesService.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.warehousesService.remove(id)
  }
}
