import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.product.count();
  if (count > 0) return;
  await prisma.product.createMany({
    data: [
      {
        name: 'Bamboo Fiber Travel Mug',
        description: 'Reusable insulated mug with low manufacturing emissions.',
        priceCents: 1499,
        carbonKg: 1.2,
        category: 'Drinkware',
        imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600',
      },
      {
        name: 'Organic Hemp Tote Bag',
        description: '100% unbleached hemp carryall replacing single-use plastics.',
        priceCents: 1999,
        carbonKg: 0.8,
        category: 'Accessories',
        imageUrl: 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=600',
      },
      {
        name: 'Recycled Aluminum Laptop Stand',
        description: 'Ergonomic desk riser forged from post-consumer aluminum.',
        priceCents: 3999,
        carbonKg: 4.5,
        category: 'Workspace',
        imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600',
      },
      {
        name: 'Solar-Powered Desk Lamp',
        description: 'LED task light charged via integrated monocrystalline solar panel.',
        priceCents: 4999,
        carbonKg: 3.1,
        category: 'Lighting',
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600',
      },
    ],
  });
}

main().finally(() => prisma.$disconnect());
