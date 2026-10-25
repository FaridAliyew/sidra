export const pricingKey = (id: string) => `sidra-product-pricing-v1:${id}`;
export const vatRates = [0, 1, 10, 20] as const;
export type DraftPriceEntry = { at: string; priceCents: number; vatRate: number };
export type ProductPricingData = { productId: string; price: string; vatRate: number; cost: string; discountEnabled: boolean; discountPrice: string; start: string; end: string; history: DraftPriceEntry[] };

export function emptyPricing(productId = ""): ProductPricingData {
  return { productId, price: "", vatRate: 20, cost: "", discountEnabled: false, discountPrice: "", start: "", end: "", history: [] };
}

export function moneyCents(value: string): number | null {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= 1000000000 ? cents : null;
}

export function localDateTime(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || date.getHours() !== hour || date.getMinutes() !== minute) return null;
  return date.getTime();
}

export function draftReference(history: DraftPriceEntry[], start: string): { cents: number | null; entries: DraftPriceEntry[] } {
  const until = localDateTime(start);
  if (until === null) return { cents: null, entries: [] };
  const from = until - 10 * 86400000;
  const before = history.filter((entry) => Date.parse(entry.at) < until).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const prior = before.filter((entry) => Date.parse(entry.at) <= from).at(-1);
  const entries = [...(prior ? [prior] : []), ...before.filter((entry) => Date.parse(entry.at) > from)];
  return { cents: entries.length ? Math.min(...entries.map((entry) => entry.priceCents)) : null, entries };
}

export function pricingCalculations(data: ProductPricingData) {
  const price = moneyCents(data.price);
  const cost = moneyCents(data.cost);
  const discount = moneyCents(data.discountPrice);
  const net = price !== null && vatRates.some((rate) => rate === data.vatRate) ? Math.round(price * 100 / (100 + data.vatRate)) : null;
  const profit = net !== null && cost !== null ? net - cost : null;
  const margin = profit !== null && net !== null && net > 0 ? profit / net * 100 : null;
  const reference = draftReference(data.history, data.start);
  const beforePrice = reference.cents !== null && price !== null ? Math.min(reference.cents, price) : price;
  const percentage = beforePrice !== null && beforePrice > 0 && discount !== null && discount < beforePrice ? Math.round((beforePrice - discount) / beforePrice * 100) : null;
  const start = localDateTime(data.start);
  const end = localDateTime(data.end);
  const days = start !== null && end !== null && end > start ? Math.ceil((end - start) / 86400000) : null;
  return { price, cost, discount, net, profit, margin, reference, beforePrice, percentage, start, end, days };
}

export function pricingIssues(data: ProductPricingData): string[] {
  const values = pricingCalculations(data);
  const issues: string[] = [];
  if (values.price === null || values.price <= 0) issues.push("Enter a positive selling price with up to two decimal places (maximum 10000000).");
  if (!vatRates.some((rate) => rate === data.vatRate)) issues.push("Choose a VAT rate.");
  if (data.cost && moneyCents(data.cost) === null) issues.push("Enter a non-negative item cost with up to two decimal places.");
  if (data.discountEnabled) {
    if (values.discount === null || values.discount <= 0 || values.price === null || values.discount >= values.price) issues.push("The discounted price must be positive and lower than the regular selling price.");
    if (values.discount !== null && values.reference.cents !== null && values.discount >= values.reference.cents) issues.push("The discounted price must be below the reference price shown in this draft.");
    if (values.start === null) issues.push("Choose a valid discount start date and time.");
    if (values.end === null || (values.start !== null && values.end <= values.start)) issues.push("The discount end must be after its start.");
  }
  return issues;
}

export function recordDraftPrice(data: ProductPricingData, at = new Date().toISOString()): ProductPricingData {
  const priceCents = moneyCents(data.price);
  if (priceCents === null || priceCents <= 0 || !Number.isFinite(Date.parse(at))) return data;
  const latest = data.history.at(-1);
  if (latest?.priceCents === priceCents && latest.vatRate === data.vatRate) return data;
  return { ...data, history: [...data.history, { at, priceCents, vatRate: data.vatRate }].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-200) };
}

export function parsePricing(raw: string, productId: string): ProductPricingData {
  const result = emptyPricing(productId);
  try {
    const data = JSON.parse(raw);
    if (!data || data.productId !== productId) return result;
    for (const field of ["price", "cost", "discountPrice"] as const) if (typeof data[field] === "string") result[field] = data[field].slice(0, 20);
    for (const field of ["start", "end"] as const) if (typeof data[field] === "string") result[field] = data[field].slice(0, 16);
    if (vatRates.some((rate) => rate === data.vatRate)) result.vatRate = data.vatRate;
    if (typeof data.discountEnabled === "boolean") result.discountEnabled = data.discountEnabled;
    if (Array.isArray(data.history)) result.history = data.history.slice(-200).filter((entry: DraftPriceEntry) => entry && typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at)) && Number.isSafeInteger(entry.priceCents) && entry.priceCents > 0 && entry.priceCents <= 1000000000 && vatRates.some((rate) => rate === entry.vatRate)).sort((a: DraftPriceEntry, b: DraftPriceEntry) => Date.parse(a.at) - Date.parse(b.at));
  } catch { /* Use an empty pricing draft. */ }
  return result;
}
