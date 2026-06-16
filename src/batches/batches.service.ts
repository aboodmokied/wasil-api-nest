import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

const BATCH_CONFIG = {
  EXPIRY_MINUTES: 1000,
  DISCOUNTED_FEE: 20,
  MAX_DISCOUNT_ORDERS: 5,
};

@Injectable()
export class BatchesService {
  private readonly logger = new Logger(BatchesService.name);

  constructor(private prisma: PrismaService) {}

  // ── Shared mapper — keeps response shape consistent everywhere ─────────────
  private mapBatch(batch: any) {
    const orderCount = batch._count.orders;
    const baseFee = Number(batch.baseFee);
    const discountedFee = Number(batch.discountedFee);

    return {
      id: batch.id,
      restaurant: { id: batch.restaurant.id, name: batch.restaurant.name },
      orderCount,
      remainingSlots: Math.max(0, batch.maxDiscountOrders - orderCount),
      joiningFee: discountedFee,
      normalFee: baseFee,
      savingsAmount: baseFee - discountedFee,
      expiresAt: batch.expiresAt,
      minutesLeft: Math.max(
        0,
        Math.floor((batch.expiresAt.getTime() - Date.now()) / 60000),
      ),
    };
  }

  // ── Customer: single batch for a specific restaurant+area ─────────────────
  async getAvailableBatch(areaId: string, restaurantId: string) {
    const batch = await this.prisma.deliveryBatch.findFirst({
      where: {
        areaId,
        restaurantId,
        status: 'open',
        expiresAt: { gt: new Date() },
      },
      include: {
        restaurant: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!batch) return null;
    return this.mapBatch(batch);
  }

  // ── Customer: all open batches for an area ────────────────────────────────
  async getAvailableBatchesForArea(areaId: string) {
    const batches = await this.prisma.deliveryBatch.findMany({
      where: {
        areaId,
        status: 'open',
        expiresAt: { gt: new Date() },
      },
      include: {
        restaurant: true,
        _count: { select: { orders: true } },
      },
      orderBy: { expiresAt: 'asc' },
    });

    return batches.map((b) => this.mapBatch(b));
  }

  // ── Customer: single batch by id ──────────────────────────────────────────
  async getBatchById(batchId: string) {
    const batch = await this.prisma.deliveryBatch.findUnique({
      where: { id: batchId },
      include: {
        restaurant: true,
        _count: { select: { orders: true } },
      },
    });

    if (!batch) throw new NotFoundException('Batch not found');
    if (batch.status !== 'open' || batch.expiresAt < new Date()) return null;

    return this.mapBatch(batch);
  }

  // ── Admin: create a batch from an existing confirmed order ────────────────
  async createBatchFromOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: true,
        orderItems: {
          include: { menuItem: { include: { restaurant: true } } },
        },
      },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.batchId) throw new BadRequestException('Order already belongs to a batch');
    if (order.status !== 'confirmed') {
      throw new BadRequestException('Only confirmed orders can be batched');
    }

    const restaurantIds = new Set(
      order.orderItems.map((i) => i.menuItem.restaurantId),
    );
    if (restaurantIds.size > 1) {
      throw new BadRequestException(
        'Orders with multiple restaurants cannot be batched',
      );
    }

    const restaurantId = [...restaurantIds][0];
    if (!restaurantId) throw new BadRequestException('Order has no items');

    const existingBatch = await this.prisma.deliveryBatch.findFirst({
      where: {
        restaurantId,
        areaId: order.areaId,
        status: 'open',
        expiresAt: { gt: new Date() },
      },
    });

    if (existingBatch) {
      throw new BadRequestException(
        `An open batch already exists for this restaurant and area (id: ${existingBatch.id})`,
      );
    }

    const baseFee = Number(order.deliveryFeePaid);
    const expiresAt = new Date(
      Date.now() + BATCH_CONFIG.EXPIRY_MINUTES * 60 * 1000,
    );

    return this.prisma.$transaction(async (tx) => {
      const batch = await tx.deliveryBatch.create({
        data: {
          restaurantId,
          areaId: order.areaId,
          status: 'open',
          baseFee,
          discountedFee: BATCH_CONFIG.DISCOUNTED_FEE,
          maxDiscountOrders: BATCH_CONFIG.MAX_DISCOUNT_ORDERS,
          expiresAt,
        },
      });

      await tx.order.update({
        where: { id: orderId },
        data: { batchId: batch.id, orderPosition: 1, restaurantId },
      });

      return {
        batchId: batch.id,
        restaurantId,
        areaId: order.areaId,
        baseFee,
        discountedFee: BATCH_CONFIG.DISCOUNTED_FEE,
        savings: baseFee - BATCH_CONFIG.DISCOUNTED_FEE,
        expiresAt,
        minutesLeft: BATCH_CONFIG.EXPIRY_MINUTES,
        seedOrderId: orderId,
      };
    });
  }

  // ── Admin: manually dispatch a batch before expiry ────────────────────────
  async dispatchBatchNow(batchId: string) {
    const batch = await this.prisma.deliveryBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) throw new NotFoundException('Batch not found');
    if (batch.status !== 'open') {
      throw new BadRequestException(`Batch status is already: ${batch.status}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deliveryBatch.update({
        where: { id: batchId },
        data: { status: 'assigned' },
        include: {
          _count: { select: { orders: true } },
          restaurant: true,
          area: true,
        },
      });

      await tx.order.updateMany({
        where: { batchId, status: 'confirmed' },
        data: { status: 'out_for_delivery' },
      });

      return updated;
    });
  }

  async completeBatchDelivery(batchId: string) {
    const batch = await this.prisma.deliveryBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) throw new NotFoundException('Batch not found');
    if (batch.status !== 'assigned') {
      throw new BadRequestException(`Batch status is already: ${batch.status}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deliveryBatch.update({
        where: { id: batchId },
        data: { status: 'delivered' },
        include: {
          _count: { select: { orders: true } },
          restaurant: true,
          area: true,
        },
      });

      await tx.order.updateMany({
        where: { batchId, status: 'out_for_delivery' },
        data: { status: 'delivered' },
      });

      return updated;
    });
  }

  // ── Admin: get all batches with optional status filter ────────────────────
  async getAllBatches(status?: 'open' | 'assigned' | 'delivered') {
    const batches = await this.prisma.deliveryBatch.findMany({
      where: status ? { status } : undefined,
      include: {
        restaurant: true,
        area: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return batches.map((b) => ({
      id: b.id,
      restaurant: b.restaurant.name,
      area: b.area.name,
      status: b.status,
      orderCount: b._count.orders,
      baseFee: Number(b.baseFee),
      discountedFee: Number(b.discountedFee),
      expiresAt: b.expiresAt,
      minutesLeft: Math.max(
        0,
        Math.floor((b.expiresAt.getTime() - Date.now()) / 60000),
      ),
      createdAt: b.createdAt,
    }));
  }

  // ── Cron: auto-dispatch expired open batches every minute ─────────────────
  @Cron(CronExpression.EVERY_MINUTE)
  async dispatchExpiredBatches() {
    const expiredBatches = await this.prisma.deliveryBatch.findMany({
      where: { status: 'open', expiresAt: { lt: new Date() } },
      select: { id: true },
    });

    if (expiredBatches.length === 0) return;

    this.logger.log(`Auto-dispatching ${expiredBatches.length} expired batch(es)`);

    for (const { id } of expiredBatches) {
      try {
        await this.dispatchBatchNow(id);
        this.logger.log(`Batch ${id} auto-dispatched`);
      } catch (err) {
        this.logger.error(`Failed to dispatch batch ${id}: ${err.message}`);
      }
    }
  }
}