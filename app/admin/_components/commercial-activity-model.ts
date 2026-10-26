export const commercialActivities = [
  { id: "gold", title: "Altın Takı Perakende Satış", requirement: "KTBS Required", icon: "gold" },
  { id: "silver", title: "Sadece Gümüş Perakende Satış", requirement: "KTBS Not Required", icon: "silver" },
  { id: "wholesale", title: "Toptan Satış / İmalat (Sadece)", requirement: "KTBS Not Required", icon: "wholesale" },
  { id: "mixed", title: "Karma / Diğer", requirement: "Manuel İnceleme", icon: "mixed" },
] as const;
export type CommercialActivity = typeof commercialActivities[number]["id"];
export const ACTIVITY_REQUEST_KEY = "sidra-commercial-activity-request-v1";
export type ActivityRequest = { from: CommercialActivity; to: CommercialActivity; reason: string; at: string };
export function activityById(id: string) { return commercialActivities.find((item) => item.id === id) || commercialActivities[0]; }
export function activityRequestIssues(request: ActivityRequest) {
  const issues: string[] = [];
  if (!commercialActivities.some((item) => item.id === request.from) || !commercialActivities.some((item) => item.id === request.to)) issues.push("Choose a valid activity.");
  if (request.from === request.to) issues.push("Choose an activity different from the current activity.");
  if (!request.reason.trim() || request.reason.length > 1000) issues.push("Add a reason up to 1000 characters.");
  return issues;
}
export function parseActivityRequest(raw: string): ActivityRequest | null {
  try { const data = JSON.parse(raw); if (!data || typeof data !== "object" || typeof data.from !== "string" || typeof data.to !== "string" || typeof data.reason !== "string" || typeof data.at !== "string" || !Number.isFinite(Date.parse(data.at))) return null; const request = { from: data.from, to: data.to, reason: data.reason.slice(0, 1000), at: data.at } as ActivityRequest; return activityRequestIssues(request).length ? null : request; } catch { return null; }
}
