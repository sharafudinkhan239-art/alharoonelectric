import dbConnection from "@/lib/db";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import { service } from "@/lib/sale-api";
import { SaleError, today } from "@/lib/sale-values.mjs";

function fail(message, status = 400) {
  return Response.json({ success: false, error: message }, { status });
}

export async function POST(request) {
  try {
    await dbConnection();
    let body;
    try {
      body = await request.json();
    } catch {
      return fail("Invalid request body");
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const items = Array.isArray(body.items) ? body.items : [];

    if (!name) return fail("Name is required");
    if (!phone) return fail("Phone number is required");
    if (items.length < 1 || items.length > 100) return fail("Your cart is empty");

    const seen = new Set();
    for (const line of items) {
      const pid = line?.product;
      if (typeof pid !== "string" || !/^[a-f\d]{24}$/i.test(pid)) return fail("Invalid product in cart");
      if (seen.has(pid)) return fail("Duplicate product in cart");
      seen.add(pid);
      if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 1000000) {
        return fail("Invalid quantity");
      }
    }

    // Validate stock + resolve server-side prices (never trust client prices)
    const products = await Product.find({ _id: { $in: items.map((i) => i.product) }, status: "active" });
    const byId = new Map(products.map((p) => [String(p._id), p]));
    const resolvedItems = [];
    for (const line of items) {
      const product = byId.get(line.product);
      if (!product) return fail(`Product is no longer available`);
      if (Number(product.qty || 0) < line.quantity) {
        return fail(`Not enough stock for ${product.name}. Available: ${product.qty}`);
      }
      resolvedItems.push({
        product: line.product,
        quantity: line.quantity,
        unitCost: Number(product.price || 0).toFixed(2),
      });
    }

    // Find or create the customer by phone
    let customer = phone ? await Customer.findOne({ phone }) : null;
    if (!customer) {
      customer = await Customer.create({ name, phone, email, address, status: "active" });
    }

    const sale = await service.create(
      {
        requestKey: crypto.randomUUID(),
        customer: String(customer._id),
        saleDate: today(),
        customerReference: "",
        notes: "Online store order",
        items: resolvedItems,
      },
      "storefront"
    );

    return Response.json(
      {
        success: true,
        data: { _id: sale._id, invoiceNumber: sale.invoiceNumber, totalMinor: sale.totalMinor },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof SaleError) return fail(error.message, error.status || 400);
    if (error.code === 20) return fail("Orders require MongoDB transactions. Use MongoDB Atlas or a replica set.", 500);
    console.error("Store checkout failed", error);
    return fail("Unable to place your order. Please try again.", 500);
  }
}
