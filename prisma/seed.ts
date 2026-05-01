import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Areas ──────────────────────────────────────────────────────────
  const areas = await Promise.all([
    prisma.area.upsert({
      where: { id: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d' },
      update: {},
      create: { id: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', name: 'شمال الرياض', city: 'الرياض' },
    }),
    prisma.area.upsert({
      where: { id: '2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e' },
      update: {},
      create: { id: '2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e', name: 'جنوب الرياض', city: 'الرياض' },
    }),
    prisma.area.upsert({
      where: { id: '3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f' },
      update: {},
      create: { id: '3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f', name: 'شرق الرياض', city: 'الرياض' },
    }),
    prisma.area.upsert({
      where: { id: '4d5e6f7a-8b9c-0d1e-2f3a-4b5c6d7e8f9a' },
      update: {},
      create: { id: '4d5e6f7a-8b9c-0d1e-2f3a-4b5c6d7e8f9a', name: 'غرب الرياض', city: 'الرياض' },
    }),
    prisma.area.upsert({
      where: { id: '5e6f7a8b-9c0d-1e2f-3a4b-5c6d7e8f9a0b' },
      update: {},
      create: { id: '5e6f7a8b-9c0d-1e2f-3a4b-5c6d7e8f9a0b', name: 'شمال جدة', city: 'جدة' },
    }),
    prisma.area.upsert({
      where: { id: '6f7a8b9c-0d1e-2f3a-4b5c-6d7e8f9a0b1c' },
      update: {},
      create: { id: '6f7a8b9c-0d1e-2f3a-4b5c-6d7e8f9a0b1c', name: 'جنوب جدة', city: 'جدة' },
    }),
  ]);

  console.log(`✅ Created ${areas.length} areas`);

  // ── Restaurants ───────────────────────────────────────────────────
  const r1 = await prisma.restaurant.upsert({
    where: { id: '11111111-1111-1111-1111-111111111111' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'بيت الشاورما',
      areaId: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d',
      isActive: true,
    },
  });

  const r2 = await prisma.restaurant.upsert({
    where: { id: '22222222-2222-2222-2222-222222222222' },
    update: {},
    create: {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'قصر البرغر',
      areaId: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d',
      isActive: true,
    },
  });

  const r3 = await prisma.restaurant.upsert({
    where: { id: '33333333-3333-3333-3333-333333333333' },
    update: {},
    create: {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'مطعم ملك المندي',
      areaId: '2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e',
      isActive: true,
    },
  });

  const r4 = await prisma.restaurant.upsert({
    where: { id: '44444444-4444-4444-4444-444444444444' },
    update: {},
    create: {
      id: '44444444-4444-4444-4444-444444444444',
      name: 'ركن البيتزا',
      areaId: '3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f',
      isActive: true,
    },
  });

  const r5 = await prisma.restaurant.upsert({
    where: { id: '55555555-5555-5555-5555-555555555555' },
    update: {},
    create: {
      id: '55555555-5555-5555-5555-555555555555',
      name: 'بيت الكبسة',
      areaId: '5e6f7a8b-9c0d-1e2f-3a4b-5c6d7e8f9a0b',
      isActive: true,
    },
  });

  console.log('✅ Created restaurants');

  // ── Menu Items ─────────────────────────────────────────────────────
  const menuItems = [
    // بيت الشاورما
    { id: '11111111-0000-0000-0000-000000000001', restaurantId: r1.id, name: 'شاورما دجاج', price: 18 },
    { id: '11111111-0000-0000-0000-000000000002', restaurantId: r1.id, name: 'شاورما لحم', price: 22 },
    { id: '11111111-0000-0000-0000-000000000003', restaurantId: r1.id, name: 'حمص بالزيت', price: 8 },
    { id: '11111111-0000-0000-0000-000000000004', restaurantId: r1.id, name: 'عصير ليمون بالنعناع', price: 10 },

    // قصر البرغر
    { id: '22222222-0000-0000-0000-000000000001', restaurantId: r2.id, name: 'برغر كلاسيك', price: 25 },
    { id: '22222222-0000-0000-0000-000000000002', restaurantId: r2.id, name: 'برغر دبل تشيز', price: 32 },
    { id: '22222222-0000-0000-0000-000000000003', restaurantId: r2.id, name: 'بطاطس مقلية', price: 12 },
    { id: '22222222-0000-0000-0000-000000000004', restaurantId: r2.id, name: 'كولا', price: 7 },

    // مطعم ملك المندي
    { id: '33333333-0000-0000-0000-000000000001',  restaurantId: r3.id, name: 'مندي دجاج', price: 45 },
    { id: '33333333-0000-0000-0000-000000000002', restaurantId: r3.id, name: 'مندي لحم', price: 65 },
    { id: '33333333-0000-0000-0000-000000000003', restaurantId: r3.id, name: 'رز بخاري', price: 20 },
    { id: '33333333-0000-0000-0000-000000000004', restaurantId: r3.id, name: 'شوربة عدس', price: 10 },

    // ركن البيتزا
    { id: '44444444-0000-0000-0000-000000000001', restaurantId: r4.id, name: 'بيتزا مارغريتا', price: 35 },
    { id: '44444444-0000-0000-0000-000000000002', restaurantId: r4.id, name: 'بيتزا دجاج', price: 40 },
    { id: '44444444-0000-0000-0000-000000000003', restaurantId: r4.id, name: 'بيتزا خضار', price: 30 },
    { id: '44444444-0000-0000-0000-000000000004', restaurantId: r4.id, name: 'فطائر بالجبن', price: 15 },

    // بيت الكبسة
    { id: '55555555-0000-0000-0000-000000000001', restaurantId: r5.id, name: 'كبسة دجاج', price: 40 },
    { id: '55555555-0000-0000-0000-000000000002', restaurantId: r5.id, name: 'كبسة لحم', price: 60 },
    { id: '55555555-0000-0000-0000-000000000003', restaurantId: r5.id, name: 'سلطة خضراء', price: 12 },
    { id: '55555555-0000-0000-0000-000000000004', restaurantId: r5.id, name: 'عصير تمر هندي', price: 8 },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {},
      create: { ...item, isAvailable: true },
    });
  }

  console.log(`✅ Created ${menuItems.length} menu items`);

  // ── Users ──────────────────────────────────────────────────────────
  await prisma.user.upsert({
    where: { id: 'user-1-id' },
    update: {},
    create: {
      id: 'user-1-id',
      name: 'أحمد الخطيب',
      phone: '0501234567',
      address: 'حي النزهة، شارع الثلاثين',
      areaId: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d',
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
  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
