"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, billStatus } from "@/lib/purchase-values.mjs";

export default function PurchaseList({ showBills }) {
  const router = useRouter();
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchtxt, setSearchtxt] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/purchases", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && data.success) {
          setPurchases(data.data);
        } else if (!cancelled) {
          Swal.fire("Error", data.error || "Failed to load purchases", "error");
        }
      } catch (err) {
        if (!cancelled) {
          Swal.fire("Error", err.message || "Failed to load purchases", "error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = purchases.filter((p) => {
    const matchesSearch = [p.billNumber, p.supplierSnapshot?.name || ""].some((v) =>
      String(v || "").toLowerCase().includes(searchtxt.toLowerCase())
    );
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "unpaid" && billStatus(p) === "unpaid") ||
      (statusFilter === "paid" && billStatus(p) === "paid") ||
      (statusFilter === "partial" && billStatus(p) === "partial");
    if (showBills) {
      return matchesSearch && matchesStatus && billStatus(p) !== "paid";
    }
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {showBills ? "Supplier Bills" : "Purchases"}
          </h1>
          <p className="text-slate-600">
            {showBills
              ? "Track unpaid and partially paid supplier bills."
              : "View all purchase records and supplier bills."}
          </p>
        </div>
        {!showBills && (
          <Link
            href="/dashboard/purchases/add"
            className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-amber-600 transition font-medium text-sm"
          >
            + New Purchase
          </Link>
        )}
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
              </svg>
            </span>
            <input
              type="text"
              className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition"
              value={searchtxt}
              onChange={(e) => setSearchtxt(e.target.value)}
              placeholder="Search by bill number or supplier..."
            />
          </div>
          <select
            className="border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partially Paid</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading purchases...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-slate-500">
              {showBills ? "No unpaid supplier bills." : "No purchases found."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="p-3 text-sm font-semibold text-slate-700">Bill #</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Supplier</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Date</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Total</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Paid</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Outstanding</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Status</th>
                  <th className="p-3 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const balance = p.totalMinor - p.paidMinor;
                  const status = billStatus(p);
                  return (
                    <tr key={p._id} className="border-b border-slate-100">
                      <td className="p-3 text-sm font-mono text-slate-700">{p.billNumber}</td>
                      <td className="p-3 text-sm text-slate-700">{p.supplierSnapshot?.name || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">{p.purchaseDate}</td>
                      <td className="p-3 text-sm text-slate-700 font-medium">{formatMoney(p.totalMinor)}</td>
                      <td className="p-3 text-sm text-slate-600">{formatMoney(p.paidMinor)}</td>
                      <td className="p-3 text-sm text-slate-700 font-bold">
                        {formatMoney(balance)}
                      </td>
                      <td className="p-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            status === "paid"
                              ? "bg-green-100 text-green-700"
                              : status === "partial"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <Link
                          href={`/dashboard/purchases/${p._id}`}
                          className="w-full bg-amber-600 text-white py-1 px-2 rounded text-sm hover:bg-amber-700 transition block text-center"
                        >
                          View Bill
                        </Link>
                        {status !== "paid" && (
                          <button
                            onClick={() => router.push(`/dashboard/purchases/${p._id}`)}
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
