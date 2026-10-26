import { parseStoreDraft, safeWebURL, storyText } from "./store-setup-model";

export const STORE_PROFILE_KEY = "sidra-store-brand-profile-v1";
export const profileCategories = ["Jewellery > Fine Jewellery", "Jewellery > Fashion Jewellery", "Jewellery > Bridal Jewellery", "Jewellery > Watches"];
export const socialPlatforms = ["Instagram", "Facebook", "YouTube", "Pinterest", "LinkedIn"];
export type StoreProfile = { name: string; description: string; category: string; website: string; social: { platform: string; url: string }[]; disclosure: boolean; seoTitle: string; seoDescription: string; policy: string; currency: string; vacation: boolean };
export function initialStoreProfile(storeRaw = ""): StoreProfile {
  const store = parseStoreDraft(storeRaw);
  return { name: store.name || "Lumea Jewellery", description: storyText(store.story).slice(0, 500) || "Timeless jewellery for modern moments. Lumea offers carefully curated gold, diamond and precious stone jewellery with certified quality and elegant craftsmanship.", category: profileCategories[0], website: store.website || "", social: Object.entries(store.social).filter(([, url]) => Boolean(url)).map(([platform, url]) => ({ platform: socialPlatforms.find((item) => item.toLowerCase() === platform) || platform, url })), disclosure: true, seoTitle: store.name || "Lumea Jewellery", seoDescription: store.tagline || "Fine jewellery for modern moments.", policy: "", currency: "TRY", vacation: false };
}
export function parseStoreProfile(raw: string, storeRaw = ""): StoreProfile {
  const initial = initialStoreProfile(storeRaw);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return initial;
    for (const key of ["name", "description", "website", "seoTitle", "seoDescription", "policy"] as const) if (typeof data[key] === "string") initial[key] = data[key].slice(0, ({ name: 50, description: 500, website: 300, seoTitle: 60, seoDescription: 160, policy: 1000 })[key]);
    if (profileCategories.includes(data.category)) initial.category = data.category;
    if (["TRY", "EUR", "USD", "AZN", "GBP"].includes(data.currency)) initial.currency = data.currency;
    if (typeof data.vacation === "boolean") initial.vacation = data.vacation;
    // Disclosure is system-managed; a legacy preference cannot disable it.
    initial.disclosure = true;
    if (Array.isArray(data.social)) initial.social = data.social.slice(0, 10).flatMap((link: { platform: string; url: string }) => link && socialPlatforms.includes(link.platform) && typeof link.url === "string" ? [{ platform: link.platform, url: link.url.slice(0, 300) }] : []);
    return initial;
  } catch { return initial; }
}
export function profileSocialIssue(platform: string, value: string) {
  if (!socialPlatforms.includes(platform) || !safeWebURL(value)) return "Enter a valid social profile URL.";
  const hosts: Record<string, string[]> = { Instagram: ["instagram.com"], Facebook: ["facebook.com"], YouTube: ["youtube.com", "youtu.be"], Pinterest: ["pinterest.com"], LinkedIn: ["linkedin.com"] };
  const hostname = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  return hosts[platform].some((host) => hostname === host || hostname.endsWith(`.${host}`)) ? "" : `Use a ${platform} profile link.`;
}
export function storeProfileIssues(profile: StoreProfile) {
  const issues: string[] = [];
  if (!profile.name.trim() || profile.name.length > 50) issues.push("Enter a store name up to 50 characters.");
  if (!profile.description.trim() || profile.description.length > 500) issues.push("Enter a short description up to 500 characters.");
  if (!profileCategories.includes(profile.category)) issues.push("Choose a store category.");
  if (profile.website && !safeWebURL(profile.website)) issues.push("Enter a valid website URL.");
  if (profile.social.some((link) => profileSocialIssue(link.platform, link.url))) issues.push("Check the social media links.");
  return issues;
}
