import { activities, hasDuplicateBranchIds, parseBusinessDraft, phoneCountries } from "./business-information-model";
import { parseIdentityDraft } from "./identity-verification-model";
import { holderNamesMatch, parsePayoutDraft, validSwift, validateAccountNumber } from "./payout-account-model";
import { documentDefinitions, documentIssues, isDocumentRequired, localISODate, parseDocumentDraft } from "./jewellery-documents-model";
import { parseShippingDraft, returnIssues, shippingIssues } from "./shipping-returns-model";
import { parseStoreDraft, storeIssues } from "./store-setup-model";

export const REVIEW_DRAFT_KEY = "sidra-review-submit-v1";
export const STORE_READY_KEY = "sidra-store-details-ready-v1";

export type ReviewSnapshot = {
  business: string;
  identity: string;
  payout: string;
  documents: string;
  shipping: string;
  store: string;
  identityReady: boolean;
  payoutReady: boolean;
  documentsReady: boolean;
  shippingReady: boolean;
  storeReady: string;
  review: string;
};

export function emptyReviewSnapshot(): ReviewSnapshot {
  return { business: "", identity: "", payout: "", documents: "", shipping: "", store: "", identityReady: false, payoutReady: false, documentsReady: false, shippingReady: false, storeReady: "", review: "" };
}

export function parseReviewSnapshot(raw: string): ReviewSnapshot {
  const result = emptyReviewSnapshot();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    for (const key of ["business", "identity", "payout", "documents", "shipping", "store", "storeReady", "review"] as const) {
      if (typeof data[key] === "string") result[key] = data[key];
    }
    for (const key of ["identityReady", "payoutReady", "documentsReady", "shippingReady"] as const) result[key] = data[key] === true;
  } catch { /* Start with empty sections when storage is unavailable. */ }
  return result;
}

// This token only detects edits to browser drafts. It is not a verification or authorization token.
export function reviewFingerprint(snapshot: ReviewSnapshot): string {
  const text = JSON.stringify({ ...snapshot, review: "" });
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  return `${text.length}-${hash >>> 0}`;
}

export function savedReviewConsent(raw: string, fingerprint: string): boolean {
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return false;
    const draft = data as Record<string, unknown>;
    return draft.consent === true && draft.fingerprint === fingerprint;
  } catch { return false; }
}

export function buildApplicationReview(snapshot: ReviewSnapshot, today = localISODate()) {
  const business = parseBusinessDraft(snapshot.business);
  const identity = parseIdentityDraft(snapshot.identity);
  const payout = parsePayoutDraft(snapshot.payout);
  const documents = parseDocumentDraft(snapshot.documents);
  const shipping = parseShippingDraft(snapshot.shipping);
  const store = parseStoreDraft(snapshot.store);
  const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const phoneLength = phoneCountries.find((country) => country.code === business.country)!.length;
  const businessReady = Boolean(
    business.legalName.trim() && /^[0-9]{16}$/.test(business.mersis) &&
    emailValid(business.email) && emailValid(business.kep) && business.address.trim() &&
    new RegExp(`^[0-9]{${phoneLength}}$`).test(business.phone.replace(/\s/g, "")) &&
    business.representative.trim() && !hasDuplicateBranchIds(business.branches) &&
    business.branches.every((branch) => branch.id.trim() && branch.name.trim() && branch.address.trim())
  );
  const birth = Date.parse(`${identity.birthDate}T00:00:00Z`);
  const identityReady = Boolean(snapshot.identityReady && identity.fullName.trim() && identity.address.trim() &&
    identity.city.trim() && identity.postalCode.trim() && Number.isFinite(birth) &&
    new Date(birth).toISOString().slice(0, 10) === identity.birthDate && identity.birthDate >= "1900-01-01" && identity.birthDate <= today);
  const payoutReady = Boolean(snapshot.payoutReady && payout.bank.trim() &&
    holderNamesMatch(payout.holder, business.legalName) && !validateAccountNumber(payout.accountNumber, payout.country) && validSwift(payout.swift, payout.country));
  const documentsReady = snapshot.documentsReady && documentDefinitions.filter((definition) => isDocumentRequired(definition.id, documents)).every((definition) => !documentIssues(documents.documents[definition.id], today).length);
  const shippingReady = snapshot.shippingReady && !shippingIssues(shipping).length && !returnIssues(shipping).length;
  const storeReady = Boolean(snapshot.store && snapshot.storeReady === JSON.stringify(store) && !storeIssues(store, true, true).length);
  const sections = [
    { id: "business", title: "Business Information", shortTitle: "Business Information", description: "Legal business name, commercial activity, address and contact details.", href: "/admin/onboarding/business-information", ready: businessReady, started: Boolean(snapshot.business), pending: false },
    { id: "identity", title: "Identity Verification", shortTitle: "Identity Verification", description: "Authorized person and identity verification details.", href: "/admin/onboarding/identity-verification", ready: identityReady, started: Boolean(snapshot.identity), pending: true },
    { id: "payout", title: "Payout Account", shortTitle: "Payout Account", description: "Bank account for receiving payouts.", href: "/admin/onboarding/payout-account", ready: payoutReady, started: Boolean(snapshot.payout), pending: false },
    { id: "documents", title: "Jewellery & Trade Documents", shortTitle: "Jewellery & Trade Documents", description: "KTBS and other required documents.", href: "/admin/onboarding/jewellery-documents", ready: documentsReady, started: Boolean(snapshot.documents), pending: true },
    { id: "shipping", title: "Shipping & Returns", shortTitle: "Shipping & Returns", description: "Shipping methods, return policy and customer service details.", href: "/admin/onboarding/shipping-returns", ready: shippingReady, started: Boolean(snapshot.shipping), pending: false },
    { id: "store", title: "Store Setup", shortTitle: "Store Setup", description: "Store profile, logo, banner and public information.", href: "/admin/onboarding/store-setup", ready: storeReady, started: Boolean(snapshot.store), pending: false },
  ] as const;
  return { business, identity, payout, documents, shipping, store, sections, readyCount: sections.filter((section) => section.ready).length, activity: activities.find((activity) => activity.id === business.activity)! };
}

export type ApplicationReview = ReturnType<typeof buildApplicationReview>;
export type ReviewSection = ApplicationReview["sections"][number];
