"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../Icon";
import { useCart } from "./CartContext";

const links = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function StoreHeader() {
  const { count, setDrawerOpen } = useCart();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-slate-950 text-slate-300">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Icon name="phone" size={13} className="text-emerald-400" /> +92 300 1234567</span>
            <span className="hidden items-center gap-1.5 sm:flex"><Icon name="mail" size={13} className="text-emerald-400" /> sales@alharoonhardware.com</span>
          </div>
          <span className="hidden items-center gap-1.5 md:flex"><Icon name="clock" size={13} className="text-emerald-400" /> Mon–Sat · 9:00 AM – 8:00 PM</span>
        </div>
      </div>

      <div className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Al Haroon Hardware home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Icon name="truck" size={22} />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-slate-900">
                Al Haroon<span className="text-emerald-600"> Hardware</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Tools · Electrical · Plumbing</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Store navigation">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700 sm:block">
              Staff Login
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
              aria-label="Open cart"
            >
              <Icon name="cart" size={18} />
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-bold ring-2 ring-white">
                  {count}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-700 md:hidden"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              <Icon name={mobileOpen ? "close" : "menu"} size={20} />
            </button>
          </div>
        </div>
        {mobileOpen && (
          <nav className="border-t border-slate-100 px-4 py-3 md:hidden" aria-label="Mobile navigation">
            <div className="space-y-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    pathname === link.href ? "bg-emerald-600 text-white" : "text-slate-700 hover:bg-emerald-50"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/login" onClick={() => setMobileOpen(false)} className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-emerald-50">
                Staff Login
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
