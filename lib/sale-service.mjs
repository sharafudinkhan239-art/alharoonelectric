import { createHash } from "node:crypto";
import { normalizeSale, normalizePayment, objectId, SaleError } from "./sale-values.mjs";

const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
function replay(record, fingerprint) {
  if (record.requestHash !== fingerprint) throw new SaleError("This submission was already used for different details. Reload before creating a new entry.", 409);
  return record;
}

export function saleService({ Sale, Product, Customer, connection, newId }) {
  return {
    async create(body, actor) {
      const input = normalizeSale(body);
      const fingerprint = hash(input);
      await Sale.init();
      const existing = await Sale.findOne({ requestKey: input.requestKey });
      if (existing) return replay(existing, fingerprint);
      const id = newId();
      try {
        return await connection.transaction(async (session) => {
          const customer = await Customer.findOne({ _id: input.customer, status: "active" }).session(session);
          if (!customer) throw new SaleError("Select an active customer");
          const products = await Product.find({ _id: { $in: input.items.map((line) => line.product) }, status: "active" }).session(session);
          const byId = new Map(products.map((product) => [String(product._id), product]));
          const items = input.items.map((line) => {
            const product = byId.get(line.product);
            if (!product) throw new SaleError("One or more products no longer exist or are inactive");
            const qty = product.qty ?? 0;
            if (!Number.isSafeInteger(qty) || qty < 0 || !Number.isSafeInteger(qty - line.quantity)) throw new SaleError(`Not enough stock for ${product.name}. Available: ${qty}`);
            return { ...line, name: product.name, sku: product.sku };
          });
          const [sale] = await Sale.create([{
            ...input, _id: id, invoiceNumber: `INV-${String(id).toUpperCase()}`, requestHash: fingerprint,
            customerSnapshot: Object.fromEntries(["name", "company", "phone", "email", "address"].map((field) => [field, customer[field] || ""])),
            items, createdBy: actor,
          }], { session });
          for (const line of items) {
            const result = await Product.updateOne({ _id: line.product, status: "active" }, { $inc: { qty: -line.quantity } }, { session });
            if (result.matchedCount !== 1) throw new SaleError("A product changed during sale. Please retry.", 409);
          }
          return sale;
        });
      } catch (error) {
        if (error.code === 11000) {
          const saved = await Sale.findOne({ requestKey: input.requestKey });
          if (saved) return replay(saved, fingerprint);
        }
        throw error;
      }
    },
    async pay(id, body, actor) {
      objectId(id, "Sale");
      const payment = normalizePayment(body);
      const fingerprint = hash(payment);
      const updated = await Sale.findOneAndUpdate({
        _id: id, saleDate: { $lte: payment.date }, "payments.requestKey": { $ne: payment.requestKey },
        $expr: { $gte: [{ $subtract: ["$totalMinor", "$paidMinor"] }, payment.amountMinor] },
      }, {
        $inc: { paidMinor: payment.amountMinor },
        $push: { payments: { ...payment, requestHash: fingerprint, recordedBy: actor, recordedAt: new Date() } },
      }, { returnDocument: "after", runValidators: true });
      if (updated) return updated;
      const sale = await Sale.findById(id);
      if (!sale) throw new SaleError("Sale not found", 404);
      const prior = sale.payments.find((item) => item.requestKey === payment.requestKey);
      if (prior) { replay(prior, fingerprint); return sale; }
      if (payment.date < sale.saleDate) throw new SaleError("Payment date cannot be before the sale date");
      throw new SaleError("Payment exceeds the outstanding balance. Refresh the invoice and try again.", 409);
    },
  };
}
