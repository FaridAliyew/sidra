export const STORE_DRAFT_KEY = "sidra-store-setup-v1";
export const SHIPPING_READY_KEY = "sidra-shipping-details-ready-v1";

export const storeProducts = [
  { id: "solitaire-ring", name: "Solitaire Diamond Ring", category: "Rings" },
  { id: "clover-necklace", name: "Clover Necklace", category: "Necklaces" },
  { id: "gold-hoop-earrings", name: "Gold Hoop Earrings", category: "Earrings" },
  { id: "tennis-bracelet", name: "Classic Tennis Bracelet", category: "Bracelets" },
  { id: "heart-diamond-pendant", name: "Heart Diamond Pendant", category: "Pendants" },
  { id: "wedding-ring-set", name: "Eternity Wedding Band", category: "Rings" },
  { id: "onyx-signet-ring", name: "Black Onyx Signet Ring", category: "Rings" },
  { id: "bridal-jewellery-set", name: "Lumina Bridal Suite", category: "Sets" },
  { id: "statement-cuff", name: "Pavé Diamond Cuff", category: "Bracelets" },
] as const;

export const storeCollections = ["Rings", "Necklaces", "Earrings", "Bracelets", "Pendants", "Sets"] as const;
export type StorySpan = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; href?: string };
export type StoryBlock = { type: "paragraph" | "bullet" | "number"; spans: StorySpan[] };
export type StoreData = {
  name: string; tagline: string; story: StoryBlock[]; products: string[]; collections: string[];
  announcement: string; email: string; phone: string; phoneCountry: string; website: string; location: string;
  social: { instagram: string; facebook: string; youtube: string; linkedin: string };
};

export function emptyStore(): StoreData {
  return { name: "", tagline: "", story: [], products: [], collections: [], announcement: "", email: "", phone: "", phoneCountry: "TR", website: "", location: "", social: { instagram: "", facebook: "", youtube: "", linkedin: "" } };
}

export function safeWebURL(value: string): boolean {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password; } catch { return false; }
}

export function storyText(blocks: StoryBlock[]): string {
  return blocks.map((block) => block.spans.map((span) => span.text).join("")).join("\n");
}

export function parseStory(value: unknown, maxLength = 1000): StoryBlock[] {
  if (!Array.isArray(value)) return [];
  let remaining = Number.isFinite(maxLength) ? Math.max(0, Math.min(2000, Math.floor(maxLength))) : 1000;
  const blocks: StoryBlock[] = [];
  for (const candidate of value.slice(0, 100)) {
    if (!candidate || typeof candidate !== "object" || !Array.isArray(candidate.spans)) continue;
    if (!["paragraph", "bullet", "number"].includes(candidate.type)) continue;
    if (blocks.length) remaining -= 1;
    if (remaining <= 0) break;
    const spans: StorySpan[] = [];
    for (const span of candidate.spans.slice(0, 100)) {
      if (!span || typeof span !== "object" || typeof span.text !== "string") continue;
      const text = span.text.slice(0, remaining);
      remaining -= text.length;
      if (!text) continue;
      spans.push({ text, ...(span.bold === true ? { bold: true } : {}), ...(span.italic === true ? { italic: true } : {}), ...(span.underline === true ? { underline: true } : {}), ...(typeof span.href === "string" && safeWebURL(span.href) ? { href: span.href } : {}) });
      if (remaining <= 0) break;
    }
    blocks.push({ type: candidate.type, spans });
  }
  return blocks;
}

export function parseStoreDraft(raw: string): StoreData {
  const result = emptyStore();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    const limits = { name: 80, tagline: 60, announcement: 200, email: 254, phone: 30, website: 500, location: 160 } as const;
    for (const key of Object.keys(limits) as (keyof typeof limits)[]) if (typeof data[key] === "string") result[key] = data[key].slice(0, limits[key]);
    if (typeof data.phoneCountry === "string" && ["TR", "AZ", "GB", "US"].includes(data.phoneCountry)) result.phoneCountry = data.phoneCountry;
    result.story = parseStory(data.story);
    if (Array.isArray(data.products)) result.products = [...new Set(data.products.filter((id): id is string => typeof id === "string" && storeProducts.some((product) => product.id === id)))].slice(0, 6);
    if (Array.isArray(data.collections)) result.collections = [...new Set(data.collections.filter((id): id is string => typeof id === "string" && storeCollections.some((collection) => collection === id)))].slice(0, 3);
    if (data.social && typeof data.social === "object") for (const key of ["instagram", "facebook", "youtube", "linkedin"] as const) {
      const text = (data.social as Record<string, unknown>)[key];
      if (typeof text === "string") result.social[key] = text.slice(0, 500);
    }
    return result;
  } catch { return result; }
}

export function validSocialURL(platform: keyof StoreData["social"], value: string): boolean {
  if (!value.trim()) return true;
  if (!safeWebURL(value)) return false;
  const hosts = { instagram: ["instagram.com"], facebook: ["facebook.com"], youtube: ["youtube.com", "youtu.be"], linkedin: ["linkedin.com"] };
  const hostname = new URL(value).hostname.toLowerCase();
  return hosts[platform].some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

export function validateStoreImage(file: { size: number; type: string; name: string }, kind: "logo" | "banner"): string {
  const limit = (kind === "logo" ? 5 : 10) * 1024 * 1024;
  if (file.size <= 0) return "This image is empty. Please choose another image.";
  if (file.size > limit) return `Choose an image no larger than ${kind === "logo" ? 5 : 10} MB.`;
  if (!((file.type === "image/jpeg" && /\.jpe?g$/i.test(file.name)) || (file.type === "image/png" && /\.png$/i.test(file.name)))) return "Choose a JPG or PNG image.";
  return "";
}

export function storeIssues(data: StoreData, logo: boolean, banner: boolean): string[] {
  const issues: string[] = [];
  if (!logo) issues.push("Upload your store logo.");
  if (!banner) issues.push("Upload your store banner.");
  if (!data.name.trim()) issues.push("Enter your store name.");
  if (!data.tagline.trim()) issues.push("Enter your store tagline.");
  if (!storyText(data.story).trim()) issues.push("Add your store or brand story.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) issues.push("Enter a valid business email.");
  const length = data.phoneCountry === "AZ" ? 9 : 10;
  if (!new RegExp(`^[0-9]{${length}}$`).test(data.phone.replace(/\s/g, ""))) issues.push(`Enter a ${length}-digit business phone number without the country code.`);
  if (data.website && !safeWebURL(data.website)) issues.push("Enter a valid http or https website address.");
  for (const key of ["instagram", "facebook", "youtube", "linkedin"] as const) if (!validSocialURL(key, data.social[key])) issues.push(`Check your ${key} profile link.`);
  return issues;
}
