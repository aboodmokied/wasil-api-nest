import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RestaurantsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { areaId?: string; search?: string }) {
    const { areaId, search } = filters;
    const where: any = { isActive: true };
    
    if (areaId) {
      where.areaId = areaId;
    }
    
    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    return this.prisma.restaurant.findMany({
      where,
      include: { area: true },
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: { area: true },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  async getMenu(restaurantId: string) {
    await this.findById(restaurantId); // validates existence
    return this.prisma.menuItem.findMany({
      where: { restaurantId, isAvailable: true },
      orderBy: { name: 'asc' },
    });
  }
}
