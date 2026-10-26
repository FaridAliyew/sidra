import { parseBusinessDraft } from "./business-information-model";

export const SECURITY_DRAFT_KEY = "sidra-settings-security-v1";
export const sampleSessions = [
  { id: "current", device: "MacBook Pro", browser: "Chrome 129 · macOS", location: "İstanbul, Türkiye", at: "14 Oct 2026, 14:32", current: true },
  { id: "phone", device: "iPhone 15 Pro", browser: "Safari · iOS", location: "İstanbul, Türkiye", at: "14 Oct 2026, 12:11", current: false },
  { id: "windows", device: "Windows PC", browser: "Edge 128 · Windows", location: "Baku, Azerbaijan", at: "13 Oct 2026, 18:20", current: false },
];
export const agreementNotices = [
  { id: "fee-aug", date: "01 Aug 2026", type: "Fee Update", description: "Commission structure update", version: "v2.3" },
  { id: "policy-jun", date: "15 Jun 2026", type: "Policy Update", description: "Prohibited items policy", version: "v2.2" },
  { id: "terms-mar", date: "10 Mar 2026", type: "Commercial Terms", description: "Seller agreement v2.3", version: "v2.3" },
  { id: "policy-jan", date: "05 Jan 2026", type: "Policy Update", description: "Product compliance requirements", version: "v2.1" },
];
export type SecurityDraft = { owner: { name: string; email: string; phone: string }; alerts: boolean; revocations: string[]; acknowledgements: string[]; support: string; appeal: string; savedAt: string };
export function emptySecurityDraft(businessRaw = ""): SecurityDraft {
  const business = parseBusinessDraft(businessRaw);
  return { owner: { name: business.representative || "Aylin Demir", email: business.email || "aylin@lumeajewellery.com", phone: business.phone || "+90 532 123 45 67" }, alerts: true, revocations: [], acknowledgements: [], support: "", appeal: "", savedAt: "" };
}
export function parseSecurityDraft(raw: string, businessRaw = ""): SecurityDraft {
  const draft = emptySecurityDraft(businessRaw);
  try { const data = JSON.parse(raw); if (!data || typeof data !== "object") return draft;
    if (data.owner && typeof data.owner === "object") for (const key of ["name", "email", "phone"] as const) if (typeof data.owner[key] === "string") draft.owner[key] = data.owner[key].slice(0, key === "phone" ? 30 : 120);
    if (typeof data.alerts === "boolean") draft.alerts = data.alerts;
    if (Array.isArray(data.revocations)) draft.revocations = [...new Set<string>(data.revocations.filter((id: unknown): id is string => typeof id === "string" && sampleSessions.some((item) => item.id === id && !item.current)))];
    if (Array.isArray(data.acknowledgements)) draft.acknowledgements = [...new Set<string>(data.acknowledgements.filter((id: unknown): id is string => typeof id === "string" && agreementNotices.some((item) => item.id === id)))];
    for (const key of ["support", "appeal"] as const) if (typeof data[key] === "string") draft[key] = data[key].slice(0, 1000);
    if (typeof data.savedAt === "string" && Number.isFinite(Date.parse(data.savedAt))) draft.savedAt = data.savedAt;
    return draft;
  } catch { return draft; }
}
export function ownerIssues(owner: SecurityDraft["owner"]) { return [!owner.name.trim() ? "Enter the representative name." : "", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner.email) ? "Enter a valid business email." : "", !/^\+?[\d ()-]{7,30}$/.test(owner.phone) ? "Enter a valid phone number." : ""].filter(Boolean); }
export function passwordIssues(current: string, password: string, confirm: string) { return [!current ? "Enter your current password." : "", password.length < 8 || password.length > 128 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[\d\W]/.test(password) ? "Use 8–128 characters with uppercase, lowercase, and a number or symbol." : "", password !== confirm ? "The new passwords do not match." : "", password && password === current ? "Choose a password different from the current password." : ""].filter(Boolean); }
export function sampleAgreementText() { return "SIDRA — SAMPLE SELLER AGREEMENT SUMMARY\nVersion: v2.3 (design sample)\nMarketplace commission: 8% (sample, excluding VAT)\nPayment processing fee: 1.8% (sample)\nShipping: varies by carrier\nOptional services: featured placement\n\nThis is a demonstration document, not a signed seller agreement. No acceptance, fee change or legal commitment is created by downloading it."; }
