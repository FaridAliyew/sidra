import { isProductListItemDTO, type ProductListItemDTO } from '@/lib/api/contracts/seller'

export type CatalogProduct = Omit<ProductListItemDTO, 'id'> & {
  id: number | `listing-${number}`; numericId: number; source: 'legacy' | 'listing';
}
const positiveId = (id: unknown): id is number => Number.isSafeInteger(id) && Number(id) > 0
export function legacyCatalogRows(value: unknown): CatalogProduct[] {
  if (!Array.isArray(value) || !value.every(item => isProductListItemDTO(item) && positiveId(item.id))) throw Error('The legacy product list could not be verified.')
  return value.map<CatalogProduct>(item => ({ ...item, id: item.id as number, numericId: item.id as number, source: 'legacy' }))
}
export function listingCatalogRows(value: unknown): CatalogProduct[] {
  if (!Array.isArray(value) || !value.every(item => item && typeof item === 'object' && positiveId(item.id))) throw Error('The listing product list could not be verified.')
  return value.map<CatalogProduct>(item => {
    const media = Array.isArray(item.media) ? item.media.find((entry: { mediaType?: string; mediaReference?: string }) => {
      if (entry?.mediaType !== 'IMAGE' || typeof entry.mediaReference !== 'string') return false
      try { return ['https:', 'http:'].includes(new URL(entry.mediaReference).protocol) } catch { return false }
    }) : undefined
    return { id: `listing-${item.id}`, numericId: item.id, source: 'listing',
      name: typeof item.name === 'string' ? item.name : undefined,
      description: typeof item.description === 'string' ? item.description : undefined,
      originalPrice: typeof item.originalPrice === 'number' && Number.isFinite(item.originalPrice) ? item.originalPrice : undefined,
      imageUrl: media?.mediaReference }
  })
}
/** Equal numeric IDs in separate API models must never authorize a legacy edit/delete. */
export function legacyProductId(item: CatalogProduct): number | null {
  return item.source === 'legacy' && positiveId(item.id) && item.id === item.numericId ? item.id : null
}
