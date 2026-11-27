import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import { isSellerResponseDTO, type UpdateSellerRequestDto } from '@/lib/api/contracts/seller'
import { clearSellerSession, readSellerTokens, resolveSellerIdentity } from '@/lib/auth/seller-session'
import { deniedOrigin, invalidInput, privateHeaders, readJsonObject, sameOrigin } from '@/lib/auth/seller-route'

const fields = ['fullName','brandName','brandEmail','brandVOEN','fatherName','finCode','brandPhone'] as const

function failure(error: unknown): Response {
  if (error instanceof ApiError && error.status === 403) return Response.json({ error: 'Seller access denied.' }, { status: 403, headers: privateHeaders })
  if (error instanceof ApiError && error.status === 401) return Response.json({ error: 'Sign in again.' }, { status: 401, headers: privateHeaders })
  if (error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout')) return Response.json({ error: 'Profile service is temporarily unavailable.' }, { status: 503, headers: privateHeaders })
  return Response.json({ error: 'Profile could not be saved or verified. No success has been confirmed.' }, { status: 502, headers: privateHeaders })
}

export async function GET(): Promise<Response> {
  try {
    const identity = await resolveSellerIdentity({ legacyProfile: true })
    if (!identity) {
      await clearSellerSession()
      return Response.json({ error: 'Sign in again.' }, { status: 401, headers: privateHeaders })
    }
    return Response.json({ profile: identity.profile, source: identity.source }, { headers: privateHeaders })
  } catch (error) { return failure(error) }
}

export async function PUT(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  const body = await readJsonObject(request)
  if (!body || fields.some((field) => typeof body[field] !== 'string' || !(body[field] as string).trim())) return invalidInput()
  const update = Object.fromEntries(fields.map((field) => [field, (body[field] as string).trim()])) as unknown as UpdateSellerRequestDto
  try {
    const identity = await resolveSellerIdentity({ legacyProfile: true })
    const { accessToken } = await readSellerTokens()
    if (!identity || !accessToken) {
      await clearSellerSession()
      return Response.json({ error: 'Sign in again.' }, { status: 401, headers: privateHeaders })
    }
    const saved = await apiRequest({ service: 'seller', method: 'PUT', path: '/api/v1/seller', bearerToken: accessToken, body: update })
    if (!isSellerResponseDTO(saved)) throw new ApiError('invalid_response', 'seller')
    const verified = await resolveSellerIdentity({ legacyProfile: true })
    if (!verified || fields.some((field) => verified.profile[field] !== update[field])) throw new ApiError('invalid_response', 'seller')
    return Response.json({ profile: verified.profile, source: verified.source }, { headers: privateHeaders })
  } catch (error) { return failure(error) }
}
