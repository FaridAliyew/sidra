import { apiRequest } from '@/lib/api/http'
import { isProductListItemDTO } from '@/lib/api/contracts/seller'
import { sameOrigin } from '@/lib/auth/seller-route'
import { productError, productHeaders, productWriteError, readProductUpload, sellerContext, upstreamError } from '@/lib/seller-products/server'

export async function GET(): Promise<Response> {
  const context = await sellerContext()
  if (context instanceof Response) return context
  try {
    const list = await apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/product/seller', query: { sellerId: context.id }, bearerToken: context.token })
    if (!Array.isArray(list) || !list.every(isProductListItemDTO)) return productError(502, 'Invalid seller product list.')
    return Response.json({ products: list }, { headers: productHeaders })
  } catch (error) { return upstreamError(error) }
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return productError(403, 'Origin is not allowed.')
  const context = await sellerContext()
  if (context instanceof Response) return context
  const upload = await readProductUpload(request, 'POST')
  if (upload instanceof Response) return upload
  try {
    const created = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/product', body: upload.form, bearerToken: context.token, timeoutMs: 30_000 })
    const id = created && typeof created === 'object' ? (created as Record<string, unknown>).id : undefined
    if (!Number.isSafeInteger(id) || (id as number) <= 0 || (created as Record<string, unknown>).sellerId !== context.id) return productError(502, 'Product creation could not be verified.')
    return Response.json({ product: created }, { status: 201, headers: productHeaders })
  } catch (error) { return productWriteError(error) }
}
