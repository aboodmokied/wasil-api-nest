import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DeliveryTermsService {
  private cache = new Map<string, number>();
  private readonly BASE_PRICE = 10;

  constructor(private prisma: PrismaService) {}

  async getPrice(fromAreaId: string, toAreaId: string): Promise<number> {
    const cacheKey = `${fromAreaId}_${toAreaId}`;
    
    // Check cache
    const cachedPrice = this.cache.get(cacheKey);
    if (cachedPrice !== undefined) {
      return cachedPrice;
    }

    // 1. Try to find specific Area-to-Area rate
    const rate = await this.prisma.deliveryRate.findUnique({
      where: {
        fromAreaId_toAreaId: {
          fromAreaId,
          toAreaId,
        },
      },
    });

    if (rate) {
      this.cache.set(cacheKey, rate.price);
      return rate.price;
    }

    // 2. Fallback: Check City-to-City logic
    const [fromArea, toArea] = await Promise.all([
      this.prisma.area.findUnique({ where: { id: fromAreaId }, include: { city: true } }),
      this.prisma.area.findUnique({ where: { id: toAreaId }, include: { city: true } }),
    ]);

    if (!fromArea || !toArea) {
      throw new NotFoundException('One or both areas not found');
    }

    let finalPrice = this.BASE_PRICE;

    if (fromArea.cityId === toArea.cityId) {
      // Same city - use a default intra-city price if no specific area rate exists
      finalPrice = 14; 
    } else {
      // Different cities - use a default inter-city price
      finalPrice = 50;
    }

    this.cache.set(cacheKey, finalPrice);
    return finalPrice;
  }

  // Helper to clear cache if needed (e.g. when updating rates)
  clearCache() {
    this.cache.clear();
  }
}
