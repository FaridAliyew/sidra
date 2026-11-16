import { ApiError } from '@/lib/api/errors'
import { readSellerTokens, resolveSellerIdentity } from '@/lib/auth/seller-session'
import { privateHeaders } from '@/lib/auth/seller-route'
import { readDashboard } from '@/lib/seller-dashboard/read'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  try {
    const identity = await resolveSellerIdentity()
    const { accessToken } = await readSellerTokens()
    if (!identity || !accessToken) return Response.json({ error: 'Sign in again.' }, { status: 401, headers: privateHeaders })
    const sellerId = identity.profile.id
    if (typeof sellerId !== 'number' || !Number.isSafeInteger(sellerId) || sellerId < 1) {
      return Response.json({ error: 'Seller identity is unavailable.' }, { status: 503, headers: privateHeaders })
    }
    return Response.json({ dashboard: await readDashboard(accessToken, sellerId) }, { headers: privateHeaders })
  } catch (error) {
    const status = error instanceof ApiError && error.status === 401 ? 401
      : error instanceof ApiError && error.status === 403 ? 403
      : error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout') ? 503 : 502
    return Response.json({ error: status === 401 ? 'Sign in again.' : 'Dashboard is temporarily unavailable.' }, { status, headers: privateHeaders })
  }
}
