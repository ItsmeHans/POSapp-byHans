import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { ProductsService } from './products.service'

@Controller('admin/products')
@UseGuards(AuthGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  list() {
    return this.productsService.list()
  }

  @Post()
  create(
    @Body()
    body: {
      sku: string
      name: string
      barcode?: string
      description?: string
      categoryId: string
      baseUnitId: string
      parentProductId?: string
      variantAttributes?: unknown
      cogs: string
      price: string
      taxRate?: string
      taxInclusive?: boolean
      isActive?: boolean
    }
  ) {
    return this.productsService.create(body)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: Partial<{
      sku: string
      name: string
      barcode?: string
      description?: string
      categoryId: string
      baseUnitId: string
      parentProductId?: string
      variantAttributes?: unknown
      cogs: string
      price: string
      taxRate?: string
      taxInclusive?: boolean
      isActive?: boolean
    }>
  ) {
    return this.productsService.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id)
  }
}
