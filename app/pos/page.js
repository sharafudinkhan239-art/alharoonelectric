"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { formatMoney, moneyToMinor, today } from "@/lib/sale-values.mjs";
import Icon from "@/app/components/Icon";
import SearchBox from "@/app/components/SearchBox";

export default function POSPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [customerRef, setCustomerRef] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [pRes, cRes] = await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/customers", { cache: "no-store" }),
        ]);
        const pData = await pRes.json();
        const cData = await cRes.json();
        if (!cancelled && pData.success) setProducts(pData.data);
        if (!cancelled && cData.success) setCustomers(cData.data.filter((c) => c.status === "active"));
      } catch (err) {
        if (!cancelled) Swal.fire("Error", err.message || "Failed to load data", "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filteredProducts = products.filter((p) =>
    [p.name, p.sku].some((v) => String(v || "").toLowerCase().includes(search.toLowerCase()))
  );

  const cartTotal = cart.reduce((sum, item) => sum + item.lineTotalMinor, 0);

  function addToCart(product) {
    if (!product || product.qty <= 0) {
      Swal.fire("Error", "Product out of stock", "error");
      return;
    }
    const existing = cart.find((item) => item.product === product._id);
    if (existing) {
      if (existing.quantity + 1 > product.qty) {
        Swal.fire("Error", "Not enough stock available", "error");
        return;
      }
      setCart(
        cart.map((item) =>
          item.product === product._id
            ? { ...item, quantity: item.quantity + 1, lineTotalMinor: (item.quantity + 1) * item.unitCostMinor }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          product: product._id,
          name: product.name,
          sku: product.sku,
          quantity: 1,
          unitCostMinor: moneyToMinor(product.price),
          lineTotalMinor: moneyToMinor(product.price),
        },
      ]);
    }
    if (inputRef.current) inputRef.current.focus();
  }

  function changeQty(productId, delta) {
    setCart(
      cart
        .map((item) => {
          if (item.product !== productId) return item;
          const newQty = item.quantity + delta;
          if (newQty < 1) return null;
          const product = products.find((p) => p._id === productId);
          if (product && newQty > product.qty) return item;
          return { ...item, quantity: newQty, lineTotalMinor: newQty * item.unitCostMinor };
        })
        .filter(Boolean)
    );
  }

  function removeFromCart(productId) {
    setCart(cart.filter((item) => item.product !== productId));
  }

  function clearCart() {
    setCart([]);
  }

  async function handleCheckout() {
    if (cart.length === 0) {
      Swal.fire("Error", "Cart is empty", "error");
      return;
    }
    setCheckoutBusy(true);
    const requestKey = crypto.randomUUID();
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestKey,
          customer: customer || "",
          saleDate: today(),
          customerReference: customerRef,
          notes: "POS Sale",
          items: cart.map((item) => ({
            product: item.product,
            quantity: item.quantity,
            unitCost: item.unitCostMinor / 100,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      Swal.fire({
        title: "Sale Complete",
        text: `Invoice: ${data.data.invoiceNumber}\nTotal: ${formatMoney(cartTotal)}`,
        icon: "success",
        showCancelButton: true,
        confirmButtonText: "Print / View Invoice",
        cancelButtonText: "New Sale",
      }).then((result) => {
        if (result.isConfirmed) {
          router.push(`/dashboard/sales/${data.data._id}`);
        } else {
          setCart([]);
          setCustomer("");
          setCustomerRef("");
        }
        setCheckoutBusy(false);
      });
    } catch (err) {
      setCheckoutBusy(false);
      Swal.fire("Error", err.message || "Checkout failed", "error");
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-emerald-600"></div>
          <p className="text-slate-600">Loading POS...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition"
          >
            <Icon name="chevron" size={20} />
            <span className="text-sm font-medium">Back to Dashboard</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <span className="brand-symbol" style={{ background: "#059669", borderRadius: "0.5rem", width: "2.5rem", height: "2.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="truck" size={20} />
          </span>
          <span className="font-bold text-xl tracking-tight">Al Haroon<span className="text-emerald-400">Hardware</span></span>
        </div>
        <div className="hidden md:flex items-center gap-4 text-slate-500 text-sm">
          <span>POS Terminal</span>
          <span>•</span>
          <span>{new Date().toLocaleDateString("en-PK")}</span>
        </div>
      </header>

      <div className="flex flex-1 flex-col-reverse overflow-hidden md:flex-row">
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="mb-6 max-w-xl">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search products by name or SKU..."
              inputRef={inputRef}
              autoFocus
            />
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-20">
              <Icon name="box" size={48} className="text-slate-300 mb-4" />
              <p className="text-slate-500">No products found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
                <div
                  key={product._id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center transition hover:shadow-md hover:border-emerald-300"
                >
                  <div className="w-24 h-24 bg-slate-100 rounded-lg flex items-center justify-center mb-3">
                    {(product.images && product.images[0]) ? (
                      // eslint-disable-next-line @next/next/no-img-element -- product images come from arbitrary remote/upload URLs; next/image would need remotePatterns for each host
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover rounded-lg" />
                    ) : (
                      <Icon name="box" size={24} className="text-slate-400" />
                    )}
                  </div>
                  <h3 className="text-sm font-medium text-slate-900 text-center mb-1 line-clamp-2">{product.name}</h3>
                  <p className="text-xs text-slate-500 mb-2 text-center">{product.sku}</p>
                  <div className="flex items-center justify-between w-full mb-2">
                    <span className="font-bold text-emerald-600">{formatMoney(moneyToMinor(product.price))}</span>
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded ${
                        product.qty <= 0 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"
                      }`}
                    >
                      {product.qty <= 0 ? "Out of Stock" : `Stock: ${product.qty}`}
                    </span>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.qty <= 0}
                    className="w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                  >
                    {product.qty <= 0 ? "Out of Stock" : "Add to Cart"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex max-h-[52%] w-full shrink-0 flex-col overflow-hidden border-t border-slate-200 bg-white p-6 md:max-h-none md:w-96 md:border-l md:border-t-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Cart</h2>
            <button
              onClick={clearCart}
              disabled={cart.length === 0}
              className="text-xs text-slate-400 hover:text-red-600 disabled:hidden"
            >
              Clear
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              <Icon name="box" size={32} className="mb-2" />
              <p>Cart is empty</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto mb-6 space-y-3">
              {cart.map((item) => {
                const product = products.find((p) => p._id === item.product);
                return (
                  <div key={item.product} className="flex items-center justify-between bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-slate-900 truncate">{item.name}</span>
                        <span className="text-xs text-slate-500 font-mono">{item.sku}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold text-emerald-600">{formatMoney(item.lineTotalMinor)}</span>
                        <span className="text-slate-400 text-xs">× {item.quantity}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => changeQty(item.product, -1)}
                        className="w-8 h-8 rounded border border-slate-300 flex items-center justify-center hover:bg-slate-200 transition"
                      >
                        <Icon name="chevron" size={14} className="-rotate-90" />
                      </button>
                      <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => changeQty(item.product, 1)}
                        className="w-8 h-8 rounded border border-slate-300 flex items-center justify-center hover:bg-slate-200 transition"
                      >
                        <Icon name="chevron" size={14} />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.product)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t border-slate-200 pt-6">
            <div className="grid grid-cols-2 md:grid-cols-1 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Customer</label>
                <select
                  className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}{c.company ? ` — ${c.company}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Reference (optional)</label>
                <input
                  type="text"
                  className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Invoice reference"
                  value={customerRef}
                  onChange={(e) => setCustomerRef(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {["cash", "bank", "other"].map((method) => (
                  <button
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2 rounded border text-sm font-medium transition ${
                      paymentMethod === method
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {method === "cash" ? "Cash" : method === "bank" ? "Bank" : "Other"}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-emerald-800">Subtotal</span>
                <span className="text-sm font-bold text-emerald-800">{formatMoney(cartTotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Total</span>
                <span className="text-xl font-bold text-emerald-700">{formatMoney(cartTotal)}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || checkoutBusy}
              className="w-full bg-slate-900 text-white py-3 rounded-xl hover:bg-emerald-600 transition disabled:opacity-50 disabled:cursor-not-allowed text-lg font-medium flex items-center justify-center gap-2"
            >
              {checkoutBusy ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Processing...
                </div>
              ) : (
                <>
                  <Icon name="check" size={20} />
                  Checkout & Print Invoice
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white px-6 py-3 text-xs text-slate-500">
        Al Haroon Hardware • POS Terminal
      </footer>
    </div>
  );
}
