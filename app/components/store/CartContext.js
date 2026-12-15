"use client";

import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "../Icon";
import Swal from "sweetalert2";
import { formatMoney, moneyToMinor } from "@/lib/sale-values.mjs";

const CartContext = createContext(null);
const STORAGE_KEY = "ah_cart_v1";
const CART_EVENT = "ah-cart-changed";

function subscribeToCart(onStoreChange) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CART_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CART_EVENT, onStoreChange);
  };
}

function getCartSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerCartSnapshot() {
  return null;
}

function parseCart(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(nextItems) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
  } catch {
    // storage unavailable
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function CartProvider({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const router = useRouter();
  const rawCart = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerCartSnapshot);
  const items = useMemo(() => parseCart(rawCart), [rawCart]);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const addItem = useCallback((product) => {
    const current = itemsRef.current;
    const existing = current.find((i) => i.product === product._id);
    const priceMinor = moneyToMinor(product.price);
    if (existing) {
      if (existing.quantity + 1 > (product.qty ?? 0)) {
        Swal.fire("Out of stock", `Only ${product.qty} available`, "error");
        return;
      }
      writeCart(
        current.map((i) =>
          i.product === product._id
            ? { ...i, quantity: i.quantity + 1, lineTotalMinor: (i.quantity + 1) * i.unitCostMinor }
            : i
        )
      );
    } else {
      writeCart([
        ...current,
        {
          product: product._id,
          name: product.name,
          sku: product.sku,
          image: (product.images && product.images[0]) || "",
          quantity: 1,
          unitCostMinor: priceMinor,
          unitPrice: Number(product.price) || 0,
          lineTotalMinor: priceMinor,
          maxQty: product.qty ?? 0,
        },
      ]);
    }
    setDrawerOpen(true);
  }, []);

  const setQty = useCallback((productId, qty) => {
    const next = itemsRef.current
      .map((i) => {
        if (i.product !== productId) return i;
        const q = Math.max(0, Math.min(qty, i.maxQty || qty));
        return { ...i, quantity: q, lineTotalMinor: q * i.unitCostMinor };
      })
      .filter((i) => i.quantity > 0);
    writeCart(next);
  }, []);

  const removeItem = useCallback((productId) => {
    writeCart(itemsRef.current.filter((i) => i.product !== productId));
  }, []);

  const clearCart = useCallback(() => writeCart([]), []);

  const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);
  const totalMinor = useMemo(() => items.reduce((s, i) => s + i.lineTotalMinor, 0), [items]);

  const value = useMemo(
    () => ({ items, count, totalMinor, addItem, setQty, removeItem, clearCart, drawerOpen, setDrawerOpen }),
    [items, count, totalMinor, addItem, setQty, removeItem, clearCart, drawerOpen]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {drawerOpen && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <button type="button" aria-label="Close cart" className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Icon name="cart" size={20} className="text-emerald-600" /> Your Cart
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">{count}</span>
              </h2>
              <button type="button" onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-slate-800" aria-label="Close">
                <Icon name="close" size={22} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <Icon name="cart" size={48} className="text-slate-300" />
                <p className="font-medium text-slate-700">Your cart is empty</p>
                <p className="text-sm text-slate-500">Add some hardware products to get started.</p>
                <Link href="/products" onClick={() => setDrawerOpen(false)} className="mt-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700">
                  Browse Products
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
                  {items.map((item) => (
                    <div key={item.product} className="flex gap-3 rounded-2xl border border-slate-200 p-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <Icon name="box" size={24} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                          <button type="button" onClick={() => removeItem(item.product)} className="text-slate-400 transition hover:text-red-600" aria-label={`Remove ${item.name}`}>
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500">{item.sku} · {formatMoney(item.unitCostMinor)} each</p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => setQty(item.product, item.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100" aria-label="Decrease quantity">
                              <Icon name="minus" size={14} />
                            </button>
                            <span className="w-6 text-center text-sm font-bold text-slate-900">{item.quantity}</span>
                            <button type="button" onClick={() => setQty(item.product, item.quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100" aria-label="Increase quantity">
                              <Icon name="plus" size={14} />
                            </button>
                          </div>
                          <p className="text-sm font-bold text-emerald-700">{formatMoney(item.lineTotalMinor)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-200 px-6 py-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">Subtotal</span>
                    <span className="text-xl font-extrabold text-slate-900">{formatMoney(totalMinor)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      router.push("/checkout");
                    }}
                    className="w-full rounded-full bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    Proceed to Checkout
                  </button>
                  <button type="button" onClick={() => setDrawerOpen(false)} className="mt-2 w-full rounded-full border border-slate-300 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                    Continue Shopping
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </CartContext.Provider>
  );
}
