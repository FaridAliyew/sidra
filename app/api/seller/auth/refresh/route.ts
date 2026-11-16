import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import { clearSellerSession, isTokenPair, readSellerTokens, setSellerSession } from '@/lib/auth/seller-session'
import { deniedOrigin, privateHeaders, sameOrigin } from '@/lib/auth/seller-route'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  const { accessToken, refreshToken } = await readSellerTokens()
  if (!refreshToken) return Response.json({ error: 'Session expired. Sign in again.' }, { status: 401, headers: privateHeaders })
  try {
    const tokens = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/auth/refresh', query: { refreshToken }, bearerToken: accessToken })
    if (!isTokenPair(tokens) || !await setSellerSession(tokens, false)) throw new ApiError('invalid_response', 'seller')
    return Response.json({ ok: true }, { headers: privateHeaders })
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403 || error.kind === 'invalid_response')) {
      await clearSellerSession()
      return Response.json({ error: 'Session expired. Sign in again.' }, { status: 401, headers: privateHeaders })
    }
    return Response.json({ error: 'Session could not be refreshed.' }, { status: 503, headers: privateHeaders })
  }
}
