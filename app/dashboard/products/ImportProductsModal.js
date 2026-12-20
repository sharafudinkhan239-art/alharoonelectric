"use client";

import { useRef, useState } from "react";
import Icon from "@/app/components/Icon";
import {
  IMPORT_HEADERS,
  IMPORT_SAMPLE_ROWS,
  MAX_IMPORT_ROWS,
  parseProductRows,
  splitIntoBatches,
} from "@/lib/product-import.mjs";

/** Download a ready-to-fill Excel template for product imports. */
export async function downloadProductImportTemplate() {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet([IMPORT_HEADERS, ...IMPORT_SAMPLE_ROWS]);
  sheet["!cols"] = [
    { wch: 16 }, { wch: 32 }, { wch: 20 }, { wch: 12 },
    { wch: 12 }, { wch: 10 }, { wch: 36 }, { wch: 40 },
  ];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  XLSX.writeFile(book, "products-import-template.xlsx", { compression: true });
}

export default function ImportProductsModal({ categories, onClose, onImported }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  function reset() {
    setFile(null);
    setError("");
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleClose() {
    if (loading) return;
    reset();
    onClose();
  }

  async function handleImport() {
    if (!file || loading) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const book = XLSX.read(buffer, { type: "array" });
      const sheet = book.Sheets[book.SheetNames[0]];
      if (!sheet) throw new Error("The Excel file has no sheets.");
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: true });

      // Resolve category names / ids against the shop's categories; unknown
      // categories keep their typed name so the API can create them.
      const byLowerName = new Map(categories.map((cat) => [String(cat.name).toLowerCase(), cat.id]));
      const byId = new Map(categories.map((cat) => [String(cat.id), cat.id]));
      const categoryLookup = (value) => {
        const text = String(value || "").trim();
        if (!text) return "";
        return byLowerName.get(text.toLowerCase()) || byId.get(text) || "";
      };

      const { products, errors, total } = parseProductRows(rows, categoryLookup);
      const hadDataRows = total > 0;
      if (products.length === 0) {
        if (hadDataRows && errors.length > 0) {
          // Rows exist but all were invalid — show the per-row error list.
          setResult({ imported: 0, skipped: 0, errors });
          return;
        }
        throw new Error(errors[0]?.message || "No valid products found in the file.");
      }
      if (products.length > MAX_IMPORT_ROWS) {
        throw new Error(`Too many rows (${products.length}). Please import at most ${MAX_IMPORT_ROWS} products at a time.`);
      }

      let imported = 0;
      const skippedRows = [];
      const apiErrors = [...errors];

      for (const batch of splitIntoBatches(products)) {
        const res = await fetch("/api/products/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ products: batch }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Import failed");
        }
        imported += Number(data.data?.imported || 0);
        skippedRows.push(...(data.data?.skippedRows || []));
        apiErrors.push(...(data.data?.errors || []));
      }

      setResult({
        imported,
        skipped: skippedRows.length,
        skippedRows,
        errors: apiErrors,
        total: rows.length,
      });
      await onImported();
    } catch (err) {
      setError(err.message || "Could not import the file");
    } finally {
      setLoading(false);
    }
  }

  const success = result && result.imported > 0 && !error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import products from Excel"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Import products from Excel</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload an .xlsx, .xls or .csv file. Columns: {IMPORT_HEADERS.slice(0, 5).join(", ")} …
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close import dialog"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {!result && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                <span>Not sure about the columns? Download the template and fill it in.</span>
                <button
                  type="button"
                  onClick={downloadProductImportTemplate}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <Icon name="box" size={14} /> Download template
                </button>
              </div>

              <label
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-8 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) setFile(dropped);
                }}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Icon name="box" size={24} />
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-800">
                  {file ? file.name : "Click to choose a file or drag it here"}
                </span>
                <span className="mt-1 text-xs text-slate-500">.xlsx, .xls or .csv — up to {MAX_IMPORT_ROWS} products</span>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] || null);
                    setError("");
                  }}
                />
              </label>
            </>
          )}

          {result && (
            <div className="space-y-3">
              <div
                className={`rounded-xl px-4 py-3 text-sm ${success ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                  }`}
              >
                <p className="font-semibold">
                  {success
                    ? `${result.imported} product(s) imported successfully.`
                    : error || "No products were imported."}
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  {result.skipped > 0 ? `${result.skipped} skipped · ` : ""}
                  {result.errors.length > 0 ? `${result.errors.length} row(s) with errors` : "No errors"}
                </p>
              </div>

              {result.skippedRows?.length > 0 && (
                <div className="max-h-32 overflow-y-auto rounded-xl border border-slate-200">
                  <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">Skipped rows</p>
                  <ul className="divide-y divide-slate-100 text-xs text-slate-600">
                    {result.skippedRows.slice(0, 50).map((item, index) => (
                      <li key={index} className="px-3 py-1.5">Row {item.row}: {item.reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.errors?.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-red-200">
                  <p className="border-b border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Rows with errors</p>
                  <ul className="divide-y divide-red-100 text-xs text-red-700">
                    {result.errors.slice(0, 50).map((item, index) => (
                      <li key={index} className="px-3 py-1.5">Row {item.row}: {item.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {error && !result && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          {result && (
            <button
              type="button"
              onClick={reset}
              disabled={loading}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:text-slate-900"
            >
              Import another file
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            {result ? "Done" : "Cancel"}
          </button>
          {!result && (
            <button
              type="button"
              onClick={handleImport}
              disabled={!file || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon name="box" size={16} />
              {loading ? "Importing..." : "Import products"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
