import { parseStory, storyText, type StoryBlock } from "./store-setup-model";
import type { SellerProduct } from "./seller-products-model";

export const PRODUCT_BASIC_KEY = "sidra-product-basic-info-v1";
export const productTypes = [
  { id: "physical", title: "Physical Jewellery", description: "Rings, necklaces, earrings, bracelets, etc." },
  { id: "custom", title: "Custom / Made to Order", description: "Customizable jewellery pieces" },
  { id: "digital", title: "Digital Product", description: "E.g. gift card, certificate" },
  { id: "other", title: "Other", description: "Accessories, packaging, etc." },
] as const;
export type JewelleryProductType = (typeof productTypes)[number]["id"];
export const subcategories: Record<string, string[]> = {
  Rings: ["Engagement Rings", "Wedding Bands", "Stacking Rings", "Statement Rings"],
  Necklaces: ["Pendant Necklaces", "Chain Necklaces", "Tennis Necklaces", "Pearl Necklaces"],
  Earrings: ["Stud Earrings", "Hoop Earrings", "Drop Earrings", "Pearl Earrings"],
  Bracelets: ["Tennis Bracelets", "Bangles", "Chain Bracelets", "Cuff Bracelets"],
  Pendants: ["Diamond Pendants", "Gemstone Pendants", "Gold Pendants"],
  Sets: ["Bridal Sets", "Matching Jewellery Sets"],
  "Gift Cards": ["Digital Gift Cards"], Certificates: ["Digital Certificates"], "Digital Guides": ["Jewellery Guides"],
  Accessories: ["Jewellery Accessories", "Care Products"], Packaging: ["Gift Boxes", "Gift Bags"], Other: ["Other Products"],
};

export type ProductBasicData = {
  id: string; type: JewelleryProductType; category: string; subcategory: string; name: string;
  shortDescription: string; fullDescription: StoryBlock[]; collection: string;
  status: "draft" | "archived"; tags: string[]; seoTitle: string; seoDescription: string;
};

export function categoriesForType(type: JewelleryProductType): string[] {
  return type === "digital" ? ["Gift Cards", "Certificates", "Digital Guides"] : type === "other" ? ["Accessories", "Packaging", "Other"] : ["Rings", "Necklaces", "Earrings", "Bracelets", "Pendants", "Sets"];
}

export function emptyProductBasic(): ProductBasicData {
  return { id: "", type: "physical", category: "Rings", subcategory: "Engagement Rings", name: "", shortDescription: "", fullDescription: [], collection: "", status: "draft", tags: [], seoTitle: "", seoDescription: "" };
}

export function normalizeProductTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of value) {
    if (typeof tag !== "string") continue;
    const text = tag.trim().slice(0, 40);
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase()); result.push(text);
    if (result.length === 20) break;
  }
  return result;
}

export function parseProductBasic(raw: string): ProductBasicData {
  const result = emptyProductBasic();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    if (productTypes.some((type) => type.id === data.type)) result.type = data.type as JewelleryProductType;
    const allowed = categoriesForType(result.type);
    result.category = typeof data.category === "string" && allowed.includes(data.category) ? data.category : allowed[0];
    result.subcategory = typeof data.subcategory === "string" && subcategories[result.category].includes(data.subcategory) ? data.subcategory : subcategories[result.category][0];
    const limits = { id: 80, name: 120, shortDescription: 160, collection: 60, seoTitle: 60, seoDescription: 160 } as const;
    for (const key of Object.keys(limits) as (keyof typeof limits)[]) if (typeof data[key] === "string") result[key] = data[key].slice(0, limits[key]);
    if (result.id && !/^[A-Za-z0-9_-]{1,80}$/.test(result.id)) result.id = "";
    result.fullDescription = parseStory(data.fullDescription, 2000);
    result.tags = normalizeProductTags(data.tags);
    result.status = data.status === "archived" ? "archived" : "draft";
  } catch { /* Begin with an empty basic-information form. */ }
  return result;
}

export function productBasicIssues(data: ProductBasicData): string[] {
  const issues: string[] = [];
  if (!productTypes.some((type) => type.id === data.type)) issues.push("Select a product type.");
  if (!categoriesForType(data.type).includes(data.category)) issues.push("Choose a category for this product type.");
  if (!Object.hasOwn(subcategories, data.category) || !subcategories[data.category].includes(data.subcategory)) issues.push("Choose a valid subcategory.");
  if (!data.name.trim() || data.name.length > 120) issues.push("Enter a product name of up to 120 characters.");
  if (!data.shortDescription.trim() || data.shortDescription.length > 160) issues.push("Enter a short description of up to 160 characters.");
  if (storyText(data.fullDescription).length > 2000) issues.push("Keep the full description within 2000 characters.");
  if (data.seoTitle.length > 60 || data.seoDescription.length > 160) issues.push("Keep the SEO title within 60 characters and the SEO description within 160.");
  return issues;
}

export function basicToCatalogProduct(data: ProductBasicData, id: string, existing?: SellerProduct, now = Date.now()): SellerProduct {
  return {
    id, name: data.name.trim(), sku: existing?.sku || `DRAFT-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`,
    category: data.category, price: existing?.price || 0, stock: existing?.stock || 0,
    collection: data.collection, status: data.status, description: data.shortDescription.trim(),
    tags: data.tags.join("; "), image: existing?.image || "", missingVariant: existing?.missingVariant ?? false,
    created: existing?.created || now,
  };
}
