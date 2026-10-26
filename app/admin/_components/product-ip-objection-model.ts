export type IpObjectionDraft = { reason: string; note: string; confirmed: boolean; savedAt: string };
export const ipEvidence = [
  { kind: "invoice", title: "Invoice / Originality Card", required: true },
  { kind: "insurance", title: "Authorization / Licence", required: true },
  { kind: "packing", title: "Supply-chain / Source Documents", required: true },
  { kind: "acceptance", title: "Other Evidence (optional)", required: false },
] as const;
export function ipObjectionKey(productId: string) { return `sidra-ip-objection-v1:${productId}`; }
export function parseIpObjection(raw: string): IpObjectionDraft {
  const empty = { reason: "", note: "", confirmed: false, savedAt: "" };
  try {
    const value = JSON.parse(raw);
    return { reason: typeof value.reason === "string" ? value.reason.slice(0, 2000) : "", note: typeof value.note === "string" ? value.note.slice(0, 1000) : "", confirmed: value.confirmed === true, savedAt: typeof value.savedAt === "string" && Number.isFinite(Date.parse(value.savedAt)) ? value.savedAt : "" };
  } catch { return empty; }
}
export function ipObjectionIssues(draft: IpObjectionDraft, files: { kind: string }[]) {
  const issues: string[] = [];
  if (!draft.reason.trim()) issues.push("Explain why you believe the product does not infringe the claimed right.");
  if (draft.reason.length > 2000 || draft.note.length > 1000) issues.push("Keep the reason within 2,000 characters and the note within 1,000 characters.");
  for (const category of ipEvidence) if (category.required && !files.some((file) => file.kind === category.kind)) issues.push(`Upload ${category.title.toLowerCase()}.`);
  if (!draft.confirmed) issues.push("Confirm that the information and documents are accurate.");
  return issues;
}
