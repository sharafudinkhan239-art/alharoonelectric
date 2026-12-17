import test from "node:test";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

// Same logic as buildProductExport in app/dashboard/products/export-products.js.
function buildProductExport(products, categoryName) {
  const rows = products.map((product, index) => ({
    sr: index + 1,
    sku: product.sku || "",
    name: product.name || "",
    category: categoryName ? categoryName(product.cid) : product.cid || "",
    price: Number(product.price || 0),
    qty: Number(product.qty || 0),
    status: product.status || "active",
    images: (product.images || []).length,
    details: product.details || "",
  }));
  const totals = rows.reduce(
    (sum, row) => {
      sum.qty += row.qty;
      sum.valueMinor += Math.round(row.price * 100) * row.qty;
      return sum;
    },
    { qty: 0, valueMinor: 0 }
  );
  return { rows, totals };
}

const products = [
  { sku: "SKU-001", name: "Cement Bag", cid: "c1", price: 1250, qty: 10, status: "active", images: ["a.jpg"], details: "50kg" },
  { sku: "SKU-002", name: "Steel Bar", cid: "c2", price: 300.5, qty: 3, status: "inactive", images: [] },
];
const categoryName = (cid) => ({ c1: "Building", c2: "Steel" }[cid] || cid);

test("product export rows and totals", () => {
  const { rows, totals } = buildProductExport(products, categoryName);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].category, "Building");
  assert.equal(totals.qty, 13);
  assert.equal(totals.valueMinor, 1250 * 100 * 10 + 300.5 * 100 * 3);
});

test("products pdf is generated with autotable", () => {
  const { rows } = buildProductExport(products, categoryName);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.text("Products", 40, 40);
  autoTable(doc, {
    startY: 60,
    head: [["#", "SKU", "Product name", "Category", "Price (PKR)", "Stock qty", "Stock value (PKR)", "Status"]],
    body: rows.map((row) => [row.sr, row.sku, row.name, row.category, row.price, row.qty, row.price * row.qty, row.status]),
    foot: [["", "", "Total", "", "", "", "", ""]],
  });
  const out = doc.output("arraybuffer");
  const bytes = new Uint8Array(out);
  assert.ok(bytes.length > 1000);
  assert.equal(String.fromCharCode(...bytes.slice(0, 5)), "%PDF-");
});

test("products excel workbook writes products and total row", () => {
  const { rows, totals } = buildProductExport(products, categoryName);
  const sheet = XLSX.utils.aoa_to_sheet([
    ["Al Haroon Hardware", "Products"],
    ["Generated", "", "", "", "", `${rows.length} product(s)`],
    [],
    ["#", "SKU", "Product Name", "Category", "Price (PKR)", "Available Qty", "Stock Value (PKR)", "Status", "Images", "Details"],
    ...rows.map((row) => [row.sr, row.sku, row.name, row.category, row.price, row.qty, row.price * row.qty, row.status, row.images, row.details]),
    ["", "", "Total", "", "", totals.qty, totals.valueMinor / 100, "", "", ""],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx", compression: true });
  assert.ok(buffer.length > 500);
  const back = XLSX.read(buffer, { type: "buffer" });
  assert.deepEqual(back.SheetNames, ["Products"]);
  const parsed = XLSX.utils.sheet_to_json(back.Sheets.Products, { header: 1 });
  const totalRow = parsed.find((row) => row[2] === "Total");
  assert.ok(totalRow);
  assert.equal(totalRow[5], 13);
});
