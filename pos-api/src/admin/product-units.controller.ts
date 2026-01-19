import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { ProductUnitsService } from './product-units.service'

@Controller('admin/product-units')
@UseGuards(AuthGuard)
export class ProductUnitsController {
  constructor(private readonly productUnitsService: ProductUnitsService) {}

  @Get(':productId')
  list(@Param('productId') productId: string) {
    return this.productUnitsService.listByProduct(productId)
  }

  @Post()
  create(
    @Body()
    body: {
      productId: string
      unitId: string
      conversionRate: string
      isBase?: boolean
    }
  ) {
    return this.productUnitsService.create(body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productUnitsService.remove(id)
  }
}
