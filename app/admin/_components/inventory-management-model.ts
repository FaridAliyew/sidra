import { parseInventory, type ProductInventoryData } from "./product-inventory-model";
import type { SellerProduct, ProductImage } from "./seller-products-model";

export const INVENTORY_MANAGEMENT_KEY = "sidra-inventory-management-v1";
export const INVENTORY_DRAFT_PREFIX = "sidra-product-inventory-v1:";
export const adjustmentReasons = ["Stock count correction", "New stock received", "Damaged item", "Returned item", "Transfer received", "Other"];
export type AdjustmentType = "add" | "remove" | "set";
export type StockRow = { key: string; productId: string; variantId: string; locationId: string; name: string; description: string; sku: string; variant: string; location: string; category: string; image: ProductImage | ""; imageId: string; onHand: number; reserved: number; incoming: number; threshold: number; tracking: boolean; source: "variant" | "catalog"; sample: boolean };
export type StockFilters = { query: string; location: string; status: string; category: string; lowOnly: boolean };
export const defaultStockFilters: StockFilters = { query: "", location: "all", status: "all", category: "all", lowOnly: false };
export type StockAdjustment = { id: string; at: string; rowKey: string; productId: string; name: string; sku: string; variant: string; location: string; type: AdjustmentType; reason: string; note: string; before: number; after: number; delta: number; by: string };
export type CatalogAllocation = { reserved: number; incoming: number };
export type InventoryManagementState = { history: StockAdjustment[]; catalogAllocations: Record<string, CatalogAllocation> };
export const stockRowKey = (productId: string, variantId: string, locationId: string) => JSON.stringify([productId, variantId, locationId]);
export const availableStock = (row: Pick<StockRow, "onHand" | "reserved">) => row.onHand - row.reserved;

export function stockStatus(row: StockRow): "In Stock" | "Low Stock" | "Out of Stock" | "Not tracked" {
  if (!row.tracking) return "Not tracked";
  const available = availableStock(row);
  return available <= 0 ? "Out of Stock" : available <= row.threshold ? "Low Stock" : "In Stock";
}

export function buildStockRows(products: SellerProduct[], drafts: Record<string, string>, allocations: Record<string, CatalogAllocation> = {}): StockRow[] {
  let samples = 0;
  return products.flatMap((product, index): StockRow[] => {
    const sample = product.id.startsWith("sample-");
    const inventory = drafts[product.id] ? parseInventory(drafts[product.id], product.id) : null;
    if (inventory?.variants.length) return inventory.variants.flatMap((variant) => inventory.locations.map((location) => {
      const stock = variant.stock[location.id] || { onHand: 0, reserved: 0, incoming: 0 };
      return { key: stockRowKey(product.id, variant.id, location.id), productId: product.id, variantId: variant.id, locationId: location.id, name: product.name, description: product.description, sku: variant.sku || product.sku, variant: variant.values.join(" · ") || "Standard", location: location.name, category: product.category, image: product.image, imageId: variant.imageId, ...stock, threshold: inventory.threshold, tracking: inventory.tracking, source: "variant" as const, sample };
    }));
    if (sample && samples++ >= 42) return [];
    const sampleIndex = /^sample-\d+$/.test(product.id) ? Number(product.id.slice(7)) - 1 : index;
    const locationId = sample && sampleIndex % 3 === 2 ? "sample-store" : "main";
    const location = sample ? locationId === "sample-store" ? "Istanbul Store" : "Main Warehouse" : "Main location";
    const key = stockRowKey(product.id, "catalog", locationId);
    const allocation = allocations[key];
    return [{ key, productId: product.id, variantId: "catalog", locationId, name: product.name, description: product.description, sku: product.sku, variant: sample ? ["Size 54 · White Gold", "Standard", "Medium · Yellow Gold", "17 cm · White Gold", "Size 56 · Rose Gold", "0.5 ct · White Gold"][sampleIndex % 6] : "Standard", location, category: product.category, image: product.image, imageId: "", onHand: product.stock, reserved: allocation ? Math.min(product.stock, allocation.reserved) : sample ? Math.min(product.stock, [2, 1, 0, 2, 0, 3][sampleIndex % 6]) : 0, incoming: allocation?.incoming ?? (sample ? sampleIndex % 6 === 1 ? 5 : sampleIndex % 6 === 3 ? 10 : 0 : 0), threshold: sample && sampleIndex % 6 === 2 ? 2 : 3, tracking: true, source: "catalog", sample }];
  });
}

export function filterStockRows(rows: StockRow[], filters: StockFilters): StockRow[] {
  const query = filters.query.trim().toLocaleLowerCase("en");
  return rows.filter((row) => (!query || `${row.name} ${row.sku} ${row.variant} ${row.location}`.toLocaleLowerCase("en").includes(query)) &&
    (filters.location === "all" || row.location === filters.location) && (filters.category === "all" || row.category === filters.category) &&
    (!filters.lowOnly || row.tracking && availableStock(row) <= row.threshold) &&
    (filters.status === "all" || filters.status === "available" && availableStock(row) > 0 || filters.status === "in" && stockStatus(row) === "In Stock" || filters.status === "low" && stockStatus(row) === "Low Stock" || filters.status === "out" && stockStatus(row) === "Out of Stock" || filters.status === "reserved" && row.reserved > 0 || filters.status === "incoming" && row.incoming > 0 || filters.status === "untracked" && !row.tracking));
}

export function stockTotals(rows: StockRow[]) {
  return rows.reduce((total, row) => ({ onHand: total.onHand + row.onHand, available: total.available + availableStock(row), reserved: total.reserved + row.reserved, incoming: total.incoming + row.incoming, low: total.low + Number(row.tracking && availableStock(row) <= row.threshold) }), { onHand: 0, available: 0, reserved: 0, incoming: 0, low: 0 });
}

export function stockAdjustmentResult(row: StockRow, type: AdjustmentType, quantity: string): { onHand: number; delta: number; error: string } {
  const invalid = (error: string) => ({ onHand: row.onHand, delta: 0, error });
  if (!row.tracking) return invalid("Enable quantity tracking for this variant before adjusting stock.");
  if (!["add", "remove", "set"].includes(type)) return invalid("Choose Add, Remove or Set.");
  if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(Number(quantity)) || Number(quantity) > 1000000 || (type !== "set" && Number(quantity) === 0)) return invalid("Enter a whole quantity from 1 to 1000000, or 0 when using Set.");
  const onHand = type === "add" ? row.onHand + Number(quantity) : type === "remove" ? row.onHand - Number(quantity) : Number(quantity);
  if (onHand < row.reserved) return invalid("On-hand stock cannot be lower than the reserved quantity.");
  if (onHand < 0 || onHand > 1000000) return invalid("The resulting stock must be from 0 to 1000000.");
  if (onHand === row.onHand) return invalid("This quantity is already the current on-hand stock.");
  return { onHand, delta: onHand - row.onHand, error: "" };
}

export function applyVariantStock(data: ProductInventoryData, row: StockRow, onHand: number): ProductInventoryData {
  if (data.productId !== row.productId || !data.locations.some((location) => location.id === row.locationId)) throw new Error("This stock location no longer exists.");
  const variant = data.variants.find((item) => item.id === row.variantId);
  const stock = variant?.stock[row.locationId];
  if (!variant || !stock || stock.onHand !== row.onHand || stock.reserved !== row.reserved || stock.incoming !== row.incoming) throw new Error("The stock changed. Reload the current stock before applying your adjustment.");
  if (!Number.isSafeInteger(onHand) || onHand < stock.reserved || onHand > 1000000) throw new Error("The new stock must cover reservations and remain within the allowed range.");
  return { ...data, variants: data.variants.map((item) => item.id === variant.id ? { ...item, stock: { ...item.stock, [row.locationId]: { ...stock, onHand } } } : item) };
}

export function parseManagementState(raw: string): InventoryManagementState {
  try {
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.history)) return { history: [], catalogAllocations: {} };
    const catalogAllocations: Record<string, CatalogAllocation> = {};
    if (saved.catalogAllocations && typeof saved.catalogAllocations === "object" && !Array.isArray(saved.catalogAllocations)) {
      for (const [key, value] of Object.entries(saved.catalogAllocations).slice(0, 1000)) {
        const allocation = value as CatalogAllocation;
        if (allocation && [allocation.reserved, allocation.incoming].every((quantity) => Number.isSafeInteger(quantity) && quantity >= 0 && quantity <= 1000000)) catalogAllocations[key] = { reserved: allocation.reserved, incoming: allocation.incoming };
      }
    }
    const ids = new Set<string>();
    return { catalogAllocations, history: saved.history.slice(0, 100).filter((entry: StockAdjustment) => {
      if (!entry || !["id", "at", "rowKey", "productId", "name", "sku", "variant", "location", "reason", "note", "by"].every((key) => typeof (entry as unknown as Record<string, unknown>)[key] === "string") || !entry.id || ids.has(entry.id) || !Number.isFinite(Date.parse(entry.at)) || !["add", "remove", "set"].includes(entry.type) || !adjustmentReasons.includes(entry.reason) || ![entry.before, entry.after].every((value) => Number.isSafeInteger(value) && value >= 0 && value <= 1000000) || entry.delta !== entry.after - entry.before || !entry.delta) return false;
      ids.add(entry.id); return true;
    }).map((entry: StockAdjustment) => ({ ...entry, name: entry.name.slice(0, 120), sku: entry.sku.slice(0, 60), variant: entry.variant.slice(0, 200), location: entry.location.slice(0, 80), note: entry.note.slice(0, 200), by: entry.by.slice(0, 80) })) };
  } catch { return { history: [], catalogAllocations: {} }; }
}

export function inventoryCSV(rows: StockRow[]): string {
  const cell = (value: string | number) => { const text = String(value); return `"${(/^[=+@\-\t\r]/.test(text.trimStart()) ? "'" + text : text).replaceAll('"', '""')}"`; };
  return [["Product", "SKU", "Variant", "Location", "On Hand", "Reserved", "Available", "Incoming", "Status"], ...rows.map((row) => [row.name, row.sku, row.variant, row.location, row.onHand, row.reserved, availableStock(row), row.incoming, stockStatus(row)])].map((values) => values.map(cell).join(",")).join("\r\n");
}
