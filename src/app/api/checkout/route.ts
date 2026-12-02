import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });

    const { items, offsetCarbon } = await req.json();
    const productIds = items.map((i: { id: string }) => i.id);
    const dbProducts = await prisma.product.findMany({ where: { id: { in: productIds } } });

    let totalCents = 0;
    let totalCarbonKg = 0;

    for (const item of items) {
      const product = dbProducts.find((p) => p.id === item.id);
      if (!product) continue;
      totalCents += product.priceCents * item.quantity;
      totalCarbonKg += product.carbonKg * item.quantity;
    }

    const offsetCents = offsetCarbon ? Math.max(50, Math.round(totalCarbonKg * 25)) : 0;
    if (offsetCarbon) totalCents += offsetCents;

    const dbOrder = await prisma.order.create({
      data: {
        totalCents,
        totalCarbonKg,
        offsetPurchased: Boolean(offsetCarbon),
        offsetCents,
        status: 'PENDING',
        items: {
          create: items.map((i: { id: string; quantity: number }) => ({
            productId: i.id,
            quantity: i.quantity,
          })),
        },
      },
    });

    const rzpOrder = await razorpay.orders.create({
      amount: totalCents * 84,
      currency: 'INR',
      receipt: dbOrder.id,
    });

    return NextResponse.json({
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      dbOrderId: dbOrder.id,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 });
  }
}