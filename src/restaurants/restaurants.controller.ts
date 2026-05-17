import { Controller, Get, Param, Query } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  async findAll(
    @Query() paginationQuery: PaginationQueryDto,
    @Query('area_id') areaId?: string, 
    @Query('city_id') cityId?: string,
    @Query('search') search?: string,
    @Query('includeBatches') includeBatches?: string
  ) {
    const filters = { ...paginationQuery, areaId, cityId, search };
    if (includeBatches === 'true') {
      return this.restaurantsService.findAllWithBatchInfo(filters);
    }
    return this.restaurantsService.findAll(filters);
  }

  @Get('items/top-sellers')
  async getTopSellers(
    @Query('limit') limit?: number,
    @Query('area_id') areaId?: string,
    @Query('city_id') cityId?: string
  ) {
    return this.restaurantsService.getTopSellers(areaId, cityId, limit ? Number(limit) : 10);
  }

  @Get('items/week-item')
  async getWeekItem(@Query('city_id') cityId?: string) {
    return this.restaurantsService.getWeekItem(cityId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.restaurantsService.findById(id);
  }

  @Get(':id/menu')
  async getMenu(@Param('id') id: string, @Query() paginationQuery: PaginationQueryDto) {
    return this.restaurantsService.getMenu(id, paginationQuery);
  }

  @Get(':id/menu-with-delivery')
  async getMenuWithDelivery(@Param('id') id: string, @Query('userAreaId') userAreaId: string) {
    return this.restaurantsService.getMenuWithDeliveryPrice(id, userAreaId);
  }
}
