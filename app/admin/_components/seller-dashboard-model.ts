export type DashboardPeriod = "today" | "week" | "month";
export type DashboardMetric = "revenue" | "orders";
export type DashboardOrder = {
  id: string; product: "solitaire-ring" | "clover-necklace" | "gold-hoop-earrings";
  items: number; total: number; customer: string; country: "DE" | "IT" | "FR" | "TR" | "GB";
  age: string; status: "Payment Confirmed" | "Processing" | "Ready to Ship";
};

export const dashboardPeriods = {
  today: { label: "Today", comparison: "yesterday", revenue: 2580, orders: 6, conversion: 4.1, revenueChange: 9, orderChange: 12, valueChange: 4, conversionChange: .3, items: 9, returning: 25, points: [120, 420, 380, 890, 1050, 780, 1480, 1610, 2100, 2580], labels: ["00:00", "06:00", "12:00", "18:00", "23:00"], dates: ["00:00", "02:30", "05:00", "07:30", "10:00", "12:30", "15:00", "17:30", "20:00", "23:00"] },
  week: { label: "7 Days", comparison: "previous 7 days", revenue: 6840, orders: 16, conversion: 3.6, revenueChange: 11, orderChange: 6, valueChange: 5, conversionChange: .4, items: 25, returning: 26, points: [2100, 3500, 3100, 4800, 5900, 5300, 6840], labels: ["Sep 9", "Sep 11", "Sep 13", "Sep 15"], dates: ["Sep 9", "Sep 10", "Sep 11", "Sep 12", "Sep 13", "Sep 14", "Sep 15"] },
  month: { label: "30 Days", comparison: "previous 30 days", revenue: 18420, orders: 42, conversion: 3.8, revenueChange: 12, orderChange: 8, valueChange: 15, conversionChange: .6, items: 68, returning: 28, points: [5000, 10500, 9500, 13200, 11200, 7200, 9000, 13000, 11000, 8500, 16000, 18500, 16500, 18000, 16500, 22000, 20000, 16500, 18420], labels: ["Aug 18", "Aug 25", "Sep 1", "Sep 8", "Sep 15"], dates: ["Aug 18", "Aug 20", "Aug 21", "Aug 23", "Aug 24", "Aug 26", "Aug 27", "Aug 29", "Aug 30", "Sep 1", "Sep 2", "Sep 4", "Sep 5", "Sep 7", "Sep 8", "Sep 10", "Sep 11", "Sep 13", "Sep 15"] },
} as const;

export const dashboardOrders: DashboardOrder[] = [
  { id: "SDR-10472", product: "solitaire-ring", items: 2, total: 2580, customer: "Elena K.", country: "DE", age: "2 hours ago", status: "Payment Confirmed" },
  { id: "SDR-10471", product: "clover-necklace", items: 1, total: 980, customer: "Marco B.", country: "IT", age: "5 hours ago", status: "Processing" },
  { id: "SDR-10469", product: "gold-hoop-earrings", items: 3, total: 1420, customer: "Sophie L.", country: "FR", age: "1 day ago", status: "Ready to Ship" },
  { id: "SDR-10468", product: "solitaire-ring", items: 1, total: 640, customer: "Deniz A.", country: "TR", age: "1 day ago", status: "Processing" },
  { id: "SDR-10467", product: "gold-hoop-earrings", items: 2, total: 860, customer: "Oliver W.", country: "GB", age: "2 days ago", status: "Payment Confirmed" },
];

export const dashboardInventory = [
  { id: "tennis-bracelet", name: "Diamond Tennis Bracelet", sku: "TB-001", stock: 2 },
  { id: "clover-necklace", name: "Emerald Pendant Necklace", sku: "PN-023", stock: 3 },
  { id: "gold-hoop-earrings", name: "Gold Hoop Earrings", sku: "ER-017", stock: 4 },
] as const;

export const dashboardMessages = [
  { id: "elena", name: "Elena K.", order: "SDR-10472", text: "Could you confirm when my order will be dispatched?", age: "4 hours ago" },
  { id: "marco", name: "Marco B.", order: "SDR-10471", text: "Can you include a gift note with my necklace?", age: "5 hours ago" },
  { id: "sophie", name: "Sophie L.", order: "SDR-10469", text: "Thank you. Please share the tracking details when available.", age: "1 day ago" },
  { id: "oliver", name: "Oliver W.", order: "SDR-10467", text: "Is gift packaging available for this order?", age: "1 day ago" },
] as const;

export const PRODUCT_DRAFTS_KEY = "sidra-dashboard-product-drafts-v1";
export type DashboardProductDraft = { name: string; sku: string; price: string; category: string; description: string };

export function productDraftIssues(draft: DashboardProductDraft): string[] {
  const issues: string[] = [];
  if (!draft.name.trim()) issues.push("Enter a product name.");
  if (!draft.sku.trim()) issues.push("Enter a SKU.");
  if (!/^\d+(?:\.\d{1,2})?$/.test(draft.price) || !Number.isFinite(Number(draft.price)) || Number(draft.price) <= 0) issues.push("Enter a price greater than zero with up to two decimal places.");
  if (!["Rings", "Necklaces", "Earrings", "Bracelets", "Pendants", "Sets"].includes(draft.category)) issues.push("Choose a category.");
  if (!draft.description.trim()) issues.push("Add a product description.");
  return issues;
}

export function parseProductDrafts(raw: string): DashboardProductDraft[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.slice(0, 50).flatMap((item) => {
      if (!item || typeof item !== "object" || !["name", "sku", "price", "category", "description"].every((key) => typeof item[key] === "string")) return [];
      const draft = { name: item.name.slice(0, 120), sku: item.sku.slice(0, 60), price: item.price.slice(0, 20), category: item.category.slice(0, 30), description: item.description.slice(0, 1000) };
      return productDraftIssues(draft).length ? [] : [draft];
    });
  } catch { return []; }
}

export function dashboardMoney(value: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

export function dashboardChart(period: DashboardPeriod, metric: DashboardMetric): number[] {
  const data = dashboardPeriods[period];
  return metric === "revenue" ? [...data.points] : data.points.map((value) => Math.round(value / data.revenue * data.orders));
}
