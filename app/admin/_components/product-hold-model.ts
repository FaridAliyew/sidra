import { validateIdFile } from "./identity-verification-model";

export const evidenceCategories = ["Economic operator", "Traceability", "Safety / warnings", "Other"] as const;
export type EvidenceCategory = (typeof evidenceCategories)[number];
export type HoldEvidence = { id: string; name: string; type: string; size: number; category: EvidenceCategory; addedAt: string; blob: Blob };
export type HoldAuditEntry = { at: string; action: "file-added" | "file-removed" | "draft-saved" | "submission-prepared"; detail: string };
export type HoldDraft = { productId: string; legalName: string; role: string; email: string; address: string; productCode: string; batch: string; source: string; safety: string; markings: string; note: string; declaration: boolean; savedAt: string; files: HoldEvidence[]; audit: HoldAuditEntry[] };
export const holdRoles = ["Manufacturer", "Importer", "Authorized representative"];
export const maxHoldFiles = 10;

export function emptyHoldDraft(productId: string): HoldDraft {
  return { productId, legalName: "", role: "Manufacturer", email: "", address: "", productCode: "", batch: "", source: "", safety: "", markings: "", note: "", declaration: false, savedAt: "", files: [], audit: [] };
}

export function holdReadiness(data: HoldDraft) {
  const files = data.files.filter((file) => file.blob instanceof Blob && file.blob.type === file.type && file.blob.size === file.size && !validateIdFile(file));
  const operatorIssues = [
    ...(!data.legalName.trim() ? ["Enter the economic operator’s legal name."] : []),
    ...(!holdRoles.includes(data.role) ? ["Choose the economic operator’s role."] : []),
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? ["Enter a valid operator contact email."] : []),
    ...(!data.address.trim() ? ["Enter the operator’s address."] : []),
    ...(!files.some((file) => file.category === "Economic operator") ? ["Attach economic-operator evidence."] : []),
  ];
  const traceIssues = [
    ...(!data.productCode.trim() ? ["Enter the model or product code."] : []),
    ...(!data.batch.trim() ? ["Enter a batch or serial number."] : []),
    ...(!data.source.trim() ? ["Provide the supplier or sourcing information."] : []),
    ...(!files.some((file) => file.category === "Traceability") ? ["Attach a traceability document."] : []),
  ];
  const safetyIssues = data.safety.trim() ? [] : ["Provide applicable safety information or explain why no specific warnings apply."];
  const evidenceIssues = [
    ...(!files.length ? ["Upload supporting compliance evidence."] : []),
    ...(files.length !== data.files.length ? ["Reselect any missing or invalid evidence files."] : []),
    ...(!data.declaration ? ["Confirm that the information and evidence relate to this product."] : []),
  ];
  const sections = [
    { id: "operator", title: "Upload economic-operator evidence", description: "Provide manufacturer, importer or authorized representative information and documents.", issues: operatorIssues },
    { id: "trace", title: "Confirm traceability / batch information", description: "Provide batch or serial numbers and sourcing documents, such as an invoice or certificate.", issues: traceIssues },
    { id: "safety", title: "Provide product safety / warning information", description: "Add applicable warnings, conformity markings and product safety information.", issues: safetyIssues },
    { id: "submit", title: "Submit all compliance evidence", description: "Review your documents and confirm the information before preparing your submission.", issues: [...operatorIssues, ...traceIssues, ...safetyIssues, ...evidenceIssues] },
  ];
  return { sections, readyCount: sections.filter((section) => !section.issues.length).length, issues: [...operatorIssues, ...traceIssues, ...safetyIssues, ...evidenceIssues], ready: !operatorIssues.length && !traceIssues.length && !safetyIssues.length && !evidenceIssues.length };
}

export function appendHoldAudit(data: HoldDraft, action: HoldAuditEntry["action"], detail: string, at = new Date().toISOString()): HoldDraft {
  return { ...data, audit: [...data.audit, { at, action, detail: detail.slice(0, 200) }].slice(-50) };
}

export function parseHoldDraft(value: unknown, productId: string, fallback = emptyHoldDraft(productId)): HoldDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fallback;
  const saved = value as Record<string, unknown>;
  if (saved.productId !== productId) return fallback;
  const data = { ...emptyHoldDraft(productId) };
  const limits = { legalName: 180, email: 254, address: 500, productCode: 80, batch: 100, source: 500, safety: 1000, markings: 200, note: 500 } as const;
  for (const field of Object.keys(limits) as (keyof typeof limits)[]) if (typeof saved[field] === "string") data[field] = saved[field].slice(0, limits[field]);
  if (typeof saved.role === "string" && holdRoles.includes(saved.role)) data.role = saved.role;
  if (typeof saved.declaration === "boolean") data.declaration = saved.declaration;
  if (typeof saved.savedAt === "string" && Number.isFinite(Date.parse(saved.savedAt))) data.savedAt = saved.savedAt;
  const ids = new Set<string>();
  if (Array.isArray(saved.files)) data.files = saved.files.slice(0, maxHoldFiles).flatMap((file): HoldEvidence[] => {
    if (!file || typeof file !== "object" || typeof file.id !== "string" || !file.id || file.id.length > 100 || ids.has(file.id) || typeof file.name !== "string" || !file.name || file.name.length > 255 || typeof file.type !== "string" || typeof file.size !== "number" || !(file.blob instanceof Blob) || file.blob.type !== file.type || file.blob.size !== file.size || validateIdFile(file) || !evidenceCategories.includes(file.category) || typeof file.addedAt !== "string" || !Number.isFinite(Date.parse(file.addedAt))) return [];
    ids.add(file.id);
    return [{ id: file.id, name: file.name, type: file.type, size: file.size, category: file.category, addedAt: file.addedAt, blob: file.blob }];
  });
  if (Array.isArray(saved.audit)) data.audit = saved.audit.slice(-50).flatMap((entry): HoldAuditEntry[] => entry && typeof entry === "object" && typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at)) && ["file-added", "file-removed", "draft-saved", "submission-prepared"].includes(entry.action) && typeof entry.detail === "string" ? [{ at: entry.at, action: entry.action, detail: entry.detail.slice(0, 200) }] : []);
  return data;
}

function openHoldDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("sidra-product-corrective-actions-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts", { keyPath: "productId" });
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other seller tabs and retry."));
  });
}

export async function loadHoldDraft(productId: string, fallback = emptyHoldDraft(productId)): Promise<HoldDraft> {
  const db = await openHoldDatabase();
  try {
    const saved = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction("drafts", "readonly").objectStore("drafts").get(productId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return parseHoldDraft(saved, productId, fallback);
  } finally { db.close(); }
}

export async function saveHoldDraft(data: HoldDraft): Promise<void> {
  const db = await openHoldDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Draft saving was cancelled."));
      tx.objectStore("drafts").put(data);
    });
  } finally { db.close(); }
}
