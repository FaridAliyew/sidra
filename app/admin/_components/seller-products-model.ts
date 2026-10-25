import type { DashboardProductDraft } from "./seller-dashboard-model";

export const CATALOG_KEY = "sidra-products-catalog-v1";
export const categories = ["Rings", "Necklaces", "Earrings", "Bracelets", "Pendants", "Sets", "Gift Cards", "Certificates", "Digital Guides", "Accessories", "Packaging", "Other"] as const;
export const collections = ["Bridal", "Fine Jewellery", "Everyday", "Classic", "Gemstones", "Pearls", "High Jewellery"] as const;
export type ProductStatus = "active" | "draft" | "attention" | "archived";
export type ProductImage = "solitaire-ring" | "clover-necklace" | "gold-hoop-earrings" | "tennis-bracelet" | "heart-diamond-pendant" | "wedding-ring-set" | "onyx-signet-ring" | "bridal-jewellery-set" | "statement-cuff";
export type SellerProduct = { id: string; name: string; sku: string; category: string; price: number; stock: number; collection: string; status: ProductStatus; description: string; tags: string; image: ProductImage | ""; missingVariant: boolean; created: number };
export type ProductFilters = { query: string; tab: string; status: string; category: string; collection: string; stock: string; sort: string };
export type ProductActivity = { title: string; product: string; when: string; by: string };
export type ProductCatalog = { products: SellerProduct[]; excludedSkus: string[]; activity: ProductActivity[] };
const imageKeys = ["solitaire-ring", "clover-necklace", "gold-hoop-earrings", "tennis-bracelet", "heart-diamond-pendant", "wedding-ring-set", "onyx-signet-ring", "bridal-jewellery-set", "statement-cuff"];

export function sampleProducts(): SellerProduct[] {
  const rows: [string, string, string, number, number, string, ProductImage, string][] = [
    ["Diamond Solitaire Ring", "RG-001", "Rings", 2580, 12, "Bridal", "solitaire-ring", "Round Cut · 18K Gold"],
    ["Emerald Pendant Necklace", "PN-023", "Necklaces", 980, 5, "Fine Jewellery", "clover-necklace", "18K Gold · Natural Emerald"],
    ["Gold Hoop Earrings", "ER-017", "Earrings", 420, 2, "Everyday", "gold-hoop-earrings", "18K Gold · Medium"],
    ["Tennis Bracelet", "TB-001", "Bracelets", 1420, 8, "Classic", "tennis-bracelet", "Diamonds · 18K Gold"],
    ["Sapphire Ring", "RG-014", "Rings", 1850, 0, "Gemstones", "onyx-signet-ring", "Oval Cut · 18K Gold"],
    ["Pearl Drop Earrings", "ER-028", "Earrings", 690, 15, "Pearls", "bridal-jewellery-set", "Akoya Pearl · 18K Gold"],
    ["Diamond Tennis Necklace", "NK-010", "Necklaces", 4200, 3, "High Jewellery", "heart-diamond-pendant", "18K Gold · 3 ct"],
    ["Stacking Ring", "RG-032", "Rings", 320, 25, "Everyday", "wedding-ring-set", "18K Gold · Minimal"],
  ];
  const products = rows.map((row, index): SellerProduct => ({ id: `sample-${index + 1}`, name: row[0], sku: row[1], category: row[2], price: row[3], stock: row[4], collection: row[5], image: row[6], description: row[7], status: index === 4 ? "attention" : "active", tags: "gold; jewellery", missingVariant: false, created: 1790000000000 - index * 86400000 }));
  const append = (status: ProductStatus, count: number) => {
    for (let index = 0; index < count; index += 1) {
      const base = products[index % 8];
      const number = products.length + 1;
      products.push({ ...base, id: `sample-${number}`, name: `${base.name} ${index + 2}`, sku: `DEMO-${String(number).padStart(3, "0")}`, status, stock: status === "attention" && index < 2 ? 0 : 10 + index, image: status === "attention" && [2, 3].includes(index) ? "" : base.image, missingVariant: status === "attention" && index === 4, tags: status === "attention" && index < 2 ? "" : "gold; jewellery", created: 1790000000000 - number * 86400000 });
    }
  };
  append("active", 91); append("draft", 12); append("attention", 5); append("archived", 12);
  return products;
}

export function productIssues(product: SellerProduct): string[] {
  return [...(product.stock === 0 ? ["Out of stock"] : []), ...(!product.image ? ["Missing image"] : []), ...(product.missingVariant ? ["Missing size / variant"] : []), ...(!product.tags.trim() ? ["Missing tags"] : []), ...(product.price <= 0 ? ["Missing price"] : [])];
}

export function productCounts(products: SellerProduct[]) {
  return { all: products.length, active: products.filter((product) => product.status === "active").length, draft: products.filter((product) => product.status === "draft").length, attention: products.filter((product) => product.status === "attention").length, archived: products.filter((product) => product.status === "archived").length };
}

export function filterProducts(products: SellerProduct[], filters: ProductFilters): SellerProduct[] {
  const query = filters.query.trim().toLocaleLowerCase("en");
  const result = products.filter((product) => (!query || `${product.name} ${product.sku} ${product.tags}`.toLocaleLowerCase("en").includes(query)) &&
    (filters.tab === "all" || product.status === filters.tab) && (filters.status === "all" || product.status === filters.status) &&
    (filters.category === "all" || product.category === filters.category) && (filters.collection === "all" || product.collection === filters.collection) &&
    (filters.stock === "all" || (filters.stock === "out" ? product.stock === 0 : filters.stock === "low" ? product.stock <= 5 : product.stock > 0)));
  return result.sort((a, b) => filters.sort === "name" ? a.name.localeCompare(b.name) : filters.sort === "price-low" ? a.price - b.price : filters.sort === "price-high" ? b.price - a.price : filters.sort === "stock" ? a.stock - b.stock : b.created - a.created);
}

export function productFieldIssues(product: SellerProduct, others: SellerProduct[]): string[] {
  return [...(!product.name.trim() ? ["Enter a product name."] : []), ...(!product.sku.trim() ? ["Enter a SKU."] : []), ...(others.some((item) => item.id !== product.id && item.sku.toLowerCase() === product.sku.trim().toLowerCase()) ? ["This SKU is already in use."] : []), ...(!categories.some((category) => category === product.category) ? ["Choose a category."] : []), ...(!Number.isFinite(product.price) || (product.price < 0 || (product.price === 0 && product.status === "active")) || Math.abs(product.price * 100 - Math.round(product.price * 100)) > .000001 ? ["Enter a positive price with up to two decimal places."] : []), ...(!Number.isSafeInteger(product.stock) || product.stock < 0 || product.stock > 1000000 ? ["Enter a whole stock quantity from 0 to 1000000."] : [])];
}

export function readCatalog(raw: string, drafts: DashboardProductDraft[] = []): ProductCatalog {
  let result: ProductCatalog = { products: sampleProducts(), excludedSkus: [], activity: [] };
  try {
    const data = JSON.parse(raw);
    if (data && Array.isArray(data.products) && Array.isArray(data.excludedSkus)) {
      const ids = new Set<string>();
      const skus = new Set<string>();
      const products = data.products.slice(0, 1000).filter((item: unknown): item is SellerProduct => {
        if (!item || typeof item !== "object") return false;
        const p = item as SellerProduct;
        if (!["id", "name", "sku", "category", "collection", "description", "tags", "image"].every((key) => typeof (item as Record<string, unknown>)[key] === "string") || !["active", "draft", "attention", "archived"].includes(p.status) || typeof p.missingVariant !== "boolean" || !Number.isFinite(p.created) || productFieldIssues(p, []).length || (p.image && !imageKeys.includes(p.image)) || !p.id || ids.has(p.id) || skus.has(p.sku.toLowerCase())) return false;
        ids.add(p.id); skus.add(p.sku.toLowerCase()); return true;
      });
      result = { products, excludedSkus: data.excludedSkus.filter((value: unknown): value is string => typeof value === "string").slice(0, 1000), activity: Array.isArray(data.activity) ? data.activity.filter((event: unknown): event is ProductActivity => Boolean(event && typeof event === "object" && ["title", "product", "when", "by"].every((key) => typeof (event as Record<string, unknown>)[key] === "string"))).slice(0, 30) : [] };
    }
  } catch { /* Use the sample catalogue when no valid saved draft is available. */ }
  for (const [index, draft] of drafts.entries()) {
    if (result.products.some((product) => product.sku.toLowerCase() === draft.sku.toLowerCase()) || result.excludedSkus.includes(draft.sku.toLowerCase())) continue;
    result.products.push({ ...draft, id: `dashboard-draft-${draft.sku.toLowerCase()}`, price: Number(draft.price), stock: 0, collection: "", status: "draft", tags: "", image: "", missingVariant: false, created: 1791000000000 + index });
  }
  return result;
}

export function changeProductStatus(product: SellerProduct, status: "active" | "draft" | "archived"): SellerProduct {
  return { ...product, status: status === "active" && productIssues(product).length ? "attention" : status };
}

export function parseProductCSV(text: string): { rows: Record<string, string>[]; error: string } {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let index = 0; index <= input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { cell += '"'; index += 1; }
      else if (quoted || !cell) quoted = !quoted;
      else return { rows: [], error: "Unexpected quote in CSV data." };
    } else if ((char === "," || char === "\n" || char === undefined) && !quoted) {
      row.push(cell); cell = "";
      if (char !== ",") { if (row.some((value) => value.trim())) rows.push(row); row = []; }
    } else if (char !== "\r" || quoted) cell += char ?? "";
    if (rows.length > 501) return { rows: [], error: "Import up to 500 products at a time." };
  }
  if (quoted) return { rows: [], error: "A quoted field is not closed." };
  const headers = rows.shift()?.map((header) => header.trim().toLowerCase()) || [];
  if (!["name", "sku", "category", "price", "stock"].every((header) => headers.includes(header)) || new Set(headers).size !== headers.length) return { rows: [], error: "Use unique column headers including name, sku, category, price and stock." };
  if (rows.some((values) => values.length !== headers.length)) return { rows: [], error: "Each CSV row must have the same number of columns as the header." };
  return { rows: rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index].trim()]))), error: rows.length ? "" : "The CSV has no product rows." };
}

export function exportProductCSV(products: SellerProduct[]): string {
  const escape = (value: string | number) => { let text = String(value); if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`; return `"${text.replaceAll('"', '""')}"`; };
  return [["name", "sku", "category", "price", "stock", "collection", "description", "tags"], ...products.map((product) => [product.name, product.sku, product.category, product.price, product.stock, product.collection, product.description, product.tags])].map((row) => row.map(escape).join(",")).join("\r\n");
}
