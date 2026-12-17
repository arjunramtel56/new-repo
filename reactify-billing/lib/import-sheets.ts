import { nprToPaisa } from "@/lib/money";

export type ProductImportRow = {
  rowNumber: number;
  name: string;
  sku: string;
  pricePaisa: number;
  costPaisa: number | null;
  stock: number;
  lowStockAt: number;
  categoryName: string | null;
  description: string | null;
};

export type CustomerImportRow = {
  rowNumber: number;
  name: string;
  phone: string | null;
  email: string | null;
  panNumber: string | null;
  address: string | null;
};

export type ImportParseResult<T> = {
  rows: T[];
  errors: string[];
  skipped: number;
};

const PRODUCT_COLUMNS = {
  name: ["name", "product", "productname", "item", "itemname"],
  sku: ["sku", "code", "itemcode", "productcode", "skucode"],
  price: ["price", "rate", "sellingprice", "saleprice", "mrp"],
  cost: ["cost", "costprice", "purchaseprice", "buyprice"],
  stock: ["stock", "stockqty", "quantity", "qty", "openingstock"],
  lowStock: ["lowstock", "lowstockat", "reorderlevel", "lowstocklevel"],
  category: ["category", "categoryname"],
  description: ["description", "details", "desc"],
};

const CUSTOMER_COLUMNS = {
  name: ["name", "customer", "customername"],
  phone: ["phone", "mobile", "contact", "phonenumber", "phoneno"],
  pan: ["pan", "panno", "pannumber"],
  email: ["email", "emailaddress"],
  address: ["address", "location", "city"],
};

function normalizeKey(key: string) {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeRow(row: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[normalizeKey(key)] = value;
  }
  return out;
}

function cell(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }
  return "";
}

function str(row: Record<string, unknown>, keys: string[]) {
  return String(cell(row, keys) ?? "").trim();
}

// null means the cell is empty. NaN means the text is not a number.
function toNumber(value: unknown): number | null {
  if (typeof value === "number") return value;
  const raw = String(value ?? "").replace(/,/g, "").trim();
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function isEmptyRow(row: Record<string, unknown>) {
  return Object.values(row).every((value) => String(value ?? "").trim() === "");
}

export function parseProductRows(
  rawRows: Record<string, unknown>[],
  existingSkus: Set<string>,
): ImportParseResult<ProductImportRow> {
  const rows: ProductImportRow[] = [];
  const errors: string[] = [];
  const seenSkus = new Set<string>();
  let skipped = 0;

  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const row = normalizeRow(raw);
    if (isEmptyRow(row)) return;

    const name = str(row, PRODUCT_COLUMNS.name);
    const sku = str(row, PRODUCT_COLUMNS.sku);
    const price = toNumber(cell(row, PRODUCT_COLUMNS.price));
    const cost = toNumber(cell(row, PRODUCT_COLUMNS.cost));
    const stock = toNumber(cell(row, PRODUCT_COLUMNS.stock));
    const lowStock = toNumber(cell(row, PRODUCT_COLUMNS.lowStock));

    const issues: string[] = [];
    if (!name) issues.push("name is missing");
    if (!sku) issues.push("SKU is missing");
    if (price === null) issues.push("price is missing");
    else if (Number.isNaN(price) || price <= 0) issues.push("price must be above 0");
    if (cost !== null && (Number.isNaN(cost) || cost < 0)) {
      issues.push("cost must be 0 or more");
    }
    if (stock !== null && (Number.isNaN(stock) || stock < 0)) {
      issues.push("stock must be 0 or more");
    }
    if (lowStock !== null && (Number.isNaN(lowStock) || lowStock < 0)) {
      issues.push("low stock must be 0 or more");
    }
    if (issues.length > 0) {
      errors.push(`Row ${rowNumber}: ${issues.join(", ")}.`);
      return;
    }
    if (existingSkus.has(sku) || seenSkus.has(sku)) {
      skipped += 1;
      return;
    }
    seenSkus.add(sku);

    const categoryName = str(row, PRODUCT_COLUMNS.category);
    const description = str(row, PRODUCT_COLUMNS.description);
    rows.push({
      rowNumber,
      name,
      sku,
      pricePaisa: nprToPaisa(price as number),
      costPaisa: cost !== null && cost > 0 ? nprToPaisa(cost) : null,
      stock: stock ?? 0,
      lowStockAt: lowStock ?? 5,
      categoryName: categoryName || null,
      description: description || null,
    });
  });

  return { rows, errors, skipped };
}

export function parseCustomerRows(
  rawRows: Record<string, unknown>[],
  existingPhones: Set<string>,
  existingNames: Set<string>,
): ImportParseResult<CustomerImportRow> {
  const rows: CustomerImportRow[] = [];
  const errors: string[] = [];
  const seenPhones = new Set<string>();
  const seenNames = new Set<string>();
  let skipped = 0;

  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const row = normalizeRow(raw);
    if (isEmptyRow(row)) return;

    const name = str(row, CUSTOMER_COLUMNS.name);
    if (!name) {
      errors.push(`Row ${rowNumber}: name is missing.`);
      return;
    }
    const phone = str(row, CUSTOMER_COLUMNS.phone);
    const nameKey = name.toLowerCase();

    // Same phone means the same person. With no phone, compare the name.
    if (phone) {
      if (existingPhones.has(phone) || seenPhones.has(phone)) {
        skipped += 1;
        return;
      }
      seenPhones.add(phone);
    } else if (existingNames.has(nameKey) || seenNames.has(nameKey)) {
      skipped += 1;
      return;
    } else {
      seenNames.add(nameKey);
    }

    const email = str(row, CUSTOMER_COLUMNS.email);
    const pan = str(row, CUSTOMER_COLUMNS.pan);
    const address = str(row, CUSTOMER_COLUMNS.address);
    rows.push({
      rowNumber,
      name,
      phone: phone || null,
      email: email || null,
      panNumber: pan || null,
      address: address || null,
    });
  });

  return { rows, errors, skipped };
}

export function productColumnError() {
  return "The file needs a header row with at least Name, SKU and Price.";
}

export function customerColumnError() {
  return "The file needs a header row with at least Name.";
}
