export interface BackendColorAndSize {
  color: string;
  photoCount: number;
  stock: number;
  imageUrls: string[];
  sizeStockMap?: Record<string, number>;
}

export interface BackendSpecifications {
  stone?: string;
  style?: string;
  purity?: string;
  material?: string;
  [key: string]: string | undefined;
}

export interface BackendProduct {
  id: number;
  name: string;
  originalPrice: number;
  discountedPrice: number;
  subCategoryId: number;
  sellerId: number;
  brand: string | null;
  gender: string;
  description: string;
  slug: string;
  salesCount: number;
  totalStock: number;
  rating: number;
  ratings?: Record<string, number>;
  favoriteCount: number;
  pluses: unknown[];
  colorAndSizes: BackendColorAndSize[];
  specifications?: BackendSpecifications;
  createdAt: string;
  updateAt: string | null;
}

export interface BackendSubCategory {
  id: number;
  name: string;
  categoryId: number;
  specifications: string[];
}

export interface HomeProductItem {
  id: number;
  name: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  imageUrl: string;
  isFavorite: boolean;
  rating: number;
  ratingCount: number;
}

export interface HomeData {
  famousProducts?: HomeProductItem[];
  discountedProducts?: HomeProductItem[];
  mostFavoriteProducts?: HomeProductItem[];
  flashProducts?: HomeProductItem[];
  recommendedProducts?: HomeProductItem[];
}
