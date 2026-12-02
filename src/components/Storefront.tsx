'use client';

import { useState } from 'react';
import { Leaf, ShoppingCart, ShieldCheck, Plus, Minus, CheckCircle2 } from 'lucide-react';

type Product = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  carbonKg: number;
  category: string;
  imageUrl: string;
};

export default function Storefront({ products }: { products: Product[] }) {
  const [cart, setCart] = useState<{ [id: string]: number }>({});
  const [offsetCarbon, setOffsetCarbon] = useState(true);
  const [loading, setLoading] = useState(false);
  const [paidOrderId, setPaidOrderId] = useState<string | null>(null);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const cartItems = products.filter((p) => cart[p.id]).map((p) => ({ ...p, quantity: cart[p.id] }));
  const subtotalCents = cartItems.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
  const totalCarbonKg = cartItems.reduce((sum, i) => sum + i.carbonKg * i.quantity, 0);
  const offsetCents = offsetCarbon && totalCarbonKg > 0 ? Math.max(50, Math.round(totalCarbonKg * 25)) : 0;
  const finalTotalCents = subtotalCents + offsetCents;

  const handleCheckout = async () => {
    setLoading(true);
    setPaidOrderId(null);
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cartItems.map((i) => ({ id: i.id, quantity: i.quantity })),
        offsetCarbon,
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (!data.rzpOrderId) return;

    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: data.amount,
      currency: data.currency,
      name: 'EcoCart',
      description: `Order with ${totalCarbonKg.toFixed(2)} kg CO2e tracking`,
      order_id: data.rzpOrderId,
      handler: async function (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) {
        const verifyRes = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...response, dbOrderId: data.dbOrderId }),
        });
        const verifyData = await verifyRes.json();
        if (verifyData.success) {
          setCart({});
          setPaidOrderId(data.dbOrderId);
        }
      },
      theme: { color: '#047857' },
    };

    const rzp = new (window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }).Razorpay(options);
    rzp.open();
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b bg-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-700 font-bold text-xl">
          <Leaf className="w-6 h-6" />
          <span>EcoCart</span>
        </div>
        <span className="text-sm text-stone-500">Carbon-Aware Marketplace</span>
      </header>

      {paidOrderId && (
        <div className="max-w-6xl mx-auto mt-6 px-6">
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <p className="text-sm font-medium">
              Payment verified! Order <span className="font-mono">{paidOrderId}</span> saved to PostgreSQL.
            </p>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 grid sm:grid-cols-2 gap-6">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-xl border p-4 flex flex-col justify-between shadow-sm">
              <div>
                <img src={product.imageUrl} alt={product.name} className="w-full h-44 object-cover rounded-lg mb-4" />
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-stone-400">{product.category}</span>
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${product.carbonKg <= 1.5 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {product.carbonKg} kg CO₂e
                  </span>
                </div>
                <h2 className="font-semibold text-lg">{product.name}</h2>
                <p className="text-sm text-stone-600 mt-1">{product.description}</p>
              </div>
              <div className="mt-4 pt-4 border-t flex items-center justify-between">
                <span className="font-bold text-lg">${(product.priceCents / 100).toFixed(2)}</span>
                <button onClick={() => updateQty(product.id, 1)} className="bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </section>

        <aside className="bg-white rounded-xl border p-6 h-fit shadow-sm">
          <div className="flex items-center gap-2 font-bold text-lg mb-4">
            <ShoppingCart className="w-5 h-5 text-emerald-700" />
            <h2>Your EcoCart</h2>
          </div>

          {cartItems.length === 0 ? (
            <p className="text-sm text-stone-500">Your cart is empty. Add products to see their carbon impact.</p>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-stone-500">{(item.carbonKg * item.quantity).toFixed(2)} kg CO₂e</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQty(item.id, -1)} className="p-1 border rounded"><Minus className="w-3 h-3" /></button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="p-1 border rounded"><Plus className="w-3 h-3" /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-4">
                <div className="flex justify-between text-sm font-medium text-emerald-900">
                  <span>Total Footprint:</span>
                  <span>{totalCarbonKg.toFixed(2)} kg CO₂e</span>
                </div>
                <label className="mt-3 flex items-start gap-2 cursor-pointer text-xs text-emerald-800">
                  <input type="checkbox" checked={offsetCarbon} onChange={(e) => setOffsetCarbon(e.target.checked)} className="mt-0.5 accent-emerald-700" />
                  <span>Offset my carbon footprint (+${(offsetCents / 100).toFixed(2)}) via verified reforestation credits</span>
                </label>
              </div>

              <div className="space-y-1 text-sm border-t pt-3 mb-4">
                <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>${(subtotalCents / 100).toFixed(2)}</span></div>
                {offsetCarbon && <div className="flex justify-between text-emerald-700"><span>Carbon Offset</span><span>${(offsetCents / 100).toFixed(2)}</span></div>}
                <div className="flex justify-between font-bold text-base pt-2"><span>Total</span><span>${(finalTotalCents / 100).toFixed(2)}</span></div>
              </div>

              <button onClick={handleCheckout} disabled={loading} className="w-full bg-stone-900 hover:bg-stone-800 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition">
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Opening Razorpay...' : 'Checkout with Razorpay'}
              </button>
            </>
          )}
        </aside>
      </main>
    </div>
  );
}
