import { apiRequest } from '@/lib/api/http'
import { sameOrigin } from '@/lib/auth/seller-route'
import { positiveId, productDetailMatches } from '@/lib/seller-products/product'
import { ownDetail, productError, productHeaders, productWriteError, readProductUpload, sellerContext, upstreamError } from '@/lib/seller-products/server'

type Context = { params: Promise<{ productId: string }> }
async function setup(context: Context): Promise<{ id: number; sellerId: number; token: string } | Response> {
  const { productId } = await context.params
  const id = positiveId(productId)
  if (!id) return productError(400, 'Invalid product ID.')
  const seller = await sellerContext()
  if (seller instanceof Response) return seller
  return { id, sellerId: seller.id, token: seller.token }
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  const state = await setup(context)
  if (state instanceof Response) return state
  try {
    const product = await ownDetail(state.id, state.sellerId, state.token)
    if (product instanceof Response) return product
    return Response.json({ product }, { headers: productHeaders })
  } catch (error) { return upstreamError(error) }
}

export async function PUT(request: Request, context: Context): Promise<Response> {
  if (!sameOrigin(request)) return productError(403, 'Origin is not allowed.')
  const state = await setup(context)
  if (state instanceof Response) return state
  try {
    const owned = await ownDetail(state.id, state.sellerId, state.token)
    if (owned instanceof Response) return owned
    const upload = await readProductUpload(request, 'PUT')
    if (upload instanceof Response) return upload
    const updated = await apiRequest({ service: 'seller', method: 'PUT', path: '/api/v1/product', query: { id: state.id }, body: upload.form, bearerToken: state.token, timeoutMs: 30_000 })
    if (!updated || typeof updated !== 'object' || (updated as Record<string, unknown>).productId !== state.id || (updated as Record<string, unknown>).sellerId !== state.sellerId) {
      return productError(502, 'Product update could not be verified.')
    }
    let fresh: unknown
    try {
      fresh = await apiRequest({ service: 'seller', method: 'GET', path: `/api/v1/product/${state.id}`, bearerToken: state.token })
    } catch {
      return productError(502, 'Product update was accepted but could not be re-read. Reload before trying again.')
    }
    if (!productDetailMatches(fresh, upload.product, state.id, state.sellerId)) {
      return productError(502, 'Product update was accepted but did not match the submitted values on re-read.')
    }
    return Response.json({ product: fresh }, { headers: productHeaders })
  } catch (error) { return productWriteError(error) }
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  if (!sameOrigin(request)) return productError(403, 'Origin is not allowed.')
  const state = await setup(context)
  if (state instanceof Response) return state
  try {
    const owned = await ownDetail(state.id, state.sellerId, state.token)
    if (owned instanceof Response) return owned
    await apiRequest({ service: 'seller', method: 'DELETE', path: '/api/v1/product', query: { id: state.id }, bearerToken: state.token })
    return new Response(null, { status: 204, headers: productHeaders })
  } catch (error) { return productWriteError(error) }
}
