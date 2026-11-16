import { apiRequest } from '@/lib/api/http'
import { isPlusDTO } from '@/lib/api/contracts/seller'
import { productError, productHeaders, sellerContext, upstreamError } from '@/lib/seller-products/server'

export async function GET(): Promise<Response> {
  const context = await sellerContext()
  if (context instanceof Response) return context
  try {
    const results = await Promise.allSettled([
      apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/category', bearerToken: context.token }),
      apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/sub-category', bearerToken: context.token }),
      apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/plus', bearerToken: context.token }),
    ])
    const required = results.slice(0, 2)
    const failed = required.find((result) => result.status === 'rejected')
    if (failed && failed.status === 'rejected') throw failed.reason
    const categories = results[0].status === 'fulfilled' ? results[0].value : undefined
    const subcategories = results[1].status === 'fulfilled' ? results[1].value : undefined
    const valid = (value: unknown) => Array.isArray(value) && value.every((item) => item && typeof item === 'object' && Number.isSafeInteger(item.id) && typeof item.name === 'string')
    if (!valid(categories) || !valid(subcategories)) return productError(502, 'Invalid category response.')
    // Plus items are optional enrichment. Their failure must not hide categories.
    const plusValue = results[2].status === 'fulfilled' ? results[2].value : undefined
    const plusesAvailable = Array.isArray(plusValue) && plusValue.every(isPlusDTO)
    return Response.json({ categories, subcategories, pluses: plusesAvailable ? plusValue : [], plusesAvailable }, { headers: productHeaders })
  } catch (error) { return upstreamError(error) }
}
