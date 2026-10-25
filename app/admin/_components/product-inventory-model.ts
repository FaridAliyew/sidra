export const inventoryKey = (id: string) => `sidra-product-inventory-v1:${id}`;
export type VariantOption = { id: string; name: string; values: string[] };
export type Stock = { onHand: number; reserved: number; incoming: number };
export type InventoryVariant = { id: string; key: string; values: string[]; sku: string; barcode: string; price: string; imageId: string; stock: Record<string, Stock> };
export type InventoryLocation = { id: string; name: string; description: string };
export type ProductInventoryData = { productId: string; options: VariantOption[]; variants: InventoryVariant[]; locations: InventoryLocation[]; tracking: boolean; oversell: boolean; threshold: number; weight: string; origin: string; hsCode: string };
export const MAX_VARIANTS = 100;
export const emptyStock = (): Stock => ({ onHand: 0, reserved: 0, incoming: 0 });

export function emptyInventory(productId = "", ring = true): ProductInventoryData {
  return { productId, options: ring ? [{ id: "size", name: "Ring Size", values: ["5", "6", "7", "8", "9"] }, { id: "metal", name: "Metal Color", values: ["Yellow Gold", "White Gold", "Rose Gold"] }, { id: "stone", name: "Stone Size", values: ["0.50 ct", "0.70 ct", "1.00 ct"] }] : [], variants: [], locations: [{ id: "main", name: "Main location", description: "Primary stock location" }], tracking: true, oversell: false, threshold: 3, weight: "", origin: "", hsCode: "" };
}

export function optionCombinations(options: VariantOption[]): string[][] {
  if (options.length > 3 || options.some((option) => !option.name.trim() || !option.values.length)) return [];
  let combinations: string[][] = [[]];
  for (const option of options) {
    if (combinations.length * option.values.length > MAX_VARIANTS) return [];
    combinations = combinations.flatMap((values) => option.values.map((value) => [...values, value]));
  }
  return combinations;
}

export function variantStock(variant: InventoryVariant, locationId?: string): Stock & { available: number } {
  const values = locationId ? [variant.stock[locationId] || emptyStock()] : Object.values(variant.stock);
  const total = values.reduce((sum, stock) => ({ onHand: sum.onHand + stock.onHand, reserved: sum.reserved + stock.reserved, incoming: sum.incoming + stock.incoming }), emptyStock());
  return { ...total, available: total.onHand - total.reserved };
}

export function generateInventory(data: ProductInventoryData, prefix: string): { variants: InventoryVariant[]; error: string } {
  const combinations = optionCombinations(data.options);
  if (!combinations.length) return { variants: data.variants, error: `Add values to each option and keep the total at ${MAX_VARIANTS} combinations or fewer.` };
  const keys = new Set(combinations.map((values) => JSON.stringify(values)));
  if (data.variants.some((variant) => !keys.has(variant.key) && Object.values(variantStock(variant)).some((value) => value > 0))) return { variants: data.variants, error: "Some combinations being removed still have stock, reservations or incoming units. Adjust their stock before generating new combinations." };
  const existing = new Map(data.variants.map((variant) => [variant.key, variant]));
  const used = new Set(data.variants.map((variant) => variant.sku.toLowerCase()));
  let next = 1;
  const base = prefix.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 35) || "PRODUCT";
  const variants = combinations.map((values) => {
    const key = JSON.stringify(values);
    const saved = existing.get(key);
    if (saved) return saved;
    let sku: string;
    do { sku = `${base}-${String(next++).padStart(3, "0")}`; } while (used.has(sku.toLowerCase()));
    used.add(sku.toLowerCase());
    return { id: crypto.randomUUID(), key, values, sku, barcode: "", price: "", imageId: "", stock: Object.fromEntries(data.locations.map((location) => [location.id, emptyStock()])) };
  });
  return { variants, error: "" };
}

export function inventoryIssues(data: ProductInventoryData): string[] {
  const issues: string[] = [];
  const keys = optionCombinations(data.options).map((values) => JSON.stringify(values));
  if (!data.variants.length || !keys.length || data.variants.some((variant) => !keys.includes(variant.key))) issues.push("Generate the variants for your current options.");
  const skus = new Set<string>();
  const barcodes = new Set<string>();
  for (const variant of data.variants) {
    const sku = variant.sku.trim().toLowerCase();
    if (!sku || skus.has(sku)) issues.push("Each variant needs a unique SKU.");
    skus.add(sku);
    if (variant.barcode.trim()) {
      if (!/^[A-Za-z0-9-]{1,40}$/.test(variant.barcode.trim()) || barcodes.has(variant.barcode.trim().toLowerCase())) issues.push("Use unique barcodes containing letters, numbers or hyphens.");
      barcodes.add(variant.barcode.trim().toLowerCase());
    }
    if (variant.price && (!/^\d+(\.\d{1,2})?$/.test(variant.price) || Number(variant.price) <= 0 || Number(variant.price) > 10000000)) issues.push("Price overrides must be positive amounts with up to two decimal places.");
    for (const location of data.locations) {
      const stock = variant.stock[location.id];
      if (!stock || ![stock.onHand, stock.reserved, stock.incoming].every((value) => Number.isSafeInteger(value) && value >= 0 && value <= 1000000) || stock.reserved > stock.onHand) issues.push("Stock must be whole, non-negative quantities; reservations cannot exceed stock on hand.");
    }
  }
  if (!data.locations.length) issues.push("Add at least one stock location.");
  if (!Number.isSafeInteger(data.threshold) || data.threshold < 0 || data.threshold > 1000000) issues.push("Enter a whole low-stock threshold from 0 to 1000000.");
  if (data.weight && (!/^\d+(\.\d{1,3})?$/.test(data.weight) || Number(data.weight) <= 0 || Number(data.weight) > 100000)) issues.push("Enter a positive item weight in grams.");
  if (data.hsCode && !/^\d{4,12}$/.test(data.hsCode.replace(/[.\s]/g, ""))) issues.push("Enter an HS code containing 4 to 12 digits.");
  return [...new Set(issues)];
}

export function inventorySummary(data: ProductInventoryData) {
  return data.variants.reduce((total, variant) => { const stock = variantStock(variant); return { onHand: total.onHand + stock.onHand, available: total.available + stock.available, reserved: total.reserved + stock.reserved, incoming: total.incoming + stock.incoming }; }, { onHand: 0, available: 0, reserved: 0, incoming: 0 });
}

export function parseInventory(raw: string, productId: string, fallback = emptyInventory(productId)): ProductInventoryData {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.productId !== productId || !Array.isArray(parsed.options) || !Array.isArray(parsed.variants) || !Array.isArray(parsed.locations)) return fallback;
    const data: ProductInventoryData = { ...fallback };
    const ids = new Set<string>();
    data.options = parsed.options.slice(0, 3).flatMap((option: VariantOption) => {
      if (!option || typeof option.id !== "string" || !option.id || ids.has(option.id) || typeof option.name !== "string" || !Array.isArray(option.values)) return [];
      ids.add(option.id);
      const values: string[] = [];
      for (const value of option.values) if (typeof value === "string" && value.trim() && !values.some((item) => item.toLowerCase() === value.trim().slice(0, 40).toLowerCase()) && values.length < 20) values.push(value.trim().slice(0, 40));
      return [{ id: option.id, name: option.name.slice(0, 50), values }];
    });
    ids.clear();
    data.locations = parsed.locations.slice(0, 10).flatMap((location: InventoryLocation) => {
      if (!location || typeof location.id !== "string" || !location.id || ids.has(location.id) || typeof location.name !== "string" || !location.name.trim()) return [];
      ids.add(location.id);
      return [{ id: location.id, name: location.name.slice(0, 80), description: typeof location.description === "string" ? location.description.slice(0, 100) : "" }];
    });
    if (!data.locations.length) data.locations = fallback.locations;
    ids.clear();
    const keys = new Set<string>();
    const quantity = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1000000 ? value : 0;
    data.variants = parsed.variants.slice(0, MAX_VARIANTS).flatMap((variant: InventoryVariant) => {
      if (!variant || typeof variant.id !== "string" || !variant.id || ids.has(variant.id) || !Array.isArray(variant.values) || variant.values.length > 3 || variant.values.some((value) => typeof value !== "string" || value.length > 40)) return [];
      const key = JSON.stringify(variant.values);
      if (keys.has(key)) return [];
      ids.add(variant.id); keys.add(key);
      const stock = Object.fromEntries(data.locations.map((location) => { const value = variant.stock?.[location.id]; const onHand = quantity(value?.onHand); return [location.id, { onHand, reserved: Math.min(onHand, quantity(value?.reserved)), incoming: quantity(value?.incoming) }]; }));
      return [{ id: variant.id, key, values: variant.values, sku: typeof variant.sku === "string" ? variant.sku.slice(0, 60) : "", barcode: typeof variant.barcode === "string" ? variant.barcode.slice(0, 40) : "", price: typeof variant.price === "string" ? variant.price.slice(0, 20) : "", imageId: typeof variant.imageId === "string" ? variant.imageId.slice(0, 100) : "", stock }];
    });
    if (typeof parsed.tracking === "boolean") data.tracking = parsed.tracking;
    if (typeof parsed.oversell === "boolean") data.oversell = parsed.oversell;
    data.threshold = quantity(parsed.threshold);
    for (const field of ["weight", "origin", "hsCode"] as const) if (typeof parsed[field] === "string") data[field] = parsed[field].slice(0, 30);
    if (!["", "TR", "AZ", "GB", "US"].includes(data.origin)) data.origin = "";
    return data;
  } catch { return fallback; }
}
