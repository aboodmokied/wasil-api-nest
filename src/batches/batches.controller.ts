import {
  Controller, Get, Post, Param, Query,
  UseGuards, Request, ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { BatchesService } from './batches.service';

@Controller('batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  // Customer — all open batches for area, or single batch for restaurant+area
  @UseGuards(AuthGuard('jwt'))
  @Get('available')
  async getAvailable(
    @Query('area_id') areaId: string,
    @Query('restaurant_id') restaurantId?: string,
  ) {
    if (restaurantId) {
      return this.batchesService.getAvailableBatch(areaId, restaurantId);
    }
    return this.batchesService.getAvailableBatchesForArea(areaId);
  }

  // Admin — list all batches with optional status filter
  @UseGuards(AuthGuard('jwt'))
  @Get()
  async getAll(
    @Request() req,
    @Query('status') status?: 'open' | 'assigned' | 'delivered',
  ) {
    if (req.user.role !== 'admin') throw new ForbiddenException();
    return this.batchesService.getAllBatches(status);
  }

  // Admin — create a batch from a confirmed order
  @UseGuards(AuthGuard('jwt'))
  @Post('from-order/:orderId')
  async createFromOrder(@Param('orderId') orderId: string, @Request() req) {
    if (req.user.role !== 'admin') throw new ForbiddenException();
    return this.batchesService.createBatchFromOrder(orderId);
  }

  // Customer — get a single batch by id
  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.batchesService.getBatchById(id);
  }

  // Admin — force-dispatch a batch before its timer expires
  @UseGuards(AuthGuard('jwt'))
  @Post(':id/dispatch')
  async dispatch(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'admin') throw new ForbiddenException();
    return this.batchesService.dispatchBatchNow(id);
  }

  // Admin — mark a batch and all its orders as delivered
  @UseGuards(AuthGuard('jwt'))
  @Post(':id/deliver')
  async deliver(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'admin') throw new ForbiddenException();
    return this.batchesService.completeBatchDelivery(id);
  }
}