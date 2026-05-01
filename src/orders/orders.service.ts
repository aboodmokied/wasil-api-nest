import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BatchesService } from '../batches/batches.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private batchesService: BatchesService,
  ) {}

  async createOrder(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // Atomically find or create a batch and get pricing
      const { batchId, position, fee } =
        await this.batchesService.findOrCreateBatchInTx(
          tx as any,
          dto.restaurantId,
          dto.areaId,
        );

      // Create the order within the same transaction
      const order = await tx.order.create({
        data: {
          userId,
          restaurantId: dto.restaurantId,
          batchId,
          areaId: dto.areaId,
          orderPosition: position,
          deliveryFeePaid: fee,
          status: 'pending',
          orderItems: {
            create: dto.items.map((item) => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity,
              price: item.price,
            })),
          },
        },
        include: {
          batch: true,
          restaurant: true,
          orderItems: { include: { menuItem: true } },
        },
      });

      return {
        ...order,
        deliveryFeePaid: Number(order.deliveryFeePaid),
        orderPosition: order.orderPosition,
        batchInfo: {
          id: batchId,
          yourPosition: position,
          feePaid: fee,
          isDiscounted: fee < 10,
        },
      };
    });
  }

  async getMyOrders(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        restaurant: true,
        batch: {
          include: { _count: { select: { orders: true } } },
        },
        orderItems: { include: { menuItem: true } },
      },
    });

    return orders.map((o) => ({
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
      batchOrderCount: o.batch._count.orders,
    }));
  }
}
