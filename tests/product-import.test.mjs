import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import {
  IMPORT_HEADERS,
  IMPORT_SAMPLE_ROWS,
  buildTemplateRows,
  mapHeaderRow,
  parseProductRows,
  splitIntoBatches,
} from "../lib/product-import.mjs";

function sheetToRows(rows) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" });
  const back = XLSX.read(buffer, { type: "buffer" });
  return XLSX.utils.sheet_to_json(back.Sheets.Products, { header: 1, defval: "", raw: true });
}

test("import template has the expected headers round-tripped through xlsx", () => {
  const rows = sheetToRows(buildTemplateRows());
  assert.deepEqual(rows[0], IMPORT_HEADERS);
  assert.equal(rows.length, 1 + IMPORT_SAMPLE_ROWS.length);
});

test("header mapping tolerates case, spacing and report title rows", () => {
  const rows = [
    ["Al Haroon Hardware", "Products"],
    ["Generated: 20 Dec 2026"],
    [],
    ["#", "SKU", "Product Name", "Category", "Price (PKR)", "Available Qty", "Stock Value (PKR)", "Status", "Images", "Details"],
    [1, "SKU-001", "Cement Bag", "Building", 1250, 10, 12500, "active", 1, "50kg"],
    ["", "", "Total", "", "", 10, 12500, "", "", ""],
  ];
  const { columns } = mapHeaderRow(rows[3]);
  assert.equal(columns.sku, 1);
  assert.equal(columns.name, 2);
  assert.equal(columns.price, 4);
  assert.equal(columns.qty, 5);

  const { products, errors, total } = parseProductRows(rows, () => "");
  assert.equal(errors.length, 0);
  assert.equal(total, 1); // total row skipped
  assert.equal(products.length, 1);
  assert.equal(products[0].sku, "SKU-001");
  assert.equal(products[0].price, 1250);
  assert.equal(products[0].qty, 10);
  assert.equal(products[0].cid, "Building");
});

test("category lookup resolves existing names/ids and keeps unknown ones", () => {
  const rows = [
    ["SKU", "Name", "Category", "Price", "Qty"],
    ["A-1", "Wire", "Electrical Fittings", "3,800", "50"],
    ["A-2", "Tape", "Brand New Cat", 120, ""],
  ];
  const lookup = (value) => (value === "Electrical Fittings" ? "cat-9" : "");
  const { products } = parseProductRows(rows, lookup);
  assert.equal(products[0].cid, "cat-9");
  assert.equal(products[0].price, 3800);
  assert.equal(products[0].qty, 50);
  assert.equal(products[1].cid, "Brand New Cat");
  assert.equal(products[1].qty, 0);
});

test("invalid rows are reported and valid rows still import", () => {
  const rows = [
    ["SKU", "Product Name", "Price", "Qty"],
    ["", "No SKU", 10, 1],
    ["B-1", "", 10, 1],
    ["B-2", "Bad price", "abc", 1],
    ["B-3", "Good one", 99.5, 3],
    ["b-3", "Duplicate SKU", 5, 1],
  ];
  const { products, errors, skipped, total } = parseProductRows(rows);
  assert.equal(total, 5);
  assert.equal(products.length, 1);
  assert.equal(products[0].sku, "B-3");
  assert.equal(products[0].images.length, 0);
  assert.equal(skipped, 4);
  assert.equal(errors.length, 4);
  assert.match(errors[3].message, /Duplicate SKU/);
});

test("missing required columns fails cleanly", () => {
  const { products, errors } = parseProductRows([["SKU", "Price"], ["X-1", 10]]);
  assert.equal(products.length, 0);
  assert.match(errors[0].message, /Product Name/);
});

test("image urls accept multiple separators and batches split at 50", () => {
  const rows = [
    ["SKU", "Name", "Price", "Image URLs"],
    ["C-1", "Img", 1, "https://a.jpg, https://b.jpg\nhttps://c.jpg"],
  ];
  const { products } = parseProductRows(rows);
  assert.deepEqual(products[0].images, ["https://a.jpg", "https://b.jpg", "https://c.jpg"]);

  const batches = splitIntoBatches(Array.from({ length: 120 }, (_, i) => i), 50);
  assert.deepEqual(batches.map((b) => b.length), [50, 50, 20]);
});
