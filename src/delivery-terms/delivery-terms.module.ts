import { Module } from '@nestjs/common';
import { DeliveryTermsService } from './delivery-terms.service';
import { DeliveryTermsController } from './delivery-terms.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DeliveryTermsController],
  providers: [DeliveryTermsService],
  exports: [DeliveryTermsService],
})
export class DeliveryTermsModule {}
