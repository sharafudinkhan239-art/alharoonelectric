"use client";

/**
 * Build the row set shared by the PDF and Excel exports so both files always
 * contain exactly the products the user is currently looking at.
 */
export function buildProductExport(products, categoryName) {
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

function formatDate(date) {
  return new Date(date).toLocaleString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Products table as a real, selectable-text PDF file (jsPDF + autotable). */
export async function exportProductsPdf(products, { categoryName, filename = "products", title = "Products" } = {}) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const { rows, totals } = buildProductExport(products, categoryName);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedAt = formatDate(new Date());

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Al Haroon Hardware", 40, 44);
  doc.setFontSize(12);
  doc.text(title, 40, 62);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  const metaRight = `Generated: ${generatedAt}`;
  const metaCount = `${rows.length} product(s) - ${totals.qty.toLocaleString()} unit(s) in stock`;
  doc.text(metaRight, pageWidth - 40, 44, { align: "right" });
  doc.text(metaCount, pageWidth - 40, 60, { align: "right" });
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 78,
    head: [["#", "SKU", "Product name", "Category", "Price (PKR)", "Stock qty", "Stock value (PKR)", "Status"]],
    body: rows.map((row) => [
      row.sr,
      row.sku,
      row.name,
      row.category,
      row.price.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      row.qty.toLocaleString("en-PK"),
      (row.price * row.qty).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      row.status.charAt(0).toUpperCase() + row.status.slice(1),
    ]),
    foot: [[
      "",
      "",
      "Total",
      "",
      "",
      totals.qty.toLocaleString("en-PK"),
      (totals.valueMinor / 100).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      "",
    ]],
    styles: { fontSize: 8.5, cellPadding: 6, overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: "bold" },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 80 },
      2: { cellWidth: "auto" },
      3: { cellWidth: 100 },
      4: { halign: "right", cellWidth: 80 },
      5: { halign: "right", cellWidth: 64 },
      6: { halign: "right", cellWidth: 100 },
      7: { cellWidth: 64 },
    },
    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      const pageCount = doc.internal.getNumberOfPages();
      const pageNumber = data.pageNumber || pageCount;
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(`Page ${pageNumber} of ${pageCount}`, pageWidth - 40, pageHeight - 20, { align: "right" });
      doc.text("Al Haroon Hardware - product list", 40, pageHeight - 20);
    },
    margin: { top: 40, bottom: 36, left: 40, right: 40 },
  });

  doc.save(`${filename}.pdf`);
}

/** Products sheet as an .xlsx workbook (SheetJS). */
export async function exportProductsExcel(products, { categoryName, filename = "products", title = "Products" } = {}) {
  const XLSX = await import("xlsx");
  const { rows, totals } = buildProductExport(products, categoryName);

  const header = ["#", "SKU", "Product Name", "Category", "Price (PKR)", "Available Qty", "Stock Value (PKR)", "Status", "Images", "Details"];
  const data = rows.map((row) => [
    row.sr,
    row.sku,
    row.name,
    row.category,
    row.price,
    row.qty,
    Number((row.price * row.qty).toFixed(2)),
    row.status,
    row.images,
    row.details,
  ]);
  const totalRow = ["", "", "Total", "", "", totals.qty, Number((totals.valueMinor / 100).toFixed(2)), "", "", ""];

  const sheet = XLSX.utils.aoa_to_sheet([
    ["Al Haroon Hardware", title],
    [`Generated: ${formatDate(new Date())}`, "", "", "", "", `${rows.length} product(s)`],
    [],
    header,
    ...data,
    totalRow,
  ]);

  // Merge the title rows so the sheet reads like a report.
  sheet["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
    { s: { r: 0, c: 3 }, e: { r: 0, c: 9 } },
  ];
  // Keep SKUs as text so leading zeros are preserved, and format money columns.
  for (let r = 4; r < 4 + rows.length; r += 1) {
    const skuCell = sheet[XLSX.utils.encode_cell({ r, c: 1 })];
    if (skuCell) { skuCell.t = "s"; skuCell.v = String(skuCell.v ?? ""); }
  }
  const moneyFormat = "#,##0.00";
  for (let r = 4; r <= 4 + rows.length; r += 1) {
    for (const c of [4, 6]) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      if (cell && cell.t === "n") cell.z = moneyFormat;
    }
  }
  sheet["!cols"] = [
    { wch: 5 }, { wch: 16 }, { wch: 32 }, { wch: 18 },
    { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 10 }, { wch: 8 }, { wch: 40 },
  ];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  XLSX.writeFile(book, `${filename}.xlsx`, { compression: true });
}
