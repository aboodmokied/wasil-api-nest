import { Controller, Get, Query } from '@nestjs/common';
import { DeliveryTermsService } from './delivery-terms.service';
import { CalculatePriceDto } from './dto/calculate-price.dto';

@Controller('pricing')
export class DeliveryTermsController {
  constructor(private readonly deliveryTermsService: DeliveryTermsService) {}

  @Get('calculate')
  async calculate(@Query() query: CalculatePriceDto) {
    const price = await this.deliveryTermsService.getPrice(query.from, query.to);
    return {
      from: query.from,
      to: query.to,
      price,
    };
  }
}
