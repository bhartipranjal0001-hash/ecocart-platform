import { prisma } from '@/lib/prisma';
import Storefront from '@/components/Storefront';

export default async function HomePage() {
  const products = await prisma.product.findMany();
  return <Storefront products={products} />;
}
