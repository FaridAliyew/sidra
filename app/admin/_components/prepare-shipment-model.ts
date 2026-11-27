import type { DetailOrderInput } from "./order-detail-model";
import { orderBreakdown } from "./order-detail-model";

export const shipmentKey = (id: string) => `sidra-shipment-draft-v1:${id}`;
export const packingChecks = ["Items match order and are correctly packed", "Protective materials used (bubble wrap, jewellery box)", "Tamper-evident seal applied", "Package is securely closed", "No extra items in the package"];
export const shipmentCarriers = [
  { id: "ptt", name: "PTT", service: "High-Value Service", days: "1–2 business days", quote: 260 },
  { id: "yurtici", name: "Yurtiçi Kargo", service: "Insured Shipment", days: "1–2 business days", quote: 280 },
  { id: "mng", name: "MNG Kargo", service: "Valuable Cargo", days: "1–3 business days", quote: 300 },
  { id: "aras", name: "Aras Kargo", service: "Insured Shipment", days: "1–3 business days", quote: 300 },
] as const;
export type ShipmentDraft = { quantities: Record<string, string>; packageType: string; weight: string; length: string; width: string; height: string; declared: string; declaredCurrency?: string; seal: string; checks: boolean[]; carrier: string; coverage: boolean; pickup: string; tracking: string };
export type ShipmentFile = { id: string; kind: "photo" | "invoice" | "packing" | "insurance" | "acceptance"; name: string; type: string; size: number; blob: Blob };
export function emptyShipment(order: DetailOrderInput): ShipmentDraft {
  return { quantities: Object.fromEntries(orderBreakdown(order).lines.map((line) => [line.sku, String(line.quantity)])), packageType: "Tamper-evident box", weight: "0.35", length: "20", width: "15", height: "10", declared: Number.isFinite(order.total) && !("currency" in order) ? String(order.total) : "", seal: "", checks: packingChecks.map(() => false), carrier: "ptt", coverage: false, pickup: "", tracking: "" };
}
export function parseShipment(raw: string, order: DetailOrderInput): ShipmentDraft {
  const initial = emptyShipment(order);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return initial;
    for (const key of ["packageType", "weight", "length", "width", "height", "declared", "seal", "carrier", "pickup", "tracking"] as const) if (typeof data[key] === "string") initial[key] = data[key].slice(0, 100);
    // Drafts written by the original form used an explicit EUR label. Preserve that unit, never convert it.
    if ("currency" in order) initial.declaredCurrency = typeof data.declaredCurrency === "string" ? data.declaredCurrency.slice(0, 20) : "EUR";
    if (typeof data.coverage === "boolean") initial.coverage = data.coverage;
    if (Array.isArray(data.checks)) initial.checks = packingChecks.map((_, index) => data.checks[index] === true);
    if (data.quantities && typeof data.quantities === "object") for (const sku of Object.keys(initial.quantities)) if (typeof data.quantities[sku] === "string") initial.quantities[sku] = data.quantities[sku].slice(0, 5);
    return initial;
  } catch { return initial; }
}
function positive(value: string, limit: number) { return /^\d+(?:\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= limit; }
export function shipmentReadiness(order: DetailOrderInput, draft: ShipmentDraft, files: ShipmentFile[], serviceDeclaredCurrency?: string) {
  const lines = orderBreakdown(order).lines;
  const picked = lines.every((line) => /^\d+$/.test(draft.quantities[line.sku] || "") && Number(draft.quantities[line.sku]) === line.quantity);
  const packageReady = ["Tamper-evident box", "Secure premium box", "Insured parcel"].includes(draft.packageType) && positive(draft.weight, 100) && [draft.length, draft.width, draft.height].every((v) => positive(v, 300)) && Boolean(draft.seal.trim()) && draft.checks.length === packingChecks.length && draft.checks.every(Boolean) && files.some((file) => file.kind === "photo");
  const parsedPickup = new Date(draft.pickup);
  const parts = draft.pickup.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  const pickup = Boolean(parts && Number.isFinite(parsedPickup.getTime()) && parsedPickup.getFullYear() === Number(parts[1]) && parsedPickup.getMonth() + 1 === Number(parts[2]) && parsedPickup.getDate() === Number(parts[3]) && parsedPickup.getHours() === Number(parts[4]) && parsedPickup.getMinutes() === Number(parts[5]) && parsedPickup.getTime() <= Date.now() && parsedPickup.getTime() >= Date.parse(order.date));
  const criteria = [
    { label: "Items picked & quantities confirmed", complete: picked, step: 1 },
    { label: "Package prepared & sealed", complete: packageReady, step: 2 },
    { label: "Declared value set", complete: positive(draft.declared, 10000000) && ("currency" in order ? Boolean(serviceDeclaredCurrency && draft.declaredCurrency === serviceDeclaredCurrency) : Number(draft.declared) >= order.total), step: 2 },
    { label: "Coverage confirmed", complete: shipmentCarriers.some((carrier) => carrier.id === draft.carrier) && draft.coverage, step: 3 },
    { label: "Invoice uploaded", complete: files.some((file) => file.kind === "invoice"), step: 4 },
    { label: "Carrier acceptance proof", complete: files.some((file) => file.kind === "acceptance") && pickup, step: 5 },
    { label: "Tracking number provided", complete: /^[a-zA-Z0-9][a-zA-Z0-9 .\-/]{3,99}$/.test(draft.tracking.trim()), step: 5 },
  ];
  return { criteria, count: criteria.filter((item) => item.complete).length, ready: criteria.every((item) => item.complete) && order.payment === "Paid" && ["Unfulfilled", "Processing"].includes(order.stage) };
}
export function shipmentFileIssue(file: Pick<File, "name" | "size" | "type">, kind: ShipmentFile["kind"]) {
  const image = /\.(jpe?g|png|webp)$/i.test(file.name) && ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  const pdf = /\.pdf$/i.test(file.name) && file.type === "application/pdf";
  if (!(image || kind !== "photo" && pdf)) return kind === "photo" ? "Choose a JPG, PNG or WEBP photo." : "Choose a PDF, JPG, PNG or WEBP file.";
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > 10 * 1024 * 1024) return "Files must be non-empty and no larger than 10 MB.";
  return "";
}
const databaseName = "sidra-shipment-evidence-v1";
function openDatabase(): Promise<IDBDatabase> { return new Promise((resolve, reject) => { const request = indexedDB.open(databaseName, 1); request.onupgradeneeded = () => { request.result.createObjectStore("orders"); }; request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); request.onblocked = () => reject(new Error("Shipment storage is blocked.")); }); }
export async function loadShipmentFiles(orderId: string): Promise<ShipmentFile[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => { const transaction = db.transaction("orders", "readonly"); const request = transaction.objectStore("orders").get(orderId); transaction.oncomplete = () => { db.close(); resolve(Array.isArray(request.result) ? request.result.filter((file: ShipmentFile) => file && file.blob instanceof Blob && typeof file.id === "string" && ["photo", "invoice", "packing", "insurance", "acceptance"].includes(file.kind) && !shipmentFileIssue(file, file.kind)).slice(0, 12) : []); }; transaction.onerror = () => { db.close(); reject(transaction.error); }; });
}
export async function saveShipmentFiles(orderId: string, files: ShipmentFile[]) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => { const transaction = db.transaction("orders", "readwrite"); transaction.objectStore("orders").put(files, orderId); transaction.oncomplete = () => { db.close(); resolve(); }; transaction.onerror = () => { db.close(); reject(transaction.error); }; transaction.onabort = () => { db.close(); reject(transaction.error); }; });
}
