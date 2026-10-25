export const DOCUMENTS_DRAFT_KEY = "sidra-jewellery-documents-v1";
export const PAYOUT_READY_KEY = "sidra-payout-details-ready-v1";

export const documentDefinitions = [
  { id: "business", title: "Jewellery / Trade Business Certificate", category: "Business Certificate", description: "Upload your trade license or business certificate for your jewellery business.", authorityLabel: "Issuing Authority", numberLabel: "Document Number", authorityPlaceholder: "e.g. İstanbul Ticaret Odası", numberPlaceholder: "e.g. TR1234567890", icon: "document", required: true },
  { id: "hallmark", title: "Hallmark / Assay Documents", category: "Hallmark / Assay", description: "Upload your hallmark registration or assay office certificate (if applicable).", authorityLabel: "Issuing Authority", numberLabel: "Document Number", authorityPlaceholder: "e.g. İstanbul Assay Office", numberPlaceholder: "e.g. TR-HA-2024-5678", icon: "diamond", required: true },
  { id: "gemstone", title: "Gemstone & Diamond Certificates", category: "Gemstone Certificate", description: "Provide sample certificates from recognized labs (GIA, IGI, HRD, etc.).", authorityLabel: "Issuing Authority", numberLabel: "Document Number", authorityPlaceholder: "e.g. GIA", numberPlaceholder: "e.g. GIA123456789", icon: "gem", required: true },
  { id: "supplier", title: "Supplier / Source Invoices", category: "Supplier Invoice", description: "Upload sample supplier invoices to verify your supply chain.", authorityLabel: "Supplier Name", numberLabel: "Invoice Number", authorityPlaceholder: "e.g. Demir Gold Ltd.", numberPlaceholder: "e.g. INV-2024-0098", icon: "truck", required: true },
  { id: "sourcing", title: "Responsible Sourcing Declaration", category: "Sourcing Declaration", description: "Confirm your compliance with responsible sourcing practices.", authorityLabel: "Document Name", numberLabel: "Document Number", authorityPlaceholder: "e.g. Responsible Sourcing Policy", numberPlaceholder: "e.g. RS-2024-001", icon: "leaf", required: false },
  { id: "industry", title: "RJC / Industry Certifications", category: "RJC Certification", description: "Upload certificates such as RJC (Responsible Jewellery Council) or other industry standards.", authorityLabel: "Issuing Authority", numberLabel: "Certificate Number", authorityPlaceholder: "e.g. Responsible Jewellery Council", numberPlaceholder: "Certificate number", icon: "shield", required: false },
  { id: "kimberley", title: "Kimberley Process Documentation", category: "Kimberley", description: "Required only if you handle rough diamonds. Upload Kimberley Process certificates.", authorityLabel: "Issuing Authority", numberLabel: "Certificate Number", authorityPlaceholder: "Certificate authority", numberPlaceholder: "Certificate number", icon: "diamond", required: false },
] as const;

export type DocumentId = (typeof documentDefinitions)[number]["id"];
export type DocumentMetadata = { authority: string; number: string; issued: string; expires: string };
export type DocumentDraft = {
  documents: Record<DocumentId, DocumentMetadata>;
  applicability: { hallmark: boolean; gemstone: boolean; kimberley: boolean };
};
export type DocumentStatus = "not-uploaded" | "not-applicable" | "action-required" | "pending";

export function emptyDocumentDraft(): DocumentDraft {
  return {
    documents: Object.fromEntries(documentDefinitions.map((item) => [item.id, { authority: "", number: "", issued: "", expires: "" }])) as Record<DocumentId, DocumentMetadata>,
    applicability: { hallmark: true, gemstone: true, kimberley: false },
  };
}

export function parseDocumentDraft(raw: string): DocumentDraft {
  const result = emptyDocumentDraft();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return result;
    const data = value as Record<string, unknown>;
    if (data.documents && typeof data.documents === "object" && !Array.isArray(data.documents)) {
      const documents = data.documents as Record<string, unknown>;
      for (const definition of documentDefinitions) {
        const fields = documents[definition.id];
        if (!fields || typeof fields !== "object" || Array.isArray(fields)) continue;
        for (const key of ["authority", "number", "issued", "expires"] as const) {
          const field = (fields as Record<string, unknown>)[key];
          if (typeof field === "string") result.documents[definition.id][key] = field;
        }
      }
    }
    if (data.applicability && typeof data.applicability === "object") {
      const flags = data.applicability as Record<string, unknown>;
      for (const id of ["hallmark", "gemstone", "kimberley"] as const) {
        if (typeof flags[id] === "boolean") result.applicability[id] = flags[id];
      }
    }
    return result;
  } catch {
    return result;
  }
}

export function isDocumentApplicable(id: DocumentId, draft: DocumentDraft): boolean {
  if (id === "hallmark" || id === "gemstone" || id === "kimberley") return draft.applicability[id];
  return true;
}

export function isDocumentRequired(id: DocumentId, draft: DocumentDraft): boolean {
  return isDocumentApplicable(id, draft) && (id === "kimberley" || documentDefinitions.some((item) => item.id === id && item.required));
}

export function localISODate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

export function documentIssues(metadata: DocumentMetadata, today: string): string[] {
  const issues: string[] = [];
  if (!metadata.authority.trim()) issues.push("Add the issuing authority or document name.");
  if (!metadata.number.trim()) issues.push("Add the document or invoice number.");
  if (!validDate(metadata.issued)) issues.push("Add a valid issue date.");
  else if (metadata.issued > today) issues.push("The issue date cannot be in the future.");
  if (metadata.expires) {
    if (!validDate(metadata.expires)) issues.push("Enter a valid expiry date.");
    else if (metadata.issued && metadata.expires < metadata.issued) issues.push("The expiry date must be on or after the issue date.");
    else if (metadata.expires < today) issues.push("This document has expired. Please replace it.");
  }
  return issues;
}

export function getDocumentStatus(id: DocumentId, draft: DocumentDraft, hasFile: boolean, today: string): DocumentStatus {
  if (!isDocumentApplicable(id, draft)) return "not-applicable";
  if (!hasFile) return "not-uploaded";
  return documentIssues(draft.documents[id], today).length ? "action-required" : "pending";
}

export function daysUntilExpiry(expiry: string, today: string): number | null {
  if (!validDate(expiry) || !validDate(today)) return null;
  return Math.round((Date.parse(`${expiry}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
}
