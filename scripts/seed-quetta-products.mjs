import "dotenv/config";
import mongoose from "mongoose";

/**
 * Seeds fast-moving products for Quetta shops (construction / hardware / electrical
 * retailers). Run with: node scripts/seed-quetta-products.mjs
 *
 * - Skips any SKU that already exists, so re-running never duplicates or overwrites
 *   your live stock/prices.
 * - Ensures the categories the products belong to exist (creates them if missing).
 */

const categories = [
  "Building Materials",
  "Electrical Fittings",
  "Plumbing Supplies",
  "Thermal & Cooling",
  "Lighting",
  "Hardware & Fasteners",
];

const image = (id) => [`https://images.unsplash.com/photo-${id}?w=800&q=80`];

const products = [
  // ── Building Materials: Quetta's ongoing construction industry eats these daily ──
  {
    sku: "QTA-CEM-OPC-50",
    name: "Ordinary Portland Cement 50kg Bag",
    price: 1280,
    qty: 100,
    details: "OPC 43-grade cement, 50kg bag. Fast-setting general purpose cement for foundations, columns and plaster. Best seller for Quetta construction sites.",
    cid: "Building Materials",
    images: image("1504307651254-35680f356dfd"),
  },
  {
    sku: "QTA-STL-12MM",
    name: "Steel Deformed Bar (Rebar) 12mm",
    price: 3350,
    qty: 80,
    details: "Grade 60 deformed steel reinforcement bar, 12mm x 40ft length. For RCC slabs, beams and lintels. High demand at Quetta steel dealers.",
    cid: "Building Materials",
    images: image("1587294532583-6a6d0b9d0e3a"),
  },
  {
    sku: "QTA-TIL-8MM",
    name: "Wall Tiles 8x12 inch (per box)",
    price: 2450,
    qty: 60,
    details: "Glazed ceramic wall tiles, 8x12 inch, 12 pieces per box. Quetta's decorators use these on bathrooms and kitchens.",
    cid: "Building Materials",
    images: image("1600585154340-be6161a56a0c"),
  },
  {
    sku: "QTA-PNT-WHT-10L",
    name: "Weather Shield White Paint 10L",
    price: 7100,
    qty: 40,
    details: "Exterior weather-shield emulsion, dust and heat resistant for Quetta's dry climate. 10 litre bucket.",
    cid: "Building Materials",
    images: image("1562259949-e8e7689d7828"),
  },

  // ── Electrical Fittings: Quetta bazaars move wiring & fittings fast ──
  {
    sku: "QTA-WIR-14-90M",
    name: "Copper Wire 14/36 (90m Coil)",
    price: 3800,
    qty: 120,
    details: "PVC insulated pure copper wiring cable, 14/36 gauge, 90 metre coil. ISI approved — the standard wire on every electrical shop counter.",
    cid: "Electrical Fittings",
    images: image("1558618666-fcd25c85cd64"),
  },
  {
    sku: "QTA-WIR-32-90M",
    name: "Copper Wire 7/29 (90m Coil)",
    price: 5950,
    qty: 90,
    details: "Heavy-duty 7/29 PVC insulated copper cable, 90 metre coil. For mains, AC and distribution boards.",
    cid: "Electrical Fittings",
    images: image("1558618666-fcd25c85cd64"),
  },
  {
    sku: "QTA-SWT-BRK-32",
    name: "Single Pole Breaker 32A",
    price: 780,
    qty: 150,
    details: "32 amp single-pole MCB circuit breaker, DIN rail mount. Protects lighting and socket circuits.",
    cid: "Electrical Fittings",
    images: image("1621905251189-08b45d6a269e"),
  },
  {
    sku: "QTA-SKT-3PIN",
    name: "3-Pin Socket with Switch (Standard)",
    price: 890,
    qty: 140,
    details: "Modular 3-pin socket with switch, 16A, flame-retardant body. Quetta's most-sold every-day electrical fitting.",
    cid: "Electrical Fittings",
    images: image("1621905251189-08b45d6a269e"),
  },
  {
    sku: "QTA-FAN-CEIL-56",
    name: "Ceiling Fan 56 inch (Copper Winding)",
    price: 9800,
    qty: 45,
    details: "56 inch ceiling fan with 100% copper winding motor and remote. Summer essential in Quetta.",
    cid: "Thermal & Cooling",
    images: image("1618279761088-4000a4c88b3c"),
  },
  {
    sku: "QTA-FAN-CH-16",
    name: "Rechargeable Fan with Solar Panel",
    price: 14500,
    qty: 30,
    details: "16 inch rechargeable fan with built-in battery and solar panel — reliable during Quetta load-shedding.",
    cid: "Thermal & Cooling",
    images: image("1621277921843-4b6ca8b69f86"),
  },

  // ── Plumbing & Lighting ──
  {
    sku: "QTA-PIP-PPRC-1",
    name: "PPRC Pipe 1 inch (3m)",
    price: 890,
    qty: 160,
    details: "PPRC hot & cold water pipe, 1 inch diameter, 3 metre length. Corrosion resistant.",
    cid: "Plumbing Supplies",
    images: image("1631545806609-28c1c0f1f8f4"),
  },
  {
    sku: "QTA-TNK-WTR-500",
    name: "Plastic Water Tank 500L",
    price: 8900,
    qty: 35,
    details: "Food-grade 500-litre plastic storage tank with lid and outlet. Essential for Quetta's water tanker supply.",
    cid: "Plumbing Supplies",
    images: image("1585704032915-c3400ca199e7"),
  },
  {
    sku: "QTA-LGT-LED-18W",
    name: "LED Panel Light 18W (Round)",
    price: 1650,
    qty: 100,
    details: "18W slim round LED ceiling panel, 6500K daylight, 1800 lumens. Energy efficient.",
    cid: "Lighting",
    images: image("1565814329452-e1efa11c5b89"),
  },
  {
    sku: "QTA-LGT-FLD-50W",
    name: "LED Flood Light 50W (Outdoor)",
    price: 3200,
    qty: 70,
    details: "50W outdoor LED flood light, IP65 weatherproof. Used widely on Quetta shopfronts and petrol pumps.",
    cid: "Lighting",
    images: image("1565814329452-e1efa11c5b89"),
  },

  // ── Hardware & Fasteners ──
  {
    sku: "QTA-LCK-DOOR",
    name: "Stainless Steel Door Lock Set",
    price: 2750,
    qty: 60,
    details: "Satin-finish stainless steel lever handle lock with 3 keys and full fitting hardware.",
    cid: "Hardware & Fasteners",
    images: image("1558002038-1055907df827"),
  },
  {
    sku: "QTA-SCR-KIT-300",
    name: "Assorted Screw & Anchor Kit (300 pcs)",
    price: 1450,
    qty: 90,
    details: "300-piece assorted wood screw, wall plug and anchor kit in a compartmented case. A counter staple.",
    cid: "Hardware & Fasteners",
    images: image("1580901368919-7738efb0f87e"),
  },
];

async function seedQuetta() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI not set");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB");

  const db = mongoose.connection;
  db.model(
    "Category",
    new mongoose.Schema(
      {
        id: { type: String, required: true, unique: true, trim: true },
        name: { type: String, required: true, trim: true },
        status: { type: String, enum: ["active", "inactive"], default: "active" },
      },
      { timestamps: true }
    )
  );
  const Product = db.model(
    "Product",
    new mongoose.Schema(
      {
        sku: { type: String, required: true, unique: true, trim: true },
        name: { type: String, required: true, trim: true },
        price: { type: Number, required: true },
        qty: { type: Number, default: 0 },
        details: { type: String },
        images: { type: [String], required: true },
        cid: { type: String, required: true },
        status: { type: String, enum: ["active", "inactive"], default: "active" },
      },
      { timestamps: true }
    )
  );
  const Category = db.models.Category;
  const ProductModel = db.models.Product;

  let catCreated = 0;
  for (const name of categories) {
    const existing = await Category.findOne({ name });
    if (!existing) {
      // Categories use a slug-like id in the rest of the app; derive one from the name.
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await Category.create({ id, name, status: "active" });
      catCreated++;
    }
  }
  console.log(`Categories: ${catCreated} created`);

  let prodCreated = 0;
  let prodSkipped = 0;
  for (const product of products) {
    const existing = await ProductModel.findOne({ sku: product.sku });
    if (existing) {
      prodSkipped++;
      continue;
    }
    await ProductModel.create(product);
    prodCreated++;
  }
  console.log(`Products: ${prodCreated} created, ${prodSkipped} skipped (already exist)`);

  await mongoose.disconnect();
  console.log("Done.");
  process.exit(0);
}

seedQuetta().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
