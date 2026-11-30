import { fetchProducts, mapBackendProductToRingProduct } from "./products";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface SearchSuggestionItem {
  label: string;
  type?: string;
  href: string;
}

export interface SearchProductSnippet {
  id: string;
  name: string;
  subtitle?: string;
  price?: number;
  image?: string;
}

export interface SearchAutocompleteResult {
  suggestions: SearchSuggestionItem[];
  products: SearchProductSnippet[];
  backendAvailable: boolean;
}

export async function fetchSearchSuggestionsApi(
  query: string,
  limit = 6,
  signal?: AbortSignal
): Promise<SearchAutocompleteResult> {
  const q = query.trim();
  if (!q) {
    return { suggestions: [], products: [], backendAvailable: true };
  }

  // 1. Try predictive search first
  try {
    const res = await fetch(
      `${USER_API}/api/v1/search/predictive?q=${encodeURIComponent(q)}&limit=${limit}`,
      { headers: { Accept: "application/json" }, signal }
    );
    if (res.ok) {
      const data = await res.json();
      const rawSuggestions: any[] = Array.isArray(data?.suggestions) ? data.suggestions : [];
      const rawKeywords: string[] = Array.isArray(data?.keywords) ? data.keywords : [];
      const rawSnippets: any[] = Array.isArray(data?.snippets) ? data.snippets : [];

      const suggestions: SearchSuggestionItem[] = [
        ...rawSuggestions.map((s) => {
          const text = typeof s === "string" ? s : s?.label || s?.text || s?.value || "";
          return {
            label: text,
            type: typeof s === "object" ? s?.type : undefined,
            href: `/category?q=${encodeURIComponent(text)}`,
          };
        }),
        ...rawKeywords.map((kw) => ({
          label: kw,
          type: "Keyword",
          href: `/category?q=${encodeURIComponent(kw)}`,
        })),
      ].filter((s) => Boolean(s.label));

      const products: SearchProductSnippet[] = rawSnippets.map((p, idx) => ({
        id: String(p.id || p.productId || idx),
        name: p.name || p.productName || "Jewellery Piece",
        subtitle: p.category || p.material || p.brand,
        price: typeof p.price === "number" ? p.price : undefined,
        image: p.imageUrl || p.image,
      }));

      return { suggestions: suggestions.slice(0, limit), products: products.slice(0, 4), backendAvailable: true };
    }
  } catch (err: any) {
    if (err?.name === "AbortError") throw err;
  }

  // 2. Fallback to /api/v1/search/autocomplete
  try {
    const res = await fetch(
      `${USER_API}/api/v1/search/autocomplete?q=${encodeURIComponent(q)}&limit=${limit}`,
      { headers: { Accept: "application/json" }, signal }
    );
    if (res.ok) {
      const data = await res.json();
      const rawSuggestions: any[] = Array.isArray(data?.suggestions) ? data.suggestions : [];
      const suggestions: SearchSuggestionItem[] = rawSuggestions
        .map((s) => {
          const text = typeof s === "string" ? s : s?.label || s?.text || s?.value || "";
          return {
            label: text,
            type: typeof s === "object" ? s?.type : undefined,
            href: `/category?q=${encodeURIComponent(text)}`,
          };
        })
        .filter((s) => Boolean(s.label));

      return { suggestions: suggestions.slice(0, limit), products: [], backendAvailable: true };
    }
  } catch (err: any) {
    if (err?.name === "AbortError") throw err;
  }

  // 3. Graceful fallback using catalog products when search endpoints return 500
  try {
    const all = await fetchProducts();
    const lower = q.toLowerCase();
    const matched = all
      .map((p) => mapBackendProductToRingProduct(p))
      .filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.category.toLowerCase().includes(lower) ||
          p.materialDetail.toLowerCase().includes(lower)
      )
      .slice(0, 4);

    return {
      suggestions: [],
      products: matched.map((p) => ({
        id: p.id,
        name: p.name,
        subtitle: p.materialDetail,
        price: p.price,
        image: typeof p.image === "string" ? p.image : p.image?.src,
      })),
      backendAvailable: false,
    };
  } catch {
    return { suggestions: [], products: [], backendAvailable: false };
  }
}
