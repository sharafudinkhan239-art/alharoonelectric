"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import SearchBox from "@/app/components/SearchBox";
import { formatMoney } from "@/lib/purchase-values.mjs";
import { exportProductsExcel, exportProductsPdf } from "./export-products";
import ImportProductsModal from "./ImportProductsModal";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rowLoading, setRowLoading] = useState({});
  const [exporting, setExporting] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
      } else {
        Swal.fire("Error", data.error || "Failed to load products", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  }

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch (err) {
      // categories are optional for display
    }
  }

  function categoryName(cid) {
    const cat = categories.find((c) => c.id === cid);
    return cat ? cat.name : cid;
  }

  async function handleDelete(productId) {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this product?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) {
      return;
    }

    setRowLoading({ [productId]: true });

    try {
      const res = await fetch("/api/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: productId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Product deleted successfully", "success");
        fetchProducts();
      } else {
        Swal.fire("Error", data.error || "Failed to delete product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to delete product", "error");
    } finally {
      setRowLoading({});
    }
  }

  const filteredProducts = products.filter((product) =>
    (status === "all" || product.status === status) &&
    [product.name, product.sku, categoryName(product.cid)].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase()))
  );

  async function handleExport(format) {
    if (!filteredProducts.length) {
      Swal.fire("Nothing to export", "Add a product or adjust the search/filter first.", "info");
      return;
    }
    if (exporting) return;
    setExporting(format);
    try {
      const options = {
        categoryName,
        filename: `products-${new Date().toISOString().slice(0, 10)}`,
        title: `Products list (${status === "all" ? "all statuses" : status})`,
      };
      if (format === "pdf") {
        await exportProductsPdf(filteredProducts, options);
      } else {
        await exportProductsExcel(filteredProducts, options);
      }
      Swal.fire({ icon: "success", title: "Exported", text: `${filteredProducts.length} product(s) exported to ${format.toUpperCase()}.`, timer: 1600, showConfirmButton: false });
    } catch (err) {
      Swal.fire("Export failed", err.message || `Could not generate ${format.toUpperCase()} file`, "error");
    } finally {
      setExporting("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products</h1>
          <p className="text-slate-600">Your hardware inventory, organized. Keep every product in view.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 rounded bg-white px-4 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 transition hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-400"
          >
            <Icon name="box" size={16} /> Import Excel
          </button>
          <Link
            href="/dashboard/products/add"
            className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded hover:bg-emerald-600 transition font-medium text-sm"
          >
            <Icon name="plus" size={16} /> Add product
          </Link>
        </div>
      </div>

      {importOpen && (
        <ImportProductsModal
          categories={categories}
          onClose={() => setImportOpen(false)}
          onImported={async () => {
            await Promise.all([fetchProducts(), fetchCategories()]);
          }}
        />
      )}

      {loading ? (
        <p className="text-slate-500">Loading products...</p>
      ) : (
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
                All products
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">{products.length}</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">{products.reduce((sum, product) => sum + Number(product.qty || 0), 0).toLocaleString()} units in inventory</p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <button
                type="button"
                onClick={() => handleExport("pdf")}
                disabled={Boolean(exporting) || filteredProducts.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon name="bill" size={16} />
                {exporting === "pdf" ? "Generating PDF..." : "PDF"}
              </button>
              <button
                type="button"
                onClick={() => handleExport("excel")}
                disabled={Boolean(exporting) || filteredProducts.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon name="box" size={16} />
                {exporting === "excel" ? "Generating Excel..." : "Excel"}
              </button>
              <SearchBox value={search} onChange={setSearch} placeholder="Search products, SKU or category..." className="w-full sm:w-72" />
              <select aria-label="Filter products by status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Icon name="box" size={26} /></span>
              <h3 className="mt-4 font-bold text-slate-900">{products.length ? "No matching products" : "Your hardware inventory starts here"}</h3>
              <p className="mt-1 text-sm text-slate-500">{products.length ? "Try a different search or status filter." : "Add your first product to start tracking stock."}</p>
              {!products.length && (
                <Link href="/dashboard/products/add" className="mt-5 inline-block rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700">
                  Add your first product
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Image
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      SKU
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Name
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Price
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Available Qty
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Category
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Status
                    </th>
                    <th className="p-3 text-sm font-semibold text-slate-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product._id} className="border-b border-slate-100">
                      <td className="p-3">
                        <div className="flex gap-1">
                          {(product.images || []).slice(0, 4).map((url, i) => (
                            // eslint-disable-next-line @next/next/no-img-element -- product images come from arbitrary remote/upload URLs; next/image would need remotePatterns for each host
                            <img
                              key={i}
                              src={url}
                              alt=""
                              className="w-10 h-10 object-cover rounded border border-slate-200"
                            />
                          ))}
                          {(product.images || []).length > 4 && (
                            <span className="text-xs text-slate-500 flex items-center justify-center w-10 h-10 rounded border border-slate-200">
                              +{(product.images || []).length - 4}
                            </span>
                          )}
                          {(product.images || []).length === 0 && (
                            <span className="text-xs text-slate-400 flex items-center justify-center w-10 h-10 rounded border border-slate-200">
                              No image
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-sm text-slate-600 font-mono">
                        {product.sku}
                      </td>
                      <td className="p-3 text-sm text-slate-700">
                        {product.name}
                      </td>
                      <td className="p-3 text-sm text-slate-700">
                        {formatMoney(Number(product.price || 0) * 100)}
                      </td>
                      <td className="p-3 text-sm text-slate-700">
                        {Number(product.qty || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-sm text-slate-600">
                        {categoryName(product.cid)}
                      </td>
                      <td className="p-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            product.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <Link
                          href={`/dashboard/products/${product._id}/edit`}
                          className="w-full bg-emerald-600 text-white py-1 px-2 rounded text-sm hover:bg-emerald-700 transition block text-center"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(product._id)}
                          disabled={rowLoading[product._id]}
                          className="w-full bg-red-600 text-white py-1 px-2 rounded text-sm hover:bg-red-700 transition disabled:opacity-50 block text-center"
                        >
                          {rowLoading[product._id] ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
