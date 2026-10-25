import { phoneCountries, type BusinessData } from "./business-information-model";
import type { ProductBasicData } from "./product-basic-model";

export const COMPLIANCE_PREFIX = "sidra-product-compliance-v1:";
export const operatorRoles = [
  { id: "manufacturer", title: "Manufacturer", description: "I manufacture this product" },
  { id: "importer", title: "Importer", description: "I import this product" },
  { id: "other", title: "Other Responsible Operator", description: "Authorized representative or other responsible operator" },
] as const;
export const conformityMarkings = ["CE Marking", "Hallmark (Türkiye)", "Precious Metal Mark", "Nickel Release Test", "Other"];
export const evidenceTypes = ["Product certificate", "Safety / test report", "Conformity declaration", "Traceability document", "Other"];
export type ComplianceEvidence = { id: string; name: string; type: string; size: number; category: string };
export type ProductCompliance = {
  productId: string; savedAt: string;
  operatorApplicable: boolean; role: "manufacturer" | "importer" | "other";
  legalName: string; brand: string; country: string; taxNumber: string; email: string; phone: string; phoneCountry: string; address: string;
  traceApplicable: boolean; productCode: string; batch: string; origin: string; supplier: string; supplierReference: string; productionDate: string;
  safety: string; noWarnings: boolean; markings: string[];
  evidenceNotApplicable: boolean; evidenceReason: string; evidence: ComplianceEvidence[];
};

export function complianceKey(productId: string): string { return COMPLIANCE_PREFIX + productId; }

export function emptyCompliance(productId = ""): ProductCompliance {
  return { productId, savedAt: "", operatorApplicable: true, role: "manufacturer", legalName: "", brand: "", country: "TR", taxNumber: "", email: "", phone: "", phoneCountry: "TR", address: "", traceApplicable: true, productCode: "", batch: "", origin: "TR", supplier: "", supplierReference: "", productionDate: "", safety: "", noWarnings: false, markings: [], evidenceNotApplicable: false, evidenceReason: "", evidence: [] };
}

export function prefillCompliance(basic: ProductBasicData, business: BusinessData, sku = ""): ProductCompliance {
  return { ...emptyCompliance(basic.id), operatorApplicable: basic.type === "physical" || basic.type === "custom", traceApplicable: basic.type !== "digital", legalName: business.legalName, brand: business.tradeName, country: business.country, email: business.email, phone: business.phone, phoneCountry: business.country, address: business.address, productCode: sku };
}

export function parseCompliance(raw: string, productId: string, fallback = emptyCompliance(productId)): ProductCompliance {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fallback;
    const data = parsed as Record<string, unknown>;
    if (data.productId !== productId) return fallback;
    const result = { ...emptyCompliance(productId) };
    const limits = { legalName: 180, brand: 120, taxNumber: 30, email: 254, phone: 30, address: 500, productCode: 80, batch: 100, supplier: 180, supplierReference: 100, productionDate: 10, safety: 500, evidenceReason: 300 } as const;
    for (const key of Object.keys(limits) as (keyof typeof limits)[]) if (typeof data[key] === "string") result[key] = data[key].slice(0, limits[key]);
    for (const key of ["country", "phoneCountry", "origin"] as const) if (phoneCountries.some((country) => country.code === data[key])) result[key] = data[key] as string;
    for (const key of ["operatorApplicable", "traceApplicable", "noWarnings", "evidenceNotApplicable"] as const) if (typeof data[key] === "boolean") result[key] = data[key];
    if (operatorRoles.some((role) => role.id === data.role)) result.role = data.role as ProductCompliance["role"];
    if (typeof data.savedAt === "string" && Number.isFinite(Date.parse(data.savedAt))) result.savedAt = data.savedAt;
    if (Array.isArray(data.markings)) result.markings = [...new Set(data.markings.filter((value): value is string => typeof value === "string" && conformityMarkings.includes(value)))];
    if (Array.isArray(data.evidence)) {
      const ids = new Set<string>();
      result.evidence = data.evidence.slice(0, 5).flatMap((item): ComplianceEvidence[] => {
        if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id || ids.has(item.id) || typeof item.name !== "string" || !item.name || !["application/pdf", "image/jpeg", "image/png"].includes(item.type) || typeof item.size !== "number" || item.size <= 0 || item.size > 10 * 1024 * 1024) return [];
        ids.add(item.id);
        return [{ id: item.id.slice(0, 100), name: item.name.slice(0, 255), type: item.type, size: item.size, category: evidenceTypes.includes(item.category) ? item.category : "Other" }];
      });
    }
    return result;
  } catch { return fallback; }
}

export function operatorIssues(data: ProductCompliance): string[] {
  if (!data.operatorApplicable) return [];
  const issues: string[] = [];
  if (!operatorRoles.some((role) => role.id === data.role)) issues.push("Choose the operator’s role in the supply chain.");
  if (!data.legalName.trim()) issues.push("Enter the operator’s registered trade name.");
  if (!phoneCountries.some((country) => country.code === data.country)) issues.push("Choose the operator’s country.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) issues.push("Enter a valid operator contact email.");
  const length = phoneCountries.find((country) => country.code === data.phoneCountry)?.length;
  if (!length || !new RegExp(`^[0-9]{${length}}$`).test(data.phone.replace(/\s/g, ""))) issues.push("Enter the operator’s contact phone number without the country code.");
  if (!data.address.trim()) issues.push("Enter the operator’s registered address.");
  return issues;
}

export function traceIssues(data: ProductCompliance, today: string): string[] {
  if (!data.traceApplicable) return [];
  const issues: string[] = [];
  if (!data.productCode.trim()) issues.push("Enter a model or product code.");
  if (!phoneCountries.some((country) => country.code === data.origin)) issues.push("Choose the country of origin.");
  if (data.productionDate) {
    const value = Date.parse(`${data.productionDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.productionDate) || !Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== data.productionDate || data.productionDate > today) issues.push("Enter a valid production date that is not in the future.");
  }
  return issues;
}

export function safetyIssues(data: ProductCompliance): string[] {
  return !data.noWarnings && !data.safety.trim() ? ["Add safety information or confirm there are no specific warnings to provide."] : [];
}

export function evidenceIssues(data: ProductCompliance, selectedIds: string[]): string[] {
  if (data.evidenceNotApplicable) {
    if (data.markings.length) return ["Provide supporting evidence for the selected conformity markings."];
    return data.evidenceReason.trim() ? [] : ["Explain why compliance evidence is not applicable."];
  }
  if (!data.evidence.length) return ["Select at least one supporting compliance document."];
  if (data.evidence.some((file) => !selectedIds.includes(file.id))) return ["Reselect saved evidence files before submitting for review."];
  return [];
}

export function complianceReadiness(data: ProductCompliance, selectedIds: string[], today: string) {
  const sections = [
    { id: "operator", title: "Economic operator information", ready: !operatorIssues(data).length, optional: !data.operatorApplicable },
    { id: "trace", title: "Product traceability", ready: !traceIssues(data, today).length, optional: !data.traceApplicable },
    { id: "safety", title: "Safety information & warnings", ready: !safetyIssues(data).length, optional: false },
    { id: "evidence", title: "Compliance evidence", ready: !evidenceIssues(data, selectedIds).length, optional: data.evidenceNotApplicable },
  ];
  return { sections, readyCount: sections.filter((section) => section.ready).length, coreIssues: [...operatorIssues(data), ...traceIssues(data, today), ...safetyIssues(data)], issues: [...operatorIssues(data), ...traceIssues(data, today), ...safetyIssues(data), ...evidenceIssues(data, selectedIds)] };
}
