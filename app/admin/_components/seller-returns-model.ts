import { sampleOrders, type SellerOrder } from "./seller-orders-model";

export const returnStatuses = ["Requested", "Approved", "In Transit", "Received", "Refunded", "Rejected"] as const;
export type ReturnStatus = typeof returnStatuses[number];
export const returnReasons = ["Size issue", "Changed mind", "Not as described", "Defective item", "Wrong item received", "Not suitable", "Wrong size"];
export type SellerReturn = { id: string; orderId: string; customer: string; country: string; product: string; image: SellerOrder["image"]; reason: string; requested: string; carrier: string; tracking: string; condition: string; amount: number; status: ReturnStatus; review: boolean; method: string; location: string; resolved: string };
const firstStatuses: ReturnStatus[] = ["Requested", "In Transit", "Received", "Requested", "Approved", "Refunded", "Rejected", "Received", "In Transit", "Refunded"];
const remaining = returnStatuses.flatMap((status, index) => Array<ReturnStatus>([4, 3, 3, 2, 2, 0][index]).fill(status));
export const sampleReturns: SellerReturn[] = Array.from({ length: 24 }, (_, index) => {
  const order = sampleOrders[index];
  const status = firstStatuses[index] || remaining[index - 10];
  const requested = new Date(Date.UTC(2026, 8, 15 - Math.floor(index / 2), 14 - index % 4, 32 - index)).toISOString();
  return { id: `RTR-${10024 - index}`, orderId: order.id, customer: order.customer, country: order.country, product: order.product, image: order.image, reason: returnReasons[index % returnReasons.length], requested, carrier: ["DHL Express", "UPS", "DHL Express", "FedEx", "DHL Express", "UPS", "DHL Express", "UPS", "Aras Kargo"][index % 9], tracking: `TR${202612345 + index}`, condition: index === 3 || index === 8 ? "Damaged" : index % 3 === 2 ? "Good" : "New", amount: order.total, status, review: [3, 10, 11].includes(index), method: index % 4 === 0 ? "Store Credit" : "Original Payment Method", location: index % 3 === 0 ? "Istanbul Store" : "Main Warehouse", resolved: ["Refunded", "Rejected"].includes(status) ? new Date(Date.parse(requested) + (2 + index % 3) * 86400000).toISOString() : "" };
});
export type ReturnFilters = { query: string; reason: string; status: string; days: string; method: string; location: string; condition: string; minimum: string; review: boolean };
export const defaultReturnFilters: ReturnFilters = { query: "", reason: "All", status: "All", days: "30", method: "All", location: "All locations", condition: "All", minimum: "", review: false };
export function filterReturns(returns: SellerReturn[], filters: ReturnFilters, tab = "All", sort = "newest") {
  const latest = Math.max(...returns.map((item) => Date.parse(item.requested)));
  const query = filters.query.trim().toLowerCase();
  return returns.filter((item) => (tab === "All" || item.status === tab) && (!query || [item.id, item.orderId, item.customer, item.product].join(" ").toLowerCase().includes(query)) && (filters.reason === "All" || item.reason === filters.reason) && (filters.status === "All" || item.status === filters.status) && (filters.method === "All" || item.method === filters.method) && (filters.location === "All locations" || item.location === filters.location) && (filters.condition === "All" || item.condition === filters.condition) && (!filters.review || item.review) && (!filters.minimum || item.amount >= Number(filters.minimum)) && (filters.days === "All" || Date.parse(item.requested) >= latest - Number(filters.days) * 86400000)).sort((a, b) => sort === "oldest" ? Date.parse(a.requested) - Date.parse(b.requested) : sort === "highest" ? b.amount - a.amount : sort === "lowest" ? a.amount - b.amount : Date.parse(b.requested) - Date.parse(a.requested));
}
export function returnMetrics(returns: SellerReturn[]) {
  const resolved = returns.filter((item) => item.resolved);
  const approved = returns.filter((item) => item.status === "Approved");
  return { review: returns.filter((item) => item.review), incoming: returns.filter((item) => item.status === "In Transit"), approved, pending: approved.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100, resolution: returns.length ? Math.round(resolved.length / returns.length * 100) : 0, days: resolved.length ? resolved.reduce((sum, item) => sum + (Date.parse(item.resolved) - Date.parse(item.requested)) / 86400000, 0) / resolved.length : 0 };
}
export function returnsCSV(returns: SellerReturn[]) {
  const cell = (value: string | number) => `"${String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`;
  return [["Return", "Order", "Customer", "Product", "Reason", "Requested", "Carrier", "Tracking", "Condition", "Refund Amount", "Currency", "Status", "Refund Method"], ...returns.map((item) => [item.id, item.orderId, item.customer, item.product, item.reason, item.requested, item.carrier, item.tracking, item.condition, item.amount, "EUR", item.review ? "Needs Review" : item.status, item.method])].map((row) => row.map(cell).join(",")).join("\r\n");
}
export const RETURNS_WORKSPACE_KEY = "sidra-returns-workspace-v1";
export type ReturnDraft = { condition: string; decision: string; amount: string; note: string };
export type ReturnView = { id: string; name: string; filters: ReturnFilters; tab: string };
export type ReturnsWorkspace = { drafts: Record<string, ReturnDraft>; views: ReturnView[] };
export function returnDraftIssues(draft: ReturnDraft, item: SellerReturn) {
  const issues: string[] = [];
  if (!["New", "Good", "Damaged"].includes(draft.condition)) issues.push("Select an item condition.");
  if (!["Review", "Approve Return", "Reject Return", "Refund"].includes(draft.decision)) issues.push("Select a review decision.");
  if (!/^\d+(\.\d{1,2})?$/.test(draft.amount) || !Number.isFinite(Number(draft.amount)) || Number(draft.amount) <= 0 || Math.round(Number(draft.amount) * 100) > Math.round(item.amount * 100)) issues.push("Enter a refund amount greater than zero and no higher than the requested amount.");
  if (!draft.note.trim()) issues.push("Add an inspection note.");
  return issues;
}
export function parseReturnsWorkspace(raw: string): ReturnsWorkspace {
  const empty: ReturnsWorkspace = { drafts: {}, views: [] };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return empty;
    if (data.drafts && typeof data.drafts === "object") for (const item of sampleReturns) {
      const draft = data.drafts[item.id];
      if (draft && [draft.condition, draft.decision, draft.amount, draft.note].every((value) => typeof value === "string")) empty.drafts[item.id] = { condition: draft.condition.slice(0, 30), decision: draft.decision.slice(0, 30), amount: draft.amount.slice(0, 20), note: draft.note.slice(0, 1000) };
    }
    if (Array.isArray(data.views)) empty.views = data.views.slice(0, 12).flatMap((view: ReturnView) => {
      if (!view || typeof view.id !== "string" || typeof view.name !== "string" || !view.name.trim() || !view.filters || !["All", ...returnStatuses].includes(view.tab)) return [];
      const filters = { ...defaultReturnFilters };
      for (const key of ["query", "reason", "status", "days", "method", "location", "condition", "minimum"] as const) if (typeof view.filters[key] === "string") filters[key] = view.filters[key].slice(0, 100);
      filters.review = view.filters.review === true;
      return [{ id: view.id.slice(0, 80), name: view.name.trim().slice(0, 40), filters, tab: view.tab }];
    });
    return empty;
  } catch { return empty; }
}
