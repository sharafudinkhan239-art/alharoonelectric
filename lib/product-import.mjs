/**
 * Product Excel/CSV import helpers shared by the import API and the UI.
 * Kept dependency-free (the xlsx library parses the file; sheet -> rows is plain JS)
 * so the parsing logic can be unit-tested without a browser or Next.js runtime.
 */

export const MAX_IMPORT_ROWS = 1000;
export const MAX_BATCH_SIZE = 50;

export const IMPORT_HEADERS = [
  "SKU",
  "Product Name",
  "Category",
  "Price (PKR)",
  "Available Qty",
  "Status",
  "Image URLs",
  "Details",
];

export const IMPORT_SAMPLE_ROWS = [
  ["PROD-101", "Copper Wire 14/36 (90m Coil)", "Electrical Fittings", 3800, 50, "active", "", "PVC insulated pure copper wiring cable"],
  ["PROD-102", "Ordinary Portland Cement 50kg Bag", "Building Materials", 1280, 100, "active", "", "OPC 43-grade cement"],
];

const HEADER_ALIASES = {
  sku: ["sku", "code", "product code", "item code", "product sku", "sku code"],
  name: ["name", "product name", "product", "title", "item", "item name"],
  category: ["category", "category name", "cat", "category id", "cid"],
  price: ["price", "price (pkr)", "price pkr", "sale price", "unit price", "rate", "selling price"],
  qty: ["qty", "quantity", "available qty", "available quantity", "stock", "stock qty", "stock quantity", "available"],
  status: ["status", "state"],
  images: ["images", "image", "image urls", "image url", "picture", "photo"],
  details: ["details", "detail", "description", "desc", "notes", "product details"],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Map a header row (array of cell values) to column definitions.
 * Returns the matched columns plus any header names that were not recognised.
 */
export function mapHeaderRow(headerRow) {
  const headers = (headerRow || []).map((cell) => String(cell ?? "").trim());
  const normalized = headers.map(normalizeHeader);
  const columns = {};

  const claimed = new Set();
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const aliasSet = new Set(aliases.map(normalizeHeader));
    // Prefer an exact alias match; fall back to a word-prefix match (e.g. "Price (PKR)").
    // Columns already matched to another field are never reused.
    let index = normalized.findIndex((h, i) => !claimed.has(i) && aliasSet.has(h));
    if (index === -1) {
      index = normalized.findIndex(
        (h, i) =>
          !claimed.has(i) &&
          h &&
          [...aliasSet].some((alias) => h.startsWith(`${alias} `) || h.endsWith(` ${alias}`))
      );
    }
    if (index !== -1) {
      columns[field] = index;
      claimed.add(index);
    }
  }

  const used = new Set(Object.values(columns));
  const ignored = headers.filter((_, index) => headers[index] && !used.has(index));
  return { headers, columns, ignored };
}

function cellText(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\u00a0/g, " ").trim();
}

function parseNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  const text = cellText(value).replace(/[, ]+/g, "").replace(/^(rs\.?|pkr)/i, "");
  if (!text) return NaN;
  const num = Number(text);
  return Number.isFinite(num) ? num : NaN;
}

function parseImageUrls(value) {
  if (Array.isArray(value)) return value.map(cellText).filter(Boolean);
  const text = cellText(value);
  if (!text) return [];
  return text
    .split(/[\n,;|]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseStatus(value) {
  const text = cellText(value).toLowerCase();
  if (!text) return "active";
  if (text === "inactive" || text === "disabled" || text === "draft") return "inactive";
  return "active";
}

/**
 * Convert raw sheet rows (array of arrays, first row = header) into
 * { products, errors, skipped, total } where products are validated enough for
 * the API to create, and errors explain rows that could not be imported.
 *
 * Category cells are resolved through `categoryLookup(nameOrId) -> cid | null`.
 */
export function parseProductRows(rows, categoryLookup = () => null) {
  const cleanRows = (rows || []).filter((row) => Array.isArray(row) && row.some((cell) => cellText(cell) !== ""));
  if (cleanRows.length === 0) {
    return { products: [], errors: [{ row: 0, message: "The file is empty." }], skipped: 0, total: 0 };
  }

  // Find the header row: the first row that contains at least a SKU or Name column.
  let headerIndex = -1;
  let headerInfo = null;
  for (let i = 0; i < Math.min(cleanRows.length, 20); i += 1) {
    const info = mapHeaderRow(cleanRows[i]);
    if (info.columns.sku !== undefined || info.columns.name !== undefined) {
      headerIndex = i;
      headerInfo = info;
      break;
    }
  }
  if (headerIndex === -1) {
    return {
      products: [],
      errors: [{ row: 1, message: "Header row not found. Expected columns: SKU, Product Name, Category, Price, Qty." }],
      skipped: 0,
      total: 0,
    };
  }

  const { columns } = headerInfo;
  const missingColumns = [];
  if (columns.sku === undefined) missingColumns.push("SKU");
  if (columns.name === undefined) missingColumns.push("Product Name");
  if (columns.price === undefined) missingColumns.push("Price");
  if (missingColumns.length) {
    return {
      products: [],
      errors: [{ row: headerIndex + 1, message: `Missing required column(s): ${missingColumns.join(", ")}.` }],
      skipped: 0,
      total: 0,
    };
  }

  const products = [];
  const errors = [];
  const seenSkus = new Set();
  let skipped = 0;
  let total = 0;

  for (let i = headerIndex + 1; i < cleanRows.length; i += 1) {
    const row = cleanRows[i];
    const rowNumber = i + 1;
    if (!row.some((cell) => cellText(cell) !== "")) continue;

    // Skip the "Total" summary row produced by our own Excel export.
    const firstCell = cellText(row[0]).toLowerCase();
    const rowLabel = cellText(row[columns.name ?? columns.sku]).toLowerCase();
    if (firstCell === "total" || rowLabel === "total") continue;

    total += 1;

    const sku = cellText(row[columns.sku]);
    const name = cellText(row[columns.name]);
    const price = parseNumber(row[columns.price]);
    const qty = columns.qty !== undefined && cellText(row[columns.qty]) !== "" ? parseNumber(row[columns.qty]) : 0;
    const status = parseStatus(columns.status !== undefined ? row[columns.status] : "");
    const details = columns.details !== undefined ? cellText(row[columns.details]) : "";
    const images = columns.images !== undefined ? parseImageUrls(row[columns.images]) : [];
    const rawCategory = columns.category !== undefined ? cellText(row[columns.category]) : "";

    if (!sku) {
      errors.push({ row: rowNumber, message: "SKU is required." });
      skipped += 1;
      continue;
    }
    if (!name) {
      errors.push({ row: rowNumber, message: `Product name is required for SKU "${sku}".` });
      skipped += 1;
      continue;
    }
    if (!Number.isFinite(price) || price < 0) {
      errors.push({ row: rowNumber, message: `Valid price is required for SKU "${sku}".` });
      skipped += 1;
      continue;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      errors.push({ row: rowNumber, message: `Valid quantity is required for SKU "${sku}".` });
      skipped += 1;
      continue;
    }
    if (seenSkus.has(sku.toLowerCase())) {
      errors.push({ row: rowNumber, message: `Duplicate SKU "${sku}" in the file.` });
      skipped += 1;
      continue;
    }
    seenSkus.add(sku.toLowerCase());

    // Categories that do not exist yet keep their name as the id — the API
    // creates the missing category before inserting the product.
    const cid = categoryLookup(rawCategory) || rawCategory || "Uncategorized";

    products.push({
      row: rowNumber,
      sku,
      name,
      price: Math.round(price * 100) / 100,
      qty: Math.floor(qty),
      details,
      cid,
      status,
      images,
    });
  }

  return { products, errors, skipped, total };
}

/**
 * Build the .xlsx workbook rows for the downloadable import template.
 * Columns: SKU, Product Name, Category, Price (PKR), Available Qty, Status, Image URLs, Details
 */
export function buildTemplateRows(products = IMPORT_SAMPLE_ROWS) {
  return [IMPORT_HEADERS, ...products];
}

export function splitIntoBatches(items, size = MAX_BATCH_SIZE) {
  const batches = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}
