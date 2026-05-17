import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Cities ─────────────────────────────────────────────────────────
  const riyadh = await prisma.city.upsert({
    where: { id: 'riyadh-id' },
    update: {},
    create: { id: 'riyadh-id', name: 'الرياض' },
  });

  const jeddah = await prisma.city.upsert({
    where: { id: 'jeddah-id' },
    update: {},
    create: { id: 'jeddah-id', name: 'جدة' },
  });

  console.log('✅ Created cities');

  // ── Areas ──────────────────────────────────────────────────────────
  const areas = await Promise.all([
    // Riyadh Areas
    prisma.area.upsert({
      where: { id: 'area-r-1' },
      update: {},
      create: { id: 'area-r-1', name: 'شمال الرياض', cityId: riyadh.id },
    }),
    prisma.area.upsert({
      where: { id: 'area-r-2' },
      update: {},
      create: { id: 'area-r-2', name: 'جنوب الرياض', cityId: riyadh.id },
    }),
    prisma.area.upsert({
      where: { id: 'area-r-3' },
      update: {},
      create: { id: 'area-r-3', name: 'شرق الرياض', cityId: riyadh.id },
    }),
    // Jeddah Areas
    prisma.area.upsert({
      where: { id: 'area-j-1' },
      update: {},
      create: { id: 'area-j-1', name: 'شمال جدة', cityId: jeddah.id },
    }),
    prisma.area.upsert({
      where: { id: 'area-j-2' },
      update: {},
      create: { id: 'area-j-2', name: 'وسط جدة', cityId: jeddah.id },
    }),
    prisma.area.upsert({
      where: { id: 'area-j-3' },
      update: {},
      create: { id: 'area-j-3', name: 'جنوب جدة', cityId: jeddah.id },
    }),
  ]);

  const [r1, r2, r3, j1, j2, j3] = areas;
  console.log(`✅ Created ${areas.length} areas`);

  // ── Delivery Rates ──────────────────────────────────────────────────
  const rates = [
    // Riyadh Intra-city
    { from: r1.id, to: r2.id, price: 15 },
    { from: r1.id, to: r3.id, price: 18 },
    { from: r2.id, to: r3.id, price: 15 },
    
    // Jeddah Intra-city
    { from: j1.id, to: j2.id, price: 12 },
    { from: j1.id, to: j3.id, price: 20 },
    
    // Inter-city (Riyadh <-> Jeddah)
    { from: r1.id, to: j1.id, price: 50 },
    { from: r2.id, to: j2.id, price: 55 },
  ];

  for (const rate of rates) {
    await prisma.deliveryRate.upsert({
      where: { fromAreaId_toAreaId: { fromAreaId: rate.from, toAreaId: rate.to } },
      update: { price: rate.price },
      create: { fromAreaId: rate.from, toAreaId: rate.to, price: rate.price },
    });
    await prisma.deliveryRate.upsert({
      where: { fromAreaId_toAreaId: { fromAreaId: rate.to, toAreaId: rate.from } },
      update: { price: rate.price },
      create: { fromAreaId: rate.to, toAreaId: rate.from, price: rate.price },
    });
  }

  console.log('✅ Created delivery rates');

  // ── Restaurants ───────────────────────────────────────────────────
  const restaurants = await Promise.all([
    prisma.restaurant.upsert({
      where: { id: 'rest-1' },
      update: {},
      create: { id: 'rest-1', name: 'بيت الشاورما', areaId: r1.id },
    }),
    prisma.restaurant.upsert({
      where: { id: 'rest-2' },
      update: {},
      create: { id: 'rest-2', name: 'قصر البرغر', areaId: r1.id },
    }),
    prisma.restaurant.upsert({
      where: { id: 'rest-3' },
      update: {},
      create: { id: 'rest-3', name: 'مطعم ملك المندي', areaId: r2.id },
    }),
    prisma.restaurant.upsert({
      where: { id: 'rest-4' },
      update: {},
      create: { id: 'rest-4', name: 'ركن البيتزا', areaId: r3.id },
    }),
    prisma.restaurant.upsert({
      where: { id: 'rest-5' },
      update: {},
      create: { id: 'rest-5', name: 'بيت الكبسة', areaId: j1.id },
    }),
    // Additional Test Restaurants
    prisma.restaurant.upsert({ where: { id: 'rest-6' }, update: {}, create: { id: 'rest-6', name: 'بيت الفطائر', areaId: r1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-7' }, update: {}, create: { id: 'rest-7', name: 'طعمية بلس', areaId: r2.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-8' }, update: {}, create: { id: 'rest-8', name: 'بيتزا هت', areaId: r3.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-9' }, update: {}, create: { id: 'rest-9', name: 'برغر كينج', areaId: j1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-10' }, update: {}, create: { id: 'rest-10', name: 'كودو', areaId: j2.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-11' }, update: {}, create: { id: 'rest-11', name: 'هرفي', areaId: r1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-12' }, update: {}, create: { id: 'rest-12', name: 'ماكدونالدز', areaId: r2.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-13' }, update: {}, create: { id: 'rest-13', name: 'كنتاكي', areaId: r3.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-14' }, update: {}, create: { id: 'rest-14', name: 'البيك', areaId: j1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-15' }, update: {}, create: { id: 'rest-15', name: 'صب واي', areaId: j2.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-16' }, update: {}, create: { id: 'rest-16', name: 'شاورما جليله', areaId: r1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-17' }, update: {}, create: { id: 'rest-17', name: 'فطيرة الفلافل', areaId: r2.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-18' }, update: {}, create: { id: 'rest-18', name: 'بيتزا دومينوز', areaId: r3.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-19' }, update: {}, create: { id: 'rest-19', name: 'مذاق ورق عنب', areaId: j1.id } }),
    prisma.restaurant.upsert({ where: { id: 'rest-20' }, update: {}, create: { id: 'rest-20', name: 'برغرايزر', areaId: j2.id } }),
  ]);

  console.log('✅ Created restaurants');

  // ── Menu Items ─────────────────────────────────────────────────────
  const menuItems = [
    // rest-1: بيت الشاورما
    { id: 'item-1', restaurantId: 'rest-1', name: 'شاورما دجاج (صغير)', price: 7, category: 'ساندوتش', sortOrder: 1 },
    { id: 'item-2', restaurantId: 'rest-1', name: 'شاورما لحم (صغير)', price: 9, category: 'ساندوتش', sortOrder: 2 },
    { id: 'item-10', restaurantId: 'rest-1', name: 'وجبة شاورما دجاج عربية', price: 22, category: 'وجبات', sortOrder: 1 },
    { id: 'item-11', restaurantId: 'rest-1', name: 'وجبة شاورما لحم عربية', price: 26, category: 'وجبات', sortOrder: 2 },
    { id: 'item-12', restaurantId: 'rest-1', name: 'صحن شاورما مشكل', price: 35, category: 'وجبات', sortOrder: 3 },
    { id: 'item-4', restaurantId: 'rest-1', name: 'بطاطس مقلية', price: 8, category: 'جانبي', sortOrder: 1 },
    { id: 'item-13', restaurantId: 'rest-1', name: 'كبة دجاج (4 قطع)', price: 12, category: 'جانبي', sortOrder: 2 },
    { id: 'item-14', restaurantId: 'rest-1', name: 'بيبسي', price: 5, category: 'مشروبات', sortOrder: 1 },
    { id: 'item-15', restaurantId: 'rest-1', name: 'عصير برتقال طازج', price: 12, category: 'مشروبات', sortOrder: 2 },

    // rest-2: قصر البرغر
    { id: 'item-3', restaurantId: 'rest-2', name: 'برغر كلاسيك', price: 25, category: 'برغر', sortOrder: 1 },
    { id: 'item-20', restaurantId: 'rest-2', name: 'تشيز برغر', price: 28, category: 'برغر', sortOrder: 2 },
    { id: 'item-21', restaurantId: 'rest-2', name: 'برغر دجاج مشوي', price: 24, category: 'برغر', sortOrder: 3 },
    { id: 'item-22', restaurantId: 'rest-2', name: 'حلقات بصل', price: 10, category: 'جانبي', sortOrder: 1 },
    { id: 'item-23', restaurantId: 'rest-2', name: 'أصابع موزاريلا', price: 15, category: 'جانبي', sortOrder: 2 },

    // Others
    { id: 'item-5', restaurantId: 'rest-3', name: 'مندي دجاج', price: 45, category: 'أطباق رئيسية', sortOrder: 1, totalSales: 150 },
    { id: 'item-6', restaurantId: 'rest-4', name: 'بيتزا مارغريتا', price: 35, category: 'بيتزا', sortOrder: 1, totalSales: 95 },
    { id: 'item-7', restaurantId: 'rest-5', name: 'كبسة دجاج', price: 40, category: 'أطباق رئيسية', sortOrder: 1, totalSales: 210 },
    
    // Additional items for rest-6 to rest-20
    { id: 'item-106', restaurantId: 'rest-6', name: 'فطيرة زعتر', price: 10, category: 'فطائر', sortOrder: 1, totalSales: 300 },
    { id: 'item-107', restaurantId: 'rest-6', name: 'فطيرة جبن', price: 12, category: 'فطائر', sortOrder: 2, totalSales: 250 },
    
    { id: 'item-108', restaurantId: 'rest-7', name: 'ساندوتش فلافل', price: 5, category: 'ساندوتشات', sortOrder: 1, totalSales: 500 },
    { id: 'item-109', restaurantId: 'rest-7', name: 'صحن حمص', price: 15, category: 'مقبلات', sortOrder: 2, totalSales: 120 },
    
    { id: 'item-110', restaurantId: 'rest-8', name: 'بيتزا خضار (وسط)', price: 40, category: 'بيتزا', sortOrder: 1, totalSales: 80 },
    { id: 'item-111', restaurantId: 'rest-8', name: 'خبز بالثوم', price: 12, category: 'مقبلات', sortOrder: 2, totalSales: 150 },
    
    { id: 'item-112', restaurantId: 'rest-9', name: 'وجبة وابر', price: 28, category: 'وجبات', sortOrder: 1, totalSales: 210 },
    { id: 'item-113', restaurantId: 'rest-9', name: 'بطاطس مقلية (كبير)', price: 10, category: 'جانبي', sortOrder: 2, totalSales: 340 },
    
    { id: 'item-114', restaurantId: 'rest-10', name: 'ساندوتش دجاج مشوي', price: 22, category: 'ساندوتشات', sortOrder: 1, totalSales: 180 },
    
    { id: 'item-115', restaurantId: 'rest-11', name: 'وجبة سوبر ستار', price: 25, category: 'وجبات', sortOrder: 1, totalSales: 190 },
    
    { id: 'item-116', restaurantId: 'rest-12', name: 'وجبة بيج ماك', price: 24, category: 'وجبات', sortOrder: 1, totalSales: 400 },
    
    { id: 'item-117', restaurantId: 'rest-13', name: 'وجبة زنجر', price: 26, category: 'وجبات', sortOrder: 1, totalSales: 320 },
    
    { id: 'item-118', restaurantId: 'rest-14', name: 'وجبة مسحب دجاج', price: 18, category: 'وجبات', sortOrder: 1, totalSales: 999 },
    { id: 'item-119', restaurantId: 'rest-14', name: 'وجبة بروستد', price: 19, category: 'وجبات', sortOrder: 2, totalSales: 850 },
    
    { id: 'item-120', restaurantId: 'rest-15', name: 'ساندوتش تونا (6 انش)', price: 20, category: 'ساندوتشات', sortOrder: 1, totalSales: 150 },
    
    { id: 'item-121', restaurantId: 'rest-16', name: 'شاورما عربي', price: 22, category: 'وجبات', sortOrder: 1, totalSales: 280 },
    
    { id: 'item-122', restaurantId: 'rest-17', name: 'فطيرة فلافل بالبيض', price: 8, category: 'فطائر', sortOrder: 1, totalSales: 110 },
    
    { id: 'item-123', restaurantId: 'rest-18', name: 'بيتزا دجاج رانش', price: 45, category: 'بيتزا', sortOrder: 1, totalSales: 170 },
    
    { id: 'item-124', restaurantId: 'rest-19', name: 'ورق عنب (10 قطع)', price: 20, category: 'مقبلات', sortOrder: 1, totalSales: 300 },
    
    { id: 'item-125', restaurantId: 'rest-20', name: 'برغر لحم طازج', price: 25, category: 'برغر', sortOrder: 1, totalSales: 220 },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {
        category: item.category,
        sortOrder: item.sortOrder,
        price: item.price,
        totalSales: (item as any).totalSales || 0,
      },
      create: { 
        ...item, 
        isAvailable: true,
        totalSales: (item as any).totalSales || 0,
      },
    });
  }

  console.log('✅ Created menu items');

  // ── Weekly Sales ──────────────────────────────────────────────────
  const { week, year } = getWeekNumber(new Date());
  
  const weeklySalesData = [
    { menuItemId: 'item-1', week, year, salesCount: 45 }, // #1 this week
    { menuItemId: 'item-3', week, year, salesCount: 32 },
    { menuItemId: 'item-5', week, year, salesCount: 28 },
  ];

  for (const ws of weeklySalesData) {
    await prisma.menuItemWeeklySales.upsert({
      where: {
        menuItemId_week_year: {
          menuItemId: ws.menuItemId,
          week: ws.week,
          year: ws.year,
        },
      },
      update: { salesCount: ws.salesCount },
      create: ws,
    });
  }

  console.log('✅ Created weekly sales records');

  // ── Users ──────────────────────────────────────────────────────────
  await prisma.user.upsert({
    where: { id: 'user-1-id' },
    update: {},
    create: {
      id: 'user-1-id',
      name: 'أحمد الخطيب',
      phone: '0501234567',
      address: 'حي النزهة، شارع الثلاثين',
      areaId: r1.id,
      isGuest: false,
      role: 'customer',
    },
  });

  await prisma.user.upsert({
    where: { id: 'guest-1-id' },
    update: {},
    create: {
      id: 'guest-1-id',
      deviceId: 'guest_device_123',
      isGuest: true,
      role: 'customer',
    },
  });

  console.log('✅ Created dummy users');

  // ── Delivery Batches ────────────────────────────────────────────────
  const now = new Date();
  const expireIn30Mins = new Date(now.getTime() + 30 * 60000);
  
  await prisma.deliveryBatch.upsert({
    where: { id: 'batch-1' },
    update: { expiresAt: expireIn30Mins },
    create: {
      id: 'batch-1',
      restaurantId: 'rest-1',
      areaId: r1.id,
      status: 'open',
      baseFee: 15,
      discountedFee: 5,
      maxDiscountOrders: 5,
      expiresAt: expireIn30Mins,
    },
  });

  await prisma.deliveryBatch.upsert({
    where: { id: 'batch-2' },
    update: { expiresAt: expireIn30Mins },
    create: {
      id: 'batch-2',
      restaurantId: 'rest-3',
      areaId: r2.id,
      status: 'open',
      baseFee: 15,
      discountedFee: 8,
      maxDiscountOrders: 3,
      expiresAt: expireIn30Mins,
    },
  });

  console.log('✅ Created dummy delivery batches');

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

function getWeekNumber(date: Date): { week: number; year: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { week: weekNo, year: d.getUTCFullYear() };
}
