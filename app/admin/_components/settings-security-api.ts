import { parseBusinessDraft } from "./business-information-model";
import { emptySecurityDraft, parseSecurityDraft, type SecurityDraft } from "./settings-security-model";

export type SecurityProfileData = { displayName?: string; contactEmail?: string; supportPhone?: string; about?: string };
export type SecurityLegalData = Record<string, unknown> & { legalName?: string; tradeName?: string; registeredAddress?: string; representativeName?: string };
export type SecurityRecord = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value : "";
export const securityObject = (value: unknown): SecurityRecord => value && typeof value === "object" && !Array.isArray(value) ? value as SecurityRecord : {};
function parse(raw: string) { try { return securityObject(JSON.parse(raw)); } catch { return {}; } }
export function securityList(value: unknown): SecurityRecord[] { return Array.isArray(value) ? value.map(securityObject) : []; }
function date(value: unknown) { return typeof value === "string" && value && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Baku" }).format(new Date(value)) : "Unavailable"; }

export function settingsInitial(raw: string, profile: SecurityProfileData | null, legal: SecurityLegalData | null, noticeIds: string[]) {
  const saved = parse(raw), draftRaw = text(saved.draft), businessRaw = text(saved.business);
  const local = parse(draftRaw), localOwner = securityObject(local.owner), localBusiness = parse(businessRaw);
  const draft = parseSecurityDraft(draftRaw, businessRaw), baseline = emptySecurityDraft(businessRaw);
  const remoteOwner = { name: text(legal?.representativeName), email: text(profile?.contactEmail), phone: text(profile?.supportPhone) };
  draft.owner = {
    name: typeof localOwner.name === "string" ? draft.owner.name : text(localBusiness.representative) || remoteOwner.name,
    email: typeof localOwner.email === "string" ? draft.owner.email : text(localBusiness.email) || remoteOwner.email,
    phone: typeof localOwner.phone === "string" ? draft.owner.phone : text(localBusiness.phone) || remoteOwner.phone,
  };
  if (Array.isArray(local.acknowledgements)) draft.acknowledgements = [...new Set([...draft.acknowledgements, ...local.acknowledgements.filter((id): id is string => typeof id === "string" && noticeIds.includes(id))])];
  const business = parseBusinessDraft(businessRaw);
  if (!text(localBusiness.legalName)) business.legalName = text(legal?.legalName);
  return { draft, baseline, ownerBaseline: remoteOwner, business, hasBusiness: Boolean(Object.keys(localBusiness).length) };
}
export function ownerVerification(value: string, legal: SecurityLegalData | null, field: "email" | "phone") {
  const verified = field === "email" ? legal?.emailVerified : legal?.phoneVerified;
  const matched = field === "email" ? legal?.verifiedEmail : legal?.verifiedPhone;
  return verified === true && value && value === matched ? "Verified" : verified === false ? "Not verified" : "Unavailable";
}
export function settingsAgreement(value: SecurityRecord | null) {
  const current = securityObject(value?.currentPublished), accepted = securityObject(value?.accepted);
  const fee = securityList(current.feeSchedules);
  const rate = (key: string) => fee.length === 1 && typeof fee[0][key] === "number" && Number.isFinite(fee[0][key]) ? String(fee[0][key]) : "Unavailable";
  const acceptedVersion = text(accepted.versionCode);
  return { current: text(current.versionCode) || "Unavailable", accepted: acceptedVersion ? acceptedVersion + (date(accepted.acceptedAt) !== "Unavailable" ? " · " + date(accepted.acceptedAt) : "") : "Unavailable", commission: rate("commissionRate"), payment: rate("paymentFeeRate") };
}
export function settingsNotices(value: unknown, agreement: SecurityRecord | null) {
  const current = securityObject(agreement?.currentPublished), accepted = securityObject(agreement?.accepted), acceptedVersion = securityObject(accepted.version);
  return securityList(value).filter((item) => typeof item.id === "number" && Number.isSafeInteger(item.id)).map((item) => ({
    id: "notice-" + item.id, date: date(item.deliveredAt) !== "Unavailable" ? date(item.deliveredAt) : date(item.createdAt),
    type: text(item.noticeType) || "Unavailable", description: text(item.title) || "Unavailable", body: text(item.body),
    version: item.relatedAgreementVersionId === current.id && typeof current.id === "number" ? text(current.versionCode) : item.relatedAgreementVersionId === acceptedVersion.id && typeof acceptedVersion.id === "number" ? text(acceptedVersion.versionCode) : "Unavailable",
    status: date(item.acknowledgedAt) !== "Unavailable" ? "Acknowledged" : item.acknowledgementRequired === true ? "Acknowledgement required" : date(item.deliveredAt) !== "Unavailable" ? "Delivered" : "Unavailable",
  }));
}
export function ownerUpdates(owner: SecurityDraft["owner"], legal: SecurityLegalData | null, profile: SecurityProfileData | null) {
  if (!legal || !["legalName", "tradeName", "registeredAddress"].every((key) => typeof legal[key] === "string" && text(legal[key]).trim()) || !profile || typeof profile.displayName !== "string" || !profile.displayName.trim()) return null;
  const keys = ["legalName", "tradeName", "registeredAddress", "representativeName", "voen", "mersis", "representativeFin", "jurisdiction", "organizationType", "countryCode", "vkn", "kepAddress", "verifiedEmail", "verifiedPhone", "localRegistrationId", "localTaxId"];
  const context = Object.fromEntries(keys.filter((key) => typeof legal[key] === "string").map((key) => [key, legal[key]]));
  return {
    legal: owner.name !== legal.representativeName ? { ...context, representativeName: owner.name } as Record<string, string> : null,
    profile: owner.email !== profile.contactEmail || owner.phone !== profile.supportPhone ? { displayName: profile.displayName, contactEmail: owner.email, supportPhone: owner.phone, ...(typeof profile.about === "string" ? { about: profile.about } : {}) } : null,
  };
}
