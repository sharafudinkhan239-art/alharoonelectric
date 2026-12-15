"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, billStatus } from "@/lib/sale-values.mjs";
import SearchBox from "@/app/components/SearchBox";

export default function SalesPage() {
  const router = useRouter();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchtxt, setSearchtxt] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/sales", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && data.success) {
          setSales(data.data);
        } else if (!cancelled) {
          Swal.fire("Error", data.error || "Failed to load sales", "error");
        }
      } catch (err) {
        if (!cancelled) {
          Swal.fire("Error", err.message || "Failed to load sales", "error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = sales.filter((s) => {
    const q = searchtxt.trim().toLowerCase();
    const matchesSearch = [s.invoiceNumber, s.customerSnapshot?.name || ""].some((v) =>
      String(v || "").toLowerCase().includes(q)
    );
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "unpaid" && billStatus(s) === "unpaid") ||
      (statusFilter === "paid" && billStatus(s) === "paid") ||
      (statusFilter === "partial" && billStatus(s) === "partial");
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sales</h1>
          <p className="text-slate-600">Track all customer sales and outstanding invoices.</p>
        </div>
        <Link
          href="/dashboard/sales/add"
          className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-emerald-600 transition font-medium text-sm"
        >
          + New Sale
        </Link>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <SearchBox
            value={searchtxt}
            onChange={setSearchtxt}
            placeholder="Search by invoice number or customer..."
            className="w-full max-w-md"
          />
          <select
            aria-label="Filter sales by payment status"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partially Paid</option>
            <option value="paid">Paid</option>
          </select>
          <p className="text-xs font-medium text-slate-500 sm:ml-auto">{filtered.length} of {sales.length}</p>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading sales...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center">
            <p className="font-semibold text-slate-700">No sales found</p>
            <p className="mt-1 text-sm text-slate-500">
              {sales.length ? "Try a different search term or status filter." : "Create your first sale to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="p-3 text-sm font-semibold text-slate-700">Invoice #</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Customer</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Date</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Total</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Paid</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Outstanding</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Status</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const balance = s.totalMinor - s.paidMinor;
                  const status = billStatus(s);
                  return (
                    <tr key={s._id} className="border-b border-slate-100">
                      <td className="p-3 text-sm font-mono text-slate-700">{s.invoiceNumber}</td>
                      <td className="p-3 text-sm text-slate-700">{s.customerSnapshot?.name || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">{s.saleDate}</td>
                      <td className="p-3 text-sm text-slate-700 font-medium">{formatMoney(s.totalMinor)}</td>
                      <td className="p-3 text-sm text-slate-600">{formatMoney(s.paidMinor)}</td>
                      <td className="p-3 text-sm text-slate-700 font-bold">
                        {formatMoney(balance)}
                      </td>
                      <td className="p-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            status === "paid"
                              ? "bg-green-100 text-green-700"
                              : status === "partial"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <Link
                          href={`/dashboard/sales/${s._id}`}
                          className="w-full bg-emerald-600 text-white py-1 px-2 rounded text-sm hover:bg-emerald-700 transition block text-center"
                        >
                          View Invoice
                        </Link>
                        {status !== "paid" && (
                          <button
                            onClick={() => router.push(`/dashboard/sales/${s._id}`)}
                            className="w-full mt-1 bg-green-600 text-white py-1 px-2 rounded text-sm hover:bg-green-700 transition block text-center"
                          >
                            Record Payment
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
