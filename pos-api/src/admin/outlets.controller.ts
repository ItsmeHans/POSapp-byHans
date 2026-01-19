import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { OutletsService } from './outlets.service'

@Controller('admin/outlets')
@UseGuards(AuthGuard)
export class OutletsController {
  constructor(private readonly outletsService: OutletsService) {}

  @Get()
  list() {
    return this.outletsService.list()
  }

  @Post()
  create(@Body() body: { name: string; address?: string }) {
    return this.outletsService.create(body)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { name?: string; address?: string }
  ) {
    return this.outletsService.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.outletsService.remove(id)
  }
}
