import { apiRequest } from '@/lib/api/http'
import { isProductListItemDTO } from '@/lib/api/contracts/seller'
import { catalogRows, legacyRows, type InventoryRow } from '@/lib/seller-inventory/model'
import { ownDetail, productError, productHeaders, sellerContext, upstreamError } from '@/lib/seller-products/server'

export async function GET(): Promise<Response> {
  const context = await sellerContext()
  if (context instanceof Response) return context
  try {
    const [catalog, products] = await Promise.all([
      apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/seller-center/catalog', bearerToken: context.token }),
      apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/product/seller', query: { sellerId: context.id }, bearerToken: context.token }),
    ])
    if (!Array.isArray(products) || !products.every(isProductListItemDTO) || products.some(item => !Number.isSafeInteger(item.id) || (item.id ?? 0) <= 0)) return productError(502, 'Invalid seller inventory list.')
    const rows = catalogRows(catalog, context.id)
    const details: InventoryRow[][] = new Array(products.length)
    let next = 0
    // Read details with bounded concurrency; the list alone has no stock counts.
    const results = await Promise.allSettled(Array.from({ length: Math.min(4, products.length) }, async () => {
      while (next < products.length) {
        const index = next++
        const item = products[index]
        const detail = await ownDetail(item.id!, context.id, context.token)
        if (detail instanceof Response) throw new Error('Product ownership could not be verified')
        details[index] = legacyRows(detail, context.id, item.id!, item.imageUrl)
      }
    }))
    const failure = results.find(result => result.status === 'rejected')
    if (failure?.status === 'rejected') throw failure.reason
    rows.push(...details.flat())
    if (new Set(rows.map(row => row.key)).size !== rows.length) return productError(502, 'Duplicate inventory rows returned by the seller service.')
    return Response.json({ rows, checkedAt: new Date().toISOString() }, { headers: productHeaders })
  } catch (error) { return upstreamError(error) }
}
