"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { formatMoney, billStatus, today } from "@/lib/sale-values.mjs";

const LOW_STOCK_THRESHOLD = 5;

async function fetchList(url) {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  return data.success && Array.isArray(data.data) ? data.data : [];
}

export default function Overview() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, s, pu] = await Promise.all([
          fetchList("/api/products"),
          fetchList("/api/sales"),
          fetchList("/api/purchases"),
        ]);
        if (cancelled) return;
        setProducts(p);
        setSales(s);
        setPurchases(pu);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const todayStr = today();
  const activeProducts = products.filter((p) => p.status === "active");
  const lowStock = products.filter((p) => Number(p.qty || 0) <= LOW_STOCK_THRESHOLD);
  const outOfStock = products.filter((p) => Number(p.qty || 0) <= 0);
  const totalUnits = products.reduce((sum, p) => sum + Number(p.qty || 0), 0);
  const stockValueMinor = products.reduce((sum, p) => sum + Number(p.qty || 0) * Number(p.price || 0) * 100, 0);

  const totalSalesMinor = sales.reduce((sum, s) => sum + Number(s.totalMinor || 0), 0);
  const todaysSales = sales.filter((s) => s.saleDate === todayStr);
  const todaysSalesMinor = todaysSales.reduce((sum, s) => sum + Number(s.totalMinor || 0), 0);
  const salesOutstandingMinor = sales.reduce((sum, s) => sum + Math.max(0, Number(s.totalMinor || 0) - Number(s.paidMinor || 0)), 0);
  const unpaidSalesCount = sales.filter((s) => billStatus(s) !== "paid").length;

  const totalPurchasesMinor = purchases.reduce((sum, p) => sum + Number(p.totalMinor || 0), 0);
  const supplierOutstandingMinor = purchases.reduce((sum, p) => sum + Math.max(0, Number(p.totalMinor || 0) - Number(p.paidMinor || 0)), 0);
  const unpaidPurchasesCount = purchases.filter((p) => billStatus(p) !== "paid").length;

  const recentSales = [...sales].slice(-5).reverse();
  const recentPurchases = [...purchases].slice(-5).reverse();

  const stats = [
    { label: "Total Products", value: loading ? "…" : products.length.toLocaleString(), sub: `${activeProducts.length} active · ${totalUnits.toLocaleString()} units`, icon: "box", href: "/dashboard/products" },
    { label: "Low Stock Items", value: loading ? "…" : lowStock.length.toLocaleString(), sub: `${outOfStock.length} out of stock`, icon: "truck", href: "/dashboard/products" },
    { label: "Stock Value", value: loading ? "…" : formatMoney(Math.round(stockValueMinor)), sub: "At selling price", icon: "wallet", href: "/dashboard/products" },
    { label: "Today's Sales", value: loading ? "…" : formatMoney(todaysSalesMinor), sub: `${todaysSales.length} invoice${todaysSales.length === 1 ? "" : "s"} today`, icon: "cart", href: "/dashboard/sales" },
    { label: "Total Sales", value: loading ? "…" : formatMoney(totalSalesMinor), sub: `${sales.length} invoice${sales.length === 1 ? "" : "s"} · ${unpaidSalesCount} unpaid`, icon: "bill", href: "/dashboard/sales" },
    { label: "Supplier Bills Due", value: loading ? "…" : formatMoney(supplierOutstandingMinor), sub: `${unpaidPurchasesCount} unpaid · of ${formatMoney(totalPurchasesMinor)} purchased`, icon: "truck", href: "/dashboard/supplier-bills" },
  ];

  const statusBadge = (doc) => {
    const s = billStatus(doc);
    return s === "paid"
      ? "bg-emerald-100 text-emerald-700"
      : s === "partial"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-red-100 text-red-700";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Al Haroon Hardware — Overview</h1>
          <p className="text-slate-600">Live summary of your inventory, sales and supplier bills.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/pos" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700">
            <Icon name="cart" size={16} /> Open POS
          </Link>
          <Link href="/dashboard/sales/add" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700">
            <Icon name="plus" size={16} /> New Sale
          </Link>
        </div>
      </div>

      {failed && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
          Could not load live data right now. Check your connection (or MongoDB IP whitelist), then refresh this page.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{stat.label}</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{stat.value}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">{stat.sub}</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
                <Icon name={stat.icon} size={20} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="font-bold text-slate-900">Recent Sales</h2>
            <Link href="/dashboard/sales" className="text-sm font-bold text-emerald-700 transition hover:text-emerald-500">View all</Link>
          </header>
          {loading ? (
            <p className="px-6 py-8 text-sm text-slate-500">Loading sales...</p>
          ) : recentSales.length === 0 ? (
            <p className="px-6 py-8 text-sm text-slate-500">No sales recorded yet. Your first invoice will appear here.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentSales.map((s) => (
                <li key={s._id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                  <div className="min-w-0">
                    <Link href={`/dashboard/sales/${s._id}`} className="block truncate font-mono text-sm font-semibold text-slate-800 hover:text-emerald-700">
                      {s.invoiceNumber}
                    </Link>
                    <p className="truncate text-xs text-slate-500">{s.customerSnapshot?.name || "Walk-in customer"} · {s.saleDate}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-bold text-slate-900">{formatMoney(s.totalMinor)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusBadge(s)}`}>{billStatus(s)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!loading && salesOutstandingMinor > 0 && (
            <p className="border-t border-slate-100 bg-emerald-50 px-6 py-3 text-sm font-semibold text-emerald-800">
              Customer receivables outstanding: {formatMoney(salesOutstandingMinor)}
            </p>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="font-bold text-slate-900">Recent Purchases</h2>
            <Link href="/dashboard/purchases" className="text-sm font-bold text-emerald-700 transition hover:text-emerald-500">View all</Link>
          </header>
          {loading ? (
            <p className="px-6 py-8 text-sm text-slate-500">Loading purchases...</p>
          ) : recentPurchases.length === 0 ? (
            <p className="px-6 py-8 text-sm text-slate-500">No purchases recorded yet. Supplier bills will appear here.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentPurchases.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                  <div className="min-w-0">
                    <Link href={`/dashboard/purchases/${p._id}`} className="block truncate font-mono text-sm font-semibold text-slate-800 hover:text-emerald-700">
                      {p.billNumber}
                    </Link>
                    <p className="truncate text-xs text-slate-500">{p.supplierSnapshot?.name || "Supplier"} · {p.purchaseDate}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-bold text-slate-900">{formatMoney(p.totalMinor)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusBadge(p)}`}>{billStatus(p)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!loading && supplierOutstandingMinor > 0 && (
            <p className="border-t border-slate-100 bg-red-50 px-6 py-3 text-sm font-semibold text-red-700">
              Supplier payments outstanding: {formatMoney(supplierOutstandingMinor)}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
