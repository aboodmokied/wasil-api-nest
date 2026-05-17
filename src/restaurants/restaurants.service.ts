import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeliveryTermsService } from '../delivery-terms/delivery-terms.service';
import { paginate } from '../common/pagination/paginate.util';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';

@Injectable()
export class RestaurantsService {
  constructor(
    private prisma: PrismaService,
    private deliveryTermsService: DeliveryTermsService
  ) {}

  async findAll(filters: { areaId?: string; cityId?: string; search?: string } & PaginationQueryDto) {
    const { areaId, cityId, search, page, limit } = filters;
    const where: any = { isActive: true };
    
    if (areaId) {
      where.areaId = areaId;
    }

    if (cityId) {
      where.area = { cityId };
    }
    
    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const result = await paginate<any>(this.prisma.restaurant, {
      where,
      include: { 
        area: true,
        _count: {
          select: { menuItems: { where: { isAvailable: true } } }
        }
      },
      orderBy: { name: 'asc' },
    }, { page, limit });

    return {
      ...result,
      data: result.data.map(r => ({
        ...r,
        availableItemsCount: r._count.menuItems
      }))
    };
  }

  async findAllWithBatchInfo(filters: { areaId?: string; cityId?: string; search?: string } & PaginationQueryDto) {
    const { areaId, cityId, search, page, limit } = filters;
    const where: any = { isActive: true };
    
    if (areaId) {
      where.areaId = areaId;
    }

    if (cityId) {
      where.area = { cityId };
    }
    
    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const result = await paginate<any>(this.prisma.restaurant, {
      where,
      include: { 
        area: true,
        batches: {
          where: { 
            status: 'open', 
            expiresAt: { gt: new Date() },
            ...(areaId ? { areaId } : {})
          },
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: { 
            _count: { select: { orders: true } }
          }
        },
        _count: {
          select: { menuItems: { where: { isAvailable: true } } }
        }
      },
      orderBy: { name: 'asc' },
    }, { page, limit });

    return {
      ...result,
      data: result.data.map(r => {
        const batch = r.batches[0];
        let activeBatch: any = null;
        if (batch) {
          const orderCount = batch._count.orders;
          const baseFee = Number(batch.baseFee);
          const discountedFee = Number(batch.discountedFee);
          activeBatch = {
            id: batch.id,
            joiningFee: discountedFee,
            normalFee: baseFee,
            savings: baseFee - discountedFee,
            orderCount,
            minutesLeft: Math.max(0, Math.floor((batch.expiresAt.getTime() - Date.now()) / 60000)),
          };
        }

        return {
          ...r,
          availableItemsCount: r._count.menuItems,
          activeBatch
        };
      })
    };
  }

  async findById(id: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: { area: true },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  async getMenu(restaurantId: string, paginationQuery: PaginationQueryDto) {
    await this.findById(restaurantId); // validates existence
    const { page, limit } = paginationQuery;
    const result = await paginate<any>(this.prisma.menuItem, {
      where: { restaurantId, isAvailable: true },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    }, { page, limit });

    return {
      ...result,
      data: result.data.map(item => ({ ...item, price: Number(item.price) }))
    };
  }

  async getMenuWithDeliveryPrice(restaurantId: string, userAreaId: string) {
    const restaurant = await this.findById(restaurantId);
    
    const [menu, deliveryPrice] = await Promise.all([
      this.prisma.menuItem.findMany({
        where: { restaurantId },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      }),
      userAreaId 
        ? this.deliveryTermsService.getPrice(restaurant.areaId, userAreaId)
        : Promise.resolve(null)
    ]);

    return {
      ...restaurant,
      menu: menu.map(item => ({ 
        ...item, 
        price: Number(item.price),
      })),
      deliveryPrice: deliveryPrice !== null ? Number(deliveryPrice) : null
    };
  }

  async getTopSellers(areaId?: string, cityId?: string, limit: number = 10) {
    const where: any = { 
      isAvailable: true,
      totalSales: { gt: 0 }
    };
    
    // if (areaId && areaId !== 'undefined' && areaId !== '') {
    //   where.restaurant = { areaId };
    // } else if (cityId && cityId !== 'undefined' && cityId !== '') {
    //   where.restaurant = { area: { cityId } };
    // }
    if (cityId && cityId !== 'undefined' && cityId !== '') {
      where.restaurant = { area: { cityId } };
    }

    const items = await this.prisma.menuItem.findMany({
      where,
      orderBy: { totalSales: 'desc' },
      take: limit,
      include: { restaurant: { select: { name: true, area: true } } },
    });

    return items.map(item => ({
      ...item,
      price: Number(item.price)
    }));
  }

  async getWeekItem(cityId?: string) {
    const { week, year } = this.getWeekNumber(new Date());

    const where: any = { week, year };
    // if (cityId && cityId !== 'undefined' && cityId !== '') {
    //   where.menuItem = { restaurant: { area: { cityId } } };
    // }

    const weeklySale = await this.prisma.menuItemWeeklySales.findFirst({
      where,
      orderBy: { salesCount: 'desc' },
      include: { 
        menuItem: { 
          include: { restaurant: { select: { name: true, area: true } } } 
        } 
      },
    });

    if (!weeklySale) return null;

    return {
      ...weeklySale.menuItem,
      price: Number(weeklySale.menuItem.price),
      weeklySalesCount: weeklySale.salesCount
    };
  }

  private getWeekNumber(date: Date): { week: number; year: number } {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { week: weekNo, year: d.getUTCFullYear() };
  }
}
