"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AddProductPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    price: "",
    qty: "0",
    details: "",
    cid: "",
    status: "active",
    images: [null], // Holds File objects instead of URL strings
  });
  const [previews, setPreviews] = useState([""]); // Local thumbnail previews
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (data.success) {
          setCategories(data.data);
        } else {
          Swal.fire("Error", data.error || "Failed to load categories", "error");
        }
      } catch (err) {
        if (!cancelled) Swal.fire("Error", err.message || "Failed to load categories", "error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-fill product details via Groq when the name changes
  useEffect(() => {
    let cancelled = false;
    let timer;
    const name = form.name.trim();

    if (name.length >= 2) {
      timer = setTimeout(async () => {
        if (cancelled) return;
        setAiLoading(true);
        try {
          const res = await fetch("/api/products/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
          const data = await res.json();
          if (cancelled) return;
          if (data.success) {
            setForm((prev) => ({
              ...prev,
              price: prev.price ? prev.price : String(data.price ?? ""),
              qty: prev.qty ? prev.qty : String(data.qty ?? ""),
              details: prev.details ? prev.details : String(data.details ?? ""),
            }));
          } else {
            console.warn("AI suggestion failed:", data.error);
          }
        } catch (err) {
          if (!cancelled) console.warn("AI suggestion error:", err.message);
        } finally {
          if (!cancelled) setAiLoading(false);
        }
      }, 700);
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.name]);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  // Handle selecting an image file at a specific index
  function handleImageChange(index, e) {
    const file = e.target.files[0];
    if (!file) return;

    const updatedImages = [...form.images];
    updatedImages[index] = file;
    setForm({ ...form, images: updatedImages });

    const updatedPreviews = [...previews];
    updatedPreviews[index] = URL.createObjectURL(file);
    setPreviews(updatedPreviews);
  }

  // Add another file input slot
  function addImage() {
    setForm({ ...form, images: [...form.images, null] });
    setPreviews([...previews, ""]);
  }

  // Remove a file input slot
  function removeImage(index) {
    if (form.images.length <= 1) return;
    setForm({
      ...form,
      images: form.images.filter((_, i) => i !== index),
    });
    setPreviews(previews.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      // Filter out empty file slots
      const validFiles = form.images.filter((file) => file !== null);

      if (validFiles.length === 0) {
        setLoading(false);
        return Swal.fire("Error", "Please select at least one product image", "error");
      }

      // Build FormData payload
      const formData = new FormData();
      formData.append("sku", form.sku);
      formData.append("name", form.name);
      formData.append("price", form.price);
      formData.append("qty", form.qty);
      formData.append("details", form.details);
      formData.append("cid", form.cid);
      formData.append("status", form.status);

      // Append each selected File under the key "images"
      validFiles.forEach((file) => {
        formData.append("images", file);
      });

      const res = await fetch("/api/products", {
        method: "POST",
        body: formData, // Do NOT set Content-Type header; browser handles boundary
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Product added successfully", "success");
        router.push("/dashboard/products");
      } else {
        Swal.fire("Error", data.error || "Failed to add product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to add product", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/products"
          className="text-slate-600 hover:text-slate-800 text-sm font-medium"
        >
          ← Back to Products
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Add Product</h1>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200 max-w-2xl">
        <h2 className="text-lg font-semibold mb-6 text-slate-900">Product Details</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                SKU
              </label>
              <input
                type="text"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.sku}
                onChange={(e) => setField("sku", e.target.value)}
                placeholder="e.g. PROD-001"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Name
              </label>
              <input
                type="text"
                className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Product name"
                required
              />
              {aiLoading && (
                <p className="mt-1 text-xs text-emerald-600 font-medium">AI filling details…</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Price
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.price}
              onChange={(e) => setField("price", e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Qty
            </label>
            <input
              type="number"
              min="0"
              step="1"
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.qty}
              onChange={(e) => setField("qty", e.target.value)}
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Details
            </label>
            <textarea
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.details}
              onChange={(e) => setField("details", e.target.value)}
              placeholder="Product description"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.cid}
              onChange={(e) => setField("cid", e.target.value)}
              required
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              className="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.status}
              onChange={(e) => setField("status", e.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Product Images
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Select one image per slot. Add multiple slots for multiple images.
            </p>
            <div className="space-y-3">
              {form.images.map((_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageChange(index, e)}
                    className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-slate-900 file:text-white hover:file:bg-slate-700"
                  />

                  {/* Thumbnail Preview */}
                  {previews[index] && (
                    // eslint-disable-next-line @next/next/no-img-element -- local blob: URL preview cannot be optimized by next/image
                    <img
                      src={previews[index]}
                      alt={`Preview ${index + 1}`}
                      className="w-12 h-12 object-cover rounded border border-slate-300"
                    />
                  )}

                  {form.images.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="text-sm text-slate-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={addImage}
                className="text-sm text-slate-600 hover:text-slate-800 underline flex items-center gap-1"
              >
                + Add another image
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white py-2 rounded hover:bg-emerald-600 transition font-medium disabled:opacity-50"
          >
            {loading ? "Uploading & Adding..." : "Add Product"}
          </button>
        </form>
      </div>
    </div>
  );
}