"use client";

import { useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";
import StoreLayout from "@/app/components/store/StoreLayout";
import { useCart } from "@/app/components/store/CartContext";
import Icon from "@/app/components/Icon";
import { formatMoney } from "@/lib/sale-values.mjs";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40";

export default function CheckoutPage() {
  return (
    <StoreLayout>
      <CheckoutContent />
    </StoreLayout>
  );
}

function CheckoutContent() {
  const { items, count, totalMinor, setQty, removeItem, clearCart } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (items.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          notes: form.notes.trim(),
          items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Unable to place your order");
      setPlaced(data.data);
      clearCart();
    } catch (err) {
      Swal.fire("Order failed", err.message || "Please try again", "error");
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
        <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Icon name="check" size={40} />
          </span>
          <h1 className="mt-6 text-3xl font-extrabold text-slate-900">Order placed successfully!</h1>
          <p className="mt-3 text-slate-600">
            Your invoice number is <span className="font-mono font-bold text-emerald-700">{placed.invoiceNumber}</span> and the total is{" "}
            <span className="font-bold text-slate-900">{formatMoney(placed.totalMinor)}</span>.
          </p>
          <p className="mt-2 text-sm text-slate-500">Please keep your invoice number handy. Our team will call you shortly to confirm delivery.</p>
          <Link href="/products" className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-700">
            Continue Shopping <Icon name="arrow" size={16} />
          </Link>
        </section>
    );
  }

  if (items.length === 0) {
    return (
        <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Icon name="cart" size={36} />
          </span>
          <h1 className="mt-6 text-2xl font-extrabold text-slate-900">Your cart is empty</h1>
          <p className="mt-2 text-slate-500">Add some products first, then come back here to check out.</p>
          <Link href="/products" className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-700">
            <Icon name="box" size={16} /> Browse Products
          </Link>
        </section>
    );
  }

  return (
    <>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Almost there</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Checkout</h1>
          <p className="mt-2 text-slate-300">{count} item{count !== 1 ? "s" : ""} · Pay on delivery · Same-day dispatch within the city</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <form onSubmit={handleSubmit} className="grid items-start gap-8 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">1</span>
                Delivery Details
              </h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="co-name" className="mb-1.5 block text-sm font-semibold text-slate-700">Full name *</label>
                  <input id="co-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="co-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">Phone *</label>
                  <input id="co-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03xx xxxxxxx" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="co-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
                  <input id="co-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="co-address" className="mb-1.5 block text-sm font-semibold text-slate-700">Delivery address</label>
                  <input id="co-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street, area, city" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="co-notes" className="mb-1.5 block text-sm font-semibold text-slate-700">Order notes</label>
                  <textarea id="co-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything we should know? (landmark, delivery time...)" className={inputClass} />
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">2</span>
                Payment
              </h2>
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <Icon name="wallet" size={20} className="mt-0.5 shrink-0 text-emerald-700" />
                <p>
                  <span className="font-bold">Cash on delivery.</span> Pay in cash or by bank transfer when your order arrives. Your order is saved as a proper invoice in our system.
                </p>
              </div>
            </div>
          </div>

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>
            <ul className="mt-5 space-y-4">
              {items.map((item) => (
                <li key={item.product} className="flex gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300"><Icon name="box" size={22} /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">{formatMoney(item.unitCostMinor)} each</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button type="button" onClick={() => setQty(item.product, item.quantity - 1)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100" aria-label="Decrease quantity">
                        <Icon name="minus" size={12} />
                      </button>
                      <span className="w-5 text-center text-sm font-bold">{item.quantity}</span>
                      <button type="button" onClick={() => setQty(item.product, item.quantity + 1)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100" aria-label="Increase quantity">
                        <Icon name="plus" size={12} />
                      </button>
                      <button type="button" onClick={() => removeItem(item.product)} className="ml-1 text-slate-400 transition hover:text-red-600" aria-label={`Remove ${item.name}`}>
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-slate-900">{formatMoney(item.lineTotalMinor)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 space-y-2 border-t border-slate-200 pt-5 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatMoney(totalMinor)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Delivery</span><span className="font-semibold text-emerald-700">Confirmed by phone</span></div>
              <div className="flex justify-between pt-2 text-base font-extrabold text-slate-900"><span>Total</span><span>{formatMoney(totalMinor)}</span></div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-b-2 border-white" /> Placing order...
                </>
              ) : (
                <>
                  <Icon name="check" size={16} /> Place Order · {formatMoney(totalMinor)}
                </>
              )}
            </button>
            <Link href="/products" className="mt-3 block text-center text-sm font-semibold text-slate-500 transition hover:text-emerald-700">
              Continue shopping
            </Link>
          </aside>
        </form>
      </section>
    </>
  );
}
