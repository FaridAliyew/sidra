export const SUPPORT_WORKSPACE_KEY = "sidra-support-workspace-v1";
export const supportCategories = ["Product & Listing", "Documents & Compliance", "Payouts & Payments", "Account & Settings", "Orders & Returns", "Shipping & Logistics"];
export type SupportCase = { id: string; title: string; category: string; priority: string; status: string; created: string; updated: string; message: string };
const caseTitles = ["Product approval delayed", "Invoice document verification", "Payout not received", "Store information update", "Return case guidance", "Shipping label issue"];
export const sampleSupportCases: SupportCase[] = Array.from({ length: 12 }, (_, index) => ({ id: `SC-2026-${["001248", "001235", "001201", "001176", "001162", "001145"][index] || String(1100 - index * 7).padStart(6, "0")}`, title: caseTitles[index % 6], category: supportCategories[index % 6], priority: (["High", "Medium", "High", "Low", "Medium", "Low"] as const)[index % 6], status: index === 1 ? "Waiting for You" : index < 3 ? "In Progress" : "Resolved", created: new Date(Date.UTC(2026, 9, 12 - index * 2, 14, 32)).toISOString(), updated: new Date(Date.UTC(2026, 9, 13 - index * 2, 11, 18)).toISOString(), message: "Please review my request and advise on the next steps." }));
export const officialNotices = [
  { id: "fees-nov", title: "New fee schedule update", effective: "01 Nov 2026", text: "Sample notice about a fee schedule update. The authoritative agreement and effective terms are supplied by the connected agreement service." },
  { id: "safety-oct", title: "Product safety guideline update", effective: "15 Oct 2026", text: "Sample notice about product safety guidelines. Review product compliance details and the authoritative policy when the service is connected." },
];
export const supportAgreementNotices = [
  { id: "agreement-23", title: "Intermediation agreement v2.3", effective: "01 Aug 2026" },
  { id: "fees-23", title: "Marketplace fee schedule v2.3", effective: "01 Aug 2026" },
];
export type SupportWorkspace = { cases: SupportCase[]; replies: Record<string, { reply: string; note: string }>; acknowledgements: string[]; closeRequests: string[] };
export function emptySupportWorkspace(): SupportWorkspace { return { cases: [], replies: {}, acknowledgements: [], closeRequests: [] }; }
export function supportCaseIssues(draft: { title: string; category: string; priority: string; message: string }) { return [!draft.title.trim() || draft.title.length > 120 ? "Enter a subject up to 120 characters." : "", !supportCategories.includes(draft.category) ? "Choose a category." : "", !["High", "Medium", "Low"].includes(draft.priority) ? "Choose a priority." : "", !draft.message.trim() || draft.message.length > 4000 ? "Write a message up to 4000 characters." : ""].filter(Boolean); }
export function parseSupportWorkspace(raw: string, serverCases: SupportCase[] = sampleSupportCases): SupportWorkspace {
  const result = emptySupportWorkspace();
  try { const data = JSON.parse(raw); if (!data || typeof data !== "object") return result;
    if (Array.isArray(data.cases)) result.cases = data.cases.slice(0, 50).flatMap((entry: SupportCase) => entry && [entry.id, entry.title, entry.category, entry.priority, entry.message, entry.created, entry.updated].every((value) => typeof value === "string") && entry.id.startsWith("DRAFT-") && !supportCaseIssues(entry).length && Number.isFinite(Date.parse(entry.created)) && Number.isFinite(Date.parse(entry.updated)) ? [{ ...entry, id: entry.id.slice(0, 80), status: "Draft" as const }] : []);
    const cases = [...serverCases, ...result.cases];
    if (data.replies && typeof data.replies === "object") for (const entry of cases) { const reply = data.replies[entry.id]; if (reply && typeof reply.reply === "string" && typeof reply.note === "string") result.replies[entry.id] = { reply: reply.reply.slice(0, 4000), note: reply.note.slice(0, 4000) }; }
    if (Array.isArray(data.acknowledgements)) result.acknowledgements = [...new Set<string>(data.acknowledgements.filter((id: unknown): id is string => typeof id === "string" && [...officialNotices, ...supportAgreementNotices].some((notice) => notice.id === id)))];
    if (Array.isArray(data.closeRequests)) result.closeRequests = [...new Set<string>(data.closeRequests.filter((id: unknown): id is string => typeof id === "string" && cases.some((entry) => entry.id === id)))];
    return result;
  } catch { return result; }
}
export function filterSupportCases(cases: SupportCase[], query: string, tab: string, category = "All", priority = "All") { return cases.filter((entry) => (!query.trim() || [entry.id, entry.title, entry.category].join(" ").toLowerCase().includes(query.trim().toLowerCase())) && (tab === "All" || tab === "Open" && !["Resolved", "Closed"].includes(entry.status) || tab === "Waiting for You" && entry.status === tab || tab === "Closed" && ["Resolved", "Closed"].includes(entry.status)) && (category === "All" || entry.category === category) && (priority === "All" || entry.priority === priority)); }
export function supportCounts(cases: SupportCase[]) { return { All: cases.length, Open: cases.filter((entry) => !["Resolved", "Closed"].includes(entry.status)).length, "Waiting for You": cases.filter((entry) => entry.status === "Waiting for You").length, Closed: cases.filter((entry) => ["Resolved", "Closed"].includes(entry.status)).length }; }
