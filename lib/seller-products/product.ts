import { sellerColors, sellerGenders, type ProductRequestDTO } from '@/lib/api/contracts/seller'

export function positiveId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const nonnegativeNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const nonnegativeInt = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0

export function ownsProduct(detail: unknown, sellerId: number, productId: number): boolean {
  if (!detail || typeof detail !== 'object') return false
  const item = detail as Record<string, unknown>
  return item.productId === productId && item.sellerId === sellerId
}

export function parseProductRequest(raw: string): ProductRequestDTO | null {
  let value: unknown
  try { value = JSON.parse(raw) } catch { return null }
  if (!isRecord(value)) return null
  const p = value
  const keys = ['name','originalPrice','discountedPrice','subCategoryId','colorAndSizeRequests','gender','description','pluses','specifications']
  if (Object.keys(p).some((key) => !keys.includes(key))) return null
  if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 300) return null
  if (p.subCategoryId !== undefined && (!Number.isSafeInteger(p.subCategoryId) || (p.subCategoryId as number) <= 0)) return null
  for (const key of ['originalPrice','discountedPrice']) {
    if (p[key] !== undefined && !nonnegativeNumber(p[key])) return null
  }
  if (p.description !== undefined && (typeof p.description !== 'string' || p.description.length > 5000)) return null
  if (p.gender !== undefined && !sellerGenders.includes(p.gender as typeof sellerGenders[number])) return null
  if (p.colorAndSizeRequests !== undefined) {
    if (!Array.isArray(p.colorAndSizeRequests) || !p.colorAndSizeRequests.length || p.colorAndSizeRequests.length > 10) return null
    for (const entry of p.colorAndSizeRequests) {
      if (!isRecord(entry)) return null
      if (Object.keys(entry).some((key) => !['color','photoCount','stock','sizeStockMap'].includes(key))) return null
      if (!sellerColors.includes(entry.color as typeof sellerColors[number])) return null
      if (!Number.isSafeInteger(entry.photoCount) || (entry.photoCount as number) < 1) return null
      if (!nonnegativeInt(entry.stock)) return null
      if (!isRecord(entry.sizeStockMap)) return null
      const sizes = Object.entries(entry.sizeStockMap)
      if (!sizes.length || sizes.length > 30 || sizes.some(([size, stock]) => !size.trim() || size.length > 40 || !nonnegativeInt(stock))) return null
      if (sizes.reduce((sum, [,stock]) => sum + (stock as number), 0) !== entry.stock) return null
    }
  }
  if (p.pluses !== undefined) {
    if (!Array.isArray(p.pluses) || p.pluses.length > 50) return null
    const ids = p.pluses.filter((item): item is number => Number.isSafeInteger(item) && (item as number) > 0)
    if (ids.length !== p.pluses.length || new Set(ids).size !== ids.length) return null
  }
  if (p.specifications !== undefined) {
    if (!isRecord(p.specifications)) return null
    const entries = Object.entries(p.specifications)
    if (entries.length > 50 || entries.some(([key, item]) => !key.trim() || key.length > 100 || typeof item !== 'string' || item.length > 500)) return null
  }
  return p as unknown as ProductRequestDTO
}

const sameNumber = (a: unknown, b: unknown) => nonnegativeNumber(a) && nonnegativeNumber(b) && Math.abs(a - b) < 1e-9
const sortedEntries = (value: Record<string, unknown>) => Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
const sameStringMap = (a: unknown, b: unknown) => {
  if (!isRecord(a) || !isRecord(b)) return false
  const left = sortedEntries(a)
  const right = sortedEntries(b)
  return left.length === right.length && left.every(([key, value], index) => key === right[index][0] && value === right[index][1])
}

/**
 * Confirms that a PUT was persisted, not merely accepted. Compares the
 * documented ProductResponseForGetSingleOne fields with the submitted request.
 * Server-managed fields (slug, images, timestamps, ratings) are excluded.
 */
export function productDetailMatches(value: unknown, request: ProductRequestDTO, productId: number, sellerId: number): boolean {
  if (!isRecord(value) || value.productId !== productId || value.sellerId !== sellerId) return false
  if (value.productName !== request.name) return false
  if (request.originalPrice !== undefined && !sameNumber(value.originalPrice, request.originalPrice)) return false
  if (request.discountedPrice !== undefined && !sameNumber(value.discountPrice, request.discountedPrice)) return false
  if (request.gender !== undefined && value.gender !== request.gender) return false
  if (request.description !== undefined && value.description !== request.description) return false

  const requestedColors = request.colorAndSizeRequests
  if (requestedColors !== undefined) {
    if (!Array.isArray(value.colorAndSizes) || value.colorAndSizes.length !== requestedColors.length) return false
    for (const requested of requestedColors) {
      const actual = value.colorAndSizes.filter((item) => isRecord(item) && item.color === requested.color)
      if (actual.length !== 1 || !isRecord(actual[0])) return false
      if (actual[0].photoCount !== requested.photoCount || actual[0].stock !== requested.stock) return false
      if (!sameStringMap(actual[0].sizeStockMap, requested.sizeStockMap)) return false
    }
  }
  if (request.pluses !== undefined) {
    const actual = Array.isArray(value.pluses)
      ? value.pluses
        .filter((item): item is Record<string, unknown> => isRecord(item) && Number.isSafeInteger(item.id) && (item.id as number) > 0)
        .map((item) => item.id as number)
      : []
    const expected = [...request.pluses].sort((a, b) => a - b)
    if (actual.length !== expected.length || [...actual].sort((a, b) => a - b).some((id, index) => id !== expected[index])) return false
  }
  if (request.specifications !== undefined && !sameStringMap(value.specifications ?? {}, request.specifications)) return false
  return true
}

export function productMultipart(request: ProductRequestDTO, images: File[], method: 'POST' | 'PUT'): FormData {
  const form = new FormData()
  const json = JSON.stringify(request)
  if (method === 'POST') form.append('productRequest', json)
  else form.append('request', new Blob([json], { type: 'application/json' }))
  for (const image of images) form.append('images', image, image.name)
  return form
}
