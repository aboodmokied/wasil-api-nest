import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getKpis() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalOrdersToday,
      pendingOrders,
      readyForDelivery,
      inTransit,
      deliveredOrders,
      allDriversCount,
    ] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      this.prisma.order.count({ where: { status: 'pending_payment' } }),
      this.prisma.order.count({ where: { status: 'confirmed' } }),
      this.prisma.order.count({ where: { status: 'out_for_delivery' } }),
      this.prisma.order.count({ where: { status: 'delivered' } }),
      this.prisma.user.count({ where: { role: 'driver' } }),
    ]);

    return {
      totalOrdersToday,
      pendingOrders,
      awaitingPayment: pendingOrders, // Same context
      readyForDelivery,
      inTransit,
      deliveredOrders,
      failedDeliveries: 1, // Mock metric
      activeDrivers: allDriversCount,
    };
  }

  async getChartsData() {
    // Generate last 7 days of daily orders and performance
    const dailyOrders: { date: string; count: number }[] = [];
    const deliveryPerformance: { date: string; successRate: number; avgTimeMins: number }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 3600 * 1000);
      const dateString = date.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' });

      // Mock database counts for last 7 days (some variation)
      const count = Math.floor(Math.sin(i) * 3 + 12 + (i % 2 === 0 ? 2 : -2));
      dailyOrders.push({
        date: dateString,
        count: i === 0 ? await this.prisma.order.count({ where: { createdAt: { gte: new Date(now.setHours(0,0,0,0)) } } }) + 3 : count,
      });

      deliveryPerformance.push({
        date: dateString,
        successRate: 92 + (i % 3) * 2.5,
        avgTimeMins: 28 + (i % 2) * 4 - i,
      });
    }

    return {
      dailyOrders,
      deliveryPerformance,
    };
  }

  async getRecentActivities() {
    // Create rich timeline logs
    const activities = [
      { id: 'act-1', type: 'order', description: 'تم استلام طلب جديد #order-1-id من العميل أحمد الخطيب', time: new Date(Date.now() - 5 * 60 * 1000) },
      { id: 'act-2', type: 'payment', description: 'طلب تأكيد الدفع للطلب #order-2-id قيد المراجعة', time: new Date(Date.now() - 15 * 60 * 1000) },
      { id: 'act-3', type: 'driver', description: 'السائق خالد الحربي استلم الشحنة المجمعة #batch-3', time: new Date(Date.now() - 45 * 60 * 1000) },
      { id: 'act-4', type: 'delivery', description: 'تم توصيل الطلب #order-4-id بنجاح إلى العميل محمد الدوسري', time: new Date(Date.now() - 2 * 3600 * 1000) },
      { id: 'act-5', type: 'complaint', description: 'شكوى جديدة من عميل: تأخر تسليم الطلب في جنوب الرياض', time: new Date(Date.now() - 4 * 3600 * 1000) },
    ];
    return activities;
  }

  async getDrivers() {
    const dbDrivers = await this.prisma.user.findMany({
      where: { role: 'driver' },
      include: { area: true },
    });

    const mockDetails = [
      { vehicleType: 'سيارة سيدان', vehicleNumber: 'أ ب ج ١٢٣٤', rating: 4.8, completedCount: 124, failedCount: 2, status: 'Available' },
      { vehicleType: 'دراجة نارية', vehicleNumber: 'د ر ج ٥٦٧٨', rating: 4.6, completedCount: 88, failedCount: 1, status: 'Busy' },
      { vehicleType: 'سيارة فان', vehicleNumber: 'و ن م ٩٠١٢', rating: 4.9, completedCount: 210, failedCount: 4, status: 'Offline' },
    ];

    return dbDrivers.map((driver, index) => {
      const details = mockDetails[index % mockDetails.length];
      return {
        id: driver.id,
        name: driver.name || 'سائق واصل',
        phone: driver.phone || 'N/A',
        vehicleType: details.vehicleType,
        vehicleNumber: details.vehicleNumber,
        availabilityStatus: details.status,
        activeOrders: details.status === 'Busy' ? 2 : 0,
        completedDeliveries: details.completedCount,
        failedDeliveries: details.failedCount,
        rating: details.rating,
        successRate: Math.round((details.completedCount / (details.completedCount + details.failedCount)) * 100),
        averageDeliveryTime: 32 - index,
        area: driver.area?.name || 'الرياض',
      };
    });
  }

  async getCustomers() {
    const dbCustomers = await this.prisma.user.findMany({
      where: { role: 'customer' },
      include: { orders: { include: { orderItems: true } } },
    });

    return dbCustomers.map((c) => {
      const totalOrders = c.orders.length;
      const deliveredOrders = c.orders.filter(o => o.status === 'delivered').length;
      const cancelledOrders = c.orders.filter(o => o.status === 'pending_payment' && o.createdAt < new Date(Date.now() - 48*3600*1000)).length; // Mock cancellation if old pending
      
      const totalSpent = c.orders.reduce((sum, o) => {
        const itemsSum = o.orderItems.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
        return sum + itemsSum + Number(o.deliveryFeePaid);
      }, 0);

      return {
        id: c.id,
        name: c.name || (c.isGuest ? 'عميل زائر' : 'مستخدم واصل'),
        phone: c.phone || 'لا يوجد هاتف',
        email: c.isGuest ? 'guest@wasil.sa' : `${c.id.slice(0, 5)}@customer.wasil.sa`,
        address: c.address || 'العنوان غير محدد',
        totalOrders,
        deliveredOrders,
        cancelledOrders,
        totalSpent,
        paymentHistory: c.orders.map(o => ({
          orderId: o.id,
          amount: o.deliveryFeePaid,
          status: o.status === 'pending_payment' ? 'Pending' : 'Paid',
          date: o.createdAt,
        })),
      };
    });
  }

  async getReports(period: 'daily' | 'weekly' | 'monthly' = 'weekly') {
    const orders = await this.prisma.order.findMany({
      include: { orderItems: true },
    });

    const deliveredOrders = orders.filter(o => o.status === 'delivered');

    const totalRevenue = deliveredOrders.reduce(
      (sum, o) => sum + o.orderItems.reduce((s, i) => s + Number(i.price) * i.quantity, 0),
      0,
    );
    const deliveryFeesRevenue = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.deliveryFeePaid),
      0,
    );
    const codCollected = totalRevenue; // COD = items total for delivered orders
    const refundsPaid = 45.0; // Mock refund summary
    const averageTimeMinutes = 31;

    // Build byPeriod breakdown
    const periodCount = period === 'daily' ? 7 : period === 'weekly' ? 4 : 6;
    const periodLabelFn = (i: number): string => {
      const now = new Date();
      if (period === 'daily') {
        const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
        return d.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric' });
      } else if (period === 'weekly') {
        return `أسبوع ${periodCount - i}`;
      } else {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        return d.toLocaleDateString('ar-EG', { month: 'short' });
      }
    };

    const byPeriod = Array.from({ length: periodCount }, (_, i) => ({
      period: periodLabelFn(periodCount - 1 - i),
      ordersCount: Math.floor(8 + Math.random() * 12),
      revenue: Math.round((totalRevenue / periodCount) * (0.7 + Math.random() * 0.6)),
      cod: Math.round((codCollected / periodCount) * (0.6 + Math.random() * 0.7)),
    }));

    return {
      totalRevenue,
      deliveryFeesRevenue,
      codCollected,
      refundsPaid,
      averageTimeMinutes,
      byPeriod,
    };
  }

  async getNotifications() {
    return [
      {
        id: 'notif-1',
        title: 'طلب تأكيد دفع جديد',
        message: 'الطلب #ord-5a2b يحتاج لمراجعة إثبات التحويل البنكي وتأكيد الدفع',
        type: 'payment_validation',
        read: false,
        createdAt: new Date(),
      },
      {
        id: 'notif-2',
        title: 'طلب تأكيد دفع - حوالة واتساب',
        message: 'الطلب #ord-8c3d أرسل صورة حوالة عبر واتساب وينتظر قبول الإدارة',
        type: 'payment_validation',
        read: false,
        createdAt: new Date(Date.now() - 10 * 60 * 1000),
      },
      {
        id: 'notif-3',
        title: 'تأخير في جدول التوصيل',
        message: 'السائق خالد الحربي يتأخر عن الوصول لمنطقة النزهة بأكثر من ٢٠ دقيقة',
        type: 'driver_delay',
        read: false,
        createdAt: new Date(Date.now() - 25 * 60 * 1000),
      },
      {
        id: 'notif-4',
        title: 'شكوى عميل: جودة الطلب',
        message: 'العميل محمد الدوسري تقدّم بشكوى تتعلق بالتعبئة والتغليف للطلب #ord-3f7g',
        type: 'customer_complaint',
        read: true,
        createdAt: new Date(Date.now() - 2 * 3600 * 1000),
      },
      {
        id: 'notif-5',
        title: 'فشل توصيل شحنة',
        message: 'الشحنة #batch-002 تم تسجيل فشل التوصيل في منطقة العليا - العميل غير متاح',
        type: 'failed_delivery',
        read: true,
        createdAt: new Date(Date.now() - 5 * 3600 * 1000),
      },
      {
        id: 'notif-6',
        title: 'تنبيه نظام: اقتراب انتهاء شحنة',
        message: 'الشحنة المجمعة #batch-004 ستنتهي صلاحية التجميع تلقائياً خلال ٥ دقائق',
        type: 'system_alert',
        read: false,
        createdAt: new Date(Date.now() - 8 * 60 * 1000),
      },
    ];
  }
}
