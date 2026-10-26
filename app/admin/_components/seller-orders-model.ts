import type { storeProductImages } from "./store-product-images";

export type OrderStage = "Unfulfilled" | "Processing" | "Shipped" | "Delivered" | "Returns" | "Cancelled";
export type SellerOrder = {
  id: string; customer: string; country: string; image: keyof typeof storeProductImages;
  product: string; items: number; total: number; date: string; stage: OrderStage;
  payment: "Paid" | "Pending" | "Failed" | "Partial" | "Refunded";
  fulfillment: string; delivery: string; risk: "Low" | "Medium" | "High";
  location: string; exception: string;
};
export type OrderFilters = { query: string; payment: string; fulfillment: string; delivery: string; days: string; location: string; risk: string; minimum: string; maximum: string; country: string };
export const defaultOrderFilters: OrderFilters = { query: "", payment: "All", fulfillment: "All", delivery: "All", days: "30", location: "All locations", risk: "All", minimum: "", maximum: "", country: "All" };
export const orderStages: OrderStage[] = ["Unfulfilled", "Processing", "Shipped", "Delivered", "Returns", "Cancelled"];
export const ORDERS_WORKSPACE_KEY = "sidra-orders-workspace-v1";
export type OrderView = { id: string; name: string; filters: OrderFilters; tab: string };
export type OrderWork = { note: string; carrier: string; tracking: string };
export type OrdersWorkspace = { views: OrderView[]; drafts: Record<string, OrderWork> };

const customers = ["Elena K.", "Marco B.", "Sophie L.", "Aylin T.", "Daniel S.", "Emma R.", "Luca M.", "Nora A.", "Mehmet D.", "Olivia S."];
const countries = ["DE", "IT", "FR", "TR", "DE", "GB", "IT", "US", "TR", "AE"];
const images = ["solitaire-ring", "clover-necklace", "gold-hoop-earrings", "wedding-ring-set", "tennis-bracelet", "clover-necklace", "wedding-ring-set", "solitaire-ring", "gold-hoop-earrings", "heart-diamond-pendant"] as const;
const names = ["Diamond Solitaire Ring", "Emerald Pendant Necklace", "Gold Hoop Earrings", "Gold Wedding Ring", "Diamond Tennis Bracelet", "Emerald Pendant Necklace", "Stacking Ring", "Diamond Solitaire Ring", "Gold Hoop Earrings", "Heart Diamond Pendant"];
const totals = [2580, 980, 1420, 3200, 2140, 750, 2980, 1125, 4560, 1890];
const firstStages: OrderStage[] = ["Unfulfilled", "Processing", "Unfulfilled", "Unfulfilled", "Shipped", "Delivered", "Shipped", "Returns", "Processing", "Delivered"];
const remaining = orderStages.flatMap((stage, index) => Array<OrderStage>([5, 10, 12, 3, 1, 1][index]).fill(stage));
export const sampleOrders: SellerOrder[] = Array.from({ length: 42 }, (_, index) => {
  const slot = index % 10;
  const number = 10472 - index - (index >= 2 ? 1 : 0);
  const stage = firstStages[index] || remaining[index - 10];
  const payment = stage === "Returns" ? "Refunded" : index === 3 ? "Pending" : index === 16 ? "Failed" : index === 19 ? "Partial" : "Paid";
  const date = new Date(Date.UTC(2026, 8, 15 - Math.floor(index / 3), 14 - slot % 5, 32 - slot));
  return {
    id: `SDR-${number}`, customer: customers[slot], country: countries[slot], image: images[slot], product: names[slot],
    items: [2, 1, 3, 1, 4, 1, 2, 1, 5, 2][slot], total: totals[slot], date: date.toISOString(), stage, payment,
    fulfillment: stage === "Unfulfilled" ? index === 0 ? "Pending" : index === 2 ? "Ready to Ship" : "Unfulfilled" : stage === "Returns" ? "Returned" : stage,
    delivery: stage === "Shipped" ? "In Transit" : stage === "Delivered" ? "Delivered" : "—",
    risk: index === 8 ? "High" : index === 3 || index % 13 === 0 && index > 0 ? "Medium" : "Low",
    location: index % 4 === 3 ? "Istanbul Store" : "Main Warehouse",
    exception: index === 25 ? "Delayed (2 days)" : index === 27 ? "Address issue" : index === 29 ? "Customs hold" : "",
  };
});

export function filterOrders(orders: SellerOrder[], filters: OrderFilters, tab: string, sort = "newest") {
  const query = filters.query.trim().toLowerCase();
  const newest = Math.max(...orders.map((order) => Date.parse(order.date)));
  const matches = orders.filter((order) => {
    const values = [order.id, order.customer, order.product].join(" ").toLowerCase();
    return (tab === "All" || order.stage === tab) && (!query || values.includes(query)) &&
      (filters.payment === "All" || order.payment === filters.payment) &&
      (filters.fulfillment === "All" || order.fulfillment === filters.fulfillment) &&
      (filters.delivery === "All" || order.delivery === filters.delivery) &&
      (filters.location === "All locations" || order.location === filters.location) &&
      (filters.risk === "All" || order.risk === filters.risk) && (filters.country === "All" || order.country === filters.country) &&
      (!filters.minimum || order.total >= Number(filters.minimum)) && (!filters.maximum || order.total <= Number(filters.maximum)) &&
      (filters.days === "All" || Date.parse(order.date) >= newest - Number(filters.days) * 86400000);
  });
  return matches.sort((a, b) => sort === "oldest" ? Date.parse(a.date) - Date.parse(b.date) : sort === "highest" ? b.total - a.total : sort === "lowest" ? a.total - b.total : Date.parse(b.date) - Date.parse(a.date));
}

export function orderCSV(orders: SellerOrder[]) {
  const cell = (value: string | number) => `"${String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`;
  const rows = orders.map((o) => [o.id, o.customer, o.product, o.items, o.date, o.total, "EUR", o.payment, o.fulfillment, o.delivery, o.risk, o.location]);
  return [["Order", "Customer", "Product", "Items", "Date", "Total", "Currency", "Payment", "Fulfillment", "Delivery", "Risk", "Location"], ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

export function parseOrdersWorkspace(raw: string): OrdersWorkspace {
  const empty: OrdersWorkspace = { views: [], drafts: {} };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return empty;
    if (Array.isArray(data.views)) empty.views = data.views.slice(0, 12).flatMap((view: OrderView) => {
      if (!view || typeof view.id !== "string" || typeof view.name !== "string" || !view.name.trim() || !view.filters || !["All", ...orderStages].includes(view.tab)) return [];
      const filters = { ...defaultOrderFilters };
      for (const key of Object.keys(filters) as (keyof OrderFilters)[]) if (typeof view.filters[key] === "string") filters[key] = view.filters[key].slice(0, 100);
      return [{ id: view.id.slice(0, 80), name: view.name.slice(0, 40), filters, tab: view.tab }];
    });
    if (data.drafts && typeof data.drafts === "object") for (const order of sampleOrders) {
      const draft = data.drafts[order.id];
      if (draft && [draft.note, draft.carrier, draft.tracking].every((value) => typeof value === "string")) empty.drafts[order.id] = { note: draft.note.slice(0, 1000), carrier: draft.carrier.slice(0, 80), tracking: draft.tracking.slice(0, 100) };
    }
    return empty;
  } catch { return empty; }
}
