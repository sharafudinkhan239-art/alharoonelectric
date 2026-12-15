export class SaleError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export const MAX_AMOUNT = 100_000_000_000;
export function objectId(value, label = "Record") {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value)) throw new SaleError(`${label} is invalid`);
  return value.toLowerCase();
}
export function requestKey(value) {
  if (typeof value !== "string" || !/^[\w-]{16,80}$/.test(value)) throw new SaleError("A valid submission key is required");
  return value;
}
export function dateOnly(value, label) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new SaleError(`${label} must be a valid date`);
  }
  return value;
}
export function textValue(value, label, max = 1000) {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.trim().length > max) throw new SaleError(`${label} must be text up to ${max} characters`);
  return value.trim();
}
export function moneyToMinor(value, label = "Amount") {
  if (!["string", "number"].includes(typeof value) || !/^\d+(\.\d{1,2})?$/.test(String(value))) {
    throw new SaleError(`${label} must be a non-negative amount with at most two decimal places`);
  }
  const [whole, fraction = ""] = String(value).split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount) || amount > MAX_AMOUNT) throw new SaleError(`${label} is too large`);
  return amount;
}
export function normalizeSale(body) {
  if (!body || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 100) throw new SaleError("Add between 1 and 100 products");
  const seen = new Set();
  let totalMinor = 0;
  const items = body.items.map((line) => {
    const product = objectId(line?.product, "Product");
    if (seen.has(product)) throw new SaleError("Select each product only once; combine its quantities");
    seen.add(product);
    const quantity = line.quantity;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1_000_000) throw new SaleError("Quantity must be a whole number between 1 and 1,000,000");
    const unitCostMinor = moneyToMinor(line.unitCost, "Unit cost");
    const lineTotalMinor = quantity * unitCostMinor;
    totalMinor += lineTotalMinor;
    if (!Number.isSafeInteger(totalMinor) || totalMinor > MAX_AMOUNT) throw new SaleError("Sale total is too large");
    return { product, quantity, unitCostMinor, lineTotalMinor };
  });
  return {
    requestKey: requestKey(body.requestKey), customer: objectId(body.customer, "Customer"),
    saleDate: dateOnly(body.saleDate, "Sale date"),
    customerReference: textValue(body.customerReference, "Customer reference", 120),
    notes: textValue(body.notes, "Notes"), items, totalMinor,
  };
}
export function normalizePayment(body) {
  if (!body || typeof body !== "object") throw new SaleError("Payment details are required");
  const amountMinor = moneyToMinor(body.amount);
  if (amountMinor <= 0) throw new SaleError("Payment must be greater than zero");
  if (!["cash", "bank", "other"].includes(body.method)) throw new SaleError("Select a payment method");
  return { requestKey: requestKey(body.requestKey), amountMinor, date: dateOnly(body.date, "Payment date"), method: body.method, reference: textValue(body.reference, "Payment reference", 120), notes: textValue(body.notes, "Notes") };
}
export function billStatus(sale) {
  return sale.paidMinor >= sale.totalMinor ? "paid" : sale.paidMinor > 0 ? "partial" : "unpaid";
}
export function formatMoney(minor) {
  return new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(minor / 100);
}
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
