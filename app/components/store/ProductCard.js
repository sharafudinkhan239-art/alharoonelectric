"use client";

import Icon from "../Icon";
import { useCart } from "./CartContext";
import { formatMoney, moneyToMinor } from "@/lib/sale-values.mjs";

export default function ProductCard({ product, categoryName }) {
  const { addItem } = useCart();
  const image = (product.images && product.images[0]) || "";
  const inStock = Number(product.qty || 0) > 0;
  const lowStock = inStock && Number(product.qty) <= 5;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-600/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <Icon name="box" size={56} />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {categoryName ? (
            <span className="rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{categoryName}</span>
          ) : null}
          {!inStock ? (
            <span className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">Out of Stock</span>
          ) : lowStock ? (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">Only {product.qty} left</span>
          ) : (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">In Stock</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{product.sku}</p>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-base font-bold text-slate-900">{product.name}</h3>
        {product.details ? <p className="mt-1 line-clamp-2 text-sm text-slate-500">{product.details}</p> : null}
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Price</p>
            <p className="text-xl font-extrabold text-emerald-700">{formatMoney(moneyToMinor(product.price))}</p>
          </div>
          <p className="text-xs font-medium text-slate-500">{product.qty} available</p>
        </div>
        <button
          type="button"
          onClick={() => addItem(product)}
          disabled={!inStock}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="cart" size={16} />
          {inStock ? "Add to Cart" : "Out of Stock"}
        </button>
      </div>
    </article>
  );
}
