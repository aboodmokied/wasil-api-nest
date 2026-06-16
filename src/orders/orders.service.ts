import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BatchesService } from '../batches/batches.service';
import { CreateBatchOrderDto, CreateOrderDto } from './dto/create-order.dto';
import { DeliveryTermsService } from '../delivery-terms/delivery-terms.service';
import { OrderStatus } from '@prisma/client';
import { paginate } from '../common/pagination/paginate.util';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private batchesService: BatchesService,
    private deliveryTermsService: DeliveryTermsService,
  ) {}

  async calculateOrderPricing(dto: CreateOrderDto) {
    // 1. Get unique restaurant IDs from items
    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: menuItemIds } },
      include: { restaurant: true },
    });

    if (menuItems.length !== dto.items.length) {
      throw new BadRequestException('Some menu items not found');
    }

    const itemRestaurantIds = Array.from(
      new Set(menuItems.map((mi) => mi.restaurantId)),
    );

    const restaurants = menuItems
      .filter(
        (mi, index, self) =>
          self.findIndex((s) => s.restaurantId === mi.restaurantId) === index,
      )
      .map((mi) => mi.restaurant);

    // 2. Validate all restaurants belong to the same area
    const areaIds = Array.from(new Set(restaurants.map((r) => r.areaId)));
    if (areaIds.length > 1) {
      throw new BadRequestException('All restaurants must be in the same area');
    }

    const restaurantAreaId = areaIds[0];

    // 3. Calculate pricing
    const baseFee = await this.deliveryTermsService.getPrice(
      restaurantAreaId,
      dto.areaId,
    );
    const multiStopFee = 5;
    const totalFee = baseFee + (itemRestaurantIds.length - 1) * multiStopFee;

    return {
      baseFee,
      multiStopFee: (itemRestaurantIds.length - 1) * multiStopFee,
      totalFee,
      restaurantsCount: itemRestaurantIds.length,
    };
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Validate restaurant IDs from items match DTO
      const menuItemIds = dto.items.map((i) => i.menuItemId);
      const menuItems = await tx.menuItem.findMany({
        where: { id: { in: menuItemIds } },
        include: { restaurant: true },
      });

      if (menuItems.length !== dto.items.length) {
        throw new BadRequestException('Some menu items not found');
      }

      const itemRestaurantIds = Array.from(
        new Set(menuItems.map((mi) => mi.restaurantId)),
      );

      // Verify that all restaurants for these items are included in the DTO's restaurantIds
      const dtoRestaurantIds = Array.from(new Set(dto.restaurantIds));
      if (
        dtoRestaurantIds.length !== itemRestaurantIds.length ||
        !dtoRestaurantIds.every((id) => itemRestaurantIds.includes(id))
      ) {
        throw new BadRequestException('Selected restaurants do not match items');
      }

      const restaurants = menuItems
        .filter((mi, index, self) => self.findIndex(s => s.restaurantId === mi.restaurantId) === index)
        .map(mi => mi.restaurant);

      // 2. Validate all restaurants belong to the same area
      const areaIds = Array.from(new Set(restaurants.map((r) => r.areaId)));
      if (areaIds.length > 1) {
        throw new BadRequestException('All restaurants must be in the same area');
      }

      const restaurantAreaId = areaIds[0];

      // 3. Calculate pricing
      const baseFee = await this.deliveryTermsService.getPrice(
        restaurantAreaId,
        dto.areaId,
      );
      const multiStopFee = 5;
      const totalFee = baseFee + (dtoRestaurantIds.length - 1) * multiStopFee;

      // 4. Create the order (skipping batching for now as per user request)
      const order = await tx.order.create({
        data: {
          userId,
          areaId: dto.areaId,
          batchId: null,              // ← no batch on creation
          deliveryFeePaid: totalFee,  // ← calculated from delivery rates as before
          orderPosition: 1,
          status: 'pending_payment',
          orderItems: {
            create: dto.items.map((item) => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity,
              price: item.price,
            })),
          },
        },
        include: {
          restaurant: true,
          orderItems: { include: { menuItem: true } },
        },
    });

      return {
        ...order,
        deliveryFeePaid: Number(order.deliveryFeePaid),
        orderPosition: order.orderPosition,
        pricingInfo: {
          baseFee,
          multiStopFee: (dtoRestaurantIds.length - 1) * multiStopFee,
          totalFee,
          restaurantsCount: dtoRestaurantIds.length,
        },
      };
    });
  }

  async getMyOrders(userId: string, paginationQuery: PaginationQueryDto) {
    const { page, limit } = paginationQuery;
    const result = await paginate<any>(this.prisma.order, {
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        restaurant: true,
        batch: {
          include: { _count: { select: { orders: true } } },
        },
        orderItems: {
          include: {
            menuItem: {
              include: { restaurant: true },
            },
          },
        },
      },
    }, { page, limit });

    return {
      ...result,
      data: result.data.map((o) => ({
        ...o,
        deliveryFeePaid: Number(o.deliveryFeePaid),
        itemsTotal: o.orderItems.reduce(
          (sum, i) => sum + Number(i.price) * i.quantity,
          0,
        ),
        total:
          o.orderItems.reduce(
            (sum, i) => sum + Number(i.price) * i.quantity,
            0,
          ) + Number(o.deliveryFeePaid),
        batchOrderCount: o.batch?._count?.orders ?? 0,
      }))
    };
  }

  async getAllOrders(status?: OrderStatus, paginationQuery?: PaginationQueryDto) {
    const page = paginationQuery?.page ?? 1;
    const limit = paginationQuery?.limit ?? 100;
    const where: any = {};
    if (status) {
      where.status = status;
    }

    const result = await paginate<any>(this.prisma.order, {
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        restaurant: true,
        batch: {
          include: { _count: { select: { orders: true } } },
        },
        orderItems: {
          include: {
            menuItem: {
              include: { restaurant: true },
            },
          },
        },
      },
    }, { page, limit });

    return {
      ...result,
      data: result.data.map((o) => ({
        ...o,
        deliveryFeePaid: Number(o.deliveryFeePaid),
        itemsTotal: o.orderItems.reduce(
          (sum, i) => sum + Number(i.price) * i.quantity,
          0,
        ),
        total:
          o.orderItems.reduce(
            (sum, i) => sum + Number(i.price) * i.quantity,
            0,
          ) + Number(o.deliveryFeePaid),
        batchOrderCount: o.batch?._count?.orders ?? 0,
      }))
    };
  }



async updateOrderStatus(orderId: string, status: OrderStatus) {
  if (status === 'confirmed') {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    // If it was already confirmed, don't increment again
    if (order?.status === 'confirmed') {
       return this.prisma.order.update({ where: { id: orderId }, data: { status } });
    }
    // Reuse verifyPayment logic or similar (simplified here for brevity, or we could refactor)
    return this.verifyPayment(orderId, 'system'); // Note: verifyPayment now handles the transaction
  }

  return this.prisma.order.update({
    where: { id: orderId },
    data: { status },
  });
}


async verifyPayment(orderId: string, adminId: string) {
  const order = await this.prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) {
    throw new NotFoundException('Order not found');
  }

  if (order.status !== OrderStatus.pending_payment) {
    throw new BadRequestException(
      `Cannot verify payment for order with status: ${order.status}`
    );
  }

  return this.prisma.$transaction(async (tx) => {
    // Update order status
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'confirmed',
      },
      include: {
        orderItems: true,
        user: { select: { id: true, name: true, phone: true } },
      },
    });

    // Increment sales counters
    const { week, year } = this.getWeekNumber(new Date());

    for (const item of updatedOrder.orderItems) {
      // 1. Increment total sales
      await tx.menuItem.update({
        where: { id: item.menuItemId },
        data: { totalSales: { increment: item.quantity } },
      });

      // 2. Increment weekly sales (upsert)
      await tx.menuItemWeeklySales.upsert({
        where: {
          menuItemId_week_year: {
            menuItemId: item.menuItemId,
            week,
            year,
          },
        },
        update: { salesCount: { increment: item.quantity } },
        create: {
          menuItemId: item.menuItemId,
          week,
          year,
          salesCount: item.quantity,
        },
      });
    }

    return updatedOrder;
  });
}

private getWeekNumber(date: Date): { week: number; year: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { week: weekNo, year: d.getUTCFullYear() };
}

async getFinancialReport(from: Date, to: Date) {
  const orders = await this.prisma.order.findMany({
    where: {
      status: 'delivered',
      createdAt: { gte: from, lte: to },
    },
    include: {
      orderItems: { include: { menuItem: { include: { restaurant: true } } } },
    },
  });

  const totalRevenue = orders.reduce((sum, o) =>
    sum + o.orderItems.reduce((s, i) => s + Number(i.price) * i.quantity, 0)
  + Number(o.deliveryFeePaid), 0);

  const totalDeliveryFees = orders.reduce((sum, o) =>
    sum + Number(o.deliveryFeePaid), 0);

  // تجميع حسب المطعم
  const byRestaurant = orders.reduce((acc, o) => {
    o.orderItems.forEach(item => {
      const rName = item.menuItem.restaurant.name;
      if (!acc[rName]) acc[rName] = { orders: 0, revenue: 0 };
      acc[rName].orders += 1;
      acc[rName].revenue += Number(item.price) * item.quantity;
    });
    return acc;
  }, {} as Record<string, { orders: number; revenue: number }>);

  return {
    period: { from, to },
    totalOrders: orders.length,
    totalRevenue,
    totalDeliveryFees,
    itemsRevenue: totalRevenue - totalDeliveryFees,
    byRestaurant,
  };
}


  async createBatchOrder(userId: string, dto: CreateBatchOrderDto) {
  return this.prisma.$transaction(async (tx) => {

    // 1. Validate batch exists, is open, not expired, has slots
    const batch = await tx.deliveryBatch.findUnique({
      where: { id: dto.batchId },
      include: { _count: { select: { orders: true } } },
    });

    if (!batch) {
      throw new NotFoundException('Batch not found');
    }
    if (batch.status !== 'open') {
      throw new BadRequestException('Batch is no longer open');
    }
    if (new Date() > batch.expiresAt) {
      throw new BadRequestException('Batch has expired');
    }
    if (batch._count.orders >= batch.maxDiscountOrders) {
      throw new BadRequestException('Batch is full');
    }

    // 2. Validate all items belong to the batch's restaurant
    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await tx.menuItem.findMany({
      where: { id: { in: menuItemIds } },
      include: { restaurant: true },
    });

    if (menuItems.length !== dto.items.length) {
      throw new BadRequestException('Some menu items not found');
    }

    const restaurantIds = new Set(menuItems.map((mi) => mi.restaurantId));
    if (restaurantIds.size > 1) {
      throw new BadRequestException(
        'All items must belong to the same restaurant as the batch',
      );
    }
    if (!restaurantIds.has(batch.restaurantId)) {
      throw new BadRequestException(
        'Items do not belong to the batch restaurant',
      );
    }

    // 3. Validate customer area matches batch area
    if (dto.areaId !== batch.areaId) {
      throw new BadRequestException(
        'Your area does not match the batch delivery area',
      );
    }

    // 4. Prevent the same user from joining the same batch twice
    const existingOrder = await tx.order.findFirst({
      where: { userId, batchId: dto.batchId },
    });
    if (existingOrder) {
      throw new BadRequestException('You already have an order in this batch');
    }

    // 5. Calculate position and fee — joiners always pay discounted fee
    const position = batch._count.orders + 1;
    const fee = Number(batch.discountedFee);

    // 6. Create the order linked to the batch
    const order = await tx.order.create({
      data: {
        userId,
        areaId: dto.areaId,
        restaurantId: batch.restaurantId,
        batchId: dto.batchId,
        deliveryFeePaid: fee,
        orderPosition: position,
        status: OrderStatus.pending_payment,
        orderItems: {
          create: dto.items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
      include: {
        restaurant: true,
        orderItems: { include: { menuItem: true } },
      },
    });

    return {
      ...order,
      deliveryFeePaid: Number(order.deliveryFeePaid),
      orderPosition: order.orderPosition,
      batchInfo: {
        batchId: batch.id,
        position,
        fee,
        normalFee: Number(batch.baseFee),
        savings: Number(batch.baseFee) - fee,
        expiresAt: batch.expiresAt,
        minutesLeft: Math.max(
          0,
          Math.floor((batch.expiresAt.getTime() - Date.now()) / 60000),
        ),
      },
    };
  });
}

}
