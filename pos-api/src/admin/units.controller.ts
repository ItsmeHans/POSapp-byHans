import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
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

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: { name?: string; abbreviation?: string }) {
    return this.unitsService.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.unitsService.remove(id)
  }
}
