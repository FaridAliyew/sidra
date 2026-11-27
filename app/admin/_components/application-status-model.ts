import type { ApplicationReview } from "./review-submit-model";

export const APPLICATION_PREVIEW_KEY = "sidra-application-status-v1";

export const verificationSections = [
  { id: "business", title: "Business / KYB Verification", mobileTitle: "Business / KYB", href: "/admin/onboarding/business-information" },
  { id: "identity", title: "Identity Verification", mobileTitle: "Identity Verification", href: "/admin/onboarding/identity-verification" },
  { id: "payout", title: "Payout Account", mobileTitle: "Payout Account", href: "/admin/onboarding/payout-account" },
  { id: "documents", title: "Jewellery / KTBS (if required)", mobileTitle: "Jewellery / KTBS", href: "/admin/onboarding/jewellery-documents" },
  { id: "shipping", title: "Shipping & Returns Setup", mobileTitle: "Shipping & Returns", href: "/admin/onboarding/shipping-returns" },
  { id: "store", title: "Store Setup", mobileTitle: "Store Setup", href: "/admin/onboarding/store-setup" },
] as const;

export type VerificationId = (typeof verificationSections)[number]["id"];
export type VerificationState = "in-review" | "approved" | "pending" | "not-submitted" | "action-required" | "rejected" | "unavailable";
export type ServerApplicationStatus = "DRAFT" | "IN_PROGRESS" | "SUBMITTED" | "ACTION_REQUIRED" | "APPROVED" | "REJECTED";
export type TimelineEvent = { id: string; at: string; title: string; description: string; source: string; tone: "gold" | "orange" | "neutral" };
export type ApplicationStatusData = {
  kind: "sample" | "preview" | "server";
  status: "under-review" | "draft" | ServerApplicationStatus | "unavailable";
  submittedAt: string;
  applicationId: string;
  legalName: string;
  storeName: string;
  sellerId: string;
  activity: string;
  taxNumber: string;
  mersis: string;
  address: string;
  businessType: string;
  email: string;
  phone: string;
  branches: string;
  ktbsRequired: boolean | null;
  verification: Record<VerificationId, VerificationState>;
  timeline: TimelineEvent[];
};

export function sampleApplication(): ApplicationStatusData {
  return {
    kind: "sample", status: "under-review", submittedAt: "2026-10-12T14:32:00+03:00",
    applicationId: "SID-SELLER-2026-001248", legalName: "Lumea Kuyumculuk Ticaret Limited Şirketi",
    storeName: "Lumea Jewellery", sellerId: "SID-SELLER-2026-001248",
    activity: "Jewellery Retail (Gold, Diamond, Gemstone)", taxNumber: "123 456 7890", mersis: "1234567890123456",
    address: "Altın Taç Perakende Satış, İstanbul, Türkiye", businessType: "Limited Company (Ltd. Şti.)",
    email: "", phone: "", branches: "İstanbul", ktbsRequired: true,
    verification: { business: "in-review", identity: "approved", payout: "in-review", documents: "in-review", shipping: "pending", store: "in-review" },
    timeline: [
      { id: "submitted", at: "2026-10-12T14:32:00+03:00", title: "Application submitted", description: "Your application has been submitted successfully.", source: "System", tone: "gold" },
      { id: "documents", at: "2026-10-12T14:35:00+03:00", title: "Documents received", description: "3 documents uploaded: Trade registry, Tax certificate, ID.", source: "System", tone: "neutral" },
      { id: "review", at: "2026-10-13T10:21:00+03:00", title: "Under review", description: "Our team is reviewing your application and documents.", source: "Reviewer", tone: "orange" },
      { id: "ktbs", at: "2026-10-14T09:15:00+03:00", title: "KTBS verification initiated", description: "Your KTBS application is being checked through the official KTBS system and relevant Provincial Directorate of Trade.", source: "System", tone: "neutral" },
    ],
  };
}

export function createApplicationPreview(review: ApplicationReview, now = new Date().toISOString()): ApplicationStatusData {
  return {
    kind: "preview", status: "draft", submittedAt: "", applicationId: "",
    legalName: review.business.legalName, storeName: review.store.name || review.business.tradeName,
    sellerId: "", activity: review.activity.title, taxNumber: "", mersis: review.business.mersis,
    address: review.business.address, businessType: "", email: review.business.email,
    phone: review.business.phone, branches: review.business.branches.map((branch) => [branch.id, branch.name].filter(Boolean).join(" · ")).join("; "),
    ktbsRequired: review.business.activity === "gold" || review.business.activity === "mixed",
    verification: { business: "not-submitted", identity: "not-submitted", payout: "not-submitted", documents: "not-submitted", shipping: "not-submitted", store: "not-submitted" },
    timeline: [{ id: "draft-saved", at: now, title: "Application details prepared", description: "Your review draft has been saved. Your application and documents have not been submitted.", source: "You", tone: "gold" }],
  };
}

export function readApplicationPreview(raw: string): ApplicationStatusData | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const data = parsed as Record<string, unknown>;
    if (data.kind !== "preview" || data.status !== "draft") return null;
    const result: ApplicationStatusData = {
      ...sampleApplication(), kind: "preview", status: "draft", submittedAt: "", applicationId: "", sellerId: "", taxNumber: "", businessType: "", timeline: [],
      verification: { business: "not-submitted", identity: "not-submitted", payout: "not-submitted", documents: "not-submitted", shipping: "not-submitted", store: "not-submitted" },
    };
    for (const key of ["legalName", "storeName", "activity", "mersis", "address", "email", "phone", "branches"] as const) {
      if (typeof data[key] !== "string") return null;
      result[key] = data[key].slice(0, key === "branches" ? 4000 : 1000);
    }
    result.ktbsRequired = data.ktbsRequired === true;
    if (Array.isArray(data.timeline)) {
      const event = data.timeline.find((item) => item && typeof item === "object" && item.id === "draft-saved");
      if (event && typeof event.at === "string" && Number.isFinite(Date.parse(event.at))) result.timeline = [{ id: "draft-saved", at: event.at, title: "Application details prepared", description: "Your review draft has been saved. Your application and documents have not been submitted.", source: "You", tone: "gold" }];
    }
    return result;
  } catch { return null; }
}

export function applicationDate(value: string, withTime = false): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not submitted";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" as const } : {}), timeZone: "Europe/Istanbul" }).format(new Date(value));
}

export function verificationLabel(state: VerificationState): string {
  return { "in-review": "In Review", approved: "Approved", pending: "Pending", "not-submitted": "Not submitted", "action-required": "Action required", rejected: "Rejected", unavailable: "Unavailable" }[state];
}
