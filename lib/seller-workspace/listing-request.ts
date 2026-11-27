/** UpdateListingRequest has optional, non-nullable category/brand fields.
 * SellerListingResponse may return null for those absent values.
 */
export type ListingWriteSource = {
  name: string; description: string; originalPrice: number;
  categoryId?: number | null; subCategoryId?: number | null;
  brand?: string | null; gender?: string | null; jewellery?: boolean | null;
}
export function listingBody(listing: ListingWriteSource, changes: Record<string, unknown> = {}) {
  const body = { name: listing.name, description: listing.description, originalPrice: listing.originalPrice,
    categoryId: listing.categoryId, subCategoryId: listing.subCategoryId, brand: listing.brand,
    gender: listing.gender, jewellery: listing.jewellery, ...changes }
  return Object.fromEntries(Object.entries(body).filter(([key, value]) =>
    ['name', 'description', 'originalPrice'].includes(key) || (value !== null && value !== undefined)))
}
