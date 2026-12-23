import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const BOUQUETS = [
  {
    slug: 'lavande-royale',
    name: 'Lavande Royale',
    subtitle: 'Воздушная композиция с французской лавандой и розами Охара',
    description:
      'Флагманский букет дома Velvet. Нежный аромат прованской лаванды переплетается с бархатными лепестками сливочно-белых и дымчато-сиреневых садовых роз. Оформлен в полупрозрачную матовую кальку и перевязан шёлковой лентой оттенка пыльной сливы.',
    composition: JSON.stringify([
      'Садовая роза Охара — 9 шт.',
      'Французская лаванда — 7 веток',
      'Эустома кремовая — 5 веток',
      'Эвкалипт Синерея — 4 ветки',
      'Матовая дизайнерская калька и шёлковая лента',
    ]),
    price: 890000,
    color: 'lavender',
    occasion: 'romance',
    imageUrl: '/images/bouquets/lavande-royale.jpg',
    stock: 14,
    featured: true,
  },
  {
    slug: 'nuage-blanc',
    name: 'Nuage Blanc',
    subtitle: 'Облако из молочных пионов и белоснежных ранункулюсов',
    description:
      'Изысканная монохромная композиция в молочно-белой гамме. Пышные бутоны белых пионов и шёлковые ранункулюсы создают ощущение утреннего света и абсолютной лёгкости.',
    composition: JSON.stringify([
      'Пион Дюшес де Немур — 7 шт.',
      'Ранункулюс Ханой белый — 9 шт.',
      'Фрезия белая — 5 веток',
      'Шёлковая лента молочного оттенка',
    ]),
    price: 1140000,
    color: 'white',
    occasion: 'wedding',
    imageUrl: '/images/bouquets/nuage-blanc.jpg',
    stock: 9,
    featured: true,
  },
  {
    slug: 'velours-de-nuit',
    name: 'Velours de Nuit',
    subtitle: 'Глубокие сливово-лавандовые гортензии и пионовидные розы',
    description:
      'Вечерняя драматургия цвета: бархатная гортензия глубокого лавандового тона в сочетании с редкими сиреневыми розами Memory Lane. Выбор для особенных признаний и торжественных поводов.',
    composition: JSON.stringify([
      'Гортензия лавандовая — 3 шапки',
      'Роза Memory Lane — 11 шт.',
      'Маттиола сиреневая — 5 веток',
      'Клематис сливовый — 3 ветки',
    ]),
    price: 1280000,
    color: 'lilac',
    occasion: 'birthday',
    imageUrl: '/images/bouquets/velours-de-nuit.jpg',
    stock: 7,
    featured: true,
  },
  {
    slug: 'poudre-de-soie',
    name: 'Poudre de Soie',
    subtitle: 'Пудровые пионы, эустома и невесомая лаванда',
    description:
      'Деликатный пудрово-розовый букет с лавандовыми полутонами. Создан для тёплых поздравлений, дней рождения и моментов искренней благодарности.',
    composition: JSON.stringify([
      'Пион Сара Бернар — 7 шт.',
      'Эустома пудровая — 6 веток',
      'Лаванда деликатная — 5 веток',
      'Озотамнус белый — 3 ветки',
    ]),
    price: 960000,
    color: 'powder',
    occasion: 'birthday',
    imageUrl: '/images/bouquets/poudre-de-soie.jpg',
    stock: 11,
    featured: true,
  },
  {
    slug: 'matin-en-provence',
    name: 'Matin en Provence',
    subtitle: 'Монобукет ароматной лаванды и белых тюльпанов',
    description:
      'Свежесть раннего утра в Провансе. Хрустящие белые пионовидные тюльпаны в объятиях душистых веточек лаванды — лаконичный и утончённый комплимент.',
    composition: JSON.stringify([
      'Тюльпан пионовидный белый — 15 шт.',
      'Лаванда свежая — 11 веток',
      'Крафт-калька молочного оттенка',
    ]),
    price: 640000,
    color: 'lavender',
    occasion: 'gratitude',
    imageUrl: '/images/bouquets/matin-en-provence.jpg',
    stock: 18,
    featured: false,
  },
  {
    slug: 'etoile-d-ivoire',
    name: 'Étoile d’Ivoire',
    subtitle: 'Скульптурные белые каллы, розы и сиреневый дельфиниум',
    description:
      'Архитектурный минимализм в современной флористике. Идеальные линии белых калл оттеняются акварельными мазками нежно-сиреневого дельфиниума.',
    composition: JSON.stringify([
      'Калла белоснежная — 9 шт.',
      'Дельфиниум сиреневый — 4 ветки',
      'Роза Плая Бланка — 7 шт.',
      'Атласная лента слоновой кости',
    ]),
    price: 1050000,
    color: 'white',
    occasion: 'romance',
    imageUrl: '/images/bouquets/etoile-d-ivoire.jpg',
    stock: 8,
    featured: false,
  },
  {
    slug: 'brume-d-iris',
    name: 'Brume d’Iris',
    subtitle: 'Воздушная композиция с ирисами, тюльпанами и эвкалиптом',
    description:
      'Лёгкий как утренняя дымка букет с нежными лавандовыми ирисами и кремовыми тюльпанами. Отлично подойдёт в качестве стильного подарка без повода.',
    composition: JSON.stringify([
      'Ирис лавандовый — 11 шт.',
      'Тюльпан кремовый — 9 шт.',
      'Эвкалипт бэби блю — 5 веток',
      'Матовая упаковка Velvet',
    ]),
    price: 590000,
    color: 'lilac',
    occasion: 'gratitude',
    imageUrl: '/images/bouquets/brume-d-iris.jpg',
    stock: 16,
    featured: false,
  },
  {
    slug: 'chanson-d-amour',
    name: 'Chanson d’Amour',
    subtitle: 'Роскошная охапка пудровых и лавандовых садовых роз',
    description:
      'Авторская композиция из 25 отборных роз двух родственных оттенков — пудрового и дымчато-лавандового. Безупречная классика в современном прочтении.',
    composition: JSON.stringify([
      'Роза Квиксэнд — 13 шт.',
      'Роза Эрл Грей — 12 шт.',
      'Ветка лаванды для аромата — 3 шт.',
      'Шёлковая лента ручной работы',
    ]),
    price: 1490000,
    color: 'powder',
    occasion: 'romance',
    imageUrl: '/images/bouquets/chanson-d-amour.jpg',
    stock: 6,
    featured: true,
  },
];

async function main() {
  console.log('🌸 Seeding Velvet database...');

  // 1. Admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@velvet.flowers';
  const adminPassword = process.env.ADMIN_PASSWORD || 'velvet-admin-2026';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      name: 'Елена Волкова (Управляющая Velvet)',
      passwordHash,
      role: 'ADMIN',
    },
  });

  // 2. Bouquets
  const seededBouquets = [];
  for (const b of BOUQUETS) {
    const record = await prisma.bouquet.upsert({
      where: { slug: b.slug },
      update: b,
      create: b,
    });
    seededBouquets.push(record);
  }

  // 3. Demo orders for rich analytics on first launch
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

    const demoOrders = [
      {
        orderNumber: 'VLV-2026-1001',
        status: 'COMPLETED',
        customerName: 'Мадина Каримова',
        customerEmail: 'madina.k@example.uz',
        customerPhone: '+998 (90) 123-45-67',
        deliveryMethod: 'COURIER',
        deliveryAddress: 'Ташкент, Ц-1, ул. Шахрисабз, д. 14, кв. 8',
        deliveryDate: '2026-12-18',
        deliveryTime: '14:00–16:00',
        cardMessage: 'С днём рождения! Пусть каждый день будет таким же нежным.',
        subtotal: 890000,
        deliveryFee: 0,
        totalAmount: 890000,
        source: 'STOREFRONT',
        createdAt: daysAgo(5),
        bouquet: seededBouquets[0],
        size: 'M',
      },
      {
        orderNumber: 'VLV-2026-1002',
        status: 'DELIVERING',
        customerName: 'Тимур Рахимов',
        customerEmail: 't.rakhimov@example.uz',
        customerPhone: '+998 (97) 555-88-21',
        deliveryMethod: 'EXPRESS',
        deliveryAddress: 'Ташкент, Tashkent City, Boulevard, д. 5',
        deliveryDate: '2026-12-23',
        deliveryTime: '18:00–20:00',
        cardMessage: 'Для самой прекрасной.',
        subtotal: 1539000,
        deliveryFee: 90000,
        totalAmount: 1629000,
        source: 'AI_AGENT',
        createdAt: daysAgo(3),
        bouquet: seededBouquets[1],
        size: 'L',
      },
      {
        orderNumber: 'VLV-2026-1003',
        status: 'ASSEMBLING',
        customerName: 'Нигора Азимова',
        customerEmail: 'n.azimova@example.uz',
        customerPhone: '+998 (99) 741-22-09',
        deliveryMethod: 'COURIER',
        deliveryAddress: 'Ташкент, пр-т Амира Темура, д. 45',
        deliveryDate: '2026-12-24',
        deliveryTime: '10:00–12:00',
        cardMessage: 'Благодарю за вдохновение и тёплую встречу!',
        subtotal: 1280000,
        deliveryFee: 0,
        totalAmount: 1280000,
        source: 'STOREFRONT',
        createdAt: daysAgo(2),
        bouquet: seededBouquets[2],
        size: 'M',
      },
      {
        orderNumber: 'VLV-2026-1004',
        status: 'PAID',
        customerName: 'Сардор Усманов',
        customerEmail: 's.usmanov@example.uz',
        customerPhone: '+998 (93) 301-90-14',
        deliveryMethod: 'COURIER',
        deliveryAddress: 'Ташкент, ул. Мирабад, д. 28',
        deliveryDate: '2026-12-24',
        deliveryTime: '16:00–18:00',
        cardMessage: 'Люблю тебя бесконечно.',
        subtotal: 1490000,
        deliveryFee: 0,
        totalAmount: 1490000,
        source: 'AI_AGENT',
        createdAt: daysAgo(1),
        bouquet: seededBouquets[7],
        size: 'M',
      },
      {
        orderNumber: 'VLV-2026-1005',
        status: 'COMPLETED',
        customerName: 'Дилноза Саидова',
        customerEmail: 'd.saidova@example.uz',
        customerPhone: '+998 (91) 210-44-33',
        deliveryMethod: 'PICKUP',
        deliveryAddress: 'Самовывоз из бутика Velvet (Ташкент, ул. Тараса Шевченко, 24)',
        deliveryDate: '2026-12-20',
        deliveryTime: '12:00–14:00',
        cardMessage: null,
        subtotal: 960000,
        deliveryFee: 0,
        totalAmount: 960000,
        source: 'BUILDER',
        createdAt: daysAgo(4),
        bouquet: seededBouquets[3],
        size: 'M',
      },
    ];

    for (const o of demoOrders) {
      await prisma.order.create({
        data: {
          orderNumber: o.orderNumber,
          status: o.status,
          customerName: o.customerName,
          customerEmail: o.customerEmail,
          customerPhone: o.customerPhone,
          deliveryMethod: o.deliveryMethod,
          deliveryAddress: o.deliveryAddress,
          deliveryDate: o.deliveryDate,
          deliveryTime: o.deliveryTime,
          cardMessage: o.cardMessage,
          subtotal: o.subtotal,
          deliveryFee: o.deliveryFee,
          totalAmount: o.totalAmount,
          source: o.source,
          createdAt: o.createdAt,
          items: {
            create: [
              {
                bouquetId: o.bouquet.id,
                title: o.bouquet.name,
                size: o.size,
                unitPrice: o.subtotal,
                quantity: 1,
              },
            ],
          },
        },
      });
    }

    // Seed initial AI agent log entries so the monitor looks alive right away
    await prisma.agentLog.createMany({
      data: [
        {
          sessionId: 'demo-session-1',
          agentName: 'ORCHESTRATOR',
          action: 'Анализ запроса клиента: подбор букета на романтический вечер до 1 000 000 сум',
          status: 'SUCCESS',
          durationMs: 42,
          createdAt: daysAgo(1),
        },
        {
          sessionId: 'demo-session-1',
          agentName: 'FLORIST',
          action: 'Поиск букетов в каталоге через MCP',
          mcpTool: 'search_bouquets',
          toolInput: JSON.stringify({ occasion: 'romance', maxPrice: 1000000 }),
          toolOutput: JSON.stringify({ found: 2, topMatch: 'Lavande Royale' }),
          status: 'SUCCESS',
          durationMs: 68,
          createdAt: daysAgo(1),
        },
        {
          sessionId: 'demo-session-1',
          agentName: 'LOGISTICS',
          action: 'Проверка остатков и расчёт доставки через MCP',
          mcpTool: 'check_inventory',
          toolInput: JSON.stringify({ bouquetSlug: 'lavande-royale', deliveryMethod: 'COURIER' }),
          toolOutput: JSON.stringify({ inStock: true, stock: 14, deliveryFee: 0 }),
          status: 'SUCCESS',
          durationMs: 51,
          createdAt: daysAgo(1),
        },
      ],
    });
  }

  console.log(`✅ Seeded ${seededBouquets.length} bouquets, admin (${adminEmail}), and demo data.`);
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
