import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { BatchesModule } from '../batches/batches.module';
import { DeliveryTermsModule } from '../delivery-terms/delivery-terms.module';

@Module({
  imports: [BatchesModule, DeliveryTermsModule],
  providers: [OrdersService],
  controllers: [OrdersController],
  exports: [OrdersService],
})
export class OrdersModule {}
