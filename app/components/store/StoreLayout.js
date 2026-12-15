"use client";

import { CartProvider } from "./CartContext";
import StoreHeader from "./StoreHeader";
import StoreFooter from "./StoreFooter";

export default function StoreLayout({ children }) {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <StoreHeader />
        <div className="flex-1">{children}</div>
        <StoreFooter />
      </div>
    </CartProvider>
  );
}
