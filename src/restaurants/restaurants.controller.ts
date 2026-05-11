import { Controller, Get, Param, Query } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  async findAll(
    @Query('area_id') areaId?: string, 
    @Query('search') search?: string,
    @Query('includeBatches') includeBatches?: string
  ) {
    if (includeBatches === 'true') {
      return this.restaurantsService.findAllWithBatchInfo({ areaId, search });
    }
    return this.restaurantsService.findAll({ areaId, search });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.restaurantsService.findById(id);
  }

  @Get(':id/menu')
  async getMenu(@Param('id') id: string) {
    return this.restaurantsService.getMenu(id);
  }

  @Get(':id/menu-with-delivery')
  async getMenuWithDelivery(@Param('id') id: string, @Query('userAreaId') userAreaId: string) {
    return this.restaurantsService.getMenuWithDeliveryPrice(id, userAreaId);
  }
}
