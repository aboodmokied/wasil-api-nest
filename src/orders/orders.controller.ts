import { Controller, Post, Get, Body, UseGuards, Request, Patch, Param, Query, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OrdersService } from './orders.service';
import { CreateBatchOrderDto, CreateOrderDto } from './dto/create-order.dto';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { OrderStatus } from '@prisma/client';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  async create(@Request() req, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(req.user.userId, dto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('calculate-pricing')
  async calculatePricing(@Body() dto: CreateOrderDto) {
    return this.ordersService.calculateOrderPricing(dto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('my')
  async getMyOrders(@Request() req, @Query() paginationQuery: PaginationQueryDto) {
    return this.ordersService.getMyOrders(req.user.userId, paginationQuery);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get()
  async getAll(
    @Request() req,
    @Query('status') status?: OrderStatus,
    @Query() paginationQuery?: PaginationQueryDto
  ) {
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('Only admins can view all orders');
    }
    return this.ordersService.getAllOrders(status, paginationQuery);
  }





@UseGuards(AuthGuard('jwt'))
@Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: OrderStatus }
  ) {
    return this.ordersService.updateOrderStatus(id, body.status);
}

@UseGuards(AuthGuard('jwt'))
@Get('admin/financial-report')
async financialReport(@Query('from') from: string, @Query('to') to: string) {
  return this.ordersService.getFinancialReport(new Date(from), new Date(to));
}


  @UseGuards(AuthGuard('jwt'))
  @Patch(':id/verify-payment')
    async verifyPayment(
      @Param('id') id: string,
      @Request() req,
    ) {
      if (req.user.role !== 'admin') {
        throw new ForbiddenException('Only admins can verify payments');
      }
      return this.ordersService.verifyPayment(id, req.user.userId);
  }



  @UseGuards(AuthGuard('jwt'))
@Post('batch')
async createBatchOrder(@Request() req, @Body() dto: CreateBatchOrderDto) {
  return this.ordersService.createBatchOrder(req.user.userId, dto);
}
}
