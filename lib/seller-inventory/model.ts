/** Source: docs/openapi/retest-2026-11-18/1548/seller.json.
 * Missing backend quantities remain null, never invented zeroes.
 */
export type InventoryRow = {
  key: string
  source: 'catalog' | 'legacy'
  productId: number
  name: string
  sku: string | null
  variant: string | null
  category: string | null
  image: string | null
  onHand: number | null
  reserved: number | null
  available: number | null
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const id = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0
const text = (value: unknown) => typeof value === 'string' && value.trim() ? value : null
function quantity(value: unknown): number | null {
  if (value === undefined || value === null) return null
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw new Error('Invalid inventory quantity')
  return value as number
}
function image(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try { return new URL(value).protocol === 'https:' ? value : null } catch { return null }
}

export function catalogRows(value: unknown, sellerId: number): InventoryRow[] {
  if (!Array.isArray(value)) throw new Error('Invalid seller catalog')
  return value.flatMap((product): InventoryRow[] => {
    if (!record(product) || !id(product.id) || product.sellerId !== sellerId || !Array.isArray(product.skus)) throw new Error('Invalid catalog ownership or data')
    const base = { source: 'catalog' as const, productId: product.id, name: text(product.title) ?? `Product ${product.id}`, category: text(product.taxCategory), image: null }
    if (!product.skus.length) return [{ ...base, key: `catalog:${product.id}`, sku: null, variant: null, onHand: null, reserved: null, available: null }]
    return product.skus.map((sku): InventoryRow => {
      if (!record(sku) || !id(sku.id) || sku.productId !== product.id || sku.sellerId !== sellerId) throw new Error('Invalid SKU ownership')
      return { ...base, key: `catalog:${product.id}:${sku.id}`, sku: text(sku.skuCode), variant: [text(sku.color), text(sku.size)].filter(Boolean).join(' · ') || null, onHand: quantity(sku.stockOnHand), reserved: quantity(sku.reservedQuantity), available: quantity(sku.availableQuantity) }
    })
  })
}

export function legacyRows(value: unknown, sellerId: number, productId: number, fallbackImage?: string): InventoryRow[] {
  if (!record(value) || value.productId !== productId || value.sellerId !== sellerId) throw new Error('Invalid product ownership')
  const base = { source: 'legacy' as const, productId, name: text(value.productName) ?? `Product ${productId}`, sku: null, category: text(value.subCategoryName), reserved: null, available: null }
  if (value.colorAndSizes != null && !Array.isArray(value.colorAndSizes)) throw new Error('Invalid variant data')
  const colors: unknown[] = Array.isArray(value.colorAndSizes) ? value.colorAndSizes : []
  if (!colors.length) return [{ ...base, key: `legacy:${productId}`, variant: null, image: image(fallbackImage), onHand: quantity(value.totalStock) }]
  return colors.flatMap((color, index): InventoryRow[] => {
    if (!record(color)) throw new Error('Invalid variant')
    const picture = image(Array.isArray(color.imageUrls) ? color.imageUrls[0] : null) ?? image(fallbackImage)
    if (color.sizeStockMap != null && !record(color.sizeStockMap)) throw new Error('Invalid size stock')
    const sizes = record(color.sizeStockMap) ? Object.entries(color.sizeStockMap) : []
    if (sizes.length) return sizes.map(([size, count]) => ({ ...base, key: `legacy:${productId}:${index}:${size}`, variant: [text(color.color), text(size)].filter(Boolean).join(' · ') || null, image: picture, onHand: quantity(count) }))
    return [{ ...base, key: `legacy:${productId}:${index}`, variant: text(color.color), image: picture, onHand: quantity(color.stock) }]
  })
}

export function inventoryTotal(rows: InventoryRow[], field: 'onHand' | 'reserved' | 'available'): number | null {
  return rows.some(row => row[field] === null) ? null : rows.reduce((sum, row) => sum + (row[field] as number), 0)
}
