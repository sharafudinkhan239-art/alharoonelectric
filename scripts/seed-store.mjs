import "dotenv/config";
import mongoose from "mongoose";

/**
 * Seed store categories and products so the home page has content.
 * Safe to re-run: existing entries (matched by id for categories, sku for products)
 * are updated in place instead of duplicated.
 */

const categories = [
  { id: "tools", name: "Power Tools", status: "active" },
  { id: "electrical", name: "Electrical Fittings", status: "active" },
  { id: "plumbing", name: "Plumbing Supplies", status: "active" },
  { id: "paint", name: "Paint & Finishing", status: "active" },
  { id: "hardware", name: "Hardware & Fasteners", status: "active" },
  { id: "safety", name: "Safety & Workwear", status: "active" },
  { id: "lighting", name: "Lighting", status: "active" },
  { id: "garden", name: "Garden & Outdoor", status: "active" },
];

const products = [
  {
    sku: "PWR-DRL-001",
    name: "Cordless Hammer Drill 18V",
    price: 18500,
    qty: 24,
    details: "Brushless 18V cordless hammer drill with 2 batteries, charger and carry case. Ideal for masonry, wood and metal.",
    cid: "tools",
    images: ["https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800&q=80"],
    status: "active",
  },
  {
    sku: "PWR-ANG-002",
    name: "Angle Grinder 900W 4.5\"",
    price: 7200,
    qty: 30,
    details: "900W angle grinder with 115mm disc, spindle lock and side handle. Great for cutting and grinding metal and tile.",
    cid: "tools",
    images: ["https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=800&q=80"],
    status: "active",
  },
  {
    sku: "ELC-WIR-003",
    name: "Copper Electrical Wire 2.5mm (90m)",
    price: 6400,
    qty: 40,
    details: "PVC-insulated pure copper household wiring cable, 2.5mm² core, 90 metre coil. ISI approved.",
    cid: "electrical",
    images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80"],
    status: "active",
  },
  {
    sku: "ELC-SWT-004",
    name: "Modular Switch Socket Set",
    price: 1250,
    qty: 85,
    details: "Premium modular switch and 3-pin socket set with plate. Flame-retardant ABS body, easy snap-in fit.",
    cid: "electrical",
    images: ["https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&q=80"],
    status: "active",
  },
  {
    sku: "PLB-TAP-005",
    name: "Chrome Brass Basin Tap",
    price: 3200,
    qty: 50,
    details: "Solid brass single-lever basin mixer tap with polished chrome finish and ceramic cartridge.",
    cid: "plumbing",
    images: ["https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=800&q=80"],
    status: "active",
  },
  {
    sku: "PLB-PIP-006",
    name: "PPRC Pipe 1\" (3m)",
    price: 890,
    qty: 120,
    details: "High-pressure PPRC hot and cold water pipe, 1 inch diameter, 3 metre length. Corrosion resistant.",
    cid: "plumbing",
    images: ["https://images.unsplash.com/photo-1631545806609-28c1c0f1f8f4?w=800&q=80"],
    status: "active",
  },
  {
    sku: "PNT-WAL-007",
    name: "Premium Interior Emulsion Paint 10L",
    price: 6800,
    qty: 35,
    details: "Washable low-odour interior emulsion in a rich matte finish. Coverage up to 120 sqm per bucket.",
    cid: "paint",
    images: ["https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=800&q=80"],
    status: "active",
  },
  {
    sku: "PNT-BRS-008",
    name: "Synthetic Paint Brush Set (5 pcs)",
    price: 950,
    qty: 60,
    details: "Five-piece synthetic brush set for emulsion and enamel. Sizes 1\" to 4\" with comfortable grip handles.",
    cid: "paint",
    images: ["https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=800&q=80"],
    status: "active",
  },
  {
    sku: "HRD-SCR-009",
    name: "Assorted Screw & Anchor Kit (300 pcs)",
    price: 1450,
    qty: 70,
    details: "300-piece assorted wood screw, wall plug and anchor kit in a compartmented storage case.",
    cid: "hardware",
    images: ["https://images.unsplash.com/photo-1580901368919-7738efb0f87e?w=800&q=80"],
    status: "active",
  },
  {
    sku: "HRD-LCK-010",
    name: "Stainless Steel Door Lock Set",
    price: 2750,
    qty: 45,
    details: "Satin-finish stainless steel lever handle lock with 3 keys and full fitting hardware.",
    cid: "hardware",
    images: ["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&q=80"],
    status: "active",
  },
  {
    sku: "SAF-HEL-011",
    name: "Safety Helmet & Goggles Combo",
    price: 1150,
    qty: 90,
    details: "Impact-resistant safety helmet with adjustable strap plus anti-fog polycarbonate goggles.",
    cid: "safety",
    images: ["https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80"],
    status: "active",
  },
  {
    sku: "LGT-LED-012",
    name: "LED Panel Light 18W (Round)",
    price: 1650,
    qty: 75,
    details: "18W slim round LED ceiling panel light, 6500K daylight white, 1800 lumens. Energy efficient.",
    cid: "lighting",
    images: ["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&q=80"],
    status: "active",
  },
];

async function seedStore() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI not set");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB");

  const db = mongoose.connection;
  const Category = db.model(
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

  let catCreated = 0;
  let catUpdated = 0;
  for (const cat of categories) {
    const existing = await Category.findOne({ id: cat.id });
    if (existing) {
      existing.name = cat.name;
      existing.status = cat.status;
      await existing.save();
      catUpdated++;
    } else {
      await Category.create(cat);
      catCreated++;
    }
  }
  console.log(`Categories: ${catCreated} created, ${catUpdated} updated`);

  let prodCreated = 0;
  let prodUpdated = 0;
  for (const product of products) {
    const existing = await Product.findOne({ sku: product.sku });
    if (existing) {
      Object.assign(existing, product);
      await existing.save();
      prodUpdated++;
    } else {
      await Product.create(product);
      prodCreated++;
    }
  }
  console.log(`Products: ${prodCreated} created, ${prodUpdated} updated`);

  await mongoose.disconnect();
  console.log("Done.");
  process.exit(0);
}

seedStore().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
