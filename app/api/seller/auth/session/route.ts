import { ApiError } from '@/lib/api/errors'
import { clearSellerSession, verifySellerSession } from '@/lib/auth/seller-session'
import { privateHeaders } from '@/lib/auth/seller-route'

export async function GET(): Promise<Response> {
  try {
    const profile = await verifySellerSession()
    if (!profile) {
      await clearSellerSession()
      return Response.json({ authenticated: false }, { status: 401, headers: privateHeaders })
    }
    return Response.json({ authenticated: true, profile: { id: profile.id ?? null, fullName: profile.fullName ?? null, brandName: profile.brandName ?? null } }, { headers: privateHeaders })
  } catch (error) {
    const status = error instanceof ApiError && error.status === 403 ? 403 : error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout') ? 503 : 502
    return Response.json({ error: status === 403 ? 'Seller access denied.' : 'Seller session could not be checked.' }, { status, headers: privateHeaders })
  }
}
