import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import type { ProductRequestDTO } from '@/lib/api/contracts/seller'
import { readSellerTokens, verifySellerSession } from '@/lib/auth/seller-session'
import { privateHeaders } from '@/lib/auth/seller-route'
import { parseProductRequest, productMultipart } from './product'

export const productHeaders = privateHeaders
export const productError = (status: number, error: string) => Response.json({ error }, { status, headers: productHeaders })

export async function sellerContext(): Promise<{ id: number; token: string } | Response> {
  try {
    const profile = await verifySellerSession()
    if (!profile) return productError(401, 'Seller sign-in required.')
    if (!Number.isSafeInteger(profile.id) || !profile.id || profile.id <= 0) return productError(409, 'Seller profile ID is missing. Complete seller setup before managing products.')
    const { accessToken } = await readSellerTokens()
    if (!accessToken) return productError(401, 'Seller sign-in required.')
    return { id: profile.id, token: accessToken }
  } catch (error) { return upstreamError(error) }
}

export function upstreamError(error: unknown): Response {
  if (error instanceof ApiError) {
    if (error.status === 401) return productError(401, 'Seller session expired.')
    if (error.status === 403) return productError(403, 'Seller access denied.')
    if (error.kind === 'network' || error.kind === 'timeout') return productError(503, 'Seller service is temporarily unavailable.')
  }
  return productError(502, 'Seller product request failed.')
}

/**
 * A timed-out or dropped write may still have been committed upstream. Report
 * the uncertainty instead of inviting an automatic duplicate create/update.
 */
export function productWriteError(error: unknown): Response {
  if (error instanceof ApiError && (error.kind === 'timeout' || error.kind === 'network')) {
    return Response.json(
      { error: 'The save result is unconfirmed. Check the product list before trying again.', uncertain: true },
      { status: 504, headers: productHeaders },
    )
  }
  return upstreamError(error)
}

export type ProductUpload = { form: FormData; product: ProductRequestDTO }

const MAX_BODY = 1_100_000
export async function readProductUpload(request: Request, method: 'POST' | 'PUT'): Promise<ProductUpload | Response> {
  const type = request.headers.get('content-type') ?? ''
  if (!/^multipart\/form-data;\s*boundary=/i.test(type)) return productError(415, 'Multipart form data is required.')
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > MAX_BODY) return productError(413, 'Images are too large. Use smaller images.')
  if (!request.body) return productError(400, 'Product data is required.')
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BODY) { await reader.cancel(); return productError(413, 'Images are too large. Use smaller images.') }
      chunks.push(value)
    }
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    const parsed = await new Request('https://local.invalid', { method: 'POST', headers: { 'content-type': type }, body: bytes }).formData()
    const expected = method === 'POST' ? 'productRequest' : 'request'
    if ([...parsed.keys()].some((key) => key !== expected && key !== 'images')) return productError(400, 'Unexpected product field.')
    const raw = parsed.get(expected)
    const json = typeof raw === 'string' ? raw : raw instanceof File && raw.type === 'application/json' ? await raw.text() : null
    const product = json ? parseProductRequest(json) : null
    if (!product) return productError(400, 'Product fields are invalid.')
    const images = parsed.getAll('images')
    if (!images.length || images.length > 10 || images.some((image) => !(image instanceof File) || !['image/png','image/jpeg','image/webp'].includes(image.type) || image.size < 1 || image.size > 1_000_000)) return productError(400, 'Choose 1 to 10 PNG, JPEG, or WebP images under 1 MB each.')
    if (product.colorAndSizeRequests?.reduce((sum, item) => sum + (item.photoCount ?? 0), 0) !== images.length) return productError(400, 'Image count must match color photo counts.')
    return { form: productMultipart(product, images as File[], method), product }
  } catch { return productError(400, 'Could not read product upload.') }
}

export async function ownDetail(id: number, sellerId: number, token: string): Promise<unknown | Response> {
  const detail = await apiRequest({ service: 'seller', method: 'GET', path: `/api/v1/product/${id}`, bearerToken: token })
  if (!detail || typeof detail !== 'object' || (detail as Record<string, unknown>).productId !== id || (detail as Record<string, unknown>).sellerId !== sellerId) return productError(403, 'Product is not available for this seller.')
  return detail
}
