"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/app/components/Icon";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "overview" },
  { href: "/dashboard/products", label: "Products", icon: "box" },
  { href: "/dashboard/categories", label: "Categories", icon: "category" },
  { href: "/dashboard/suppliers", label: "Suppliers", icon: "people" },
  { href: "/dashboard/customers", label: "Customers", icon: "people" },
  { href: "/dashboard/purchases", label: "Purchases", icon: "truck" },
  { href: "/dashboard/sales", label: "Sales", icon: "arrow" },
  { href: "/pos", label: "POS", icon: "plus" },
  { href: "/dashboard/supplier-bills", label: "Supplier Bills", icon: "bill" },
  { href: "/dashboard/messages", label: "Messages", icon: "mail" },
];

export default function DashboardShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800 md:static">
          <div className="flex items-center gap-2">
            <span className="brand-symbol" style={{ background: "#059669", borderRadius: "0.5rem", width: "2.5rem", height: "2.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="truck" size={20} />
            </span>
            <span className="font-bold text-xl tracking-tight">Al Haroon<span className="text-emerald-400">Hardware</span></span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <Icon name="chevron" size={20} />
          </button>
        </div>
        <nav className="mt-6 space-y-1 px-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto p-4 border-t border-slate-800">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-300 rounded-md hover:bg-slate-800 hover:text-white transition"
          >
            <Icon name="logout" size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex flex-col w-full md:pl-64">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between px-4 bg-white border-b border-slate-200 md:static">
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="md:hidden text-slate-600 hover:text-slate-900"
          >
            <Icon name="menu" size={22} />
          </button>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-500 hidden md:block">Al Haroon Hardware</span>
            <span className="text-xs font-medium bg-emerald-100 text-emerald-700 px-2 py-1 rounded">Admin</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
