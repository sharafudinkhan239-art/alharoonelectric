import { NextResponse } from "next/server";
import Product from "@/models/Product";
import Category from "@/models/Category";
import dbConnection from "@/lib/db";
import { MAX_IMPORT_ROWS } from "@/lib/product-import.mjs";

/**
 * Bulk-import products from an Excel/CSV file.
 *
 * The browser parses the spreadsheet and posts JSON:
 *   { products: [{ sku, name, price, qty, details, cid, status, images }] }
 * Every product is validated server-side. Existing SKUs are skipped, and
 * categories that don't exist yet are created on the fly.
 */
export async function POST(request) {
  try {
    await dbConnection();

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: "Invalid request body" }, { status: 400 });
    }

    const rows = Array.isArray(body?.products) ? body.products : [];
    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: "No products to import" }, { status: 400 });
    }
    if (rows.length > MAX_IMPORT_ROWS) {
      return NextResponse.json(
        { success: false, error: `Too many rows. Please import at most ${MAX_IMPORT_ROWS} products at a time.` },
        { status: 400 }
      );
    }

    // 1. Validate every row and drop in-file duplicates before touching the DB.
    const valid = [];
    const errors = [];
    const toCreateCategories = new Map();
    const seenSkus = new Set();

    rows.forEach((row, index) => {
      const rowNumber = Number.isInteger(row?.row) ? row.row : index + 2;
      const sku = String(row?.sku ?? "").trim();
      const name = String(row?.name ?? "").trim();
      const price = Number(row?.price);
      const qty = row?.qty === undefined || row?.qty === null || row?.qty === "" ? 0 : Number(row.qty);
      const status = row?.status === "inactive" ? "inactive" : "active";
      const details = String(row?.details ?? "").trim();
      const cid = String(row?.cid ?? "").trim() || "Uncategorized";
      const images = Array.isArray(row?.images)
        ? row.images.map((url) => String(url).trim()).filter(Boolean)
        : [];

      if (!sku) {
        errors.push({ row: rowNumber, message: "SKU is required." });
        return;
      }
      if (!name) {
        errors.push({ row: rowNumber, message: `Product name is required for SKU "${sku}".` });
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        errors.push({ row: rowNumber, message: `Valid price is required for SKU "${sku}".` });
        return;
      }
      if (!Number.isFinite(qty) || qty < 0) {
        errors.push({ row: rowNumber, message: `Valid quantity is required for SKU "${sku}".` });
        return;
      }
      if (seenSkus.has(sku.toLowerCase())) {
        errors.push({ row: rowNumber, message: `Duplicate SKU "${sku}" in the file.` });
        return;
      }
      seenSkus.add(sku.toLowerCase());

      valid.push({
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
      toCreateCategories.set(cid, toCreateCategories.get(cid) || name);
    });

    if (valid.length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid products found in the file.", data: { imported: 0, skipped: 0, errors } },
        { status: 400 }
      );
    }

    // 2. Skip SKUs that already exist so imports never fail on uniqueness.
    const existing = await Product.find(
      { sku: { $in: valid.map((product) => product.sku) } },
      { sku: 1 }
    ).lean();
    const existingSkus = new Set(existing.map((product) => String(product.sku).toLowerCase()));

    const fresh = [];
    const skipped = [];
    for (const product of valid) {
      if (existingSkus.has(product.sku.toLowerCase())) {
        skipped.push({ row: product.row, sku: product.sku, reason: `SKU "${product.sku}" already exists.` });
      } else {
        fresh.push(product);
      }
    }

    // 3. Create any categories the file references but the shop doesn't have yet.
    const categoriesToCheck = [...new Set(fresh.map((product) => product.cid))];
    if (categoriesToCheck.length) {
      const known = await Category.find({ id: { $in: categoriesToCheck } }, { id: 1 }).lean();
      const knownIds = new Set(known.map((category) => category.id));
      for (const cid of categoriesToCheck) {
        if (knownIds.has(cid)) continue;
        try {
          await Category.create({
            id: cid,
            name: toCreateCategories.get(cid) || cid,
            status: "active",
          });
        } catch (error) {
          // Concurrent import may have created it first — that is fine.
          if (error?.code !== 11000) throw error;
        }
      }
    }

    // 4. Insert products. Use insertMany with ordered:false so existing/racy
    //    duplicates don't abort the rest of the batch.
    let imported = 0;
    if (fresh.length) {
      try {
        const created = await Product.insertMany(
          fresh.map(({ row, ...product }) => product),
          { ordered: false }
        );
        imported = created.length;
      } catch (error) {
        const writeErrors = Array.isArray(error?.writeErrors) ? error.writeErrors : [];
        const inserted = Number(error?.result?.insertedCount ?? error?.insertedDocs?.length ?? 0);
        imported = inserted;
        for (const writeError of writeErrors) {
          const index = writeError.index;
          const product = fresh[index];
          if (writeError.code === 11000) {
            skipped.push({
              row: product?.row ?? 0,
              sku: product?.sku ?? "",
              reason: `SKU "${product?.sku ?? ""}" already exists.`,
            });
          } else {
            errors.push({
              row: product?.row ?? 0,
              message: writeError.errmsg || writeError.message || "Failed to insert product.",
            });
          }
        }
        if (writeErrors.length === 0) {
          throw error;
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          imported,
          skipped: skipped.length,
          total: rows.length,
          skippedRows: skipped,
          errors,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Product import failed" },
      { status: 500 }
    );
  }
}


