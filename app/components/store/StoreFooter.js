import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import Icon from "../Icon";

export default function StoreFooter() {
  const [year, setYear] = useState(null);

  useEffect(() => {
    // Read the current year only after mount; `new Date()` during render is not
    // allowed during prerender (see next.js blocking-prerender-current-time-client).
    startTransition(() => {
      setYear(new Date().getFullYear());
    });
  }, []);

  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Icon name="truck" size={22} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Al Haroon<span className="text-emerald-400"> Hardware</span>
            </span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Your trusted neighbourhood hardware store for tools, electrical fittings, plumbing supplies and building materials — quality you can depend on, prices you will love.
          </p>
          <div className="mt-5 space-y-2 text-sm">
            <p className="flex items-center gap-2"><Icon name="pin" size={16} className="text-emerald-400" /> Main Bazaar Road, Your City, Pakistan</p>
            <p className="flex items-center gap-2"><Icon name="phone" size={16} className="text-emerald-400" /> +92 300 1234567</p>
            <p className="flex items-center gap-2"><Icon name="mail" size={16} className="text-emerald-400" /> sales@alharoonhardware.com</p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/" className="transition hover:text-emerald-300">Home</Link></li>
            <li><Link href="/products" className="transition hover:text-emerald-300">All Products</Link></li>
            <li><Link href="/checkout" className="transition hover:text-emerald-300">Checkout</Link></li>
            <li><Link href="/about" className="transition hover:text-emerald-300">About Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Support</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/contact" className="transition hover:text-emerald-300">Contact Us</Link></li>
            <li className="flex items-center gap-2"><Icon name="clock" size={15} className="text-emerald-400" /> Mon–Sat: 9 AM – 8 PM</li>
            <li className="flex items-center gap-2"><Icon name="truck" size={15} className="text-emerald-400" /> Same-day local delivery</li>
            <li><Link href="/login" className="transition hover:text-emerald-300">Staff Dashboard</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {year ?? "…"} Al Haroon Hardware. All rights reserved.</p>
          <p>Built with pride for builders, electricians &amp; DIY heroes.</p>
        </div>
      </div>
    </footer>
  );
}
