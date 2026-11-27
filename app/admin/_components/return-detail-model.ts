import {isApiDetailReturn,type ApiDetailReturn} from "./return-detail-api-adapter";
import type { SellerReturn } from "./seller-returns-model";

export type ReturnDetailInput=SellerReturn|ApiDetailReturn;
export const returnDetailKey = (id: string) => `sidra-return-inspection-v1:${id}`;
export const inspectionFields = [
  { key: "condition", label: "Item condition", options: ["Not checked", "New", "Good", "Damaged"] },
  { key: "stone", label: "Stone verification", options: ["Not checked", "Pass", "Fail", "Not applicable"] },
  { key: "metal", label: "Metal verification", options: ["Not checked", "Pass", "Fail"] },
  { key: "certificate", label: "Certificate check", options: ["Not checked", "Pass", "Fail", "Not applicable"] },
  { key: "packaging", label: "Packaging condition", options: ["Not checked", "Good", "Damaged"] },
  { key: "tamper", label: "Tamper evidence", options: ["Not checked", "None", "Detected"] },
] as const;
export const returnResolutions = ["Restock Item", "Exchange Item", "Repair Item", "Reject Return"];
export type ReturnInspection = { checks: Record<string, string>; notes: string; resolution: string; location: string; internalNote: string; amount: string; shipping: boolean; deductFee: boolean; fee: string; issueNow: boolean; history: { id: string; at: string; title: string }[] };
export function emptyReturnInspection(item: ReturnDetailInput): ReturnInspection { return { checks: Object.fromEntries(inspectionFields.map((field) => [field.key, "Not checked"])), notes: "", resolution: "Restock Item", location: isApiDetailReturn(item)?"Main Warehouse":item.location, internalNote: "", amount: isApiDetailReturn(item)?"":String(item.amount), shipping: false, deductFee: false, fee: "0", issueNow: true, history: [] }; }
export function parseReturnInspection(raw: string, item: ReturnDetailInput): ReturnInspection {
  const initial = emptyReturnInspection(item);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return initial;
    for (const key of ["notes", "resolution", "location", "internalNote", "amount", "fee"] as const) if (typeof data[key] === "string") initial[key] = data[key].slice(0, key === "notes" ? 1000 : key === "internalNote" ? 500 : 100);
    for (const key of ["shipping", "deductFee", "issueNow"] as const) if (typeof data[key] === "boolean") initial[key] = data[key];
    for (const field of inspectionFields) if (data.checks && (field.options as readonly string[]).includes(data.checks[field.key])) initial.checks[field.key] = data.checks[field.key];
    if (Array.isArray(data.history)) initial.history = data.history.slice(0, 30).flatMap((entry: { id: string; at: string; title: string }) => entry && [entry.id, entry.at, entry.title].every((v) => typeof v === "string") && Number.isFinite(Date.parse(entry.at)) ? [{ id: entry.id.slice(0, 80), at: entry.at, title: entry.title.slice(0, 100) }] : []);
    return initial;
  } catch { return initial; }
}
function cents(value: string) { return /^\d+(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) ? Math.round(Number(value) * 100) : NaN; }
export function inspectionSummary(draft: ReturnInspection, item: ReturnDetailInput) {
  const checked = (key: string) => { const field = inspectionFields.find((entry) => entry.key === key); return Boolean(field && draft.checks[key] !== "Not checked" && (field.options as readonly string[]).includes(draft.checks[key])); };
  const groups = [checked("condition"), checked("stone"), checked("metal"), checked("certificate"), checked("packaging") && checked("tamper")];
  const amount = cents(draft.amount);
  const shipping = draft.shipping ? 2000 : 0;
  const fee = draft.deductFee ? cents(draft.fee) : 0;
  const total = amount + shipping - fee;
  const issues: string[] = [];
  if (!groups.every(Boolean)) issues.push("Complete every inspection check.");
  if (!draft.notes.trim()) issues.push("Add inspection notes.");
  if (!returnResolutions.includes(draft.resolution)) issues.push("Choose a resolution.");
  if (!["Main Warehouse", "Istanbul Store"].includes(draft.location)) issues.push("Choose a valid restock location.");
  if (draft.resolution === "Restock Item" && (draft.checks.condition === "Damaged" || draft.checks.packaging === "Damaged" || draft.checks.tamper === "Detected" || [draft.checks.stone, draft.checks.metal, draft.checks.certificate].includes("Fail"))) issues.push("Resolve failed checks or choose another resolution before restocking.");
  if (draft.issueNow && (!Number.isFinite(total) || amount <= 0 || !Number.isFinite(fee) || fee < 0 || total <= 0 || total > Math.round(item.amount * 100))) issues.push("Refund total must be greater than zero and no higher than the claim amount.");
  if (draft.resolution === "Reject Return" && draft.issueNow) issues.push("Turn off the refund when rejecting this return.");
  if (["Refunded", "Rejected"].includes(item.status)) issues.push("This sample return is already closed.");
  return { groups, count: groups.filter(Boolean).length, amount, shipping, fee, total, issues };
}
