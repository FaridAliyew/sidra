import { categoriesForType, emptyProductBasic, normalizeProductTags, subcategories, type ProductBasicData } from "./product-basic-model";
import { parseStory, storyText } from "./store-setup-model";
import type { SellerProduct } from "./seller-products-model";

export type ProductEditBasic = Omit<ProductBasicData, "status">;
export type ProductEditHistory = { version: number; at: string; action: "saved" | "discarded"; fields: string[] };
export type ProductEditRecord = { productId: string; sourceFingerprint: string; base: ProductEditBasic; draft: ProductEditBasic; version: number; history: ProductEditHistory[] };
export const productEditKey = (id: string) => `sidra-product-edit-basic-v1:${id}`;
const editFields = ["name", "shortDescription", "fullDescription", "type", "category", "subcategory", "collection", "tags", "seoTitle", "seoDescription"] as const;
export const editFieldNames: Record<string, string> = { name: "Product name", shortDescription: "Short description", fullDescription: "Full description", type: "Product type", category: "Category", subcategory: "Subcategory", collection: "Collection", tags: "Tags", seoTitle: "SEO title", seoDescription: "SEO description" };

export function catalogEditBasic(product: SellerProduct, basic?: ProductBasicData): ProductEditBasic {
  const blank = emptyProductBasic();
  const candidate = basic?.id === product.id ? basic : null;
  const type = candidate?.type || (["Gift Cards", "Certificates", "Digital Guides"].includes(product.category) ? "digital" : ["Accessories", "Packaging", "Other"].includes(product.category) ? "other" : "physical");
  const allowed = categoriesForType(type);
  const category = allowed.includes(product.category) ? product.category : allowed[0];
  return { id: product.id, type, category, subcategory: candidate?.category === category && subcategories[category].includes(candidate.subcategory) ? candidate.subcategory : subcategories[category][0], name: product.name, shortDescription: candidate?.shortDescription || product.description.slice(0, 300), fullDescription: candidate?.fullDescription || [], collection: product.collection, tags: normalizeProductTags(product.tags.split(";")), seoTitle: candidate?.seoTitle || blank.seoTitle, seoDescription: candidate?.seoDescription || blank.seoDescription };
}

export function newEditRecord(product: SellerProduct, basic?: ProductBasicData): ProductEditRecord {
  const base = catalogEditBasic(product, basic);
  return { productId: product.id, sourceFingerprint: JSON.stringify(product), base, draft: base, version: 0, history: [] };
}

function parseEditBasic(value: unknown, fallback: ProductEditBasic): ProductEditBasic {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fallback;
  const data = value as Record<string, unknown>;
  if (data.id !== fallback.id) return fallback;
  const result = { ...fallback };
  if (["physical", "custom", "digital", "other"].includes(String(data.type))) result.type = data.type as ProductEditBasic["type"];
  const allowed = categoriesForType(result.type);
  result.category = typeof data.category === "string" && allowed.includes(data.category) ? data.category : allowed[0];
  result.subcategory = typeof data.subcategory === "string" && subcategories[result.category].includes(data.subcategory) ? data.subcategory : subcategories[result.category][0];
  const limits = { name: 120, shortDescription: 300, collection: 60, seoTitle: 60, seoDescription: 160 } as const;
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) if (typeof data[key] === "string") result[key] = data[key].slice(0, limits[key]);
  result.fullDescription = parseStory(data.fullDescription, 2000);
  result.tags = normalizeProductTags(data.tags);
  return result;
}

export function parseEditRecord(raw: string, product: SellerProduct, basic?: ProductBasicData): ProductEditRecord {
  const fallback = newEditRecord(product, basic);
  try {
    const saved = JSON.parse(raw);
    if (!saved || saved.productId !== product.id || saved.base?.id !== product.id || saved.draft?.id !== product.id || typeof saved.sourceFingerprint !== "string") return fallback;
    return { productId: product.id, sourceFingerprint: saved.sourceFingerprint, base: parseEditBasic(saved.base, fallback.base), draft: parseEditBasic(saved.draft, fallback.draft), version: Number.isSafeInteger(saved.version) && saved.version >= 0 && saved.version <= 1000000 ? saved.version : 0, history: Array.isArray(saved.history) ? saved.history.slice(-50).filter((entry: ProductEditHistory) => entry && Number.isSafeInteger(entry.version) && entry.version > 0 && typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at)) && ["saved", "discarded"].includes(entry.action) && Array.isArray(entry.fields)).map((entry: ProductEditHistory) => ({ version: entry.version, at: entry.at, action: entry.action, fields: entry.fields.filter((field) => editFields.some((key) => key === field)) })) : [] };
  } catch { return fallback; }
}

export function changedEditFields(before: ProductEditBasic, after: ProductEditBasic): string[] {
  return editFields.filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export function editBasicIssues(data: ProductEditBasic): string[] {
  const issues: string[] = [];
  if (!data.name.trim() || data.name.length > 120) issues.push("Enter a product name of up to 120 characters.");
  if (!data.shortDescription.trim() || data.shortDescription.length > 300) issues.push("Enter a short description of up to 300 characters.");
  if (storyText(data.fullDescription).length > 2000) issues.push("Keep the full description within 2000 characters.");
  if (!categoriesForType(data.type).includes(data.category) || !subcategories[data.category]?.includes(data.subcategory)) issues.push("Choose a valid category and subcategory.");
  if (data.tags.length > 20 || data.tags.some((tag) => !tag.trim() || tag.length > 40)) issues.push("Use up to 20 tags, with up to 40 characters per tag.");
  return issues;
}

export function saveEditRecord(record: ProductEditRecord, draft: ProductEditBasic, at = new Date().toISOString()): ProductEditRecord {
  if (draft.id !== record.productId) throw new Error("This draft belongs to another product.");
  const fields = changedEditFields(record.draft, draft);
  if (!fields.length) return record;
  const version = record.version + 1;
  return { ...record, draft, version, history: [...record.history, { version, at, action: "saved" as const, fields }].slice(-50) };
}

export function discardEditRecord(record: ProductEditRecord, product: SellerProduct, basic?: ProductBasicData, at = new Date().toISOString()): ProductEditRecord {
  if (product.id !== record.productId) throw new Error("This product does not match the edit draft.");
  const fresh = newEditRecord(product, basic);
  const fields = changedEditFields(record.draft, fresh.base);
  if (!fields.length && record.sourceFingerprint === fresh.sourceFingerprint) return { ...record, draft: record.base };
  const version = record.version + 1;
  return { ...fresh, version, history: [...record.history, { version, at, action: "discarded" as const, fields }].slice(-50) };
}
