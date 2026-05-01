import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { BatchesService } from './batches.service';

@Controller('batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @UseGuards(AuthGuard('jwt'))
  @Get('available')
  async getAvailable(
    @Query('area_id') areaId: string,
    @Query('restaurant_id') restaurantId: string,
  ) {
    return this.batchesService.getAvailableBatch(areaId, restaurantId);
  }
}
