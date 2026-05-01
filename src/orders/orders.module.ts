import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { BatchesModule } from '../batches/batches.module';

@Module({
  imports: [BatchesModule],
  providers: [OrdersService],
  controllers: [OrdersController],
})
export class OrdersModule {}
