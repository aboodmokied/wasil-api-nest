import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const BASE_FEE = 10;
const DISCOUNTED_FEE = 5;
const MAX_DISCOUNT_ORDERS = 3;
const BATCH_EXPIRY_MINUTES = 30;

@Injectable()
export class BatchesService {
  constructor(private prisma: PrismaService) {}

  // ── Public query — used by GET /batches/available ──────────────────────────
  async getAvailableBatch(areaId: string, restaurantId: string) {
    const batch = await this.prisma.deliveryBatch.findFirst({
      where: {
        areaId,
        restaurantId,
        status: 'open',
        expiresAt: { gt: new Date() },
      },
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
    });

    if (!batch) return null;

    const orderCount = batch._count.orders;
    const remainingSlots = Math.max(0, MAX_DISCOUNT_ORDERS - orderCount);
    const nextFee = orderCount === 0 ? BASE_FEE : DISCOUNTED_FEE;

    return {
      id: batch.id,
      orderCount,
      remainingSlots,
      nextFee,
      baseFee: Number(batch.baseFee),
      discountedFee: Number(batch.discountedFee),
      maxDiscountOrders: batch.maxDiscountOrders,
      expiresAt: batch.expiresAt,
    };
  }

  // ── Internal method called inside OrdersService transaction ────────────────
  // Accepts a Prisma transaction context (tx) to ensure atomicity.
  async findOrCreateBatchInTx(
    tx: Omit<PrismaService, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>,
    restaurantId: string,
    areaId: string,
  ): Promise<{ batchId: string; position: number; fee: number }> {
    // Find an open, non-expired batch for this restaurant+area
    const batch = await tx.deliveryBatch.findFirst({
      where: {
        restaurantId,
        areaId,
        status: 'open',
        expiresAt: { gt: new Date() },
      },
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
    });

    if (batch && batch._count.orders < MAX_DISCOUNT_ORDERS) {
      // Join existing batch
      const position = batch._count.orders + 1;
      const fee = position === 1 ? BASE_FEE : DISCOUNTED_FEE;
      return { batchId: batch.id, position, fee };
    }

    // Create a new batch (either no open batch, or existing batch is full)
    const expiresAt = new Date(Date.now() + BATCH_EXPIRY_MINUTES * 60 * 1000);
    const newBatch = await tx.deliveryBatch.create({
      data: {
        restaurantId,
        areaId,
        status: 'open',
        baseFee: BASE_FEE,
        discountedFee: DISCOUNTED_FEE,
        maxDiscountOrders: MAX_DISCOUNT_ORDERS,
        expiresAt,
      },
    });

    return { batchId: newBatch.id, position: 1, fee: BASE_FEE };
  }
}
