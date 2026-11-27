'use client'

import { workspaceRequest } from './client'
import { listingBody } from './listing-request'
import type { LinkedListing } from './product-draft-link'

export type ProductEditorTarget = { source: 'create' | 'invalid' } | { source: 'legacy' | 'listing'; id: number }
export function productEditorTarget(value?: string): ProductEditorTarget {
  if (value === undefined) return { source: 'create' }
  const listing = /^listing-([1-9]\d*)$/.exec(value)
  const legacy = /^[1-9]\d*$/.test(value)
  const id = Number(listing?.[1] ?? value)
  if ((!listing && !legacy) || !Number.isSafeInteger(id) || id < 1) return { source: 'invalid' }
  return { source: listing ? 'listing' : 'legacy', id }
}
function verified(value: LinkedListing, actorId: number, listingId: number): LinkedListing {
  if (!Number.isSafeInteger(actorId) || actorId < 1 || !Number.isSafeInteger(listingId) || listingId < 1
    || !value || value.id !== listingId || value.sellerId !== actorId || typeof value.name !== 'string'
    || typeof value.description !== 'string' || typeof value.originalPrice !== 'number' || !Number.isFinite(value.originalPrice)) throw Error('The listing could not be verified for this seller.')
  return value
}
export async function readCanonicalEdit(actorId: number, listingId: number, signal?: AbortSignal) {
  if (!Number.isSafeInteger(actorId) || actorId < 1 || !Number.isSafeInteger(listingId) || listingId < 1) throw Error('Choose a verified seller and listing.')
  return verified(await workspaceRequest<LinkedListing>('listing', { productId: listingId }, undefined, signal), actorId, listingId)
}
export type CanonicalEditFields = { name: string; description: string; originalPrice: string; gender: string; categoryId: string; subCategoryId: string }
type Directory = { categories: { id?: number; name?: string }[]; subcategories: { id?: number; categoryId?: number; name?: string }[] }
export function canonicalEditBody(current: LinkedListing, fields: CanonicalEditFields, changed: readonly string[], directory: Directory) {
  if (!fields.name.trim() || fields.originalPrice.trim() === '' || !Number.isFinite(Number(fields.originalPrice)) || Number(fields.originalPrice) < 0) throw Error('Enter the actual name and a non-negative selling price.')
  const changes: Record<string, unknown> = { name: fields.name.trim(), description: fields.description, originalPrice: Number(fields.originalPrice) }
  if (changed.includes('gender')) {
    if (fields.gender === '' && !current.gender) {
      // Returning to an originally absent value preserves absence, rather than inventing a default.
    } else {
      if (!['MALE', 'FEMALE', 'UNISEX'].includes(fields.gender)) throw Error('Choose a valid gender. This contract cannot clear an existing gender.')
      changes.gender = fields.gender
    }
  }
  if (changed.includes('category')) {
    const categoryId = Number(fields.categoryId), subCategoryId = Number(fields.subCategoryId)
    if (!Number.isSafeInteger(categoryId) || categoryId < 1 || !Number.isSafeInteger(subCategoryId) || subCategoryId < 1
      || directory.categories.filter(row => row.id === categoryId).length !== 1
      || directory.subcategories.filter(row => row.id === subCategoryId && row.categoryId === categoryId).length !== 1) throw Error('Choose a category and its actual subcategory from the loaded directory. An existing category cannot be cleared with this contract.')
    Object.assign(changes, { categoryId, subCategoryId })
  }
  // Retain fresh server context; an untouched UI default is never sent as a new gender/category.
  return listingBody(current, changes)
}
export async function saveCanonicalEdit(actorId: number, listingId: number, fields: CanonicalEditFields, changed: readonly string[], directory: Directory) {
  const current = await readCanonicalEdit(actorId, listingId)
  const body = canonicalEditBody(current, fields, changed, directory)
  verified(await workspaceRequest<LinkedListing>('updateListing', { productId: listingId }, body), actorId, listingId)
  const saved = await readCanonicalEdit(actorId, listingId)
  if (!Object.entries(body).every(([key, value]) => (saved as unknown as Record<string, unknown>)[key] === value)) throw Error('The edit was accepted but its saved fields did not match on readback. Reload before retrying.')
  return saved
}
export const canonicalEditorDraftKey = (actorId: number, listingId: number) => `sidra-canonical-editor-local-v1:${actorId}:${listingId}`

export function canonicalEditorImages(listing?: LinkedListing): string[] {
  return (Array.isArray(listing?.media) ? listing.media : []).flatMap(media => {
    if (media.mediaType !== 'IMAGE' || typeof media.mediaReference !== 'string') return []
    try { return ['https:', 'http:'].includes(new URL(media.mediaReference).protocol) ? [media.mediaReference] : [] } catch { return [] }
  })
}

/** Only optional, unmapped choices are restored locally. Prices/name from the service remain authoritative. */
export function parseCanonicalEditorLocal(raw: string): {
  discountedPrice: string; specifications: { key: string; value: string }[]; pluses: number[];
  variants: { color: string; sizes: { size: string; stock: string }[] }[];
} | null {
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || typeof data.discountedPrice !== 'string' || !Array.isArray(data.specifications) || !Array.isArray(data.pluses) || !Array.isArray(data.variants)) return null
    return {
      discountedPrice: data.discountedPrice.slice(0, 80),
      specifications: data.specifications.slice(0, 50).filter((row: { key?: unknown; value?: unknown }) => row && typeof row.key === 'string' && typeof row.value === 'string')
        .map((row: { key: string; value: string }) => ({ key: row.key.slice(0, 100), value: row.value.slice(0, 500) })),
      pluses: data.pluses.filter((id: unknown) => Number.isSafeInteger(id) && Number(id) > 0).slice(0, 200),
      variants: data.variants.slice(0, 10).filter((row: { color?: unknown; sizes?: unknown }) => row && typeof row.color === 'string' && Array.isArray(row.sizes))
        .map((row: { color: string; sizes: { size?: unknown; stock?: unknown }[] }) => ({ color: row.color,
          sizes: row.sizes.slice(0, 200).filter(size => size && typeof size.size === 'string' && typeof size.stock === 'string')
            .map(size => ({ size: String(size.size).slice(0, 80), stock: String(size.stock).slice(0, 30) })) })),
    }
  } catch { return null }
}
