import { parseBusinessDraft } from "./business-information-model";
import { parseStoreDraft, safeWebURL, storyText } from "./store-setup-model";
import { parseStoreProfile } from "./store-brand-profile-model";

export type BrandOwnerData = { sellerId?: number; displayName?: string; about?: string; contactEmail?: string; supportPhone?: string };
export type BrandLegalData = { legalName?: string; tradeName?: string; mersis?: string; registeredAddress?: string; representativeName?: string; kepAddress?: string };
export type BrandStoreData = { logoUrl?: string; bannerUrl?: string };
export type BrandPublicData = BrandStoreData & { legalDisclosure?: { legalName?: string; mersis?: string; registeredCity?: string } };

function record(raw: string): Record<string, unknown> | null {
  try { const value: unknown = JSON.parse(raw); return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null; }
  catch { return null; }
}
export function buildStoreBrandInitial(raw: string, owner: BrandOwnerData | null, legal: BrandLegalData | null) {
  const saved = record(raw);
  const profileRaw = typeof saved?.profile === "string" ? saved.profile : "";
  const storeRaw = typeof saved?.store === "string" ? saved.store : "";
  const businessRaw = typeof saved?.business === "string" ? saved.business : "";
  const localProfile = record(profileRaw);
  const localStore = record(storeRaw);
  const hasLocalProfile = Boolean(localProfile || localStore);
  const localStoreData = parseStoreDraft(storeRaw);
  const profile = parseStoreProfile(profileRaw, storeRaw);
  // Retain genuine drafts while excluding the original model's example business defaults.
  if (typeof localProfile?.name !== "string") profile.name = typeof localStore?.name === "string" ? localStoreData.name : "";
  if (typeof localProfile?.description !== "string") profile.description = Array.isArray(localStore?.story) ? storyText(localStoreData.story).slice(0, 500) : "";
  if (typeof localProfile?.seoTitle !== "string") profile.seoTitle = typeof localStore?.name === "string" ? localStoreData.name : "";
  if (typeof localProfile?.seoDescription !== "string") profile.seoDescription = typeof localStore?.tagline === "string" ? localStoreData.tagline : "";
  if (!hasLocalProfile) {
    profile.name = typeof owner?.displayName === "string" ? owner.displayName : "";
    profile.description = typeof owner?.about === "string" ? owner.about : "";
  }
  const business = parseBusinessDraft(businessRaw);
  const hasBusiness = Boolean(record(businessRaw));
  if (!hasBusiness && legal) {
    if (typeof legal.legalName === "string") business.legalName = legal.legalName;
    if (typeof legal.tradeName === "string") business.tradeName = legal.tradeName;
    if (typeof legal.mersis === "string") business.mersis = legal.mersis;
    if (typeof legal.registeredAddress === "string") business.address = legal.registeredAddress;
    if (typeof legal.representativeName === "string") business.representative = legal.representativeName;
    if (typeof legal.kepAddress === "string") business.kep = legal.kepAddress;
  }
  return { profile, business, hasBusiness, saved: Boolean(localProfile) };
}
export function publicBuyerRows(preview: BrandPublicData | null): string[][] {
  const publicText = (value: unknown) => typeof value === "string" && value ? value : "Not provided";
  return [["Company Name", publicText(preview?.legalDisclosure?.legalName)], ["MERSIS Number", publicText(preview?.legalDisclosure?.mersis)], ["KEP Address", "Not provided"]];
}
export function serverBrandImage(value: unknown): string {
  return typeof value === "string" && safeWebURL(value) ? value : "";
}
