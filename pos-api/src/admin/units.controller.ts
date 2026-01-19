import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { UnitsService } from './units.service'

@Controller('admin/units')
@UseGuards(AuthGuard)
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Get()
  list() {
    return this.unitsService.list()
  }

  @Post()
  create(@Body() body: { name: string; abbreviation: string }) {
    return this.unitsService.create(body)
  }
}
