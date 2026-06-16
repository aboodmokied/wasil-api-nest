import { Controller, Get, Post, Param, Body, Query, UseGuards, Request, ForbiddenException, Patch } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DashboardService } from './dashboard.service';
import { OrdersService } from '../orders/orders.service';
import { BatchesService } from '../batches/batches.service';

@Controller('dashboard')
@UseGuards(AuthGuard('jwt'))
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly ordersService: OrdersService,
    private readonly batchesService: BatchesService,
  ) {}

  private verifyAdmin(req) {
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('صلاحيات غير كافية لمدير النظام');
    }
  }

  @Get('kpi')
  async getKpis(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getKpis();
  }

  @Get('charts')
  async getChartsData(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getChartsData();
  }

  @Get('recent-activities')
  async getRecentActivities(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getRecentActivities();
  }

  @Get('drivers')
  async getDrivers(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getDrivers();
  }

  @Get('customers')
  async getCustomers(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getCustomers();
  }

  @Get('reports')
  async getReports(
    @Request() req,
    @Query('period') period: 'daily' | 'weekly' | 'monthly',
  ) {
    this.verifyAdmin(req);
    return this.dashboardService.getReports(period || 'weekly');
  }

  @Get('notifications')
  async getNotifications(@Request() req) {
    this.verifyAdmin(req);
    return this.dashboardService.getNotifications();
  }

  // Handle Driver assignment to Order — also forwards to delivery
  @Post('orders/:id/assign-driver')
  async assignDriverToOrder(
    @Param('id') id: string,
    @Request() req,
    @Body() body: { driverId: string; vehicleType: string; estimatedDeliveryDate: string; notes?: string },
  ) {
    this.verifyAdmin(req);
    // Directly update status to 'out_for_delivery' or similar, simulating the flow
    const updated = await this.ordersService.updateOrderStatus(id, 'out_for_delivery');
    return {
      success: true,
      message: 'تم تعيين السائق وتغيير حالة الطلب للشحن',
      order: updated,
      assignment: body,
    };
  }

  // Handle Driver assignment to Batch
  @Post('batches/:id/assign-driver')
  async assignDriverToBatch(
    @Param('id') id: string,
    @Request() req,
    @Body() body: { driverId: string; vehicleType: string; estimatedDeliveryDate: string; notes?: string },
  ) {
    this.verifyAdmin(req);
    // Dispatch/assign the batch
    const updated = await this.batchesService.dispatchBatchNow(id);
    return {
      success: true,
      message: 'تم تعيين السائق للشحنة المجمعة بنجاح',
      batch: updated,
      assignment: body,
    };
  }

  // Close/Complete Batch
  @Post('batches/:id/close')
  async closeBatch(@Param('id') id: string, @Request() req) {
    this.verifyAdmin(req);
    const updated = await this.batchesService.completeBatchDelivery(id);
    return {
      success: true,
      message: 'تم إتمام جولة التوصيل وإغلاق الشحنة المجمعة',
      batch: updated,
    };
  }
}
