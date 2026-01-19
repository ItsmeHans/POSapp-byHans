import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { CategoriesController } from './categories.controller'
import { CategoriesService } from './categories.service'
import { UnitsController } from './units.controller'
import { UnitsService } from './units.service'
import { OutletsController } from './outlets.controller'
import { OutletsService } from './outlets.service'
import { WarehousesController } from './warehouses.controller'
import { WarehousesService } from './warehouses.service'
import { ProductsController } from './products.controller'
import { ProductsService } from './products.service'
import { InventoryController } from './inventory.controller'
import { InventoryService } from './inventory.service'
import { ProductUnitsController } from './product-units.controller'
import { ProductUnitsService } from './product-units.service'

@Module({
  imports: [AuthModule],
  controllers: [
    CategoriesController,
    UnitsController,
    OutletsController,
    WarehousesController,
    ProductsController,
    InventoryController,
    ProductUnitsController,
  ],
  providers: [
    CategoriesService,
    UnitsService,
    OutletsService,
    WarehousesService,
    ProductsService,
    InventoryService,
    ProductUnitsService,
  ],
})
export class AdminModule {}
