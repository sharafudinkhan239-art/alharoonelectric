"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import StoreLayout from "@/app/components/store/StoreLayout";
import ProductCard from "@/app/components/store/ProductCard";
import SearchBox from "@/app/components/SearchBox";
import Icon from "@/app/components/Icon";

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") || "all";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState(initialCat);
  const [sort, setSort] = useState("featured");
  const [stockOnly, setStockOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);
        const pData = await pRes.json();
        const cData = await cRes.json();
        if (!cancelled && pData.success) setProducts(pData.data.filter((p) => p.status === "active"));
        if (!cancelled && cData.success) setCategories(cData.data.filter((c) => c.status === "active"));
      } catch {
        // show empty state
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) =>
      (cat === "all" || p.cid === cat) &&
      (!stockOnly || Number(p.qty || 0) > 0) &&
      (!q || [p.name, p.sku, p.details, categoryById.get(p.cid)].some((v) => String(v || "").toLowerCase().includes(q)))
    );
    if (sort === "price-low") list = [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sort === "price-high") list = [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sort === "name") list = [...list].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return list;
  }, [products, cat, stockOnly, search, sort, categoryById]);

  const chipClass = (active) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
      active ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25" : "bg-white text-slate-700 border border-slate-200 hover:border-emerald-400 hover:text-emerald-700"
    }`;

  return (
    <StoreLayout>
      <section className="bg-slate-950 pb-10 pt-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Our catalogue</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Shop Products</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Genuine tools, electrical fittings, plumbing supplies and finishing materials — all in stock and ready for same-day delivery.
          </p>
          <div className="mt-8 max-w-xl">
            <SearchBox value={search} onChange={setSearch} placeholder="Search by product name, SKU or keyword..." />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCat("all")} className={chipClass(cat === "all")}>All Products</button>
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)} className={chipClass(cat === c.id)}>{c.name}</button>
          ))}
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-500">
            Showing <span className="font-bold text-slate-900">{filtered.length}</span> of {products.length} products
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-emerald-600" />
              In stock only
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 rounded bg-slate-200" />
                  <div className="h-4 w-1/3 rounded bg-slate-200" />
                  <div className="h-9 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Icon name="box" size={48} className="mx-auto text-slate-300" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">No products found</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Try a different search term or category — or contact us and we will source it for you.</p>
            <button
              type="button"
              onClick={() => { setSearch(""); setCat("all"); setStockOnly(false); }}
              className="mt-5 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product._id} product={product} categoryName={categoryById.get(product.cid)} />
            ))}
          </div>
        )}
      </section>
    </StoreLayout>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-slate-500">Loading products...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
