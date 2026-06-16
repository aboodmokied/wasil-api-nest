import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { PrismaModule } from '../prisma/prisma.module';
import { OrdersModule } from '../orders/orders.module';
import { BatchesModule } from '../batches/batches.module';

@Module({
  imports: [PrismaModule, OrdersModule, BatchesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
