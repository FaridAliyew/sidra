import { BackendProduct, BackendSubCategory } from "./types";
import { RingProduct } from "@/components/collections/data";

const SELLER_API = process.env.NEXT_PUBLIC_SELLER_API_URL || "https://seller-api.sidra.gold";

export async function fetchProducts(): Promise<BackendProduct[]> {
  if (typeof window !== "undefined") {
    try {
      const internalRes = await fetch("/api/products");
      if (internalRes.ok) {
        const data = await internalRes.json();
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch {}
  }

  try {
    const res = await fetch(`${SELLER_API}/api/v1/product`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      console.error(`fetchProducts failed with status: ${res.status}`);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("fetchProducts network error:", err);
    return [];
  }
}

export async function fetchProductById(id: string | number): Promise<any | null> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (typeof window === "undefined") {
      headers["User-Agent"] =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    }

    const res = await fetch(`${SELLER_API}/api/v1/product/${id}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error(`fetchProductById(${id}) network error:`, err);
    return null;
  }
}

export async function fetchSubCategories(): Promise<BackendSubCategory[]> {
  if (typeof window !== "undefined") {
    try {
      const internalRes = await fetch("/api/sub-categories");
      if (internalRes.ok) {
        const data = await internalRes.json();
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch {}
  }

  try {
    const res = await fetch(`${SELLER_API}/api/v1/sub-category`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("fetchSubCategories network error:", err);
    return [];
  }
}

// Toggle product favorite status (PATCH /api/v1/product?id={id})
export async function toggleFavoriteApi(productId: string | number, token?: string): Promise<{ success: boolean; data?: any }> {
  try {
    const headers: Record<string, string> = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const res = await fetch(`${SELLER_API}/api/v1/product?id=${productId}`, {
      method: "PATCH",
      headers,
    });
    if (!res.ok) {
      console.warn(`toggleFavoriteApi failed with status: ${res.status}`);
      return { success: false };
    }
    const data = await res.json().catch(() => null);
    return { success: true, data };
  } catch (err) {
    console.warn(`toggleFavoriteApi(${productId}) network error:`, err);
    return { success: false };
  }
}

// Get all favorite products for current authenticated user (GET /api/v1/product/favorite)
export async function fetchFavoriteProductsApi(token?: string): Promise<BackendProduct[]> {
  try {
    if (!token) return [];
    const res = await fetch(`${SELLER_API}/api/v1/product/favorite`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      console.warn(`fetchFavoriteProductsApi failed with status: ${res.status}`);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn("fetchFavoriteProductsApi network error:", err);
    return [];
  }
}

// Helper to convert backend product DTO into front-end RingProduct type
export function mapBackendProductToRingProduct(raw: any, subCategoryName = "Jewellery"): RingProduct {
  const id = String(raw.id || raw.productId);
  const name = raw.name || raw.productName || "Fine Jewellery";
  const category = raw.subCategoryName || subCategoryName || "Jewellery";

  const colorAndSizes = raw.colorAndSizes || [];
  const primaryImages = colorAndSizes[0]?.imageUrls || [];
  const allImages = colorAndSizes.flatMap((cs: any) => cs.imageUrls || []);
  const mainImage = primaryImages[0] || allImages[0] || "/images/ring1.png";

  const purity = raw.specifications?.purity || "18K";
  const mat = raw.specifications?.material || "Gold";
  const stone = raw.specifications?.stone && raw.specifications.stone !== "None" ? raw.specifications.stone : "Diamond";
  const style = raw.specifications?.style || "Classic";

  const priceVal = raw.discountedPrice || raw.discountPrice || raw.originalPrice || 250;
  const originalPriceVal = raw.originalPrice > priceVal ? raw.originalPrice : undefined;

  const sizeKeys = Object.keys(colorAndSizes[0]?.sizeStockMap || {});
  const numericSizes = sizeKeys.map((s) => parseFloat(s)).filter((n) => !isNaN(n));

  const totalStock = raw.totalStock ?? 10;
  const salesCount = raw.salesCount ?? 0;

  return {
    id,
    name,
    category,
    material: `${purity} ${mat}`,
    materialDetail: `${purity} ${mat} · ${stone}`,
    gemstone: stone,
    style,
    price: Math.round(priceVal),
    originalPrice: originalPriceVal ? Math.round(originalPriceVal) : undefined,
    discount: originalPriceVal ? `${Math.round(((originalPriceVal - priceVal) / originalPriceVal) * 100)}% OFF` : undefined,
    subtitle: raw.description || "Handcrafted fine jewellery",
    rating: raw.rating || 4.9,
    reviewsCount: 124,
    variants: Math.max(colorAndSizes.length || 1, sizeKeys.length || 1),
    badge: salesCount > 0 ? "Bestseller" : "New",
    inStock: totalStock > 0,
    readyToShip: totalStock > 0,
    sizes: numericSizes.length ? numericSizes : [16, 17, 18],
    image: mainImage,
    gallery: allImages.length ? allImages : [mainImage],
    description: raw.description || "Handcrafted fine jewellery made with certified materials.",
    detailsList: [
      `Certified ${purity} ${mat}`,
      `Genuine ${stone} gemstone`,
      `Artisanal setting with premium finish`,
      `Complimentary insured shipping & 30-day returns`,
    ],
  };
}

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface BackendFilterOptions {
  goldPurities?: { value: string; label: string; count: number }[];
  priceBrackets?: {
    id: string;
    label: string;
    minPrice: number | null;
    maxPrice: number | null;
    count: number;
  }[];
  stoneTypes?: { value: string; label: string; count: number }[];
  price?: { minPrice: number; maxPrice: number };
}

export interface BackendSortOption {
  code: string;
  label: string;
}

export interface BackendAdvertisement {
  id?: number;
  title?: string;
  description?: string;
  imageUrl?: string;
  targetUrl?: string;
}

export async function fetchFilterOptionsApi(): Promise<BackendFilterOptions | null> {
  try {
    const res = await fetch(`${USER_API}/api/v1/filters/options`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchSortOptionsApi(): Promise<{
  options: BackendSortOption[];
  defaultSort?: string;
} | null> {
  try {
    const res = await fetch(`${USER_API}/api/v1/sort/options`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchCategoryAdvertisementsApi(): Promise<BackendAdvertisement[]> {
  try {
    const res = await fetch(`${USER_API}/api/v1/advertisements/page?page=category`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
    const fallback = await fetch(`${USER_API}/api/v1/advertisements`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!fallback.ok) return [];
    const list = await fallback.json();
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
