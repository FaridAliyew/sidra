import { isObject } from "@/lib/seller-workspace/validation";
import type { SupportCase } from "./support-notices-model";

const text = (value: unknown) => typeof value === "string" ? value : "";
export function supportCasesFromApi(value: unknown): SupportCase[] {
  return (Array.isArray(value) ? value : []).filter(isObject).filter(row => Number.isSafeInteger(row.caseId) && Number(row.caseId) > 0).map(row => ({
    id: String(row.caseId), title: text(row.subject),
    category: row.channel === "APPLICATION" ? "Application" : row.channel === "APPEAL" ? "Appeal" : row.channel === "SUPPORT_CASE" ? "Support Case" : text(row.channel),
    priority: "—", status: row.status === "CLOSED" ? "Closed" : row.status === "AWAITING_SELLER" || row.status === "ACK_REQUIRED" ? "Waiting for You" : row.status === "ACKNOWLEDGED" ? "Acknowledged" : "In Progress",
    created: text(row.createdAt), updated: text(row.updatedAt), message: "",
  }));
}
export function supportNoticesFromApi(value: unknown) {
  return (Array.isArray(value) ? value : []).filter(isObject).filter(row => Number.isSafeInteger(row.id) && Number(row.id) > 0 && Number.isSafeInteger(row.caseId) && Number(row.caseId) > 0).map(row => ({
    id: String(row.id), caseId: String(row.caseId), title: text(row.title), text: text(row.body),
    effective: text(row.deliveredAt) || text(row.createdAt), agreement: row.noticeType === "AGREEMENT", acknowledged: Boolean(row.acknowledgedAt),
  }));
}
