"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, billStatus } from "@/lib/purchase-values.mjs";
import SearchBox from "@/app/components/SearchBox";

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
    const q = searchtxt.trim().toLowerCase();
    const matchesSearch = [p.billNumber, p.supplierSnapshot?.name || ""].some((v) =>
      String(v || "").toLowerCase().includes(q)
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
            className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-emerald-600 transition font-medium text-sm"
          >
            + New Purchase
          </Link>
        )}
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <SearchBox
            value={searchtxt}
            onChange={setSearchtxt}
            placeholder="Search by bill number or supplier..."
            className="w-full max-w-md"
          />
          <select
            aria-label="Filter purchases by payment status"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partially Paid</option>
            <option value="paid">Paid</option>
          </select>
          <p className="text-xs font-medium text-slate-500 sm:ml-auto">{filtered.length} of {purchases.length}</p>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading purchases...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center">
            <p className="font-semibold text-slate-700">
              {showBills ? "No unpaid supplier bills" : "No purchases found"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {purchases.length ? "Try a different search term or status filter." : (showBills ? "All supplier bills are paid." : "Record your first purchase to get started.")}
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
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <Link
                          href={`/dashboard/purchases/${p._id}`}
                          className="w-full bg-emerald-600 text-white py-1 px-2 rounded text-sm hover:bg-emerald-700 transition block text-center"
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
